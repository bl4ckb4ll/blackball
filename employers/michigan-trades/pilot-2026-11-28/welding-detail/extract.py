"""Verify pilot ICU captures and project the matching job page's factual fields."""
import argparse
import csv, hashlib, json, re, runpy, shlex, sys
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from lxml import html, etree

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--native-dir', required=True, type=Path, help='absolute native library directory passed to replay.grease')
options = parser.parse_args()
if not options.native_dir.is_absolute():
    parser.error('--native-dir must be absolute')
base=Path(__file__).resolve().parent
entity_bytes=runpy.run_path(str(base.parent / 'project-cards.py'))['entity_bytes']
out_text=base/'text'
out_text.mkdir(exist_ok=True)
def squish(text):
    return ' '.join(str(text).split())
def cell_texts(nodes):
    return [squish(part) for node in nodes for part in node.itertext() if squish(part)]
def load_text_file(path):
    return path.read_text().strip() if path.exists() else ''
def all_job_ld(value):
    if isinstance(value, dict):
        if value.get('@type')=='JobPosting':
            yield value
        if '@graph' in value:
            yield from all_job_ld(value['@graph'])
    if isinstance(value,list):
        for item in value: yield from all_job_ld(item)
def project_date(detail):
    return detail.get('datePosted','')
def write_tsv(path,fields,rows):
    with path.open('w',newline='') as handle:
        writer=csv.DictWriter(handle,fields,delimiter='\t',lineterminator='\n')
        writer.writeheader();writer.writerows(rows)
