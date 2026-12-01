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
            const minHeight = el.matches('header button[type="submit"]') ? 36 : 44;
            return rect.left >= 0 && rect.right <= innerWidth && rect.height >= minHeight;
          }),
      };
    });
    const mobile = isMobile(width);
    assert.deepEqual(layout, { fits: true, menuButton: mobile, navVisible: !mobile, targetsFit: true },
      `${page.url()} at ${width}px: ${JSON.stringify(layout)}`);
    if (!mobile) assert.equal(await page.getByRole("banner").getByRole("button", { name: "Sign out" })
      .evaluate(el => getComputedStyle(el).fontSize), "13px");
    if (!mobile) assert.equal(await page.getByRole("banner").getByRole("button", { name: "Sign out" })
      .evaluate(el => getComputedStyle(el).minHeight), "36px");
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
  assert.equal(await drawer.getByRole("button", { name: "Sign out" }).evaluate(el => getComputedStyle(el).fontSize), "14px");
  assert.equal(await drawer.getByRole("button", { name: "Sign out" }).evaluate(el => getComputedStyle(el).minHeight), "36px");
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

async function checkSelectArrow(page, select, blurTarget) {
  const arrow = () => select.evaluate(el => {
    const style = getComputedStyle(el.querySelector("svg"));
    return { image: style.display, transform: style.transform };
  });
  await select.hover();
  const before = await arrow();
  assert.notEqual(before.image, "none", "select arrow must remain visible on hover");
  assert.equal(before.transform, "none");
  await select.focus();
  assert.equal((await arrow()).transform, "none", "focus alone must not rotate the arrow");
  await select.click();
  assert.equal((await arrow()).transform, "matrix(-1, 0, 0, -1, 0, 0)");
  await page.waitForTimeout(400);
  const box = await select.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  assert.equal((await arrow()).transform, "none", "closing the select must reset the arrow while it remains focused");
  await page.waitForTimeout(400);
  await select.click();
  assert.equal((await arrow()).transform, "matrix(-1, 0, 0, -1, 0, 0)");
  await page.keyboard.press("Escape");
  assert.equal((await arrow()).transform, "none");
  await page.waitForTimeout(400);
  await page.keyboard.press("Space");
  assert.equal((await arrow()).transform, "matrix(-1, 0, 0, -1, 0, 0)");
  await page.keyboard.press("Escape");
  assert.equal((await arrow()).transform, "none");
  await blurTarget.focus();
  assert.equal((await arrow()).transform, "none");
}

