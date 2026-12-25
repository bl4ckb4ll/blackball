#!/usr/bin/env python3
"""Offline command-boundary fixture. No networking or publisher code."""
import html
import json
import os
from pathlib import Path
import sys
import time
from urllib.parse import parse_qs, urlencode, urlsplit


FIRST = "1000000000000001"
SECOND = "2000000000000002"
OLDER = "3000000000000003"
DALLAS = "4000000000000004"
FIFTH = "5000000000000005"
UNRELATED = "6000000000000006"
REDIRECT = "7000000000000007"
MAIN = "https://www.indeed.com/jobs?"
JOB = "https://www.indeed.com/viewjob?"


def search(query, page=0):
    arguments = {"q": query, "l": "Ann Arbor, MI", "radius": 35}
    if page:
        arguments["start"] = page * 10
    return MAIN + urlencode(arguments)


def make_card(job_key, date, pay="$24 an hour"):
    return {
        "jobkey": job_key,
        "title": "Welder",
        "company": "Example Tools and Fixtures",
        "formattedLocation": "Ann Arbor, MI 48104",
        "jobLocationCity": "Ann Arbor",
        "jobLocationState": "MI",
        "jobLocationPostal": "48104",
        "pubDate": date,
        "createDate": date - 172800000,
        "salarySnippet": {"text": pay, "source": "EMPLOYER_PROVIDED"},
        "extractedSalary": {"type": "hourly", "value": 24},
        "sponsored": False,
        "expired": False,
    }


def listing(query, cards, next_url=None, result_count=None, noise=""):
    model = {"results": cards, "what": query, "where": "ann arbor, mi"}
    if result_count is not None:
        model["totalJobCount"] = result_count
    payload = json.dumps({"metaData": {"mosaicProviderJobCardsModel": model}})
    navigation = ""
    if next_url:
        relative = next_url.removeprefix("https://www.indeed.com")
        navigation = (
            '<a data-testid="pagination-page-next" aria-label="Next Page" '
            f'href="{html.escape(relative, quote=True)}">Next</a>'
        )
    return (
        "<!DOCTYPE html><html><head><title>Example Jobs</title></head>"
        f'<body><script>window.mosaic.providerData["mosaic-provider-jobcards"] = '
        f"{payload};</script>{navigation}{noise}</body></html>"
    ).encode()


def job(job_key, mirror="", actual_state="MI"):
    locality = "Ann Arbor" if actual_state == "MI" else "Dallas"
    postal = "48104" if actual_state == "MI" else "75201"
    street = "10 Synthetic Way" if actual_state == "MI" else "20 Synthetic Avenue"
    date = "2026-10-09" if job_key != OLDER else "2025-01-01"
    if mirror == "date_revision":
        date = "2026-10-10"
    description = (
        f"Fit and weld workholding assemblies for the {locality}, {actual_state} shop. "
        "Read engineering drawings, inspect finished seams, and record the production run."
    )
    schema = {
        "@context": "https://schema.org",
        "@type": "JobPosting",
        "title": "Welder",
        "hiringOrganization": {"@type": "Organization", "name": "Example Tools and Fixtures"},
        "datePosted": date,
        "baseSalary": {
            "@type": "MonetaryAmount",
            "currency": "USD",
            "value": {"@type": "QuantitativeValue", "value": 24, "unitText": "HOUR"},
        },
        "jobLocation": {
            "@type": "Place",
            "address": {
                "@type": "PostalAddress",
                "streetAddress": street,
                "addressLocality": locality,
                "addressRegion": actual_state,
                "postalCode": postal,
            },
        },
        "description": description,
    }
    claimed = JOB + urlencode({"jk": job_key})
    marker = f'<!-- {html.escape(mirror)} presentation -->' if mirror else ''
    return (
        "<!DOCTYPE html><html><head><title>Welder at Example Tools and Fixtures</title>"
        f'<link rel="canonical" href="{html.escape(claimed, quote=True)}">'
        f'<meta property="og:url" content="{html.escape(claimed, quote=True)}">'
        f'<script type="application/ld+json">{json.dumps(schema)}</script></head>'
        f'<body>{marker}<div id="jobDescriptionText">{description}</div>'
        '<div data-testid="structured-job-summary">$24 an hour</div></body></html>'
    ).encode()


