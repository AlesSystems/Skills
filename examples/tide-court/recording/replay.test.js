import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { chromium } from "@playwright/test";

const root = process.env.DUSK_DIR ?? "../../docs/validation/tide-dusk";
const viewer = process.env.VIEWER_URL;

for (const layout of ["desktop", "portrait"]) {
  for (const variant of ["normal", "persistent", "truncated"]) {
    const name = layout + "-" + variant;
    const directory = join(root, name);
    test(name + " preserves the measured return and identifies missing evidence", async () => {
      const archive = JSON.parse(await readFile(join(directory, "recording.json"), "utf8"));
      const [run] = archive.runs;
      assert.equal(archive.version, 2);
      assert.equal(run.nativeRangePx, 6800);
      assert.deepEqual(run.travel.map(leg => leg.toPx), [5000, 6400, 5000]);
      assert.deepEqual(run.travel.map(leg => leg.toPx - leg.fromPx), [600, 1400, -1400]);
      assert.equal(run.input.reduce((sum, event) => sum + event.deltaPx, 0), 600);
      const [initial, , held, turn, returned, later, last] = run.frames;
      assert.equal(initial.invitation, false);
      assert.equal(turn.invitation, true);
      assert.equal(returned.invitation, variant === "persistent");
      assert.equal(held.sha256, initial.sha256);
      assert.notEqual(turn.sha256, initial.sha256);
      // Composited text edges can vary by one RGB level. Compare the sampled
      // lighting directly and retain the original pixels for visual review.
      const light = frame => {
        const pose = run.poses.findLast(p => p.ms <= frame.window[0]);
        assert.equal(pose.progress, frame === turn ? 96 : 82);
        return [pose.lampIntensity, pose.skyMix];
      };
      assert.ok(light(turn).every((value, i) => value > light(initial)[i]));
      assert.deepEqual(light(returned), light(variant === "persistent" ? turn : initial));
      for (const leg of run.travel) {
        assert.ok(leg.requestedMs <= leg.lastWheelMs);
        assert.ok(run.scroll.some(s => s.ms === leg.observedMs && s.px === leg.toPx));
      }
      for (const frame of run.frames) {
        if (frame.gap) {
          assert.equal(variant, "truncated");
          assert.equal(frame.window, undefined);
          continue;
        }
        assert.equal(frame.nativePx, frame === turn ? 6400 : 5000);
        assert.equal(frame.nativePx, frame.endPx);
        assert.ok(frame.window[0] <= frame.window[1]);
        const bytes = await readFile(join(directory, frame.file));
        assert.equal(createHash("sha256").update(bytes).digest("hex"), frame.sha256);
      }
      for (const frame of [later, last]) {
        if (variant === "truncated") assert.ok(frame.gap);
        else {
          assert.equal(frame.sha256, returned.sha256);
          assert.deepEqual(light(frame), light(returned));
          assert.equal(frame.invitation, returned.invitation);
        }
      }
      assert.ok(run.poses.length > 2);
      for (const pose of run.poses) {
        assert.equal(pose.world.length, 16);
        assert.equal(pose.projection.length, 16);
        assert.deepEqual(pose.world, run.poses[0].world);
        assert.deepEqual(pose.projection, run.poses[0].projection);
      }
    });

    test(name + " opens offline in Journey Viewer", { skip: !viewer }, async () => {
      const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHROME ? "chrome" : undefined });
      try {
        const page = await browser.newPage();
        await page.goto(viewer);
        const open = page.getByLabel("Open recording");
        await page.getByRole("link", { name: "Check a return" }).waitFor();
        await page.context().setOffline(true);
        await open.setInputFiles((await readdir(directory)).map(file => join(directory, file)));
        await page.getByText("Local archive opened").waitFor();
        const truncated = variant === "truncated";
        await page.getByText(truncated ? "5 images · 2 missing" : "7 images · 0 missing").waitFor();
        const images = page.locator(".archive-frames").getByRole("img");
        assert.equal(await images.count(), truncated ? 5 : 7);
        await images.evaluateAll(nodes => Promise.all(nodes.map(img => img.decode())));
        const replayImage = page.getByRole("region", { name: "Synchronized replay" }).getByRole("img");
        await replayImage.waitFor();
        assert.equal(await replayImage.count(), 1);
        await replayImage.evaluate(img => img.decode());
        assert.equal(await page.getByText("Frame unavailable", { exact: true }).count(), truncated ? 2 : 0);
      } finally {
        await browser.close();
      }
    });
  }
}
