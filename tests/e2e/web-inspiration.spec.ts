import { expect, test } from "@playwright/test";

import { INSPIRATION_BLUEPRINTS } from "@/src/domain/inspiration-blueprints";
import type {
  InspirationBlueprint,
  WebInspirationItem,
  WebInspirationResult
} from "@/src/domain/schemas";
import { waitForApp } from "./helpers";

const sourceUrl = "https://www.nabu.de/familie/mikroaktivitaeten";

function webItem(blueprint: InspirationBlueprint): WebInspirationItem {
  return {
    schemaVersion: "1.0.0",
    blueprintId: blueprint.id,
    title: blueprint.title,
    teaser: blueprint.teaser,
    ageMinMonths: blueprint.ageMinMonths,
    ageMaxMonths: blueprint.ageMaxMonths,
    durationMinutes: blueprint.durationMinutes,
    prepMinutes: blueprint.prepMinutes,
    setting: blueprint.setting,
    estimatedCostEur: blueprint.estimatedCostEur,
    materialsRequired: blueprint.materialsRequired,
    steps: blueprint.steps,
    parentPrompts: blueprint.parentPrompts,
    safety: blueprint.safety,
    fitReasons: [
      "Für 4–6 Jahre redaktionell geprüft",
      "Direkt aus einer geprüften Blaupause übernommen",
      "Kostenlos und ohne Auto"
    ],
    sources: [{ url: sourceUrl, label: "nabu.de" }],
    generatedBy: "ai_web_grounded",
    model: "gpt-5.6-terra"
  };
}

const [first, second, third] = INSPIRATION_BLUEPRINTS;
if (!first || !second || !third) {
  throw new Error("The web inspiration fixture needs three blueprints.");
}
const mockedResult: WebInspirationResult = {
  status: "generated",
  items: [
    webItem(first),
    webItem(second),
    webItem(third)
  ]
};

test("web inspiration is explicit, finite, sourced and consistently formatted", async ({
  page
}) => {
  let requestBody: unknown;
  await page.route("**/api/inspire", async (route) => {
    requestBody = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(mockedResult)
    });
  });

  // The UI no longer advertises an unsupported 10-minute option. A legacy
  // canonical URL still receives the explicit no-match state and can opt in.
  await page.goto(
    "/ideen?ageBand=4_6&availableMinutes=10&setting=outdoor&childEnergy=low&caregiverEnergy=low&maxBudgetEur=0&themes=nature&seed=2026-08-09"
  );

  await expect(page.getByRole("heading", { name: /keine geprüfte Idee/ })).toBeVisible();
  await waitForApp(page);
  expect(requestBody).toBeUndefined();
  await page.getByRole("button", { name: "Web-Inspiration starten" }).click();

  await expect(page.getByText("Drei webbasierte Inspirationen")).toBeVisible();
  await expect(page.locator(".inspiration-card")).toHaveCount(3);
  await expect(
    page.getByRole("heading", { name: "Wichtig für die Sicherheit" })
  ).toHaveCount(3);
  await expect(page.getByRole("link", { name: /nabu\.de/ }).first()).toHaveAttribute(
    "href",
    sourceUrl
  );

  expect(requestBody).toEqual({
    ageBand: "4_6",
    availableMinutes: 10,
    setting: "outdoor",
    childEnergy: "low",
    caregiverEnergy: "low",
    maxBudgetEur: 0,
    themes: ["nature"],
    constraints: []
  });
  expect(JSON.stringify(requestBody)).not.toMatch(
    /name|address|adresse|latitude|longitude|birthdate|photo/iu
  );
});
