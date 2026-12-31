-- Eight primary craft postings dated 2025-11-29 through 2026-11-28 UTC in the first two welder search pages with
-- both an hourly pay figure and a street routed within one hour of Ann Arbor City Hall.
-- The result is a selected group: see README.txt for the route selection procedure.
SELECT a.board_job_key, a.advertiser, a.displayed_role, a.job_address_city,
       a.advertised_job_address, round(a.route_seconds / 60.0, 1) AS drive_minutes,
       a.posted_timestamp, a.pay_text AS board_pay,
       a.low_usd_per_hour AS reviewed_low, a.high_usd_per_hour AS reviewed_high,
       a.pay_evidence, a.entry_gate, a.work_summary, a.source_url
FROM weld_ad a
WHERE a.assignment = 'weld_fabricate'
  AND date(a.posted_timestamp) BETWEEN '2025-11-29' AND '2026-11-28'
  AND a.route_seconds > 0 AND a.route_seconds <= 3600
  AND a.displayed_lower_cents IS NOT NULL
ORDER BY a.route_seconds, a.board_job_key;
