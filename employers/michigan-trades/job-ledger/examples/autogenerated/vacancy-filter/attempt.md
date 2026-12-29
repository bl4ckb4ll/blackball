# Program attempt — vacancy-filter

Status — BLOCKED for the Idriç source. Browser implementation tested separately.

## Purpose

A welder needs to know whether an advertised alternative actually removes a barrier. Macomb Community College job 202301400 gives two ways to meet one requirement.

## Intended behavior

Given a confirmed welding certificate and a check on 18 months of welding, report whether at least one route is met. If neither is known to be met and one remains open, preserve the uncertainty. Combine that result with independent required skills. No estimate of the employer's behavior.

## Type-system sketch

### Values and domains

A finding is met, unmet or unresolved. A period is a pair of ordered calendar months with an evidence label and independently supplied activities. A lower bound on time in an activity differs from a complete count.

### Types and signatures

- either_route, both_required, aide_education ∶ finding → finding → finding
- months ∶ activity → history → coverage
- evaluate ∶ vacancy → history → list of findings with witnesses

### Actions and effects

The first three functions are pure. The host reads source observations and applicant declarations. The local browser presents gate findings and their sources.

### Laws, invariants, and errors

Both operations are commutative and idempotent. A single met route establishes a disjunction. A single unmet requirement defeats a conjunction. Missing evidence stays unresolved. Count a calendar month once per activity and reject a reversed period. A certificate cannot supply unrelated skills.

### Runtime and backend boundary

The small kernel needs only storage-neutral choices and exhaustive pattern matching. The deliverable also needs to run from a single local HTML file, with browser event handlers and no native prerequisites.

## Idriç attempt

Source — `vacancy-filter.idric`

Reference — [Idriç 5601ad3](https://github.com/isomorphisms/Idric/tree/5601ad395c852602f680c953903ddfb019b6ae7f), including STYLE.md and _/EDRIC.md.

Command — `command -v idric edric idris2 scheme chezscheme`

The program encodes the alternative and required combinations before host presentation.

## Result or failure

No executable resolved on the disposable Linux x86-64 host (exit 1). The read-only checkout probe `git ls-remote https://github.com/isomorphisms/Idric.git HEAD` stopped at certificate verification. No compiler bootstrap, typecheck or Idriç run occurred. This says nothing about compiler correctness.

## Fallback

The independent browser implementation in `engine.js` accepts the same three findings. It adds history, rule trees and explanations. The browser runs it directly. The accompanying tests exercise both operations on every pair and replay the specific Macomb example.

## Idriç language work exposed

The immediate blocker was a missing compiler on this host. No syntax change is indicated. A checked, browser-loadable export of these pure functions could replace the kernel. The acceptance check would run all nine ordered pairs for each operation in that export, then verify the same Macomb outcomes in an offline browser.

## Evidence boundary

Only the browser implementation and the test results described in the project README are claimed.
