"""Project the named ICU response bodies into TSVs. No network access."""
import argparse
import csv
import hashlib
import io
import json
import re
import runpy
import tempfile
import zipfile
from collections import defaultdict
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

HERE = Path(__file__).resolve().parent
TRADES = HERE.parents[1] / 'michigan-trades' / 'pilot-2026-11-28'
entity_bytes = runpy.run_path(str(TRADES / 'project-cards.py'))['entity_bytes']
TITLE = re.compile(r'\bdata scientists?\b', re.I)
APPLE = re.compile(r'window\.__staticRouterHydrationData\s*=\s*JSON\.parse\((".*?")\);</script>', re.S)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def write_tsv(base, filename, fields, rows):
    with (base / filename).open('w', newline='', encoding='utf-8') as stream:
        writer = csv.writer(stream, delimiter='\t', lineterminator='\n')
        writer.writerow(fields.split())
        writer.writerows(rows)


def read_runs(root):
    sources = {}
    receipts = []
    for manifest in sorted((HERE / 'searches').glob('*.tsv')):
        with manifest.open() as source:
            for row in csv.DictReader(source, delimiter='\t'):
                key, url = row['source_id'], row['url']
                if key in sources:
                    raise ValueError('duplicate manifest source: ' + key)
                folder = root / manifest.stem / key
                argv = (folder / 'argv.txt').read_text().splitlines()
                if len(argv) != 4 or argv[1:] != ['--http1.1', 'get', url]:
                    raise ValueError('capture argv differs from manifest: ' + key)
                raw = (folder / 'stdout.bin').read_bytes()
                digest = sha(raw)
                if (folder / 'stdout.sha256').read_text().split()[0] != digest:
                    raise ValueError('capture digest mismatch: ' + key)
                fields = [(folder / name).read_text().strip() for name in
                          ('started.utc', 'finished.utc', 'fetch.exit', 'tee.exit')]
                if fields[0] > fields[1]:
                    raise ValueError('capture date order: ' + key)
                entity = entity_bytes(raw)
                sources[key] = (url, entity, fields[2:] == ['0', '0'])
                receipts.append([key, manifest.stem, url, *fields, len(raw), digest, len(entity),
                                 sha(entity), len((folder / 'stderr').read_bytes())])
    return sources, receipts


def apple_search(body):
    match = APPLE.search(body.decode())
    if not match:
        raise ValueError('Apple search payload missing')
    payload = json.loads(json.loads(match.group(1)))
    return payload['loaderData']['search']


