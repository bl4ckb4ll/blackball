# The Epicurean Dealmaker

Source dossier opened 2026-12-08 for the user's request to bring this blog into Blackball and improve an LLM's understanding of investment banking, including its ability to identify misleading explanations.

[Original blog](https://epicureandealmaker.blogspot.com/) · [Author's table of contents](https://epicureandealmaker.blogspot.com/2013/02/table-of-contents.html)

## What has been acquired

The surviving Blogger feed contains **498 entries**. The acquired entry IDs and canonical URLs reconcile with the site's 498-URL sitemap; publication-year totals also match the archive sidebar. This is a complete inventory of those two currently exposed surfaces, not proof that every post ever published survives.

The [inventory](metadata.tsv) retains the author's titles and topic labels, Blogger IDs, publication timestamps, update timestamps, and canonical URLs. Some URL paths disagree with publication dates, so the date has not been reconstructed from the URL. See the [acquisition notes](ACQUISITION.md), [response receipts](source-responses.tsv), [sitemap records](sitemap.tsv), and [validation record](VALIDATION.md) for the pagination, checks, and evidence limits.

[Reading records](reading-records.tsv) contain a first annotated selection of 17 posts. Each record identifies the source, the part inspected, an original short account of its argument, and the limit on what that reading establishes. The remaining inventory entries are not thereby marked read. The blog's 2007–2015 publication dates remain attached to its occupational and market claims.

A separate [documentary check](documentary-check.md) uses Twitter's 2022 merger proxy to examine contingent advisory fees and the stated scope of a fairness opinion. It corroborates those mechanisms in one disclosed transaction; it does not verify all of the blogger's claims.

## Reading the author as an author

He writes as a pseudonymous investment banker. That is his public self-description; this dossier makes no attempt to identify him.

His arguments include defenses of banking as well as criticism of bankers, public relations, journalists, and other commentators. His description of a service, his defense of its price, and his assertion that it benefits society answer different questions. Keep his actual position attached to its date and argument.

His recognizable manner combines literary allusions, mock ceremonious addresses to the reader, profanity, jokes, and changes between explanation and polemic. See *Curriculum Vitae*, *The Standard Model*, and *A Cure Worse Than the Disease* in the reading records. These features help a reader understand the force and target of a passage. They do not certify the factual claim.

The source contains substantial third-party material. Future passage extraction must distinguish:

- the author's own assertion or argument;
- a source he quotes, with that source's author retained;
- an opposing claim he is answering;
- an epigraph, literary quotation, joke, or fictional analogy;
- an anonymous anecdote;
- Blackball's subsequent inference or criticism.

An opponent's words must not become the author's training target. His sarcastic use of a claim must not become a literal factual label. Whole paragraphs, their local context, and linked replies should be available to a reviewer before examples are approved.

## Questions the first selection supports

| Question | Starting records |
| --- | --- |
| What work is performed in corporate-finance and M&A roles? | TED-010 |
| Who pays an adviser, for what event, and with what consequence if no deal closes? | TED-004, TED-014 |
| When can lender, adviser, seller, buyer, or repeat-client interests diverge? | TED-003, TED-004 |
| What does a fairness opinion actually cover? | TED-002; documentary check |
| How can correct arithmetic coexist with disputed valuation assumptions? | TED-005 |
| What does an M&A ranking measure? | TED-001 |
| How do new shares, existing shares, and aftermarket trades differ? | TED-011 |
| Which activities put the bank's capital at risk? | TED-006, TED-015 |
| What does elite recruitment establish about education or the work later performed? | TED-009, TED-010, TED-016 |
| What does his defense of the humanities actually claim? | TED-008, TED-009, TED-017 |
| Which industry or legal assertions need another source and a date check? | TED-007, TED-012, TED-013 |

[Argument comparisons](argument-notes.md) retain an important conditional distinction in his fee argument and map further verification needs.

## Repository and training use

This directory is source material and attributed analysis. [Investment-banking evaluation cases](../../llm/evals/investment-banking/README.md) specify concrete errors to test before claiming that a model has learned anything useful.

Blackball owns the source record and evaluation prompts. Pythia execution remains with [fuego-ironworks/gym](https://github.com/fuego-ironworks/gym), following the existing [Blackball evaluation boundary](../../llm/evals/college/README.md#execution-owner). No new records belong in Blackball's retired [training-data directory](../../training-data/README.md).

The acquisition does not train a model. A future run must pin the selected source records, identify exactly which text reached the model, and keep author-position learning distinct from training a general factual assertion. A copied URL alone does not expose an offline Pythia model to its contents.

The posts carry an explicit copyright reservation. This public dossier contains metadata, original annotations, and new hypothetical questions. It does not redistribute the full blog, its illustrations, or its embedded literary quotations. Full-text redistribution or a full-text training export has not been established by the existence of the public feed.

## Related Blackball material

- [Related DeLong comparison: bl4ckb4ll/blackball PR #242, “Document DeLong on education, persuasion and service to power”](https://github.com/bl4ckb4ll/blackball/pull/242) — adjacent source work, separate from this addition.
- [Banking departments and work](../../employers/banking/README.md).
- [Jeff Sharlet on Dartmouth finance and consulting recruitment](../../llm/jeff-sharlet-dartmouth-finance-consulting/README.md).
- [Quant-finance entry, work, and exit](../../llm/questions/quant-finance-entry-work-and-exit.md).
- [What do people do in office towers?](../../llm/questions/what-do-people-do-in-office-towers.md).
- [Optimal for whom, and what did the model omit?](../../economics/optimal-for-whom-and-what-the-model-omits.md).
