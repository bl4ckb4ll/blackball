#!/usr/bin/env python3
"""Run the real Grease collector with deterministic, offline ICU responses."""
import argparse
from collections import Counter
import csv
import hashlib
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
from tempfile import TemporaryDirectory
import time
from urllib.parse import urlencode


FIELDS = (
    "cell_id", "trade", "query", "geography", "channel", "window",
    "url", "page_limit", "cursor_policy",
)
WINDOW = "2025-11-29..2026-11-28"
FIRST = "1000000000000001"
SECOND = "2000000000000002"
OLDER = "3000000000000003"
DALLAS = "4000000000000004"
FIFTH = "5000000000000005"
UNRELATED = "6000000000000006"
REDIRECT = "7000000000000007"
FIRST_APPEARANCES = [FIRST, SECOND, OLDER, DALLAS, FIRST, FIFTH]
EXPECT = {
    "00-paged": "repeated_page",
    "10-zero": "explicit_zero",
    "11-empty-with-results": "pagination_unresolved",
    "20-duplicate": "malformed_payload",
    "21-chunk-truncated": "incomplete_framing",
    "22-document-truncated": "incomplete_document",
    "23-missing-payload": "unverified_identity",
    "24-challenge": "access_challenge",
    "25-upgrade-required": "transport_rejected",
    "26-request-failed": "fetch_failed",
    "30-capped": "capped",
    "40-detail-original": "matched_ad",
    "41-detail-mirror": "matched_ad",
    "42-detail-mirror": "matched_ad",
    "43-detail-same-title": "matched_ad",
    "44-detail-older": "matched_ad",
    "45-detail-dallas": "matched_ad",
    "46-detail-revised": "matched_ad",
    "46-detail-wrong-key": "identity_conflict",
    "47-detail-index": "redirect_to_index",
    "50-direct": "unparsed_source",
}
INDEX_FIXTURES = (
    ("00-paged", "welding-fabrication", "welder", 5),
    ("10-zero", "electrician", "industrial electrician", 4),
    ("11-empty-with-results", "automotive-service", "diesel technician", 1),
    ("20-duplicate", "welding-fabrication", "tig welder", 1),
    ("21-chunk-truncated", "automotive-service", "automotive technician", 1),
    ("22-document-truncated", "welding-fabrication", "weld inspector", 1),
    ("23-missing-payload", "welding-fabrication", "fabricator", 1),
    ("24-challenge", "hvac-refrigeration", "hvac installer", 1),
    ("25-upgrade-required", "plumbing-pipefitting", "plumber", 1),
    ("26-request-failed", "plumbing-pipefitting", "pipefitter", 1),
    ("30-capped", "robotics-mechatronics", "robotics technician", 1),
)
DETAIL_FIXTURES = (
    ("40-detail-original", FIRST, ""),
    ("41-detail-mirror", FIRST, "partner_one"),
    ("42-detail-mirror", FIRST, "partner_two"),
    ("43-detail-same-title", SECOND, ""),
    ("44-detail-older", OLDER, ""),
    ("45-detail-dallas", DALLAS, ""),
    ("46-detail-revised", FIRST, "date_revision"),
    ("46-detail-wrong-key", UNRELATED, ""),
    ("47-detail-index", REDIRECT, ""),
)


def search_url(query, start=0):
    arguments = {"q": query, "l": "Ann Arbor, MI", "radius": 35}
    if start:
        arguments["start"] = start
    return "https://www.indeed.com/jobs?" + urlencode(arguments)


def direct_url(key, origin):
    arguments = {"jk": key}
    if origin:
        arguments["from"] = origin
    return "https://www.indeed.com/viewjob?" + urlencode(arguments)


