import { expect, test } from "@playwright/test";

async function scrollTo(page, offset, progress) {
  await page.evaluate((position) => window.scrollTo({ top: position, behavior: "instant" }), offset);
  await expect(page.locator("#progress")).toHaveText(progress);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(offset);
}

test("the entrance holds the same view at the same native scroll offset", async ({ page }) => {
  await page.goto("/");
  const scene = page.locator("#scene");
  await expect(scene).toBeVisible();
  await expect(page.locator("#title")).toBeVisible();
  // Compare only the rendered geometry. A locator screenshot would otherwise
  // include composited HTML text, where glyph edges can vary by one RGB level.
  const capture = () => scene.screenshot({ style: "header, .controls, .stage::before { visibility: hidden }" });
  await scrollTo(page, 400, "36%");
  await expect(page.locator("#title")).toBeHidden();
  const approach = await capture();
  await scrollTo(page, 800, "40%");
  const forward = await capture();
  expect(forward.equals(approach)).toBe(false);
  await scrollTo(page, 400, "36%");
  await scrollTo(page, 1200, "44%");
  expect((await capture()).equals(forward)).toBe(false);
  await scrollTo(page, 800, "40%");
  const arrival = Date.now();
  for (const delay of [0, 1000, 5000]) {
    await new Promise(resolve => setTimeout(resolve, Math.max(0, arrival + delay - Date.now())));
    expect((await capture()).equals(forward), `return at +${delay}ms`).toBe(true);
    await expect(page.locator("#title")).toBeHidden();
    await expect(page.getByRole("link", { name: "Visit", exact: true })).toBeInViewport();
    await expect(page.getByRole("link", { name: "Skip to project" })).toBeInViewport();
  }
});

test("keyboard and touch visitors can reach project and visit details", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const projectLink = page.getByRole("link", { name: "Skip to project" });
  const visitLink = page.getByRole("link", { name: "Visit", exact: true });

  if (isMobile) {
    await projectLink.tap();
    await expect(page.locator("#project")).toBeFocused();
    await page.getByRole("link", { name: /Return to the entrance/ }).tap();
    await visitLink.tap();
  } else {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(projectLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#project")).toBeFocused();
    await page.keyboard.press("Tab");
    const returnLink = page.getByRole("link", { name: /Return to the entrance/ });
    await expect(returnLink).toBeFocused();
    await page.keyboard.press("Enter");
    await visitLink.focus();
    await page.keyboard.press("Enter");
  }

  await expect(page.locator("#visit")).toBeFocused();
  await expect(page.locator("#visit")).toBeInViewport();
});

test("reduced motion follows preference changes at the current position", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const still = page.locator("#still");
  const scene = page.locator("#scene");
  await expect(still).toBeVisible();
  await still.evaluate(image => image.decode());
  await expect(scene).toBeHidden();
  await scrollTo(page, 800, "40%");

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(scene).toBeVisible();
  await expect(still).toBeHidden();
  await expect(page.locator("#progress")).toHaveText("40%");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(still).toBeVisible();
  await expect(scene).toBeHidden();
  await expect(page.locator("#progress")).toHaveText("40%");
});

test("retry restores the 3D entrance at the current offset after a blocked scene module", async ({ page }) => {
  await page.route((url) => url.pathname === "/src/scene.js", (route) => route.abort(), { times: 1 });
  await page.goto("/");
  const retry = page.getByRole("button", { name: /retry/i });
  await expect(retry).toBeVisible();
  await expect(page.locator("#still")).toBeVisible();
  await expect(page.getByRole("link", { name: "Visit", exact: true })).toBeVisible();
  await scrollTo(page, 800, "40%");
  await retry.click();
  await expect(page.locator("#scene")).toBeVisible();
  await expect(page.locator("#still")).toBeHidden();
  await expect(page.locator("#progress")).toHaveText("40%");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(800);
});

test("retry recovers the current view after the WebGL context is lost", async ({ page }) => {
  await page.goto("/");
  const scene = page.locator("#scene");
  await expect(scene).toBeVisible();
  await scrollTo(page, 800, "40%");
  await scene.evaluate((canvas) => {
    canvas.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext();
  });

  const retry = page.getByRole("button", { name: /retry/i });
  await expect(retry).toBeVisible();
  await expect(page.locator("#still")).toBeVisible();
  await retry.click();
  await expect(scene).toBeVisible();
  await expect(page.locator("#still")).toBeHidden();
  await expect(page.locator("#progress")).toHaveText("40%");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(800);
});

test("the entrance controls move the same native scroll position", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const advance = page.getByRole("button", { name: "Scroll to enter" });

  if (isMobile) {
    await advance.tap();
  } else {
    await advance.focus();
    await page.keyboard.press("Space");
  }
  await expect(page.locator("#progress")).toHaveText("36%");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(400);

  const rail = page.getByRole("slider", { name: "Journey position" });
  await rail.focus();
  await page.keyboard.press("End");
  await expect(page.locator("#progress")).toHaveText("100%");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(6800);

  await page.getByRole("button", { name: "Return to start" }).click();
  await expect(page.locator("#progress")).toHaveText("32%");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("a failed still offers recovery without starting 3D in reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(/\/entrance(?:-portrait)?\.jpg(?:\?.*)?$/, (route) => route.abort(), { times: 1 });
  await page.goto("/");
  const description = page.getByText("The deep plaster threshold frames a drawing table overlooking the coast.", { exact: true });
  await expect(description).toBeVisible();
  await scrollTo(page, 800, "40%");
  await page.getByRole("button", { name: "Retry still" }).click();
  await expect.poll(() => page.locator("#still").evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator("#still")).toBeVisible();
  await expect(description).toBeHidden();
  await expect(page.locator("#scene")).toBeHidden();
  await expect(page.locator("#progress")).toHaveText("40%");
});

test("a failed still remains recoverable while 3D loads and after it fails", async ({ page }) => {
  let releaseScene;
  const sceneHeld = new Promise((resolve) => { releaseScene = resolve; });
  await page.route((url) => url.pathname === "/src/scene.js", async (route) => {
    await sceneHeld;
    await route.abort();
  }, { times: 1 });
  await page.route(/\/entrance(?:-portrait)?\.jpg(?:\?.*)?$/, (route) => route.abort(), { times: 1 });
  await page.goto("/", { waitUntil: "commit" });

  try {
    await expect(page.getByText("The deep plaster threshold frames a drawing table overlooking the coast.", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry still" })).toBeVisible();
  } finally {
    releaseScene();
  }

  await scrollTo(page, 800, "40%");
  await page.getByRole("button", { name: "Retry 3D" }).click();
  await expect(page.locator("#scene")).toBeVisible();
  await expect(page.locator("#still")).toBeHidden();
  await expect(page.locator("#progress")).toHaveText("40%");
});
