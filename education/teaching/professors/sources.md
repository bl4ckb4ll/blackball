# How the professor index works

[Find a professor](README.md)

A page collects what Blackball has on file under that name. A missing prompt can mean that the instructor distributed it in class or that we have yet to collect it. The readings include selected meetings. Returning to the same work on two dates creates two entries.

## Who set the question?

Each introduction points to a piece of the teacher’s own work, a public account of it or a particular course. For example, [Helena de Bres](by-name/helena-de-bres.md) wrote about being an identical twin. Her twin illustrated the book. [Diana Davis](by-name/diana-davis.md) studies billiards and describes changing a problem between classes after hearing students discuss it. A teaching statement tells us what its author reports.

The [introductions](introductions.tsv) use the existing profile identifiers. A source is a direct link or a key in the [teaching source log](../sources.tsv). Profiles with a teaching statement also link to the available research statement, CV and identity source. The [selections](selections.tsv) add further reading, workshop accounts and questions. The question about the title of Cassarino’s poem is Blackball’s. York’s recollection comes from a campaign for a longer contract. Neither is an assignment from Smith.

We checked names against the course, institution and source links. For example, the [Wesleyan credit](by-name/j-tucker.md) stays J. Tucker on the course even though the teaching materials identify Jennifer Tucker. [Susan Feldman](by-name/feldman.md) at Dickinson and [Fred Feldman](by-name/fred-feldman.md) at Massachusetts have separate pages. The Oklahoma record for [Jones](by-name/jones.md) gives no first name. [T. J. Berry](by-name/t-j-berry.md) keeps the initials from the sample syllabus. The entries for both describe the teaching material. A document’s host alone does not establish where a person taught.

Reviewed December 27, 2026. These short notes cover the 380 names indexed here, including 37 with a teaching statement and no course record. The links include older and indexed copies. Availability varies. The directory is a selection of teaching evidence, not a roster of everyone employed by the colleges.

## Where to check a course

