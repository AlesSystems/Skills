# Tide Court · Dusk review

[Issue #27](https://github.com/AlesSystems/Skills/issues/27) · [Draft PR #39](https://github.com/AlesSystems/Skills/pull/39) · [Approved entrance](tide-court.md) · [Run and record locally](../../examples/tide-court/README.md)

**Awaiting visual approval.** In both layouts, watch the sea behind the lamp and the edge of the table. The sky turns blue and the lamp lights the plan. The table stays in place. The invitation appears at 90% and hides on the way back below 90%.

| Layout | First 82% stop | 96% turn | 82% after five seconds |
| --- | --- | --- | --- |
| Desktop | ![Early light on desktop](tide-dusk/desktop-normal/forward-0.jpg) | ![Desktop lamp at dusk](tide-dusk/desktop-normal/turn-0.jpg) | ![Desktop return](tide-dusk/desktop-normal/return-5000.jpg) |
| Portrait | ![Early light in portrait](tide-dusk/portrait-normal/forward-0.jpg) | ![Portrait lamp at dusk](tide-dusk/portrait-normal/turn-0.jpg) | ![Portrait return](tide-dusk/portrait-normal/return-5000.jpg) |

## Reopen the evidence

In Journey Viewer, choose **Open recording** and select the JSON and all JPEGs in one folder. The original manifest keeps the measured camera, lighting, wheel and capture data. The viewer shows the frames, capture windows, wheel input and native travel. Its native percentage covers this excerpt only. The studio's 82% is 5,000 of 6,800 CSS px, about 73.53% of the excerpt. The turn is 6,400 px and the invitation threshold is 5,800 px.

| Run | Desktop | Portrait | What the return establishes |
| --- | --- | --- | --- |
| Correct | [7 images](tide-dusk/desktop-normal) | [7 images](tide-dusk/portrait-normal) | Both light values returned to the first stop. The invitation stayed hidden through +5 s. |
| Persistent fault | [7 images](tide-dusk/desktop-persistent) | [7 images](tide-dusk/portrait-persistent) | The lamp, sky and invitation deliberately retained their late state despite the measured return to 5,000 px. |
| Truncated | [5 images](tide-dusk/desktop-truncated) | [5 images](tide-dusk/portrait-truncated) | The cut preserves the first return JPEG and its original clock. The +1 s and +5 s states remain unknown. |
| Plain comparison | [7 images](tide-dusk/desktop-plain) | [7 images](tide-dusk/portrait-plain) | No injected listeners or pose flag. Each JPEG matched its corresponding slow instrumented capture byte for byte. Camera state in the plain run is unknown. |

## What was measured

[Run summaries, capture windows and hashes](tide-dusk/runs.json) · [Recording script](../../examples/tide-court/recording/export.js) · [Offline import checks](../../examples/tide-court/recording/replay.test.js)

- Chrome 159.0.8154.60 on macOS, headless, DPR 1. The desktop viewport was 1440 × 900. Portrait used 390 × 844 mobile emulation. The production fixture at `f74792b` ran on loopback. Later changes added tests, protected local recordings from test cleanup and fixed control overlap at 667 × 375.
- Two slow and two fast normal runs per layout used wheel steps of 25 and 200 CSS px respectively. From 76%, actual travel was +600, +1,400 and −1,400 px. Both 82% holds stayed at 5,000 px in all eight runs. At the turn, the camera stayed fixed and both lighting values increased. All 620 measured camera world matrices and projection matrices matched their respective layout's initial dusk matrices.
- Both slow portrait returns differed from their forward images in 51 RGB channel values by one level out of 255. The plain portrait pass showed the same small difference. Its cause is unknown. The rendered scene comparison with HTML overlays hidden passed. Desktop and fast portrait pairs matched byte for byte. No visible drift was found.
- Each normal and faulty manifest uses the page's performance clock. The last delivered wheel event and first scroll reading at the target are separate observations. The plain run records requests and landing reads without claiming delivery. Samples marked 0 are the earliest scripted screenshots after the landing. The recorded windows bracket the JPEG requests. Continuous WebM recordings use a separate clock. Exact display time and the first frame presented by the GPU remain unknown.
- Both builds passed. All 28 fixture tests and 12 archive checks passed. The six required bundles reopened with networking disabled after loading the viewer. The two truncated bundles each showed two gaps. No live recorder was added to the viewer.
- Checked 89.99%, 90% and 90.01% in both directions. Visit remained accessible. Focus returned to Visit when the invitation hid. Skip to project from 82% focused the project heading, and Tab reached the return link. Reduced motion, missing stills and WebGL recovery have browser coverage.

## Framing and limits

The initial portrait crop cut through the drawing. The revised camera, smaller plan and repositioned lamp keep the linework and light pool visible, with the outer paper margin reaching the right edge. The entrance camera path is unchanged. The lamp and drawing share the same geometry throughout the journey. The fallback stills were regenerated.

This excerpt starts at 32%. A direct jump from there to 82% passed. The proposed roof jump from 16% cannot be evaluated here. The physical Android and iPhone checks and performance budgets remain open. Vite warns about the lazy scene chunk at 552 kB minified, approximately 139 kB gzip.