def write_manifest(path):
    with path.open("w", newline="", encoding="utf-8") as stream:
        writer = csv.writer(stream, delimiter="\t", lineterminator="\n")
        writer.writerow(FIELDS)
        for cell, trade, query, limit in INDEX_FIXTURES:
            writer.writerow((cell, trade, query, "Ann Arbor, MI", "job_board", WINDOW,
                             search_url(query), limit, "indeed"))
        for cell, key, origin in DETAIL_FIXTURES:
            writer.writerow((cell, "welding-fabrication", "welder", "Ann Arbor, MI",
                             "job_board", WINDOW, direct_url(key, origin), 1, "indeed_ad"))
        writer.writerow(("50-direct", "welding-fabrication", "welder", "Ann Arbor, MI",
                         "direct_employer", WINDOW, "https://careers.example.invalid/jobs",
                         1, "source_probe"))


def read_tsv(path):
    with path.open(newline="", encoding="utf-8") as stream:
        return list(csv.DictReader(stream, delimiter="\t"))


def require(condition, diagnostic):
    if not condition:
        raise AssertionError(diagnostic)


def projection(run, cell, number, table):
    return run / "cells" / cell / f"{number:06d}" / "projection" / (table + ".tsv")


def capture(run, cell, number=1):
    return run / "cells" / cell / f"{number:06d}" / "capture"


def raw_digest(raw):
    return hashlib.sha256(raw.read_bytes()).hexdigest()


def assert_version_oracle(run, ads, detail, repeated):
    versions = read_tsv(run / "posting-versions.tsv")
    require(len(versions) == len(ads) + len(detail) + len(repeated),
            "each retained factual observation must have a version coordinate")
    observed = Counter((row["observation_kind"], row["board_job_key"],
                        row["cell_id"], row["page_number"]) for row in versions)
    expected = Counter(("index_card", row["board_job_key"], row["cell_id"], row["page_number"])
                       for row in ads)
    expected.update(("posting_detail", row["board_job_key"], row["cell_id"], row["page_number"])
                    for row in detail)
    expected.update(("repeated_index_card", row["board_job_key"], row["cell_id"], row["page_number"])
                    for row in repeated)
    require(observed == expected, "posting versions lost or duplicated underlying observations")
    require(all(len(row["version_sha256"]) == 64 and
                all(char in "0123456789abcdef" for char in row["version_sha256"])
                for row in versions), "posting versions contain a malformed digest")
    first_versions = {row["cell_id"]: row["version_sha256"] for row in versions
                      if row["board_job_key"] == FIRST and row["observation_kind"] == "posting_detail"}
    mirror_cells = ("40-detail-original", "41-detail-mirror", "42-detail-mirror")
    mirror_versions = {first_versions[cell] for cell in mirror_cells}
    require(len(mirror_versions) == 1, "identical mirror facts have different version digests")
    require(first_versions["46-detail-revised"] not in mirror_versions,
            "changing the publisher date alone did not produce a new detail version")
    known = {row["cell_id"]: row for row in detail if row["board_job_key"] == FIRST}
    original = known["40-detail-original"]
    revision = known["46-detail-revised"]
    differing = {key for key in original if original[key] != revision[key]}
    require(differing == {"cell_id", "source_id", "source_url", "publisher_posted"} and
            (original["publisher_posted"], revision["publisher_posted"]) ==
            ("2026-10-09", "2026-10-10"), "date-only fixture unexpectedly changed other facts")
    index_versions = [row["version_sha256"] for row in versions if row["board_job_key"] == FIRST and
                      row["observation_kind"] == "index_card" and row["cell_id"] == "00-paged"]
    require(len(set(index_versions)) == 2, "conflicting index versions collapsed")
    repeated_versions = [row["version_sha256"] for row in versions if row["board_job_key"] == FIRST and
                         row["observation_kind"] == "repeated_index_card"]
    require(len(repeated_versions) == 1 and repeated_versions[0] not in index_versions,
            "repeated page date revision was confused with a retained index version")


def verify_digest_list(folder, name):
    filenames = set()
    for line in (folder / name).read_text(encoding="utf-8").splitlines():
        digest, path = line.split("  ", 1)
        require(path not in filenames and digest == raw_digest(folder / path),
                f"{name}: duplicate or mismatched checksum for {path}")
        filenames.add(path)
    return filenames


