# From archived pages to current lab listings

The starting point was the [Common Crawl index](https://index.commoncrawl.org/). The December 2026 crawl covers December 1–14. [Campus and source domains](scope.tsv) include the institutions in the two examples, Michigan schools and a selection of other US research universities. [Earlier searches](scope-history.tsv) use narrower host prefixes. These samples cannot estimate how many university labs exist.

## Records

1. [Index ranges](ranges.tsv) identify compressed CDXJ blocks by collection, file, byte range and digest. [Coverage](coverage.tsv) counts index rows for HTTP 200 HTML without query, fragment, explicit nondefault port or user information. It includes repeated captures. A zero means no eligible result in that search.
2. Choose pages from the index before comparing them with the web. The selection covers research directories, the indexed MIT materials faculty profiles with a single name segment, and specific follow-ups on work, recruiting and attribution. See [2026](pages.tsv), [2025](pages-2025.tsv) and [2021](pages-2021.tsv). For each URL the latest eligible capture in that collection wins. [Captures](captures.tsv) gives 60 reproducible records, including unhelpful responses. Each has a Common Crawl WARC path, range, time, compressed SHA-256, Common Crawl payload digest and HTML SHA-256. A WARC is a web archive file. No personal contact lists or raw response headers are republished.
3. [Comparisons](comparisons.tsv) joins by `page`. For 49 of 60 captures the same address yielded enough HTML to compare. Of those, 31 had the same normalized text and 18 differed. The text check removes script, style, SVG, template, comment and tag markup and compresses whitespace. It includes navigation, does not render JavaScript and can miss a link change. For supported layouts the separate row comparison includes destinations, names and people. A changed label or link can produce a pair of unmatched rows. Review both before inferring a transition.
4. [Directory](directory.tsv), [faculty links](faculty-links.tsv), [facilities](facilities.tsv) and [jobs](job-listings.tsv) record `both`, `archive_only`, `live_only` or `uncompared` for exact extracted rows. A dash means missing or inapplicable. People are separated by a vertical bar. Read a name in the role given by the source. Michigan Tech lists contacts. The directory preserves shared destinations such as MIT Physics’s three different entries pointing to ciqm.harvard.edu. Identical rows within a page collapse once. The media group labels include names read from logos. A zero for an MIT profile means the specific website field yielded no link.
5. [Work observations](work.tsv) cite a page key or a directly inspected URL with a section locator. URLs used directly in that table are supplemental sources reviewed December 28, 2026. The [CMU comparison](cmu.md), [Gibson roster](gibson-people.tsv) and work observations are editorial records. Revisit them after a new run. Extraction cannot decide group identity, selection or credit.

## What changed and what failed

- Blueprint’s FAQ survived the removal of the predoc job card. MIT’s Spatial Sound Lab lost an October event announcement. The Election Lab reordered the same funders. At Michigan State, newer items in the recent-posts list changed the text of a page carrying a spring 2025 meeting agenda.
- Seven direct comparisons failed. CMU robotics and Blueprint’s 2025 report redirected. [CMU’s new topic pages](cmu.md) were checked separately. The [report’s new address](https://blueprintlabs.mit.edu/annual-reports/2025-annual-report/) is a lead. The Imperial interview and U-M Battery Lab returned 403, CMU Graphics and MIT media returned 503, and the old MIT Gibson URL returned 404.
- Four pairs lacked usable text. Michigan State Forestry served an interstitial. Georgia Tech Psychology reported a vocabulary error. MIT Civic Data Design and the DROP graduate page supplied too little usable body text to establish the relevant content. Preserve all four as retrieval gaps.
- Only the historical side can be reconstructed from Common Crawl here. The live side preserves check times, hashes, selected structured fields and reviewed observations. Later requests may return different content.

## Repeat the check

With Node 24.24 and curl 8.14 or compatible versions, run from this directory. This reads just one compressed record, validates its URI, date, HTTP response and digests and prints a short context around the matching phrase.

```text
node replay.mjs mit-blueprint "Policy and Research Manager"
```

For the full run, choose fresh cache and output directories outside the checkout. Replace CACHE and OUTPUT with those paths. Allow about a gigabyte of working space. The three cluster indexes alone total about 340 MiB. Source selection and the live step are separate. The research pages in the manifests are the only live targets. The collector skips HTTP-only live URLs and does not follow redirects. A reused cache replays successful observations at their original times.

```text
node crawl.mjs CC-MAIN-2026-51 CACHE scope.tsv
node crawl.mjs CC-MAIN-2025-51 CACHE scope-history.tsv
node crawl.mjs CC-MAIN-2021-49 CACHE scope-history.tsv
node capture.mjs CACHE/CC-MAIN-2026-51 pages.tsv --live
node capture.mjs CACHE/CC-MAIN-2025-51 pages-2025.tsv --live
node capture.mjs CACHE/CC-MAIN-2021-49 pages-2021.tsv --live
node catalog.mjs CACHE OUTPUT CC-MAIN-2026-51 CC-MAIN-2025-51 CC-MAIN-2021-49
node --test test.mjs
```

Omit `--live` to retrieve only the WARC records first. The catalog needs the comparison receipts from the live step. The test reads checked-in results and uses small synthetic corruption cases offline. Compare regenerated tables with this dated edition before adopting changes.

The [chemistry review](chemistry/discovery/README.md) follows all 146 original leads and adds a separate search across 187 domains.

For expansion, add a campus domain to a copy of the scope and inspect its filtered index. The [leads](leads.tsv) use the first collection, taking one short path per unselected host whose first label ends in lab, labs or group. The rule misses names such as Xena and off-campus sites such as lornagibson.org. Follow faculty links, project credits and funding notices back into the index. Select new URLs explicitly and inspect each layout before adding a parser. An unrecognized page remains unclassified.
