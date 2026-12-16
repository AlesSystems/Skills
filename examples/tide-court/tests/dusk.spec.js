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
  const invite = page.getByRole("link", { name: "Arrange a visit", includeHidden: true });
  const visit = page.getByRole("link", { name: "Visit", exact: true });
  await scrollTo(page, 89.99);
  await expect(invite).toBeHidden();
  await scrollTo(page, 90);
  await expect(invite).toBeVisible();
  await scrollTo(page, 96);
  await invite.focus();
  await scrollTo(page, 90);
  await expect(invite).toBeFocused();
  await scrollTo(page, 89.99);
  await expect(invite).toBeHidden();
  await expect(visit).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#visit")).toBeFocused();
  await expect(page.locator("#visit")).toBeInViewport();
});
