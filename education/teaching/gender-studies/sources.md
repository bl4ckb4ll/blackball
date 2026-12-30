# Sources and coverage

[Browse the classes](README.md) · [Compare readings](compare.md)

The two repositories carry the same course pages, bibliographies, paraphrased assignments and source links. The original syllabi stay with the institutions, instructors or archives. The pages cover selected material where a complete calendar or handout was unavailable. Editorially shortened titles, use of surnames and missing page spans reflect the detail available in the schedules. Six displayed titles use `r***` for a sensitive term. Source links preserve the original citations.

## Following a record

Start with the `course` field in [courses.tsv](courses.tsv). It joins [reading entries](readings.tsv) and [student work](assignments.tsv). Use the individual source and locator when the schedule, a packet or a handout gives more detail than the syllabus. A page number in a PDF link counts from the start of the file. A page range in the portion column refers to the reading itself.

[Assignment links](assignment-readings.tsv) join a particular `assignment` to a particular `reading`. Keep the `basis` and `scope` when using these links. For instance, a question on one book out of 19 creates 19 choice links. The reading obligation is one book. A presentation label at Houston marks a text for graduate discussion leaders. It does not specify what every student had to present.

### Earlier Blackball records

The twelve reused course IDs identify the same documents as their original tables. Do not add their totals together. Source IDs for individual readings and tasks are also retained where they exist. The original liberal arts collection keeps separate rows for paper options. Here they are grouped under the same assignment.

| Origin in the course table | Documents | Where to check |
| --- | ---: | --- |
| liberal-arts | 5 | [Bates, Bryn Mawr, Mount Holyoke and two Oberlin classes](https://github.com/bl4ckb4ll/blackball/tree/66ad4e8bf25fc1597945f5530b9b4ac8d72a6ad1/education/teaching/liberal-arts) |
| philosophy | 5 | [Loyola, Montana State, Texas, Houston and William Paterson](https://github.com/bl4ckb4ll/blackball/tree/66ad4e8bf25fc1597945f5530b9b4ac8d72a6ad1/education/philosophy/readings). The collection here adds student work from the syllabi and Houston’s first two units. |
| supplement | 2 | [Edwardsville and Connecticut](https://github.com/bl4ckb4ll/blackball/tree/dc5eb74ee39028f418386759ec3c323bb7262309/education/philosophy/2026-12-27), the separate revision used by [Blackball’s instructor index](https://github.com/bl4ckb4ll/blackball/blob/66ad4e8bf25fc1597945f5530b9b4ac8d72a6ad1/education/teaching/professors/catalog.mjs) |
| primary | 13 | The other documents were indexed from the sources on their course pages. |

### Cases where the source matters

- [*Female Studies I*](https://files.eric.ed.gov/fulltext/ED065074.pdf#page=3) collects proposals as well as courses that ran. The Cornell report describes a completed class. The two Barnard outlines identify the course numbers. History 62 continues the numbering of History 61 without repeating an instructor credit.
- Houston’s [2012 syllabus](https://www.uh.edu/~cfreelan/courses/FemPhil/Syllabus.html) links to [a first exam due in October 2007](https://www.uh.edu/~cfreelan/courses/FemPhil/Takehome1.html) and [a second exam headed Fall 2007](https://www.uh.edu/~cfreelan/courses/FemPhil/Takehome2.html). The [2012 unit schedule](https://www.uh.edu/~cfreelan/courses/FemPhil/UnitsOneTwo.html) gives October 8 for the first exam. The old prompts cannot establish the 2012 questions.
- At Parsons the [library table](https://github.com/parsonsdt/critical-computation-2021/blob/9069b9095965c59209269ff291649d6b38dfe25d/resource/library.html) puts required and further readings in different columns. Treating the page as a flat list would make the two categories hard to distinguish.
- The [HTW schedule](https://people.f4.htw-berlin.de/~weberwu/gender/schedule.shtml), [HTW class page](https://people.f4.htw-berlin.de/~weberwu/gender/) and [Carleton syllabus](https://carleton.ca/politicaleconomy/wp-content/uploads/SOCI-5806W151.pdf) were available in indexed copies. Direct access was intermittent or unavailable. The [Berlin module guide](https://www.f4.htw-berlin.de/fileadmin/HTW/Zentral/FB/FB4/PDF/AWE_Modulbeschreibungen_SoSe_2024.pdf) independently describes the class requirements.

## Keeping the copies together

The shared directory is `education/teaching/gender-studies` in [Blackball](https://github.com/bl4ckb4ll/blackball) and `gender-studies` in [feminist](https://github.com/isomorphisms/feminist). The mirror is a snapshot. Changes do not propagate automatically.

Edit the four TSVs, preserving stable keys. Run [build.mjs](build.mjs) with Node and `--write` to refresh the individual course pages. Running it without arguments checks the references and compares those pages with the tables. Review the guide, counts and comparisons separately. Copy the whole directory to its counterpart. Comparing the two Git directory tree IDs checks every filename and file byte together.
