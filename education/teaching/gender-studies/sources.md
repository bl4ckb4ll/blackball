# Sources and coverage

[Browse the classes](README.md) · [Compare readings](compare.md)

The two repositories carry the same course pages, bibliographies, paraphrased assignments and source links. The original syllabi stay with the institutions, instructors or archives. The pages cover selected material where a complete calendar or handout was unavailable. Editorially shortened titles, use of surnames and missing page spans reflect the detail available in the schedules. Fifteen title entries mask a sensitive term as `r***` or `R***`. Two Princeton entries and one Northeastern entry mask a racial slur. Source links preserve the original citations.

## Following a record

To follow a title across classes, start with the [alphabetical index](titles/README.md). The course link goes straight to the reading entry. Sorting ignores initial English articles, punctuation and accents in the Latin alphabet. The displayed title retains the spelling in the record. Different translations, excerpts, reading dates and anthologies keep their own rows. Names in square brackets can be descriptions of otherwise unidentified materials. An appearance may be a recommendation, a film option or a reference.

Start with the `course` field in [courses.tsv](courses.tsv). It joins [reading entries](readings.tsv) and [student work](assignments.tsv). Use the individual source and locator when the schedule, a packet or a handout gives more detail than the syllabus. A page number in a PDF link counts from the start of the file. A page range in the portion column refers to the reading itself.

The [assignment index](assignments.md) links to individual tasks by school. Each task has a stable anchor matching its identifier in `assignments.tsv`.

