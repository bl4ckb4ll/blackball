"""Build a queryable SQLite file from the dated public TSVs, without HTTP requests."""
import argparse
import csv
import sqlite3
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
TABLES = {
    'appearance': ('tables/appearances.tsv', 'rank literal_ds_title'),
    'location': ('tables/locations.tsv', ''),
    'search_count': ('tables/job-counts.tsv', 'provider_hits appearances posting_variants positions literal_title_appearances literal_title_positions literal_title_US_positions Apple_REQ_literal Apple_PIPE_literal'),
    'award': ('tables/award-rows.tsv', 'year_end award_level major_number awards'),
    'award_count': ('tables/award-counts.tsv', 'year_end awards positive_awarding_institutions'),
    'capture': ('tables/captures.tsv', 'fetch_exit tee_exit entity_bytes raw_bytes stderr_bytes'),
    'work': ('review/work.tsv','experience_on_masters_route_years_min'),
    'education': ('review/education.tsv',''),
    'asa_series': ('review/asa-series.tsv','year_end masters_awarded universities_granting'),
    'source_review': ('review/source-review.tsv',''),
}


def build(path):
    if path.exists():
        raise FileExistsError(path)
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        tmp_db = Path(tmp) / 'data.sqlite'
        db = sqlite3.connect(tmp_db)
        try:
            for table, (name, integers) in TABLES.items():
                with (HERE / name).open(newline='', encoding='utf-8') as f:
                    rows = csv.reader(f, delimiter='\t')
                    head = next(rows)
                    if not all(col.isidentifier() for col in head):
                        raise ValueError('unexpected column in ' + name)
                    columns = ', '.join(col + (' INTEGER' if col in integers.split() else ' TEXT') for col in head)
                    db.execute(f'CREATE TABLE {table} ({columns}) STRICT')
                    values = ','.join('?' for _ in head)
                    db.executemany(f'INSERT INTO {table} VALUES ({values})', ([v if v else None for v in row] for row in rows))
            db.executescript((HERE / 'views.sql').read_text())
            db.commit()
            if db.execute('PRAGMA integrity_check').fetchone() != ('ok',):
                raise ValueError('SQLite integrity check failed')
        finally:
            db.close()
        # Exclusive publication also preserves a concurrent winner.
        path.hardlink_to(tmp_db)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('new_database',type=Path)
    build(parser.parse_args().new_database)
