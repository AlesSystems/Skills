# Tide Court Studio direction

**Approved direction · `tide-court-v2` · 16 December 2026**

Tide Court is a fictional architecture studio. Prospective clients follow the
copper gutter to a drawing table, see the room at dusk, and can arrange a visit.
The sequence uses one Three.js scene and the native scroll position of the
studio section. An angled copper lip leads the eye to the doorway. Inside, the
light on the drawing takes over as the focal point. Keep titles and navigation
in HTML over the open sky or beside the frame.

Use the same diagonal three times. Start with the sunlit rim of the gutter,
pick it up in the sloping shadow inside the doorway, then let a stripe of
daylight cross the paper. Keep the plaster chalk white, the copper weathered
and the table pale oak. At dusk, the paper stays readable as the window turns
blue and the lamp takes over. The table edge against the window gives the eye
a fixed reference for the entire lighting change.

On wide screens, place captions beside the focal subject. On portrait screens,
keep the gutter, opening, and drawing in the center of the image and reserve
space below for captions. Adjust framing for the viewport without changing
chapter timing. Keep “Visit” and “Skip to project” accessible in both layouts.
“Skip to project” jumps directly to the project details and
moves focus to their heading. The offsets and checks below are proposed targets
for the first prototype. Keep “Visit” available throughout. If “Arrange
a visit” has focus when it hides below 90%, move focus to “Visit.” Both
visit links lead to the same contact section.

## First review after direction approval

