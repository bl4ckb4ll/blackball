# Comparing outside lists with the reading collections

Checked December 30, 2026. [Source directory](benchmarks.tsv)

## Can we find the books that appear in Open Syllabus?

The [July 2024 list](https://blog.opensyllabus.org/top-100-assigned) has 116 numbered books despite the headline. The author filtered the list by publication date and genre. Its numbers identify positions within that article. They are independent of the ranks displayed in Analytics.

We screened the whole list against 3,451 reading rows in [gender studies](https://github.com/bl4ckb4ll/blackball/blob/826cce117ca1b11eca92364ff0c8540ffb069e25/education/teaching/gender-studies/readings.tsv) (2,362), [Marxism](https://github.com/bl4ckb4ll/blackball/blob/826cce117ca1b11eca92364ff0c8540ffb069e25/education/teaching/marxism/readings.tsv) (507) and [liberal arts](https://github.com/bl4ckb4ll/blackball/blob/826cce117ca1b11eca92364ff0c8540ffb069e25/education/teaching/liberal-arts/readings.tsv) (582).

1. For each numbered entry use the title before its first colon and the author as printed. Lowercase both, apply Unicode NFKD, remove combining marks, replace runs of characters other than letters or numbers with single spaces and trim. Apply the same normalization to the local title and author. Liberal arts uses `work_and_extent` for the title.
2. Keep a candidate when the normalized main title occurs as contiguous whole words anywhere in the local title and the final word of the external author string occurs as a whole word in `author_or_editor`. This simple screen can miss translated titles, initials, reordered names and shortened references.
3. Inspect the authors, subtitles and portions. Count each distinct list number once. The [candidate table](os-audit.tsv) retains all 13 rows for nine list numbers. The same Bryn Mawr reading appears in two collections. Three Berkeley meetings concern one work. At number 110 the author and main title agree but the subtitles identify different works.

Eight books have plausible counterparts. One of them, number 4, appears as a recommended chapter. The remaining 107 books had no candidate under this rule. The comparison establishes neither edition identity nor which syllabi the two projects have in common.

[Open Syllabus 2.14](https://docs.opensyllabus.org/) describes 32,941,092 documents. Its [release announcement](https://blog.opensyllabus.org/Spring-2026-Update) and the documentation give different totals for institutions and citations. The [free interface](https://blog.opensyllabus.org/about-accounts) stops at 2019 and hides the syllabi. A [file format](https://docs.opensyllabus.org/format.html) alone cannot supply the missing records. We could not verify a public full export.

## Can we account for every open course Yale lists?

For each of the 40 rows in [Yale’s course table](https://oyc.yale.edu/courses), match provider `yale`, course code and term in [open-courses.tsv](https://github.com/bl4ckb4ll/syllabus/blob/3ac18d4f860d976f10d4ceb35a63983958c65220/reading-room/web/data/open-courses.tsv). Exclude the two separate notices of moves to Coursera. Each key matched one row. Titles and instructors agreed exactly. ECON 252 appears in spring 2008 and spring 2011, so counting by code alone loses an offering.

Join the local ID to `item` in [open-lessons.tsv](https://github.com/bl4ckb4ll/syllabus/blob/3ac18d4f860d976f10d4ceb35a63983958c65220/reading-room/web/data/open-lessons.tsv). That table links to five materials across three offerings. The [comparison](yale-audit.tsv) records the local URL and link count. A zero means only that this table has no direct lesson link. It says nothing about materials elsewhere.


## Following the Yale links

The [new course table](yale-materials.tsv) adds a selected requirement and the first listed lecture for each of those 40 offerings. Use `local_id` to join it to the [session list](yale-lectures.tsv) or the earlier course table. The [Roman Architecture assignment](https://oyc.yale.edu/history-art/hsar-252/paper-topics) offers a chance to design a city. The [course page](https://oyc.yale.edu/history-of-art/hsar-252) starts at lecture 2. The path even changes from `history-of-art` to `history-art`.

We kept the published order and followed the links instead of filling in sequence numbers. The list contains 1,062 distinct session destinations, including 38 exams. Some links point to updates or guest lectures. In ENGL 220 the site puts lecture 19 ahead of 18. The index does not establish the availability of every recording or attachment. The earlier lesson count remains a baseline in the other repository.
