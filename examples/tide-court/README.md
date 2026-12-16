# Tide Court Studio · Entrance

[Direction v2](../../docs/examples/tide-court/direction.md) · [Crossing evidence](../../docs/validation/tide-court.md) · [Issue #26](https://github.com/AlesSystems/Skills/issues/26)

This standalone Three.js study covers the approach to a recessed studio door, the threshold and the immediate view of the drawing table. It has no connection to the viewer or the skill at runtime. The studio and its visit information are fictional.

## Run locally

From the repository root with Node 24 and npm installed, run

```sh
cd examples/tide-court
npm ci
npm run dev -- --host 127.0.0.1
```

Open the loopback address printed by Vite. Scroll the page, use the position slider or activate **Scroll to enter** to advance between stops. **Return to start** at 46% takes you back to the approach. **Skip to project** and **Visit** move focus to the corresponding HTML headings.

The excerpt spans 32–46% of the proposed journey. Its native travel is 1,400 CSS px, or 100 px per percentage point. The labels refer to the full design, while the offsets below are relative to the start of this excerpt.

| Position | Offset | Look for |
| --- | ---: | --- |
| 32% | 0 px | Court title and copper canopy |
| 36% | 400 px | Title cleared, copper lip along the opening |
| 40% | 800 px | Inner jamb and paper in the same frame |
| 44% | 1,200 px | Jamb out of view, table enlarged |
| 46% | 1,400 px | End of this demonstration |

Compare the first forward stop at 40% with a separate 36 → 44 → 40% return. Let both stops rest for at least five seconds. The camera reads native position directly. There is no independent animation clock. On a portrait screen it moves closer to the left jamb and adjusts its aim.

## Verify

```sh
npm run build
npx playwright install chromium
npm test
```

For an installed Chrome use `PLAYWRIGHT_CHROME=1 npm test`. The two viewport projects cover navigation, reversible stops, reduced motion, unavailable files and WebGL recovery. The tests compare the rendered scene separately from overlaid HTML controls. Review composition visually at both sizes as well.

## Asset record

- The opening, furniture, lamp, olive tree and copper details are original meshes built from Three.js primitives. The tree uses instanced branches and leaves.
- The oak, plaster, plan and distant coast come from local canvas drawing routines in [surfaces.js](src/surfaces.js). The coast is a painted background. The foreground geometry casts shadows, with additional approximate contact shade in [light.js](src/light.js).
- The mark is inline SVG. The page uses system fonts.
- [Wide](public/entrance.jpg) and [portrait](public/entrance-portrait.jpg) fallback stills are original Chrome captures of this fixture at 36%. To reproduce them, load the scene at 1440 × 900 with DPR 1 or 390 × 844 with DPR 2, scroll to 400 CSS px, hide the header, controls and stage overlay, then capture the viewport as a quality-90 JPEG. Reduced motion keeps the still and working navigation. A missing image exposes a text alternative and retry.
