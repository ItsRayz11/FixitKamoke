import { expect, test, type Page } from "@playwright/test";

test.beforeAll(async ({ request }) => {
  expect((await request.post("/api/dev/seed")).ok()).toBeTruthy();
});

const CABLE = "/product/demo-usb-c-cable"; // Rs. 450 on sale from Rs. 600
const sheet = (page: Page) => page.getByRole("dialog", { name: "Your cart" });
const addCable = async (page: Page) => {
  await page.goto(CABLE);
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await expect(page.getByTestId("cart-count")).toHaveText("1");
};

test("the cart button opens the cart over the page, and closing gives the focus back", async ({ page }) => {
  await addCable(page);
  await page.locator("#header-cart").click();
  await expect(sheet(page).getByTestId("cart-line")).toHaveCount(1);
  await expect(page.getByTestId("sheet-subtotal")).toHaveText("Rs. 450");
  await expect(page).toHaveURL(new RegExp(`${CABLE}$`));
  const box = (await sheet(page).boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height + 1);
  await page.keyboard.press("Escape");
  await expect(sheet(page)).toBeHidden();
  await expect(page.locator("#header-cart")).toBeFocused();
});

test("fast taps on + are all counted, and the total follows at once", async ({ page }) => {
  await addCable(page);
  await page.locator("#header-cart").click();
  const plus = sheet(page).getByRole("button", { name: "Increase quantity" });
  await expect(plus).toBeVisible();
  await plus.evaluate((b: HTMLElement) => { b.click(); b.click(); b.click(); });
  await expect(page.getByTestId("cart-count")).toHaveText("4");
  await expect(page.getByTestId("sheet-subtotal")).toHaveText("Rs. 1,800");
});

test("removing the last item empties the sheet; its links lead on and close it", async ({ page }) => {
  await addCable(page);
  await page.locator("#header-cart").click();
  await sheet(page).getByRole("button", { name: "Remove", exact: true }).click();
  await expect(sheet(page)).toContainText("Your cart is empty.");
  await sheet(page).getByRole("link", { name: "Browse the shop" }).click();
  await expect(page).toHaveURL(/\/shop$/);
  await expect(sheet(page)).toBeHidden();
});

test("the sheet leads to the full cart and to checkout, and does not come back with the back button", async ({ page }) => {
  await addCable(page);
  await page.locator("#header-cart").click();
  await sheet(page).getByRole("link", { name: "See full cart" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(sheet(page)).toBeHidden();
  await page.locator("#header-cart").click(); // already here: no sheet over the cart page
  await expect(sheet(page)).toBeHidden();
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`${CABLE}$`));
  await expect(sheet(page)).toBeHidden();
});

test("more than the stock blocks checkout in the sheet until it is put right", async ({ page }) => {
  await addCable(page);
  await page.evaluate(() => { const k = "fixit.cart.v1"; const c = JSON.parse(localStorage.getItem(k)!); c[0].quantity = 50; localStorage.setItem(k, JSON.stringify(c)); });
  await page.reload();
  await page.locator("#header-cart").click();
  await expect(sheet(page).getByText(/Only \d+ available/)).toBeVisible();
  await expect(sheet(page).getByRole("link", { name: "Checkout" })).toHaveCount(0);
  await sheet(page).getByRole("button", { name: "Decrease quantity" }).click(); // straight down to what there is
  await expect(sheet(page).getByRole("link", { name: "Checkout" })).toBeVisible();
  await expect(sheet(page).getByRole("button", { name: "Increase quantity" })).toBeDisabled();
});

test("on a product card the add button becomes − 1 + and back", async ({ page }) => {
  await page.goto("/shop?q=usb-c");
  const card = page.getByRole("article").filter({ hasText: "DEMO USB-C Cable 1m" });
  await card.hover();
  await card.getByRole("button", { name: "Add to cart" }).click();
  const stepper = card.getByRole("group", { name: /in your cart/ });
  await stepper.getByRole("button", { name: /Add one more/ }).click();
  await expect(stepper).toContainText("2 in cart");
  await expect(page.getByTestId("cart-count")).toHaveText("2");
  await stepper.getByRole("button", { name: /Remove one/ }).click();
  await expect(page.getByText(/^Added “/)).toBeVisible();
  await stepper.getByRole("button", { name: /Remove from cart/ }).click();
  await expect(page.getByText(/^Added “/)).toBeHidden(); // it is not in the cart any more
  await expect(card.getByRole("button", { name: "Add to cart" })).toBeFocused();
  await expect(page.getByTestId("cart-count")).toHaveText("0");
});

test("search and menu are closed for good once the page changes", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone controls");
  await page.goto("/contact");
  await page.getByRole("button", { name: "Search products" }).click();
  await expect(page.locator("#m-search")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Search products" })).toBeFocused();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Shop", exact: true }).click();
  await expect(page).toHaveURL(/\/shop$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a placed order draws its tick and waits for our confirmation", async ({ page }) => {
  await addCable(page);
  await page.goto("/checkout");
  await page.getByLabel("Full name").fill("Tick Person");
  await page.getByLabel("Mobile number").fill("0305 7776665");
  await page.getByLabel("City").fill("Kamoki");
  await page.getByLabel("Complete delivery address").fill("House 5, Some Street");
  await page.getByLabel(/I have read/).check();
  await page.getByRole("button", { name: "Place order" }).click();
  await page.waitForURL(/\/order\/FX-/);
  await expect(page.getByTestId("order-tick")).toBeVisible();
  await expect(page.getByTestId("order-head-status")).toHaveText("Waiting for our confirmation");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you, Tick. Your order is received.");
});

test("on a phone held sideways the items stay reachable, and checkout waits for the prices", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await addCable(page);
  let answer = () => {};
  const held = new Promise<void>((r) => { answer = r; });
  await page.route("**/*", async (r) => { if (r.request().method() === "POST" && r.request().headers()["next-action"]) await held; await r.continue(); });
  await page.locator("#header-cart").click();
  await expect(sheet(page).getByRole("button", { name: "Checking prices" })).toBeDisabled();
  answer();
  await expect(sheet(page).getByRole("link", { name: "Checkout" })).toBeVisible();
  const line = (await sheet(page).getByTestId("cart-line").boundingBox())!;
  const foot = (await page.getByTestId("sheet-subtotal").boundingBox())!;
  expect(foot.y).toBeGreaterThan(line.y + line.height - 1); // the whole row shows above the foot
});