def assert_oracle(run, projection_sha):
    rows = read_tsv(run / "cells.tsv")
    observed = {row["cell_id"]: row for row in rows}
    found_states = {key: row["terminal_state"] for key, row in observed.items()}
    require(len(rows) == len(EXPECT), f"expected {len(EXPECT)} cell receipts, got {len(rows)}")
    require(found_states == EXPECT, f"terminal outcomes differ: {found_states!r}")
    require(observed["00-paged"]["attempts"] == "3", "repeat page lacked capture evidence")
    require(observed["30-capped"]["attempts"] == "1", "advertised next page exceeded page cap")
    require(observed["30-capped"]["next_url"] == search_url("robotics technician", 10),
            "page cap erased the unused publisher cursor")
    ads = read_tsv(run / "postings.tsv")
    paged = [entry for entry in ads if entry["cell_id"] == "00-paged"]
    require([row["board_job_key"] for row in paged] == FIRST_APPEARANCES,
            f"unexpected aggregate discovery IDs: {paged!r}")
    require([int(row["page_number"]) for row in paged] == [1, 1, 1, 1, 2, 2],
            "repeated page leaked into aggregate discovery")
    require(len(ads) == 7 and {row["cell_id"] for row in ads} == {"00-paged", "30-capped"},
            "rejected, empty or detail pages leaked into the discovery facts")
    revised = [row for row in paged if row["board_job_key"] == FIRST]
    require([row["board_wage_text"] for row in revised] == ["$24 an hour", "$25 an hour"],
            "a changed publisher advertisement version was erased")
    require(revised[0]["publisher_pubdate_utc"] != revised[1]["publisher_pubdate_utc"],
            "conflicting index dates were collapsed")
    p2 = read_tsv(projection(run, "00-paged", 2, "cards"))
    p3 = read_tsv(projection(run, "00-paged", 3, "cards"))
    require([row["board_job_key"] for row in p2] == [FIRST, FIFTH] ==
            [row["board_job_key"] for row in p3], "repeated page failed to retain its raw projection")
    require(raw_digest(capture(run, "00-paged", 2) / "stdout.bin") !=
            raw_digest(capture(run, "00-paged", 3) / "stdout.bin"),
            "repeated page fixture merely tested exact payload bytes")
    require({field for field in p2[0] if p2[0][field] != p3[0][field]} == {
        "publisher_pubdate_utc",
    } and p2[1] == p3[1], "repeated roster fixture should change exactly one card date")
    repeated = read_tsv(run / "repeated-observations.tsv")
    require(len(repeated) == 1 and repeated[0]["cell_id"] == "00-paged" and
            int(repeated[0]["page_number"]) == 3 and
            all(repeated[0][field] == value for field, value in p3[0].items()),
            "repeated roster discarded the changed card or included the unchanged one")
    detail = read_tsv(run / "detailed-postings.tsv")
    require(Counter(row["board_job_key"] for row in detail) ==
            Counter({FIRST: 4, SECOND: 1, OLDER: 1, DALLAS: 1}),
            "mirror identity or distinct same-title detail IDs were lost")
    firsts = [row for row in detail
              if row["board_job_key"] == FIRST and row["cell_id"] != "46-detail-revised"]
    require(len({row["source_url"] for row in firsts}) == 3 and
            len({row["description_sha256"] for row in firsts}) == 1,
            "fixture mirrors did not preserve independent requested URLs and one description")
    same_site = [row for row in detail if row["board_job_key"] in {FIRST, SECOND, OLDER}]
    require({row["street_address"] for row in same_site} == {"10 Synthetic Way"} and
            {row["display_title"] for row in same_site} == {"Welder"} and
            {row["publisher_posted"] for row in same_site} == {"2026-10-09", "2026-10-10", "2025-01-01"},
            "same title/site distinct requisitions or their posted dates were collapsed")
    dallas_card = next(row for row in paged if row["board_job_key"] == DALLAS)
    dallas_detail = next(row for row in detail if row["board_job_key"] == DALLAS)
    require((dallas_card["city"], dallas_card["state"]) == ("Ann Arbor", "MI"),
            "the original board location disappeared")
    require((dallas_detail["city"], dallas_detail["state"], dallas_detail["street_address"]) ==
            ("Dallas", "TX", "20 Synthetic Avenue"),
            "the literal Texas jobsite was overwritten by the Michigan search label")
    for case in ("24-challenge", "25-upgrade-required", "26-request-failed"):
        folder = capture(run, case)
        require((folder / "tee.exit").read_text().strip() == "0",
                f"{case}: stdout capture itself must succeed")
        exit_code = "7" if case == "26-request-failed" else "0"
        require((folder / "fetch.exit").read_text().strip() == exit_code,
                f"{case}: independent transport exit was not preserved")
        checked = (folder / "stdout.sha256").read_text().split()[0]
        require(checked == raw_digest(folder / "stdout.bin"), f"{case}: bad receipt digest")
    captures = read_tsv(run / "captures.tsv")
    require(len(captures) == len(EXPECT) + 2,
            "receipt table lost a rejected capture or the repeated page")
    require({row["projection_sha256"] for row in captures} == {projection_sha},
            "capture receipts do not bind the exact projection source")
    for row in captures:
        attempt = capture(run, row["cell_id"], int(row["page_number"])).parent
        files = verify_digest_list(attempt, "attempt.sha256")
        require({"capture/stdout.bin", "capture/tee.exit", "projection/page.tsv",
                 "projection/cards.tsv", "projection/detail.tsv"} <= files,
                "an attempt receipt omits captured inputs or projections")
    require(verify_digest_list(run, "report.sha256") == {
        "cells.tsv", "captures.tsv", "postings.tsv", "detailed-postings.tsv",
        "posting-versions.tsv", "repeated-observations.tsv",
    }, "report receipt did not bind all expected outputs")
    assert_version_oracle(run, ads, detail, repeated)
    return found_states


