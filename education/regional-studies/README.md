# Blackball · Area studies

December 19, 2026. Institutional course evidence for [Blackball](https://github.com/bl4ckb4ll/blackball/tree/51159a6d14e3d03a498b300f65385f82f9b7cdf6/education). The first comparison follows a Harvard seminar through Safavid history, philosophy and poetry. The second compares a novel and a history of migration for a paper at UT Austin. The reader also compares course lists for Ukraine, Poland, Lithuania and the Near East.

## Coverage

The **Programs** tab indexes 74 programs and tracks in 41 geographic groupings at 35 U.S. schools. The **Courses** tab contains reading lists associated with 41 programs at 21 schools. Of the 50 programs previously missing lists, 17 now have reading evidence. Four newly indexed programs have lists as well. The other 33 programs still have only catalog evidence. The sample includes degrees, tracks, minors and certificates. The Lithuanian minor at Illinois Chicago is historical.

| Course subject | Course lists | Reading records |
| --- | ---: | ---: |
| Near East, including Middle Eastern Studies | 14 | 96 |
| Ukraine | 7 | 65 |
| Poland | 6 | 157 |
| Lithuania | 7 | 50 |
| Iran and the Persian-speaking world | 3 | 47 |
| Turkey and the Ottoman Empire | 3 | 56 |
| Other geographic fields | 53 | 611 |
| All | 93 | 1,082 |

The place filter under Programs follows the credential. Under Courses it follows the class topic or regional context. For example, UT Austin offered Russia and Ukraine in World History under a broader degree. Lithuanian students at Washington can count a Baltic course as an option. A title can recur across classes and languages. The 1,082 rows count course uses of readings, including individual selections and sample titles.

This edition leaves out U.S. American Studies, Jewish Studies and Whiteness Studies. Native American and First Nations studies remain undecided. The earlier Hawaiian Studies sample is set aside as well. Latin America, the Caribbean, Canada and Mexico remain in scope. These decisions apply to programs. Works by any author on a course list are eligible.

The earlier area studies reader had SHA-256 `069a8f1da0c1e58a8a7ef1c87f4a2b6aa80274ff045b7b75fcd4b36a3dc9a89b`. This edition retains all 621 reading IDs across 57 lists and adds 461 reading records across 36 lists. To isolate the additions choose **Courses → Show → New in this edition**. The separate **Recovered from Common Crawl** filter shows the four schedules found by scanning department sites. **data/additions.tsv** records new course IDs and the timestamps for those four captures.

## Rebuild the reader

Node 22 or newer can build the HTML without a network connection. Run `node build.mjs Blackball-area-studies-expanded.html` from this directory. Expected SHA-256 is `c1a924fbad8c0d265b1fdd251532e42b6be539fc8f701512c63ea0d3212d16ba`. Font licenses are embedded and included under assets.

With Playwright installed and CHROMIUM pointing to Chromium, run `node src/ui.test.cjs Blackball-area-studies-expanded.html`. An optional second argument gives an existing screenshot directory. The offline tests used Chromium 158 at 320, 360 and 1280 CSS pixels, including dark mode, both sets of geographic filters, selections by course and subject, Cyrillic and accent-insensitive searches, comparison navigation and the school directory.

## Read the tables

* **data/paths.tsv** links a program to its school, credential, rules, source and course IDs. An empty course field means no reading list was collected for that program. **data/courses.tsv** gives term, course number, course source, possible place in the curriculum and uncertainty about eligibility. **data/context.tsv** adds supporting sources. Catalog dates can differ from teaching dates.
* **data/readings.tsv** is a manually reviewed selection. Subjects are editorial. Check the portion field before interpreting a title. Of 93 lists, 58 are syllabi, one is a proposed syllabus, 12 are schedules and the others include booklets, descriptions and examples. Ohio State’s submitted Spring 2024 syllabus for SLAVIC 2345.20 appeared in a course proposal. It does not establish the readings used in Spring 2025. The indexed proposal now redirects to sign-in. Johns Hopkins lists one planned Spring 2027 class. Harvard concentration credit for ISLAMCIV 162 remains unconfirmed. Washington’s Danish major lists SCAND 232 when taken for DAN 490 credit. One Columbia document covers two tentative term schedules. Pittsburgh’s Spring 2019 cover lists three required volumes. A fall calendar supplies 26 individual story entries, with no confirmed dates for that spring. Princeton’s NES 247 lists 15 examples across offerings. Utah HIST 1310 mixes required and suggested readings. The course entries distinguish these cases.
* **data/comparisons.tsv** selects examples for the 28 comparisons. **data/overlaps.tsv** connects 37 of the area records to 43 history entries. The selection checks work identity where possible and keeps the original translators and page ranges visible. **src/history.mjs** takes the path to the [pinned history data](https://github.com/bl4ckb4ll/syllabus/tree/19b1045c8e0aa8df5f1428590a86d317c10a16c0/reading-room/web/data). Use a second argument of `candidates` to see possible title matches. Omit it to rebuild the reviewed history subset.
* **sources/documents.tsv** lists 186 distinct institutional source URLs, omitting fragments. A second direct request returned 65 PDFs and 88 HTML pages. The other 33 requests returned an interim response, redirect or error. Some pages were read from indexed public copies. In particular both Pittsburgh Polish syllabus URLs returned 404 on direct recheck. A successful response can also reflect a later revision.
* **src/check-sources.mjs** accepts `fetch` or `offline` and an external cache directory. Poppler extracts text from PDFs. The script rewrites the receipt table. Preserve the original receipts when rechecking live pages. Offline mode cannot reconstruct a past error from an absent file. Document bodies stay outside the project.

## Discovery and Common Crawl

The U.S. **Schools** tab uses 32 selected [NCES Area Studies](https://nces.ed.gov/ipeds/CipCode/cipdetail.aspx?cip=05.01&y=56) codes in **sources/codes.tsv**. Broad residual categories and U.S. fields are omitted. The importer selects level 5 in the 2024 revised and 2025 completion files. Of 325 institutions, 254 report first majors, 25 show awards only as second majors and 46 have zero counts. A blank means there was no corresponding row. Across the two years 832 institution and field pairs appear in 25 codes. A school’s presence establishes no particular correspondence between a catalog listing and a federal field.

* **src/ipeds.mjs** adapts the [history importer](https://github.com/bl4ckb4ll/syllabus/blob/a7f37da6f3cd8ecba39be82365e55c65e82c7c09/planning/2026-12-18-history/frame/ipeds.mjs). Use mode `fetch` followed by an external cache path, then `check` or `rebuild` with that path. It verifies the ZIPs and members against **sources/ipeds-sources.tsv**.
* **src/discovery.mjs** prints the query plan. A first pass groups 320 domains by their largest field across years. Four more targeted queries cover the named interests. The 59 requests produced 556 possible links. These can include unrelated documents. The exported survey function accepts a search callback. To replay captured result text, supply a directory containing s001.txt through s059.txt. Only the plan, summaries and candidate URLs are included. Additional department and catalog searches and manual source review supplied the curriculum evidence.
* **src/common-crawl.mjs** accepts `fetch` or `offline` and a cache directory. The program uses the sorted CC-MAIN-2025-51 cluster index and 77 compressed CDX blocks to check 186 known URLs. It recorded 15 exact matches. **sources/crawl-index.tsv** identifies blocks and hashes. **sources/captures.tsv** records the WARC coordinates. The routing key approximates SURT and uses a single candidate block per source. A miss can reflect a different URL, block boundary, protocol, date or crawl coverage.
* **src/records.mjs** takes the same two arguments with a separate cache and verifies the 15 WARC responses by range, target and digest header. **sources/record-checks.tsv** preserves titles and response hashes. This set includes two Rutgers course synopses. It does not establish that each archived copy contains the same reading list as the separately reviewed course source.
* **src/pitt.mjs** takes the same arguments and a third cache directory. It uses binary search over byte ranges of three earlier indexes. The Slavic department host had 1, 22 and 10 captures in 2019-51, 2021-49 and 2024-51 respectively. Neither Polish syllabus path appeared there. **sources/pitt-blocks.tsv** records the search and **sources/pitt-matches.tsv** has only its header.

### Finding previously unknown URLs

The following commands run from this directory. Use an external cache path. After a successful fetch, replace `fetch` with `offline` to replay cached responses. Preserve the original tables before refreshing them.

```
node src/common-crawl.mjs fetch /tmp/area-cc
node src/discover-courses.mjs fetch /tmp/area-cc
node src/audit-captures.mjs /tmp/area-cc
node src/records.mjs fetch /tmp/area-records
node src/pitt.mjs fetch /tmp/area-pitt
```

The department scan uses the pinned index from the first command. It searches three CDX blocks covering the Slavic, Asian and Scandinavian departments at Washington and Middle Eastern Studies at Rutgers. The path patterns and course codes are explicit in **src/discover-courses.mjs**. The scan kept the latest qualifying capture for each of 66 course URLs and checked WARC targets and digest headers. Just 20 pages had one of the keyword signals. The signals help prioritize inspection. A schedule may lack all of them.

**sources/department-blocks.tsv** and **sources/department-pages.tsv** identify the ranges, captures and hashes. Human selection yielded 114 reading records from four Washington schedules. **sources/assignment-checks.tsv** gives the normalized text offset of the first title match and the number of occurrences. Two titles in each Andersen class use variants for matching. One is a heading and the other corrects a misspelling of Cinderella. Title presence alone cannot verify the dates, reading status or curricular role. The source cache and full pages stay outside this distribution.

## Finding copies

Each reading has an Archive.org search and an AbeBooks affiliate search. The 193 direct reading links use 137 destinations. Some are excerpts, alternative translations or original-language editions. Five returned 403 or 503 on recheck and carry warnings. **src/check-texts.mjs** refreshes **sources/open-links.tsv**. Of 250 reviewed Archive catalog matches by course use, 212 report restrictions and 38 have unverified access. A work can appear in a different edition or collection. Two selections match the SMS reader’s translations by Samuel Butler. The Iliad discussion concerns Book 23 and the Odyssey discussion concerns Book 8. Phone links prepare a reading request that starts at Book 1.

**src/access.mjs** takes six arguments in order. Supply a mode, the [history checkout](https://github.com/bl4ckb4ll/syllabus/tree/19b1045c8e0aa8df5f1428590a86d317c10a16c0), an external cache directory, [SMS books.json](https://github.com/Ashtray-Archer/sms-book-reader/blob/169136b01f998f86db525acd6604bf8aac7d8860/cmd/remote-reader/books.json), [AZ bin/abe](https://github.com/Ashtray-Archer/az/blob/249c02b5669c1f6c9682fa5848b1b946e147a7ce/bin/abe) and a trusted Grease executable. Use absolute paths and make jq available. Mode `catalog` checks affiliate and phone links. Mode `offline` also checks cached Archive responses. Mode `fetch` fills missing responses. Search order follows the full reading table. New responses can change hashes and require review. External caches are omitted. No purchase or message was sent.
