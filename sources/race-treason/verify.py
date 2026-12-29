"""Check the published bibliography and schedule without requesting any sources."""
from pathlib import Path
from collections import Counter
import csv

directory = Path(__file__).resolve().parent


def require(condition, description):
    if not condition:
        raise ValueError(description)


def read_table(name, expected_rows, identifier=None):
    with (directory / (name + '.tsv')).open(encoding='utf-8', newline='') as source:
        rows = list(csv.DictReader(source, delimiter='\t', strict=True))
    require(len(rows) == expected_rows, name + ' row count')
    require(all(None not in r and None not in r.values() for r in rows), name + ' field count')
    if identifier:
        keys = {row[identifier] for row in rows}
        require('' not in keys and len(keys) == len(rows), name + ' duplicate or missing ID')
    return rows


works = {r['work_id']: r for r in read_table('works', 185, 'work_id')}
library = read_table('library', 153, 'id')
pages = read_table('pages', 41, 'url')
meetings = read_table('meetings', 38, 'meeting_date')
assignments = read_table('assignments', 48)
claims = read_table('claims', 24, 'claim_id')
issues = read_table('journal', 15, 'issue')
parts = read_table('reader-contents', 18)
audit = {r['url']: r for r in read_table('links', 392, 'url')}

require(len({x['work_id'] for x in library}) == 152, 'library works')
require(len({x['author_heading'] for x in library}) == 96, 'author headings')
require(library[102]['work_id'] == library[103]['work_id'] == 'W103', 'companion video')
require({i['issue'] for i in issues} == {str(i) for i in range(1,17) if i not in [13,14]} | {'13-14'}, 'journal issues')
require(all(r['url'] in audit and r['http'] == audit[r['url']]['http'] for r in pages), 'site lookup')
for record in list(works.values()) + library:
    require(record['work_id'] in works, 'unmapped source')
    require(not record['source_url'] or record['source_url'].split('#')[0] in audit, 'unknown URL')
    require(record.get('related_id', '') in set(works) | {''}, 'missing related work')
    require(not record.get('publication_record', record['source_url']) or record.get('publication_record', record['source_url']).split('#')[0] in audit, 'untracked publication')
for claim in claims:
    require(claim['limits'] and claim['locator'] and claim['source_owner'], claim['claim_id'])
    require(set(claim['work_ids'].split()) <= works.keys(), claim['claim_id'])
    require(claim['url'].split('#')[0] in audit or claim['access'] == 'verified Git source', claim['url'])
require(Counter(r['meeting_date'][:4] for r in meetings) == {'2022':21,'2023':17}, 'annual schedule')
require({(r['meeting_date'],r['page']) for r in meetings} == {(p['date'],p['url']) for p in pages if p['date']}, 'page dates')
require(len({r['work_id'] for r in assignments}) == 47, 'distinct selections')
for m in meetings:
    selection = [r for r in assignments if r['meeting_date'] == m['meeting_date']]
    require([s['work_id'] for s in selection] == m['assigned_ids'].split(), m['meeting_date'])
    require(set(m['context_ids'].split()) <= works.keys(), m['meeting_date'])
    for number, s in enumerate(selection,1):
        require(int(s['position']) == number and s['title'] == works[s['work_id']]['title'], s['title'])
        require(s['page'] == m['page'], s['page'])
for key, work in works.items():
    require(work['meetings'].split() == [s['meeting_date'] for s in assignments if s['work_id']==key], key)
for c in parts:
    require(c['title'] == works[c['work_id']]['title'] and c['reader_id'] in works, c['work_id'])
    require(c['source'].endswith('#page=' + c['screen_pdf_page']), c['source'])
    if c['meeting']:
        require(c['meeting'] in works[c['work_id']]['meetings'].split(), c['meeting'])
require(len([r for r in works.values() if not r['source_url']]) == 9, 'omitted links')
require(all(u.startswith(('http://', 'https://')) for u in audit), 'public source format')
require(all(r['http'] != 'withheld' for r in audit.values()), 'withheld source address')
print('PASS   185 bibliographic records, 38 dates, 48 assignments and 24 claims')
