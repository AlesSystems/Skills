# First demonstration · 16 December 2026

[Milestone 1](https://github.com/AlesSystems/Skills/milestone/1) of [the scroll journey roadmap](https://github.com/AlesSystems/Skills/issues/16) pairs a recorded reversal with a plan for testing a new one. The two tools work independently.

## Planning with 3d-ui-design

Read the [Tide Court direction](../examples/tide-court/direction.md) as a draft. The lens angles are starting points. The checks describe what a future visitor should see.

Fresh agent sessions exercised the [planning and regression scenarios](../../skills/3d-ui-design/tests/scenarios.md) without a widget. Matt Pocock’s writing-for-agents guidance informed the route and separate [journey guide](../../skills/3d-ui-design/references/journey-direction.md).

| Request | Observed outcome |
| --- | --- |
| Short studio brief, baseline without the skill | Proposed a storyboard and left camera path and assets open. Omitted rights and device budgets. |
| Same short brief with the guide | Produced only `direction.md` with proposed poses, lens angles, lighting, controls, return checks, asset rights and provisional budgets. |
| Tide Court with the supplied chapter boundaries and budgets | Produced only `direction.md`. Placed the crossing at 40%, held the camera from 76% and exposed the invitation from 90%. Listed outstanding decisions and stopped for review. |
| Build a fixed-camera vase reveal with a scroll-controlled band of light | Produced one short direction with three positions and waited for approval before creating geometry or code. |
| Selectable watch and travel dashboard | Proposed React Three Fiber with separate watch parts and assembly reset. Kept Babylon, existing selection, search and sidebar for the dashboard. Neither required journey approval. |
| Critique without a page or captures | Reported missing evidence and made no edits. Classified plain JavaScript product selection in scope, CSS tilt and WebXR out of scope. |

The skill validator passed. These dry runs check decisions and artifacts. They establish no rendered behavior or device performance. The second review of a working complex transition is part of a later milestone.

## Room reversal

The [viewer](../../widget/README.md) compares a four-frame excerpt from the [3D Room study](https://github.com/AlesSystems/Skills/issues/9). All four JPEGs matched the archived files byte for byte. The input values, offsets and capture windows matched the original run log.

| Approach | Requested travel | First frame after request | Held frame after request |
| --- | ---: | ---: | ---: |
| 648 → 1,080 CSS px | +432 CSS px | 73–113 ms | 2,727–2,784 ms |
| 1,512 → 1,080 CSS px | −432 CSS px | 74–121 ms | 2,743–2,787 ms |

The page had 4,320 CSS px of total travel. The capture log brackets each JPEG and records the offset before each instant scroll command. It does not timestamp exact input delivery or arrival. The frames cannot establish camera pose.

### Reproduce the checks

1. Install the locked dependencies and run the [viewer checks](../../widget/README.md). Serve the production build on loopback. Open the Room example, then put the browser context offline.
2. Select all five [recording files](../../widget/public/recordings/room) together. Open each evidence link and download the manifest. Reopen the files and compare bytes with the originals.
3. Try a missing JPEG, a truncated JPEG, an unsupported version, a duplicate sample ID, an inverted capture window, a mismatched offset and a remote media path. Check for an error while the prior recording remains visible.

### Observed in Chrome

On macOS arm64 with Node 24.15.0 and headless Chrome 159.0.8154.60, the production build reopened the bundle twice with networking disabled. Each evidence link opened the corresponding 960 × 540 JPEG. The downloaded manifest matched the input. The invalid cases displayed errors. A title containing markup rendered as text. No external requests were observed.

Keyboard focus reached the file picker, each image link and the manifest. The comparison initially misaligned at 768 CSS px when one header wrapped. After the fix, both pairs shared matching vertical positions at 17 viewport widths from 320 to 1,440 CSS px. These were desktop browser checks. Physical phones, live capture, model interpretation and performance budgets are outside this demonstration.

[Wide comparison](journey-m1/wide.png) · [Narrow comparison](journey-m1/narrow.png)
