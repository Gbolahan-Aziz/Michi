import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Click the obvious next action, like a user who just wants to get there.
async function advance(page: Page) {
  const best = page.locator("main.screen .dep.best");
  if (await best.count()) return best.click();
  const primary = page.locator("main.screen .cta:not(.ghost):not(.google)");
  if (await primary.count()) return primary.first().click();
  return page.locator("main.screen .cta.ghost").last().click();
}

// Most tests drive every step by hand: sensors (Auto) and the lock screen off.
function manual(page: Page) {
  return page.addInitScript(() =>
    localStorage.setItem("michi.settings", JSON.stringify({ voice: false, largeText: false, auto: false, locked: false })),
  );
}
test.beforeEach(async ({ page }, info) => {
  if (!info.title.startsWith("sensors")) await manual(page);
});

/** Visible words on the current screen, ignoring the prototype simulator. */
async function words(page: Page) {
  const text = await page.locator("main.screen").innerText();
  return text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

for (const trip of ["shibuya", "library", "st-sangenjaya", "st-takatsu"]) {
  test(`${trip}: door to door, every screen accessible and short`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`/#/plan/${trip}`);
    const seen: string[] = [];
    const a11y: string[] = [];
    const long: string[] = [];
    for (let i = 0; i < 30; i++) {
      await page.waitForTimeout(350); // let the screen transition settle
      const hash = await page.evaluate(() => location.hash);
      seen.push(hash);
      if (hash.startsWith("#/done")) break;

      const axe = await new AxeBuilder({ page }).include("main.screen").disableRules(["region"]).analyze();
      const bad = axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      for (const v of bad) for (const n of v.nodes) a11y.push(`${hash}: ${v.id} — ${n.target} ${n.any[0]?.message ?? ""}`);

      // The less-text rule: a guided screen stays glanceable.
      const n = await words(page);
      if (n > 45) long.push(`${hash}: ${n} words`);

      await advance(page);
    }
    expect(a11y).toEqual([]);
    expect(long).toEqual([]);
    expect(seen[seen.length - 1]).toMatch(/^#\/done\//);
    expect(errors).toEqual([]);
  });
}

test("signal simulator changes the get-off moment", async ({ page }) => {
  await page.goto("/#/go/shibuya/2/off:express");
  await expect(page.getByRole("heading", { name: /Get off!/ })).toBeVisible();
  await page.getByRole("button", { name: "Weak" }).click();
  await expect(page.getByRole("heading", { name: /Is it this\?/ })).toBeVisible();
  await page.getByRole("button", { name: "Lost" }).click();
  await expect(page.getByRole("heading", { name: /1 more stop/ })).toBeVisible();
});

test("unchecked station step offers staff, never a direction", async ({ page }) => {
  await page.goto("/#/station/shibuya/dt-to-jr:1");
  await expect(page.getByText("Not checked")).toBeVisible();
  await page.getByRole("button", { name: /Ask staff/ }).click();
  await expect(page.getByText("JR山手線に乗り換えたいです", { exact: false })).toBeVisible();
});

test("help reaches emergency numbers", async ({ page }) => {
  await page.goto("/#/help/sos");
  await expect(page.locator('a[href="tel:110"]')).toBeVisible();
  await expect(page.locator('a[href="tel:119"]')).toBeVisible();
});

test("sensors: Auto moves on by itself and the get-off alert shows on the lock screen", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("michi.settings", JSON.stringify({ voice: false, largeText: false, auto: true, locked: true })),
  );
  await page.goto("/#/go/shibuya/2/ride:express");
  await expect(page.getByRole("heading", { name: "Relax" })).toBeVisible();
  // Lock alert on top of the get-off screen; tap opens the app.
  const lock = page.getByRole("button", { name: /Lock screen alert: Get off at Shibuya/ });
  await expect(lock).toBeVisible({ timeout: 10_000 });
  await lock.click();
  await expect(page.getByRole("heading", { name: /Get off!/ })).toBeVisible();
});

test("large text setting scales the screen", async ({ page }) => {
  await page.goto("/#/");
  const h = () => page.getByRole("heading", { name: "Where to?" }).boundingBox();
  const before = (await h())!.height;
  await page.getByRole("button", { name: "Large text" }).click();
  await expect.poll(async () => (await h())!.height).toBeGreaterThan(before * 1.1);
});

test("search finds a station and plans the trip", async ({ page }) => {
  await page.goto("/#/");
  await page.getByRole("textbox", { name: "Destination" }).fill("futako");
  await page.getByRole("listitem").filter({ hasText: "Futako-tamagawa" }).click();
  await expect(page).toHaveURL(/#\/plan\/st-futako-tamagawa$/);
  await expect(page.getByText("Futako-tamagawa").first()).toBeVisible();
});
