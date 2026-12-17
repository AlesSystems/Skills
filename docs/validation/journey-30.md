# Tide Court device checks

[Acceptance #30](https://github.com/AlesSystems/Skills/issues/30) · [Approved targets](../examples/tide-court/direction.md#provisional-device-targets) · [Return comparisons](journey-m4.md)

| Device | Status |
| --- | --- |
| Mac, Chrome 159.0.8154.60 | Desktop targets met in headless Chrome with the Apple Metal renderer. |
| iPhone 13, Safari 27.2 | In progress. Lag reported during the entrance and dusk. Calibration remains open. |
| Physical Android, Chrome | Unavailable. Keep open. |

## iPhone 13 observations on 17 December 2026

On the original production build, Safari reported version 27.2 and requested the scene. The tester saw Court at 32%. During the portrait entrance check the tester reported lag while moving, a stop on finger lift, clear framing and no overlap.

During the dusk return the tester reported a slight lag as the lighting changed. The camera appeared stationary. The lamp, sky and invitation changed as expected, and the original lighting returned and remained stable after release. Lag was perceptible even without visible camera travel.

After using Visit and returning to the entrance, the tester reported a direct jump to the beginning and a gray background visible for roughly one second before the scene returned. The duration is an estimate. The current link targets the start of the journey. The flash remains unexplained. The tester did not recognize the tick marks beside the percentage as a slider and asked whether the advance button was the slider. Once located, the slider followed the tester’s finger with slight lag.

The tester also reported that the arrow jumped directly to the next position and expected a smooth transition. The [advance handler](../../examples/tide-court/src/main.js#L175-L178) chooses the next stop and calls [goTo](../../examples/tide-court/src/main.js#L46-L49), which explicitly requests instant scrolling. This explains the arrow jump. It does not explain the slider lag or the gray flash.

The tester enabled Reduce Motion while the page was open. The scene switched to static images and buttons remained usable. Disabling the preference restored 3D at the same reported position. No exact offset or restoration delay was measured.

These are qualitative observations. Exact offsets, response times, repeatability and the cause of the lag remain unverified.

## Mac measurements on 17 December 2026

[Load and motion data](journey-30/mac.json) · [Recovery and image checks](journey-30/mac-behavior.json)

Apple M4 Pro, 24 GiB, macOS 27.0 build 26A428. Chrome reported ANGLE Metal on the M4 Pro. Playwright drove the installed Chrome at 1440 × 900, DPR 1. The production fixture at `f77a44f` ran on loopback with gzip for HTML, CSS and JavaScript. Chrome network emulation requested 10 Mbps in each direction and 80 ms latency. No CPU throttling. The first HTML response began at about 81 ms. This simulates the network profile at the browser.

| Measure | Target | Cold median / worst | Warm median / worst |
| --- | ---: | ---: | ---: |
| Browser-reported transfer | ≤3 MiB cold | 325,599 / 325,599 B | 1,645 / 1,645 B |
| Controls usable | ≤1,000 ms | 191 / 195 ms | 102 / 103 ms |
| Scroll-responsive 3D | ≤3,000 ms | 613 / 635 ms | 281 / 288 ms |

Each of five pairs used a new browser context, followed by a new page in the same context. The document bypassed the cache. Subresources were cacheable for one hour. All four warm subresources reported zero transfer. Chrome and the OS could retain process or shader caches. Transfer sums navigation and resource timing through load and the first verified response. The resource tuples give path, transfer bytes, encoded bytes, response start and response end in page-clock milliseconds.

At DOMContentLoaded, a programmatic click on the visible cue had to move both the rail and native position to 36%. After a rendered pose at that position, a delivered 100 px wheel movement had to produce the 37% pose and another animation callback. Both timings start at navigation. This includes automation overhead. The opt-in pose event fires after render submission.

## Reversals and visible response

| Measure | Target | Samples | p95 | Worst |
| --- | ---: | ---: | ---: | ---: |
| Callback interval | ≤20 ms | 630 | 17.4 ms | 17.8 ms |
| Opposite wheel timestamp to next callback after changed pose | ≤100 ms | 24 | 49.5 ms | 49.6 ms |
| Opposite wheel timestamp to completed screenshot with expected pixels | ≤100 ms | 24 separate checks | 83.4 ms | 83.7 ms |

The first run alternated 13 legs at each of 36–45% and 81–90%. Each leg used twelve 75 px wheel steps. All 312 inputs produced render samples. Both sets of 12 reversals changed progress in the requested direction. The trace's `stamp` is the event timestamp. Subtract it from `render[2]` for the table. The separate `delayMs` field starts at listener delivery, yielding a shorter 17.1 ms p95. No responses were missed. Percentiles use nearest rank.

The second run used the same network settings without the pose hook. It alternated 400 px wheel inputs at 39–43% and 84–88%. Each of the 24 JPEGs matched the correct stationary reference at the same offset. A 480 × 420 viewport crop at (480, 240) excluded the changing percentage. The check used the same Playwright capture operation for reference and return. A preliminary check mixed document and viewport crop coordinates and was discarded. Completed screenshots bound the time to changed browser pixels. Physical display scanout and hardware input lag remain unmeasured.

## Recovery

Production checks held the scene request until the dusk still was visible, blocked the module once at the interior, simulated unavailable WebGL creation, and forced a lost context at 96%. Releasing the delay or retrying recovered the current chapter. Switching reduced motion on and off at 64% preserved the offset. Keyboard End reached 100% and Enter on the invitation focused the visible visit heading. The studio is fictional. [Browser coverage](journey-m4.md) includes the portrait viewport and emulated touch.

The 552 kB minified scene module transferred 138,303 bytes including Chrome's header estimate. No desktop target required a fallback or quality reduction. Physical Safari and Android results remain independent.
