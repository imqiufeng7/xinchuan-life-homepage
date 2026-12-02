// 測試共用工具：以 Playwright 開啟本機 index.html，並封鎖所有外部連線（字型等），確保測試結果穩定
const path = require('node:path');
const { chromium } = require('playwright');

const pageUrl = 'file://' + path.resolve(__dirname, '..', 'index.html');

let browserPromise = null;
function getBrowser() {
  if (!browserPromise) browserPromise = chromium.launch();
  return browserPromise;
}

// initScript：在頁面任何程式執行前注入，可用來模擬舊瀏覽器（例如移除 IntersectionObserver）
async function openPage(contextOptions = {}, { hash = '', initScript = null } = {}) {
  const browser = await getBrowser();
  const context = await browser.newContext(contextOptions);
  if (initScript) await context.addInitScript(initScript);
  const page = await context.newPage();
  await page.route(/^https?:/, (route) => route.abort());
  await page.goto(pageUrl + hash);
  return { page, context };
}

async function closeBrowser() {
  if (browserPromise) {
    const browser = await browserPromise;
    await browser.close();
    browserPromise = null;
  }
}

module.exports = { openPage, closeBrowser, pageUrl };
