# Michigan trades collector

The frozen [pilot](pilot-2026-11-28/README.md) came from Blackball commit `6723a613855b2741f0d8211e94498195f9dbda65`, pilot tree `741af337f6da3b9076772390bd4b77bbb33ec973`. This collector adds wage-blind search coverage, a restartable ICU capture path and versioned factual observations for Earth 2. [The search matrix](search-matrix.md) identifies query locations, caps and independent source probes.

## Acquisition and verification

Use the Linux Grease executable and the ICU HTTP/1.1 frontend with its selected native transport. The example paths below stand for absolute paths already verified on the execution host. Python 3.11 or newer and lxml run the publisher-specific projection and maintain the TSV cursor state. The main entry point remains Grease. It invokes the pilot replay for each request and checks each receipt before committing it. Linux `flock`, core utilities and `awk` support that pipeline.

```text
ABS_GREASE ABS_TRADES/collect.grease run ABS_PYTHON ABS_ICU ABS_NATIVE_DIR ABS_MATRIX_TSV ABS_RUN_DIR
```

Set `BLACKBALL_GREASE` to the same absolute Grease path when it is outside PATH. `ABS_RUN_DIR` is a fresh directory in an existing parent. Use the same invocation with `resume` after interruption. A run uses one request at a time and waits one second after each completed attempt. `BLACKBALL_REQUEST_DELAY_SECONDS` can set a different interval for a bounded source or offline fixture. Complete run directories include the original arguments, raw responses, per-attempt hash manifests and normalized tables. Keep the original acquisition directory private. Run only one collector against a given directory. The entry point acquires an exclusive lock and fails if it is already held.

Resume checks the immutable request manifest, executable fingerprints and completed attempt hashes. An interrupted pending attempt moves to `interrupted/`. Resume reissues that cursor and leaves committed pages intact. A failed or rejected request is a completed observation with its own receipt. Use a new run directory for later attempts on those sources. Check `report.sha256` before reading the aggregate TSVs. The collector publishes it last.

Run the positive and negative fixtures using the same verified Grease executable. The fixture uses a synthetic ICU input and a real interruption of a running process. It exercises query pagination, a changed fact on a repeated page, an explicit zero, a misleading empty response, duplicate or wrong identity, a truncated framed result, a truncated document, a redirect to the index, a challenge, an upgrade rejection with exit zero and a nonzero transport failure. It also preserves Dallas, Texas as a proven source worksite beside the Michigan search geography and distinguishes date-only changes from equivalent mirror copies. Its tamper control requires refusal before additional captures. Both clean and resumed runs must emit matching normalized rows.

```text
ABS_PYTHON ABS_TRADES/tests/verify-collector.py --grease ABS_GREASE --collector ABS_TRADES/collect.grease
```

Run the frozen pilot control with `ABS_PYTHON ABS_TRADES/pilot-2026-11-28/verify.py`. Run the checked-in [live control manifest](tests/live-controls.tsv) separately through the documented collector to verify a board search, a known actual posting and a known access response. A new request can give a different result. Preserve that difference in its own dated receipt.

## Output contract

| File | Unit |
| --- | --- |
| `cells.tsv` | One declared search or source probe, attempts, retained fact count, last URL, next cursor and terminal state |
| `captures.tsv` | One completed request, with real transport argv captured locally, requested URL, times, outcome, body digests and projector fingerprint |
| `postings.tsv` | One retained board appearance keyed by cell, page and payload position |
| `detailed-postings.tsv` | One confirmed detail observation keyed by cell, page and publisher job key |
| `repeated-observations.tsv` | New facts observed in a repeated ordered-key page. These are outside appearance counts. |
| `posting-versions.tsv` | One link from an observation to a version hash, partitioned by projection surface |

Indeed's 16-character source job key groups observations from that publisher. A matching title or employer is insufficient to identify another ad. The version digest covers the factual projection at source precision with retrieval coordinates, index rank and tracking URL left in their observation columns. The same ordered key list ends that cursor. New facts on that repeated page remain linked as versions. Cross-publisher duplicates, hiring requisitions, multiple assignments and advertiser-to-employer identity remain separate Earth 2 questions. Advertised pay and title are publisher evidence. Site, commute and occupation remain unverified until reviewed. A geographic query and a confirmed worksite can disagree.

Only a verified zero is zero. A successful transport may return a different page, challenge or error. A capped cell retains its exact next URL. The current ICU profile leaves HTTP status, effective URL and redirect chain unknown. A site-specific parser is required before a state, employer, apprenticeship, staffing or directory probe has a counted posting yield. [Source notes](source-notes.tsv) specify what the probes cover.

