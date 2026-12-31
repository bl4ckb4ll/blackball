-- Includes every tied winner. Band start inclusive, end exclusive. Dollars per hour.
-- Use board lower endpoints only after documenting differences from role-specific rates.
WITH policies(width, origin) AS (VALUES (100,0),(200,0),(500,0),(500,250)),
eligible AS (
 SELECT board_job_key,displayed_lower_cents AS cents FROM weld_ad
 WHERE assignment='weld_fabricate' AND date(posted_timestamp) BETWEEN '2025-11-29' AND '2026-11-28'
 AND route_seconds>0 AND route_seconds<=3600 AND displayed_lower_cents IS NOT NULL
), bins AS (
 SELECT width,origin,origin+width*CAST((cents-origin)/width AS INTEGER) AS band_start,count(*) AS ads
 FROM policies CROSS JOIN eligible GROUP BY width,origin,band_start
), ranked AS (
 SELECT *,rank() OVER(PARTITION BY width,origin ORDER BY ads DESC) AS frequency_rank FROM bins
)
SELECT width/100.0 AS width_usd,origin/100.0 AS origin_usd,band_start/100.0 AS lower_inclusive_usd,
 (band_start+width)/100.0 AS upper_exclusive_usd,ads,
 (SELECT count(*) FROM eligible) AS comparable_ads,frequency_rank
FROM ranked ORDER BY width,origin,frequency_rank,band_start;
