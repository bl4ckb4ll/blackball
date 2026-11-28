"""Export a completed collector run as public factual TSVs, split by input trade."""
from argparse import ArgumentParser
from collections import Counter
import csv
from datetime import date
import hashlib
from pathlib import Path
import re
import shlex
import sys
import tempfile

REPORTS = (
    "cells.tsv", "captures.tsv", "postings.tsv", "detailed-postings.tsv",
    "repeated-observations.tsv", "posting-versions.tsv",
)
SUMMARY_FIELDS = ("cell_id", "change", "value")
COVERAGE_FIELDS = (
    "trade", "declared_cells", "board_cells", "other_cells", "completed_requests",
    "board_cells_with_verified_results", "board_appearances", "distinct_board_keys",
    "advertiser_labels", "keys_with_displayed_pay", "matched_detail_observations",
)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    with path.open(encoding="utf-8", newline="") as file:
        reader = csv.DictReader(file, delimiter="\t")
        return reader.fieldnames, list(reader)


def write(path, fields, records):
    with path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fields, delimiter="\t", lineterminator="\n")
        writer.writeheader()
        writer.writerows(records)


def report_hashes(run):
    expected = sorted(f"{sha(run / name)}  {name}" for name in REPORTS)
    if sorted((run / "report.sha256").read_text().splitlines()) != expected:
        raise ValueError("report hashes do not match the completed collector run")


def baseline_comparison(pilot_cards, new_cards, pilot_urls, first_captures):
    """Compare the same requested first pages by page and source ID."""
    recorded = {}
    current = {}
    for item in pilot_cards:
        recorded.setdefault(item["index_source"], {})[item["board_job_key"]] = item
    for item in new_cards:
        if item["page_number"] == "000001" and item["cell_id"] in recorded:
            current.setdefault(item["cell_id"], {})[item["board_job_key"]] = item
    for cell, before in recorded.items():
        after = current.get(cell, {})
        capture = first_captures.get(cell, {})
        state = capture.get("state", "not_observed")
        reason = ""
        if capture and capture["url"] != pilot_urls[cell]:
            reason = "first_page_url_changed"
        elif state in {"index_page", "pagination_unresolved"}:
            reported = capture["row_count"]
            if not reported or int(reported) != len(after) or not after:
                reason = "unverified_positive_rows"
        elif state == "explicit_zero":
            if capture["row_count"] != "0" or after:
                reason = "invalid_zero_evidence"
        else:
            reason = state
        if reason:
            yield dict(cell_id=cell, change="comparison_unavailable", value=reason)
            continue
        yield dict(cell_id=cell, change="earlier_ids", value=len(before))
        yield dict(cell_id=cell, change="current_ids", value=len(after))
        for key in sorted(after.keys() - before.keys()):
            yield dict(cell_id=cell, change="new_in_this_response", value=key)
        for key in sorted(before.keys() - after.keys()):
            yield dict(cell_id=cell, change="absent_in_this_response", value=key)
        changes = Counter()
        for key in before.keys() & after.keys():
            for field in before[key]:
                if before[key][field] != after[key][field]:
                    changes[field] += 1
        for field, number in sorted(changes.items()):
            yield dict(cell_id=cell, change=f"field_changed:{field}", value=number)



