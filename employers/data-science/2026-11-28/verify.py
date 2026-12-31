"""Check the frozen counts; with --raw also reproject and exercise rejection cases."""
import argparse
import csv
import json
import re
import sqlite3
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path
from subprocess import run
import sys
from database import HERE, build
from project import apple_search, entity_bytes, parse_page, read_runs


def check(condition, message):
    if not condition:
        raise ValueError(message)


def rejected(fn, *args):
    try:
        fn(*args)
    except (ValueError, KeyError):
        return
    raise ValueError('expected rejection: ' + fn.__name__)


def check_requisitions(db):
    check(db.execute("SELECT count(*) FROM requisition WHERE confirmed_starts IS NOT NULL").fetchone() == (0,),
          "advertisements cannot establish starts")
    check(db.execute("SELECT count(*) FROM requisition WHERE employer='Amazon'").fetchone() == (106,),
          "overlapping searches must not add requisitions")
    check(db.execute("""SELECT count(*) FROM requisition r JOIN selected_position s USING(employer,position_id)
                        WHERE r.employer='Apple'""").fetchone() == (7,), "Apple pipeline treated as requisition")
    db.execute("SAVEPOINT remote_test")
    try:
        for rank, state in enumerate(("MI", "OH", "IN"), 1):
            db.execute("""INSERT INTO appearance(source_id,rank,employer,position_id,posting_variant,record_type)
                          VALUES('amazon-us-000',?,'Fixture','one',?,'requisition')""", (-rank, state))
            db.execute("""INSERT INTO location(source_id,employer,position_id,posting_variant,country,state_or_region,work_mode_if_explicit)
                          VALUES('amazon-us-000','Fixture','one',?,'US',?,'REMOTE')""", (state, state))
        query = "SELECT variants,confirmed_starts FROM requisition WHERE employer='Fixture'"
        check(db.execute(query).fetchall() == [(3, None)], "three states must yield one requisition and unknown starts")
        check(db.execute("SELECT count(*) FROM location WHERE employer='Fixture'").fetchone() == (3,),
              "location records were lost")
        for worker in ("first", "second"):
            db.execute("""INSERT INTO confirmed_start VALUES('Fixture','one','2026-11-28',?,
                          '2027-01-01','synthetic receipt')""", (worker,))
        check(db.execute(query).fetchall() == [(3, 2)], "one requisition may fill multiple positions")
        check(db.execute("SELECT * FROM annual_starts").fetchall() == [('2027','Fixture',2)], "wrong start year")
    finally:
        db.execute("ROLLBACK TO remote_test")
        db.execute("RELEASE remote_test")


