// 驗證 24 小時專線號碼可直接點擊撥號（手機上的主要轉換動作）
const test = require('node:test');
const assert = require('node:assert/strict');
const { openPage, closeBrowser } = require('./helpers.cjs');

test.after(closeBrowser);

test('聯絡區的專線號碼是 tel: 連結，且號碼與顯示文字一致', async () => {
  const { page, context } = await openPage();
  const info = await page.$eval('.big-hotline', (el) => ({
    tag: el.tagName,
    href: el.getAttribute('href'),
    shown: el.querySelector('.number').textContent.trim(),
  }));
  assert.equal(info.tag, 'A');
  assert.match(info.href, /^tel:\+?\d+$/);
  // 顯示的號碼去掉連字號後須與撥號號碼相同，避免改號時只改一邊
  assert.equal(info.href.replace(/^tel:/, ''), info.shown.replace(/\D/g, ''));
  await context.close();
});