async function checkSearchAndAssignDialog(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/library`);
  const search = page.getByRole("searchbox", { name: "Search" });
  const positions = () => search.evaluate(el => {
    const input = el.getBoundingClientRect();
    const icon = el.parentElement.querySelector("svg").getBoundingClientRect();
    const style = getComputedStyle(el);
    return { textLeft: input.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft), iconRight: icon.right };
  });
  const normal = await positions();
  await search.focus();
  const focused = await positions();
  assert(normal.textLeft > normal.iconRight && focused.textLeft > focused.iconRight, "search text must clear the icon in both states");
  assert(Math.abs(normal.textLeft - focused.textLeft) < 1, "search text must not shift on focus");
  await search.fill("past");
  await page.waitForURL("**?q=past");
  await page.goto(`${base}/library`);

  const card = page.getByRole("article", { name: "Talking about your experience in an interview" });
  await card.getByRole("button", { name: "Assign" }).click();
  const dialog = page.getByRole("dialog", { name: "Assign lesson" });
  assert.equal((await dialog.boundingBox()).width, 672);
  assert.equal(await dialog.locator("fieldset ul").evaluate(el => getComputedStyle(el).maxHeight), "320px");
  await page.setViewportSize({ width: 375, height: 740 });
  const box = await dialog.boundingBox();
  assert(box.x >= 0 && box.x + box.width <= 375 && box.height <= 740, "assign dialog must fit on mobile");
  const checkbox = dialog.locator('input[type="checkbox"]:not(:disabled)').first();
  await checkbox.check();
  assert.equal(await dialog.getByRole("status").innerText(), "1 student selected");
  await dialog.getByRole("button", { name: "Choose due date (optional)" }).click();
  const calendar = page.getByRole("grid", { name: /Due date/ });
  assert(await calendar.evaluate(el => Boolean(el.closest("dialog"))), "calendar must remain inside the native dialog");
  await calendar.locator('[role="button"]:not([aria-disabled="true"])').first().click();
  const date = dialog.locator("#assign-due");
  assert(await date.inputValue());
  assert.equal(await date.evaluate(el => new FormData(el.form).get("dueAt")), await date.inputValue());
  await dialog.getByRole("button", { name: "Cancel" }).click();
  assert.equal(await dialog.count(), 0);
}

async function checkLessonSelects(page) {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${base}/library`);
  const filter = page.locator('search button[aria-haspopup="listbox"]');
  await filter.click();
  await page.getByRole("option", { name: "Draft", exact: true }).click();
  await page.waitForURL("**?status=draft");
  await page.waitForTimeout(500);
  assert.equal(new URL(page.url()).searchParams.get("status"), "draft", "initial search debounce must not clear the selected status");
  assert.match(await filter.innerText(), /Draft/);
  await checkSelectArrow(page, filter, page.getByLabel("Search"));

  await page.goto(`${base}/library/new`);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.equal(await page.locator("#lf-status svg").evaluate(el => getComputedStyle(el).transitionDuration), "0.3s");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const level = page.locator("#lf-level");
  const status = page.locator("#lf-status");
  await checkSelectArrow(page, status, page.getByLabel("Title"));
  await page.getByRole("button", { name: "Create lesson", exact: true }).click();
  assert.equal(await level.getAttribute("aria-describedby"), "lf-level-error");
  const [levelBox, statusBox] = await Promise.all([level.boundingBox(), status.boundingBox()]);
  assert(Math.abs(levelBox.y - statusBox.y) < 1, "level and status must remain aligned after a validation error");
  assert(Math.abs(levelBox.height - statusBox.height) < 1, "validation must not stretch the status select");
  await status.click();
  await page.getByRole("option", { name: "Published (can be assigned)" }).click();
  await page.getByRole("button", { name: "Create lesson", exact: true }).click();
  assert.equal(await status.getAttribute("aria-describedby"), "lf-status-error");
  await page.setViewportSize({ width: 375, height: 740 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "lesson form must fit on mobile with errors");
  await page.emulateMedia({ forcedColors: "active" });
  assert.equal(await status.locator("svg").count(), 1);
  await page.emulateMedia({ forcedColors: "none" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
}

async function checkSelectInDialog(page) {
  await page.goto(`${base}/students`);
  await page.getByRole("button", { name: "Add student" }).click();
  const dialog = page.getByRole("dialog", { name: "Add a student" });
  await dialog.locator("#student-level").click();
  const list = page.getByRole("listbox", { name: "English level" });
  assert(await list.evaluate(el => Boolean(el.closest("dialog"))), "select list must remain inside the native dialog");
  await list.getByRole("option", { name: "B1", exact: true }).click();
  assert.equal(await dialog.locator("form").evaluate(el => new FormData(el).get("level")), "B1");
  await dialog.getByRole("button", { name: "Cancel" }).click();
}

async function checkAttemptHistory(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/results/submission-bruno-past`);
  const history = page.getByRole("complementary", { name: "Attempt history" });
  const all = history.getByRole("link", { name: /All activities/ });
  const attempt = history.getByRole("link", { name: /Choose the correct past form/ });
  const checkSeparators = async () => {
    const separators = await history.locator("li + li").evaluateAll(items => items.map(el => {
      const line = getComputedStyle(el, "::before");
      return { border: getComputedStyle(el).borderTopWidth, offset: parseFloat(line.left), line: line.borderTopWidth };
    }));
    assert.equal(separators.length, 2);
    for (const separator of separators) {
      assert.equal(separator.border, "0px");
      assert(separator.offset > 3, "separator must clear the selected row's left indicator");
      assert.equal(separator.line, "1px");
    }
  };
  assert.equal(await all.getAttribute("aria-current"), "page");
  await checkSeparators();
  await attempt.click();
  await page.waitForURL("**?attempt=attempt-bruno-mc");
  assert.equal(await attempt.getAttribute("aria-current"), "page");
  assert.equal(await all.getAttribute("aria-current"), null);
  await checkSeparators();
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
      } else {
        await checkSearchAndAssignDialog(page);
        await checkLessonSelects(page);
        await checkSelectInDialog(page);
        await checkAttemptHistory(page);
      }
      assert.deepEqual(errors, []);
      await context.close();
      console.log(`PASS ${role}: session, skeletons, mobile menu, navigation and layouts at ${widths.join(", ")}px`);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
