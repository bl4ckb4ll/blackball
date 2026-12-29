# Job Ledger

Open **Job-Ledger.html** locally in a modern browser. The browser runs the complete filter without a server, account, API key or installation. All 12 ads are fixed examples. Nothing in the app submits an application or refreshes listings.

Try **+6 mo production welding**, then **Welding certificate**. Dexter and Harrison Township respond to the extra time. Macomb responds to the certificate. Expand each result to see why. Each comparison starts from the same record.

Use **Start blank** for a real history. Enter the periods and activities you can support. Mark the history complete only if all relevant activities are covered. Use **Edit for this ad** inside a result to answer only that ad’s questions. Responses to shared requirements apply across jobs. An example record keeps its example label even when edited. Close or reload the tab to discard edits. No identifying details are needed.

## What the example establishes

The fictional applicant has 60 months of dishwashing followed by six months of shop work. The log explicitly covers six full months of production welding, including TIG, fabrication and manufacturing. A separate declaration covers MIG. The applicant has no welding certificate or college degree, has the listed lab and student-support skills, and confirms the initial robotic operator test. Other declarations are in `applicants.js`. They illustrate controlled comparisons and make no claims about a particular person.

The dates describe a qualification record checked against fixed ad language. They do not reconstruct a chance to apply in 2020 with skills obtained in 2026. As of the December 25, 2026 review, six ads in this set were marked closed or expired and two more were historical. Three had no confirmed availability. One, Macomb, showed a January 3, 2027 closing date. The deadline does not establish that an application will still be accepted.

| Same 12 ads, one change at a time | Meets | Clarify | Unmet | Newly met relative to example |
|---|---:|---:|---:|---|
| Recorded history | 2 | 3 | 7 | Recco and Progressive robotic operator are the starting pair |
| 60 more months washing dishes | 2 | 3 | 7 | None |
| 6 more months production welding | 4 | 2 | 6 | ES MFG in Dexter and Aristo |
| 12 more months production welding | 5 | 2 | 5 | ES MFG, Aristo and Macomb |
| 18 more months production welding | 5 | 3 | 4 | Same three. The manual Ferndale role now needs test confirmation |
| Welding certificate, accreditation unspecified | 3 | 3 | 6 | Macomb |
| Accredited welding completion certificate | 4 | 3 | 5 | Macomb and SpaceX |
| Both Canton test materials confirmed | 3 | 2 | 7 | Heat Treat Equipment |

The ordinary search baseline uses a case-insensitive substring for each word in the raw title and a short, manually written summary. All words must appear. The query **weld** returns all 12, regardless of the applicant. Title-only **welder** returns six. Of those six, three have a gap and three need clarification. The two supported matches both fall outside the narrower wording. The app surfaces them separately. This experiment measures the effect of adding history and changing a query on the same curated set. It says nothing about a commercial board’s ranking algorithm.

If closed and historical ads are excluded, four ads remain for review. The example meets Recco’s requirements. Aristo needs clarification. Macomb and SpaceX each have a gap. Thus the nearby, dated instructor aide case remains useful even after the old ads are excluded. The full results are in [comparison.tsv](evidence/comparison.tsv).

## How to read a decision

- An affirmative declaration or enough explicitly tagged months can establish a requirement. A declared negative or a complete record below a minimum establishes a gap. An incomplete record below the minimum leaves a question. A title or a missing snippet proves nothing.
- One satisfied alternative suffices. One known gap in a required group blocks that group, while the app still shows simultaneous unknowns. A contradiction between versions of a rule requires clarification when the two readings disagree. Preferences do not block.
- Full months are inclusive. Each activity uses the union of its periods. A month on two shifts counts once within welding. The same month can support separate welding and manufacturing conditions. TIG implies welding. No other time is transferred automatically. A holder of a general certificate is not assumed to have completed an accredited program.
- Each simulation holds all other facts and vacancies fixed. Additional production welding is modeled as employment in manufacturing without extra TIG, CAD, MIG training, or test results. Dishwashing is explicitly tagged as unrelated. Wabtec’s “services” category needs the employer’s interpretation for borderline work.
- The model distinguishes a threshold from time to hire. For example, the Dexter route needs another six months of documented welding for this example. The model does not claim that such work is available, or that the same ad will still be open.
- Conditions about authorization, scheduling, physical work and screens are prompts for the applicant. The interpretation belongs to the employer. No demographic attributes are inferred. A pending test triggers a question, so an applicant need not wait to apply. Read the complete posting before acting.

## Collection and access

