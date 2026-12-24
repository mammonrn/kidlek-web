// สร้าง logo-512.png และ og-image.png (1200x630) จาก favicon.svg ด้วย Chromium: node tools/make_images.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const svg = fs.readFileSync(path.join(root, 'favicon.svg'), 'utf8');
const dataUri = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
(async () => {
  const browser = await chromium.launch();
  const shot = async (w, h, html, file) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.setContent(html); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(root, file), omitBackground: true }); await page.close();
  };
  await shot(512, 512, `<body style="margin:0"><img src="${dataUri}" width="512" height="512" style="display:block"></body>`, 'logo-512.png');
  await shot(1200, 630, `<body style="margin:0;width:1200px;height:630px;background:#f7f4fb;display:flex;align-items:center;justify-content:center;gap:56px;font-family:'Noto Sans Thai',system-ui,sans-serif">
    <img src="${dataUri}" width="300" height="300">
    <div><div style="font-size:120px;font-weight:850;color:#201a2e;letter-spacing:-3px"><b style="color:#7C4DFF">คิด</b>เลข.com</div>
    <div style="font-size:40px;color:#686174;margin-top:8px">เครื่องคิดเลขออนไลน์ พร้อมวิธีทำ</div></div></body>`, 'og-image.png');
  await browser.close();
})();