def coverage(cells, captures, postings, details):
    """Count overlap once in the all-trades row, never sum unique counts."""
    for trade in [*sorted({row["trade"] for row in cells}), "all-trades"]:
        subset = [row for row in cells if trade == "all-trades" or row["trade"] == trade]
        cell_ids = {row["cell_id"] for row in subset}
        board_ids = {row["cell_id"] for row in subset if row["channel"] == "indeed"}
        receipts = [row for row in captures if row["cell_id"] in cell_ids]
        good = {
            row["cell_id"] for row in receipts
            if row["cell_id"] in board_ids and row["row_count"]
            and row["state"] in {"index_page", "pagination_unresolved", "explicit_zero"}
        }
        returned = [row for row in postings if row["cell_id"] in board_ids]
        yield dict(
            trade=trade, declared_cells=len(subset), board_cells=len(board_ids),
            other_cells=len(cell_ids - board_ids), completed_requests=len(receipts),
            board_cells_with_verified_results=len(good), board_appearances=len(returned),
            distinct_board_keys=len({row["board_job_key"] for row in returned}),
            advertiser_labels=len({row["advertiser_display_name"] for row in returned
                                   if row["advertiser_display_name"]}),
            keys_with_displayed_pay=len({row["board_job_key"] for row in returned
                                         if row["board_wage_text"]}),
            matched_detail_observations=sum(row["cell_id"] in cell_ids for row in details),
        )


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("run", type=Path)
    parser.add_argument("pilot", type=Path, help="the directory containing original discovery_card.tsv")
    parser.add_argument("output", type=Path, help="fresh output directory named for the capture UTC date")
    options = parser.parse_args()
    run, pilot, output = options.run, options.pilot, options.output
    day = date.fromisoformat(output.name).isoformat()
    if output.exists() or not output.parent.is_dir():
        raise ValueError("use a fresh date directory in an existing parent directory")
    report_hashes(run)
    tables = {name: read(run / name) for name in REPORTS}
    cells = tables["cells.tsv"][1]
    captures = tables["captures.tsv"][1]
    if not captures or min(row["started_utc"][:10] for row in captures) != day:
        raise ValueError("the output date must match the first capture start date in UTC")
    _, input_rows = read(run / "inputs.tsv")
    components = {row["component"]: row for row in input_rows}
    # All command arguments are retained in the local run. The public batch uses
    # placeholders for installations, while preserving URL, method, flags and hashes.
    icu = shlex.quote(components["icu"]["path"])
    native = shlex.quote(str(Path(components["icu_transport"]["path"]).parent))
    for row in captures:
        actual = f"env LD_LIBRARY_PATH={native} timeout 45 {icu} "
        if not row["command"].startswith(actual):
            raise ValueError("could not normalize a command against its verified input paths")
        row["command"] = row["command"].replace(actual, "env LD_LIBRARY_PATH=${ICU_NATIVE_DIR} timeout 45 ${ICU} ", 1)
    trades = {row["cell_id"]: row["trade"] for row in cells}
    if any(not re.fullmatch(r"[a-z][a-z0-9-]+", trade) for trade in trades.values()):
        raise ValueError("a trade has an invalid directory name")
    _, pilot_cards = read(pilot / "discovery_card.tsv")
    _, sources = read(pilot / "source.tsv")
    pilot_urls = {row["source_id"]: row["url"] for row in sources}
    first_captures = {row["cell_id"]: row for row in captures if row["page_number"] == "000001"}
    with tempfile.TemporaryDirectory(prefix=".freeze-", dir=output.parent) as private:
        draft = Path(private) / "batch"
        draft.mkdir()
        for trade in sorted(set(trades.values())):
            trade_path = draft / trade
            trade_path.mkdir()
            for name, (fields, records) in tables.items():
                write(trade_path / name, fields, (row for row in records if trades[row["cell_id"]] == trade))
        write(draft / "pilot-first-page-changes.tsv", SUMMARY_FIELDS,
              baseline_comparison(pilot_cards, tables["postings.tsv"][1], pilot_urls, first_captures))
        write(draft / "coverage.tsv", COVERAGE_FIELDS,
              coverage(cells, captures, tables["postings.tsv"][1], tables["detailed-postings.tsv"][1]))
        write(draft / "input-sha256.tsv", ("component", "sha256"),
              ({"component": row["component"], "sha256": row["sha256"]} for row in input_rows))
        files = sorted(p for p in draft.rglob("*") if p.is_file())
        (draft / "files.sha256").write_text(
            "".join(f"{sha(path)}  {path.relative_to(draft)}\n" for path in files), encoding="utf-8")
        draft.rename(output)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        print(f"freeze: {error}", file=sys.stderr)
        sys.exit(2)
