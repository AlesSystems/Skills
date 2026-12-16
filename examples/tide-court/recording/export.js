import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { chromium, devices } from "@playwright/test";
import { preview } from "vite";

const explicitRoot = process.argv.slice(2).find(arg => !arg.startsWith("--"));
const root = explicitRoot ? resolve(explicitRoot) : await defaultRoot();

async function defaultRoot() {
  const parent = resolve("test-results");
  await mkdir(parent, { recursive: true });
  const timestamp = new Date().toISOString().replaceAll(":", "-");
  return mkdtemp(join(parent, `dusk-${timestamp}-`));
}
const layouts = {
  desktop: { width: 1440, height: 900 },
  portrait: { width: 390, height: 844 },
};
const clock = () => performance.now();

// Observe delivered wheel events separately from native travel. Camera samples
// are opt-in. The plain comparison uses the unmodified fixture URL.
function observe() {
  const trace = window.duskTrace = { input: [], scroll: [], poses: [] };
  addEventListener("wheel", event => {
    if (event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL) throw Error("Expected pixel input");
    trace.input.push({ ms: performance.now(), deltaPx: event.deltaY });
  }, { passive: true });
  addEventListener("scroll", () => trace.scroll.push({ ms: performance.now(), px: scrollY }));
  addEventListener("tide-pose", event => {
    if (event.detail.progress >= 76) trace.poses.push({ ms: performance.now(), ...event.detail });
  });
}

async function travel(page, targetPx, fast, instrumented, wheelRequests) {
  const fromPx = await page.evaluate(() => scrollY);
  const step = Math.sign(targetPx - fromPx) * (fast ? 200 : 25);
  assert.ok(step && (targetPx - fromPx) % step === 0, "Unexpected wheel starting position");
  const requestedMs = await page.evaluate(clock);
  for (let px = fromPx; px !== targetPx; px += step) {
    if (!instrumented) wheelRequests.push({ ms: await page.evaluate(clock), deltaPx: step });
    await page.mouse.wheel(0, step);
  }
  await page.waitForFunction(px => scrollY === px && Number(document.querySelector("#rail").value) === 32 + px / 100, targetPx);
  if (!instrumented) {
    return page.evaluate(({ fromPx, requestedMs }) => ({
      fromPx, requestedMs, toPx: scrollY, observedMs: performance.now(),
    }), { fromPx, requestedMs });
  }
  return page.evaluate(({ fromPx, requestedMs }) => {
    const { input, scroll } = window.duskTrace;
    const arrival = scroll.find(event => event.ms >= requestedMs && event.px === scrollY);
    return { fromPx, requestedMs, lastWheelMs: input.at(-1).ms, toPx: scrollY, observedMs: arrival.ms };
  }, { fromPx, requestedMs });
}

