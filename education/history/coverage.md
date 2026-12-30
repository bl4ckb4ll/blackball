# History coverage on December 30, 2026

[Browse the programs](programs.md) · [Compare the work](README.md) · [Coverage by school](coverage.tsv) · [Remaining gaps](gaps.tsv)

We have a documented History rule at **429 of 1,199 US reporting units** in the [national index](https://github.com/bl4ckb4ll/syllabus/blob/3ac18d4f860d976f10d4ceb35a63983958c65220/reading-room/web/data/history-index.tsv). That includes historical and partial rules. It is a count of evidence collected. We cannot infer from it how many schools offer a History major today.

| Source | Schools added | Running count |
| --- | ---: | ---: |
| [National review](https://github.com/bl4ckb4ll/syllabus/blob/3ac18d4f860d976f10d4ceb35a63983958c65220/planning/2026-12-21-history/batch/README.md) | 286 | 286 |
| [Twelve-college comparison](../majors/README.md) | 11 | 297 |
| [This review](majors.tsv) | 132 | 429 |

Use the national rows with `frame = positive_us`. Count `direct`, `indexed` and `retained` in the original major column. Add each UNITID once from the [earlier table](../majors/majors.tsv) where field is History. Swarthmore already had an indexed excerpt. Add the rows in [coverage](coverage.tsv) with `scope = history`. Of these, 131 had no rule and Messiah had only a plan. Of the 132, 81 have no edition date and 15 are explicitly 2026–27. An undated catalog can still give a rule. A proposed schedule alone cannot establish one.

The [135 programs](programs.md) span 39 states and DC. The three other records document [Georgia Tech’s interdisciplinary BS](<https://hsoc.gatech.edu/sites/default/files/2025-10/BS-HTS%20Degree%20Checklist%20%2825-26%29_1.pdf#page=1>), [Bowie State’s joint program](<https://www.bowiestate.edu/academics/colleges/college-of-arts-and-sciences/departments/history-and-government/undergraduate-programs/history-and-government-major/program-requirements.php>) and [Cortland’s dual teaching route](<https://www2.cortland.edu/departments/history/sst-his-dual-major-requirements>). They remain in the 770 gaps for a separate History route. The [gap table](gaps.tsv) sorts schools by previously assigned entries, then all reading entries, then UNITID. Zero measures this collection only.

## A course number can answer only part of the question

Forty-seven of the 132 schools already had course records. Their 246 sections contain 668 reading entries in the older collection. Forty-two schools have at least one assignment or scheduled reading there. We prioritized schools with this material, then added others with accessible rules. The sample cannot estimate how common a graduation requirement is.

The [92 reviewed sections](matches.tsv) at 17 schools point to 194 existing reading entries, including recommendations and optional material. A blank instructor field retains a gap in the earlier record. The table records a relation between a section and a rule. Keep both dates. A rule from one year does not show it governed an earlier or later class.

| Role in matches.tsv | Sections | How to read it |
| --- | ---: | --- |
| named | 18 | The program calls for this course number. Section assignments can vary. |
| prerequisite choice | 45 | [Florida International](<https://sipa.fiu.edu/academics/advising/resources/his-track-sheet-1.pdf#page=1>) offers ten options for two introductory slots. AMH 2010 and 2020 are two options. Florida AA coursework can affect which slots remain. |
| dual enrollment | 11 | The earlier review flagged these FIU sections separately. No major placement credited. |
| level choice | 2 | Idaho independent study courses fall within a level range. Delivery eligibility needs confirmation. |
| list choice | 1 | [Northern State](<https://northern.edu/sites/default/files/academic-affairs/2025-2026/nsu-newsitereq-history.pdf#page=3>) lists Early Church as one European option. |
| seminar candidate or range candidate | 3 | The code fits a range. A seminar designation still needs checking. |
| outside hours | 4 | The [Ohio State BA](<https://history.osu.edu/sites/default/files/2026-12/History%20Undergraduate%20Handbook%202026-2027.pdf#page=2>) starts counting at 2000. These four surveys are below that level. |
| general education | 4 | Wright State’s department sequence includes HST 1100 and 1200. The [Sinclair agreement](<https://www.wright.edu/sites/www.wright.edu/files/page/attachments/sinclair-wright-path-guide-history-aa-to-history-ba.pdf>) applies them to general education. |
| plan only | 4 | [Houston-Downtown](<https://www.uhd.edu/academics/humanities/undergraduate-programs/history/degree-sheet.html>) gives a major total. The [map](<https://www.uhd.edu/documents/academics/advising/accessible-maps-april-2023/chss/ba-history-4-year-map-2023-final.pdf#page=1>) supplies a sample sequence. |

At [Toledo](<https://catalog.utoledo.edu/undergraduate/arts-letters/history/ba-history/ba-history.pdf#page=1>), HIST 2000 is required. Of the six book and article entries in [Kristen Geaman’s fall section](<https://utoledo.simplesyllabus.com/api2/doc-html/91ste1ieu>), three are marked required and three only listed. At [Wright State](<https://liberal-arts.wright.edu/humanities-and-cultural-studies/bachelor-of-arts-in-history>), [Awad Halabi’s methods class](<https://wright.simplesyllabus.com/api2/doc-html/6sxj3ji8v>) and [Opolot Okia’s research seminar](<https://wright.simplesyllabus.com/api2/doc-html/7lmcqw7y1>) both specify Rampolla’s *A Pocket Guide to Writing in History*. Their ISBNs differ. These examples use the pinned reading records below. The program sources alone say nothing about those books.

## Reuse the data

- [majors.tsv](majors.tsv) uses the same fields as the earlier comparison. Join to [coverage.tsv](coverage.tsv) by UNITID for scope and prior counts. [sources.tsv](sources.tsv) supplies additional evidence. A date from a filename is identified in the edition field.
- Join `prior_path` to `path` in [the earlier course table](https://github.com/bl4ckb4ll/syllabus/blob/3ac18d4f860d976f10d4ceb35a63983958c65220/reading-room/web/data/degree-path-courses.tsv). Join `matches.course_id` to its `course` field. Split `prior_reading_ids` on spaces to look up `id` in [the earlier reading table](https://github.com/bl4ckb4ll/syllabus/blob/3ac18d4f860d976f10d4ceb35a63983958c65220/reading-room/web/data/degree-path-readings.tsv). Each ID belongs to the same course and campus path. The four Ohio State regional campuses keep their own records. No main-campus rule was assigned to them.
- [courses.tsv](courses.tsv) contains ten syllabi and two term descriptions. The two Portland State sections, Messiah 401 and Longwood 250 retain their earlier course IDs. The eight other course IDs belong to this supplement.
- [readings.tsv](readings.tsv) has 65 selected entries, including films, writing guidance, alternative material and individual portions of a work. Fifteen rows refer back to 14 earlier entries via `prior_reading`. A return to a book can cover different pages.
- [tasks.tsv](tasks.tsv) has 66 records including stages, revisions and group duties. Join each table’s `course_id` to `courses.id`. For the 20 tasks with text references, split `text_ids` on spaces and join to `readings.id`. Read `connection` before counting any of the 37 links as required reading. A common meeting date by itself establishes no assigned response. A blank link leaves the specific text open.
- This supplement uses direct links and locations within each document. The national tables, older snapshots and [published Reading Room](https://bl4ckb4ll.github.io/syllabus/) are unchanged.
