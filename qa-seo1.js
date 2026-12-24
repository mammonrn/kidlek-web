// SEO ชุดที่ 1 (24 ธ.ค. 2026): schema, og:image/twitter ทุกหน้า, หน้า /เกี่ยวกับ/, llms.txt ตรง sitemap, ไฟล์ที่ต้องมีใน dist-live
const fs = require('fs'), path = require('path'), assert = require('assert');
module.exports = (ok, live, fileFor) => {
  const HOST = 'xn--22cd2cudtd9c.com';
  const sitemap = fs.readFileSync(path.join(live, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const slugOf = u => decodeURIComponent(u.replace('https://' + HOST + '/', '').replace(/\/$/, ''));
  const pageHtml = slug => fs.readFileSync(fileFor(live, slug), 'utf8');
  const ld = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  ok('SEO1: ทุกหน้าใน sitemap มี og:image 1200x630, twitter:card, og:image เป็น URL ที่มีไฟล์จริง', () => {
    for (const u of urls) {
      const html = pageHtml(slugOf(u));
      assert.ok(html.includes('<meta property="og:image" content="https://' + HOST + '/assets/og-image.png">'), 'og:image ' + u);
      assert.ok(html.includes('og:image:width" content="1200"') && html.includes('og:image:height" content="630"'), 'ขนาด ' + u);
      assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'), 'twitter:card ' + u);
    }
    const png = fs.readFileSync(path.join(live, 'assets', 'og-image.png'));
    assert.strictEqual(png.readUInt32BE(16), 1200); assert.strictEqual(png.readUInt32BE(20), 630);
    const logo = fs.readFileSync(path.join(live, 'assets', 'logo-512.png'));
    assert.strictEqual(logo.readUInt32BE(16), 512); assert.strictEqual(logo.readUInt32BE(20), 512);
  });
  ok('SEO1: schema หน้าแรก alternateName มีแต่ คิดเลข.com, Organization มี logo 512 และ sameAs (Play + GitHub), ไม่มี kidlek ใน JSON-LD ทุกหน้า', () => {
    const g = ld(pageHtml(''))['@graph'];
    assert.deepStrictEqual(g.find(x => x['@type'] === 'WebSite').alternateName, ['คิดเลข.com']);
    const org = g.find(x => x['@type'] === 'Organization');
    assert.strictEqual(org.logo.url, 'https://' + HOST + '/assets/logo-512.png');
    assert.ok(org.sameAs.some(u => u.startsWith('https://play.google.com/store/apps/details?id=com.mammonrn.mathcraft')) && org.sameAs.includes('https://github.com/mammonrn/kidlek-web'));
    for (const u of urls) assert.ok(!/kidlek/i.test(JSON.stringify(ld(pageHtml(slugOf(u)))).replace('https://github.com/mammonrn/kidlek-web', '')), 'kidlek ใน JSON-LD ' + u);
  });
  ok('SEO1: ไม่เหลือ utm_source=kidlek ใน HTML/JS ที่เผยแพร่', () => {
    const files = [path.join(live, 'assets', 'app.js'), ...urls.map(u => fileFor(live, slugOf(u)))];
    for (const f of files) assert.ok(!/utm_source(=|%3D)kidlek/.test(fs.readFileSync(f, 'utf8')), f);
  });
  ok('SEO1: /เกี่ยวกับ/ มี ใครทำ / ตรวจความถูกต้อง / ติดต่อ, ลิงก์จาก footer ทุกหน้า (รวม 404) และไม่อยู่ในเมนู', () => {
    const about = pageHtml('เกี่ยวกับ');
    ['<h2>ใครทำ</h2>', '<h2>ตรวจความถูกต้องอย่างไร</h2>', '<h2>ติดต่อและแจ้งข้อผิดพลาด</h2>', 'https://github.com/mammonrn/kidlek-web/issues'].forEach(f => assert.ok(about.includes(f), f));
    assert.ok(about.includes('<link rel="canonical" href="https://' + HOST + '/%E0%B9%80%E0%B8%81%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%A7%E0%B8%81%E0%B8%B1%E0%B8%9A/">'));
    for (const u of urls) {
      const html = pageHtml(slugOf(u)), foot = html.match(/<footer[\s\S]*<\/footer>/)[0];
      assert.ok(foot.includes('<a href="/เกี่ยวกับ/">'), 'footer ' + u);
      assert.ok(!(html.match(/<nav[\s\S]*?<\/nav>/) || [''])[0].includes('/เกี่ยวกับ/'), 'อยู่ในเมนู ' + u);
    }
    assert.ok(fs.readFileSync(path.join(live, '404.html'), 'utf8').includes('<a href="/เกี่ยวกับ/">'));
  });
  ok('SEO1: llms.txt ตรง sitemap หน้าละหนึ่งบรรทัด และ dist-live มีไฟล์ IndexNow key, BingSiteAuth.xml, llms.txt', () => {
    const lines = fs.readFileSync(path.join(live, 'llms.txt'), 'utf8').split('\n').filter(l => l.startsWith('- ['));
    const linked = lines.map(l => l.match(/\]\((https:[^)]+)\)/)[1]);
    assert.deepStrictEqual([...linked].sort(), [...urls].sort());
    assert.strictEqual(new Set(linked).size, linked.length, 'หน้าซ้ำ');
    const key = fs.readdirSync(live).filter(f => /^[0-9a-f]{32}\.txt$/.test(f));
    assert.strictEqual(key.length, 1, 'IndexNow key');
    assert.strictEqual(fs.readFileSync(path.join(live, key[0]), 'utf8').trim(), key[0].replace('.txt', ''), 'key ตรงชื่อไฟล์');
    assert.ok(fs.existsSync(path.join(live, 'BingSiteAuth.xml')));
  });
};
