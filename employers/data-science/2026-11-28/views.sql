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

-- The observation day identifies the snapshot, never the opening date.
CREATE VIEW posting_version AS
SELECT a.*, substr(c.start_utc,1,10) AS observed_day
FROM appearance a JOIN capture c USING (source_id);

CREATE TABLE confirmed_start (
    employer TEXT NOT NULL, position_id TEXT NOT NULL,
    observed_day TEXT NOT NULL, start_id TEXT NOT NULL,
    start_date TEXT NOT NULL CHECK(date(start_date) IS NOT NULL),
    evidence TEXT NOT NULL CHECK(length(trim(evidence)) > 0),
    PRIMARY KEY (employer,start_id)
) STRICT;

-- Preserve separate versions and locations. Count one employer ID within
-- a snapshot, excluding Apple pipeline IDs from the requisition measure.
CREATE VIEW requisition AS
SELECT p.employer,p.position_id,p.observed_day,
       count(DISTINCT p.posting_variant) AS variants,
       CASE WHEN count(DISTINCT p.posted_at)=1 THEN min(p.posted_at) END AS common_posted_label,
       count(DISTINCT p.posted_at) AS posted_labels,
       s.confirmed_starts
FROM posting_version p LEFT JOIN (
    SELECT employer,position_id,observed_day,count(*) AS confirmed_starts
    FROM confirmed_start GROUP BY employer,position_id,observed_day
) s USING(employer,position_id,observed_day)
WHERE p.record_type IN ('REQ','requisition')
GROUP BY p.employer,p.position_id,p.observed_day;

CREATE VIEW annual_starts AS
SELECT substr(s.start_date,1,4) AS start_year,s.employer,count(*) AS confirmed_starts
FROM confirmed_start s JOIN requisition r USING (employer,position_id,observed_day)
GROUP BY start_year,s.employer;
