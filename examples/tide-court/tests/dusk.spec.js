import { expect, test } from "@playwright/test";

async function scrollTo(page, progress) {
  const offset = Math.round((progress - 32) * 100);
  await page.evaluate(top => window.scrollTo({ top, behavior: "instant" }), offset);
  await expect(page.locator("#progress")).toHaveText(`${Math.floor(progress)}%`);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(offset);
}

async function measureScene(page, fault = false) {
  await page.addInitScript(() => window.addEventListener("tide-pose", event => {
    window.lastPose = event.detail;
  }));
  await page.goto(fault ? "/?fault=persistent&measure=pose" : "/?measure=pose");
}

async function sampleAt(page, progress) {
  const handle = await page.waitForFunction(
    value => window.lastPose?.progress === value && window.lastPose, progress
  );
  return handle.jsonValue();
}

function captureScene(page) {
  return page.locator("#scene").screenshot({
    style: "header, .controls, .chapter-caption, #arrange-visit, .stage::before { visibility: hidden }",
  });
}

test("the invitation follows native progress and returns focus to Visit", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#scene")).toBeVisible();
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
  await measureScene(page);
  await expect(page.locator("#scene")).toBeVisible();
  const pose = async progress => {
    const { world, projection } = await sampleAt(page, progress);
    return { world, projection };
  };

  await scrollTo(page, 82);
  const firstPose = await pose(82);
  await expect(page.locator("#arrange-visit")).toBeHidden();
  await expect(page.getByText("At dusk", { exact: true })).toBeVisible();
  expect((await sampleAt(page, 82)).skyMix).toBeGreaterThan(0);
  await scrollTo(page, 76);
  expect(await pose(76)).toEqual(firstPose);
  await scrollTo(page, 82);
  const forward = await captureScene(page);
  await scrollTo(page, 96);
  expect(await pose(96)).toEqual(firstPose);
  expect((await captureScene(page)).equals(forward)).toBe(false);
  await scrollTo(page, 82);
  expect(await pose(82)).toEqual(firstPose);
  expect((await captureScene(page)).equals(forward)).toBe(true);
  await expect(page.locator("#arrange-visit")).toBeHidden();
});

test("returning from dusk restores the drawing caption and interior view", async ({ page }) => {
  await page.goto("/");
  const scene = page.locator("#scene");
  await expect(scene).toBeVisible();
  const caption = page.getByText("The drawing table", { exact: true });
  await scrollTo(page, 64);
  await expect(caption).toBeVisible();
  const firstView = await captureScene(page);
  await scrollTo(page, 82);
  await expect(caption).toBeHidden();
  await scrollTo(page, 64);
  await expect(caption).toBeVisible();
  expect((await captureScene(page)).equals(firstView)).toBe(true);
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
  await measureScene(page, true);
  const invite = page.locator("#arrange-visit");
  const lighting = async progress => {
    const { lampIntensity, skyMix } = await sampleAt(page, progress);
    return { lampIntensity, skyMix };
  };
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

test("dusk links and captions clear controls in a short landscape viewport", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const [progress, selector] of [[64, "#drawing-caption"], [82, "#dusk-caption"], [96, "#arrange-visit"]]) {
    await scrollTo(page, progress);
    const overlay = page.locator(selector);
    await expect(overlay).toBeInViewport();
    const [content, controls] = await Promise.all([
      overlay.boundingBox(),
      page.locator(".controls").boundingBox(),
    ]);
    expect(content.y + content.height).toBeLessThan(controls.y);
  }
  await page.getByRole("link", { name: "Arrange a visit" }).click();
  await expect(page.locator("#visit")).toBeFocused();
});