def requests(control):
    return (control / "requests").read_text().splitlines()


def snapshot(run):
    return {name: (run / (name + ".tsv")).read_bytes()
            for name in ("cells", "postings", "detailed-postings", "posting-versions", "repeated-observations")}


def command(args, mode, temp, run):
    return [str(args.grease), str(args.collector), mode, str(Path(sys.executable).resolve()),
            str(temp / "fixture-icu"), str(temp / "native"), str(temp / "fixture-matrix.tsv"),
            str(run)]


def operate(args, mode, temp, run, env):
    result = subprocess.run(command(args, mode, temp, run), env=env, text=True,
                            capture_output=True, timeout=90)
    require(result.returncode == 0,
            f"{mode} exited {result.returncode}: {result.stdout}\n{result.stderr}")


def refuse_tampered_attempt(args, temp, run, env, control, expected_requests):
    receipt = capture(run, "00-paged") / "tee.exit"
    before = (run / "report.sha256").read_bytes()
    receipt.write_text("7\n")
    result = subprocess.run(command(args, "resume", temp, run), env=env, text=True,
                            capture_output=True, timeout=20)
    expected_error = "committed capture changed for 00-paged/000001"
    require(result.returncode != 0 and expected_error in result.stderr,
            f"resume did not refuse a changed tee receipt: {result.stdout}\n{result.stderr}")
    require((run / "report.sha256").read_bytes() == before and
            Counter(requests(control)) == expected_requests,
            "tampered attempt triggered network requests or republished report evidence")


