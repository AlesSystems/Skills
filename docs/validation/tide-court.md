# Tide Court · Entrance review

[Issue #26](https://github.com/AlesSystems/Skills/issues/26) · [Draft PR #39](https://github.com/AlesSystems/Skills/pull/39) · [Approved direction](../examples/tide-court/direction.md) · [Run locally](../../examples/tide-court/README.md)

**Decision pending.** The direction was approved. This review covers the working 32–46% entrance excerpt at `31dd684`. [The dusk recordings](https://github.com/AlesSystems/Skills/issues/27) remain on hold.

## Compare the crossing

Both pairs below use the first slow pass. The left frame shows the first capture after reaching 40% from below. The right frame shows the return to 40% from 44% after a five-second hold. Each pair uses the same native offset of 800 CSS px.

### Desktop · 1440 × 900

[Approach at 36%](tide-court/desktop-36.png) · [Turn at 44%](tide-court/desktop-44.png)

| Forward stop | Return after five seconds |
| --- | --- |
| ![Forward stop at the entrance on desktop](tide-court/desktop-forward0.png) | ![Desktop return to the entrance](tide-court/desktop-return5000.png) |

### Portrait · 390 × 844

[Approach at 36%](tide-court/portrait-36.png) · [Turn at 44%](tide-court/portrait-44.png)

| Forward stop | Return after five seconds |
| --- | --- |
| ![Forward stop at the entrance in portrait](tide-court/portrait-forward0.png) | ![Portrait return to the entrance](tide-court/portrait-return5000.png) |

## What changed in review

The first portrait framing cropped the right edge of the paper. A matching pair of screenshots reproduced the same crop in both directions. The revised sheet fits within the view, and the camera stops a little farther back at the end of the excerpt. The copper canopy edge continues down the jamb and into the reveal so the approach retains a visible guide at 36%. A failed fallback image now has a text alternative and a retry path.

At 40% the jamb sits near the left third on desktop and near the left edge in portrait. The drawing is visible beyond it. The Court title has cleared, both links remain accessible, and the near wall passes out of frame by 44%. The tree, lamp and painted coast give the room depth cues for this review. Their appearance is provisional.

## Measurement record

[Eight runs with offsets, capture windows and PNG hashes](tide-court/runs.json) · Chrome 159.0.8154.60 on macOS, headless, DPR 1, production build. Portrait used mobile emulation. No physical phone was tested.

- Each size had two slow passes and two fast passes. Each pass approached 40% from 36%, held, reset to 36%, continued to 44% and returned to 40%. The requested durations for 400 CSS px were 1,250 ms and 280 ms. The 800 px leg took twice the requested duration.
- The test driver issued native scroll commands during animation callbacks. The last command time and the first subsequent offset read are separate fields. These programmatic inputs have no physical release timestamp. Continuous screen recording and page-clock readings covered the crossings and holds. The sample windows bracket screenshot requests after the position read. They cannot establish exact display time.
- Both approaches in all eight runs held at 800 CSS px through the last capture. The first, +1 s and +5 s samples kept the title hidden and both navigation links in view. No subsequent camera travel was visible. Each hold contained at least 304 offset readings.
- All six full-page captures within each desktop or slow portrait pass matched byte for byte. In both fast portrait passes, eight RGB channel values differed by one level out of 255 between approaches. No shift in the framing was visible. The cause remains unverified. A separate wheel replay without the continuous page sampler reproduced the same small portrait difference. A simulated touch drag moved the page from 800 to 1,025 CSS px.
- The automated scene comparison hid the composited navigation and checked the rendered geometry at the matched position, +1 s and +5 s. Navigation was also tested separately. The production build and 16 Chrome checks passed. Vite flagged a 549 kB minified scene chunk, approximately 138 kB gzip. Device performance acceptance is pending.
