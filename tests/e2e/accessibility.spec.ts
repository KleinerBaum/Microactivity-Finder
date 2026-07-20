import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { chooseMatchingContext, waitForApp } from "./helpers";

async function expectNoAxeViolations(page: Page) {
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations).toEqual([]);
}

test("representative core states have no detectable axe violations", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);
  await expectNoAxeViolations(page);

  await page.goto("/entdecken");
  await waitForApp(page);
  await expectNoAxeViolations(page);
  await chooseMatchingContext(page);
  await page.getByRole("button", { name: "Bis zu 3 Ideen zeigen" }).click();
  await expect(page.getByText("3 geprüfte Ideen gefunden")).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole("link", { name: /starten/ }).first().click();
  await expect(page.getByRole("heading", { name: "Wichtig für die Sicherheit" })).toBeVisible();
  await expectNoAxeViolations(page);
});
