# Heard on the trading floor

A junior hears a portfolio manager ask to buy five million in bonds. Hours later, after hearing the price, the manager gives an instruction to sell. The junior asks which one he means. [James tells the story against himself](https://www.eye51.com/np_archive/viewtopic.php?t=23&start=70#p1084). Original post 45856, April 15, 2005.

[Search the 218 post readings](posts.tsv) by handle, date, original PostIDKey, mirror ID or subject. These are short editorial paraphrases. There are 75 different handle strings. Some people report what they heard, others pass on jokes, correct one another or post links. The thread offers accounts of informal speech. No recording, employer confirmation or trading results accompany these records.

## What the original pages restore

* In [p1055](https://www.eye51.com/np_archive/viewtopic.php?t=23&start=40#p1055), kr suggests booking an acquisition under office furniture. Original post 35635 supplies the detail that makes the joke work. They were buying a staffing company. The mirror lost the setup enclosed in angle brackets.
* The mirror drops the sound of the caller being put on hold and three minutes passing in [p1026](https://www.eye51.com/np_archive/viewtopic.php?t=23&start=10#p1026). See original post 14742. The missing stage directions affect how the salesman’s pitch reads.
* [The mirror ends](https://www.eye51.com/np_archive/viewtopic.php?t=23&start=210#p1222) with katastrofa asking why the jokes got worse. Original post 183689 answers the next day. Granchio suggests there are fewer people on the floor to overhear. Capture C006 already has that reply. By C083 there are six further posts beyond the mirror, through December 7, 2020.
* Compare [p1015](https://www.eye51.com/np_archive/viewtopic.php?t=23#p1015) with [p1139](https://www.eye51.com/np_archive/viewtopic.php?t=23&start=120#p1139). The story of buying 1,100 against an order for 1,000 returns years later. Two posts can carry one anecdote.

## Coverage on December 23, 2026

| Record | Count | What was checked |
| --- | ---: | --- |
| Common Crawl thread responses | 84 | 21 crawl collections. The separate Off-Topic listing is excluded. |
| Occurrences on those responses | 1,838 | Repeated captures and first-page aliases included |
| Original post IDs | 106 | Thread 6082, pages 1–3, 26 and 27 |
| Eye51 mirror IDs | 212 | All 22 pages of topic 23, rechecked against the prior Gym index |
| Present in both | 100 | 78 matching normalized texts and 22 differing pairs |
| Found only in the mirror | 112 | No matched original capture in this search |
| Found only in Common Crawl | 6 | 183689, 183690, 183815, 184319, 185110, 199942 |
| Combined | 218 | 106 + 212 − 100, including responses and links |

**Original pages 4–25 remain missing from the Common Crawl retrieval.** The Off-Topic listing captured May 29, 2015 already showed 630 replies. The mirror numbers its own pages in groups of ten, whereas a full original page had 25 posts. Neither the original thread's final size nor the percentage of real conversations that survived can be established here.

## How to check one post

Find the post in [posts.tsv](posts.tsv). Each C-number in its last column selects one [warcs.tsv](warcs.tsv) row. The same row number after the header indexes the corresponding raw line in [captures.cdx](captures.cdx). For example C083 is the April 21, 2021 capture of PageIndex 27. Its response contains six posts. The page itself displays a misleading first-page label. The request URL, posting dates and individual action links distinguish the six from the opening posts.

The mirror was a separate acquisition. [Eye51 describes](https://eye51.com/?page_id=2) using ArchiveX to retrieve Wayback material through 2020, processing it with Gemini and removing some spam. The [earlier Gym collector](https://github.com/fuego-ironworks/gym/blob/99fd56abf95b451357ff37c14bf2d4543dd5b213/cases/blackball-bias/BB-PYTHIA-01/traders/evidence/np_check.py) read Eye51 directly. All 212 thread entries matched the [saved index](https://github.com/fuego-ironworks/gym/blob/99fd56abf95b451357ff37c14bf2d4543dd5b213/cases/blackball-bias/BB-PYTHIA-01/traders/evidence/np_index.tsv) by ID, handle, date, link and text digest.

## Retrieval record

1. Use the [Common Crawl collection list](https://index.commoncrawl.org/collinfo.json). [search.tsv](search.tsv) records the domain queries, errors and static index lookups. The search covered all 94 listed collections from 2013 through 2023 plus the two oldest indexes, 2012 and one 2024 index. Later probes appear separately. An HTTP 504 gives no evidence of absence.
2. For the API, search the nuclearphynance.com domain. For static lookup, binary-search the collection's cluster.idx with byte ranges for the prefix `com,nuclearphynance)/show%20post.aspx`. Read the gzip block preceding that key and all blocks beginning with it. Select HTTP 200 rows for the original domain or www host, path Show%20Post.aspx, query parameter PostIDKey exactly 6082. Retain the original CDX lines. Search coverage is specific to that URL pattern.
3. Confirm the association through the [2015 listing record](warcs.tsv) for ForumIDKey 10 and the forum and title links within each response. Retrieve each compressed member from data.commoncrawl.org beginning at its CDX offset and ending at offset plus length minus one. Require HTTP 206, the stated range and the exact byte count. Verify the compressed SHA-256, decompress, check the WARC ID, date, target, length and HTTP status. Exclude the WARC terminator from the HTTP payload. Compare its digest with the WARC header and CDX. Separate columns retain SHA-256 digests for compressed member, whole record and payload.
4. Pair each original post row with the following reply action to recover its original PostIDKey. Read the author, displayed time and body, excluding the signature. Collapse whitespace after extracting visible text with spaces between text nodes. Hash UTF-8 bytes. The same original ID must agree across captures. Displayed posting times have no assumed timezone.
5. Fetch topic 23 on Eye51 from offset 0 through 210 in steps of ten. [mirror.tsv](mirror.tsv) identifies the exact responses. Use the existing Gym extraction for the content element. Match by handle and day, check the text, and review the differing pairs in order. The mirror IDs are independent. Differences include omissions, smiley labels, image markup and spacing. The private snapshot keeps both readings. Images themselves were outside this extraction.

The form column describes how a post presents itself. A firsthand account places the writer in the incident. Reported exchanges have less clear origins. Joke, reply, pointer and unclear describe the other forms. Each row gets one primary label even if it contains several remarks. Form labels are editorial and can be revised without changing the source digests.

## Replay

[replay.py](replay.py) uses Python 3.12 and beautifulsoup4 4.15.0. Pass a cache directory as its positional argument. With an existing snapshot it works offline. With the optional `--fetch` flag it retrieves missing objects using the recorded byte ranges and mirror URLs. Use a fresh directory to check for change. Live Eye51 session markup can vary, so this mode reports HTML differences and still requires matching post metadata and text. [test_replay.py](test_replay.py) takes the same populated directory and checks six damaged inputs.

The raw responses, private text export and index blocks stay outside Git. Offline replay checks the saved evidence. A change to a remote archive can prevent a fresh fetch from reproducing it.
