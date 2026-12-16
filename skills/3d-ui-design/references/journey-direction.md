# Journey direction

1. **Frame the brief.** Identify the visitor, desired action, available renderer,
   references, required devices and constraints. Use the existing renderer
   where present. Record unknowns and ask only about decisions that materially
   affect scope or direction.
2. **Draft `direction.md` in the project.** Start with the visual idea and
   composition. Write a shot sheet mapped to section progress. For each shot,
   specify the subject and framing, camera eye, aim and lens, environment and
   light, and when HTML controls and captions appear. Describe the expected
   state on arrival, hold, reversal and skip. Give checks with concrete offsets
   and visible expected outcomes. Keep essential actions available by keyboard
   and touch, and describe the reduced-motion equivalent. Cover asset needs and
   rights, loading, renderer fallback and recovery, device budgets, and any
   outstanding decisions. For a complex journey, name the crossing to prove
   first and specify the intended wide and portrait framing at that crossing.
   Label planned checks and provisional targets.
3. **Present the draft and stop for approval.** End a planning-only request
   after delivering the direction. For a build request, wait for explicit
   approval of the direction before acquiring assets or implementing. Retain
   the approved revision with its checks and renew approval when the intended
   journey or scope changes materially.

Scale the sheet to the brief. One reveal needs key poses and a short set of
checks. A multi-shot visit needs wide and portrait framing, timing, a shot
sheet and an asset ledger. A multi-scene journey also needs transition,
resource lifetime, device tier and recovery decisions.

## Work from the approved direction

4. **Choose the first implementation milestone.** Use a crossing blockout
   when a transition risks breaking spatial continuity, legibility, or control
   access. Examples include moving through a tight opening, handing off
   between scenes, and making a multi-shot route reversible. Select the most
   consequential crossing and explain the risk. A fixed-frame reveal with
   one continuous change can proceed directly to step 7 after direction approval.
5. **Prove the crossing before expanding.** Use the project's renderer and
   simple geometry to isolate the approach, crossing and immediate aftermath.
   At wide and portrait sizes, show a forward approach, a reversal back to
   the same offset and a hold there. Check the framing against the approved
   direction, including visible landmarks, occlusion and access to essential
   HTML controls. Record the offsets, viewport sizes, hold times, expected
   states and observed results. If a check fails, revise and retest the
   blockout. Mark unavailable checks as pending. Use a browser to capture
   the crossing evidence. The viewer is optional.
6. **Present the demonstrated crossing for approval.** Show the blockout and
   evidence with the approved direction revision and any open checks. Wait
   for explicit approval of the crossing before building out the remaining
   journey. A plan or simulated run can explain this decision while leaving
   the live crossing unverified.
7. **Complete and verify the journey.** After the applicable approvals,
   finish the approved shots and run their observable checks alongside the
   skill's shared verification. Include matched forward and reverse offsets,
   holds and skips. Retain the evidence, approvals and pending checks in the
   project.

For a narrow doorway at 40%, approach from 36%, pass to 44% and return to 40%.
Compare with a separate forward approach that stops at 40%. Use holds at 1 and
5 seconds to check that the view stays legible, with the jamb and destination
visible at both aspect ratios and the contact action reachable throughout.

## Transfer checks to validation

Keep the revision and observable checks in `direction.md` so reviewers can work
from that file alone. When the project requests a viewer handoff, write an
optional `acceptance.json` beside the approved direction and link it from the
Markdown. Copy the approved revision into `directionRevision` and check each
entry against its shot in the Markdown before delivery. Use the
[Studio Return checklist](../../../docs/examples/studio-return/acceptance.json)
as the version 1 example.

Use this shape even when the viewer and example files are unavailable. Replace
the example values with the approved revision, shot, section, steps, control
and threshold. Use nonempty strings for the steps and a nonnegative number
of CSS pixels for the threshold.

```json
{
  "version": 1,
  "directionRevision": "gallery-v2",
  "checks": [{
    "shot": "Exit",
    "section": "Gallery",
    "preconditions": "Keep the layout and viewport fixed.",
    "action": "Stop at 700 CSS px, then compare a return from 900 to 700.",
    "expected": {
      "type": "visibility-at-or-above",
      "control": "Book a tour",
      "thresholdPx": 800
    },
    "sampleTimesMs": [0, 1000, 5000],
    "requiredEvidence": "matched-visibility-frames"
  }]
}
```

Each entry pairs one visibility rule with its evidence. Keep `expected.type`,
`sampleTimesMs` and `requiredEvidence` exactly as shown. Keep framing,
camera pose and other unsupported checks in the Markdown with their evidence
requirements. Skip the JSON file when there are no supported checks.

When the approved revision changes, reconcile each checklist entry with the
new direction before updating its revision. In the viewer, choose the evidence,
import the checklist and confirm the current section and revision independently
from the approved direction. Review the verdict and its evidence for the
selected shot. A reviewer can also enter the equivalent visibility rule manually.
