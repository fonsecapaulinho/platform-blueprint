const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORKSPACE_TEST_URL || "http://localhost:3000";

(async () => {
  const browser = await chromium.launch({ channel: process.env.AUTH_BROWSER || "msedge" });
  try {
    for (const role of ["student", "teacher"]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.goto(`${base}/demo-access`);
      await page.getByRole("button", { name: `Continue as a ${role}` }).click();
      await page.waitForURL("**/dashboard");
      const viewAll = page.getByRole("link", { name: /^View all:/ }).first();
      assert.equal(await viewAll.evaluate(el => getComputedStyle(el).textDecorationLine), "none");
      await viewAll.hover();
      assert.equal(await viewAll.evaluate(el => getComputedStyle(el).textDecorationLine), "none");
      const row = page.locator("main li a").first();
      await row.hover();
      assert.equal(await row.evaluate(el => getComputedStyle(el).textDecorationLine), "none");
      assert.equal(await row.locator("strong").evaluate(el => getComputedStyle(el).textDecorationLine), "none");
      for (let i = 0; i < 30 && !(await row.evaluate(el => el === document.activeElement)); i++) {
        await page.keyboard.press("Tab");
      }
      assert(await row.evaluate(el => el === document.activeElement));
      assert.notEqual(await row.evaluate(el => getComputedStyle(el).outlineStyle), "none");
      const desktopSignOut = page.getByRole("banner").getByRole("button", { name: "Sign out" });
      assert.equal(await desktopSignOut.evaluate(el => getComputedStyle(el).minHeight), "36px");
      assert.equal((await desktopSignOut.boundingBox()).height, 36);
      await page.setViewportSize({ width: 375, height: 740 });
      await page.getByRole("button", { name: "Open menu" }).click();
      const mobileSignOut = page.getByRole("dialog", { name: "Menu" }).getByRole("button", { name: "Sign out" });
      await mobileSignOut.waitFor({ state: "visible" });
      assert.equal(await mobileSignOut.evaluate(el => getComputedStyle(el).minHeight), "36px");
      assert.equal((await mobileSignOut.boundingBox()).height, 36);
      await context.close();
      console.log(`PASS ${role}: links and keyboard focus`);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
