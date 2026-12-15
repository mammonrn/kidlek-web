// เทสต์เครื่องมือ SciCraft บนเว็บ: ผลต้องตรงกับโค้ดแอปจริง (tests/sci-golden.json สร้างจาก tools/sci_golden_test.dart)
// เรียกจาก qa-tests.js · ok(name, fn) ของ qa-tests
const fs=require('fs'),path=require('path'),assert=require('assert');
module.exports=function(ok,live,fileFor){
  const S=require('./sci-tools.js');
  const G=JSON.parse(fs.readFileSync(path.join(__dirname,'tests','sci-golden.json'),'utf8'));
  const norm=r=>JSON.stringify({e:r.errTh||null,rows:(r.rows||[]).map(x=>({th:x.th,value:x.value,unit:x.unit||'',sub:x.sub==null?null:x.sub}))});
  ok('sci-tools.js คำนวณเองทั้งหมด ไม่เปิดดูไฟล์ผลอ้างอิง',()=>{const src=fs.readFileSync(path.join(__dirname,'sci-tools.js'),'utf8');assert.ok(!/golden|require\(|fetch\(|XMLHttpRequest/.test(src));});
  ok('เครื่องมือ ช่องกรอก สูตร ค่าคงที่ CODATA 2022 และมวลอะตอม ตรงกับแอป SciCraft',()=>{
    const appTools=G.meta.tools.filter(t=>t.id!=='base-convert');
    assert.deepStrictEqual(S.TOOLS.map(t=>t.id),appTools.map(t=>t.id));
    for(const a of appTools){const t=S.TOOLS.find(x=>x.id===a.id);assert.strictEqual(t.th,a.th,a.id);assert.deepStrictEqual(t.formulas,a.formulas,a.id);
      assert.deepStrictEqual(t.fields.map(f=>({key:f.key,th:f.th,unit:f.unit||'',text:!!f.text,initial:f.initial||'',optional:!!f.optional})),a.fields,a.id);}
    assert.deepStrictEqual(S.CONSTANTS.map(k=>({symbol:k.symbol,value:k.value,unit:k.unit,exact:!!k.exact})),G.meta.constants);
    // ข้อยกเว้นเดียว: Tc ใช้ [98] ตาม RSC (Poom 15 Dec 2026) แอปยังใช้ 97
    const WEB_OVERRIDE={Tc:98};
    assert.deepStrictEqual(Object.entries(S.ATOMIC_WEIGHTS),Object.entries(G.meta.atomicWeights).map(([k,v])=>[k,k in WEB_OVERRIDE?WEB_OVERRIDE[k]:v]));
    assert.strictEqual(S.molarMass('Tc'),98);assert.deepStrictEqual(Object.keys(S.NO_STANDARD_WEIGHT),['Tc']);});
  const perTool={};
  ok('ผลเว็บตรงกับโค้ดแอป '+G.cases.length+' กรณี (ทุกเครื่องมือคำนวณได้ ≥20 กรณี + กรณีที่แอปแจ้งผิดพลาด)',()=>{
    for(const c of G.cases){const t=S.TOOLS.find(x=>x.id===c.id);const r=S.solveInput(t,c.raw);
      assert.strictEqual(norm(r),norm(c),c.id+' '+JSON.stringify(c.raw));if(!c.errTh)perTool[c.id]=(perTool[c.id]||0)+1;}
    for(const t of S.TOOLS)assert.ok((perTool[t.id]||0)>=20,t.id+' '+perTool[t.id]);
    assert.strictEqual(S.solveInput(S.TOOLS.find(t=>t.id==='chem-molar'),{formula:'H2SO4'}).rows[0].value,'98.072');});
  ok('วิธีทำ: ทุกผลมีขั้นตอน ผลท้ายแต่ละขั้นตรงกับค่าที่แสดง ใช้ ≈ เมื่อปัด ไม่มีจุดท้าย',()=>{
    for(const c of G.cases){if(c.errTh)continue;const t=S.TOOLS.find(x=>x.id===c.id);const r=S.solveInput(t,c.raw);
      assert.ok(r.steps.length>0,c.id+' '+JSON.stringify(c.raw));const shown=r.rows.map(x=>x.unit?x.value+' '+x.unit:x.value);
      for(const st of r.steps){const m=st.match(/(?:=|≈) ([^=≈]+)$/);assert.ok(m&&shown.some(v=>v===m[1].trim()||v.endsWith('= '+m[1].trim())),c.id+' | '+st+' | '+shown.join(' ; '));assert.ok(!/[.]$/.test(st),st);}}});
  ok('หน้าเครื่องคิดเลขวิทยาศาสตร์มีเครื่องมือ SciCraft ปุ่มร่วมทดสอบ และโหลดสคริปต์',()=>{const h=fs.readFileSync(fileFor(live,'เครื่องคิดเลขวิทยาศาสตร์'),'utf8');
    // แอปของหน้านี้มาจาก page-apps.json (15 Dec 2026) กล่องในการ์ดกับแบนเนอร์ต้องชี้แอปเดียวกัน
    const {entries,apps,getBanner}=require('./qa-menu.js'),slug='เครื่องคิดเลขวิทยาศาสตร์',p=entries.find(x=>x.slug===slug);
    assert.ok(p&&p.app,slug);assert.strictEqual(getBanner(live).pages[slug],p.app,slug);
    for(const x of ['data-sci-tools','sci-tools.js?v=','sci-ui.js?v=',`data-app="${p.app}"`])assert.ok(h.includes(x),x);
    if(apps[p.app].status==='testing'){assert.ok(h.includes('href="/ร่วมทดสอบ/"'),slug);assert.ok(h.includes('แอป '+p.app),slug);}else assert.ok(h.includes('data-app-cta'),slug);});
  ok('หน้าคำนวณมวลโมเลกุล: ตารางตรงกับ sci-tools.js, FAQ ≥3 ทั้งบนหน้าและ JSON-LD, อยู่ใน sitemap',()=>{
    const slug='คำนวณมวลโมเลกุล',h=fs.readFileSync(fileFor(live,slug),'utf8');assert.ok(h.includes('data-sci-molar')&&h.includes('sci-ui.js?v='));
    const cells=[...h.matchAll(/data-molar-check="([^"]+)">([^<]+)</g)];assert.ok(cells.length>=10);
    for(const [,f,m] of cells)assert.strictEqual(S.fmt(S.molarMass(f.replace(/&#x27;/g,"'"))),m,f);
    const faq=h.match(/<h2>คำถามที่พบบ่อย<\/h2>([\s\S]*?)<\/section>/)[1];assert.ok((faq.match(/<h3>/g)||[]).length>=3);
    const ld=JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);assert.ok(ld['@graph'].find(x=>x['@type']==='FAQPage').mainEntity.length>=3);
    assert.ok(fs.readFileSync(path.join(live,'sitemap.xml'),'utf8').match(new RegExp(encodeURIComponent(slug)+'|'+slug)));});
};
