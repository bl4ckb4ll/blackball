-- What would a formal basic welding certificate change for a diesel mechanic?
-- Hypothetical histories, holding the postings and the work record fixed.
SAVEPOINT compare_certificate;
INSERT INTO work_history
    (history, welder_or_diesel_mechanic_months, welding_or_fabrication_months,
     industrial_welding_or_fabrication_months, fabrication_months, basic_welding_certificate)
VALUES ('without certificate', 36, 0, 0, 0, 0),
       ('with certificate',    36, 0, 0, 0, 1);

SELECT before.advertiser, before.displayed_role, before.job_address_city,
       before.result AS without_certificate, after.result AS with_certificate,
       before.entry_detail, before.entry_gate, before.other_terms, before.source_url
  FROM welding_experience AS before
  JOIN welding_experience AS after USING (board_job_key)
 WHERE before.history = 'without certificate' AND after.history = 'with certificate'
   AND (before.result <> after.result OR before.result IN ('meets_clause', 'falls_short'))
 ORDER BY before.result <> after.result DESC, before.advertiser;
ROLLBACK TO compare_certificate;
RELEASE compare_certificate;