[Assignment links](assignment-readings.tsv) join a particular `assignment` to a particular `reading`. Keep the `basis` and `scope` when using these links. For instance, a question on one book out of 19 creates 19 choice links. The reading obligation is one book. For the `reading set` links at [Wellesley](courses/wellesley-econ343-2015.md#student-work), one response option requires the whole week’s assigned list. The alternative essay lets students pick three or more items. The plus signs apply to students who took Economics 243. Six excerpts share one sign. A presentation label in Houston’s 2012 philosophy class marks a text for graduate discussion leaders. It does not specify what every student had to present.

### Earlier Blackball records

The twelve reused course IDs identify the same documents as their original tables. Do not add their totals together. Source IDs for individual readings and tasks are also retained where they exist. The original liberal arts collection keeps separate rows for paper options. Here they are grouped under the same assignment.

| Origin in the course table | Documents | Where to check |
| --- | ---: | --- |
| liberal-arts | 5 | [Bates, Bryn Mawr, Mount Holyoke and two Oberlin classes](https://github.com/bl4ckb4ll/blackball/tree/66ad4e8bf25fc1597945f5530b9b4ac8d72a6ad1/education/teaching/liberal-arts) |
| philosophy | 5 | [Loyola, Montana State, Texas, Houston and William Paterson](https://github.com/bl4ckb4ll/blackball/tree/66ad4e8bf25fc1597945f5530b9b4ac8d72a6ad1/education/philosophy/readings). The collection here adds student work from the syllabi and Houston’s first two units. |
| supplement | 2 | [Edwardsville and Connecticut](https://github.com/bl4ckb4ll/blackball/tree/dc5eb74ee39028f418386759ec3c323bb7262309/education/philosophy/2026-12-27), the separate revision used by [Blackball’s instructor index](https://github.com/bl4ckb4ll/blackball/blob/66ad4e8bf25fc1597945f5530b9b4ac8d72a6ad1/education/teaching/professors/catalog.mjs) |
| primary | 63 | The other documents were indexed from the sources on their course pages. |

### How much of the reading list is visible?

- [Delhi](courses/aud-jurisprudence-2018.md) lists 33 essential readings, 20 recommendations and three background books. Its separate lists of 18 judgments and 25 statutes provide examples for reference. The syllabus identifies no specific case for the response essay.
- [Cambridge](courses/cambridge-soc9-2024.md) covers the feminist economics portion of Global Capitalism. The November lecture is common to all students. The three later meetings belong to an elective module.
- [Toronto](courses/toronto-mat193-2022.md) and [Baltimore](courses/baltimore-law888-2018.md) describe the assignments in detail. Perusall and TWEN held the titles. The [Houston law seminar](courses/houston-wrs-2025.md) sent students to Canvas for required readings. Only the two optional writing guides have entries here. For these courses the schedule field points to the public course document.
- [Washington](courses/washington-a533-2020.md) and [Toronto](courses/toronto-mat193-2022.md) carry conflicting dates in a filename or footer. The records use the dates in the headings. Washington’s outline is a draft.

- [Keio](courses/keio-16573-2024.md) publishes nine reference books. Its weekly commentary is about readings supplied on Canvas. The syllabus does not identify those readings by title.
- [Rollins](courses/rollins-swag350-2015.md) describes a pilot study and an individual proposal separately. Its November and December dates for the final proposal disagree. [Lakehead](courses/lakehead-ws4010-fa.md) gives 2016 in the heading but 2015 in the assessment dates.
- In the [San Diego proposal](courses/sandiego-pols307-2019.md) the packet proposes spring 2019 while the calendar fits 2018. The joint oral history assignments document a plan. The packet alone cannot establish which students carried it out.
- [Toronto CSC300](courses/toronto-csc300-2023.md), [Stanford CS347](courses/stanford-cs347-2026.md) and [Edinburgh HCI](courses/edinburgh-hci-2026.md) cover a single meeting or week and related work in each course. [Umeå](courses/umea-2in951-2025.md) names one mandatory book and leaves the other materials unspecified.
- [Harvard](courses/harvard-fictions.md) and [Northeastern](courses/northeastern-2455.md) give no term. Northeastern labels its syllabus a sample. The [Utah philosophy syllabus](courses/utah-phil3380-2026.md) has F2026 in its filename. The heading and calendar place it in spring.
- [Charles University](courses/charles-ymg171.md) marks the course as inactive for 2026/27. The indexed catalogue text includes an older February–May schedule and a 2018 revision date. The meeting year is unknown. Direct access was limited and a separate file of recommended readings was unavailable.

### Cases where the source matters

- [*Female Studies I*](https://files.eric.ed.gov/fulltext/ED065074.pdf#page=3) collects proposals as well as courses that ran. The Cornell report describes a completed class. The two Barnard outlines identify the course numbers. History 62 continues the numbering of History 61 without repeating an instructor credit.
- Houston’s [2012 syllabus](https://www.uh.edu/~cfreelan/courses/FemPhil/Syllabus.html) links to [a first exam due in October 2007](https://www.uh.edu/~cfreelan/courses/FemPhil/Takehome1.html) and [a second exam headed Fall 2007](https://www.uh.edu/~cfreelan/courses/FemPhil/Takehome2.html). The [2012 unit schedule](https://www.uh.edu/~cfreelan/courses/FemPhil/UnitsOneTwo.html) gives October 8 for the first exam. The old prompts cannot establish the 2012 questions.
- At Parsons the [library table](https://github.com/parsonsdt/critical-computation-2021/blob/9069b9095965c59209269ff291649d6b38dfe25d/resource/library.html) puts required and further readings in different columns. Treating the page as a flat list would make the two categories hard to distinguish.
- The [HTW schedule](https://people.f4.htw-berlin.de/~weberwu/gender/schedule.shtml), [HTW class page](https://people.f4.htw-berlin.de/~weberwu/gender/) and [Carleton syllabus](https://carleton.ca/politicaleconomy/wp-content/uploads/SOCI-5806W151.pdf) were available in indexed copies. Direct access was intermittent or unavailable. The [Berlin module guide](https://www.f4.htw-berlin.de/fileadmin/HTW/Zentral/FB/FB4/PDF/AWE_Modulbeschreibungen_SoSe_2024.pdf) independently describes the class requirements.

## Keeping the copies together

The shared directory is `education/teaching/gender-studies` in [Blackball](https://github.com/bl4ckb4ll/blackball) and `gender-studies` in [feminist](https://github.com/isomorphisms/feminist). The mirror is a snapshot. Changes do not propagate automatically.

Edit the four TSVs, preserving stable keys. Run [build.mjs](build.mjs) with Node and `--write` to refresh the individual course pages, title index and assignment index. Running it without arguments checks the references and compares the generated pages with the tables. The check also confirms the guide’s counts, course listings and reading links in the guide, comparisons and source notes. Review the wording and source attributions separately. Copy the whole directory to its counterpart. Comparing the two Git directory tree IDs checks every filename and file byte together.
