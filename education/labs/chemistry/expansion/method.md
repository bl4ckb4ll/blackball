# Checking the chemistry expansion

[Scope](scope.tsv) · [Index ranges](ranges.tsv) · [Coverage](coverage.tsv) · [Selected pages](pages.tsv) · [Captures](captures.tsv) · [Live checks](comparisons.tsv) · [Extracted rows](observations.tsv)

We searched CC-MAIN-2026-51 for 149 campus or department domains. The [same index filters](../../method.md) yielded 27,369 eligible records across 60 domains, including repeats and campus pages outside chemistry. We chose 147 URLs from 23 institutions, then fetched the same addresses on December 28, 2026. We selected department and group directories, graduate rosters, profiles, research policies, student presentations, awards and degree lists. This is a purposeful sample. The nine schools without a group entry may have many labs.

## What is counted

The [new lookup](groups.tsv) has 214 entries across 14 institutions. It combines these sources with [35 reviewed entries](reviewed.tsv) from student and faculty cases. It keeps a named group, a faculty name used to identify a group link, and a label printed in a roster as different kinds of evidence. Its counts describe lookup entries. Distinct labels can refer to the same people.

- Use `pages` to find the evidence. Multiple keys or names in one field are separated by a vertical bar. Use `page` in the captures and comparison tables. The source URL is the page checked. A linked destination can be a profile, group site or roster and may have changed since then.
- The lookup includes observed December 28 affiliations. At Rice, the PhD table’s third header says Lab even though individual cells repeat an Email attribute. Read the column by position. The separate master’s table has no lab column. Exact displayed names match across the two dates. Duplicate names stop the comparison. A name match is provisional evidence of identity.
- Split the four joint entries in Georgia’s graduate directory and three on Rice’s December 28 roster for lookup. Retain the original text in observations. Keep Wood separate from Woods. Keep Halas and Halas (ECE) as separate search labels pending verification. Preserve external departmental tags on chemistry PhD affiliations.
- Case Western’s table gives surnames. We joined six unambiguous labels to group links from the same department, including Sauve to Geneviève Sauvé. Keep unmatched labels as printed. Stanford’s group identities required [separate records](seminars.md#four-groups-behind-two-surnames).
- At BYU the unit field gives the button caption and the detail gives the listed discipline. Shared facilities stay out of the lookup. For Utah use the group name in the breadcrumb. The unlabeled Group Members page stays out. The Harris page documents alumni.
- At Ohio State and Washington the generic website field needs a group reference in the faculty profile. The detail gives a text locator. An address on its own is insufficient. Berkeley’s memorial and chemical engineering records remain separate from chemistry group links. Washington’s doctoral faculty attributions alone do not establish an independently named group.
- Three Notre Dame URLs returned HTTP 403. The historical link from Francis Castellino’s page remains in observations as uncompared. Among the 144 other pages, normalized text matched on 94 and changed on 50. These checks include navigation. A dash indicates that a field is absent or a layout was outside extraction. A zero means a supported section yielded no matching entry. A missing roster cannot generate departures.

The [Michigan](regional-sources.tsv), [Purdue and Illinois](work-sources.tsv) and [Stanford](seminar-sources.tsv) follow-ups are live checks. Their URLs, dates and hashes identify the versions consulted. The narratives link the evidence, including any additional checks. They require human review when a source changes. A live hash alone cannot restore a lost page.

## Reproduce

Run from this directory with Node 24 and curl. First retrieve a single compressed record and verify its URL, timestamp, length, payload and hashes.

```text
node ../../replay.mjs rice-grads "Beddow, Olivia"
```

To repeat the collection choose fresh CACHE and OUTPUT paths outside the repository. The first capture step finishes the archive before any live checks. The live step follows no redirects. For this edition we checked separate hosts concurrently, one request at a time per host. A sequential run uses the same comparison rules.

```text
node ../../crawl.mjs CC-MAIN-2026-51 CACHE scope.tsv
node ../../capture.mjs CACHE/CC-MAIN-2026-51 pages.tsv
node ../../capture.mjs CACHE/CC-MAIN-2026-51 pages.tsv --live
node ../catalog.mjs CACHE/CC-MAIN-2026-51 OUTPUT expansion
node lookup.mjs OUTPUT OUTPUT
node --test ../../test.mjs ../test.mjs test.mjs
```

The seven outputs are ranges, coverage, captures, comparisons, observations, groups and Rice’s paired roster. The last two use the reviewed records in this directory. Recheck layouts and editorial joins before adopting any new edition. For the merged index, `node ../lookup.mjs OUTPUT` reads the two checked-in collections and writes a combined groups.tsv. Use a separate output directory to preserve the expansion table.
