// 驗證中文內文使用全形標點，與標題一致（半形逗號夾在中文間會顯得擁擠、斷行也不自然）
const test = require('node:test');
const assert = require('node:assert/strict');
const { openPage, closeBrowser } = require('./helpers.cjs');

test.after(closeBrowser);

test('中文字之間不出現半形逗號（數字千分位如 3,000 不受影響）', async () => {
  const { page, context } = await openPage();
  const text = await page.evaluate(() => document.body.innerText + document.title);
  const hits = text.match(/[一-鿿）」][,;!?][^\d]{0,6}/g) || [];
  assert.deepEqual(hits, []);
  assert.ok(text.includes('3,000+'), '千分位數字應保留');
  await context.close();
});
