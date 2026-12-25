"""Project one verified ICU capture into page, board-card and posting facts."""
import argparse
import csv
from decimal import Decimal
import hashlib
import json
from pathlib import Path
import re
import runpy
from urllib.parse import parse_qs, unquote, urljoin, urlsplit

from lxml import etree, html


PAGE_FIELDS = (
    'state row_count ordered_keys_sha256 next_url reported_total '
    'raw_sha256 entity_sha256 note'
).split()
CARD_FIELDS = (
    'index_source rank_in_payload board_job_key detail_url display_title '
    'advertiser_display_name location_display city state postal_code '
    'publisher_pubdate_utc publisher_created_utc board_wage_text board_wage_source '
    'board_wage_unit board_extracted_min board_extracted_max board_extracted_value '
    'sponsored expired_in_index'
).split()
DETAIL_FIELDS = (
    'source_id board_job_key source_url identity_source display_title '
    'advertiser_display_name publisher_posted publisher_valid_through '
    'location_display city state postal_code street_address board_wage_unit '
    'board_extracted_min board_extracted_max board_extracted_value description_sha256'
).split()
BOARD_HOSTS = {'indeed.com', 'www.indeed.com'}
KEY = re.compile(r'[0-9a-f]{16}')
SEARCH_SLUG = re.compile(r'/q-(.+?)-l-(.+)-jobs\.html')
INITIAL_DATA = re.compile(r'window\._initialData\s*=\s*')
HTML_END = re.compile(r'</html\s*>\s*(?:<!--.*?-->\s*)*\Z', re.I | re.S)
CHALLENGE_TITLE = re.compile(
    r'^(?:just a moment|attention required|access denied|verify (?:you are|that you are)|'
    r'forbidden|request blocked|security check|human verification)\b', re.I
)
BLOCK_NODES = '//*[@id="cf-challenge-running" or @id="challenge-form" or @id="px-captcha"]'


class Rejected(ValueError):
    def __init__(self, state, note):
        super().__init__(note)
        self.state = state


def sha256(value):
    return hashlib.sha256(value).hexdigest()


def tsv(path, columns, rows):
    with path.open('w', encoding='utf-8', newline='') as stream:
        writer = csv.writer(stream, delimiter='\t', lineterminator='\n')
        writer.writerow(columns)
        writer.writerows(rows)


def argument(query, name):
    values = query.get(name, [])
    if len(values) == 1:
        return values[0]
    return ''


def board_url(url):
    try:
        parts = urlsplit(url)
    except ValueError:
        return None
    if parts.scheme != 'https' or parts.netloc.casefold() not in BOARD_HOSTS or parts.fragment:
        return None
    return parts


def joined_url(base, href):
    try:
        return urljoin(base, href)
    except ValueError:
        return ''


def job_key(url):
    parts = board_url(url)
    if parts is None or parts.path != '/viewjob':
        return ''
    value = argument(parse_qs(parts.query, keep_blank_values=True), 'jk')
    return value if KEY.fullmatch(value) else ''


def folded(value):
    return ' '.join(data_text(value).casefold().split())


def data_text(value):
    return value if isinstance(value, str) else ''


def search_target(url):
    parts = board_url(url)
    if parts is None:
        raise Rejected('unverified_identity', 'Not a supported HTTPS Indeed search URL')
    query = parse_qs(parts.query, keep_blank_values=True)
    if parts.path == '/jobs':
        what, where = (argument(query, key) for key in ('q', 'l'))
    else:
        slug = SEARCH_SLUG.fullmatch(parts.path)
        if not slug:
            raise Rejected('unverified_identity', 'Not a supported Indeed search path')
        what, where = (unquote(value).replace('-', ' ') for value in slug.groups())
    # Subsequent pages need an explicit forward cursor. The initial request may omit it.
    offset = argument(query, 'start') if 'start' in query else '0'
    if not what or not where or not re.fullmatch(r'[0-9]+', offset):
        raise Rejected('unverified_identity', 'Search target lacks a distinct term, place or valid cursor')
    return folded(what), folded(where), int(offset), query


