# How to check a lab entry

The combined [index](groups.tsv) contains 103 entries from the first collection below, 214 from [the expansion](expansion/method.md) and 433 from [lead and campus research](discovery/README.md). For an expansion key use its [observations](expansion/observations.tsv), [captures](expansion/captures.tsv) and [comparison](expansion/comparisons.tsv). Each collection has its own scope. Search domains can overlap.

For the third collection, find `lead-` and `cc-` in [captures](discovery/captures.tsv), `web-` in [live directories](discovery/supplement.tsv) and `work-` followed by 12 hexadecimal digits in [work records](discovery/work.tsv). The instructions below describe the first collection.

1. Pick a row in the [group index](groups.tsv). Its page keys point to the [capture ledger](captures.tsv) for the source URL and time. Several keys in one field are separated by a vertical bar. A target URL can point to a member page, faculty profile or departmental roster. We did not check every target.
2. Read the [observations](directory.tsv) or [mentor entries](fang-mentors.tsv) for that key. In the former, the target for a Nebraska card is the person’s profile. Georgia Tech identifies affiliations of research faculty, who may have no supervisory role. In the latter, dates and mentor titles follow the source, including typos. Each entry has its own section.
3. Check the [comparison](comparisons.tsv). On December 28, 2026, 71 of 88 addresses returned HTML. Six pairs offered too little content for a text comparison. Of the remaining 65, 40 matched and 25 differed after normalization. All 17 failed addresses were Northwestern profiles. [Separate follow-up](northwestern.md) recovered names on other sites. A 404, an empty section and a missing individual are different observations.

## Selection

[Search scope](scope.tsv) covers 67 campus and department domains. The [ranges](ranges.tsv) yielded 63,184 eligible HTML records in CC-MAIN-2026-51 across 41 of them. [Counts](coverage.tsv) include repeat captures and unrelated campus pages. See the [index filters](../method.md). We selected [88 URLs](pages.tsv) at 20 institutions, starting with chemistry and biochemistry directories, group sites, rosters and access terms. We included all indexed MIT Chemistry single-segment profile pages, Northwestern Chemistry faculty profiles in its profiles directory and Toronto Biochemistry faculty URLs in this search. We used the latest eligible capture for each exact address.

The first collection contributed 103 entries from 14 institutions. It uses explicit group links, rosters, named groups in the Georgia Tech research faculty listing, lab affiliations at Nebraska, Wisconsin site notes, the two Michigan Tech cases, the Luisi group and the Northwestern follow-up. It uses the December 28 card for Bowling Green. Faculty listed by field alone, equipment, general directory links and pages with no evidence of a particular group stay out. One named group may have several URLs. A faculty name can stand in for an unnamed group link. These entries do not estimate the number of active or recruiting labs.

At Nebraska we split the one double affiliation for lookup only and treated “WIlson” and “Wilson” as the same surname. The [source rows](directory.tsv) preserve both spellings. The Wisconsin [notes](biochemistry.tsv) retain the department placeholder, the historical alumni page and the individual lab pages. There is no inference of enrollment, pay or current activity from a name on a page.

## Differences

- The byte check hashes the HTML. Normalized text removes scripts, styles, SVG, templates, comments and tags, decodes common entities and collapses whitespace. Navigation can change the result. A text match can conceal a changed link.
- Exact rows include the label, target, person, role and any dated intake notice. Duplicate copies within a page collapse once. A dash means unavailable or inapplicable. A zero counts extracted entries in a supported section. Neither implies an empty lab. If one whole section vanishes, the other side stays uncompared.
- Bowling Green’s new cards appear in a quoted string. The reader parses that literal as data without running scripts. A shorter label and longer personal names produce pairs of rows. Compare the destinations before calling a group new. The 14 [opportunity pages](opportunities.tsv) are supplemental live observations reached through the new cards. The four columns check the shared language on 14 advisors accepting students, the approximate $29,000 stipend and waiver, rotations through two or three groups, and limited funding. An unmatched phrase is silent on the underlying fact.
- The [MIT sources](mit-sources.tsv), [Northwestern matches](northwestern.tsv), opportunity checks, Wisconsin notes and case narratives require separate review. A dated record, URL and hash allow checking a copy. A later web request cannot recreate the December 28 response by itself.

## Replay

From this directory with Node 24 and curl, retrieve one WARC record and check the URI, timestamp, status, lengths and digests.

```text
node ../replay.mjs mtu-fang-members "Jaspreet Kaur"
```

For a new comparison choose empty CACHE and OUTPUT directories outside the repository. The first capture command stops after the archive. Review the sources before the live step. The collector follows no redirects and a reused cache preserves successful checks at their original times.

```text
node ../crawl.mjs CC-MAIN-2026-51 CACHE scope.tsv
node ../capture.mjs CACHE/CC-MAIN-2026-51 pages.tsv
node ../capture.mjs CACHE/CC-MAIN-2026-51 pages.tsv --live
node catalog.mjs CACHE/CC-MAIN-2026-51 OUTPUT
node --test ../test.mjs test.mjs
```

The catalog validates the cached index ranges, selected captures, body hashes and live receipts. Compare the resulting six tables with the dated edition. The layout rules and insufficient-page flags describe these captures. Reinspect changed layouts and student roles. To rebuild the lookup from the checked-in tables, including the manual follow-up, run `node lookup.mjs OUTPUT`. Review any supplemental evidence again before replacing the edition.
