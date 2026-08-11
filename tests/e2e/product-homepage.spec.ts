import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, waitForApp } from "./helpers";

const DESCRIPTION =
  "Geprüfte, datensparsame Mikroabenteuer für Erwachsene mit Kindern von 2 bis 6 Jahren – passend zu Zeit, Ort, Budget und Energie.";

test("the product homepage leads directly into the finder with keyboard focus", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);

  const callToAction = page.getByRole("link", { name: "Idee für jetzt finden", exact: true });
  await callToAction.focus();
  await callToAction.press("Enter");

  await expect(page).toHaveURL(/#finder$/);
  await expect(page.locator("#finder")).toBeFocused();
  await expect(page.getByRole("heading", { name: "Was passt zu eurem Moment?" })).toBeVisible();
  await assertNoPageOverflow(page);
});

test("the skip link and public product metadata use the final brand", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);

  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Zum Hauptinhalt" });
  await expect(skipLink).toBeFocused();
  await skipLink.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();

  await expect(page).toHaveTitle("Mikroabenteuer Finder");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", DESCRIPTION);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Mikroabenteuer Finder – kleine Ideen für echte Familientage",
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    new URL("/og.png", page.url()).toString(),
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
});

test("approved activity examples and the three-step promise remain responsive", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await waitForApp(page);

  await expect(page.getByRole("heading", { name: "Sechs Angaben. Drei sichere Schritte." })).toBeVisible();
  await expect(page.getByRole("link", { name: /Wolkenkino & Geschichten erfinden/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Geräusche‑Bingo/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Park‑Geschichten‑Bank/ })).toBeVisible();
  await assertNoPageOverflow(page);
});
