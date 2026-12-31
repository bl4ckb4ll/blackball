-- Distinct listed positions, within each screen. Location rows do not add seats.
SELECT employer,screen,count(DISTINCT position_id) AS us_ids FROM selected_location
WHERE country='US' GROUP BY employer,screen ORDER BY employer,screen;

SELECT * FROM geography WHERE country='US' ORDER BY employer,screen,positions DESC,place;

-- Actual experience asked of an applicant using the master's route in reviewed US Uber science IC roles.
SELECT position_id,group_in_ad,experience_on_masters_route_years_min FROM uber_us_entry
ORDER BY experience_on_masters_route_years_min,position_id;

-- The publication and the extracted federal releases differ in some years. Empty cells are missing evidence.
SELECT a.year_end,a.masters_awarded AS asa_awards,f.awards AS ipeds_file_awards,
       a.universities_granting AS asa_institutions,f.positive_awarding_institutions AS ipeds_institutions
FROM asa_series a LEFT JOIN award_count f ON f.year_end=a.year_end AND f.cip_or_family='30.70'
  AND f.institution_geography='ALL_IPEDS' WHERE a.category='Data Science' ORDER BY a.year_end;

SELECT year_end,institution_geography,awards,positive_awarding_institutions FROM award_count
WHERE cip_or_family='30.70' AND institution_geography IN ('MI','IN','KY') ORDER BY year_end,institution_geography;

-- Start counts require a separate observed start. Compare calendar labels
-- only. Federal award years may cover a different part of the calendar.
SELECT s.start_year,s.employer,s.confirmed_starts,a.awards
FROM annual_starts s LEFT JOIN award_count a
ON a.year_end=CAST(s.start_year AS INTEGER) AND a.cip_or_family='30.70'
AND a.institution_geography='ALL_IPEDS';
