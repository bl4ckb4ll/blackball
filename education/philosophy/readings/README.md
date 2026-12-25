# Philosophy readings · 20 December 2026

[Readings](readings.tsv) · [Course identities](documents.tsv) · [Source URLs and fingerprints](inventory.tsv) · [All 167 schools](coverage.tsv) · [Catalog rules](programs.tsv) · [Course-code matches](matches.tsv)

## What the assignment count measures

4,835 records across 256 dated documents at 68 schools identify an explicitly required text or a scheduled reading. There are 505 required entries and 4,330 scheduled entries. A book used over several weeks can appear once as a required text and again for each assigned portion. These are observations of assigned material. They do not establish unique books, distinct course offerings, student completion or full degree paths. The schedules were reviewed selectively. Of these records 4,740 name an author, 2,872 include edition or publication information, 2,742 specify a portion, and 4,554 include a date, session or unit. Blank fields stay unresolved.

One comparison illustrates the need to preserve terms. MIT 24.01 recommended *Crito* for session 2 in [spring 2016](https://ocw.mit.edu/courses/24-01-classics-of-western-philosophy-spring-2016/pages/readings/), using Grube’s translation. In [fall 2025](https://live.ocw.mit.edu/courses/24-01-classics-of-western-philosophy-fall-2025/pages/readings/) it was required alongside *Apology* in session 4, translated by Jowett.

| Document treatment | Documents | Included in dated totals |
| --- | ---: | ---: |
| Offering with assignment evidence | 256 | 256 |
| Dated offering without a definite assignment | 20 | 0 |
| Undated or conflicting term | 33 | 0 |
| Sample | 13 | 0 |
| Draft | 4 | 0 |
| Master outline | 4 | 0 |
| Alternate or possible duplicate version | 4 | 0 |
| Host mismatch or registration listing | 14 | 0 |
| Unresolved course identity | 1 | 0 |

The 93 documents outside the dated count remain individually reviewable. Of the 349 distinct input files, 322 have some named reading evidence and 27 have none in this pass. The 6,136 rows across all document types include 401 optional entries, 156 listings of uncertain status and 20 bibliography entries. "Required" and "scheduled" describe the role inside a document. Always join the document kind before counting. In the school ledger, unresolved means outside the dated count. 84 roster schools had no selected document and another 15 had no qualifying dated assignment. No inference about public availability follows.

## Source identity and review

[Flexible Pipes replay](https://github.com/isomorphisms/flexible-pipes/tree/646f49aff27a4e5ee84215d896bf816a39220a5b/scripts/philosophy/readings) starts with the existing 357 selected URL keys. All eight alias URLs returned the same bytes as their retained counterpart. Of the 349 primary URLs, 331 returned the original bytes and 18 HTML responses differed. Both fingerprints are preserved. Re-inspection of changed responses contributed 176 dated assignment rows from 13 documents. The original-byte subset contributes 4,659 from 243. A new version cannot establish what appeared in the earlier response. Ten [linked MIT schedules](linked.tsv) are separate supporting sources, never extra courses.

Join readings.document to documents.document, then readings.source and documents.document to inventory.id. The locator reports the physical PDF page and extracted line or the HTML text line. The short anchor identifies a relevant occurrence. Inspect nearby instructions, tables and bibliographic keys for context. A repeated anchor may point to the first matching occurrence. The judgments about scope, author, edition, date and role are editorial. Dates include session numbers, weeks and topical units. An edition can describe a containing collection. The roster school is the original discovery attribution. Check notes for course documents from a different campus or institution. Those documents cannot establish readings there. We retained possible revisions separately, including two Boston versions and two Yale files with the same schedule. Additional overlaps are possible.

## What majors must take

[Program evidence](programs.tsv) contains 226 observations for 167 schools. 123 have at least one prescribed course, choice, distribution or elective rule. These include older catalogs and specialized tracks. 101 have at least one such rule outside indexed-only evidence. 39 rows rely on indexed source text and are marked in the note. The remaining 44 schools lack a documented major rule in this pass. Some have minor, general-education, sample-plan or program-status evidence. Neither a minor nor a sample plan establishes major requirements. Undated materials and program closures warrant particular care.

[Matches](matches.tsv) links only reviewed codes to their own institution, catalog source and rule. Among 58 documents with major-code matches, 47 have dated assignment evidence at 21 schools. Twelve of those 47 match a prescribed course, 23 a course in a choice set, nine a distribution and three an elective. Nine also match general education. A match is a code coincidence across the cited sources. The catalog year may differ from the syllabus term. It cannot establish a universal reading requirement. Courses outside the crosswalk may also qualify. Major, core and minor matches are separate rows. Avoid multiplying reading counts by joining all rules directly.

The Reading Room uses the observed assignments and access routes. [Reading Room source](https://github.com/bl4ckb4ll/syllabus/tree/research/philosophy-readings-20261220/reading-room) keeps book and edition access separate from evidence of assignment.
