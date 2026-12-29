# Race Treason Discussion Group · Minneapolis

At Dodge Main, DRUM reported that about 60% of workers were Black and 90% of apprentices were white. A student deciding whether to train for a skilled trade needs to know who gets an apprenticeship in the first place. [The workers’ account](https://www.marxists.org/history/erol/1960-1970/lrbw-south-end.pdf#page=9) and [the evidence ledger](claims.tsv) make the limits of those percentages explicit.

[Who gets to learn the job?](evidence.md) · [Reading schedule](meetings.tsv) · [Assigned readings](assignments.tsv) · [Bibliography](works.tsv)

The [discussion group](https://racetreason.noblogs.org/) organized public readings after the 2020 uprising. Its [library](https://racetreason.noblogs.org/resources/) collects suggestions by author. The [Minneapolis schedule](https://racetreason.noblogs.org/minneapolis/) records particular assignments. A reader can find Frank B. Wilderson III in the library, including three contributions to a 2017 anthology. None of the 38 scheduled meetings names one of those contributions or his three books as an assignment. The group’s pages supply no evidence that he ran the site.

## Collection as of 26 December 2026

| Table | Unit and use |
| --- | --- |
| [works.tsv](works.tsv) | 185 bibliographic records. 152 library entries, 19 additional session selections or containers, 14 reader components without separate library listings. Includes both containers and parts. |
| [library.tsv](library.tsv) | 153 source positions under 96 headings. The two positions on listing 103 map to one talk and transcript, W103. Keep the site’s spellings when tracing an attribution. |
| [pages.tsv](pages.tsv) | Home, library, Minneapolis and 38 dated pages. The first 15 include text. The others direct readers to material. |
| [meetings.tsv](meetings.tsv) | 21 dates from 25 May to 19 October 2022 and 17 from 24 May to 13 September 2023. Dates describe plans. The reading notes are prior editorial summaries, never participant remarks. |
| [assignments.tsv](assignments.tsv) | 48 ordered selections, 47 distinct IDs. Ervin’s W036 recurs in 2022 and 2023. The 7 September 2022 break has no invented assignment. |
| [reader-contents.tsv](reader-contents.tsv) | 18 analytical entries including prefaces and introductions. Page numbers refer to the screen PDFs. W130 also has references starting at PDF 172 and further reading at 180. |
| [journal.tsv](journal.tsv) | Fifteen issue records with links and checksums for *Race Traitor*, numbers 1–16 including double issue 13–14. Issue 7 has a season discrepancy. |
| [links.tsv](links.tsv) | 392 referenced addresses with the recorded response and media type. A failed request says what happened during collection. It does not establish that the source is gone. |
| [claims.tsv](claims.tsv) | 24 statements with evidence type, source owner, locator and limits. Each row points to one or more work IDs. |

The 185 records are a retrieval index. A chapter and its book, an anthology and its essays, or testimony and a later retelling cannot be treated as independent observations. The journal installments live under W057. They do not inflate the library total. Meetings with two selections retain both. W130 is the 2017 reader and W143 is the 2020 memoir. W103 has a companion video. The separate 2022 Robinson discussion is W106. S25 relates to the 2014 Coulthard book through an earlier paper. S27 and S28 record summaries of Allen’s volumes. The 2023 Viewpoint parts map to individual selections, including the introduction.

## How to trace a claim

Start with a row in [claims.tsv](claims.tsv). Match its space-separated work IDs to [works.tsv](works.tsv). Follow the claim’s URL and locator for the actual evidence. For the group’s use of that work, join on work_id in [assignments.tsv](assignments.tsv), then meeting_date in [meetings.tsv](meetings.tsv). Parts and related volumes have separate IDs. An empty meetings field means no direct assignment of that ID was identified. Use context_ids and related_id for the parent volume or earlier version.

Dates in works.tsv refer to the earliest identified publication, talk, composition or dated version as specified in the note. A question mark marks tentative dating. Blank dates mark undated blogs. Publication records can identify a later edition. The library listing, imprint and meeting date remain separate. Some entries retain the site's year and a hosting venue where a first imprint could not be independently established.

## Scope and access

All 41 requests to the group’s indexed pages and 90 requests to its hosted PDFs returned HTTP 503 in the collection environment. The study used an earlier source map and indexed text. It cannot establish that the inventory is complete. The 38 scheduled dates describe announced meetings. The notes summarize readings and supply no record of attendance or discussion.

This edition contains bibliographic data and editorial research. Six source addresses withheld in the original survey and three copy links with personal-use or licensing concerns are omitted. Publisher records and alternatives are retained where available. See [Blackball’s redistribution policy](../../COPYRIGHT.md).

Run [verify.py](verify.py) with Python 3 to check the table counts, work IDs, reading order, claim references and meeting dates offline.

[Existing Wilderson case](https://github.com/bl4ckb4ll/blackball/blob/116df23bd6d840b599b1a48c7851ab62468f3161/people/frank-b-wilderson-iii.md) · [Professional inheritance](https://github.com/bl4ckb4ll/blackball/blob/116df23bd6d840b599b1a48c7851ab62468f3161/sources/professional-inheritance/README.md) · [Client referrals in finance](https://github.com/bl4ckb4ll/blackball/blob/116df23bd6d840b599b1a48c7851ab62468f3161/sources/client-referral-hiring-finance/README.md)
