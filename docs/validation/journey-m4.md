# Milestone 4A review

[Roadmap #16](https://github.com/AlesSystems/Skills/issues/16) · [Astra audit](journey-25.md) · [Return rules](journey-29.md) · [Viewer benchmarks](journey-31.md)

**Both layouts returned to the approved entrance and dusk views in two slow and two fast passes each.** The deliberately persistent version failed in both layouts. The missing return samples stayed unknown. The [device protocol](https://github.com/AlesSystems/Skills/issues/30) is a separate decision and remains open.

## What to inspect

| Layout | Entrance return at 40% | Dusk return at 82% | Fault at the same 82% |
| --- | --- | --- | --- |
| Desktop | ![Jamb framing the table](journey-m4/entrance/frame-688b8fb98d5e.jpg) | ![Early light restored](journey-m4/dusk/frame-1cc9d19ef924.jpg) | ![Late light and invitation persist](journey-m4/dusk/frame-bdb13dbc8709.jpg) |
| Portrait | ![Desk inside the jamb](journey-m4/entrance/frame-7911edb18489.jpg) | ![Early light restored](journey-m4/dusk/frame-a799eb2467f5.jpg) | ![Late light and invitation persist](journey-m4/dusk/frame-af26751d4ee4.jpg) |

Open the viewer and choose **Open recording**. For [entrance](journey-m4/entrance), select the manifest and all JPEGs together, then choose a run and **Seek capture samples**. For [dusk](journey-m4/dusk), select one JSON and the JPEGs in its folder. Choose **Check a return** and load the [checklist](../examples/tide-court/dusk-checklist.json) or follow the [manual steps](journey-29.md). The JPEG filenames use hash prefixes to share repeated captures. Each frame keeps its ID, timestamps and hash.

[Replay screenshot](journey-m4/replay.png) · [Correct portrait](journey-m4/portrait-normal-validation.png) · [Faulty desktop](journey-m4/desktop-persistent-validation.png) · [Truncated desktop](journey-m4/desktop-truncated-validation.png)

## Independent checks on 17 December 2026

The original Three.js scene at `ee814e8` ran on loopback in headless Chrome 159.0.8154.60 on an M4 Pro Mac. Desktop was 1440 × 900. Portrait was 390 × 844 using the Pixel 7 browser profile. Both used DPR 1. This covers the 32–100% excerpt. The layout, time origin and native offset stay local to each run.

**Entrance.** Each [run](journey-m4/entrance-holds.json) used scripted native scrolling from 32% to 36%, a forward 40% hold, then 36 → 44 → 40%. Travel requests per 400 CSS px lasted 1,250 or 280 ms. The command log records signed travel, last command and observed position separately. Both stops measured 800 CSS px across all 16 holds. The left jamb framed the table, the title was hidden and two navigation links remained in view. No subsequent travel was visible.

Across all 48 original hold screenshots, desktop matched byte for byte. Three portrait passes showed RGB differences of at most one level per channel. The images showed no displaced edge. Separate wheel-only checks without the trace matched the same desktop hash and the same two portrait hashes. The viewer replayed all 64 JPEG review copies with the right image digest and position. The originals were PNGs. Their hashes remain in the manifest. No wheel events were fabricated for the scripted runs.

**Dusk.** Each [measured crossing](journey-m4/dusk.json) started at 76%, then traveled +600, +1,400 and −1,400 CSS px. Both 82% stops measured exactly 5,000 px, with the turn at 6,400. The normal and slow2 runs used 25 px wheel steps. Fast runs used 200 px steps. Across eight correct runs the 620 sampled world and projection pairs matched their same-layout baseline. At the turn, lamp intensity grew from 0.0861 to 2.2276 and sky mix from 0.15625 to 0.92593. Both returned to their initial values. Each landing's three JPEG hashes agreed. Two slow portrait runs differed across directions by one level in 51 decoded RGB channels in the bottom controls. The plain replay reproduced that pattern without pose instrumentation. No one-off or repeatable visible fault appeared on the correct route.

The [boundary log](journey-m4/boundary.json) checks 89.99%, 90% and 90.01% in both directions. The invitation appeared at and above 5,800 px only. Visit stayed visible and received focus when the focused invitation disappeared.

**Timing.** The first available scripted screenshot requests began 17.2–18.9 ms after observing entrance position and 17.7–30.7 ms after observing dusk position. Entrance +1 s and +5 s requests began at 999.9–1,002.9 and 4,999.9–5,036.3 ms. Dusk requests began at 1,000–1,002.5 and 5,000.8–5,011.7 ms. The logs bracket each request. PNG capture could take about 300 ms. Continuous video used a separate clock and was kept outside Git. Exact screen presentation and motion between samples remain unverified. No complete hold showed a restart or uncertain landing requiring extension to 20 s. The intentionally cut recordings end after the initial return.

## Viewer and report parity

The [14 offline checks](journey-m4/viewer.json) used the integrated production viewer at `b5648a9`. The manual expectation from the direction, the entered rule, imported checklist and exported HTML agreed on invitation visibility.

| Runs across both layouts | First pair | +1 s | +5 s | Camera across measured travel | Light at landing |
| --- | --- | --- | --- | --- | --- |
| Eight correct | Pass | Pass | Pass | Pass | Pass |
| Two deliberate faults | Fail | Fail | Fail | Pass | Fail |
| Two truncated copies | Pass | Unknown | Unknown | Unknown | Pass |
| Two uninstrumented | Pass | Pass | Pass | Unknown | Unknown |

The last render sample at each stop supplies the recorded landing light. The hold images show the visible result. No fresh numeric lighting readings were recorded at +1 s or +5 s, so the separate measurement during holds stays unknown. A regression test supplies a subsequent change and checks that both surfaces flag it. The plain recordings establish appearance only. Zero delivered wheel counts there indicate unavailable instrumentation.

Run `node docs/validation/journey-m4/check.mjs` to check the retained evidence against the recorded outcomes. The builds passed along with 42 widget tests, 28 fixture browser tests and 12 replay checks with the viewer connected. The fixture build still warns about its 552 kB minified scene chunk. No physical device or network-shaped scene performance result is implied.
