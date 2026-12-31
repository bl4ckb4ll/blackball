WITH cards AS (
    SELECT replace(replace(substr(index_source, 7), '-ann-arbor', ''), '-detroit', '') AS search_term,
           board_job_key, board_wage_source, board_wage_unit, board_wage_text, board_extracted_min
    FROM discovery_card
),
one_key AS (
    SELECT search_term, board_job_key,
           CASE WHEN count(board_wage_text) = count(*)
                     AND count(DISTINCT board_wage_text) = 1
                     AND min(board_wage_source) = 'EXTRACTION'
                     AND min(board_wage_unit) = 'HOURLY'
                     AND min(board_extracted_min) > 0
                     AND min(board_extracted_min) = max(board_extracted_min)
                     AND lower(min(board_wage_text)) NOT LIKE 'up to%'
                THEN round(min(board_extracted_min) * 100) END AS lower_cents
    FROM cards
    GROUP BY search_term, board_job_key
),
totals AS (
    SELECT search_term, count(*) AS all_keys, count(lower_cents) AS usable
    FROM one_key GROUP BY search_term
),
frequency AS (
    SELECT search_term, CAST(lower_cents / 500 AS INTEGER) * 5 AS lower_edge_usd,
           count(*) AS keys_in_band
    FROM one_key WHERE lower_cents IS NOT NULL
    GROUP BY search_term, lower_edge_usd
),
ranked AS (
    SELECT frequency.*, rank() OVER (PARTITION BY search_term ORDER BY keys_in_band DESC) AS place
    FROM frequency
)
SELECT totals.search_term, all_keys, usable, all_keys - usable AS other_or_missing,
       lower_edge_usd, lower_edge_usd + 5 AS upper_edge_exclusive_usd, keys_in_band
FROM totals LEFT JOIN ranked ON totals.search_term = ranked.search_term AND place = 1
ORDER BY totals.search_term, lower_edge_usd;
