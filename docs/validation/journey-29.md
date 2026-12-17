# Tide Court return validation in Journey Viewer

[Issue #29](https://github.com/AlesSystems/Skills/issues/29) · [Approved direction](../examples/tide-court/direction.md) · [Dusk capture evidence](tide-dusk.md)

Load the viewer, then open a Tide Court manifest and its JPEGs. In **Return validation**, choose **Validation**. Apply a manual rule for Dusk, revision `tide-court-v2`, and **Arrange a visit** visible at or above 5,800 CSS px. Alternatively, import the [Dusk checklist](../examples/tide-court/dusk-checklist.json). The rule uses the 6,800 CSS px excerpt range, which begins at studio progress 32%. Its threshold represents studio progress 90%. The matched 82% stop is 5,000 CSS px.

| Archive | Manual evidence in the dusk review | Viewer with manual rule and imported checklist | Camera lock | Measured light at return landing |
| --- | --- | --- | --- | --- |
| Correct | Invitation hidden in all three pairs | Pass / Pass / Pass | Pass in the measured crossing | Pass |
| Persistent | Invitation visible on return despite matching offsets | Fail / Fail / Fail | Pass in the measured crossing | Fail |
| Truncated | First pair matches. Later return frames unavailable. | Pass / Unknown / Unknown | Unknown | Pass for the measured landing |
| Plain | Invitation hidden in all three pairs. No matrices. | Pass / Pass / Pass | Unknown | Unknown |

The viewer uses the invitation observations taken around each JPEG request. Reviewers can open the paired frames in the validation table. The report retains the active rule origin, verdicts, frame links, measured offsets, elapsed windows, and measured lighting data when available.

The capture rows show the first matching capture and the +1 s and +5 s targets. The displayed windows use the capture clock relative to the first observed native landing. The viewer allows up to 1 ms early for clock rounding and uses a 100 ms maximum delay to distinguish a capture near its requested target from a stale one. It requires stable recorded offsets during capture and rejects windows that cross into the next travel leg. Exact arrival and display times remain unknown.

Camera lock requires complete world and projection matrices along recorded dusk travel, coverage at the forward stop, turn and return, and all six hold captures. The pose trace records rendered scroll states. The hold frames show the visible result during idle periods. Removing a world matrix, projection matrix or whole intermediate pose leaves the camera verdict unknown while preserving the invitation evidence.

The archived comparison establishes matched holds. The entrance crossing, four fresh passes, 90% boundary inspection, and uninstrumented corroboration are tracked in the separate milestone acceptance record.

## Integrated review

See the [fresh four-pass results and 14 offline comparisons](journey-m4.md) for both layouts. The integrated validator also checks the approved 6,800 px range and route, each unique target, observed departures during a hold, and coverage of intermediate delivered wheel steps. Withholding paired scroll and pose entries prevents a camera pass. A recorded light deviation after the landing fails a separate hold check. Without such evidence the numeric hold verdict remains unknown.
