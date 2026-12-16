import { expect, test } from "@playwright/test";

async function scrollTo(page, progress) {
  const offset = Math.round((progress - 32) * 100);
  await page.evaluate(top => window.scrollTo({ top, behavior: "instant" }), offset);
  await expect(page.locator("#progress")).toHaveText(`${Math.floor(progress)}%`);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(offset);
}

test("the invitation follows native progress and returns focus to Visit", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const invite = page.locator("#arrange-visit");
  const visit = page.getByRole("link", { name: "Visit", exact: true });
  await scrollTo(page, 89.99);
  await expect(invite).toBeHidden();
  await scrollTo(page, 90);
  await expect(invite).toBeVisible();
  await scrollTo(page, 90.01);
  await expect(invite).toBeVisible();
  await scrollTo(page, 96);
  await invite.focus();
  await scrollTo(page, 90.01);
  await expect(invite).toBeFocused();
  await scrollTo(page, 90);
  await expect(invite).toBeFocused();
  await scrollTo(page, 89.99);
  await expect(invite).toBeHidden();
  await expect(visit).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#visit")).toBeFocused();
  await expect(page.locator("#visit")).toBeInViewport();
});

test("dusk changes the light while the fixed view returns to its earlier appearance", async ({ page }) => {
  await page.addInitScript(() => window.addEventListener("tide-pose", event => {
    window.lastPose = event.detail;
  }));
  await page.goto("/?measure=pose");
  const scene = page.locator("#scene");
  await expect(scene).toBeVisible();
  const capture = () => scene.screenshot({
    style: "header, .controls, .chapter-caption, #arrange-visit, .stage::before { visibility: hidden }",
  });
  const pose = progress => page.waitForFunction(value => window.lastPose?.progress === value && window.lastPose, progress)
    .then(handle => handle.jsonValue())
    .then(({ world, projection }) => ({ world, projection }));

  await scrollTo(page, 82);
  const firstPose = await pose(82);
  const forward = await capture();
  await scrollTo(page, 96);
  expect(await pose(96)).toEqual(firstPose);
  expect((await capture()).equals(forward)).toBe(false);
  await scrollTo(page, 82);
  expect(await pose(82)).toEqual(firstPose);
  expect((await capture()).equals(forward)).toBe(true);
  await expect(page.locator("#arrange-visit")).toBeHidden();
});

test("returning from dusk restores the drawing caption and interior view", async ({ page }) => {
  await page.goto("/");
  const scene = page.locator("#scene");
  await expect(scene).toBeVisible();
  const caption = page.getByText("The drawing table", { exact: true });
  const capture = () => scene.screenshot({
    style: "header, .controls, .chapter-caption, #arrange-visit, .stage::before { visibility: hidden }",
  });
  await scrollTo(page, 64);
  await expect(caption).toBeVisible();
  const firstView = await capture();
  await scrollTo(page, 82);
  await expect(caption).toBeHidden();
  await scrollTo(page, 64);
  await expect(caption).toBeVisible();
  expect((await capture()).equals(firstView)).toBe(true);
});

test("reduced motion restores the dusk still after a failed image at the current chapter", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(/\/dusk(?:-portrait)?\.jpg$/, route => route.abort());
  await page.goto("/");
  const still = page.locator("#still");
  await scrollTo(page, 64);
  await expect.poll(() => still.evaluate(image => image.currentSrc)).toMatch(/\/interior(?:-portrait)?\.jpg$/);
  await still.evaluate(image => image.decode());
  await scrollTo(page, 96);
  const retry = page.getByRole("button", { name: "Retry still" });
  await expect(retry).toBeVisible();
  await expect(page.locator("#arrange-visit")).toBeVisible();
  await retry.click();
  await expect(still).toBeVisible();
  await expect.poll(() => still.evaluate(image => image.currentSrc)).toMatch(/\/dusk(?:-portrait)?\.jpg\?retry=1$/);
  await still.evaluate(image => image.decode());
  await expect(retry).toBeHidden();
  await expect(page.locator("#progress")).toHaveText("96%");
  await expect(page.locator("#scene")).toBeHidden();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("#scene")).toBeVisible();
  await expect(page.locator("#progress")).toHaveText("96%");
});

test("the explicit persistent fault retains late dusk and the invitation on return", async ({ page }) => {
  await page.addInitScript(() => window.addEventListener("tide-pose", event => {
    window.lastPose = event.detail;
  }));
  await page.goto("/?fault=persistent&measure=pose");
  const invite = page.locator("#arrange-visit");
  const lighting = progress => page.waitForFunction(value => window.lastPose?.progress === value && window.lastPose, progress)
    .then(handle => handle.jsonValue())
    .then(({ lampIntensity, skyMix }) => ({ lampIntensity, skyMix }));
  await scrollTo(page, 82);
  await expect(invite).toBeHidden();
  const first = await lighting(82);
  await scrollTo(page, 96);
  const late = await lighting(96);
  expect(late.lampIntensity).toBeGreaterThan(first.lampIntensity);
  expect(late.skyMix).toBeGreaterThan(first.skyMix);
  await scrollTo(page, 82);
  await expect(invite).toBeVisible();
  expect(await lighting(82)).toEqual(late);
});
