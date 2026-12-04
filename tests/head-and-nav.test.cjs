// 驗證搜尋／分享所需的 meta、網站圖示、字型預連線，以及頁首捲動狀態回歸
const test = require('node:test');
const assert = require('node:assert/strict');
const { openPage, closeBrowser } = require('./helpers.cjs');

test.after(closeBrowser);

test('具備 meta description、Open Graph 與網站圖示', async () => {
  const { page, context } = await openPage();
  const head = await page.evaluate(() => ({
    desc: document.querySelector('meta[name="description"]')?.content || '',
    ogTitle: document.querySelector('meta[property="og:title"]')?.content || '',
    ogDesc: document.querySelector('meta[property="og:description"]')?.content || '',
    icon: document.querySelector('link[rel~="icon"]')?.getAttribute('href') || '',
  }));
  assert.ok(head.desc.length >= 40, 'description 太短或缺少');
  assert.ok(head.ogTitle && head.ogDesc, '缺少 Open Graph 標題或描述');
  assert.ok(head.icon, '缺少網站圖示，瀏覽器會請求 /favicon.ico 而 404');
  await context.close();
});

test('預先連線到實際提供字型檔的 fonts.gstatic.com（需 crossorigin）', async () => {
  const { page, context } = await openPage();
  const ok = await page.evaluate(() =>
    [...document.querySelectorAll('link[rel="preconnect"]')].some(
      (l) => l.href.startsWith('https://fonts.gstatic.com') && l.hasAttribute('crossorigin')));
  assert.ok(ok);
  await context.close();
});

// 回歸測試：捲動監聽改為 passive 並抽成函式後，行為須與原本相同
test('往下捲動時頁首加上 scrolled，回到頂端時移除', async () => {
  const { page, context } = await openPage({ viewport: { width: 1280, height: 600 }, reducedMotion: 'reduce' });
  const isScrolled = () => page.evaluate(() => document.getElementById('siteNav').classList.contains('scrolled'));
  assert.equal(await isScrolled(), false);
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForFunction(() => document.getElementById('siteNav').classList.contains('scrolled'));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => !document.getElementById('siteNav').classList.contains('scrolled'));
  await context.close();
});