Export shareable tables from a completed run using `ABS_PYTHON ABS_TRADES/freeze-batch.py ABS_RUN_DIR ABS_TRADES/pilot-2026-11-28 ABS_NEW_DATE_DIR`. Use the UTC date of the first capture as the directory name. Each row retains its own capture date. The exporter checks the report hash, splits rows by query trade and writes a file digest manifest. It replaces the installer path prefix in commands with placeholders. Compare the two pilot first pages per trade only when the exact request URL matches and the new result is verified. Changes in ranking, approximate search radius, promoted rows and availability can change results. An absent key records absence from the corresponding response.

The archive lookups in [archive-index-results.tsv](archive-index-results.tsv) used Common Crawl's exact URL index for four named postings in two collections. Seven responses reported no capture for their exact target URL. One body returned a gateway error, and a bounded retry returned an upstream connection error. These observations cover the eight target/index pairs and imply no wider archive census or posting status.

## Runtime used

- Grease used its Oils-derived runtime reporting 0.37.0 and source commit `5651cf97a1b5042f24f14112a7ade9a1518eb0bc`. Launcher SHA-256 `37088097c36a2f82cf45aaea9392e4a4cf16155fecb9da87d08a9c7fb4d92e4a`. Runtime payload SHA-256 `7e31cd05b7a9d8fb2a4a9e003a7f3fcb0159138506d17f0fb28da8cbe22aa85c`. This host used `ASAN_OPTIONS=detect_leaks=0` with the packaged runtime.
- ICU frontend `ab264e10820478437b850413c388f91e6e4b47b2` used Idric-Net `b21801b72acb8ab835c297bbe298af8599550134`. ICU launcher SHA-256 `3b6e2ed8bfd4c7ce5ed9b814334d011f9b27f51a273e83eb1e00cfdd0019ccfe`. Chez payload SHA-256 `b01b11fbe133b08ae068a5a2b8c554220c1b822bc4e361928327aa5263ffacb0`.
- ICU native transport came from `468355b780d17f9b0838c8ac975962596811c484`. Native SHA-256 `fdc04ff9eea04eff54b2b5cd0ae7145a066ee55eccaa6462b0ed206a82fadabc`. The verified mixed-revision ICU profile is also documented in the pilot.
- Projections used Python 3.12.14 and lxml 6.1.1. Local fixture evidence and live source observations belong to separate runs.

## Execution results

The final collector passed 21 synthetic cells and 23 completed captures, plus one intentionally interrupted partial attempt. A second resume made no new requests. Its clean and resumed factual output tables matched byte for byte. The tampered-receipt control failed before a network request. The original pilot rebuild matched 21 table exports and six analytical outputs.

The final collector also completed four real ICU attempts across three control cells. The Detroit welder search returned 51 board appearances over two pages and kept the next cursor at the cap. The named Watson Riverview ad matched its publisher job key. The Detroit housing PDF request returned an access challenge with transport exit zero. It produced zero job facts and kept its receipt.

For the comparable first pages, the previous 482 appearances, 353 distinct keys and 275 advertiser labels became 473 appearances, 340 keys and 266 labels. Of the 340 current keys, 240 appeared in the earlier first pages and 100 were new to these results. Another 113 earlier keys were absent from these responses. Matched keys within the same cell retained source timestamps, titles, places and advertised pay fields. Sixteen changed sponsorship flags. Page two added 180 appearances and 120 keys absent from all 12 of the live first pages. Across the 24 responses there were 653 appearances and 460 distinct keys. Every cell still offered a next cursor at its two-page cap.

The [November 28 batch](batches/2026-11-28/coverage.tsv) contains 145 declared cells and 157 completed requests. The systematic board rows yielded 4799 board appearances, 1052 distinct job-board keys, and 695 advertiser labels. 711 keys have a displayed pay figure. A posting can appear in several cells. The full batch comprises search results and includes work outside the commute. Full worksite and duty review is still needed for the larger sample.

Board cell outcomes were 122 capped. Other cells ended as 1 access challenge, 1 fetch failed, 1 matched ad, 20 unparsed source. The external probe results require source-specific parsing. Their receipt records are available whether or not the source yielded a normalized detail observation.

The full matrix used the original collector state SHA-256 `d649f79e1aaf85b2d93e73b2ee3bb40e4b0a8798bafac393b5b48c39acad02c3` while the final repeat-retention fixture was being tested. The Grease entry point and fact projector match the final source. The final collector verified every original attempt hash and rebuilt all five existing result tables byte for byte, with an empty repeated-facts table for this run. Two exports reproduced every public file digest. The final collector's independent live run and backend pins are in [control receipts](tests/live-controls-observed.tsv) and [control input hashes](tests/live-control-inputs.tsv).

A read-only replay of all 12 original publisher bodies reproduced the frozen 482 index rows. All 61 original detail captures reproduced their posting keys and source publication timestamps.
