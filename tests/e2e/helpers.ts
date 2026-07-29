import { expect, type Page } from "@playwright/test";

export async function waitForApp(page: Page) {
  await page
    .locator('[data-testid="hydration-status"][data-hydrated="true"]')
    .waitFor({ state: "attached" });
}

export async function chooseMatchingContext(page: Page, minutes = "90") {
  await waitForApp(page);
  await clickChoice(page, "ageBand-4_6");
  await clickChoice(page, `availableMinutes-${minutes}`);
  await clickChoice(page, "setting-outdoor");
  await clickChoice(page, "maxBudgetEur-0");
  await clickChoice(page, "childEnergy-low");
  await clickChoice(page, "caregiverEnergy-low");
}

async function clickChoice(page: Page, inputId: string) {
  await page.locator(`label[for="${inputId}"]`).click();
}

export async function assertNoPageOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))).toEqual(expect.objectContaining({
    scrollWidth: await page.evaluate(() => document.documentElement.clientWidth),
  }));
}
