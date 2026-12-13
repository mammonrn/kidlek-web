// Fails when text a visitor can see (page text, title, meta description/og/twitter, alt/title/aria-label/
// placeholder/value attributes, JSON-LD strings) contains an internal SEO word from visible-terms-forbidden.json.
// Why (13 Dec 2026): commit 55598d1 put "คำตอบที่คนค้นบ่อย" headings and a "คำค้น" column on the unit pages.
// Add words to visible-terms-forbidden.json only. Run alone: node qa-visible-terms.js (exit 1 = leak found).
// Drafted by gpt (tq), shortened and checked by Claude.
const fs = require('fs'), path = require('path');

const termsFile = path.join(__dirname, 'visible-terms-forbidden.json');
const defaultRoots = ['dist-live', 'dist-preview'].map(d => path.join(__dirname, d));
const ATTRS = ['alt', 'title', 'aria-label', 'placeholder', 'value'];

function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|#39|nbsp);/gi, (m, e) => {
    const k = e.toLowerCase();
    if (k[0] === '#') return String.fromCodePoint(k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10));
    return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[k];
  });
}

const normalize = s => s.replace(/[\s ​]+/g, ' ').trim();

function* jsonStrings(v) {
  if (typeof v === 'string') yield v;
  else if (Array.isArray(v)) for (const x of v) yield* jsonStrings(x);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) yield* jsonStrings(x);
}

function* visibleStrings(html, file) {
  html = html.replace(/<!--[\s\S]*?-->/g, ' ');
  // JSON-LD: every string value; other scripts and styles: not visible
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (m, attrs, body) => {
    if (/type\s*=\s*["']?application\/ld\+json/i.test(attrs)) {
      let data;
      try { data = JSON.parse(body); } catch (e) { throw new Error(`${file}: JSON-LD ไม่ถูกต้อง (${e.message})`); }
      return ' ' + [...jsonStrings(data)].map(s => '\u0000' + s).join(' ') + ' ';
    }
    return ' ';
  }).replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  for (const tag of html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
    const attrs = new Map();
    for (const a of tag[2].matchAll(/([a-z_:][-a-z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/gi))
      attrs.set(a[1].toLowerCase(), decode(a[3] ?? a[4] ?? a[5] ?? ''));
    for (const n of ATTRS) if (attrs.has(n)) yield attrs.get(n);
    if (tag[1].toLowerCase() === 'meta' && attrs.has('content')) {
      const key = (attrs.get('name') || attrs.get('property') || '').toLowerCase();
      if (key === 'description' || /^(og|twitter):/.test(key)) yield attrs.get('content');
    }
  }
  // text nodes (title included); tags become separators
  for (const chunk of html.split(/<[^>]*>/)) if (chunk.trim()) yield chunk.includes('\u0000') ? chunk : decode(chunk);
}

function* htmlFiles(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) yield* htmlFiles(f);
    else if (e.isFile() && e.name.toLowerCase().endsWith('.html')) yield f;
  }
}

function loadTerms() {
  const t = JSON.parse(fs.readFileSync(termsFile, 'utf8'));
  if (!Array.isArray(t) || !t.length || t.some(x => typeof x !== 'string' || !normalize(x)))
    throw new TypeError('visible-terms-forbidden.json ต้องเป็น array ของ string ที่ไม่ว่าง');
  return t.map(term => ({ term, needle: normalize(term).toLowerCase() }));
}

function findLeaks(roots = defaultRoots) {
  const terms = loadTerms(), leaks = [];
  for (const root of roots) for (const file of htmlFiles(root)) {
    for (const raw of visibleStrings(fs.readFileSync(file, 'utf8'), file)) {
      const text = normalize(raw.replace(/\u0000/g, ' ')), lower = text.toLowerCase();
      for (const { term, needle } of terms) {
        for (let i = lower.indexOf(needle); i !== -1; i = lower.indexOf(needle, i + 1))
          leaks.push({ file: path.relative(__dirname, file), term, snippet: text.slice(Math.max(0, i - 30), i + needle.length + 30) });
      }
    }
  }
  return leaks;
}

module.exports = { findLeaks, loadTerms };

if (require.main === module) {
  const leaks = findLeaks();
  for (const l of leaks) console.log(`${l.file} → "${l.term}": …${l.snippet}…`);
  console.log(leaks.length ? `FAIL: ${leaks.length} leaks` : 'PASS: no internal SEO words in visible text');
  process.exitCode = leaks.length ? 1 : 0;
}