Build only the approach, doorway and immediate view of the table for
[the entrance demonstration](https://github.com/AlesSystems/Skills/issues/26).
Use simple geometry and light so the crossing can be judged before finishing
materials. Keep the fixture outside the skill and the viewer.

| Stop | Intended view |
| --- | --- |
| 36% | The eye has leveled out. The copper rim points into the opening. The table is already visible and the “Court” caption has cleared. |
| 40% | Cross the outer threshold of a deep opening. The inner left jamb remains ahead of the eye, framing the sunlit paper beyond it. Keep the horizon level. |
| 44% | The near wall passes out of frame. The table grows in view and the far edge separates from the window. |

At **1440 × 900**, frame the inner jamb on the left third and the paper just
right of center. At **390 × 844**, bring the jamb toward the left edge, keep
the paper near the center and leave the lower area clear for captions. If
the opening crops too tightly, adjust the lateral eye position or the depth
of the reveal before widening the lens. Both layouts cross at 40%.

Show a forward stop at 40% beside the return from 36 → 44 → 40% at both
sizes. Include the approach, the held view and the measured positions.
Pause for approval of the working crossing before expanding the scene or
starting [the dusk recordings](https://github.com/AlesSystems/Skills/issues/27).

## Shot sheet

The eye and aim describe proposed framing. Lens angles are starting vertical
fields of view to review at both aspect ratios.

| Progress | Camera | Environment and interface | Planned check |
| --- | --- | --- | --- |
| 0–24% · Roof | Eye above the roofline descends toward the copper lip. Aim through the opening, with the gutter leading down to it. Start at 48°. | Daylight and soft contact shadows beneath the copper. Put the studio name in the open sky and clear it by 24%. | Capture at 16%, advance to 32%, then return to 16%. Compare roof opening and studio name against the first 16% view. |
| 24–46% · Entrance | Face the passage and level the eye before crossing at 40%. Aim past the jamb toward the visible drawing table at 42°. | Cool shade. Clear “Court” by 36%. Keep navigation outside the moving image. | Compare a forward stop at 40% with the return on 36 → 44 → 40%. The jamb and table remain readable in portrait and wide framing, with stable type and no clipping or subsequent travel. |
| 46–76% · Interior | Move the eye alongside the table. Finish with aim on the drawing at 40°. Frame the far table edge against the window. | A stripe of daylight falls across the drawing. Show the drawing caption from 54% and clear it by 76%. | Capture at 64%, advance to 82%, then return to 64%. Restore the caption and keep the drawing legible in the return frame. |
| 76–100% · Dusk | Lock eye, aim and lens to the final interior pose. | Cool the sky and warm the lamp. Show “Arrange a visit” at or above 90%. | Hold at 82%, reach 96%, return to 82%. Confirm the initial light state and hidden invitation. Inspect just below, at and above 90% in both directions. Compare camera pose across the chapter. |

Ease between the proposed lens angles as the visitor scrolls. Reach 42° by
36%, hold through 46%, then reach 40° by 76%. Keep “Court” in place from
24% until it clears at 36%. Keep the crossing free of moving type.
Derive camera, light and UI from the current offset. Holding the offset holds
the scene, including light. A direct scroll jump lands immediately in the
corresponding state. Keyboard and touch use native scrolling, and the HTML
links stay reachable while the scene moves.

## Matched-offset review

Run the reversal checks under an unchanged layout. Compare a separate
forward stop at 40% with the return from 36% → 44% → 40%. For dusk, compare the
first 82% stop with the return from 96%. Match the measured native section
offsets within one CSS pixel and keep each pair on the same side of any
visibility threshold. Check both directions around 90% and require exact
invitation and “Visit” states. Review light and framing beside an idle reference.
Leave uncertain visual matches open until tolerances are calibrated.

Run one slow and one fast pass from the same start, then repeat each once for
acceptance, for four passes per check. Record the signed input and its release
separately from arrival at the measured offset. Record continuously and mark
the first available frame, +1 s and +5 s from arrival using actual timestamps.
Extend through +20 s if motion continues or restarts, or the landing is uncertain.
Mark unresolved or uncaptured checks unknown. A discrepancy in both repeats at
one speed is repeatable at that speed. Retain one-off failures as intermittent.
Before generalizing an instrumented result, check the crossing without
instrumentation. If the results disagree, retain both and leave the cause open.
When the section has no native scroll range, report native progress as unknown.
On a direct jump from 16% to 82%, the first usable frame at the destination
should show the dusk state with the final interior framing and the invitation
hidden. From 82%, activate “Skip to project” by keyboard. Confirm the project
details are in view, their heading receives focus and the next Tab reaches the
next control in reading order. To test the invitation focus rule, focus it at
96% and return below 90%. “Visit” should receive focus and accept activation.

For reduced motion, check chapter order, focus and contact access using the
stills.

## Assets and recovery

| Asset | Planned source and rights |
| --- | --- |
| Roof, gutter, jamb, table and lamp | Original geometry and procedural materials for this fixture. |
| Drawing and scene stills | Original linework and stills from the planned scene. Record their origin with the project. |
| Type | Project system fonts. |

Show the chapter title, HTML links and a stable still while loading. Preserve
those controls and the current chapter if an asset fails or the renderer is
unavailable. Provide retry and restore the scene at the current chapter when
recovery succeeds. With reduced motion, show chapter stills in reading order
with working links, focus and contact access. Test preference changes while the
page is open.

## Provisional device targets

| Target | Desktop Chromium | Physical mid-range Android Chrome |
| --- | ---: | ---: |
| Cold transfer through usable 3D | ≤3 MiB | ≤2 MiB |
| Usable HTML controls | ≤1 s | ≤1.5 s |
| Usable scroll-responsive 3D | ≤3 s | ≤4 s |
| p95 animation callback interval | ≤20 ms | ≤34 ms |
| p95 reversal response | ≤100 ms | ≤150 ms |

Confirm exact devices before release checks. Test physical iPhone Safari and
record its results separately while targets are being calibrated. Use five cold
and five warm loads per device at 10 Mbps and 80 ms round-trip time. Report cold
medians, worst cases, and warm results separately. Sample at least 20 additional
reversals per device from opposite input to the first visual response. Record
measurement uncertainty and missed responses. Callback interval is a separate
measurement from displayed frame rate.

Review the entrance first in wide and portrait. Verify the shot checks and
direct jumps, reachable keyboard and touch controls, reduced motion, blocked
assets and recovery at the current chapter. Physical device selection and final framing remain
open. The user approved the visual direction, reversible journey and entrance-first sequence in Q1–Q3. The user approved the working entrance on desktop and portrait before the dusk implementation. The dusk review is pending.
