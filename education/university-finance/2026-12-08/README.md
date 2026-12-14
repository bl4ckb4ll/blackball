# University-finance factual census — Michigan seed, 2026-12-08

Tracks [Sun #239](https://github.com/bl4ckb4ll/blackball/issues/239). This is a dated seed, **not a qualified training corpus**. Start with Michigan; expand to OH, IN, KY, IL only after scope and acquisition/verification qualification.

## Files
- `pilot.json`: source registry, campus/reporting-entity keys, enrollment, standardized price cells, audited/management/budget lines, conditional sticker scenarios, explicit gaps. The seed is intentionally not a statewide actual-finance census.
- `jobs.json`: concrete Sun/Earth/Moon DAG, deliverables, independent verification contract and expansion gate.
- `searches/michigan.tsv`: exact URL manifest in the existing Grease replay format. IDs are lowercase transport aliases of the seed source IDs. Discovery URLs are not data receipts.
- `verify.py`: deterministic seed arithmetic, source joins, coverage and anti-promotion checks; optional atomic proposition JSONL output. This is not independent verification.

## Reuse (do not fork)
[PR #219](https://github.com/bl4ckb4ll/blackball/pull/219) remains an open draft. Pin its head `c60cd69d2f29c3307e2e70ceddf5346dc4a63ab5`. In a separate checkout of that revision, reuse `employers/michigan-trades/pilot-2026-11-28/replay.grease` and `employers/data-science/2026-11-28/project.py` (capture receipt fields and NCES parsing patterns). Use absolute paths and a new output directory:

```sh
grease "$PINNED/employers/michigan-trades/pilot-2026-11-28/replay.grease" "$ICU" "$NATIVE_DIR" "$PILOT/searches/michigan.tsv" "$NEW_RUN_DIR"
python3 "$PILOT/verify.py"
python3 "$PILOT/verify.py" --propositions > seed-propositions.jsonl
```

The pinned upstream capture requires actual ICU/Grease executables, the matching native transport and available network. The PDF/HTML projection and IPEDS extensions belong to Earth; verify receipt IDs, exact argv, raw SHA, entity SHA, timestamps, bytes, exit status, document revision and successful PDF/ZIP/HTML type. The historical pilot's raw capture packet is not presumed accessible. No hashes or receipts have been manufactured for this seed.

## Scope and calculations
Two distinct vintages: Fall 2025 + AY2025–26 sticker schedules and FY ending June 2025 audited statements (Fall 2024 headcounts retained to prepare matched-period bridge). U-M Ann Arbor is a campus; U-M consolidated also covers Dearborn, Flint and clinical operations. MSU geographic origination is not a tuition-residency table. MASU Table 2 uses annual standardized 30/24/16 credits (undergrad/masters/PhD). U-M graduate general rates distinguish candidates from precandidates. No implicit assignment of all international students to nonresident tuition; explicit scenario only. No actual upper/lower bound on institution receipts from the scenario endpoints.

U-M undergraduate all-lower and all-upper general-rate scenarios: $1,403,987,596 and $1,521,478,152. International undergraduate all-nonresident lower-rate hypothetical: $170,010,996, already inside the undergraduate population, not an additional revenue stream. Masters total 9,515, graduate resident 7,056 and nonresident 8,373. At least 2,459 and at most 8,373 masters are nonresident given those marginals and aligned categories. Full-year general-rate scenarios: $362,994,590 and $542,307,070. This is sensitivity to unknown composition under fixed pricing, not bounds on actual revenue. The international masters intersection is unknown (0 to 5,385 from these margins alone); do not substitute graduate for masters. 

Audited consolidated FY2025 gross tuition less scholarship allowances = net: $2,442,737,000 − $651,600,000 = $1,791,137,000. Reported cash capital purchases differ from accrued capital additions; research revenue, research expenses and new awards differ. MDA patient care expense is rounded; do not add it to its audited auxiliary parent. Distribution and quasi-endowment withdrawals are separate from investment return. Gifts cannot be called alumni gifts without donor evidence. MSU's approved FY25 general fund budget is not audited actual. No direct reconciliation of AY2025–26 campus sticker scenarios with FY2025 consolidated accounts.

## Qualification
Raw source capture, direct rate schedules, verified institution frame, funding restrictions, matched-year campus/system bridge and independent Moon verification remain outstanding. Every initial row is blocked from training, including accurate arithmetic. Independent verification may qualify a limited factual row without claiming the statewide dataset is complete. Do not train Pythia or infer break-even, motives, or effects on student welfare in this phase.
