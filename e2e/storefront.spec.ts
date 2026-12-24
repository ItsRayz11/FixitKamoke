import { expect, test } from "@playwright/test";

test.beforeAll(async ({ request }) => {
  expect((await request.post("/api/dev/seed")).ok()).toBeTruthy();
});

test("the homepage says what Fixit sells in a line, offers two clear actions and shows only real sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("main")).toContainText("Phone accessories and repairs in Kamoki");
  await expect(page.getByRole("link", { name: "Shop accessories" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Get a repair quote" }).first()).toBeVisible();

  // The offer comes from a genuinely discounted product; its % is calculated from the two prices, never typed in.
  const offer = page.getByRole("region", { name: "On offer" });
  await expect(offer).toBeVisible();
  const prices = (await offer.getByTestId("offer-price").innerText()).match(/Rs\. [\d,]+/g)!.map((t) => Number(t.replace(/\D/g, "")));
  const pct = Math.round(((prices[1] - prices[0]) / prices[1]) * 100);
  await expect(offer.getByTestId("percent-off")).toHaveText(`−${pct}%`);

  // The page only states things the shop really does. No invented guarantees or reviews.
  await expect(page.getByRole("main")).toContainText("Repairs quoted before any work");
  await expect(page.getByRole("main")).not.toContainText(/authentic|100%|guarantee|#1|best/i);

  // Category tiles have an icon each.
  const tiles = page.getByRole("region", { name: "Shop by kind" }).getByRole("link");
  expect(await tiles.count()).toBeGreaterThan(0);
  expect(await page.getByRole("region", { name: "Shop by kind" }).locator("svg").count()).toBeGreaterThanOrEqual(await tiles.count());
});

test("quick view shows the real price and stock and adds to the cart without leaving the page", async ({ page }) => {
  await page.goto("/shop?q=usb-c");
  const card = page.getByRole("article").filter({ hasText: "DEMO USB-C Cable 1m" });
  await expect(card.getByTestId("percent-off")).toContainText("25%");
  await card.getByRole("button", { name: /Quick view/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Rs. 450");
  await expect(dialog).toContainText("Rs. 600"); // the original price, shown only because the discount is real
  await dialog.getByRole("button", { name: "Add to cart" }).click();
  // The button becomes − 1 +, and the keyboard focus moves onto it.
  const stepper = dialog.getByRole("group", { name: /in your cart/ });
  await expect(stepper).toContainText("1 in cart");
  await expect(stepper.getByRole("button", { name: /Add one more/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/shop/);
  await page.goto("/cart");
  await expect(page.getByText("DEMO USB-C Cable 1m")).toBeVisible();
});

test("a product with finishes sends quick view to the page to choose one, and sold-out items cannot be added", async ({ page }) => {
  await page.goto("/shop?q=braided");
  await page.getByRole("article").filter({ hasText: "DEMO Braided Cable 2m" }).getByRole("button", { name: /Quick view/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("link", { name: "Choose a finish" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Add to cart" })).toHaveCount(0);
  await page.keyboard.press("Escape");

  await page.goto("/shop?q=protector");
  await page.getByRole("article").filter({ hasText: "DEMO Tempered Glass Protector" }).getByRole("button", { name: /Quick view/ }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Out of stock" })).toBeDisabled();
});

test("the product photo can be zoomed with a button, which works for touch and keyboard, and closes with Escape", async ({ page }) => {
  await page.goto("/product/demo-stand-silver"); // a demo product that has a photo
  await page.getByRole("button", { name: "Zoom photo" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Zoom photo" })).toBeFocused(); // focus returns to where the user was
});
