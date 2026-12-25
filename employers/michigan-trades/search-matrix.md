# Search matrix

[search-matrix.tsv](search-matrix.tsv) declares collection order. Each row starts a separate cursor. The first 12 rows reuse the exact first-page URLs in [the pilot](pilot-2026-11-28/source.tsv). Their original source bodies each include one publisher-marked next-page link. Their cap is two pages. The next 66 rows vary city for the same primary terms. The next 44 rows vary the search term at each anchor city. Those 110 rows each have a one-page cap. They use the same public Indeed index URL pattern. Treat them as planned requests until a receipt shows successful acquisition and parsing.

The six trade families are welding/fabrication, electrical, HVAC/refrigeration, plumbing/pipefitting, robotics/mechatronics and automotive service. Ann Arbor and Detroit are the anchor cities. Other query geographies are Ypsilanti, Belleville, Van Buren Township, Romulus, Dearborn, Canton, Plymouth, Livonia, Taylor, Saline and Dexter. Query geography describes the advertised search surface. Use separate street or dispatch evidence and modeled road time from 301 E Huron St, Ann Arbor, to qualify the at-most-30-minute and over-30-through-60-minute bands. Leave worksites with missing address evidence unresolved.

| Column | Meaning |
| --- | --- |
| `cell_id` | Unique, stable request group within this matrix. |
| `trade` | Primary input family. `cross-trade` means the source spans multiple families and needs screening. |
| `query` | Search term or description of the exact named request. Board terms are wage-blind. |
| `geography` | Query locality or source label. A publisher may return other areas. |
| `channel` | `indeed` for systematic board inputs. Other rows describe separate source probes. Targeted rows use a `targeted-` prefix. |
| `window` | `2025-11-29/2026-11-28` names the inclusive comparison period. `observed-live` marks a particular source observed at retrieval. `archive-recovery` marks an archival source. |
| `url` | Literal first requested URL. For Indeed, follow a valid same-source publisher next link when one is present and the cap allows it. |
| `page_limit` | Total pages allowed in the cell, including the initial URL. |
| `cursor_policy` | `indeed` for index pages, `indeed_ad` for a targeted Indeed detail and `source_probe` for a single external source request. |

The board uses its default ranking and radius. The comparison dates do not act as a board filter. Classify publication dates downstream using the supplied source field, retain older and unknown dates, and preserve a separately observed fetch timestamp. Capture regular and promoted result observations with their positions and surface. Keep the raw number of appearances separate from unique board keys. Follow only a next link actually observed in the response. A page limit records a bounded observation, and its last cursor matters for later work. Rejected requests, repeats, valid zero results and missing cursor evidence have different outcomes.

The last 23 rows hold official state, municipal, public-institution, apprenticeship, direct employer, staffing, directory, archive and named posting probes. [Source notes](source-notes.tsv) state the evidence scope of each probe. A directory can establish an employer lead. A form can establish an available search interface. A program page can establish published program details. An exact posting may state a worksite, schedule and wage. Count a channel's openings only after enumerating and validating its postings against an accepted scope. Source probes remain outside the systematic board sample.

A full run makes at most 157 initial and continuation requests before retries. A bounded acceptance run can select the first 12 cells and any explicitly named probes. Preserve the order and full manifest identity in the receipt. Process one request at a time, use approximately one request per second per service for any batch, and preserve any access response as evidence before deciding whether to resume. Missing cells in a subset remain unsampled.

## Archival recovery

[archive-targets.tsv](archive-targets.tsv) queues exact target URLs with the publisher's October and November 2026 Common Crawl collection IDs. The dates are crawl windows and may cut across the original posting time. These lookups are planned. A catalog observation does not establish an archived posting, and an unavailable response leaves archive coverage unresolved. Keep any returned archive URL, original URL, capture date, collection and index provenance. Preserve WARC filename, byte offset, byte length and digest where present. Keep archive timestamps separate from publisher posting and fetch times.

The [Common Crawl catalog](https://index.commoncrawl.org/collinfo.json) and [index service documentation](https://index.commoncrawl.org/) supply the exact collection endpoints. Searches use exact posting URLs and bounded collections.
