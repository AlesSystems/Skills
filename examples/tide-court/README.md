# Tide Court Studio · Entrance and dusk

[Direction v2](../../docs/examples/tide-court/direction.md) · [Crossing evidence](../../docs/validation/tide-court.md) · [Dusk evidence](../../docs/validation/tide-dusk.md) · [Issue #27](https://github.com/AlesSystems/Skills/issues/27) · [Issue #26](https://github.com/AlesSystems/Skills/issues/26)

This standalone Three.js study covers the approach to a recessed studio door, the threshold and the change from daylight to lamplight at a drawing table. It has no connection to the viewer or the skill at runtime. The studio and its visit information are fictional.

## Run locally

From the repository root with Node 24 and npm installed, run

```sh
cd examples/tide-court
npm ci
npm run dev -- --host 127.0.0.1
```

Open the loopback address printed by Vite. Scroll the page, use the position slider or activate **Scroll to enter** to advance between stops. **Return to start** at 100% takes you back to the approach. **Skip to project** and **Visit** move focus to the corresponding HTML headings.

The excerpt spans 32–100% of the proposed journey. Its native travel is 6,800 CSS px, or 100 px per percentage point. The labels refer to the full design, while the offsets below are relative to the start of this excerpt.

| Position | Offset | Look for |
| --- | ---: | --- |
| 32% | 0 px | Court title and copper canopy |
| 36% | 400 px | Title cleared, copper lip along the opening |
| 40% | 800 px | Inner jamb and paper in the same frame |
| 44% | 1,200 px | Jamb out of view, table enlarged |
| 46% | 1,400 px | Start of the interior move |
| 64% | 3,200 px | Daylight on the plan and the drawing caption |
| 76% | 4,400 px | Camera and projection lock until the end |
| 82% | 5,000 px | First comparison view, invitation hidden |
| 90% | 5,800 px | Arrange a visit appears |
| 96% | 6,400 px | Late light and visible invitation |
| 100% | 6,800 px | End of excerpt |

Compare the first forward stop at 40% with a separate 36 → 44 → 40% return. Let both stops rest for at least five seconds. The camera reads native position directly. There is no independent animation clock. On a portrait screen it moves closer to the left jamb and adjusts its aim.

For dusk, pause at 82%, reach 96%, then return to 82%. The light and invitation should return to their earlier state. The camera stays fixed from 76% within a given viewport. Resizing changes the composition. Both visit links lead to the same contact heading. If the invitation has focus when it hides, focus moves to Visit.

To reproduce the intentional fault, open the local scene with `?fault=persistent` and reach 96%. On reversal, the late light and invitation persist. Reload without that flag for the correct behavior. Add `?measure=pose` to opt in to a `tide-pose` event after rendering. Its detail includes world and projection matrices, progress, lamp intensity and sky blend. The fixture sends no data to the viewer.

## Verify

```sh
npm run build
npx playwright install chromium
npm test
```

For an installed Chrome use `PLAYWRIGHT_CHROME=1 npm test`. The two viewport projects cover navigation, reversible stops, reduced motion, unavailable files and WebGL recovery. The tests compare the rendered scene separately from overlaid HTML controls. Review composition visually at both sizes as well.

## Record and reopen dusk

From this fixture directory with Playwright Chromium installed, run the following command using a fresh destination.

```sh
npm run record:dusk -- recordings/my-dusk --repeat
```

The [fixture exporter](recording/export.js) builds and serves this example on loopback. It creates a folder for each layout and case, plus continuous WebM video for each live pass. Use `PLAYWRIGHT_CHROME=1` for installed Chrome. Omit `--repeat` for a single normal pass, the persistent fault, a cut of the normal run and a plain comparison at each size. The full sequence adds another slow pass and two fast passes. The truncated folder intentionally lacks both later return samples.

Start [Journey Viewer](../../widget/README.md) separately. Choose **Open recording** and select the JSON and all JPEGs from one folder together. The viewer displays native percentages relative to the 6,800 px excerpt, so its native percentage differs from the studio label. Use the measured offsets in the table above. Camera and lighting samples are available in the original manifest.

For automated replay, use the viewer’s local URL in the fixture terminal.

```sh
VIEWER_URL=http://127.0.0.1:5173 DUSK_DIR=recordings/my-dusk npm run test:replay
```

Without `DUSK_DIR` this checks the committed bundles. Without `VIEWER_URL` the six browser imports are skipped and the evidence checks still run.

## Asset record

- The opening, furniture, lamp, olive tree and copper details are original meshes built from Three.js primitives. The tree uses instanced branches and leaves.
- The oak, plaster, plan and distant coast come from local canvas drawing routines in [surfaces.js](src/surfaces.js). The coast is a painted background. The foreground geometry casts shadows, with additional approximate contact shade in [light.js](src/light.js).
- The mark is inline SVG. The page uses system fonts.
- The six fallback JPEGs in [public](public) are original Chrome captures at 36%, 64% and 96%. Use 1440 × 900 with DPR 1 or 390 × 844 with DPR 2, scroll to the corresponding offset, hide the header, controls, captions, invitation and stage overlay, then capture the viewport as a quality-90 JPEG. Reduced motion keeps the chapter stills and working navigation. A missing image exposes a text alternative and retry.
