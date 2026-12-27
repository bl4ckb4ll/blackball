# How the professor index works

[Find a professor](README.md)

A page collects what Blackball has on file under that name. A missing prompt can mean that the instructor distributed it in class or that we have yet to collect it. The readings include selected meetings. Returning to the same work on two dates creates two entries.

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
- Different sections and document versions stay visible. [Daniel Greco’s](by-name/daniel-greco.md) two versions, for example, describe the same schedule. A shared last name alone leaves [Feldman](by-name/feldman.md) and [Fred Feldman](by-name/fred-feldman.md) separate.

## Updating the directory

The pages on GitHub work without a build. To reproduce them, use a checkout containing the [December 27 philosophy tables](https://github.com/bl4ckb4ll/blackball/tree/dc5eb74ee39028f418386759ec3c323bb7262309/education/philosophy/2026-12-27). When that directory is absent, the builder reads the same five pinned blobs from the local Git object store. A shallow checkout may need `git fetch origin dc5eb74ee39028f418386759ec3c323bb7262309` first. A partial directory fails the build.

Edit the underlying tables. Review ambiguous identities and repeated courses in [catalog.mjs](catalog.mjs) before rebuilding. From this directory, run `node build.mjs --write` and `node --test test.mjs` with Node 22 or later. The build uses only the standard library and resolves files relative to its own location. Running `node build.mjs` without flags checks the committed pages against the tables. It flags obsolete profiles for review.

The optional [offline reader](reader.cjs) uses the same profiles. With Marked available to Node, run `node reader.cjs /absolute/path/to/Blackball-Professors.html` to make a single searchable file. Opening the original course documents requires a connection.
