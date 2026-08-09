import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { assertNoPageOverflow, chooseMatchingContext, waitForApp } from "./helpers";

test("completes the curated core flow at the configured viewport", async ({ page }) => {
  // The full flow includes navigation, a multi-step activity and an actual ICS
  // download. On the desktop viewport that can exceed Playwright's generic
  // 30-second budget under a single-worker suite without indicating a defect.
  test.setTimeout(45_000);
  await page.goto("/");
  await waitForApp(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Mehr zusammen erleben");
  await assertNoPageOverflow(page);

  await page.getByRole("link", { name: "Idee für jetzt" }).click();
  await chooseMatchingContext(page);
  await page.getByRole("button", { name: "Bis zu 3 Ideen zeigen" }).click();

  await expect(page).toHaveURL(/\/ideen\?/);
  await expect(page.getByText("3 geprüfte Ideen gefunden")).toBeVisible();
  await expect(page.getByText("Passt jetzt am besten")).toBeVisible();
  await assertNoPageOverflow(page);

  await page.getByRole("link", { name: /starten/ }).first().click();
  await expect(page.getByRole("heading", { name: "Wichtig für die Sicherheit" })).toBeVisible();
  await page.getByRole("button", { name: "Aktivität starten" }).click();
  await expect(page.getByRole("progressbar", { name: "Fortschritt" })).toBeVisible();

  await page.getByRole("button", { name: "Ruhiger" }).click();
  await expect(page.getByText("Plan B: Ruhiger")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Wichtig für die Sicherheit" })).toBeVisible();
  const activePlanTitle = await page.locator('[data-testid="activity-experience"] h1').textContent();

  for (let index = 0; index < 12; index += 1) {
    const finish = page.getByRole("button", { name: "Sanft abschließen" });
    if (await finish.isVisible().catch(() => false)) {
      await finish.click();
      break;
    }
    await page.getByRole("button", { name: "Weiter" }).click();
  }

  await expect(page.getByRole("heading", { name: "Wie hat es heute gepasst?" })).toBeVisible();
  await page.getByRole("button", { name: "Gut", exact: true }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Kalenderdatei herunterladen/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.ics$/);
  const downloadPath = await download.path();
  expect(downloadPath).not.toBeNull();
  const calendarFile = await readFile(downloadPath!, "utf8");
  expect(calendarFile).toContain(`SUMMARY:${activePlanTitle}`);
  await assertNoPageOverflow(page);
});

test("returns an explicit safe no-match instead of relaxing hard gates", async ({ page }) => {
  // Retain safe handling for old/shared canonical URLs without reintroducing
  // an unsupported 10-minute choice in the form.
  await page.goto(
    "/ideen?ageBand=4_6&availableMinutes=10&setting=outdoor&childEnergy=low&caregiverEnergy=low&maxBudgetEur=0&seed=2026-08-09"
  );

  await expect(page.getByRole("heading", { name: /keine geprüfte Idee/ })).toBeVisible();
  await expect(page.getByText(/lockern Alter, Sicherheit oder Ausschlüsse nicht automatisch/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Minuten auswählen/ })).toHaveCount(1);
});