def parse_page(source, url, body):
    params = parse_qs(urlsplit(url).query)
    if source.startswith('amazon-'):
        data = json.loads(body)
        echo = json.loads(data['job_posting_search_request'])['jobPostingSearchRequest']
        facets = {f['name']: [v['name'] for v in f['values']] for f in echo['filterFacets']}
        category = 'category[]' in params
        if (data.get('error') or facets.get('normalizedCountryCode') != ['USA'] or
                int(echo['start']) != int(params['offset'][0]) or int(echo['size']) != 100 or
                (category and facets.get('category') != ['Data Science']) or
                (not category and echo['query'] != params['base_query'][0])):
            raise ValueError('Amazon query mismatch: ' + source)
        records = []
        for job in data['jobs']:
            key = job['id_icims']
            if not key.isdigit() or '/jobs/' + key + '/' not in job['job_path'] or job['country_code'] != 'USA':
                raise ValueError('Amazon identity/geography: ' + source)
            team = (job.get('team') or {}).get('label') or ''
            places = [json.loads(place) if isinstance(place, str) else place for place in job['locations']]
            loc = [(p.get('countryIso2a'), p.get('region'), p.get('city'), p.get('type')) for p in places]
            records.append((key, key, 'requisition', job['title'], job['job_category'], team,
                            job['business_category'], job['posted_date'], 'https://www.amazon.jobs' + job['job_path'], loc))
        return ('Amazon category' if category else 'Amazon keyword', int(data['hits']),
                int(echo['start']), int(echo['size']), records)
    if source.startswith('apple-'):
        data = apple_search(body)
        page = int(params['page'][0])
        if (data['page'] != page or data['search'] != params['search'][0] or
                [p['code'] for p in data['filters']['locations']] != ['USA']):
            raise ValueError('Apple query mismatch: ' + source)
        records = []
        for job in data['searchResults']:
            key, variant = job['jobPositionId'], job['reqId']
            if key != job['type'] + '-' + job['positionId'] or not variant.startswith(job['positionId'] + '-'):
                raise ValueError('Apple position / role mapping changed: ' + source)
            loc = [('US' if p['countryID'] == 'iso-country-USA' else p['countryName'],
                    p['stateProvince'], p['name'], 'home office' if job['homeOffice'] else '') for p in job['locations']]
            link = 'https://jobs.apple.com/en-us/details/' + variant + '/' + job['transformedPostingTitle']
            records.append((key, variant, job['type'], job['postingTitle'], '', job['team']['teamName'], '',
                            job['postDateInGMT'], link, loc))
        return ('Apple quoted' if '"' in data['search'] else 'Apple broad', int(data['totalRecords']),
                (page-1)*20, 20, records)
    data = json.loads(body)
    page = int(params.get('page', ['1'])[0])
    size = int(params['pagesize'][0])
    science = 'team' in params
    if (data['page'], data['pageSize']) != (page, size):
        raise ValueError('Uber ignored pagination: ' + source)
    records = []
    for job in data['jobs']:
        if science and 'Science' not in job['Teams']:
            raise ValueError('Uber team filter did not hold: ' + source)
        key = str(job['Id'])
        links = [v['Url'] for v in job['Urls'] if v['Culture'] == 'en-us']
        if key != str(job['Reference']) or '/en/jobs/' + key + '/' not in links:
            raise ValueError('Uber identifier mismatch: ' + source)
        loc = [('US' if p['Country'] == 'United States' else p['Country'], p['Region'], p['City'],
                'remote' if job.get('Remote') else '') for p in job['Locations']]
        records.append((key, key, 'requisition', job['Title'], job.get('AdditionalText'),
                        ' | '.join(job['Teams']), '', job.get('DisplayDate'),
                        'https://jobs.uber.com/en/jobs/' + key + '/', loc))
    return ('Uber Science team' if science else 'Uber all teams', int(data['totalJobs']),
            (page-1)*size, size, records)


def project_jobs(sources, out):
    pages, hits, places = defaultdict(list), [], []
    ids = ['amazon-us-000','amazon-us-end','amazon-category','amazon-category-end',
           'apple-us-01','apple-page-02','apple-quoted-01','apple-quoted-02','uber-api-science-01']
    ids += sorted(k for k in sources if k.startswith('uber-api-all-'))
    for source in ids:
        url, body, success = sources[source]
        if not success:
            raise ValueError('unsuccessful census request: ' + source)
        cell, total, start, size, rows = parse_page(source, url, body)
        pages[cell].append((start, size, total, rows))
        employer = cell.split()[0]
        for rank, (key, variant, kind, title, family, team, business, date, link, locations) in enumerate(rows, start+1):
            hits.append((source, cell, rank, employer, key, variant, kind, title.strip(), int(bool(TITLE.search(title))),
                         family, team, business, date, link))
            for country, region, city, work_mode in locations:
                places.append((source, employer, key, variant, country, region, city, work_mode))
    write_tsv(out, 'appearances.tsv','source_id search_cell rank employer position_id posting_variant record_type title literal_ds_title source_family source_team business_category posted_at url',hits)
    write_tsv(out, 'locations.tsv','source_id employer position_id posting_variant country state_or_region place work_mode_if_explicit',places)
    counts = []
    for cell, parts in sorted(pages.items()):
        parts.sort(key=lambda p:p[0]); total = parts[0][2]
        rows = [r for _,_,_,rs in parts for r in rs]
        variants = {r[1] for r in rows}
        strict = [r for r in rows if TITLE.search(r[3])]
        continuous = [p[0] for p in parts] == list(range(0, len(parts)*parts[0][1], parts[0][1]))
        reconciled = (continuous and all(p[2] == total and len(p[3]) == min(p[1],max(0,total-p[0])) for p in parts)
                      and len(rows) == len(variants) == total)
        if reconciled: coverage = 'reconciled to returned total'
        elif len(rows) < total and cell == 'Apple broad' and continuous: coverage = 'capped at two pages'
        else: coverage = 'partial or inconsistent; see IDs and offsets'
        strict_ids = {r[0] for r in strict}
        us_ids = {r[0] for r in strict if any(p[0] == 'US' for p in r[-1])}
        counts.append((cell,total,len(rows),len(variants),len({r[0] for r in rows}),len(strict),len(strict_ids),
                       len(us_ids),len({r[0] for r in strict if r[2]=='REQ'}) if cell.startswith('Apple') else None,
                       len({r[0] for r in strict if r[2]=='PIPE'}) if cell.startswith('Apple') else None,coverage))
    write_tsv(out,'job-counts.tsv','search_cell provider_hits appearances posting_variants positions literal_title_appearances literal_title_positions literal_title_US_positions Apple_REQ_literal Apple_PIPE_literal coverage',counts)


