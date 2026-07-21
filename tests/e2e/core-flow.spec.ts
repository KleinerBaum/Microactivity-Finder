import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, chooseMatchingContext, waitForApp } from "./helpers";

test("completes the curated core flow at the configured viewport", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("gemeinsamer Moment");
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
  await assertNoPageOverflow(page);
});

test("carries the quick start into the full safety context without inventing energy", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);

  await page.getByRole("radio", { name: "2–3 Jahre" }).check();
  await page.getByLabel("Zeit").selectOption("30");
  await page.getByRole("radio", { name: "Draußen" }).check();
  await page.getByRole("button", { name: /Auswahl fortsetzen/ }).click();

  await expect(page).toHaveURL(/\/entdecken\?.*ageBand=2_3/);
  await expect(page.getByRole("radio", { name: "2–3 Jahre" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "30 Minuten" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Draußen" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Ausgeglichen" })).toHaveCount(2);
  await expect(page.locator('input[name="childEnergy"]:checked')).toHaveCount(0);
  await expect(page.locator('input[name="caregiverEnergy"]:checked')).toHaveCount(0);
});

test("returns an explicit safe no-match instead of relaxing hard gates", async ({ page }) => {
  await page.goto("/entdecken");
  await chooseMatchingContext(page, "10");
  await page.getByRole("button", { name: "Bis zu 3 Ideen zeigen" }).click();

  await expect(page.getByRole("heading", { name: /keine geprüfte Idee/ })).toBeVisible();
  await expect(page.getByText(/lockern Alter, Sicherheit oder Ausschlüsse nicht automatisch/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Minuten auswählen/ })).toHaveCount(1);
});
