# Journey Viewer

Compare the four observed 3D Room frames from [issue #17](https://github.com/AlesSystems/Skills/issues/17). Both approaches reach 1,080 of 4,320 CSS px. Use the arrow on each image to open its full-size JPEG in another tab.

```sh
cd widget
npm ci
npm run dev
```

Open the loopback address that Vite prints. The bundled comparison opens immediately. To reopen a bundle, choose **Open recording** and select its JSON manifest and four JPEGs together. The example bundle is in [public/recordings/room](public/recordings/room). Keep those files together to reopen them later. The viewer reads them without modifying the disk files. The **Recording manifest** link saves a byte-for-byte copy of the active manifest.

The built-in recording is served from the same local app, along with its JPEGs. The app needs no Internet connection after dependencies are installed. While the app is open, it also supports selecting files and returning to the already loaded example with the browser network disabled. Launching the app in a new tab requires the local server.

## Version 1 format

The [example manifest](public/recordings/room/recording.json) is a complete bundle index. It records a stable run ID, source URL, capture date, browser, viewport, native scroll range, matched offset and a pair of opposing arrivals. Each arrival has one absolute instant-scroll request and two ordered sample IDs for the early and held JPEGs. Each sample records its filename and both observations bracketing the capture. The viewer interprets filenames as local JPEGs and displays the source string as provenance.

The page clock is rounded `performance.now()` in milliseconds from the navigation time origin. The input convention records an absolute target in native CSS pixels and the time and scroll offset read just before the command. The displayed signed input subtracts that pre-command offset from the requested target. The displayed observed travel goes from that pre-command offset to the first reading matching the target. Input delivery and actual arrival happened within the sampled sequence, and their exact timestamps are unavailable. Capture windows show the bounds around the screenshot operation. The held frame is a later observation at the matched offset.

## Example provenance

The four JPEGs are byte-for-byte copies of `docs/research/scroll-driven-3d/01-room/evidence/{jump,jump-held,back,back-held}.jpg` from the 15 December 2026 Room replay. The manifest transcribes the corresponding `desktop.frames` and `desktop.inputs` from `docs/research/scroll-driven-3d/01-room/evidence/run.json` and gives the excerpt a stable run ID. The replay procedure and measurement limits are documented in `docs/research/scroll-driven-3d/01-room/replay.md`. The two approaches use absolute instant scroll commands from 648 and 1,512 CSS px.

## Verify

```sh
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Set `PLAYWRIGHT_CHROME=1` when testing with an installed Chrome instead of Playwright’s Chromium.
