-- Input: corridor.sqlite3 from the 2026-11-28 trades pilot. Only TEMP state is written.
-- Rerunnable on the same connection. Read the resulting views as indicated at the end.
DROP VIEW IF EXISTS temp.welding_threshold_summary;
DROP VIEW IF EXISTS temp.welding_threshold_detail;
CREATE TEMP VIEW welding_threshold_detail AS
WITH appearances AS (
    SELECT *
    FROM discovery_card
    WHERE index_source IN ('index-welder-ann-arbor', 'index-welder-detroit')
), versions AS (
    SELECT DISTINCT board_job_key, board_wage_text, board_wage_source, board_wage_unit,
           board_extracted_min, board_extracted_max, board_extracted_value
    FROM appearances
), copies AS (
    SELECT board_job_key, count(*) AS appearances,
           min(display_title) AS board_title, min(advertiser_display_name) AS advertiser,
           min(location_display) AS board_location, min(detail_url) AS detail_url
    FROM appearances
    GROUP BY board_job_key
), per_key AS (
    SELECT board_job_key, count(*) AS wage_versions,
           min(board_wage_text) AS pay_text, min(board_wage_source) AS pay_source,
           min(board_wage_unit) AS extracted_unit, min(board_extracted_min) AS raw_min,
           min(board_extracted_max) AS raw_max, min(board_extracted_value) AS raw_value
    FROM versions
    GROUP BY board_job_key
), units AS (
    SELECT *,
           CASE WHEN pay_text LIKE '% an hour' THEN 'HOURLY'
                WHEN pay_text LIKE '% a year' THEN 'YEARLY' END AS text_unit,
           CASE WHEN pay_text LIKE '% an hour' THEN substr(pay_text,1,length(pay_text)-8)
                WHEN pay_text LIKE '% a year' THEN substr(pay_text,1,length(pay_text)-7) END AS terms
    FROM per_key
), amounts AS (
    SELECT *,
           CASE WHEN terms LIKE 'From $%' THEN 'floor_only'
                WHEN terms LIKE 'Up to $%' THEN 'ceiling_only'
                WHEN instr(terms,' - $') > 0 AND terms LIKE '$%' THEN 'closed_range'
                WHEN terms LIKE '$%' THEN 'point' END AS text_form,
           CASE WHEN terms LIKE 'From $%' THEN substr(terms,7)
                WHEN terms LIKE '$% - $%' THEN substr(terms,2,instr(terms,' - $')-2)
                WHEN terms LIKE '$%' THEN substr(terms,2) END AS low_token,
           CASE WHEN terms LIKE 'Up to $%' THEN substr(terms,8)
                WHEN terms LIKE '$% - $%' THEN substr(terms,instr(terms,' - $')+4)
                WHEN terms LIKE '$%' THEN substr(terms,2) END AS high_token
    FROM units
), parsed AS (
    SELECT *, replace(low_token,',','') AS low_numeric,
           replace(high_token,',','') AS high_numeric
    FROM amounts
), evaluated AS (
    SELECT *, CAST(round(CAST(low_numeric AS NUMERIC)*100) AS INTEGER) AS low_cents,
           CAST(round(CAST(high_numeric AS NUMERIC)*100) AS INTEGER) AS high_cents
    FROM parsed
), checked AS (
    SELECT *,
           CASE WHEN wage_versions <> 1 THEN 'conflicting_appearances'
                WHEN pay_text IS NULL AND extracted_unit IS NULL AND raw_min IS NULL
                     AND raw_max IS NULL AND raw_value IS NULL THEN 'no_displayed_pay'
                WHEN text_unit IS NULL OR text_form IS NULL THEN 'other_or_unrecognized_terms'
                WHEN pay_source IS NOT 'EXTRACTION' OR extracted_unit IS NOT text_unit
                     OR raw_value IS NOT NULL THEN 'check_extraction'
                WHEN low_numeric IS NOT NULL AND
                     (low_numeric = '' OR low_numeric GLOB '*[^0-9.]*' OR low_numeric GLOB '*.*.*'
                      OR low_cents <= 0 OR raw_min IS NULL OR round(raw_min*100) <> low_cents)
                     THEN 'check_extraction'
                WHEN high_numeric IS NOT NULL AND
                     (high_numeric = '' OR high_numeric GLOB '*[^0-9.]*' OR high_numeric GLOB '*.*.*'
                      OR high_cents <= 0 OR raw_max IS NULL OR round(raw_max*100) <> high_cents)
                     THEN 'check_extraction'
                WHEN low_cents IS NULL AND raw_min > 0 THEN 'check_extraction'
                WHEN high_cents IS NULL AND raw_max > 0 THEN 'check_extraction'
                WHEN low_cents > high_cents THEN 'check_extraction'
                WHEN text_unit = 'YEARLY' THEN 'annual_only'
                WHEN low_cents >= 3000 THEN 'floor_or_point_at_least_30'
                WHEN high_cents < 3000 THEN 'ceiling_or_point_below_30'
                WHEN low_cents < 3000 AND high_cents >= 3000 THEN 'range_starts_below_reaches_30'
                WHEN low_cents < 3000 AND high_cents IS NULL THEN 'floor_below_30_ceiling_unknown'
                WHEN low_cents IS NULL AND high_cents >= 3000 THEN 'ceiling_reaches_30_floor_unknown'
                ELSE 'check_extraction' END AS threshold_category
    FROM evaluated
)
SELECT checked.board_job_key, copies.appearances, copies.board_title, copies.advertiser,
       copies.board_location, copies.detail_url, wage_versions, pay_text, pay_source, extracted_unit,
       raw_min, raw_max, raw_value, text_form,
       CASE WHEN threshold_category NOT IN ('conflicting_appearances','check_extraction',
            'other_or_unrecognized_terms') THEN low_cents END AS displayed_lower_cents,
       CASE WHEN threshold_category NOT IN ('conflicting_appearances','check_extraction',
            'other_or_unrecognized_terms') THEN high_cents END AS displayed_upper_cents,
       threshold_category
FROM checked JOIN copies USING (board_job_key);

CREATE TEMP VIEW welding_threshold_summary AS
SELECT threshold_category, count(*) AS distinct_board_ids,
       sum(appearances) AS search_page_appearances
FROM welding_threshold_detail
GROUP BY threshold_category;

-- Per-key evidence: SELECT * FROM welding_threshold_detail ORDER BY board_job_key;
-- Counts: SELECT * FROM welding_threshold_summary ORDER BY threshold_category;
