-- One read-only SELECT. With the SQLite shell, run:
-- sqlite3 -header -tabs corridor.sqlite3 < work-and-pay.sql > work-and-pay.tsv
-- Counts refer to distinct welder-search board IDs, including ads for other work.
-- UTC calendar dates use the full posting page's publication timestamp. The rolling
-- year is 365 calendar days through the frozen collection date, inclusive.
-- Routes use unrounded modeled drive seconds from central Ann Arbor to a
-- single evidenced worksite. Cohorts overlap; do not sum across cohorts.
-- The four exclusions in the last cohort are known exceptions. Other sites
-- can be unverified or out of range. This cohort does not estimate local pay.
-- Lower and upper endpoints describe the raw board display. A point enters
-- both distributions; a one-sided quote enters only its applicable endpoint.
-- Bands are USD/hour [low,high). Missing amounts and annual rates stay outside
-- the hourly denominator. No endpoint is interpreted as a guaranteed starting
-- rate. Selected detailed pay reviews are counted separately in each group.
WITH
capture_day(day) AS (VALUES ('2026-11-28')),
single_route AS (
    SELECT board_job_key, max(CAST(route_seconds AS REAL)) AS seconds
    FROM weld_route
    GROUP BY board_job_key
    HAVING count(DISTINCT nullif(site_key, '')) = 1
       AND count(nullif(site_key, '')) = count(*)
       AND min(CAST(route_seconds AS REAL)) > 0
       AND count(nullif(route_seconds, '')) = count(*)
),
ads AS (
    SELECT t.board_job_key, coalesce(d.assignment, 'unresolved') AS assignment,
           date(p.posted_timestamp) BETWEEN date(day, '-364 days') AND day AS recent,
           r.seconds AS drive_seconds,
           EXISTS (SELECT 1 FROM weld_terms m WHERE m.board_job_key = t.board_job_key) AS terms_reviewed,
           CASE WHEN t.extracted_unit = 'HOURLY' AND CAST(t.displayed_lower_cents AS INTEGER) > 0
                THEN CAST(nullif(t.displayed_lower_cents,'') AS INTEGER) END AS lower_cents,
           CASE WHEN t.extracted_unit = 'HOURLY' AND CAST(t.displayed_upper_cents AS INTEGER) > 0
                THEN CAST(nullif(t.displayed_upper_cents,'') AS INTEGER) END AS upper_cents
    FROM weld_threshold t
    LEFT JOIN weld_duty d USING (board_job_key)
    LEFT JOIN weld_detail p USING (board_job_key)
    LEFT JOIN single_route r USING (board_job_key)
    CROSS JOIN capture_day
),
cohorts AS (
    SELECT 'all_board_ids' AS cohort, * FROM ads
    UNION ALL SELECT 'rolling_year', * FROM ads WHERE recent
    UNION ALL SELECT 'all_dates_single_site_route_le_60min', * FROM ads
        WHERE drive_seconds <= 3600
    UNION ALL SELECT 'rolling_year_single_site_route_le_60min', * FROM ads
        WHERE recent AND drive_seconds <= 3600
    UNION ALL SELECT 'rolling_year_single_site_route_le_30min', * FROM ads
        WHERE recent AND drive_seconds <= 1800
    UNION ALL SELECT 'rolling_year_single_site_route_gt_30_le_60min', * FROM ads
        WHERE recent AND drive_seconds > 1800 AND drive_seconds <= 3600
    UNION ALL SELECT 'rolling_year_four_exceptions_removed_includes_unverified_sites', * FROM ads
        WHERE recent AND board_job_key NOT IN (
            'a8393c26b10cf68c', -- Kodiak, Dallas
            'ac9437d9c11b5737', -- Fabcon, at least 50% overnight travel
            '91335eb90a189c3a', -- Ford, regional pool
            'a75504e25d25f41e'  -- GFL, national wage example
        )
),
by_assignment AS (
    SELECT cohort, assignment AS duty_group, terms_reviewed, drive_seconds, lower_cents, upper_cents FROM cohorts
    UNION ALL
    SELECT cohort, 'all_assignments', terms_reviewed, drive_seconds, lower_cents, upper_cents FROM cohorts
),
endpoints AS (
    SELECT cohort, duty_group, terms_reviewed, drive_seconds,
           'board_hourly_lower_or_point' AS endpoint, lower_cents AS cents
    FROM by_assignment
    UNION ALL
    SELECT cohort, duty_group, terms_reviewed, drive_seconds,
           'board_hourly_upper_or_point', upper_cents
    FROM by_assignment
),
totals AS (
    SELECT cohort, duty_group, endpoint, count(*) AS ads,
           count(cents) AS usable, sum(terms_reviewed) AS pay_terms_reviewed,
           count(CASE WHEN drive_seconds <= 3600 THEN 1 END) AS routed_within_hour
    FROM endpoints
    GROUP BY cohort, duty_group, endpoint
),
band_counts AS (
    SELECT cohort, duty_group, endpoint, CAST(cents / 500 AS INTEGER) * 5 AS lower_usd,
           count(*) AS n
    FROM endpoints
    WHERE cents IS NOT NULL
    GROUP BY cohort, duty_group, endpoint, lower_usd
),
ranked AS (
    SELECT *, rank() OVER (
        PARTITION BY cohort, duty_group, endpoint ORDER BY n DESC
    ) AS frequency_rank
    FROM band_counts
)
SELECT t.cohort, t.duty_group AS assignment, t.endpoint, t.ads AS distinct_board_ids,
       t.routed_within_hour AS route_within_60min_ids, t.pay_terms_reviewed AS reviewed_pay_terms_ids,
       t.usable AS comparable_hourly_ids, t.ads - t.usable AS other_or_missing_endpoint_ids,
       b.lower_usd AS band_lower_inclusive_usd, b.lower_usd + 5 AS band_upper_exclusive_usd,
       coalesce(b.n, 0) AS ids_in_band, b.frequency_rank
FROM totals t LEFT JOIN ranked b USING (cohort, duty_group, endpoint)
ORDER BY t.cohort, t.duty_group, t.endpoint, b.lower_usd;
