# Epicurean Dealmaker: verified archive metadata acquisition

Acquired on 2026-12-08. This directory contains metadata and original acquisition notes, not the blog's article bodies.

## Result

- 498 entries from the public Blogger summary feed.
- 498 distinct Blogger entry IDs and 498 distinct canonical post URLs.
- Exact URL-set equality with all 498 entries in the public sitemap.
- Publication-year counts match the site's displayed archive counts: 2007 111; 2008 63; 2009 72; 2010 42; 2011 80; 2012 55; 2013 31; 2014 38; 2015 6.
- Every feed `updated` timestamp, converted to UTC and truncated to seconds, equals the corresponding sitemap `lastmod`.
- The earliest feed `published` value is 2007-01-01T00:01:00.000-05:00, for “Graveyard of Slightly Relevant Quotes & Aphorisms.” The latest is 2015-04-05T09:14:00.000-04:00, for “Out of Service.” These are the publisher's current metadata values, not independently proved historical first-publication times.
- Complete metadata coverage does not establish that every article body, external link, image, or earlier revision remains accessible.

## Files

- `metadata.tsv`: all 498 entries, in descending feed order.
- `sitemap.tsv`: all 498 canonical URLs and sitemap last-modification timestamps.
- `source-responses.tsv`: four reconstructed feed responses, requested page boundaries, observed entry counts and SHA-256 digests.
- `continuation-ranges.tsv`: text-extraction continuation ranges used to reconstruct each feed response.
- `year-counts.tsv`: observed publication-year counts and displayed sidebar counts.
- `date-path-mismatches.tsv`: the eight entries whose publication year/month differs from the canonical URL year/month.

`title_feed` preserves the exact title string supplied by the feed. `title` decodes the HTML entities present in that string for display; it is not inferred from a URL slug. `labels` preserves the feed's label order, using a spaced vertical bar as a field separator. `post_account_author` identifies the publishing account. It does not attribute every quotation, poem, or other embedded work to that account.

## Primary sources

- Blog: https://epicureandealmaker.blogspot.com/
- Public sitemap: https://epicureandealmaker.blogspot.com/sitemap.xml
- Public crawler instructions: https://epicureandealmaker.blogspot.com/robots.txt
- Public summary feed: https://epicureandealmaker.blogspot.com/feeds/posts/summary?alt=json&max-results=500
- Full-content feed probe: https://epicureandealmaker.blogspot.com/feeds/posts/default?alt=json&max-results=1
- Author-curated index: https://epicureandealmaker.blogspot.com/2013/02/table-of-contents.html
- Author's introduction: https://epicureandealmaker.blogspot.com/2009/04/welcome-to-duloc.html
- Author's public profile text: https://epicureandealmaker.blogspot.com/2007/01/about-me.html
- Last post: https://epicureandealmaker.blogspot.com/2015/04/out-of-service.html

The blog ID is 485854804338970711. The public author-account name is The Epicurean Dealmaker. No attempt was made to identify the person behind the pseudonym.

The author-curated table of contents states that it was last revised on September 30, 2014. It is a selected topical index, not the complete 498-entry inventory. Its categories include investment banking, banker compensation, IPOs and related transactions, careers, private equity, risk, firms, philosophy and academia.

## Acquisition procedure and limits

Known public URLs were retrieved through Exa's webpage extraction interface. Source hashes here describe the UTF-8 bytes of its reconstructed, extracted JSON text, with the extraction interface's Markdown heading and continuation notice removed. They are not hashes of raw HTTP response bytes, wire captures, original XML, or files downloaded directly from Blogger. They do not establish a server HTTP status or that a response bypassed a retrieval cache.

The summary feed was requested in four logical pages:

1. Start index 1, requested maximum 500, observed 150 entries.
2. Start index 151, requested maximum 150, observed 150 entries.
3. Start index 301, requested maximum 150, observed 150 entries.
4. Start index 451, requested maximum 150, observed 48 entries.

The first response reported `openSearch$totalResults=498` and `openSearch$itemsPerPage=500` but supplied only 150 entries and no next-page link. A reader that trusts the requested maximum or absence of a next link would silently lose 348 entries. Explicit start-index pagination and count reconciliation are therefore required.

The extraction interface also paginates long responses by character offset. Every returned range length was checked. The first page was assembled from overlapping ranges; overlapping characters were compared for exact equality before duplicates were removed. The other three pages followed each returned continuation offset. Each complete reconstruction was parsed as JSON before selecting metadata fields. The extracted response lengths were 318596, 315277, 313586 and 93307 characters. Summary prose and full article bodies are not included in these files.

The sitemap was reconstructed from ranges 0–19940, 13133–33068 and 33068–46890 of its extracted URL-and-date text. The overlapping URL records agreed. Its 498 URL/date pairs were compared with the feed inventory.

A request using a GData-style `fields=...` projection still returned article content. It was not used as evidence that a metadata-only API projection exists. The feed's `summary` projection was used for acquisition, and a strict allowlist of metadata fields was written to TSV.

The displayed per-year counts were read from the archive sidebar on the primary introduction page. They are counts reported by the same publisher, so agreement is an internal consistency check, not independent corroboration of historical completeness.

## Date and content traps

Eight posts have publication year/month values that do not match their URL paths. For example, “Cogito, Ergo Whom?” has a February 2007 URL but a February 25, 2012 publication timestamp; the oldest feed entry has a March 2007 URL and a January 1 publication timestamp. The mismatch file records all eight. Do not manufacture publication dates from paths or substitute sitemap last-modification times for them.

Some feed title strings contain encoded HTML entities even though their declared title type is text. Both encoded and decoded forms are retained. The corpus also includes poetry, quotations, humorous or fictional exchanges, self-description and nonfinancial writing. An author-account field is not a factual-claim label.

The selected original posts inspected carry an “All rights reserved” notice. No open-content license was found in the inspected primary pages or targeted licensing search. This metadata inventory does not claim permission to republish the complete text or train on it. The blog's crawler instructions allow the root and exclude `/search` and `/share-widget`; crawler access is not a content license.

## Useful next boundary

The complete inventory can support selection and retrieval while preserving the author's own topical labels, exact titles, date metadata and canonical URLs. For investment-banking training, article-level reading should distinguish the author's account of industry practice, attributed factual claims, evaluative judgments, sarcasm and quotations from third parties. The source index and the actual financial knowledge evaluation are separate deliverables.
