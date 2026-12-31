# Live control comparison

The first 12 cells in the November 28, 2026 search matrix repeat the pilot’s six trade terms against Ann Arbor and Detroit. Each first-page URL matches the frozen pilot, and each second-page request follows the publisher link in its immediately preceding response. All 24 responses passed index projection and raw-body hash checks. The pilot input was `discovery_card.tsv` with SHA-256 `33923a93ff512b9c917b53e1b5f7b6eae1b239a25172ef95bd6da7937fe1a63c`.

| Scope | Appearances | Distinct board keys | Distinct advertiser labels | Keys with advertised wage text |
| --- | ---: | ---: | ---: | ---: |
| Pilot first pages | 482 | 353 | 275 | 251 |
| Live first pages | 473 | 340 | 266 | 240 |
| Live second pages | 180 | 167 | 143 | 107 |
| Live first and second pages together | 653 | 460 | 347 | 312 |

Across the 12 first pages, 240 distinct board keys overlap the pilot. The live first pages add 100 keys absent from all pilot first pages and omit 113 pilot keys. In the 304 comparisons matched by both cell and board key, 249 rank positions and 16 sponsorship flags changed. Title, advertiser, locality, publisher time fields, wage fields and expiry flags are identical in those matched rows. The sampled index changed within the same observation day. Its differences provide no evidence about whether individual jobs opened, closed or changed pay.

The second pages add 120 keys absent from every live first page. Another 47 second-page keys also appear on one or more live first pages. Every second page adds 10–15 keys to its own cell and repeats zero to five keys from its first page. All 12 cells reach their two-page cap with another publisher next link still present. Publisher-reported result totals differ between the first and second response in every cell, so the comparison uses counted appearances in the payloads.

[Per-cell counts](live-control-comparison.tsv) show adds, drops and repeats within each cell. The `all-controls` row recomputes distinct key sets across the 12 cells. Copies across pages and cells remain separate appearances.

## Common Crawl probes

The eight exact-URL queries cover four target posting URLs in two Common Crawl indexes, `CC-MAIN-2026-43` and `CC-MAIN-2026-47`. Seven replies contain JSON stating the exact URL has no indexed capture. The October search for the Career.com Watson mirror returned a gateway error body. Its retry returned an upstream connection error body. The [archive index receipts](archive-index-results.tsv) retain the request and payload digests for both outcomes. This panel yielded zero WARC records. Recovery outside those exact queries remains unresolved.