def member(archive, stem):
    names = {n.lower(): n for n in archive.namelist()}
    for suffix in ('_rv.csv','.csv'):
        if stem+suffix in names:
            return names[stem+suffix]
    raise ValueError('missing survey member: ' + stem)


def project_awards(sources, out):
    rows, totals = [], defaultdict(lambda: [0, set()])
    for year in range(2020, 2025):
        source = 'ipeds-c' + str(year)
        hd = 'ipeds-hd' + str(year)
        if not sources[source][2] or not sources[hd][2]:
            raise ValueError('unsuccessful IPEDS request: ' + str(year))
        with zipfile.ZipFile(io.BytesIO(sources[hd][1])) as directory:
            dirname = member(directory, 'hd'+str(year))
            with directory.open(dirname) as fd:
                encoding = 'utf-8-sig' if fd.peek(3).startswith(b'\xef\xbb\xbf') else 'cp1252'
                institutions = {r['UNITID']: (r['INSTNM'], r['CITY'], r['STABBR']) for r in
                                csv.DictReader(io.TextIOWrapper(fd, encoding=encoding))}
        seen = set()
        with zipfile.ZipFile(io.BytesIO(sources[source][1])) as completions:
            filename = member(completions, 'c'+str(year)+'_a')
            with completions.open(filename) as fd:
                # Completions CSVs have one unbroken numeric/coded row per line. Use the official headers.
                header = next(csv.reader([fd.readline().decode('utf-8-sig')]))
                pos = {k:header.index(k) for k in ('UNITID','CIPCODE','MAJORNUM','AWLEVEL','CTOTALT','XCTOTALT')}
                for line in fd:
                    if b'30.70' not in line and b'30.71' not in line: continue
                    fields = next(csv.reader([line.decode('ascii')]))
                    code = fields[pos['CIPCODE']]
                    if not re.fullmatch(r'30\.(70|71)\d\d', code): continue
                    if int(fields[pos['AWLEVEL']]) != 7 or int(fields[pos['MAJORNUM']]) != 1:
                        continue
                    unit = fields[pos['UNITID']]
                    if (unit, code) in seen: raise ValueError('duplicate institution-CIP-year: ' + repr((year,unit,code)))
                    seen.add((unit,code))
                    awards = int(fields[pos['CTOTALT']]); flag = fields[pos['XCTOTALT']]
                    if awards < 0: raise ValueError('negative or missing total')
                    inst,city,state = institutions.get(unit, ('','',''))
                    rows.append((year,source,filename,hd,dirname,unit,inst,city,state,code,7,1,flag,awards))
                    for group in [code[:5],code]:
                        for area in ['ALL_IPEDS',state or 'unknown']:
                            result = totals[year,group,area]; result[0] += awards
                            if awards: result[1].add(unit)
    write_tsv(out,'award-rows.tsv','year_end source_id completions_member directory_source directory_member unitid institution city state cip award_level major_number response_flag awards',sorted(rows))
    write_tsv(out,'award-counts.tsv','year_end cip_or_family institution_geography awards positive_awarding_institutions',
              [(y,g,a,s,len(u)) for (y,g,a),(s,u) in sorted(totals.items())])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('raw_runs', type=Path)
    parser.add_argument('new_output_directory', type=Path)
    args = parser.parse_args()
    sources, receipts = read_runs(args.raw_runs)
    target = args.new_output_directory
    if target.exists():
        parser.error('output directory already exists')
    with tempfile.TemporaryDirectory(dir=target.parent) as work:
        staged = Path(work) / 'projection'
        staged.mkdir()
        project_jobs(sources, staged)
        project_awards(sources, staged)
        write_tsv(staged, 'captures.tsv', 'source_id manifest url start_utc finish_utc fetch_exit tee_exit raw_bytes raw_sha256 entity_bytes entity_sha256 stderr_bytes', receipts)
        staged.rename(target)

if __name__ == '__main__':
    main()
