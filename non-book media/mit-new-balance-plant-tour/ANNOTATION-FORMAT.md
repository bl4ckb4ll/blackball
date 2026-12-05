# Media annotation record format (version 1)

This is a small, reusable evidence ledger, not a claim that all Blackball dossiers already use this format. `annotations.json` is UTF-8 JSON, one source with an ordered array of stable records. A reader can generate transcript links and seek links from it. All time values are seconds from the start of the preserved edition, not wall-clock time.

- **Source identity:** use a stable source ID, the relative preserved media path, original publication URLs, checksum and checksum provenance. `coverage` says which modalities were actually inspected and which weren't.
- **Record identity:** keep `id` stable when timing or interpretation is corrected. Source-level metadata and a record's `transcript_pages` (one-based PDF pages) and `transcript_url` identify the passage.
- **Timing:** `prior_viewing_anchor_only` means an earlier archive note supplies a point, not an end. `chronological_search_window_not_scene_bounds` is a broad search interval constrained by transcript order and known points. Never convert such bounds into a claimed precise duration; null means unknown. After replay, use `verified_scene_bounds` only for checked start/end on the identified media edition. A player may seek to a window's beginning, not claim that the scene begins there. Append `&t=1385s` to the current YouTube URL for the first anchor.
- **Roles:** questioner, addressee, actual answerer and subject are separate fields. They can overlap, include multiple people, or be unknown. `direct_testimony` is speech actually attributed to a speaker in the transcript (paraphrased here); it is not necessarily firsthand evidence of everything the speaker asserts. `claims_about_others` identifies reported speech/attitudes and their attribution.
- **Work and image:** `work_described_in_transcript` records operations as narrated, not independently verified visuals. `visual_observations` lists explicit observation text and provenance; an empty array means no visual verification in this pass, not no worker or activity in the frame. Add verified intervals, edition/hash, observer, date and method when reviewing. Facial expressions, gaze and posture may be recorded and interpreted; label the interpretation as such instead of converting it to speech. The source-level `viewer_interpretation` preserves the initiating viewer's position.
- **Analysis and omissions:** `blackball_reading` is analysis, `complicating_evidence` keeps counterexamples and favorable evidence, and `not_established` is a bounded list of open questions, not evidence of absence outside the recorded material.
- **Corrections:** add a dated, attributed correction with record ID, exact locator, provenance and the changed assertion. Do not silently erase the original observation or conflate distinct viewpoints. If an operator's voice is newly identifiable, add a new attributed record instead of imputing a statement to an already identified subject.

## Review checklist

1. Check source identity against the README, not a newly downloaded copy.
2. Compare transcript page labels and speaker changes; preserve unidentified voices and inaudible text.
3. Replay the two known anchors and refine start/end; then walk the other chronological windows. Record all substantive worker turns, including positive or conflicting accounts. Distinguish independent viewing from inherited viewing notes.
4. Compare the film with the worksheet on PDF pages 3 and 7; distinguish what it requires from what it merely permits.
5. Verify timing within media duration and unique record IDs; null endpoints are valid. Reject an invented exact interval. A later independent reviewer should check the viewer's facial-expression reading against the actual sequence, not just the PDF.

This pass intentionally stops short of claiming a new frame-level review. The archive's original MP4 and attribution remain unchanged.