def execute(url, control):
    path = urlsplit(url)
    params = parse_qs(path.query)
    if path.netloc == "careers.example.invalid":
        return b'<!DOCTYPE html><html><title>Example careers</title><body>One job is listed here.</body></html>'
    if path.netloc != "www.indeed.com" or path.scheme != "https":
        raise ValueError(f"unexpected fixture origin: {url}")
    if path.path == "/viewjob":
        key, = params["jk"]
        if key in {FIRST, SECOND, OLDER}:
            return job(key, mirror=params.get("from", [""])[0])
        if key == DALLAS:
            return job(key, actual_state="TX")
        if key == UNRELATED:
            return job(SECOND)
        if key == REDIRECT:
            return listing("welder", [make_card(SECOND, 1793318400000)], result_count=1)
        raise ValueError(f"unexpected detail fixture: {url}")
    if path.path != "/jobs":
        raise ValueError(f"unexpected search fixture: {url}")
    query, = params["q"]
    page = int(params.get("start", ["0"])[0]) // 10
    if query == "welder":
        if page == 1 and (control / "hold").exists():
            # Leave an incomplete transport receipt on the real output path.
            sys.stdout.buffer.write(b"200\r\n<!DOCTYPE html>\r\n")
            sys.stdout.buffer.flush()
            entered = control / "entered.pending"
            entered.write_text(str(os.getpid()) + "\n")
            entered.rename(control / "entered")
            time.sleep(90)
        if page == 0:
            cards = [
                make_card(FIRST, 1793318400000), make_card(SECOND, 1793318400000),
                make_card(OLDER, 1735689600000), make_card(DALLAS, 1793318400000),
            ]
            return listing(query, cards, search(query, 1), 24)
        if page in {1, 2}:
            # Same IDs and order on pages two and three, with distinct response bytes.
            cards = [make_card(FIRST, 1793404800000, "$25 an hour"),
                     make_card(FIFTH, 1793404800000)]
            if page == 2:
                # The repeated roster refreshes one publication timestamp in place.
                cards[0]["pubDate"] += 86400000
            return listing(query, cards, search(query, page + 1), 24, f"<!-- capture variant {page} -->")
    if page == 0:
        small = [make_card(FIRST, 1793318400000)]
        if query == "industrial electrician":
            return listing(query, [], result_count=0, noise="<p>0 jobs found</p>")
        if query == "diesel technician":
            return listing(query, [], result_count=17)
        if query == "tig welder":
            return listing(query, small + small)
        if query == "automotive technician":
            return b"100\r\n<!DOCTYPE html>\r\n"
        if query == "hvac installer":
            return b"<!DOCTYPE html><html><title>Just a moment...</title><body>Verify you are human</body></html>"
        if query == "plumber":
            return b"Upgrade Required\r\n"
        if query == "robotics technician":
            return listing(query, small, search(query, 1), 42)
        if query == "pipefitter":
            print("synthetic network failure", file=sys.stderr)
            raise SystemExit(7)
        if query == "fabricator":
            return b"<!DOCTYPE html><html><head><title>Known fixture</title></head><body>No payload</body></html>"
        if query == "weld inspector":
            return b'<!DOCTYPE html><html><body><script>window.mosaic.providerData["mosaic-provider-jobcards"] = {'
    raise ValueError(f"unexpected fixture cursor: {url}")


def main():
    if len(sys.argv) != 4 or sys.argv[1:3] != ["--http1.1", "get"]:
        raise ValueError(f"unexpected ICU command: {sys.argv!r}")
    control = Path(os.environ["ICU_FIXTURE_CONTROL"])
    url = sys.argv[3]
    with (control / "requests").open("a", encoding="utf-8") as stream:
        stream.write(url + "\n")
    sys.stdout.buffer.write(execute(url, control))


if __name__ == "__main__":
    main()
