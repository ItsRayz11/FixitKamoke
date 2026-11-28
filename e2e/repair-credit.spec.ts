import { expect, test, type Page } from "@playwright/test";
import { ensureOwnerLogin } from "./helpers";

/** Pay first; credit (udhaar) only as an approved exception; the repair page and the Credit page always agree. */
async function save(page: Page, status: string, price?: string) {
  await page.getByLabel("Status").selectOption({ label: status });
  if (price) await page.getByLabel("Price (Rs.)").fill(price);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Repair request updated.")).toBeVisible();
}

test("a repair is handed over only when paid, or on credit approved by the owner, and both pages agree", async ({ page }) => {
  await page.goto("/repairs");
  await page.getByLabel("Phone brand").fill("Infinix");
  await page.getByLabel("Phone model").fill("Hot 30");
  await page.getByLabel("Describe the problem").fill("Battery drains in two hours, needs replacing");
  await page.getByLabel("Your name").fill("Credit Customer");
  await page.getByLabel("Mobile number").fill("0300 4445556");
  await page.getByRole("button", { name: "Send repair request" }).click();
  await page.waitForURL(/\/repairs\/status\/RP-/);
  const ref = (await page.getByTestId("repair-reference").textContent())!;

  await ensureOwnerLogin(page);
  await page.goto(`/admin/repairs?q=${ref}`);
  await page.getByRole("link", { name: ref }).click();
  await page.waitForURL(/\/admin\/repairs\/[0-9a-f-]{36}/);
  const repairUrl = page.url();
  await save(page, "Being reviewed by our team");
  await save(page, "Estimate shared with you", "3000");
  await save(page, "Booked in", "3000");
  await save(page, "Repair in progress", "3000");
  await save(page, "Ready for collection", "3000");

  // Pay first: handing over with money owed is refused in plain words.
  await page.getByLabel("Status").selectOption({ label: "Completed" });
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("The customer still owes Rs. 3,000.")).toBeVisible();

  // Part paid by SadaPay into the bank account; the method and the account are both kept.
  const money = page.getByRole("region", { name: "Money, parts and payments" });
  await money.getByLabel("Customer paid (Rs.)").fill("1000");
  await money.getByLabel("Paid by").selectOption({ label: "SadaPay" });
  await money.getByLabel("Into").selectOption({ label: "Bank account" });
  await money.getByRole("button", { name: "Record payment" }).click();
  await expect(page.getByText("Payment recorded.")).toBeVisible();
  await expect(page.getByTestId("repair-payments")).toContainText("Rs. 1,000");
  await expect(page.getByTestId("repair-payments")).toContainText("by SadaPay into Bank account");
  await expect(page.getByTestId("repair-balance")).toContainText("Rs. 2,000 still to pay");

  // The rest goes on credit, approved by the owner, with a pay-by date.
  const credit = page.getByTestId("credit-form");
  await expect(credit).toContainText("at most 30 days away");
  await credit.getByRole("button", { name: "Hand over on credit" }).click();
  await expect(page.getByText("Handed over on credit.")).toBeVisible();
  await expect(page.getByTestId("repair-credit")).toContainText("Rs. 2,000 left");
  await expect(page.getByTestId("credit-form")).toHaveCount(0); // handed over: no second credit

  // The Credit page lists it under the repair and takes the rest, by HBL.
  await page.goto("/admin/finance/credit");
  const row = page.getByRole("row").filter({ has: page.getByRole("link", { name: `Repair ${ref}` }) });
  await expect(row).toContainText("Rs. 2,000");
  await row.getByLabel("How Credit Customer paid").selectOption({ label: "HBL" });
  await row.getByRole("button", { name: "Received" }).click();
  await expect(page.getByText("Payment recorded.")).toBeVisible();
  await expect(page.getByRole("link", { name: `Repair ${ref}` })).toHaveCount(0); // settled: no longer open

  // ...and the repair page shows the same payment and that it is settled.
  await page.goto(repairUrl);
  await expect(page.getByTestId("repair-credit")).toContainText("Paid back in full");
  await expect(page.getByTestId("repair-payments")).toContainText("by HBL");
  await expect(page.getByTestId("repair-balance")).toContainText("fully paid");
});
