# Sources and coverage

[Browse the courses](README.md) · [How students learn dialectics](dialectics.md) · [Compare texts](compare.md)

These courses have publicly available syllabi, descriptions or teaching materials. A course enters the collection through an explicit method, a sustained reading of Marx or later Marxists, or a substantial unit on communist movements and governments. A syllabus documents what an instructor planned for a class. A lecture or a dated assignment can tell us more about a particular lesson. None tells us how many students completed the work.

We describe a course as an offering unless we can identify a program that requires it. For [Michigan’s Advanced Urban Theory](dialectics.md#who-takes-the-course-and-who-chooses-the-question) both the planning Ph.D. rules and the fall 2026 syllabus identify the program. The essay sheet gives students a choice. A degree requirement, an assigned book and an essay option answer three different questions.

The [Goucher exercise](https://faculty.goucher.edu/eng215/working_with_marxist_criticism.htm) specified the story and the method. The [UMass Amherst paper](https://people.umass.edu/dbasu/Econ710_SP2019_Syllabus.pdf#page=2) specified the method and let students choose the subject. The [Chicago paper](https://college.uchicago.edu/sites/default/files/documents/signature-courses/Eyferth%20Everyday%20Maoism%20Syllabus_0.pdf#page=2) gave three options and suggested photographs of Mao’s book as an example for one. None of these prompts prescribed a political conclusion.

The headings and the `focus` field describe the selected material. A course on Soviet history can belong here on the strength of its historical sources alone. No tally of professors’ beliefs or estimate of how common these courses are follows from these records.

## Following a source

1. [Courses](courses.tsv) identifies the institution, instructor as credited, course number, term, document type and source. Use `course` to join the four tables. The page column names a file in [courses](courses/). Each course appears once even if it has several departmental numbers.
2. [Readings](readings.tsv) gives the meeting, status, author, title, portion, location and source for each entry. PDF links count from the first page of the file. The portion column gives pages in the assigned text. Titles and names sometimes follow a shortened syllabus form. Spelling, punctuation and capitalization have been normalized in places.
3. [Assignments](assignments.tsv) includes preparation, discussion questions, paper options, project stages and examinations. Instructions are paraphrased. Quoted questions on the course pages come from the cited material. A reading question does not establish a graded essay.
4. The [link table](assignment-readings.tsv) joins a task to a reading in the same course. Keep the basis and scope with the pair.

| Basis | What the record supports |
| --- | --- |
| prompt | The task identifies the material, as in [Grinnell’s first analysis](courses/grinnell-his242-2022.md#student-work). |
| reading set | The task covers a group. [Saint Louis](courses/slu-pols4740-2021.md#student-work) asks for a summary of each week’s selection. |
| choice | The writer chooses from a set. The links may cover only some alternatives. |
| week choice | At [Oregon](courses/oregon-soc618-2012.md#student-work) a paper can take up one or more texts from a particular week. |
| example | The instructor offers a possible source, such as [*China Pictorial*](courses/chicago-hist24507-2018.md#chicago-hist24507-2018-r019). |
| schedule | The course puts the material near the task. A shared date alone cannot establish what the student had to cite. |

A paper with no fixed bibliography may have no links. A single paper with 15 alternatives can have 15 links. Counts describe the entries here, including repeated meetings, excerpts, optional texts, handouts, film clips and examples. They cannot measure the number of books a student finished.

## What survives

- [Western Kentucky](courses/wku-phil303-2008.md) supplies lecture notes, a paper assignment and a draft review. Which questions appeared on the final is unknown. [CUNY](courses/cuny-hist72400-2023.md) and [Colorado College](courses/colorado-ph342-2011.md) supply draft syllabi.
- The [UMass Amherst economics department](courses/umass-econ305-undated.md) posts a syllabus for Economics 305 without a term or instructor. At [Portland State](courses/portland-soc301-2016.md) an undated Sociology 301 essay sheet matches the course and unit. Its questions are indexed separately from the dated calendar entry.
- [Peking University](courses/pku-30340067-2017.md) names sessions, a required packet and a recommended bibliography. A session topic identifies the subject. The contents of the packet remain unknown. We used indexed copies of the Peking and CUNY documents where direct retrieval was intermittent.

- [Chicago philosophy](courses/chicago-phil26425-2024.md) is a departmental description. It names the book to bring and the work to do before class. A weekly calendar and assessment details are missing.
- [Yale English](courses/yale-engl300-2009.md) has public lecture transcripts as well as preparation lists. They let a reader distinguish an instructor’s actual interpretation from a plan for a discussion.
- [Johns Hopkins](courses/jhu-as100170-2025.md) labels its schedule a draft. [Skidmore](courses/skidmore-ph327-2016.md) prints PH 327 on the cover though the filename gives 325. Indexed copies of both PDFs were available when direct retrieval was intermittent.
- Dates or requirements conflict within the documents at [Goucher](courses/goucher-eng215-2014.md), [Yale English](courses/yale-engl300-2009.md), [Bard Berlin](courses/bard-berlin-pl343-2025.md), [Texas](courses/texas-eco357k-2011.md), [UMass](courses/umass-econ710-2019.md) and [Wisconsin](courses/wisconsin-soc621-2011.md). The individual records retain these differences.
- The [party school](compare.md#who-constitutes-the-working-class) and courses already linked from [Feminism and gender studies](../gender-studies/README.md) supply comparisons outside the totals. The original documents remain with their publishers.

## Updating the collection

Edit the four tables. Keep existing identifiers when adding or reordering rows. The course pages use the [same generator as the adjacent collection](../gender-studies/build.mjs). With this directory as the working directory, run `node --input-type=module - --write < ../gender-studies/build.mjs` to refresh the pages. Run `node --input-type=module - < ../gender-studies/build.mjs` to check them. The generator reads the tables here and checks the linked pages and totals. Check wording, source locations and the distinction between a prompt and a scheduled reading separately.