def check_tables(db):
    check_requisitions(db)
    def rows(sql):
        return db.execute(sql).fetchall()
    check(rows('SELECT count(*) FROM capture') == [(109,)], 'missing dated requests')
    check(rows('SELECT count(*) FROM source_review') == [(109,)], 'missing capture review')
    for table in ['appearance','award','work','education','source_review']:
        check(not rows(f'SELECT source_id FROM {table} EXCEPT SELECT source_id FROM capture'), 'orphan '+table)
    check(not rows('SELECT source_id FROM capture EXCEPT SELECT source_id FROM source_review'), 'unclassified capture')
    check(not rows('SELECT employer,position_id FROM work EXCEPT SELECT employer,position_id FROM appearance'), 'unmatched work')
    expected = {'Amazon category':(74,74,35),'Amazon keyword':(72,72,47),'Apple broad':(40,34,0),
                'Apple quoted':(28,20,16),'Uber all teams':(848,848,0),'Uber Science team':(16,16,0)}
    for cell, counts in expected.items():
        actual=db.execute('SELECT appearances,positions,literal_title_positions FROM search_count WHERE search_cell=?',(cell,)).fetchone()
        check(actual==counts,'frozen search count: '+cell)
    check(rows("SELECT count(DISTINCT position_id) FROM appearance WHERE employer='Amazon'")==[(106,)],'Amazon union')
    check(rows("SELECT count(*) FROM (SELECT position_id FROM appearance WHERE employer='Amazon' GROUP BY position_id HAVING count(DISTINCT search_cell)=2)")==[(40,)],'Amazon overlap')
    check(rows("SELECT Apple_REQ_literal,Apple_PIPE_literal FROM search_count WHERE search_cell='Apple quoted'")==[(7,9)],'Apple posting types')
    check(rows("SELECT count(DISTINCT posting_variant) FROM appearance WHERE position_id='PIPE-200691124' AND search_cell='Apple quoted'")==[(3,)],'Apple Ads city variants')
    for cell in ['Apple quoted','Amazon keyword','Amazon category','Uber all teams','Uber Science team']:
        check(db.execute('SELECT coverage FROM search_count WHERE search_cell=?',(cell,)).fetchone()[0]=='reconciled to returned total','unfinished '+cell)
    check(rows("SELECT coverage FROM search_count WHERE search_cell='Apple broad'")==[('capped at two pages',)],'broad search silently certified')
    frame={r[0] for r in rows("SELECT DISTINCT position_id FROM appearance WHERE search_cell='Uber all teams' AND (source_team='Science' OR lower(title) LIKE '%scientist%' OR lower(title) LIKE '%data science%')")}
    check(frame=={r[0] for r in rows("SELECT position_id FROM work WHERE employer='Uber'")},'Uber review coverage')
    check(rows("SELECT duty_class,count(*) FROM work WHERE employer='Uber' GROUP BY duty_class ORDER BY 1")==[('individual science',9),('science management',6),('systems engineering',2)],'Uber duty classification')
    check(rows('SELECT count(*),count(experience_on_masters_route_years_min),min(experience_on_masters_route_years_min) FROM uber_us_entry')==[(7,7,2)],'Uber US experience denominator')
    check(rows("SELECT count(*) FROM geography WHERE employer='Amazon' AND lower(place)='seattle' AND country='US'")==[(1,)],'case variants split Seattle')
    check(rows("SELECT awards,positive_awarding_institutions FROM award_count WHERE institution_geography='ALL_IPEDS' AND cip_or_family='30.70' ORDER BY year_end")==[(153,12),(271,17),(1208,41),(2327,70),(4292,94)],'federal vintage / leading zero in award level')
    check(rows("SELECT awards,positive_awarding_institutions FROM award_count WHERE year_end=2024 AND institution_geography='MI' AND cip_or_family='30.70'")==[(131,3)],'Michigan geography')
    check(rows("SELECT masters_awarded,universities_granting FROM asa_series WHERE category='Data Science' AND year_end=2025")==[(6783,119)],'ASA series')
    check(rows('SELECT count(*) FROM award WHERE year_end=2025')==[(0,)],'missing federal year was backfilled')
    check(rows("SELECT count(*) FROM education WHERE provider='Springboard' AND measure='conditional remedy' AND value='100'")==[(1,)],'refund terms')
    for query in (HERE/'queries.sql').read_text().split(';'):
        if query.strip(): db.execute(query).fetchall()


def check_raw(raw, temp, db):
    target=temp/'reprojected'
    run([sys.executable,str(HERE/'project.py'),str(raw),str(target)],check=True)
    for file in sorted((HERE/'tables').glob('*.tsv')):
        check(file.read_bytes()==(target/file.name).read_bytes(),'offline replay differs: '+file.name)
    sources,_=read_runs(raw)
    sitemap=ET.fromstring(sources['uber-positions-sitemap'][1])
    sitemap_ids={e.text.rstrip('/').split('/')[-1] for e in sitemap.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
    db_ids={r[0] for r in db.execute("SELECT DISTINCT position_id FROM appearance WHERE search_cell='Uber all teams'")}
    check(sitemap_ids==db_ids,'Uber sitemap ID coverage')
    work=dict(db.execute("SELECT source_id,position_id FROM work WHERE employer='Uber'"))
    for source,key in work.items():
        body=sources[source][1]
        matches=[json.loads(b) for b in re.findall(rb'<script[^>]+type="application/ld\+json"[^>]*>(.*?)</script>',body,re.S)]
        check(any(j.get('@type')=='JobPosting' and j.get('identifier',{}).get('value')==key for j in matches if isinstance(j,dict)), 'wrong detail ID '+source)
        check(b'aria-label="Save job"' in body and b'Job removed</span>' in body,'saved-job control in frozen page')
    url,body,_=sources['amazon-us-000']; altered=json.loads(body)
    altered['jobs'][0]['id_icims']='0'
    rejected(parse_page,'amazon-us-000',url,json.dumps(altered).encode())
    rejected(parse_page,'amazon-us-end',sources['amazon-us-end'][0],body)
    rejected(parse_page,'uber-api-all-02',sources['uber-api-all-02'][0],sources['uber-api-all-01'][1])
    rejected(parse_page,'uber-api-science-01',sources['uber-api-science-01'][0],sources['uber-api-dept-01'][1])
    rejected(apple_search,sources['apple-pay'][1]); rejected(entity_bytes,b'4\r\nabc')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raw',type=Path)
    args=parser.parse_args()
    with tempfile.TemporaryDirectory() as folder:
        temp=Path(folder); build(temp/'db'); db=sqlite3.connect(temp/'db')
        try:
            check_tables(db)
            if args.raw: check_raw(args.raw.resolve(),temp,db)
        finally:
            db.close()
    print('Frozen table and query checks passed.' + (' All source projections matched, and six negative cases were rejected.' if args.raw else ''))

if __name__=='__main__':
    main()
