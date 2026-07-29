import { expect, test } from "@playwright/test";
import { chooseMatchingContext, waitForApp } from "./helpers";

test("curated recommendations make no API or external requests", async ({ page }) => {
  const forbiddenRequests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/") || url.origin !== "http://127.0.0.1:4173") {
      forbiddenRequests.push(request.url());
    }
  });

  await page.goto("/entdecken");
  await waitForApp(page);
  await chooseMatchingContext(page);
  await page.getByRole("button", { name: "Bis zu 3 Ideen zeigen" }).click();
  await expect(page.getByText("3 geprüfte Ideen gefunden")).toBeVisible();
  await page.getByRole("link", { name: /starten/ }).first().click();
  await expect(page.getByRole("heading", { name: "Wichtig für die Sicherheit" })).toBeVisible();

  expect(forbiddenRequests).toEqual([]);
});

test("the common path works with keyboard controls", async ({ page }) => {
  await page.goto("/entdecken");
  await waitForApp(page);

  await page.getByLabel(/4.*6 Jahre/).focus();
  await page.keyboard.press("Space");
  await page.getByLabel("90 Minuten", { exact: true }).focus();
  await page.keyboard.press("Space");
  await page.getByLabel("Draußen", { exact: true }).focus();
  await page.keyboard.press("Space");
  await page.getByLabel("Kostenlos", { exact: true }).focus();
  await page.keyboard.press("Space");
  await page.getByRole("group", { name: "Wie viel Energie hat das Kind gerade?" })
    .getByLabel("Ruhig", { exact: true })
    .focus();
  await page.keyboard.press("Space");
  await page.getByRole("group", { name: "Wie viel Energie hast du gerade?" })
    .getByLabel("Wenig", { exact: true })
    .focus();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Bis zu 3 Ideen zeigen" }).focus();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { name: "Ideen für euer Jetzt" })).toBeFocused();
  const start = page.getByRole("link", { name: /starten/ }).first();
  await expect(start).toBeVisible();
  await Promise.all([
    page.waitForURL(/\/aktivitaet\//),
    start.press("Enter"),
  ]);
  await page
    .locator('[data-testid="activity-experience"][data-hydrated="true"]')
    .waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Aktivität starten" }).press("Enter");
  await expect(page.getByRole("progressbar", { name: "Fortschritt" })).toBeVisible();
});

test("reduced motion, 200% text zoom and narrow reflow remain usable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/entdecken");

  const behavior = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
  expect(behavior).toBe("auto");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
  await expect(page.getByRole("button", { name: "Bis zu 3 Ideen zeigen" })).toBeVisible();
});