def next_page(document, url, target):
    links = document.xpath('//a[@data-testid="pagination-page-next"]/@href')
    if not links:
        return '', 'No visible publisher next link'
    candidates = {joined_url(url, href) for href in links}
    rejected = '', 'Visible publisher next link is ambiguous, nonadvancing or out of scope'
    if len(candidates) != 1:
        return rejected
    candidate = candidates.pop()
    parts = board_url(candidate)
    if parts is None or parts.netloc.casefold() != urlsplit(url).netloc.casefold() or parts.path != '/jobs':
        return rejected
    try:
        what, where, offset, query = search_target(candidate)
    except Rejected:
        return rejected
    current_what, current_where, current_offset, current_query = target
    if (what, where) != (current_what, current_where) or offset <= current_offset:
        return rejected
    # The board can make its implicit radius explicit in its link. Once a
    # restriction has been named, the next link must preserve it.
    scope_keys = ('radius', 'sort', 'fromage', 'sc', 'jt')
    if set(query) - {'q', 'l', 'start', 'from', 'forceLocation', *scope_keys}:
        return rejected
    if any(current_query.get(key) != query.get(key)
           for key in scope_keys if key in current_query):
        return rejected
    return candidate, 'Visible publisher next link preserves the search term and place'


def publisher_total(source, model):
    totals = [model.get('totalJobCount')]
    match = INITIAL_DATA.search(source)
    if match:
        try:
            initial, _ = json.JSONDecoder().raw_decode(source, match.end())
            if isinstance(initial, dict):
                totals.append(initial.get('totalJobCount'))
        except ValueError:
            pass
    values = {value for value in totals if type(value) is int and value >= 0}
    return values.pop() if len(values) == 1 else ''


def read_index(source_id, request_url, source, document, pilot):
    target = search_target(request_url)
    marker = pilot['MARKER'].search(source)
    if not marker:
        raise Rejected('unverified_identity', 'No authorized job-card list found')
    try:
        payload, _ = json.JSONDecoder().raw_decode(source, marker.end())
        model = payload['metaData']['mosaicProviderJobCardsModel']
        if not isinstance(model['results'], list):
            raise TypeError('results is not a list')
    except (KeyError, TypeError, ValueError) as error:
        raise Rejected('malformed_payload', 'Job-card data did not decode to a results array') from error
    seen_target = folded(model.get('what')), folded(model.get('where'))
    if seen_target != target[:2]:
        raise Rejected('identity_conflict', 'Publisher search term or place differs from the requested search')
    try:
        rows = list(pilot['projected_rows'](source_id, source.encode('utf-8')))
    except (AttributeError, KeyError, TypeError, ValueError, OverflowError, OSError) as error:
        raise Rejected('malformed_payload', 'Publisher result list has invalid, duplicate or incomplete cards') from error
    total = publisher_total(source, model)
    following, note = next_page(document, request_url, target)
    if target[2] > 0 and model.get('pageNumber') == 1:
        following = ''
        note = 'Publisher reported the first page in response to a later cursor'
    digest = sha256(''.join(f'{row[2]}\n' for row in rows).encode('utf-8'))
    if not rows:
        if total == 0 and not following:
            return 'explicit_zero', 0, digest, '', total, 'Publisher array is empty and total is zero', [], []
        return 'pagination_unresolved', '', '', following, total, 'Empty array without a verified zero', [], []
    state = 'index_page' if following else 'pagination_unresolved'
    return state, len(rows), digest, following, total, note, rows, []


def job_objects(data):
    if isinstance(data, list):
        for item in data:
            yield from job_objects(item)
    elif isinstance(data, dict):
        if data.get('@type') == 'JobPosting':
            yield data
        yield from job_objects(data.get('@graph'))


def mapping(value):
    return value if isinstance(value, dict) else {}


def clean(value):
    return ' '.join(data_text(value).split())


def visible_nodes(nodes):
    return [
        clean(part) for node in nodes
        for part in node.xpath('.//text()[not(ancestor::style or ancestor::script)]')
        if clean(part)
    ]


