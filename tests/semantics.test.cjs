// 驗證頁面語意結構：裝飾圖不干擾讀屏、標題層級不跳級、有主要內容地標與跳過導覽連結
const test = require('node:test');
const assert = require('node:assert/strict');
const { openPage, closeBrowser } = require('./helpers.cjs');

test.after(closeBrowser);

test('所有裝飾性 SVG 皆以 aria-hidden 隱藏', async () => {
  const { page, context } = await openPage();
  const exposed = await page.$$eval('svg', (els) =>
    els.filter((e) => !e.closest('[aria-hidden="true"]') && e.getAttribute('role') !== 'img').length);
  assert.equal(exposed, 0);
  await context.close();
});

test('標題層級不跳級（例如 h2 之後不可直接接 h4）', async () => {
  const { page, context } = await openPage();
  const levels = await page.$$eval('h1,h2,h3,h4,h5,h6', (els) => els.map((e) => Number(e.tagName[1])));
  assert.equal(levels[0], 1);
  for (let i = 1; i < levels.length; i++) {
    assert.ok(levels[i] - levels[i - 1] <= 1, `第 ${i} 個標題由 h${levels[i - 1]} 跳到 h${levels[i]}`);
  }
  await context.close();
});

test('有唯一的 <main> 地標，且第一個可聚焦元素是跳到主要內容的連結', async () => {
  const { page, context } = await openPage();
  assert.equal(await page.locator('main').count(), 1);
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => ({
    href: document.activeElement.getAttribute('href'),
    // 必須真的移入可視範圍（平時 top:-100px 移出畫面）
    visible: (() => { const r = document.activeElement.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.width > 1; })(),
  }));
  const mainId = await page.$eval('main', (m) => m.id);
  assert.equal(first.href, '#' + mainId);
  assert.ok(first.visible, '跳過連結取得焦點時應可見');
  await context.close();
});
