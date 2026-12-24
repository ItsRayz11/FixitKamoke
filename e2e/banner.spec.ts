import { expect, test } from "@playwright/test";

test.beforeAll(async ({ request }) => { expect((await request.post("/api/dev/seed")).ok()).toBeTruthy(); });

const current = "button[aria-current=true]";

test("the banner moves on by itself, can be paused, and stops once someone picks a slide", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("region", { name: "What we sell and repair" });
  const first = await banner.locator(current).getAttribute("aria-label");
  await expect(banner.locator(current)).not.toHaveAttribute("aria-label", first!, { timeout: 15_000 });
  await banner.getByRole("button", { name: "Pause the banner" }).click();
  await expect(banner.getByRole("button", { name: "Play the banner" })).toBeVisible();
  await banner.getByRole("button", { name: "Show Phone repair" }).click();
  await expect(banner.getByRole("group")).toHaveCount(1); // the other slides are hidden from assistive tech
  await expect(banner.getByRole("link", { name: "Start a repair" })).toHaveAttribute("href", "/repairs");
});

test("with reduced motion the banner never moves on its own", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  const banner = page.getByRole("region", { name: "What we sell and repair" });
  const first = await banner.locator(current).getAttribute("aria-label");
  await expect(banner.getByRole("button", { name: /the banner/ })).toHaveCount(0);
  await page.waitForTimeout(7500);
  await expect(banner.locator(current)).toHaveAttribute("aria-label", first!);
  await ctx.close();
});

test("a fault picked on the home page is already chosen in the repair form and is enough to send it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Cracked screen" }).click();
  await expect(page).toHaveURL(/fault=screen/);
  await expect(page.getByRole("button", { name: "Cracked screen" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Battery drains fast" }).click();
  await page.getByLabel("Phone brand").fill("Samsung");
  await page.getByLabel("Phone model").fill("Galaxy A54");
  await page.getByLabel("Your name").fill("Test Person");
  await page.getByLabel("Mobile number").fill("03001234567");
  await page.getByRole("button", { name: "Send repair request" }).click();
  await expect(page).toHaveURL(/\/repairs\/status\//);
  await expect(page.getByRole("main")).toContainText("Cracked screen, Battery drains fast");
});

test("the banner holds while a link in it has keyboard focus, even when the mouse leaves", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("region", { name: "What we sell and repair" });
  await page.waitForLoadState("networkidle");
  await banner.hover();
  await page.keyboard.press("Tab");
  for (let i = 0; i < 25 && !(await banner.locator("a:focus").count()); i++) await page.keyboard.press("Tab");
  const first = await banner.locator(current).getAttribute("aria-label");
  await page.mouse.move(5, 5);
  await page.waitForTimeout(7500);
  await expect(banner.locator(current)).toHaveAttribute("aria-label", first!);
  await expect(banner.locator("a:focus")).toHaveCount(1);
});

test("the on-sale list shows only reduced products, and the filter stays ticked", async ({ page }) => {
  await page.goto("/shop?sale=1&stock=1");
  const cards = page.getByRole("region", { name: "Products" }).locator("article");
  const n = await cards.count();
  expect(n).toBeGreaterThan(0);
  await expect(cards.filter({ hasText: "Original price" })).toHaveCount(n);
  await expect(page.locator("aside").getByLabel("On sale only")).toBeChecked();
});
