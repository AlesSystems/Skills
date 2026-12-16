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

The page clock is rounded `performance.now()` in milliseconds from the navigation time origin. The input convention records an absolute target in native CSS pixels and the time and scroll offset read just before the command. The displayed signed input subtracts that pre-command offset from the requested target. The displayed observed travel goes from that pre-command offset to the first reading matching the target. When known, optional `deliveredMs` records the last input delivery on the same page clock. It must fall between the request and first matching sample. The arrival window starts at measured delivery when available, or at the request otherwise, and ends at the first matching sample. The example has no measured delivery timestamp. Capture windows show the bounds around the screenshot operation. The held frame is a later observation at the matched offset.

## Example provenance

The four JPEGs are unedited screenshots of the [3D Room deployment](https://3-d-template-website.vercel.app/), captured on 15 December 2026 for [the Room replay study](https://github.com/AlesSystems/Skills/issues/9). The manifest transcribes the four matching observations and two input records from that study and assigns the excerpt a stable run ID. The live deployment’s exact build revision was unverified.

The run used a fresh headless Chrome 159 context on macOS, a 960 × 540 CSS px viewport, DPR 1 and the default theme, with no deliberate throttling. The recorder set native scroll to 1,512 px, waited 2.2 seconds, then requested an instant jump back to 1,080 px. It took an early JPEG after a planned 70 ms wait and another after a planned 2.6 s hold. It reset to 648 px and repeated the jump and captures from the other direction. Reads of the page clock and native offset bracketed each quality-78 JPEG. The manifest contains the measured windows, which can differ from the planned waits.

The screenshots establish the sampled views and offsets. Frame exposure, the exact arrival instant, and any movement between samples remain unresolved.

## Verify

```sh
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Set `PLAYWRIGHT_CHROME=1` when testing with an installed Chrome instead of Playwright’s Chromium.

## Export selected evidence

Choose an approach and a time interval in **Evidence selection**. For Room, times are relative to the approach's input request. Only complete capture windows inside the interval are eligible. The signed input is included when its request falls inside that interval. For archives, select a single run. Times are relative to its earliest input or timed capture, and logged capture windows with missing JPEGs are marked as gaps. Untimed runs and archive virtual controller readings remain available for local review.

Select frames individually. Mask private image regions with black rectangles defined as percentages of the frame. Use a verified source excerpt only when it adds evidence, and remove private text from the excerpt before previewing. Check the previewed pixels, JSON and file size before saving. Frames export as re-encoded PNG pixels in the JSON file.

Saving prepares a local file for a separate, manual handoff. Closing the evidence session drops the draft and preview. The recording and previously saved files remain available.

## Import an Astra 6.3 explanation

1. Save the reviewed evidence file and leave its preview open in the viewer.
2. In a fresh Codex chat, select Astra 6.3 (`gpt-6.3-astra`). Confirm where the file will go and check the destination’s retention terms before attaching evidence. Ask the model to treat the file as evidence and keep uncertain outcomes unknown. Use **Response format** under the preview for the required JSON fields.
3. Save the response as a JSON file and select it under **Import Astra response**. Review the rationale, confidence, competing explanation and missing evidence for each claim. Open the cited originals to verify support. A matching evidence ID establishes that the preview contained the cited sample.

You can continue replay and measured review while waiting for the response or if Astra is unavailable. Use **Clear Astra response** to cancel a file read or discard an interpretation. Changing the preview or closing the session clears the imported interpretation from the viewer.

## Archive recordings

Use **ATMOS archive** for a wheel input followed by an idle hold. Four retained
JPEGs have image-space shift and sky-color estimates. Earlier capture windows
are in the log and their JPEGs are absent. Zero native offset was recorded in
this hold. Its native range and virtual controller values are unavailable.

Use **Igloo archive** to switch between the unmodified reversal, instrumented
matched reversal and the unmodified journey map. The map recorded a 600 CSS px
body at a 600 CSS px viewport with zero native offset, yielding zero native
range. It provides sequence order without timestamped capture windows. The
instrumented reversal includes controller readings bounding each capture
request. The JPEGs alone leave the camera transform unknown.

The archives are version 2 manifests with separate JPEGs. To import locally,
select the manifest and the retained JPEGs together. Logs are retained under
[evidence](evidence). Manifest paths are relative to the repository root.
Capture windows bracket screenshot requests and do not resolve exact GPU
presentation times. The archive transcribes approved research from
[ATMOS #10](https://github.com/AlesSystems/Skills/issues/10) and
[Igloo #11](https://github.com/AlesSystems/Skills/issues/11).

Each run has its own clock. To relate two timed runs, select the reference
clock, enter the offset in milliseconds and record how you determined it.
The viewer adds that offset to the selected run’s original timestamps and
labels the derived windows as manual. Download **Recording manifest** to save
the alignment with the original measurements. Reopening the downloaded
manifest with its JPEGs restores it.

## Offline report

Choose **Export offline report** and open the downloaded HTML file in a
browser. It includes the available JPEGs, six evidence sections, and links to
frames, run timestamps, and bundled archive logs. The report carries the active
return review and the latest manual clock alignments. Unknown entries describe
gaps in the archive, including unsupported timing and unavailable GPU measurements.
