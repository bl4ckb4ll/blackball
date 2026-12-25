-- Load pilot-2026-11-28/snapshot.sql first. All additions are connection-local.
-- Enter only facts you can support. NULL means unknown. A zero is a known absence.
-- Each months field counts distinct months within THAT description of the work.
CREATE TEMP TABLE work_history (
    history TEXT PRIMARY KEY NOT NULL CHECK (length(trim(history)) > 0),
    welder_or_diesel_mechanic_months INTEGER CHECK (welder_or_diesel_mechanic_months >= 0),
    welding_or_fabrication_months INTEGER CHECK (welding_or_fabrication_months >= 0),
    basic_welding_certificate INTEGER CHECK (basic_welding_certificate IN (0, 1)),
    industrial_welding_or_fabrication_months INTEGER CHECK (industrial_welding_or_fabrication_months >= 0),
    related_fitter_work_or_training_months INTEGER CHECK (related_fitter_work_or_training_months >= 0),
    trade_apprenticeship_complete INTEGER CHECK (trade_apprenticeship_complete IN (0, 1)),
    trade_work_months INTEGER CHECK (trade_work_months >= 0),
    ford_equivalence_confirmed INTEGER CHECK (ford_equivalence_confirmed IN (0, 1)),
    fabrication_months INTEGER CHECK (fabrication_months >= 0),
    mig_or_tig_months INTEGER CHECK (mig_or_tig_months >= 0),
    brakes_shears_and_bench_months INTEGER CHECK (brakes_shears_and_bench_months >= 0),
    sharpertek_experience_months INTEGER CHECK (sharpertek_experience_months >= 0),
    thin_sheet_experience INTEGER CHECK (thin_sheet_experience IN (0, 1))
) STRICT;

-- Hand-reviewed readings of the entry and duty records for these exact captures.
-- Keep the historical title, including its level. No employer-wide rules.
CREATE TEMP VIEW welding_experience AS
WITH reviewed(board_job_key, raw_sha256, clause) AS (
    VALUES
    ('604637ad1ad3a718', '3a1ac6c2f8cb8926977b62dba5bc00dc45eba24595dcc0f89a430d240d9d559a', 'welder or diesel mechanic'),
    ('a75504e25d25f41e', 'e2e7673ab916a948ea5d159434fc0d5923528946d79e00c080e250843b1126ae', 'work or certificate'),
    ('a9c11b6f0fd94d05', '39a1e1d4e5a6d09d0411dc55e9d1360d3d83120b53030548296a88d684cff7db', 'industrial work'),
    ('aaecbd35901007ee', '83ce7d84c5f00baa59b427abaaa1772fce61b5c11bb8c9473c04556eb48e46fe', 'fitter work or training'),
    ('91335eb90a189c3a', 'f931c125f704813f2a6e2d719a5faa8d5f31623ccf6f51cd53c356ac202ee2d7', 'trade or equivalence'),
    ('3ce32ceff3f5e12f', 'e3c486ebcb84d06d8338997051d701070aaabb2fde22e4525a022bfabae3a068', 'three types of shop work'),
    ('7ec2852e70310dfe', '47a93f7f44736232f18e8340f19da92ea248e263a7cbd622e9293fb1c8da57c7', 'thin sheet')
),
compared AS (
    SELECT h.history, a.board_job_key, a.advertiser, a.displayed_role,
           a.job_address_city, a.posted_timestamp, c.finished_utc, r.clause,
           CASE r.clause
             WHEN 'welder or diesel mechanic' THEN h.welder_or_diesel_mechanic_months >= 36
             WHEN 'work or certificate' THEN
               h.welding_or_fabrication_months >= 24 OR h.basic_welding_certificate
             WHEN 'industrial work' THEN h.industrial_welding_or_fabrication_months >= 60
             WHEN 'fitter work or training' THEN h.related_fitter_work_or_training_months >= 12
             WHEN 'trade or equivalence' THEN
               h.trade_apprenticeship_complete OR h.trade_work_months >= 96 OR h.ford_equivalence_confirmed
             WHEN 'three types of shop work' THEN
               h.fabrication_months >= 48 AND h.mig_or_tig_months >= 24 AND h.brakes_shears_and_bench_months >= 24
             WHEN 'thin sheet' THEN h.sharpertek_experience_months > 60 AND h.thin_sheet_experience
           END AS meets_clause,
           e.entry_detail, a.entry_gate, e.hiring_skills_test, a.work_summary,
           t.entry_gate AS other_terms, t.explicit_start_usd_per_hour,
           c.raw_sha256, a.source_url
      FROM work_history AS h
     CROSS JOIN weld_ad AS a
      JOIN weld_entry AS e USING (board_job_key)
      LEFT JOIN weld_capture AS c USING (board_job_key)
      LEFT JOIN reviewed AS r ON r.board_job_key = a.board_job_key AND r.raw_sha256 = c.raw_sha256
      LEFT JOIN weld_terms AS t ON t.board_job_key = a.board_job_key AND t.capture_stdout_sha256 = c.raw_sha256
     WHERE a.assignment = 'weld_fabricate'
)
SELECT history, board_job_key, advertiser, displayed_role, job_address_city,
       CASE WHEN clause IS NULL THEN 'unassessed'
            WHEN meets_clause IS NULL THEN 'unknown'
            WHEN meets_clause THEN 'meets_clause'
            ELSE 'falls_short' END AS result,
       clause, entry_detail, entry_gate, other_terms, hiring_skills_test,
       work_summary, explicit_start_usd_per_hour, posted_timestamp, finished_utc,
       source_url, raw_sha256
  FROM compared;
