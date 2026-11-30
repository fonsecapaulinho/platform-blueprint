const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORKSPACE_TEST_URL || "http://localhost:3000";
const widths = [320, 375, 768, 1024, 1440];
const isMobile = width => width <= 768;

async function checkLayout(page) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 600 ? 740 : 900 });
    await page.waitForTimeout(250);
    const layout = await page.evaluate(() => {
      const shown = el => { const s = getComputedStyle(el); return el.getClientRects().length > 0 && s.display !== "none" && s.visibility !== "hidden"; };
      return {
        fits: document.documentElement.scrollWidth <= innerWidth,
        menuButton: shown(document.querySelector('button[aria-controls="workspace-menu"]')),
        navVisible: shown(document.querySelector("#workspace-menu")),
        targetsFit: [...document.querySelectorAll("#workspace-menu a, main a, header a, header button")]
          .filter(shown)
          .every(el => {
            const rect = el.getBoundingClientRect();
            return rect.left >= 0 && rect.right <= innerWidth && rect.height >= 44;
          }),
      };
    });
    const mobile = isMobile(width);
    assert.deepEqual(layout, { fits: true, menuButton: mobile, navVisible: !mobile, targetsFit: true },
      `${page.url()} at ${width}px: ${JSON.stringify(layout)}`);
  }
}

async function checkDrawer(page) {
  await page.setViewportSize({ width: 375, height: 740 });
  const toggle = page.getByRole("button", { name: "Open menu" });
  await toggle.click();
  const drawer = page.getByRole("dialog", { name: "Menu" });
  await drawer.waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Close menu");
  assert.equal(await page.locator("main").getAttribute("inert"), "");
  assert(await drawer.getByRole("button", { name: "Sign out" }).isVisible());
  await page.waitForFunction(() => document.querySelector("#workspace-menu").getBoundingClientRect().left === 0);
  const box = await drawer.boundingBox();
  assert(box.x >= 0 && box.x + box.width <= 375, `drawer outside viewport: ${JSON.stringify(box)}`);
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "detached" });
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Open menu");
  await toggle.click();
  await page.mouse.click(360, 400);
  await drawer.waitFor({ state: "detached" });
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.AUTH_BROWSER || "msedge" });
  try {
    for (const role of ["student", "teacher"]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(`${base}/dashboard`);
      await page.waitForURL("**/sign-in?from=session-expired");
      if (role === "teacher") await page.getByRole("button", { name: "Teacher", exact: true }).click();
      const login = page.getByRole("form", { name: new RegExp(role, "i") });
      await login.getByLabel("Email", { exact: true }).fill(role === "teacher" ? "professor@example.com" : "aluno@example.com");
      await login.getByLabel("Password", { exact: true }).fill("incorrect");
      await login.getByRole("button", { name: "Sign in", exact: true }).click();
      await login.getByRole("alert").waitFor();
      await login.getByLabel("Password", { exact: true }).fill("Demo123!");
      await login.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.waitForURL("**/dashboard");
      await page.reload();
      await page.getByRole("heading", { name: role === "student" ? "Submitted work" : "Review queue" }).waitFor();
      await context.clearCookies();
      await page.goto(`${base}/demo-access`);
      await page.getByRole("button", { name: `Continue as a ${role}` }).click();
      await page.waitForURL("**/dashboard");
      await page.getByRole("heading", { name: role === "student" ? "Submitted work" : "Review queue" }).waitFor();
      const nav = page.getByRole("navigation");
      assert.equal(await nav.locator('[aria-current="page"]').innerText(), "Overview");
      const routes = role === "student" ? [["Assignments", "My assignments"]] :
        [["Lesson library", "Lesson library"], ["Students", "Students"]];
      assert.equal(await nav.getByRole("link").count(), routes.length + 1);
      await checkLayout(page);
      await checkDrawer(page);
      for (const [link, heading] of routes) {
        await page.setViewportSize({ width: 320, height: 740 });
        await page.getByRole("button", { name: "Open menu" }).click();
        await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: link }).click();
        await page.getByRole("status").filter({ hasText: "Loading your workspace" }).waitFor();
        await page.getByRole("heading", { name: heading, level: 1 }).waitFor();
        assert.equal(await page.getByRole("dialog", { name: "Menu" }).count(), 0);
        assert.equal(await page.locator('#workspace-menu [aria-current="page"]').textContent(), link);
        assert(await page.locator("main li a").count());
        await checkLayout(page);
      }
      if (role === "student") {
        await page.goto(`${base}/library`);
        await page.waitForURL("**/dashboard?denied=teacher");
        await page.getByRole("main").getByRole("alert").waitFor();
      }
      assert.deepEqual(errors, []);
      await context.close();
      console.log(`PASS ${role}: session, skeletons, mobile menu, navigation and layouts at ${widths.join(", ")}px`);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
