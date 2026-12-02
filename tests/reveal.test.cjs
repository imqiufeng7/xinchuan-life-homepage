// 驗證「淡入顯示」效果不會讓內容在無 JavaScript 或偏好減少動態時永遠隱藏
const test = require('node:test');
const assert = require('node:assert/strict');
const { openPage, closeBrowser } = require('./helpers.cjs');

test.after(closeBrowser);

test('停用 JavaScript 時，所有區塊內容仍可見', async () => {
  const { page, context } = await openPage({ javaScriptEnabled: false });
  const opacities = await page.$$eval('.reveal', (els) => els.map((e) => getComputedStyle(e).opacity));
  assert.ok(opacities.length > 0);
  assert.deepEqual([...new Set(opacities)], ['1']);
  await context.close();
});

test('偏好減少動態時，內容立即可見且不使用平滑捲動', async () => {
  const { page, context } = await openPage({ reducedMotion: 'reduce' });
  const opacities = await page.$$eval('.reveal', (els) => els.map((e) => getComputedStyle(e).opacity));
  assert.deepEqual([...new Set(opacities)], ['1']);
  const behavior = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
  assert.equal(behavior, 'auto');
  await context.close();
});

test('一般情況下，捲動到區塊後會淡入顯示', async () => {
  const { page, context } = await openPage({ reducedMotion: 'no-preference' });
  const before = await page.evaluate(() => getComputedStyle(document.querySelector('#trust .reveal')).opacity);
  assert.equal(before, '0');
  await page.$eval('#trust', (el) => el.scrollIntoView());
  await page.waitForFunction(() => document.querySelector('#trust .reveal').classList.contains('in'));
  await context.close();
});

test('瀏覽器不支援 IntersectionObserver 時，內容仍可見', async () => {
  const { page, context } = await openPage(
    { reducedMotion: 'no-preference' },
    { initScript: () => { delete window.IntersectionObserver; } }
  );
  const opacities = await page.$$eval('.reveal', (els) => els.map((e) => getComputedStyle(e).opacity));
  assert.deepEqual([...new Set(opacities)], ['1']);
  await context.close();
});
