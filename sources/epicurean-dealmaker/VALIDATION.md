# Validation of the 2026-12-08 source addition

Prepared against Blackball main `c61fbf70581150bc2ca882dd93ec91b8d5842225`, tree `9a25119ef154b2b2bacf383c93a553990c2ddd16`. This is a source/data addition with no new executable program.

## Executed checks

| Check | Observed result |
| --- | --- |
| TSV parsing and column widths | All eight TSV tables parse with the declared columns. |
| Inventory | 498 rows; 498 distinct Blogger entry IDs and 498 distinct canonical URLs. |
| Sitemap | 498 rows; exact URL-set equality with the feed inventory. |
| Independent source comparison | A separate retrieval of the original sitemap reproduced all 498 URL/date pairs exactly. |
| Update dates | All 498 feed update times, converted to UTC whole seconds, equal sitemap last-modification times. |
| Publication-year counts | 111, 63, 72, 42, 80, 55, 31, 38, 6 for 2007–2015; agree with the stored sidebar-count table. |
| Pagination | Four recorded pages contain 150, 150, 150, 48 entries. Continuation ranges cover the declared extracted character lengths without gaps. |
| Date/path differences | The eight recorded mismatches equal the set calculated from the inventory. |
| Reading-record identity | All 17 source IDs are unique; each record's Blogger ID, title, publication timestamp and canonical URL joins to the inventory. |
| Evaluation structure | 18 unique case IDs in nine two-case families; all source IDs resolve. |
| Hypothetical arithmetic | Credited-retainer totals and balances, both DCF values, primary/secondary offering proceeds and aftermarket proceeds independently recalculated. |
| Documentary arithmetic | The disclosed estimated contingent remainder is $65 million; its share of the estimated fee is 81.25%. |
| New local links | Resolve against the complete base-tree inventory plus this addition. |
| Whitespace diff | Checked with Git against the saved base files; the extra acquisition-note EOF blank line was removed. |

## Independent reading review

Separate review checked source attribution, source-date joins, paired-case semantics, the original fee-alignment arguments, the original sitemap, and the relevant Twitter filing passages. It found one erroneous locator: TED-005 placed the author's missing-original-paper caveat at the end instead of the beginning. That locator was corrected before publication. No remaining substantive defect was identified in the reviewed scope.

This is bounded review, not independent verification of every claim made by the author.

## File hashes

SHA-256 of the final data files:

| File | SHA-256 |
| --- | --- |
| metadata.tsv | `d33ecf02d04d8d8f5dd8297f2050b228486324e2592fa282b0265b73ed7ed0b2` |
| sitemap.tsv | `209e998d991dafcfd6c7eb92ac6200faf38ce6a4de913d3a576a71f4c01f6117` |
| reading-records.tsv | `5c25326d506ea4208742541b450cd36719ec4243ab3d00bfa2d3688a2632d8ef` |
| ../../llm/evals/investment-banking/cases.tsv | `28e4cbc1d1f6faa0e6fd1bd6bcb59f446cc897e359de318b1217bd46677a72c2` |

## Limits

The four response digests in `source-responses.tsv` were measured during acquisition of reconstructed Exa-extracted JSON. Those response texts are not redistributed here. Independent review could therefore check receipt structure, range coverage, selected metadata and the fresh sitemap, but could not recompute those response digests or recheck overlapping response characters from the published package. They are not raw HTTP-body hashes.

The inventory is complete for the acquired feed and sitemap. Historical completeness, every full article's accessibility, external-link survival, and earlier revisions are not established. Only the 17 selected readings are annotated. Underlying industry assertions remain attributed and dated; the documentary check is deliberately limited to one filing.

Model execution, post-training, and measured behavioral improvement are **NOT_RUN**.
