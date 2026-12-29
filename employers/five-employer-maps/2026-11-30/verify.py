#!/usr/bin/env python3
"""Validate proposed TSV graph integrity. No acquisition/replay acceptance."""
from pathlib import Path
import csv
root=Path(__file__).resolve().parents[3]
paths=["employers/banking/bank-of-america","employers/ibm/org-tree/2026-11-30","employers/industrial/general-motors","employers/industrial/ford","FAANG/uber/org-tree/2026-11-30"]
def read(p):
    with p.open(encoding="utf-8",newline="") as f: rows=list(csv.DictReader(f,delimiter="\t"))
    assert all(None not in r and all(v is not None and v != "" for v in r.values()) for r in rows),p
    return rows
def unique(rows, field):
    ids=[r[field] for r in rows]; assert len(ids)==len(set(ids)),field;return set(ids)
def check_location(r,nodes,reqs,srcs):
    assert r['req_id'] in reqs and r['source_id'] in srcs
    assert r['site_node']=='unknown' or (r['site_node'] in nodes and r['evidence_status']!='city_only')
    assert r['address_source_id']=='unknown' or r['address_source_id'] in srcs
    assert r['address']=='unknown' or r['address_source_id']!='unknown'
def verified_current(r):return r['status']=='confirmed_current_detail_and_index'
for path in paths:
    p=root/path
    a={n:read(p/(n+'.tsv')) for n in ['nodes','edges','sources','requisitions','locations','authority','leads']}
    src=unique(a['sources'],'source_id'); nodes=unique(a['nodes'],'node_id'); req=unique(a['requisitions'],'req_id'); unique(a['leads'],'lead_id')
    for table in a.values():
        for r in table:
            if 'source_id' in r: assert r['source_id'] in src,(path,r)
    for r in a['edges']:
        assert r['from_node'] in nodes and r['to_node'] in nodes
        assert r['relation']!='reports_to' or r['status']=='documented'
    for r in a['requisitions']+a['authority']:assert r['node_id'] in nodes
    for r in a['locations']:check_location(r,nodes,req,src)
    assert not any(verified_current(r) for r in a['requisitions']), 'seed has no verified full current census'
    print(path,len(nodes),'nodes',len(req),'requisitions: schema PASS')
# Deliberately bad fixtures must fail.
def rejects(f):
    try:f()
    except AssertionError:return
    raise AssertionError('negative test accepted')
rejects(lambda:unique([{'id':'a'},{'id':'a'}],'id'))
rejects(lambda:check_location(dict(req_id='r',source_id='s',site_node='plant',evidence_status='city_only',address='unknown',address_source_id='unknown'),{'plant'},{'r'},{'s'}))
rejects(lambda:check_location(dict(req_id='r',source_id='bad',site_node='unknown',evidence_status='listed',address='unknown',address_source_id='unknown'),set(),{'r'},{'s'}))
rejects(lambda:check_location(dict(req_id='r',source_id='s',site_node='unknown',evidence_status='listed',address='addr',address_source_id='unknown'),set(),{'r'},{'s'}))
assert all(not verified_current({'status':s}) for s in ['removed_detail','pipeline_current_or_future','indexed_detail','historical_seed_unverified','direct_404_after_index'])
print('negative fixtures PASS; no live or raw-replay acceptance claimed')
