"""Verify the frozen November 2026 trades pilot using Python's standard library."""

import csv
import io
import sqlite3
from collections import Counter
from pathlib import Path


PILOT = Path(__file__).resolve().parent

# Counts are a receipt of the frozen collection, independent of the imported rows.
TABLE_EXPORTS = (
    ("source", "sources-all.tsv", 64),
    ("capture", "capture.tsv", 82),
    ("discovery_card", "discovery_card.tsv", 482),
    ("employer", "employer.tsv", 16),
    ("employer_queue", "employer_queue.tsv", 275),
    ("housing", "housing.tsv", 4),
    ("offer", "offer.tsv", 18),
    ("posting", "posting.tsv", 16),
    ("route", "route.tsv", 5),
    ("source_difference", "source_difference.tsv", 6),
    ("weld_capture", "welding-detail/welding-receipts.tsv", 61),
    ("weld_company_source", "welding-company/profile-sources.tsv", 3),
    ("weld_detail", "welding-detail/welding-details.tsv", 61),
    ("weld_duty", "welding-duties/assignments.tsv", 61),
    ("weld_entry", "welding-duties/entry.tsv", 33),
    ("weld_housing_capture", "welding-housing/acquisition.tsv", 3),
    ("weld_route", "welding-routes/welding-worksite-routes.tsv", 11),
    ("weld_route_capture", "welding-routes/welding-worksite-receipts.tsv", 26),
    ("weld_site_housing", "welding-routes/worksite-housing.tsv", 11),
    ("weld_terms", "welding-terms/terms.tsv", 22),
    ("weld_threshold", "welding-threshold/welding-threshold-detail.tsv", 61),
)

BAND_QUERIES = (
    "result-page-bands",
    "welding-duties/band-sensitivity",
    "welding-duties/commute-welding",
    "welding-duties/work-and-pay",
)
THRESHOLD_FOLDER = "welding-threshold"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_text(relative_path):
    return (PILOT / relative_path).read_text(encoding="utf-8")


def rows_as_text(cursor):
    return [tuple("" if cell is None else str(cell) for cell in row) for row in cursor]


def check_export(database, table, relative_path, expected_count):
    cursor = database.execute(f"SELECT * FROM {table}")
    columns = tuple(column[0] for column in cursor.description)
    with (PILOT / relative_path).open(encoding="utf-8", newline="") as source:
        records = csv.reader(source, delimiter="\t")
        require(tuple(next(records)) == columns, f"{relative_path}: schema differs")
        expected = list(map(tuple, records))
    actual = rows_as_text(cursor)
    require(len(expected) == len(actual) == expected_count, f"{table}: frozen count differs")
    if table == "discovery_card":
        # The index projector writes source booleans. SQLite stores them as integers.
        boolean_display = {"True": "1", "False": "0", "": ""}
        expected = [
            row[:-2] + tuple(boolean_display[value] for value in row[-2:]) for row in expected
        ]
    elif table == "weld_route":
        # These three route fields use SQLite REAL and preserve the same numeric value.
        positions = {
            columns.index(name)
            for name in ("route_meters", "route_seconds", "destination_snap_meters")
        }
        expected = [
            tuple(str(float(value)) if index in positions and value else value
                  for index, value in enumerate(row))
            for row in expected
        ]
    require(Counter(expected) == Counter(actual), f"{relative_path}: differs from snapshot")


def check_query(database, query, relative_path):
    cursor = database.execute(query)
    output = io.StringIO(newline="")
    writer = csv.writer(output, delimiter="\t", lineterminator="\n")
    writer.writerow(column[0] for column in cursor.description)
    writer.writerows(cursor)
    require(output.getvalue().encode("utf-8") == (PILOT / relative_path).read_bytes(),
            f"{relative_path}: query output differs")


def check_receipts(database):
    checks = (
        ("distinct index job IDs", "SELECT count(DISTINCT board_job_key) FROM discovery_card", 353),
        ("enriched search ad IDs", "SELECT count(*) FROM weld_ad", 61),
        ("hands-on ads", "SELECT count(*) FROM weld_ad WHERE assignment = 'weld_fabricate'", 33),
        ("matched housing markets", "SELECT count(*) FROM weld_site_housing WHERE source_id IS NOT NULL", 2),
        (
            "route capture, posting capture and dates agree",
            """
            SELECT count(*) FROM weld_route AS route
              JOIN weld_capture AS posting USING (board_job_key)
              JOIN weld_route_capture AS capture ON capture.evidence_id = route.route_receipt_id
            WHERE route.posting_stdout_sha256 = posting.raw_sha256
              AND route.posting_fetched_utc = posting.finished_utc
              AND route.route_fetched_utc = capture.finished_utc
              AND route.route_url = capture.url
            """,
            11,
        ),
        (
            "role-specific rates preserve sub-cent precision",
            """
            SELECT count(*) FROM weld_terms WHERE advertiser = 'Ford Motor Company'
              AND explicit_start_usd_per_hour = '44.565' AND high_usd_per_hour = '44.765'
            """,
            1,
        ),
    )
    for label, query, expected_count in checks:
        require(database.execute(query).fetchone() == (expected_count,), label)


def main():
    try:
        with sqlite3.connect(":memory:") as database:
            database.executescript(read_text("snapshot.sql"))
            database.execute("PRAGMA foreign_keys = ON")
            require(database.execute("PRAGMA integrity_check").fetchone() == ("ok",),
                    "SQLite integrity check failed")
            require(database.execute("PRAGMA foreign_key_check").fetchone() is None,
                    "SQLite foreign-key check failed")
            for table, path, expected_count in TABLE_EXPORTS:
                check_export(database, table, path, expected_count)
            check_receipts(database)
            for stem in BAND_QUERIES:
                check_query(database, read_text(f"{stem}.sql"), f"{stem}.tsv")
            database.executescript(read_text(f"{THRESHOLD_FOLDER}/welding-threshold.sql"))
            for suffix, order in (("detail", "board_job_key"), ("summary", "threshold_category")):
                check_query(database, f"SELECT * FROM welding_threshold_{suffix} ORDER BY {order}",
                            f"{THRESHOLD_FOLDER}/welding-threshold-{suffix}.tsv")
    except (OSError, ValueError, sqlite3.Error) as error:
        raise SystemExit(f"FAIL: {error}") from error
    print(f"PASS: restored SQLite, {len(TABLE_EXPORTS)} TSV exports and 6 analytical outputs")


if __name__ == "__main__":
    main()
