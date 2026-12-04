// 驗證所有可見文字符合 WCAG AA 對比度（一般文字 4.5:1、大字 3:1）
const test = require('node:test');
const assert = require('node:assert/strict');
const { openPage, closeBrowser } = require('./helpers.cjs');

test.after(closeBrowser);

// 在瀏覽器內計算：文字色（含透明度與 opacity）疊在第一個不透明背景上的對比度
function collectContrast() {
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = '1'] = m[1].split(/[ ,/]+/).filter(Boolean);
    return [Number(r), Number(g), Number(b), Number(a)];
  };
  const blend = (fg, bg) => [0, 1, 2].map((i) => fg[i] * fg[3] + bg[i] * (1 - fg[3]));
  const lum = (rgb) => {
    const [r, g, b] = rgb.map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const bgOf = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c && c[3] > 0) return blend(c, [255, 255, 255]);
    }
    return [255, 255, 255];
  };
  const results = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('[aria-hidden="true"], svg, script, style')) continue;
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!hasText || !el.getClientRects().length) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden') continue;
    let alpha = 1;
    for (let n = el; n; n = n.parentElement) alpha *= Number(getComputedStyle(n).opacity);
    const fg = parse(cs.color);
    fg[3] *= alpha;
    const bg = bgOf(el);
    const l1 = lum(blend(fg, bg));
    const l2 = lum(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const size = parseFloat(cs.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700);
    results.push({
      text: el.textContent.trim().slice(0, 20),
      cls: el.className,
      ratio: Math.round(ratio * 100) / 100,
      need: large ? 3 : 4.5,
    });
  }
  return results;
}

test('所有可見文字皆達 WCAG AA 對比度', async () => {
  const { page, context } = await openPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
  const results = await page.evaluate(collectContrast);
  assert.ok(results.length > 30, '應收集到足夠多的文字元素');
  const failing = results.filter((r) => r.ratio < r.need);
  assert.deepEqual(failing, []);
  await context.close();
});
