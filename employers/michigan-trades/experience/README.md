# Would a welding certificate change which jobs I could pursue?

Suppose I have three years as a diesel mechanic and no welding or fabrication work. I'm thinking of paying for a formal basic welding certificate. Which employer actually says it would count in place of experience?

The [comparison](compare.sql) changes just that certificate on the same work record. It uses ads captured on November 28, 2026 in the [Ann Arbor–Detroit pilot](../pilot-2026-11-28/README.md). These are historical terms. The worker is hypothetical.

| Posting | Without the certificate | With it | What to check before spending money |
| --- | --- | --- | --- |
| [GFL Environmental, Welder/Fabricator, Pontiac](https://www.indeed.com/viewjob?jk=a75504e25d25f41e) | Short of two years | Certificate satisfies this clause | Ask whether the particular course awards a certificate GFL accepts. The worker supplies hand tools and safety gear. The board's pay range does not establish a rate for this assignment. |
| [Priority Waste Resources, Welder, Detroit](https://www.indeed.com/viewjob?jk=604637ad1ad3a718) | Three years as a diesel mechanic count | Same | Ask what welding work the applicant must demonstrate. The ad also calls for diesel diagnostics and repair knowledge. Pay unknown. |
| [ROUSH, Fabricator II, Allen Park](https://www.indeed.com/viewjob?jk=3ce32ceff3f5e12f) | Short of four fabrication years | Still short | The posting also asks for two years each on welding processes and shop machines. |
| [Wolverine Packing, Welder/Fabricator, Detroit](https://www.indeed.com/viewjob?jk=a9c11b6f0fd94d05) | Short of five industrial years | Still short | Certification is preferred. The experience clause calls for industrial welding or fabrication. |

A filter that required three years under the title *welder* would lose the Priority Waste lead. Both GFL and Wolverine mention certification. Only GFL lists it as a substitute for the required work.

## Try a different history

In one fresh SQLite session (3.37 or later), load the pilot's [snapshot.sql](../pilot-2026-11-28/snapshot.sql) and [filter.sql](filter.sql) in order. The filter adds a temporary table and view. Run [compare.sql](compare.sql) for the example above. It rolls back its two sample histories after displaying the comparison.

For another question, consider eleven months of related fitter training followed by a twelfth. Use a separate row for each history.

```sql
INSERT INTO work_history (history, related_fitter_work_or_training_months)
VALUES ('eleven months', 11), ('one year', 12);

SELECT history, advertiser, displayed_role, result, entry_detail, source_url
FROM welding_experience
WHERE history IN ('eleven months', 'one year')
  AND result IN ('falls_short', 'meets_clause')
ORDER BY history, board_job_key;
```

Futuramic's **Fitter** changes from `falls_short` to `meets_clause`. The ad also lists schooling and prefers a year each of MIG and TIG. Its separate **Welder** ad has different conditions. Joining by company name would transfer the fitter rule to the wrong job.

Each history returns all 33 hands-on postings before filtering. Seven have coded experience clauses. For the mechanic comparison, four give the answers above, three need more facts (`unknown`), and 26 have no rule here (`unassessed`). Remove the result condition to inspect the rest. For example, GLE describes a pre-employment weld test and gives no duration. Silence about years leaves open whether the employer would accept a beginner.

## How to enter the evidence

Use whole months, 1 for yes, 0 for no and NULL for an unanswered question. For a threshold partway through a month, leave the value unknown if rounding could change the answer. Count overlapping calendar months once within a field. The same period can provide evidence about several kinds of work. Supply each field independently, using the meaning in the particular ad. The filter makes no inference from a job title alone.

| Posting | Inputs to the experience clause |
| --- | --- |
| Priority Waste | `welder_or_diesel_mechanic_months` counts time in either occupation or both. |
| GFL | `welding_or_fabrication_months` or `basic_welding_certificate`. Check the actual certificate. |
| Wolverine | `industrial_welding_or_fabrication_months` counts only industrial work in those fields. |
| Futuramic Fitter | `related_fitter_work_or_training_months` counts related work, training or a combination. |
| Ford Welder General | `trade_apprenticeship_complete`, `trade_work_months` or `ford_equivalence_confirmed`. Leave equivalence unknown until Ford evaluates the combination. The regional posting leaves the plant open. |
| ROUSH Fabricator II | `fabrication_months`, `mig_or_tig_months` and `brakes_shears_and_bench_months` must all clear their respective minima. Ask how concurrent work counts. |
| Sharpertek TIG Welder | `sharpertek_experience_months` must exceed 60 and `thin_sheet_experience` must hold. The application gives a separate three-year preference. |

One established alternative suffices. With several required conditions, one known shortfall settles that clause. Otherwise missing facts stay unknown. The result concerns only the stated experience clause. The employer still decides whom to interview and hire. Current openings, hiring practice and any effect on earnings would require separate observations.

## Check the reading

The [entry records](../pilot-2026-11-28/welding-duties/entry.tsv), [duties](../pilot-2026-11-28/welding-duties/assignments.tsv) and [additional terms](../pilot-2026-11-28/welding-terms/terms.tsv) are the pilot's readings of the ads. Each rule is tied to a board job key and [capture digest](../pilot-2026-11-28/welding-detail/welding-receipts.tsv). A different capture needs fresh review. The packet retains projections and receipts. Rechecking the original wording requires the source bodies.

Run [check.sql](check.sql) after loading the snapshot and filter in a fresh session. Every row must show 1. A failed check raises a constraint error. These checks exercise the readings above. To test usefulness in a live search, keep the original search results, identify an additional lead by requisition and date, and record the employer's answer about the same experience separately from an interview, offer or start.

Compare the [WCC instructor shortlist](../../../education/recruiting-claims/washtenaw/quantum-signal-repeat-hire/README.md). One graduate's referral and a later shop advertisement concern different hiring decisions. Even an explicit alternative to a degree in that later ad leaves the separate work requirement to check.
