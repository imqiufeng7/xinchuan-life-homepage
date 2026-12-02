// 驗證手機寬度下仍能透過選單按鈕瀏覽各區塊
const test = require('node:test');
const assert = require('node:assert/strict');
const { openPage, closeBrowser } = require('./helpers.cjs');

test.after(closeBrowser);

const mobile = { viewport: { width: 360, height: 740 } };

test('手機寬度下有可操作的選單按鈕，展開後可看到所有區塊連結', async () => {
  const { page, context } = await openPage(mobile);
  const toggle = page.locator('.nav-toggle');
  assert.ok(await toggle.isVisible(), '選單按鈕應可見');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('.nav-links a').first().isVisible(), false);

  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  const visible = await page.$$eval('.nav-links a', (els) => els.filter((e) => e.offsetParent).length);
  assert.equal(visible, 5);

  // 點選連結後選單自動收合
  await page.locator('.nav-links a[href="#contact"]').click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await context.close();
});

test('按 Esc 可關閉選單並把焦點還給按鈕', async () => {
  const { page, context } = await openPage(mobile);
  await page.locator('.nav-toggle').click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.nav-toggle').getAttribute('aria-expanded'), 'false');
  assert.equal(await page.evaluate(() => document.activeElement.className), 'nav-toggle');
  await context.close();
});

test('手機寬度下頁首不會造成水平捲動', async () => {
  const { page, context } = await openPage(mobile);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(sw <= 360, `scrollWidth=${sw}`);
  const right = await page.$eval('.nav-inner', (el) => Math.max(...[...el.children].map((c) => c.getBoundingClientRect().right)));
  assert.ok(right <= 360, `頁首元素右緣=${right}`);
  await context.close();
});

test('桌機寬度下不顯示選單按鈕，連結直接可見', async () => {
  const { page, context } = await openPage({ viewport: { width: 1280, height: 800 } });
  assert.equal(await page.locator('.nav-toggle').isVisible(), false);
  const visible = await page.$$eval('.nav-links a', (els) => els.filter((e) => e.offsetParent).length);
  assert.equal(visible, 5);
  await context.close();
});
