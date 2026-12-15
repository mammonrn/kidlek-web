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

// Thai sentences end without "." (13 Dec 2026, Poom). Body text nodes + JSON-LD strings only: title and meta
// description are frozen until the 27 Dec 2026 measurement. Thai abbreviations (ธ.ค. ค.ร.น. ซม. ตร.ม.) are fine;
// decimals (2.54) are not followed by a space. Drafted by gpt (tq), shortened by Claude.
function* bodyAndJsonStrings(html, file) {
  html = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<title\b[\s\S]*?<\/title>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (m, attrs, body) => {
    if (!/application\/ld\+json/i.test(attrs)) return ' ';
    try { return ' ' + [...jsonStrings(JSON.parse(body))].map(s => '<x>' + s.replace(/</g, '‹') + '<x>').join(' ') + ' '; }
    catch (e) { throw new Error(`${file}: JSON-LD ไม่ถูกต้อง (${e.message})`); }
  });
  for (const chunk of html.split(/<[^>]*>/)) if (chunk.trim()) yield decode(chunk);
}

function findThaiSentenceDots(roots = defaultRoots) {
  const hits = [];
  for (const root of roots) for (const file of htmlFiles(root)) {
    for (const text of bodyAndJsonStrings(fs.readFileSync(file, 'utf8'), file)) {
      const abbr = new Set(Array.from(text.matchAll(/(?:^|[\s(])(?:[ก-๙]{1,2}\.)+/g), m => m.index + m[0].length - 1));
      let start = 0;
      for (const m of text.matchAll(/[.!?](?=\s|$)/g)) {
        const i = m.index;
        // P4 ปิดงาน: คำย่อกลางประโยคได้ แต่ข้อความที่จบด้วยคำย่อ ("... 5 กก.") อ่านเหมือนจุดท้ายประโยค ต้องเรียงคำใหม่
        if (m[0] === '.' && abbr.has(i) && text.slice(i + 1).trim()) continue; // ก.ย. 2570. : an abbreviation does not end the sentence
        if (m[0] === '.' && abbr.has(i) && !/\s/.test(text.trim())) continue; // ป้ายคำเดียว เช่น หัวตาราง "ห.ร.ม." หรือตัวเลือก "พ.ศ." ไม่ใช่ประโยค
        if (m[0] === '.' && abbr.has(i)) { hits.push({ file: path.relative(__dirname, file), snippet: text.slice(Math.max(0, i - 40), i + 1) + ' (จบด้วยคำย่อ)' }); start = i + 1; continue; }
        const prev = text[i - 1] || '', thai = /[ก-ฮ]/.test(text.slice(start, i)) || /[ก-ฮ]/.test(text);
        // Thai sentence (also one ending in a variable: "p ÷ 100 × n.") or a bare math answer ("0.1 + 0.2 = 0.3.")
        if (m[0] === '.' && (/[ก-๙)A-Za-z]/.test(prev) && thai || /[\d₀-₉⁰-⁹²³]/.test(prev)))
          hits.push({ file: path.relative(__dirname, file), snippet: text.slice(Math.max(0, i - 40), i + 1) });
        start = i + 1;
      }
    }
  }
  return hits;
}

// P4 ปิดงาน: ข้อความที่ JS สร้าง (ผลคำนวณ วิธีทำ ข้อความผิดพลาด) ต้องไม่จบด้วยคำย่อเหมือนกัน
// จับสตริงที่ลงท้ายด้วยคำย่อไทยแล้วจบนิพจน์ (ตามด้วย , : ; ) ]) ไม่ใช่ต่อด้วย + · บรรทัดที่ใช้คำย่อกลางประโยคจริงใส่ // abbr-mid
const JS_SOURCES = ['app.js', 'calc-core.js', 'p4c-ui.js', 'p4-ui.js', 'p4-tools.js', 'elec-ui.js', 'elec-tools.js', 'sci-ui.js', 'sci-tools.js', 'set3-ui.js', 'set3-tools.js', 'bill-ui.js', 'bill-tools.js', 'p2-ui.js', 'p2-tools.js', 'p2b-ui.js', 'p2b-tools.js'];
function findJsAbbrEnds(files = JS_SOURCES.map(f => path.join(__dirname, f)).filter(f => fs.existsSync(f))) {
  const hits = [];
  for (const file of files) fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, n) => {
    if (/abbr-mid/.test(line)) return;
    for (const m of line.matchAll(/(['"])([^'"]*?)(?:^|\s)((?:[ก-๙]{1,3}\.)+)\1\s*([,:;)\]])/g))
      hits.push({ file: path.relative(__dirname, file) + ':' + (n + 1), snippet: (m[2] + m[3]).slice(-40) + ' (จบด้วยคำย่อ)' });
  });
  return hits;
}

module.exports = { findLeaks, loadTerms, findThaiSentenceDots, findJsAbbrEnds };

if (require.main === module) {
  const leaks = findLeaks();
  for (const l of leaks) console.log(`${l.file} → "${l.term}": …${l.snippet}…`);
  console.log(leaks.length ? `FAIL: ${leaks.length} leaks` : 'PASS: no internal SEO words in visible text');
  const dots = findThaiSentenceDots();
  for (const d of dots) console.log(`${d.file} → จุดท้ายประโยค: …${d.snippet}`);
  console.log(dots.length ? `FAIL: ${dots.length} Thai sentences end with "."` : 'PASS: no Thai sentence ends with "."');
  const jsd = findJsAbbrEnds();
  for (const d of jsd) console.log(`${d.file} → ข้อความ JS จบด้วยคำย่อ: …${d.snippet}`);
  if (jsd.length) dots.push(...jsd);
  process.exitCode = leaks.length || dots.length ? 1 : 0;
}
