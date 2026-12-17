# Standalone viewer performance

[Issue #31](https://github.com/AlesSystems/Skills/issues/31) sets a median interactive open of 2,000 ms or less, a synchronized seek p95 of 100 ms or less and a median local report export of 3,000 ms or less.

## Integrated acceptance

The [integrated samples](journey-31/integrated.json) at `b5648a9` supersede the earlier timings for acceptance. Each of the 25 opens and 500 seeks checks the SHA-256 of the displayed JPEG against its source after the timed interval. The test waits for a rendering opportunity before checking for synchronized values, then waits for decoding and two more animation frames. It rejects missing event timestamps. Earlier runs verified metadata and decoding, which could miss a stale picture. Their shorter seek times used a different waiting procedure.

| Recording | Open median / worst (ms) | Seek median / p95 / worst (ms) | Local export median / worst (ms) | Report generation median / worst (ms) |
| --- | ---: | ---: | ---: | ---: |
| Room | 201 / 208 | 46 / 47 / 47 | 83 / 92 | 43 / 44 |
| ATMOS | 164 / 165 | 46 / 47 / 48 | 57 / 57 | 18 / 19 |
| Igloo | 165 / 181 | 46 / 47 / 47 | 60 / 63 | 22 / 22 |
| Tide Court | 96 / 105 | 46 / 47 / 47 | 86 / 88 | 45 / 49 |
| 50 MiB synthetic load | 305 / 328 | 40 / 41 / 41 | 285 / 302 | 206 / 212 |

All five cases stayed within budget, including individual samples. Values are rounded to the nearest millisecond. The slowest open and export were both on the synthetic load. The longest single seek was on ATMOS. All 25 exported files contained all six sections and matched the original JPEG hashes. These are local desktop viewer measurements. [Scene device testing](https://github.com/AlesSystems/Skills/issues/30) is still open.

![Integrated replay showing the selected image, native position, timing and input](journey-m4/replay.png)

## Reproduce

From the repository root, use Node 24 and an installed Google Chrome.

```sh
cd widget
npm ci
npm run build
node benchmarks/viewer.mjs > /tmp/journey-viewer-benchmark.json
```

The script serves the production build on an OS-assigned loopback port. It runs the five cases serially and uses a fresh browser context for each trial, with five opens, 100 seeks and five exports per case. To run one case, append its name as an argument, such as `"Tide Court"`. That case uses the tracked [desktop normal dusk recording](tide-dusk/desktop-normal). Set `JOURNEY_TIDE_RECORDING` to an absolute path to compare a fresh export from the fixture’s [capture script](../../examples/tide-court/recording/export.js).

Measurements used headless Google Chrome 159.0.8154.60, Node 24.15.0, macOS 27.0 (26A428), an Apple M4 Pro with 24 GiB RAM and a 1440 × 900 viewport at device scale factor 1. Browser contexts start with separate caches. The OS and Chrome process may retain warm caches between trials. JPEG dimensions in the table are the decoded sizes of timed samples exercised during the benchmark. JPEG byte ranges include all retained frames.

| Recording | JPEGs | Decoded size | JPEG bytes each | Timed input events | JPEGs plus manifest |
| --- | ---: | --- | ---: | ---: | ---: |
| Room reversal | 4 | 960 × 540 | 44,382–59,274 | 2 | 212,992 B |
| ATMOS | 4 | 960 × 540 | 30,692–31,955 | 1 | 128,648 B |
| Igloo | 11 | 960 × 600 | 17,792–62,647 | 9 | 467,506 B |
| Tide Court desktop normal | 7 | 1440 × 900 | 167,682–213,429 | 136 | 1,602,172 B |
| Synthetic load | 250 | 800 × 450 | 208,626–208,627 | 10,000 | 52,428,800 B |

The synthetic fixture encodes 250 distinct seeded images using the browser’s JPEG encoder. JPEG application segments account for 238,087 bytes (0.45%) of the resulting bundle and bring the combined manifest and media to exactly 50 MiB. The fixture produces deterministic wheel events and known capture windows. It exercises viewer workload with generated pixels and input, while the Tide Court recording supplies real Three.js frames and input.

## Timing boundaries

- **Open.** Room starts at navigation time origin. ATMOS and Igloo start at the built-in archive button click once the viewer shell is loaded. Tide Court and synthetic load start at the file picker’s change event with an offline browser. Every measurement ends when the selected recording’s first retained timed image and synchronized evidence are in view, the image decodes and two animation frames have elapsed. ATMOS begins with a logged capture gap, so this includes moving to the first retained image. File chooser interaction and browser startup are outside the measured interval.
- **Seek.** The range control seeks between actual timestamped capture samples while offline. Each sample verifies the displayed sample ID, original clock window, native position, applicable input and decoded image within the viewport, then waits for rendering. The input field reports the latest recorded input by capture start. Igloo has 50 seeks per timed run. Its untimed map remains viewable as stills. ATMOS skips the missing JPEGs for timed measurements, and the browser regression covers seeking onto a gap. Sparse archives repeat samples. The synthetic fixture changes among 100 distinct targets and includes both forward and reverse jumps.
- **Export.** The script clicks the production full report button and waits for the browser to finish writing the download to disk. The elapsed time includes automation and browser download overhead. The script also records button click to export-control readiness as a generation measure. It then checks all six report sections and compares the SHA-256 of every embedded JPEG with its source. Chrome accepts downloads automatically, so manual save-dialog time is outside the trial. No model is invoked.

The timings include the benchmark’s browser polling, viewport positioning where needed and two animation-frame callbacks. They describe the measured desktop Chromium configuration. Physical devices, other browsers, headful Chrome and materially different image sizes remain unmeasured.

## Baseline

The [raw baseline samples](journey-31/baseline.json) were recorded at viewer revision `eb4bf3a` after implementing synchronized replay. The most pronounced open outliers were Igloo at 309 ms and synthetic load at 440 ms. Every measured operation was within its applicable budget. The baseline keeps its full sample arrays for comparison with future changes.

## Workstream results

The [raw workstream samples](journey-31/workstream.json) were recorded at `82dcf93`. All five recordings met their budgets. No individual sample exceeded the corresponding threshold.

| Recording | Open median / worst (ms) | Seek median / p95 / worst (ms) | Local export median / worst (ms) | Report generation median / worst (ms) |
| --- | ---: | ---: | ---: | ---: |
| Room | 159 / 188 | 30 / 31 / 32 | 85 / 89 | 42 / 45 |
| ATMOS | 165 / 180 | 30 / 32 / 37 | 59 / 212 | 17 / 19 |
| Igloo | 148 / 165 | 31 / 31 / 32 | 61 / 62 | 21 / 22 |
| Tide Court | 85 / 99 | 30 / 31 / 32 | 91 / 93 | 47 / 48 |
| Synthetic load | 298 / 445 | 25 / 26 / 27 | 290 / 311 | 210 / 221 |

The slowest ATMOS export took 212 ms end to end and 9 ms inside the export control. The difference falls in the combined browser download and automation interval. The first synthetic open was the slowest in both measured runs. No budget changes were needed.