The [original Ruby implementation](https://github.com/one-room-schoolhouse/multi-city-indeed-search/blob/327cb25ac1251a7f7b2dcb0dff2f4c26fbae8a05/app/models/search.rb) reduces each observation to eight fields before combining identical records. The local JavaScript adapter reproduces the eight-field projection for search, groups requests into at most ten locations per batch and orders dated hits by posting date. It keeps full evidence separate. It does not run Rails, use the old publisher credential or call the legacy service.

[Blackball issue #108](https://github.com/bl4ckb4ll/blackball/issues/108) motivates the distinction between source observations and vacancies. The [regional study](https://github.com/bl4ckb4ll/blackball/blob/bd2db40a4fb2a3b2f0483b76909991579425b174/employers/industrial/washtenaw-fabrication-and-welding.md) supplied the initial four leads. Three actual rows from the [employer index](https://github.com/bl4ckb4ll/blackball/blob/6a806758484f168aa324a6a78b899256e03c5147/employers/entry-gates.tsv) supply source URLs and provenance. The fourth, Dexter, comes from the study text.

The 13 observations include two Taylor versions of the same campaign, matched manually from employer, title, address, processes, shifts and pay. The 30 versus 45 day terms remain visible. One campaign may cover more than one seat. Distinct Ferndale requisition IDs stay separate. An API detail and the corresponding display page represent one observation. The exact primary links, short source phrases, section labels and interpretations are in `vacancies.js` and the app. Review date is December 25, 2026 in Michigan. Unknown posting dates remain blank. No relative posting age was guessed.

| Route | What was checked | Limit |
|---|---|---|
| [SmartRecruiters Posting API](https://developers.smartrecruiters.com/docs/endpoints) | Retrieved [the employer listing](https://api.smartrecruiters.com/v1/companies/ProgressiveMetalManufacturingCom/postings) and the two Ferndale details without credentials. Parsed separate qualification sections. | The six records were released in 2020. A successful response does not establish vacancy freshness. |
| [Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html) | Retrieved the [Hawthorne detail](https://boards-api.greenhouse.io/v1/boards/spacex/jobs/8806190002) without credentials. The body includes education and TIG requirements. | Employer-specific. Its form metadata alone cannot establish which education is required. |
| [Indeed search and detail](https://docs.indeed.com/mcp) | The documented beta describes signed-in Claude connectors. Several individual Indeed ad pages were readable. | No authorized search integration was exercised. An unauthenticated HTTPS probe of the legacy route yielded no usable response. Its operating status remains unverified. |
| [Indeed Publisher](https://docs.indeed.com/indeed-plus/publisher-js-plugin) and [Job Sync](https://docs.indeed.com/job-sync-api/) | Publisher displays cards for partners on HTTPS pages. Job Sync manages postings for applicant tracking systems. | Neither review established raw search-feed access for this local file. |

The API rows were extracted from retrieved JSON. [api.tsv](evidence/api.tsv) records the exact URLs, IDs, short anchors and SHA-256 of the decoded response field as UTF-8 before whitespace normalization. For Greenhouse the field is `content`, including encoded markup. For SmartRecruiters it is `jobAd.sections.qualifications.text`. Digests refer to the field received through public retrieval, not to raw HTTP bytes. The full copyrighted descriptions and credentials are excluded. This offline snapshot does not certify direct browser-to-API connectivity or republication rights.

## Product judgment

**Continue with a small applicant-side pilot.** The feature worth testing is identifying which specific opportunity changes after a documented step, and which question the applicant should put to the employer before spending money or time. The general certificate changes eligibility for a teaching-support job, yet leaves the Dexter time requirement and Canton practical test in place. The applicant can act on that difference.

The sample was deliberately chosen to illustrate these distinctions. Neither time savings, false exclusions, hiring outcomes, demand nor willingness to pay have been measured. Manual review and stale postings are the main costs. Before investing in a wider product, collect a consecutive set of current local ads, preserve mirrors, and independently review the required versus preferred wording. Have job seekers make shortlists with and without the filter in alternating order. Record reading time, viable applications missed, corrections from employers and minutes of review per fresh ad. Revisit every apparent exclusion. Proceed only if people save reading time without losing viable leads and the maintenance cost is sustainable.

## Reproduction

All paths below are relative to the extracted project. Use Node 22 or later for development. There is no package installation step for the app, build, core tests, comparison or capture.

| Entry point | Action |
|---|---|
| `build.cjs` | Run with Node to write the standalone HTML beside this README. The inline bundle uses the local source modules and two evidence tables. |
| `verify.cjs` | Run with Node to replay 18 independent logic, collection, and vacancy tests. |
| `comparison.cjs` | Run with Node for tab-separated results on standard output. The supplied comparison table is its output. |
| `capture.cjs` | Supply four local JSON paths in order. Use the SmartRecruiters employer listing, robotic role detail, MIG role detail and Greenhouse detail linked above or in api.tsv. It prints a candidate TSV for manual review. IDs and phrases are checked. Always review the complete text for other changes before adopting it. |
| `dom-check.mjs` | Optional DOM smoke test. Supply the local path to [LinkeDOM worker.js](https://github.com/WebReflection/linkedom/blob/6e2ae0ca56adc00f9e6e7d35971f22d676a454ff/worker.js) saved with an .mjs extension. The worker is an external development dependency. |

The source modules live in `examples/autogenerated/vacancy-filter`. The pure decision engine has no browser, collection or network dependency. Only reviewed mappings can produce a positive result. The small Idriç source there is an uncompiled experiment documented separately. The shipped browser implementation is JavaScript.

The logic tests and DOM checks passed on Node 24.24.0. The DOM check executes the bundled script, renders all twelve detail panels, changes scenarios, queries and locations, edits a qualification, starts blank, validates dates and records a custom period. It simulates modal and scroll behavior. The separate browser preview failed to connect to the local server, so final layout, native dialogs and physical-device operation remain unverified.