def structured_address(value):
    if isinstance(value, list) and len(value) == 1:
        value = value[0]
    return mapping(mapping(value).get('address'))


def read_ad(source_id, request_url, source, document, pilot):
    requested = job_key(request_url)
    if not requested:
        raise Rejected('unverified_identity', 'Request did not identify one Indeed job key')
    canonical = document.xpath('//link[@rel="canonical"]/@href')
    social = document.xpath('//meta[@property="og:url"]/@content')
    claims = {
        key for url in canonical + social if (key := job_key(joined_url(request_url, url)))
    }
    if claims - {requested}:
        raise Rejected('identity_conflict', 'Publisher job URL asserts a different job key')
    if pilot['MARKER'].search(source) and requested not in claims:
        raise Rejected('redirect_to_index', 'Job request returned an Indeed job-card search page')
    if requested not in claims:
        raise Rejected('unverified_identity', 'Publisher job links do not establish the requested key')
    identity_sources = [
        name for name, urls in [('canonical', canonical), ('og:url', social)]
        if any(job_key(joined_url(request_url, url)) == requested for url in urls)
    ]
    jobs = []
    for text in document.xpath('//script[@type="application/ld+json"]/text()'):
        try:
            jobs.extend(job_objects(json.loads(text, parse_float=Decimal)))
        except ValueError:
            continue
    if len(jobs) > 1:
        raise Rejected('unverified_identity', 'Publisher source contains multiple typed postings')
    job = jobs[0] if jobs else {}
    title = clean(job.get('title')) or ' '.join(visible_nodes(
        document.xpath('//*[@data-testid="vj-job-title"]')
    ))
    metadata = visible_nodes(document.xpath('//*[@data-testid="company-info-metadata"]'))
    employer = clean(mapping(job.get('hiringOrganization')).get('name')) or next(iter(metadata), '')
    address = structured_address(job.get('jobLocation'))
    street, city, region, postal = (
        clean(address.get(field))
        for field in ('streetAddress', 'addressLocality', 'addressRegion', 'postalCode')
    )
    location = ', '.join(value for value in (street, city, region, postal) if value)
    if not location and len(metadata) > 1:
        location = metadata[-1]
    desc = document.xpath(
        '//*[@id="react-native-html-content" or @id="jobDescriptionText" '
        'or contains(concat(" ",normalize-space(@class)," ")," simple-job-description-html ")]'
    )
    fragment = data_text(job.get('description'))
    if not desc and fragment.strip():
        try:
            desc = [html.fragment_fromstring(fragment, create_parent='div')]
        except etree.ParserError as error:
            raise Rejected('malformed_payload', 'Structured posting body is malformed') from error
    narrative = ' '.join(visible_nodes(desc[:1]))
    if not title or not employer or len(narrative) < 65:
        raise Rejected('unverified_identity', 'Matched job link lacks a substantive posting description or employer')
    pay = mapping(mapping(job.get('baseSalary')).get('value'))
    pay_values = [
        value if type(value) in (str, int, Decimal) else ''
        for value in (pay.get('minValue'), pay.get('maxValue'), pay.get('value'))
    ]
    facts = (
        source_id, requested, request_url, ' + '.join(identity_sources), title, employer,
        data_text(job.get('datePosted')), data_text(job.get('validThrough')), location,
        city, region, postal, street, data_text(pay.get('unitText')), *pay_values,
        sha256(narrative.encode('utf-8')),
    )
    return (
        'matched_ad', 1, sha256((requested + '\n').encode('utf-8')), '', '',
        'Publisher job links and substantive posting match the requested key', [], [facts],
    )


