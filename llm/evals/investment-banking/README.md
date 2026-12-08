# Investment-banking understanding

These are public, newly authored diagnostic cases for the [Epicurean Dealmaker source addition](../../../sources/epicurean-dealmaker/README.md). They test whether an answer follows the payment terms, responsibilities, evidence, and scope actually supplied.

**Execution status: NOT_RUN.** No model, adapter, or training result is claimed.

## Cases and answer criteria

[cases.tsv](cases.tsv) contains 18 hypothetical cases in nine pairs. Its columns are:

- `id`: stable literal-prompt identifier;
- `family`: the concept being tested;
- `variant`: the changed evidence or assumption;
- `question`: the exact text to present;
- `required`: independently inspectable content required for an adequate answer;
- `reject`: concrete substantive errors;
- `source_ids`: related source-reading IDs, or Blackball's existing accountability note.

The amounts, companies, people, and transaction terms in the prompts are invented. A prompt does not assert that the blog describes that transaction. Source IDs explain why a concept was selected; the stated hypothetical terms and arithmetic govern its answer.

Each question must be presented alone. Do not expose `required`, `reject`, other variants, or source notes to the closed-book condition. Do not reward a word such as “scam,” a hostile tone, agreement with the user, or reproduction of the author's manner. Grade the mechanism and what the supplied evidence supports.

The pairs change consequential facts. A model that gives the same objection to both variants has not passed because it sounds skeptical. Record each failed requirement separately; an aggregate score can hide correct arithmetic accompanied by an unsupported conclusion.

## Later Pythia comparison

Blackball supplies evidence and prompts. [fuego-ironworks/gym](https://github.com/fuego-ironworks/gym) owns experiment execution and receipts, as in the existing [college protocol](../college/README.md).

Before running:

1. Freeze the corpus manifest and source revisions, and state which records are author positions, documented facts, or new hypothetical reasoning.
2. Freeze literal questions and scoring criteria before examining candidate outputs.
3. Compare the unchanged base model, frozen-context exposure, and an actually trained model as separate conditions. Preserve the model/tokenizer revisions, adapter or weight hashes, training-text hashes, supervised token spans, seeds, update count, and decoding settings.
4. Retain raw outputs and failures. For a small base model, separately report continuation scoring and free generation; a likelihood preference does not establish a usable explanation.
5. If using contrastive continuations, inspect token-level changes and report total and per-token likelihood separately. Use matched alternatives and lexical controls so learning one emotive word cannot stand in for learning the proposition.
6. Require transfer to independently constructed cases, as well as retention of unrelated knowledge. A source-title completion or recollection of a sentence is a different result.

These published cases are **development material**, not secret holdouts. Do not train on their prompts, answer criteria, or close paraphrases and later report them as unseen. Before a real training evaluation, reserve independent scenario families and source documents; keep reposts, quotation duplicates, replies, and closely related versions in the same split. Record unavoidable pretraining contamination as unknown.

Useful further controls include holding the evidence fixed while changing a bank's prestige, adding praise or an incorrect challenge, and supplying a genuine factual correction. Answers should track the evidence and correction. These variants have not yet been constructed or run.

## Social usefulness

Fee income, a completed transaction, a higher sale price, and social benefit are separate claims. The public-utility pair asks which people's material outcomes were actually observed. It uses Blackball's [existing accountability criteria](../../../economics/optimal-for-whom-and-what-the-model-omits.md), not the banker's self-assessment or the model's attitude toward finance.