details=[]; receipts=[]
fields=['board_job_key','source_url','body_state','listed_as_expired','identity_source','page_title','posted_timestamp','posted_source','valid_through','displayed_role','advertiser','location_label','address_source','job_address_street','job_address_city','job_address_region','job_address_postal','pay_display','display_source','jsonld_currency','jsonld_unit','jsonld_lower','jsonld_upper','jsonld_exact','body_dollar_mentions','description_present','status_note']
receipt_fields=['board_job_key','source_url','started_utc','finished_utc','fetch_or_timeout_exit','tee_exit','raw_bytes','raw_sha256','entity_bytes','entity_sha256','stderr_bytes','page_claimed_url','http_status','final_url','redirects','command','capture_layout']
for folder in sorted(base.glob('run[123]/*')):
    if not folder.is_dir() or not (folder/'stdout.sha256').is_file():continue
    key=folder.name;args=(folder/'argv.txt').read_text().splitlines()
    requested=args[-1]
    assert key==parse_qs(urlparse(requested).query)['jk'][0]
    raw=(folder/'stdout.bin').read_bytes()
    raw_digest=hashlib.sha256(raw).hexdigest()
    assert raw_digest==(folder/'stdout.sha256').read_text().split()[0]
    command='env LD_LIBRARY_PATH='+shlex.quote(str(options.native_dir))+' timeout 45 '+shlex.join(args)+' 2>'+shlex.quote(str(folder/'stderr'))+' | tee '+shlex.quote(str(folder/'stdout.bin'))+' >/dev/null'
    rr=dict.fromkeys(receipt_fields,'')
    rr.update(board_job_key=key,source_url=requested,started_utc=load_text_file(folder/'started.utc'),
              finished_utc=load_text_file(folder/'finished.utc'),fetch_or_timeout_exit=load_text_file(folder/'fetch.exit'),
              tee_exit=load_text_file(folder/'tee.exit'),raw_bytes=len(raw),raw_sha256=raw_digest,
              stderr_bytes=(folder/'stderr').stat().st_size,http_status='not_exposed',final_url='not_exposed',redirects='not_exposed',
              command=command,capture_layout=str(folder.relative_to(base)))
    r=dict.fromkeys(fields,'');r.update(board_job_key=key,source_url=requested)
    receipts.append(rr);details.append(r)
    if rr['fetch_or_timeout_exit']!='0' or rr['tee_exit']!='0':
        r['body_state']='fetch_failed';continue
    try:b=entity_bytes(raw)
    except ValueError:
        r['body_state']='incomplete_framing';continue
    rr.update(entity_bytes=len(b),entity_sha256=hashlib.sha256(b).hexdigest())
    if not b:
        r['body_state']='empty';continue
    root=html.fromstring(b.decode('utf-8',errors='replace'))
    canonical=root.xpath('//link[@rel="canonical"]/@href')
    og=root.xpath('//meta[@property="og:url"]/@content')
    rr['page_claimed_url']=' | '.join(dict.fromkeys(canonical+og))
    title=root.xpath('string(//title)')
    r['page_title']=squish(title)
    match=[name for name,urls in [('canonical',canonical),('og:url',og)] if any(parse_qs(urlparse(url).query).get('jk')==[key] for url in urls)]
    if not match:
        r['body_state']='different_job_or_listing' if canonical+og else ('access_challenge' if re.search(r'blocked|moment|verify|forbidden|attention required|cloudflare|captcha|upgrade required',title+' '+b[:1400].decode(errors='replace'),re.I) else 'unverified_identity')
        continue
    r['identity_source']=' + '.join(match)
    records=[]
    for script in root.xpath('//script[@type="application/ld+json"]'):
        try: records.extend(all_job_ld(json.loads(script.text or 'null')))
        except (ValueError,TypeError):continue
    if len(records)>1:
        r['body_state']='ambiguous_structured_ads';continue
    job=records[0] if records else {}
    headings=cell_texts(root.xpath('//*[@data-testid="vj-job-title"]'))
    org=job.get('hiringOrganization',{})
    meta=cell_texts(root.xpath('//*[@data-testid="company-info-metadata"]'))
    role=squish(job.get('title') or ' '.join(headings))
    employer=squish(org.get('name') or (meta[0] if meta else ''))
    address=job.get('jobLocation',{})
    if isinstance(address,list):address=address[0] if len(address)==1 else {}
    address=address.get('address',{}) if isinstance(address,dict) else {}
    if not isinstance(address,dict):address={}
    body_nodes=root.xpath('//*[@id="react-native-html-content" or contains(concat(" ",normalize-space(@class)," "), " simple-job-description-html ") or @id="jobDescriptionText"]')
    if not body_nodes and job.get('description'):
        body_nodes=[html.fromstring('<div>'+job['description']+'</div>')]
    if not body_nodes:
        r['body_state']='identity_match_without_description';continue
    body_nodes=body_nodes[:1]
    for node in body_nodes:
        for hidden in node.xpath('.//style|.//script'):hidden.drop_tree()
    narrative='\n'.join(cell_texts(body_nodes))
    if len(narrative)<65 or not role or not employer:
        r['body_state']='incomplete_detail';continue
    pagepay=[t for t in cell_texts(root.xpath('//*[@data-testid="structured-job-summary"]')) if re.search(r'\$[\d,.]+',t) and len(t)<160]
    if not pagepay:
        pagepay=[t for t in cell_texts(root.xpath('//*[@data-testid="desktop-job-header"]')) if re.search(r'\$[\d,.]+',t) and len(t)<160]
    money_labels=list(dict.fromkeys(re.findall(r'\$\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:-|–|to)\s*\$?\s*\d[\d,]*(?:\.\d+)?)?(?:\s*(?:/|per |an |a )\s*(?:hour|hr|week|year|day|month)s?\b)?',narrative,re.I)))
    pay=job.get('baseSalary',{})
    if not isinstance(pay,dict):pay={}
    val=pay.get('value',{})
    if not isinstance(val,dict):val={}
    expired=bool(root.xpath('//*[@data-testid="alert-content" and contains(@aria-label,"job has expired")]')) or 'this job has expired' in ' '.join(cell_texts(root.xpath('//*[@data-testid="alert-content"]'))).lower()
    location=(meta[-1] if len(meta)>=2 and re.search(r'\bMI\b|Michigan|United States',meta[-1],re.I) else '')
    if location: address_source='detail page employer-location header'
    else:
        location=', '.join(str(address[k]) for k in ('streetAddress','addressLocality','addressRegion','postalCode') if address.get(k))
        address_source='jobLocation structured fields' if location else 'unknown'
    r.update(body_state='matched_ad',listed_as_expired='explicit_expired' if expired else 'no_expiry_banner_seen',
             displayed_role=role,advertiser=employer,location_label=location,address_source=address_source,
             job_address_street=address.get('streetAddress',''),job_address_city=address.get('addressLocality',''),
             job_address_region=address.get('addressRegion',''),job_address_postal=address.get('postalCode',''),
             pay_display=' | '.join(dict.fromkeys(pagepay)),display_source='detail page compensation display' if pagepay else '',
             jsonld_currency=pay.get('currency',''),jsonld_unit=val.get('unitText',''),jsonld_lower=val.get('minValue',''),
             jsonld_upper=val.get('maxValue',''),jsonld_exact=val.get('value',''),body_dollar_mentions=' | '.join(money_labels),
             description_present='yes',posted_timestamp=project_date(job),posted_source='Indeed JobPosting.datePosted' if project_date(job) else '',
             valid_through=job.get('validThrough',''),status_note='Dollar mentions may include benefits, bonuses or allowances. Only classified pay components support a wage inference.')
    (out_text/(key+'.txt')).write_text(role+'\n'+employer+'\n'+location+'\n'+' | '.join(pagepay)+'\n\n'+narrative+'\n')
with (base / 'source.tsv').open(newline='') as handle:
    expected = {item['source_id'] for item in csv.DictReader(handle, delimiter='\t')}
actual = [item['board_job_key'] for item in details]
if set(actual) != expected or len(actual) != len(expected):
    raise ValueError('run entries differ from source.tsv')
write_tsv(base/'welding-details.tsv',fields,sorted(details,key=lambda r:r['board_job_key']))
write_tsv(base/'welding-receipts.tsv',receipt_fields,sorted(receipts,key=lambda r:r['board_job_key']))
print('Processed',len(details),Counter(r['body_state'] for r in details))
