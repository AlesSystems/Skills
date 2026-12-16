# Studio Return

Revision **studio-example-v1**. Fictional direction for testing the handoff with synthetic evidence.

A single ceramic vessel anchors a fixed, eye-level 40 mm composition in a dark
studio. As the visitor scrolls through Dusk, a warm side light fades up and the
HTML invitation appears near the end. Wide screens leave space to the right of
the vessel. Portrait screens place the invitation below the view.

| Shot | Progress | Intended state |
| --- | --- | --- |
| Arrival | 0% | Vessel centered, cool ambient light, invitation hidden |
| Dusk return | 82% | Vessel framing held, warm side light visible, invitation hidden |
| Invitation | 90–100% | Lighting held, Arrange a visit visible |

Apply the invitation threshold on both approaches and on skips. Keep the
invitation hidden below 4,500 CSS px in the 5,000 CSS px Dusk section. A static
vessel image and the same HTML invitation threshold serve reduced motion and
renderer fallback. Keep a direct contact link outside the journey for keyboard
and touch. Use an original primitive vessel and procedural materials.

## Return check

Use the same desktop layout for both approaches. Stop at 4,100 CSS px on the
forward approach. Separately approach 4,800 CSS px, where the invitation is
visible, and reverse to 4,100 CSS px. Capture visibility at arrival, +1 s and +5 s
in each approach. The invitation should be hidden in all six matched frames.
A missing sample leaves its comparison unknown unless an observed frame already
violates the rule.

The optional [acceptance checklist](acceptance.json) carries this check and the
same direction revision. In the viewer, open Validation and choose an evidence
source from the synthetic Studio Return example. Import the checklist, or enter
Dusk, studio-example-v1, Arrange a visit and 4500 as a manual rule. Expect
three failures for Lingering invitation, three passes for Corrected return,
and one pass with two unknowns for Truncated return. The synthetic review
covers invitation visibility. Framing, lighting, focus and device behavior
remain planned checks.