def verified_entity(capture, request_url, pilot, report):
    try:
        raw = (capture / 'stdout.bin').read_bytes()
        report['raw_sha256'] = sha256(raw)
        recorded_hash = (capture / 'stdout.sha256').read_text(encoding='utf-8').split()[0]
        arguments = (capture / 'argv.txt').read_text(encoding='utf-8').splitlines()
        fetch_exit = int((capture / 'fetch.exit').read_text(encoding='utf-8'))
        tee_exit = int((capture / 'tee.exit').read_text(encoding='utf-8'))
    except (OSError, ValueError, IndexError) as error:
        raise Rejected('receipt_invalid', 'Capture receipt is missing or invalid') from error
    if recorded_hash != report['raw_sha256'] or arguments[-1:] != [request_url]:
        raise Rejected('receipt_invalid', 'Capture digest or requested URL differs from its receipt')
    if fetch_exit or tee_exit:
        raise Rejected('fetch_failed', f'ICU/timeout exit {fetch_exit}; tee exit {tee_exit}')
    try:
        entity = pilot['entity_bytes'](raw)
    except ValueError as error:
        raise Rejected('incomplete_framing', 'Transfer framing is incomplete or malformed') from error
    report['entity_sha256'] = sha256(entity)
    return entity


def inspect(kind, source_id, request_url, capture, pilot, report):
    entity = verified_entity(capture, request_url, pilot, report)
    if entity.strip().lower() == b'upgrade required':
        raise Rejected('transport_rejected', 'Publisher or intermediary returned Upgrade Required')
    if not entity.strip():
        raise Rejected('incomplete_document', 'Capture contains no entity content')
    if entity.strip().lower() in (b'forbidden', b'access denied', b'request blocked'):
        raise Rejected('access_challenge', 'Publisher or intermediary returned an access rejection')
    try:
        source = entity.decode('utf-8', errors='replace' if kind == 'unparsed' else 'strict')
    except UnicodeDecodeError as error:
        raise Rejected('malformed_payload', 'Publisher entity is not valid UTF-8') from error
    try:
        document = html.fromstring(source)
    except (ValueError, etree.ParserError) as error:
        if kind == 'unparsed':
            raise Rejected('unparsed_source', 'Capture retained for a source without an approved parser') from error
        raise Rejected('incomplete_document', 'Captured entity did not parse as HTML') from error
    title = document.xpath('string(//title)').strip()
    if CHALLENGE_TITLE.search(title) or document.xpath(BLOCK_NODES):
        raise Rejected('access_challenge', 'Publisher returned a recognizable access challenge')
    if kind == 'unparsed':
        raise Rejected('unparsed_source', 'Capture retained for a source without an approved parser')
    if not HTML_END.search(source):
        raise Rejected('incomplete_document', 'Expected a complete HTML document ending at its closing tag')
    if kind == 'indeed-index':
        return read_index(source_id, request_url, source, document, pilot)
    return read_ad(source_id, request_url, source, document, pilot)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pilot_dir', type=Path)
    parser.add_argument('source_kind', choices=['indeed-index', 'indeed-ad', 'unparsed'])
    parser.add_argument('source_id')
    parser.add_argument('request_url')
    parser.add_argument('capture_dir', type=Path)
    parser.add_argument('projection_dir', type=Path)
    args = parser.parse_args()
    pilot = runpy.run_path(str(args.pilot_dir / 'project-cards.py'))
    if pilot['FIELDS'] != CARD_FIELDS:
        raise ValueError('Frozen pilot card fields do not match the collector contract')
    report = dict.fromkeys(PAGE_FIELDS, '')
    cards, details = [], []
    try:
        state, count, digest, next_url, total, note, cards, details = inspect(
            args.source_kind, args.source_id, args.request_url, args.capture_dir, pilot, report
        )
        report.update(state=state, row_count=count, ordered_keys_sha256=digest, next_url=next_url,
                      reported_total=total, note=note)
    except Rejected as error:
        report.update(state=error.state, note=str(error))
    args.projection_dir.mkdir(parents=True, exist_ok=True)
    tsv(args.projection_dir / 'cards.tsv', CARD_FIELDS, cards)
    tsv(args.projection_dir / 'detail.tsv', DETAIL_FIELDS, details)
    tsv(args.projection_dir / 'page.tsv', PAGE_FIELDS, [[report[field] for field in PAGE_FIELDS]])


if __name__ == '__main__':
    main()
