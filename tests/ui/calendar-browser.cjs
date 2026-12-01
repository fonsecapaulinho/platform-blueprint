const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORKSPACE_TEST_URL || "http://localhost:3000";

(async () => {
  const browser = await chromium.launch({ channel: process.env.AUTH_BROWSER || "msedge" });
  try {
    const page = await browser.newPage();
    await page.goto(`${base}/demo-access`);
    await page.getByRole("button", { name: "Continue as a teacher" }).click();
    await page.waitForURL("**/dashboard");
    for (const [width, height] of [[1440, 900], [1024, 700], [768, 900], [748, 691], [375, 740], [320, 640]]) {
      await page.setViewportSize({ width, height });
      await page.goto(`${base}/library`);
      const card = page.getByRole("article", { name: "Talking about your experience in an interview" });
      assert.equal(await card.locator("form").first().evaluate(el => getComputedStyle(el).display), "contents");
      await card.getByRole("button", { name: "Assign" }).click();
      const dialog = page.getByRole("dialog", { name: "Assign lesson" });
      const spacing = await dialog.evaluate(el => {
        const description = el.querySelector("p[id$='-d']").getBoundingClientRect();
        const fieldset = el.querySelector("fieldset").getBoundingClientRect();
        const date = el.querySelector('label[for="assign-due"]').getBoundingClientRect();
        const input = el.querySelector("#assign-due").getBoundingClientRect();
        const count = el.querySelector("#assign-count").getBoundingClientRect();
        const actions = el.querySelector('button[type="submit"]').getBoundingClientRect();
        return {
          form: { className: el.querySelector("form").className, display: getComputedStyle(el.querySelector("form")).display, gap: getComputedStyle(el.querySelector("form")).gap, marginTop: getComputedStyle(el.querySelector("form")).marginTop },
          descriptionToStudents: fieldset.top - description.bottom,
          studentsToDate: date.top - fieldset.bottom,
          dateToCount: count.top - input.bottom,
          countToActions: actions.top - count.bottom,
        };
      });
      assert(spacing.descriptionToStudents >= 16 && spacing.studentsToDate >= 16 &&
        spacing.dateToCount >= 12 && spacing.countToActions >= 12,
      `${width}x${height}: modal sections must have breathing room: ${JSON.stringify(spacing)}`);
      await dialog.getByRole("button", { name: "Choose due date (optional)" }).click();
      const grid = page.getByRole("grid", { name: /Due date/ });
      await grid.waitFor();
      const geometry = await grid.evaluate(el => {
        const dialog = el.closest("dialog");
        const popover = el.closest('[data-trigger="DialogTrigger"]');
        const outer = dialog.getBoundingClientRect();
        const inner = popover.getBoundingClientRect();
        const calendar = el.getBoundingClientRect();
        return {
          dialog: { left: outer.left, right: outer.right, top: outer.top, bottom: outer.bottom },
          popover: { left: inner.left, right: inner.right, top: inner.top, bottom: inner.bottom },
          position: popover.getAttribute("style"),
          horizontalOverflow: dialog.scrollWidth - dialog.clientWidth,
          popoverFits: inner.left >= outer.left && inner.right <= outer.right &&
            inner.top >= outer.top && inner.bottom <= outer.bottom,
          gridFits: calendar.left >= inner.left && calendar.right <= inner.right &&
            calendar.top >= inner.top && calendar.bottom <= inner.bottom,
        };
      });
      assert(geometry.horizontalOverflow <= 1 && geometry.popoverFits && geometry.gridFits,
        `${width}x${height}: calendar must fit inside the dialog without horizontal scrolling: ${JSON.stringify(geometry)}`);
      await grid.locator('[role="button"]:not([aria-disabled="true"])').first().click();
      assert(await dialog.locator("#assign-due").inputValue(), `${width}px: selecting a date must update the input`);
      await dialog.getByRole("button", { name: "Cancel" }).click();
      console.log(`PASS calendar inside dialog at ${width}x${height}`);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
