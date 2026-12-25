-- Run in a fresh connection after the snapshot and filter. Any failure raises a constraint error.
SAVEPOINT check_experience;
CREATE TEMP TABLE expectation (label TEXT PRIMARY KEY, holds INTEGER NOT NULL CHECK (holds = 1));
INSERT INTO work_history (history) VALUES ('no information');

INSERT INTO expectation
SELECT 'all 33 postings retained, no usable history',
       count(*) = 33 AND count(DISTINCT board_job_key) = 33
       AND sum(result = 'unknown') = 7 AND sum(result = 'unassessed') = 26
  FROM welding_experience WHERE history = 'no information';

INSERT INTO work_history
    (history, welder_or_diesel_mechanic_months, welding_or_fabrication_months,
     basic_welding_certificate, industrial_welding_or_fabrication_months,
     related_fitter_work_or_training_months, trade_apprenticeship_complete,
     trade_work_months, ford_equivalence_confirmed, fabrication_months,
     mig_or_tig_months, brakes_shears_and_bench_months,
     sharpertek_experience_months, thin_sheet_experience)
VALUES ('short',     35, 23, 0,  0, 11, 0, 95, 0, 23, 23,   24, 60, 1),
       ('enough',    60, 60, 0, 60, 12, 0, 96, 0, 48, 24,   24, 61, 1),
       ('alternate', 36,  0, 1,  0,  0, NULL, NULL, NULL,  0,  0,    0,  0, 0),
       ('partial',   36, 23, NULL, 0, NULL, 0, 95, NULL, NULL, NULL, NULL, 61, 0);

INSERT INTO expectation
SELECT 'inclusive and strict thresholds',
       sum(history = 'short' AND result = 'falls_short') = 7
       AND sum(history = 'enough' AND result = 'meets_clause') = 7
  FROM welding_experience;

INSERT INTO expectation
SELECT 'certificate and diesel count only in the stated roles',
       sum(result = 'meets_clause') = 2
       AND sum(result = 'meets_clause' AND board_job_key IN
               ('604637ad1ad3a718','a75504e25d25f41e')) = 2
       AND sum(result = 'falls_short' AND board_job_key = 'a9c11b6f0fd94d05') = 1
       AND sum(result = 'unassessed' AND board_job_key IN
               ('2d334f2e4301aee3','7420f3e8c729ea9c','e8822911b43ed773')) = 3
  FROM welding_experience WHERE history = 'alternate';

INSERT INTO expectation
SELECT 'unknown certificate, shop practice or equivalence and a known missing skill',
       sum(result = 'unknown' AND board_job_key IN
               ('a75504e25d25f41e','3ce32ceff3f5e12f','91335eb90a189c3a')) = 3
       AND sum(result = 'falls_short' AND board_job_key = '7ec2852e70310dfe') = 1
  FROM welding_experience WHERE history = 'partial';

INSERT INTO work_history (history, basic_welding_certificate, ford_equivalence_confirmed)
VALUES ('sufficient alternative', 1, 1);
INSERT INTO expectation
SELECT 'known alternative suffices despite missing duration, preserve pay scope',
       sum(result = 'meets_clause' AND board_job_key = 'a75504e25d25f41e'
           AND explicit_start_usd_per_hour IS NULL AND other_terms LIKE '%hand tools%') = 1
       AND sum(result = 'meets_clause' AND board_job_key = '91335eb90a189c3a'
           AND explicit_start_usd_per_hour = '44.565') = 1
  FROM welding_experience WHERE history = 'sufficient alternative';

INSERT INTO work_history (history, trade_apprenticeship_complete,
                          fabrication_months, mig_or_tig_months, brakes_shears_and_bench_months)
VALUES ('apprentice graduate', 1, 48, 24, NULL), ('missing equipment time', NULL, 48, 24, 23);
INSERT INTO expectation
SELECT 'separate apprenticeship and machine experience',
       sum(history = 'apprentice graduate' AND board_job_key = '91335eb90a189c3a'
           AND result = 'meets_clause') = 1
       AND sum(history = 'apprentice graduate' AND board_job_key = '3ce32ceff3f5e12f'
               AND result = 'unknown') = 1
       AND sum(history = 'missing equipment time' AND board_job_key = '3ce32ceff3f5e12f'
               AND result = 'falls_short') = 1
  FROM welding_experience;

INSERT OR IGNORE INTO work_history (history, basic_welding_certificate, trade_work_months)
VALUES ('invalid flag', 2, 1), ('invalid duration', 0, -1);
INSERT INTO expectation
SELECT 'reject invalid inputs', count(*) = 0 FROM work_history WHERE history LIKE 'invalid %';

SELECT label, holds FROM expectation ORDER BY label;
ROLLBACK TO check_experience;
RELEASE check_experience;