async function capture(page, directory, id, arrival, delayMs) {
  await wait(Math.max(0, arrival + delayMs - await page.evaluate(clock)));
  const read = () => page.evaluate(() => ({
    ms: performance.now(), px: scrollY,
    invitation: document.querySelector("#arrange-visit").checkVisibility(),
    scene: document.querySelector("#scene").checkVisibility(),
  }));
  const before = await read();
  const file = id + ".jpg";
  const bytes = await page.screenshot({ path: join(directory, file), quality: 91, type: "jpeg" });
  const after = await read();
  assert.ok(before.scene && after.scene, "Expected the live scene throughout capture");
  assert.equal(before.invitation, after.invitation, "Invitation changed during capture");
  return {
    id, file, delayMs, window: [before.ms, after.ms], nativePx: before.px, endPx: after.px,
    invitation: before.invitation, sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}

async function save(directory, run, source) {
  const archive = {
    version: 2, id: run.id, title: "Tide Court · " + run.title, source,
    runs: [run], alignments: [],
  };
  await writeFile(join(directory, "recording.json"), JSON.stringify(archive, null, 2) + "\n");
}

async function truncate(layout, original, source) {
  // A cut of the normal run, preserving its original JPEG bytes and clock.
  const id = layout + "-truncated";
  const directory = join(root, id);
  await mkdir(directory);
  const frames = original.frames.slice(0, 5);
  for (const { file } of frames) await copyFile(join(root, original.id, file), join(directory, file));
  for (const { id, delayMs } of original.frames.slice(5)) {
    frames.push({ id, delayMs, gap: "Recording ends after the first return capture. Later state unknown." });
  }
  const cutoff = frames[4].window[1];
  await save(directory, {
    ...original, id, title: layout + " · truncated", derivedFrom: original.id,
    notes: "Cut of " + original.id + " after the first return. The +1 s and +5 s samples are unknown.",
    frames, poses: original.poses.filter(p => p.ms <= cutoff), scroll: original.scroll.filter(s => s.ms <= cutoff),
  }, source);
}

async function record(browser, base, layout, variant) {
  const id = layout + "-" + variant;
  const instrumented = variant !== "plain";
  const directory = join(root, id);
  await mkdir(directory);
  const viewport = layouts[layout];
  const context = await browser.newContext({
    ...devices[layout === "portrait" ? "Pixel 7" : "Desktop Chrome"], viewport, deviceScaleFactor: 1,
    recordVideo: { dir: join(root, "video"), size: viewport },
  });
  const page = await context.newPage();
  const url = new URL(base);
  if (instrumented) url.searchParams.set("measure", "pose");
  if (variant === "persistent") url.searchParams.set("fault", "persistent");
  try {
    if (instrumented) await page.addInitScript(observe);
    await page.goto(url.href);
    await page.locator("#scene").waitFor();
    await page.evaluate(() => scrollTo(0, 4400));
    await page.getByText("76%", { exact: true }).waitFor();
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    const nativeRangePx = await page.evaluate(() => document.querySelector("#journey").offsetHeight - innerHeight);
    const legs = [], frames = [], wheelRequests = [];
    for (const [label, target] of [["forward", 5000], ["turn", 6400], ["return", 5000]]) {
      const leg = await travel(page, target, variant.startsWith("fast"), instrumented, wheelRequests);
      legs.push(leg);
      for (const delay of label === "turn" ? [0] : [0, 1000, 5000]) {
        frames.push(await capture(page, directory, label + "-" + delay, leg.observedMs, delay));
      }
      if (label === "turn") await wait(850);
    }
    const trace = instrumented
      ? await page.evaluate(() => window.duskTrace)
      : { input: [], scroll: [], poses: [], wheelRequests };
    if (instrumented) assert.ok(trace.poses.length > 0, "Check the camera measurement flag");
    const run = {
      id, title: layout + " · " + variant, instrumented, source: url.href,
      clock: { id, origin: "Navigation start", source: "performance.now() in milliseconds" },
      recordedAt: await page.evaluate(() => new Date(performance.timeOrigin).toISOString()),
      browser: browser.version(), viewport, dpr: 1, revision: "tide-court-v2",
      nativeRangePx, ...trace, travel: legs, frames,
      notes: "Journey 82 → 96 → 82%. The excerpt starts at 32%. " +
        (instrumented ? "Measured wheel input and native scroll. " :
          "Plain comparison without injected listeners. Wheel request times and native landing reads only. Delivered input, scroll events and poses were not measured. ") +
        (variant === "persistent" ? "Deliberately retained late light and invitation." : "Check the light and invitation on return."),
    };
    await save(directory, run, url.href);
    if (variant === "normal") await truncate(layout, run, url.href);
    console.log(id, legs.map(leg => leg.toPx), trace.poses.length, "camera samples");
  } finally {
    await context.close();
    await page.video().saveAs(join(root, "video", id + ".webm"));
    await page.video().delete();
  }
}

if (explicitRoot) {
  await mkdir(dirname(root), { recursive: true });
  await mkdir(root);
}
console.log("Recording output:", root);
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
try {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHROME ? "chrome" : undefined });
  try {
    const variants = ["normal", "persistent", "plain"];
    if (process.argv.includes("--repeat")) variants.push("slow2", "fast1", "fast2");
    await Promise.all(Object.keys(layouts).map(async layout => {
      for (const variant of variants) await record(browser, server.resolvedUrls.local[0], layout, variant);
    }));
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
