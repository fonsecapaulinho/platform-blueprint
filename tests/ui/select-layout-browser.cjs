const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORKSPACE_TEST_URL || "http://localhost:3000";

async function checkAlignment(select) {
  const geometry = await select.evaluate(el => {
    const box = el.getBoundingClientRect();
    const value = el.querySelector("span").getBoundingClientRect();
    const arrow = el.querySelector("svg").getBoundingClientRect();
    return {
      display: getComputedStyle(el).display,
      verticalOffset: Math.abs((arrow.top + arrow.bottom - box.top - box.bottom) / 2),
      rightInset: box.right - arrow.right,
      textGap: arrow.left - value.right,
    };
  });
  assert(geometry.display === "flex" && geometry.verticalOffset < 1 &&
    geometry.rightInset >= 10 && geometry.rightInset <= 18 && geometry.textGap >= 8,
  `select arrow must be centered at the right of the text: ${JSON.stringify(geometry)}`);
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.AUTH_BROWSER || "msedge" });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.goto(`${base}/demo-access`);
    await page.getByRole("button", { name: "Continue as a teacher" }).click();
    await page.waitForURL("**/dashboard");
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${base}/library/lesson-phrasal-verbs/edit`);
      await page.locator("#lf-status").waitFor({ state: "visible" });
      const up = page.getByRole("button", { name: "Move activity 1 up" });
      const down = page.getByRole("button", { name: "Move activity 1 down" });
      assert(await up.isDisabled());
      assert.equal(await up.evaluate(el => getComputedStyle(el).cursor), "not-allowed");
      assert(await down.isDisabled());
      assert.equal(await down.evaluate(el => getComputedStyle(el).cursor), "not-allowed");
      await page.getByRole("button", { name: "Add activity", exact: true }).click();
      assert(await down.isEnabled());
      assert.equal(await down.evaluate(el => getComputedStyle(el).cursor), "pointer");
      await down.click();
      assert(await page.getByRole("button", { name: "Move activity 2 down" }).isDisabled());
      assert.equal(await page.getByRole("button", { name: "Move activity 2 down" })
        .evaluate(el => getComputedStyle(el).cursor), "not-allowed");
      await page.getByRole("button", { name: "Move activity 2 up" }).click();
      const question = page.getByRole("group", { name: "Question 1", exact: true }).first();
      const appearance = await question.evaluate(el => {
        const style = getComputedStyle(el);
        const parent = getComputedStyle(el.parentElement);
        return {
          topRadius: parseFloat(style.borderTopLeftRadius),
          bottomRadius: parseFloat(style.borderBottomLeftRadius),
          borderWidth: parseFloat(style.borderLeftWidth),
          borderColor: style.borderLeftColor,
          questionBackground: style.backgroundColor,
          activityBackground: parent.backgroundColor,
          canvas: getComputedStyle(document.documentElement).getPropertyValue("--color-canvas").trim(),
        };
      });
      assert(appearance.topRadius > 0 && appearance.bottomRadius > 0 && appearance.borderWidth === 3);
      assert.equal(appearance.borderColor, "rgb(21, 128, 61)");
      assert.equal(appearance.questionBackground, "rgb(255, 255, 255)");
      assert.equal(appearance.activityBackground, "rgb(244, 245, 249)");
      assert.equal(appearance.canvas, "#f4f5f9");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const save = page.getByRole("button", { name: "Save changes" });
      assert.equal(await save.evaluate(el => {
        el.disabled = true;
        el.setAttribute("aria-busy", "true");
        const cursor = getComputedStyle(el).cursor;
        el.disabled = false;
        el.removeAttribute("aria-busy");
        return cursor;
      }), "wait");
      const inputClass = await page.locator("#lf-status").evaluate(el => CSS.escape(el.classList[0]));
      await page.addStyleTag({ content: `.${inputClass} { display: block; }` });
      for (const id of ["#lf-level", "#lf-status", "#lf-activities-0-q-0-correct", "#lf-new-type"]) {
        const select = page.locator(id);
        await select.waitFor({ state: "visible" });
        await checkAlignment(select);
        await select.hover();
        await checkAlignment(select);
        await select.click();
        await checkAlignment(select);
        assert.equal(await select.getAttribute("aria-expanded"), "true");
        assert.equal(await select.locator("svg").evaluate(el => getComputedStyle(el).transform), "matrix(-1, 0, 0, -1, 0, 0)");
        await page.keyboard.press("Escape");
        assert.equal(await select.getAttribute("aria-expanded"), "false");
        await checkAlignment(select);
      }
      const correct = page.locator("#lf-activities-0-q-0-correct");
      await correct.click();
      await page.getByRole("option", { name: "look up to", exact: true }).click();
      assert.match(await correct.innerText(), /look up to/);
      await checkAlignment(correct);
      console.log(`PASS select arrow alignment and interaction at ${width}px`);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
