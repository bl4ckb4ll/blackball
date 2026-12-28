# What the lab directories missed

[Browse 750 group and faculty entries](../groups.tsv) · [Check a hostname](review.tsv) · [Read 268 observations about work and participation](work.tsv) · [Compare archived and live pages](comparisons.tsv)

The December 28, 2026 collection adds **433 entries across 56 institutions**. Of those institutions, 51 are new to the chemistry index. All 317 earlier entries remain. The [198 cross-disciplinary listings](../../first-sample.md) describe a separate sample with overlapping coverage. Adding the two totals would count some groups twice.

## Where the 433 additions came from

The [first search](../../leads.tsv) selected one page per hostname whose first label ended in *lab*, *labs* or *group*. We recovered all 146 responses from Common Crawl and checked each for a research group and evidence of chemistry or biochemistry. The [review](review.tsv) records the first reading, a short phrase to find on the archived page, any follow-up URLs and the decision.

| Decision | Hosts | Treatment |
| --- | ---: | --- |
| Include | 60 | One new entry each, with status where the evidence allows. |
| Already covered | 3 | Northwestern’s Mirkin, Odom and Rogers groups retain their existing entries. |
| Other subject or outside this collection | 73 | Keep the evidence for future subject reviews. |
| Service or other unit | 9 | Keep separate from research groups. |
| Uncertain | 1 | Caltech’s [Phillips lab](https://www.rpgroup.caltech.edu/research/index.html) describes physical biology. Its roster includes biochemistry students. That leaves its place in this collection open. |

Of 16 initially uncertain cases, follow-up supplied chemistry evidence for 11 and placed four outside this collection. Caltech’s [two Chan groups](review.tsv) have different investigators, David Chan and Garnet Chan. [David Tirrell](https://tirrell-lab.caltech.edu/) reports that his lab closed in spring 2025. The index keeps that history and marks the closure.

**Another 373 entries** came through departments, rosters, faculty, centers, publications, awards and student accounts. The [Rochester website list](https://www.sas.rochester.edu/chm/groups/index.html) yielded 24 names. Its [personnel tables](https://www.sas.rochester.edu/chm/people/group.html) yielded 147 person–group rows across 28 named groups. After joining 18 common labels, the two sources give 34 entries. The empty White Group table supplies no affiliation. The website listing still supplies a group.

## What work did people get credit for?

**Haverford.** In the [college interview](https://www.haverford.edu/college-communications-chemistry/news/sam-epstein-19-co-authors-chemistry-research-scientific), Louise Charkoudian credits Emily Winesett with training Sam Epstein and helping write and revise the manuscript. The [paper’s contribution statement](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6527581/fullTextXML) credits Winesett with research and analysis. It names Epstein, Casey Londergan and Charkoudian for writing. It has no separate revision category. Keep both accounts. The college interview was available through an indexed copy. The direct request returned 403.

**North Carolina A&T.** The [center](https://prem-dmr.org/projects/294) lists Bishnu Bastakoti among its researchers. [NSF 2122067](https://api.nsf.gov/services/v1/awards/2122067.json) records $840,000 obligated to the institution for the partnership led by Dhananjay Kumar. The [2023 paper](https://par.nsf.gov/servlets/purl/10421518) credits Moses Ashie with investigation, methods, validation and drafting. It credits Bastakoti with supervision and funding acquisition, and Kiran Subedi of the Analytical Services Laboratory with methods, validation and manuscript review. The sources leave individual pay and the division of costs across grants open.

**Caltech.** On December 3 the [Ismagilov roster](https://ismagilovlab.caltech.edu/lab-members) listed Matt Cooper as a graduate student in biochemistry and molecular biophysics. On December 28 it listed him as a staff research scientist in sequencing and AI. [Both readings](directory.tsv) also identify Anika Gupta as a technician and Emily Tu as an undergraduate research assistant. The observations date the listings. We have no appointment date.

## What does a funded position cover?

At Southern Illinois University Edwardsville, [Kevin Tucker’s project](https://www.siue.edu/urca/about/bio/Tucker.shtml) advertises one funded place, unlimited unfunded places, six to nine hours a week and zero to two credits. A team leader trains newcomers. The [assistant roster](https://www.siue.edu/urca/assistant/current-assistants.shtml) lists six people with Tucker and does not identify which, if any, received the $750 account credit. The [spring 2027 application page](https://www.siue.edu/urca/assistant/how-to-apply.shtml) still labeled five chemistry mentors open after its December 21 deadline. We cannot establish that new applications were accepted.

Compare [Danielle Smith’s 2018 award](https://www.siue.edu/news/2018/03/SIUE-Student-Funded-for-Research-on-Antibiotic-Presence-in-Groundwater.shtml). She worked with Tucker. Her $500 covered sampling and processing supplies. Her wages remain unknown. [Geneseo’s 2026 offer](https://www.geneseo.edu/chemistry/chemistry-and-biochemistry-summer-research-fellowships/) explicitly separates an eight-week $4,500 stipend from $500 for materials. Students arrange housing and transportation. The same page lists earlier students. The 2026 terms cannot establish what they received.

## Evidence and limits

- [Scope](scope.tsv), [ranges](ranges.tsv) and [coverage](coverage.tsv) cover 187 domains. In CC-MAIN-2026-51, 209 compressed index ranges yielded 2,369,664 eligible HTML captures, including repeats and unrelated pages. [Selection](select.mjs) retained 13,006 records by URL pattern or explicit target, then added the 146 original lead coordinates separately. Three domains yielded zero eligible captures. We selected 81 further pages for individual review. This is a targeted sample. A campus with few entries may have many more labs.
- [Pages](pages.tsv) and [captures](captures.tsv) resolve the 146 `lead-` and 81 `cc-` keys. Each receipt includes the archive address, offset, length, time and digests. We found 19 matching captures in the [prior collection](../expansion/captures.tsv) and kept them there. Of the 433 additions, 195 cite at least one new archive key and 238 rely on supplementary evidence.
- [Comparisons](comparisons.tsv) distinguish bytes from normalized text. Of 227 archived pages, 203 returned live HTML at the same address. Normalized text matched on 174 and changed on 26. Three pairs had too little usable text. Another 24 lacked a live comparison, including five HTTP-only URLs. [Access gaps](gaps.tsv) also record failed follow-ups. A redirect, blocked request or missing name cannot establish closure.
- [Supplement](supplement.tsv) records 15 additional live directories under `web-` keys. [Directory](directory.tsv) contains 440 selected observations. [Extraction](fields.mjs) is specific to the recorded layouts and sections. A field can be `both`, `archive_only` or `live_only` when both sides yield rows. `uncompared` and `live_uncompared` preserve the observed side when the other side has no usable rows.
- [Work](work.tsv) gives the observation, limits, URL, locator and review date for 268 readings of 180 distinct addresses. For `work-` followed by 12 hexadecimal digits, look up the page column directly. These keys use the first 12 digits of SHA-256 over the URL, a tab and the source digest or dash. Seven readings of five indexed sources lack a body digest. Inspect the locator and access note before relying on them. A paper can appear under multiple institutions.
- [Lookup](expand.mjs) groups entries by institution and case-insensitive label. Rochester’s matching surnames use the department’s website labels, including Paton Lab. Two Virginia Commonwealth pages for Xuewei Wang resolve to one entry. Rice’s Kürti spelling stays in the work records under the prior Kurti lookup. People include collaborators and other people named in the evidence. Check each role before inferring membership. A dash means the field was left unfilled.

## Recheck the collection

From this directory, use Node 24 with curl. To verify one archive record and print the surrounding passage, run any of these commands.

```sh
node ../../replay.mjs lead-ismagilovlab-caltech 'Matt Cooper'
node ../../replay.mjs lead-tirrell-lab-caltech 'closed in the spring'
node ../../replay.mjs cc-geneseo-funds 'stipend'
```

To repeat collection, use a fresh cache for live checks. Live pages and timestamps will change. Keep new observations separate until reviewed.

```sh
node select.mjs cache
node ../../capture.mjs cache/CC-MAIN-2026-51 pages.tsv --live
node supplement.mjs cache/CC-MAIN-2026-51
node catalog.mjs cache/CC-MAIN-2026-51 check
```

The catalog checks the index ranges, selected response coordinates, payloads, stored bytes and original lead phrases. It regenerates six tables in `check`. The lead decisions and work readings are manual. Rebuild the index from the checked-in tables offline and compare it with the published copy.

```sh
mkdir -p check
node ../lookup.mjs check
cmp check/groups.tsv ../groups.tsv
node --test ../../test.mjs ../test.mjs ../expansion/test.mjs test.mjs
```
