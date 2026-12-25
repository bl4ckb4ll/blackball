CREATE UNIQUE INDEX source_key ON capture(source_id);
CREATE UNIQUE INDEX review_key ON work(employer,position_id);
CREATE UNIQUE INDEX award_key ON award(year_end,unitid,cip,major_number,award_level);
CREATE UNIQUE INDEX appearance_key ON appearance(source_id,rank);
CREATE INDEX location_key ON location(employer,position_id);

-- Each position receives one vote per reported place, even when several ads or queries name it.
CREATE VIEW selected_position AS
SELECT DISTINCT employer, position_id, 'literal title' AS screen
FROM appearance WHERE literal_ds_title = 1 AND search_cell IN ('Amazon keyword','Amazon category','Apple quoted')
UNION ALL
SELECT employer,position_id,duty_class FROM work WHERE employer='Uber';

CREATE VIEW selected_location AS
SELECT DISTINCT s.employer,s.position_id,s.screen,l.country,l.state_or_region,l.place
FROM selected_position s JOIN location l USING (employer,position_id);

CREATE VIEW geography AS
SELECT employer, screen, country, state_or_region,
       coalesce(min(CASE WHEN place != upper(place) THEN place END), min(place)) AS place,
       count(DISTINCT position_id) AS positions
FROM selected_location GROUP BY employer,screen,country,state_or_region,lower(trim(place));

CREATE VIEW uber_us_entry AS
SELECT w.* FROM work w WHERE employer='Uber' AND duty_class='individual science'
  AND EXISTS (SELECT 1 FROM location l WHERE l.employer=w.employer AND l.position_id=w.position_id AND l.country='US');
