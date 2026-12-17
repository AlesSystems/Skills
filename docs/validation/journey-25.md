# What can Astra establish from a partial replay?

[Issue #25](https://github.com/AlesSystems/Skills/issues/25) · [Independent audit and all 20 notes](journey-25/audit.md) · [Milestone 2 file exchange](journey-m2.md#optional-astra-exchange)

**All three truncated readings left the landing unknown.** Ten of the first fifteen readings met the full review criteria. All five replacements passed. The original notes stay available beside the corrections. This evaluates the selected recordings and prompts. It gives no general accuracy estimate.

| Selection | Original passes | Accepted evidence |
| --- | ---: | --- |
| [Igloo through +850 ms](journey-25/pack/01) | 3/3 | The rings are visible at the last sample. A single post-input frame cannot establish stability. |
| [Igloo with a later image](journey-25/pack/02) | 3/3 | The figure and profile controls appear at +17.4 s. The images leave both automatic travel and a delayed response possible. |
| [Igloo with controller and source](journey-25/pack/03) | 0/3 | Three repeats explain why the follower target advancing with the journey value during centering rules out lag toward a fixed target alone. |
| [Room after opposite requests](journey-25/pack/04) | 1/3 | Two repeats add the counter-height difference. Late views also differ in navigation. Matching native offsets cannot prove a common settled camera. |
| [ATMOS after the wheel dispatch](journey-25/pack/05) | 3/3 | Relative movement is visible at four samples between 20 and 35 seconds. Exact camera and object motion remain unknown. |

## How to repeat the evaluation

1. Start a fresh Codex context for every trial with Astra 6.3 at low reasoning, three per selection. Use the [original brief](journey-25/brief.txt) and just one numbered folder. Keep the output elsewhere. The stored briefs abbreviate the local home directory with `~`. Original site labels visible in the pixels remain. Filenames, commentary, other selections and answer keys were withheld. Session isolation used separate agent contexts and file instructions, without a filesystem access boundary.
2. Assign a separate Astra 6.3 high reviewer the originals and primary evidence. Review every claim, including what the evidence leaves open. For Igloo compare the [five original log rows](journey-25/original.txt) with the controller and source excerpts. The audit records the source digest and engine clock condition. The original interruption run has a different clock from the default viewer example.
3. Preserve insufficient answers. Repeat affected slots with a fresh low-reasoning context and the same selection. The [expanded brief](journey-25/repeat.txt) allows more words and asks for explicit comparisons across fields and both image axes. The same independent reviewer checked all five replacements.
4. From the repository root run `node docs/validation/journey-25/check.mjs` to verify the retained files and cutoff. Read the audit for the reasoning checks.

This was a local Codex file evaluation. The trial notes document model readings separately from the viewer’s structured response import. No model changed a recorded measurement or a validation result. The source recordings are the 15 December Igloo interruption replay, [Room](../../widget/public/recordings/room) and [ATMOS](../../widget/public/recordings/atmos).
