# Milestone 2 review · 16 December 2026

[Roadmap #16](https://github.com/AlesSystems/Skills/issues/16) · [Draft PR #38](https://github.com/AlesSystems/Skills/pull/38) · [Run the viewer](../../widget/README.md)

## Try the return check

Open **Room example**, select **Check a return** and switch to **Validation**.
Choose a synthetic Studio Return example. Apply the rule described in
[the direction](../examples/studio-return/direction.md), then import the
[version 1 checklist](../examples/studio-return/acceptance.json). The manual
and imported checks produced the same results.

| Synthetic return | Arrival | +1 s | +5 s |
| --- | --- | --- | --- |
| Lingering invitation | Fail | Fail | Fail |
| Corrected return | Pass | Pass | Pass |
| Capture ends at 0.85 s | Pass | Unknown | Unknown |

The test returns from 96% to 82%. At 4,100 CSS px the invitation should be
hidden because its threshold is 4,500 CSS px. The comparison requires the
same layout, offsets within one CSS pixel and both offsets on the same side
of that threshold. A changed revision or section blocks checklist verdicts.
Exploration hides verdicts. The synthetic review covers one visibility rule.
It supplies no evidence about Tide Court, lighting or a rendered interaction.

![Imported checklist with a persistent invitation](journey-m2/review.png)

## Review the recordings

| Recording | What to inspect | Evidence limit |
| --- | --- | --- |
| [Room](https://github.com/AlesSystems/Skills/issues/9) | Four JPEGs. Both approaches reach 1,080 of 4,320 CSS px. Mark the first matching frames manually. | The capture windows leave exact arrival and both requested holds unknown. |
| [ATMOS](https://github.com/AlesSystems/Skills/issues/10) | Four retained images and four gaps during an idle hold. Each image-space estimate names its source. | A recorded zero offset leaves the range and percentage unknown. |
| [Igloo](https://github.com/AlesSystems/Skills/issues/11) | Eleven images across an unmodified reversal, instrumented reversal and untimed map. Compare the clocks and controller readings. | The map has zero native range and no native percentage. The other runs have independent clocks. Images alone cannot establish camera pose. |

[ATMOS idle hold](journey-m2/atmos.png) · [Instrumented Igloo run](journey-m2/igloo.png) · [Offline report](journey-m2/report.png)

All 19 retained JPEGs and five bundled text logs matched the original study
files by SHA-256. With the app loaded and the browser offline, each archive
exported a script-free HTML report. All local links resolved and all embedded
images decoded. Camera pose, unavailable source findings, GPU counters and
precise rendering times remain unknown. Built-in reports include the logs.
Local imports show the source references supplied by the manifest and flag
the missing log files.

## Skill behavior without a viewer

Fresh sessions ran the same [scenarios](../../skills/3d-ui-design/tests/scenarios.md)
with the Milestone 1 guide at `4fcfcee` and the
[updated guide](../../skills/3d-ui-design/references/journey-direction.md).
Matt Pocock’s writing-for-agents guidance informed the changes.

| Prompt | Baseline | Updated guide |
| --- | --- | --- |
| Studio with an unapproved doorway | Drafted a direction and stopped. | Specified the hard crossing, wide and portrait framing, and stopped for direction approval. |
| Approved studio with simulated clips at 36 → 44 → 40% | Continued to the remaining shots. | Compared the separate forward stop and both holds, asked for crossing approval and left further construction pending. |
| Fixed-frame clay vessel with approved direction | Proceeded to the reveal. | Proceeded directly and kept Buy reachable. |

Both runs retained Babylon.js and shared selection for the travel dashboard,
chose React Three Fiber with separate selectable watch parts and reset,
treated critique as read-only, included a plain JavaScript product scene and
excluded CSS-only tilt and WebXR. These exercises tested instructions and
planning. The doorway videos were hypothetical.

A separate run with only the direction and skill initially invented incompatible
field names when the example file was unavailable. The guide now includes the
exact JSON shape. A fresh run generated this [standalone checklist](journey-m2/standalone-checklist.json)
without the widget or neighboring checklist. Importing it reproduced all nine
results above.

## Optional Astra exchange

A fresh Astra 6.3 worker at low reasoning received the exact
[Room selection](journey-m2/selection.json) saved from the preview. It contained
two measurements and no frames, excerpts, source paths or URLs. A separate
Astra 6.3 reviewer at high reasoning checked the [response](journey-m2/response.json)
and [cited note](journey-m2/note.md) against both sample IDs and the recording
and selection identifiers. Both observations show 25% progress. Intervening
movement and the number of input events remain unresolved.

The response imported with the browser offline. After the citation changes,
a fresh exchange reproduced the result. The linked files are from that final
check. Both sample links opened the measurement records. The
[exported interpretation](journey-m2/inference.png) preserved the rationale,
confidence, alternative explanation and evidence gaps. Both original frame
links resolved in a separate offline browser context.
These files document one session. New previews have new identities and reject the saved response.
The viewer validates the declared model and citations. It cannot authenticate
who wrote an arbitrary file. No model is needed for review or export.

A synthetic private JPEG test checked the masked pixels, removal of a JPEG
comment and preservation of the original bytes. The preview matched the saved
file byte for byte. Closing a session revoked the download URL and retired
the identifiers. Review optional text and pixels by hand before sharing.
Full reports contain unmasked evidence.

## Scope of verification

TypeScript, the Vite production build, all 25 Playwright tests, the skill
validator, local Markdown links and Git whitespace checks passed.
Chrome 159.0.8154.60 ran headlessly on macOS. The production build was checked
at 320, 390, 680, 768, 1024 and 1440 CSS pixels without horizontal page overflow,
external requests or page errors. These viewport checks do not establish phone
behavior. Physical devices, the original Three.js scene, performance acceptance
and repeated Astra evaluation remain later roadmap work.

## Engineering review

Two independent reviews compared `a4d59b8` with the Milestone 1 merge at
`5bbea3d`. The follow-up checks cover the following changes.

- **Standards.** Untouched manifests download byte for byte. Editing an
  alignment retains additional provenance fields. Prose may include trailing
  spaces. Notes are labeled recording-wide and the report checks the review’s
  recording ID. The editor and importer share timestamp eligibility.
- **Spec.** Recorded first captures are labeled separately from synthetic
  arrival. Alignment works in both directions and conflicting reverse entries
  are rejected. The selection editor blocks recognizable sensitive text.
  Model citations open the measurements and identify the original local JPEG
  separately. Local archive reports identify missing source logs.