def interrupted_run(args, temp, run, env, control):
    (control / "hold").touch()
    with (control / "interruption.log").open("w", encoding="utf-8") as log:
        proc = subprocess.Popen(command(args, "run", temp, run), env=env,
                                stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
        try:
            until = time.monotonic() + 30
            while not (control / "entered").exists():
                if proc.poll() is not None or time.monotonic() >= until:
                    raise AssertionError("collector never reached the held second page: " +
                                         (control / "interruption.log").read_text())
                time.sleep(0.05)
            first = capture(run, "00-paged") / "stdout.bin"
            require(first.is_file(), "first page was not durably committed before second request")
            preserved = first.read_bytes()
        finally:
            # Hard interruption exercises durable state without relying on a graceful signal handler.
            if proc.poll() is None:
                os.killpg(proc.pid, signal.SIGKILL)
            proc.wait(timeout=5)
            entered = control / "entered"
            if entered.exists():
                # GNU timeout can put its wrapped command in a separate process group.
                try:
                    os.kill(int(entered.read_text()), signal.SIGKILL)
                except ProcessLookupError:
                    pass
            (control / "hold").unlink()
    require(proc.returncode == -signal.SIGKILL, "interrupted run exited before the hard stop")
    return preserved


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--grease", required=True, type=Path, help="verified Grease executable")
    parser.add_argument("--collector", required=True, type=Path, help="maintained collect.grease")
    args = parser.parse_args()
    args.grease = args.grease.resolve(strict=True)
    args.collector = args.collector.resolve(strict=True)
    projection_sha = raw_digest(args.collector.with_name("project-page.py"))
    with TemporaryDirectory(prefix="blackball-trades-fixture-") as temporary:
        temp = Path(temporary).resolve()
        fixture = temp / "fixture-icu"
        shutil.copyfile(Path(__file__).with_name("fixture-icu.py"), fixture)
        fixture.chmod(0o700)
        (temp / "native").mkdir()
        (temp / "native" / "libicu_transport.so").touch()
        write_manifest(temp / "fixture-matrix.tsv")
        control = temp / "control"
        control.mkdir()
        env = {**os.environ, "ICU_FIXTURE_CONTROL": str(control),
               "BLACKBALL_GREASE": str(args.grease), "BLACKBALL_REQUEST_DELAY_SECONDS": "0"}
        clean = temp / "clean"
        operate(args, "run", temp, clean, env)
        outcomes = assert_oracle(clean, projection_sha)
        baseline = snapshot(clean)
        clean_requests = Counter(requests(control))
        (control / "requests").unlink()

        run = temp / "interrupted"
        preserved = interrupted_run(args, temp, run, env, control)
        early = requests(control)
        require(early == [search_url("welder"), search_url("welder", 10)],
                f"interruption boundary moved: {early!r}")
        operate(args, "resume", temp, run, env)
        require((capture(run, "00-paged") / "stdout.bin").read_bytes() == preserved,
                "resumption overwrote the first committed capture")
        abandoned = sorted((run / "interrupted").glob("00-paged-*"))
        require(len(abandoned) == 1 and not (abandoned[0] / "attempt.sha256").exists() and
                read_tsv(abandoned[0] / "request.tsv")[0]["url"] == search_url("welder", 10),
                "resume failed to retain the unfinished attempt separately")
        assert_oracle(run, projection_sha)
        require(snapshot(run) == baseline,
                "interrupted-and-resumed normalized output differs from a clean run")
        expected_requests = clean_requests + Counter([search_url("welder", 10)])
        require(Counter(requests(control)) == expected_requests,
                "resumption refetched committed input or skipped an unfinished request")
        stable_receipts = (run / "captures.tsv").read_bytes()
        operate(args, "resume", temp, run, env)
        require(snapshot(run) == baseline and (run / "captures.tsv").read_bytes() == stable_receipts,
                "resuming a completed run changed its facts or receipts")
        require(Counter(requests(control)) == expected_requests,
                "a second resume inappropriately issued a new request")
        refuse_tampered_attempt(args, temp, run, env, control, expected_requests)
    for fixture, outcome in sorted(outcomes.items()):
        print(f"{fixture}\t{outcome}")
    print("60-tampered-attempt\trefused on resume")
    print("PASS\tclean run, interrupted retry, second resume, version and receipt checks")


if __name__ == "__main__":
    main()
