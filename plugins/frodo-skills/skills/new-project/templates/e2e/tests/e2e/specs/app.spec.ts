import { expect, test } from "@playwright/test";

test("the interface opens", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "%%title%%" })).toBeVisible();
  await expect(page.getByLabel("Name")).toBeVisible();
});