- [Liberal arts](../liberal-arts/README.md) provides courses, scheduled readings, assignment instructions and individual questions. The grouping matters. Stacie Cassarino gives nine possible approaches to a single paper. A link marked “On the schedule” supplies context. The question leaves open whether you need to cite that reading.
- [Philosophy documents](../../philosophy/readings/README.md) distinguish offerings from samples, drafts, uncertain terms and alternate versions. A listed work may have no clear assignment status. Follow the locator for the actual source, which can be a separate reading schedule. Some schools hosted material from another campus. Those profiles flag the host and retain the original note.
- [Further philosophy assignments](https://github.com/bl4ckb4ll/blackball/blob/dc5eb74ee39028f418386759ec3c323bb7262309/education/philosophy/2026-12-27/README.md) include [specific links between tasks and readings](https://github.com/bl4ckb4ll/blackball/blob/dc5eb74ee39028f418386759ec3c323bb7262309/education/philosophy/2026-12-27/assignments.md) and [the Michigan corrections](https://github.com/bl4ckb4ll/blackball/blob/dc5eb74ee39028f418386759ec3c323bb7262309/education/philosophy/2026-12-27/michigan.tsv). A link to the same work can cover several meetings without requiring every passage.
- [Section records](../../faculty-experience/course-sections.tsv) identify a class even when the collection has only a section listing. [Class examples](../checks.tsv) link to the inspected materials. The comments about these examples are Blackball’s. For people with only a [teaching statement](../compare.md), the index links to it without inferring a course.

The totals count records with an instructor credit. The source tables retain 43 records with no named instructor. We use the credited names, including initials and partial names. Authors of readings and names mentioned in the discovery ledger do not establish instructor identity. A joint course belongs on each instructor’s page. The credits distinguish chairs and visiting artists. The totals describe documents and tasks, including choices. They tell us nothing about completion or what any particular student learned.

## Which records belong together?

- At Pomona, the [course site](https://carneades.sites.pomona.edu/2013-PPE/index.shtml) gives Eleanor Brown and Michael Green for E. Brown and M. Green.
- [Benjamin Berger](https://www.benjaminberger.co.uk/) identifies both his Haverford and Trinity appointments.
- [Meg Wallace’s CV](https://philosophy.as.uky.edu/sites/default/files/cv/CV%20-%20June%20-%202024.pdf) and the shared faculty directory connect the UNC material and the two Oberlin classes. The [Spring 2010 calendar](https://www2.oberlin.edu/faculty/mwallace/Phil120S10ReadingSchedule.html) appears in both collections. We keep its 28 entries, the fuller citations for six of them, the exam policy and the five options on the [same handout](https://www2.oberlin.edu/faculty/mwallace/Phil120S10PaperTopicsII.html).
- [Larry Busk’s teaching list](https://www.cs.uoregon.edu/web-backup/cs.uoregon.edu/profile/lbusk.html) and the syllabi connect PHIL 101, 130 and 170. The syllabi on [Peter A. Warnek’s](by-name/peter-a-warnek.md) and [Charles L. Griswold’s](by-name/charles-l-griswold.md) pages match on institutional contact details. [Clovis Y. Karam](by-name/clovis-y-karam.md), [Gary D. Krenz](by-name/gary-d-krenz.md) and [Robert Barnard](by-name/robert-barnard.md) each have abbreviated credits in their own faculty directories.
- Different sections and document versions stay visible. [Daniel Greco’s](by-name/daniel-greco.md) two versions, for example, describe the same schedule. We retain the original page addresses when a fuller name becomes available.

## Updating the directory

The pages on GitHub work without a build. To reproduce them, use a checkout containing the [December 27 philosophy tables](https://github.com/bl4ckb4ll/blackball/tree/dc5eb74ee39028f418386759ec3c323bb7262309/education/philosophy/2026-12-27). When that directory is absent, the builder reads the same five pinned blobs from the local Git object store. A shallow checkout may need `git fetch origin dc5eb74ee39028f418386759ec3c323bb7262309` first. A partial directory fails the build.

For a new teacher, add a row to [introductions.tsv](introductions.tsv) with the stable profile ID, an optional documented public name, a short introduction and at least one source. Use paired asterisks for titles. A second source can establish identity or support another part of the note. The build rejects duplicate, missing or unknown profile IDs and a source-log entry belonging to another person. When adding a statement to the [comparison](../compare.md), link the name to the corresponding profile and keep its original source beside it.

Edit the underlying tables. Review ambiguous identities and repeated courses in [catalog.mjs](catalog.mjs) before rebuilding. From this directory, run `node build.mjs --write` and `node --test test.mjs` with Node 22 or later. The build uses only the standard library and resolves files relative to its own location. Running `node build.mjs` without flags checks the committed pages against the tables. It flags obsolete profiles for review.

The optional [offline reader](reader.cjs) uses the same profiles. With Marked available to Node, run `node reader.cjs /absolute/path/to/Blackball-Professors.html` to make a single searchable file. Opening the original course documents requires a connection.

## Reading a teacher alongside the class

[Thirty starting points](in-class.tsv) pair a teacher with one item from a course reading list. Follow the title on the profile to check the byline, date, status and source. The question above the course is Blackball’s. A listing alone tells us neither who chose it in a shared course nor what students learned.

To extend this sample, check the course credit against an institutional biography or dated CV. Confirm the work and collaborators against the original, a publication record or the instructor’s own materials. Keep both links in the introduction where available. A name match is a lead. If the appointment or byline is ambiguous, leave the connection open.

- For work in the course, copy the profile ID, reading ID and complete byline into the table. Pick one example per teacher. Keep shared authors and draft labels. The build checks the local reading and full name. Review abbreviated credits separately.
- For a comparison you propose yourself, use [selections](selections.tsv). Link the work, identify the course exercise and say which part Blackball invented. Cassarino’s close reading exercise at Smith is documented. Trying it on her own poem is our suggestion.
- Check the regenerated profile against the syllabus. Preserve the assignment wording, reading status and course credit. A teacher with only a statement can describe a practice without establishing a particular class.
