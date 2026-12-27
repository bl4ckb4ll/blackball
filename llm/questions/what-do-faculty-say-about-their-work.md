# What do faculty tell each other about teaching, time and grades?

A student submitted three literature essays. When she asked how she was doing, the teacher emailed her an A. She still wanted to know what worked in her writing. See [Merrills, printed p. 83](https://libres.uncg.edu/ir/uncg/f/Merrills_uncg_0154D_10523.pdf#page=94), passage `a-without-comments`.

For someone considering a $100,000 commitment, the useful question may be whether a professor will read a draft soon enough for the student to do anything with the comments. The dollar figure is a decision scenario. None of these sources prices that service.

## Retrieval

Start with [questions.tsv](../../education/teaching/faculty-accounts/questions.tsv). Expand the space-separated `passage_ids` against [passages.tsv](../../education/teaching/faculty-accounts/passages.tsv), then join each `source_id` to [sources.tsv](../../education/teaching/faculty-accounts/sources.tsv). All three are UTF-8 with a header and one record per line. Split on literal tabs.

Keep `kind`, `account` and `limit` together. The account paraphrases the passage. The limit and the question’s `what_to_check` are Blackball’s assessment. The short `text_anchor` helps locate the passage in the linked source after normalizing whitespace. Cite the author, source date, URL and locator. Dates follow the workshop, guide version or displayed byline. A writer may be recalling events years later. Follow `related_source_id` in both directions for replies and adaptations. A dash means no linked predecessor here.

## Cases where an isolated hit changes the answer

- **Time management.** `due-dates` shows how basic a junior faculty workshop could be. For evidence about what instructors actually struggled with, retrieve `trial`, `give-away` and `fear`. The same calendar can protect time for thinking or limit access to a teacher. Check `drop-in` for whom the advice favors.
- **Parents.** Compare `joey` and `susan` with `exception` and `miscalculation`. The first pair illustrates an argument. In the second pair one instructor declined to raise a grade and the other acknowledged giving a failing grade in error. Check what each did afterward.
- **Laziness.** In `slackers` the instructor describes his own initial judgment. In `quizzes` the same class asks for more frequent testing. In `myth` the reviewer disputes the very phrase a keyword search would find.
- **Reading.** `orwell` and `repeat` report the same bookstore sales. The online access figure in `clicks` belongs to a different course. Neither gives a headcount of readers.

## Scope

The search began with recollections of a basic time management seminar for new faculty and a *Los Angeles Review of Books* complaint about parents expecting straight A’s. The particular seminar remains unidentified. [Srigley](https://lareviewofbooks.org/article/dear-parents-everything-you-need-to-know-about-your-son-and-daughters-university-but-dont/) uses Susan and Bill. [Vittert](https://thehill.com/opinion/education/4350265-why-top-colleges-professors-are-giving-up-and-just-giving-everybody-an-a/) uses Joey in *The Hill*. The remembered passage about Jenny remains unverified.

The collection draws on publicly readable material reviewed December 27, 2026. Selection favors faculty advice, admissions, disputes and replies, with student testimony where available. A person willing to describe a mistake is easier to find than one who quietly repeats it. There is no denominator for maturity, diligence or teaching quality. Preserve a writer’s role at the time, including when a later professor was a graduate instructor. Keep anonymous contributions anonymous. Never attach a workshop’s advice to people merely employed by its host.

For a claim about a particular course, compare the account with [dated teaching materials and checks](../../education/teaching/README.md). Seek public records of the work assigned, the person who read it, the response and what the student could still change. Record missing or changed links without inferring what a vanished page said. These records contain selected passage notes and links, with no full-text mirrors.
