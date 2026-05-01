import { expect, test } from "@playwright/test";

test("support engineer reviews evidence and customer-safe report", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Incidents" })).toBeVisible();
  await page.getByRole("button", { name: /Northfield Animal Hospital/ }).click();
  await expect(page.getByRole("heading", { name: "Persistent upstream server errors" })).toBeVisible();
  await page.getByRole("button", { name: "Customer update" }).click();
  await expect(page.locator(".reports pre")).toContainText("No action is required from clinic staff");
  await expect(page.locator(".reports pre")).not.toContainText("req_");
});
