import { expect, test } from "@playwright/test";
import { waitForApp } from "./helpers";

test("library search, progressive filters and empty reset work", async ({ page }) => {
  await page.goto("/bibliothek");
  await waitForApp(page);
  await expect(page.getByText("6 Ideen gefunden")).toBeVisible();

  await page.getByLabel("Bibliothek durchsuchen").fill("eine sicher nicht vorhandene idee");
  await expect(page.getByRole("heading", { name: "Dazu gibt es noch keine geprüfte Idee." })).toBeVisible();

  await page.getByRole("button", { name: "Filter zurücksetzen" }).click();
  await expect(page.getByText("6 Ideen gefunden")).toBeVisible();

  await page.getByLabel("Bibliothek durchsuchen").fill("Achtsamkeit");
  await expect(page.getByText("6 Ideen gefunden")).toBeVisible();
  await page.getByLabel("Bibliothek durchsuchen").fill("");

  await page.getByText("Weitere Filter", { exact: true }).click();
  await page.locator('label[for="library-no-materials"]').click();
  const resultText = await page.locator("p.result-count[role=status]").textContent();
  expect(resultText).toMatch(/\d+ Idee/);
});

test("favorite removal survives reload and local data can be deleted from the footer", async ({ page }) => {
  await page.goto("/bibliothek");
  await waitForApp(page);
  const firstFavoriteButton = page.locator('button[aria-pressed]').first();

  await expect(firstFavoriteButton).toHaveAccessibleName(/^(?!.*nicht mehr).*lokal merken$/);
  await firstFavoriteButton.click();
  await expect(firstFavoriteButton).toHaveAccessibleName(/nicht mehr lokal merken$/);
  await firstFavoriteButton.click();
  await expect(firstFavoriteButton).toHaveAccessibleName(/^(?!.*nicht mehr).*lokal merken$/);

  await page.reload();
  await waitForApp(page);
  await expect(firstFavoriteButton).toHaveAccessibleName(/^(?!.*nicht mehr).*lokal merken$/);

  await firstFavoriteButton.click();
  await expect(firstFavoriteButton).toHaveAccessibleName(/nicht mehr lokal merken$/);

  await page.getByRole("button", { name: "Lokale Daten löschen" }).click();
  await page.getByRole("button", { name: "Jetzt löschen" }).click();
  await expect(firstFavoriteButton).toHaveAccessibleName(/^(?!.*nicht mehr).*lokal merken$/);
});
