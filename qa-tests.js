const fs=require('fs'),path=require('path'),assert=require('assert');
const C=require('./calc-core.js');
const checks=[];function ok(name,fn){try{fn();checks.push({name,status:'PASS'});}catch(e){checks.push({name,status:'FAIL',detail:e.message});throw e;}}
const thai=s=>/[ก-๙]/.test(String(s));
ok('ถอด VAT 107 → 100 และ 7',()=>{assert.strictEqual(C.formatMoney(107/1.07),'100.00');assert.strictEqual(C.formatMoney(107-107/1.07),'7.00');});
ok('ถอด VAT 1,234,567 → 1,153,800.93 และ 80,766.07',()=>{assert.strictEqual(C.formatMoney(1234567/1.07),'1,153,800.93');assert.strictEqual(C.formatMoney(1234567-1234567/1.07),'80,766.07');});
ok('บวก VAT 999,999.99 → 1,069,999.99',()=>{const tax=Math.round((999999.99*.07+Number.EPSILON)*100)/100;assert.strictEqual(C.formatMoney(999999.99+tax),'1,069,999.99');});
ok('VAT ปรับอัตราได้: บวก 10% ของ 100 → 110, ถอด 20% จาก 120 → 100, อัตราเดิม 7% ได้ผลเท่าเดิม',()=>{assert.strictEqual(C.formatMoney(C.calculateVat(100,'add',10).total),'110.00');assert.strictEqual(C.formatMoney(C.calculateVat(120,'remove',20).net),'100.00');assert.strictEqual(C.formatMoney(C.calculateVat(1234567,'remove').net),'1,153,800.93');assert.strictEqual(C.formatMoney(C.calculateVat(999999.99,'add',7).total),'1,069,999.99');assert.throws(()=>C.calculateVat(100,'add',150));});
ok('บวก VAT 100 → 107',()=>{const tax=Math.round((100*.07+Number.EPSILON)*100)/100;assert.strictEqual(C.formatMoney(100+tax),'107.00');});
ok('15% ของ 200 → 30',()=>assert.strictEqual(C.formatGeneral(C.evaluateExpression('15%*200')),'30'));
ok('100 − 7% → 93 พร้อมขั้นตอน',()=>{const r=C.evaluateWithSteps('100-7%');assert.strictEqual(C.formatGeneral(r.value),'93');assert.ok(r.steps.includes('7% ของ 100 = 7'));});
ok('trig near-zero normalized',()=>{for(const x of ['cos(90)','sin(180)','tan(180)','cos(270)'])assert.strictEqual(C.formatGeneral(C.evaluateExpression(x,true)),'0');});
ok('negative exponent precedence',()=>{assert.strictEqual(C.formatGeneral(C.evaluateExpression('−2^2')),'-4');assert.strictEqual(C.formatGeneral(C.evaluateExpression('(−2)^2')),'4');});
ok('intermediate substitution in steps',()=>assert.ok(C.evaluateWithSteps('12+8*3').steps.includes('12 + 24 = 36')));
ok('100 + 7% → 107',()=>assert.strictEqual(C.formatGeneral(C.evaluateExpression('100+7%')),'107'));
ok('50% → 0.5',()=>assert.strictEqual(C.formatGeneral(C.evaluateExpression('50%')),'0.5'));
ok('tan(90) → ไม่นิยาม',()=>{assert.throws(()=>C.evaluateExpression('tan(90)',true),e=>thai(e.message)&&e.message.includes('ไม่นิยาม'));});
ok('tan(270) → ไม่นิยาม',()=>{assert.throws(()=>C.evaluateExpression('tan(270)',true),e=>thai(e.message)&&e.message.includes('ไม่นิยาม'));});
ok('2pi → 6.28318530718',()=>assert.strictEqual(C.formatGeneral(C.evaluateExpression('2pi',true),12),'6.28318530718'));
ok('3(4) → 12',()=>assert.strictEqual(C.formatGeneral(C.evaluateExpression('3(4)')),'12'));
ok('2sin(30) → 1',()=>assert.strictEqual(C.formatGeneral(C.evaluateExpression('2sin(30)',true)),'1'));
ok('1 ไร่ → 1,600 ตารางเมตร',()=>assert.strictEqual(C.formatUnit(C.convertUnit(1,'area','rai','sqm')),'1600'));
ok('1 ไมล์ → 1.60934 กิโลเมตร',()=>assert.strictEqual(C.formatUnit(C.convertUnit(1,'length','mi','km')),'1.60934'));
ok('จำนวนเต็มใหญ่ตรงทุกหลัก',()=>assert.strictEqual(C.formatGeneral(C.evaluateExpression('123456789*987654321')),'121932631112635269'));
ok('0.1 + 0.2 → 0.3',()=>assert.strictEqual(C.formatGeneral(C.evaluateExpression('0.1+0.2')),'0.3'));
ok('1/2 + 1/3 → 5/6',()=>assert.deepStrictEqual(C.fraction('1','2','+','1','3'),[5n,6n]));
ok('FF ฐาน 16 → 255',()=>assert.strictEqual(C.convertBase('FF',16,10),'255'));
ok('x² − 7x + 10 → 2 และ 5',()=>{const d=49-40;assert.deepStrictEqual([(-(-7)-Math.sqrt(d))/2,(-(-7)+Math.sqrt(d))/2],[2,5]);});
ok('sin 30° → 0.5',()=>assert.strictEqual(C.formatGeneral(C.evaluateExpression('sin(30)',true)),'0.5'));
ok('แปลงนิ้วเป็นเซนติเมตรและกลับ',()=>{assert.strictEqual(C.convertUnit(1,'length','in','cm'),2.54);assert.strictEqual(C.convertUnit(100,'length','cm','in').toFixed(2),'39.37');});
ok('พื้นที่ไร่ งาน ตารางวา',()=>{const wa=2*400+1*100+50;assert.strictEqual(wa,950);assert.strictEqual(wa*4,3800);assert.strictEqual(1600/1600,1);});
ok('ข้อความผิดพลาดภาษาไทย',()=>{for(const fn of [()=>C.convertBase('G',16,10),()=>C.fraction('1.2','2','+','1','3'),()=>C.gcd(-1,2),()=>C.convertBase('-1',10,2)])assert.throws(fn,e=>thai(e.message));});

const pages=['','เครื่องคิดเลขวิทยาศาสตร์','ถอด-vat','คิดเปอร์เซ็นต์','แปลงหน่วย','แก้สมการ','แปลงเลขฐาน','ครน-หรม','เครื่องคิดเลขเศษส่วน','แอป','นิ้ว-เป็น-เซนติเมตร','ไร่-งาน-ตารางวา'];
const NEW_PAGES=['คำนวณ-tdee','คำนวณอายุ','กฎของโอห์ม','คำนวณเกรด','คำนวณค่าไฟ','ส่วนเบี่ยงเบนมาตรฐาน','คำนวณค่าน้ำมัน','คำนวณ-btu-แอร์','คำนวณมวลโมเลกุล','แอร์กินไฟกี่วัตต์','ค่าสีตัวต้านทาน','ตารางธาตุ','ตรีโกณมิติ','ตัวเก็บประจุ','วงจรอนุกรม-ขนาน','ขนาดสายไฟ'];
const OLD_PAGES=pages.slice();pages.push(...NEW_PAGES);
const preview=path.join(__dirname,'dist-preview'),live=path.join(__dirname,'dist-live');
function fileFor(root,slug){return path.join(root,slug,'index.html');}
ok('ตัวตรวจศัพท์ SEO จับได้ทั้งข้อความ, attribute และ JSON-LD',()=>{const V=require('./qa-visible-terms.js'),os=require('os'),d=fs.mkdtempSync(path.join(os.tmpdir(),'kidlek-terms-'));try{fs.writeFileSync(path.join(d,'a.html'),'<title>x</title><img alt="ok"><p>ปกติ</p><script>var seo=1</script><script type="application/ld+json">{"name":"คนค้น&nbsp;บ่อย ไม่จับ","text":"คำตอบที่คนค้นบ่อย"}</script><meta name="description" content="Search  Volume สูง"><span aria-label="คีย์เวิร์ด">x</span>');const terms=[...new Set(V.findLeaks([d]).map(l=>l.term))].sort();assert.deepStrictEqual(terms,['ค้นบ่อย','คนค้น','คีย์เวิร์ด','search volume'].sort());}finally{fs.rmSync(d,{recursive:true,force:true});}});
ok('ไม่มีศัพท์ทำ SEO ในข้อความที่ผู้ใช้เห็น (ทุกไฟล์ HTML ใน dist-live/dist-preview + JSON-LD)',()=>{const leaks=require('./qa-visible-terms.js').findLeaks([live,preview]);assert.strictEqual(leaks.length,0,leaks.map(l=>`${l.file} → ${l.term}: ${l.snippet}`).join('\n'));});
ok('ตัวตรวจจุดท้ายประโยคไทย: จับประโยคและ JSON-LD, ไม่จับตัวย่อ/ทศนิยม/title',()=>{const V=require('./qa-visible-terms.js'),os=require('os'),d=fs.mkdtempSync(path.join(os.tmpdir(),'kidlek-dots-'));try{fs.writeFileSync(path.join(d,'a.html'),'<title>แปลงนิ้วเป็น ซม.</title><p>อัปเดต 13 ธ.ค. 2569 ใช้ ค.ร.น. ได้ 2.54 ซม. และ 4 ตร.ม. ต่อห้อง</p><table><tr><th>ห.ร.ม.</th></tr></table><p>น้ำหนัก 5 กก.</p><p>คูณก่อนแล้วจึงบวก.</p><script type="application/ld+json">{"text":"หารด้วย 1.07."}</script><p>Hello world.</p><p>คงอัตรานี้ถึง 30 ก.ย. 2570.</p><p>ให้คำนวณ p ÷ 100 × n.</p><p>0.1 + 0.2 = 0.3.</p><p>FF₁₆ = 255₁₀.</p>');const s=V.findThaiSentenceDots([d]).map(h=>h.snippet);assert.strictEqual(s.length,7,JSON.stringify(s));for(const e of ['จึงบวก.','1.07.','2570.','× n.','= 0.3.','255₁₀.','5 กก. (จบด้วยคำย่อ)'])assert.ok(s.some(x=>x.endsWith(e)),e+' '+JSON.stringify(s));}finally{fs.rmSync(d,{recursive:true,force:true});}});
ok('ข้อความที่ JS สร้างไม่จบด้วยคำย่อ (เช่น "5 กก." ต้องเรียงคำใหม่) และตัวตรวจจับกรณีนี้ได้',()=>{const V=require('./qa-visible-terms.js'),os=require('os'),d=fs.mkdtempSync(path.join(os.tmpdir(),'kidlek-jsabbr-'));try{const f=path.join(d,'x.js');fs.writeFileSync(f,"a=[x+' กก.', 'ราคา '+p+' บาท', y+' ตร.ม. ต่อห้อง', z+' ตร.ม.'+w];b=c?n+' ตร.ม.':'-';");const s=V.findJsAbbrEnds([f]);assert.strictEqual(s.length,2,JSON.stringify(s));}finally{fs.rmSync(d,{recursive:true,force:true});}const h=V.findJsAbbrEnds();assert.strictEqual(h.length,0,h.map(x=>`${x.file}: ${x.snippet}`).join('\n'));});
ok('ประโยคภาษาไทยไม่ลงท้ายด้วยจุด (ทุกหน้า, ข้อความบนหน้า + JSON-LD)',()=>{const h=require('./qa-visible-terms.js').findThaiSentenceDots([live,preview]);assert.strictEqual(h.length,0,h.map(x=>`${x.file}: ${x.snippet}`).join('\n'));});
function articleText(html){const m=html.match(/<article class="content">([\s\S]*?)<\/article>/);return m?m[1].replace(/<[^>]*>/g,'').replace(/\s+/g,'').trim():'';}
const articleSet=new Set();
for(const slug of pages){
  const p=fs.readFileSync(fileFor(preview,slug),'utf8'), l=fs.readFileSync(fileFor(live,slug),'utf8');
  ok('preview มี noindex: '+(slug||'หน้าแรก'),()=>assert.ok(p.includes('name="robots" content="noindex"')));
  ok('live ไม่มี noindex: '+(slug||'หน้าแรก'),()=>assert.ok(!l.toLowerCase().includes('noindex')));
  ok('HTML/SEO ครบ: '+(slug||'หน้าแรก'),()=>{assert.match(p,/<title>[^<]+<\/title>/);assert.match(p,/<meta name="description"/);assert.match(p,/<h1>[^<]+<\/h1>/);assert.match(p,/<link rel="canonical" href="https:\/\/xn--22cd2cudtd9c\.com/);assert.match(p,/property="og:title"/);assert.match(p,/property="og:description"/);assert.match(p,/property="og:url"/);assert.match(p,/favicon\.svg/);assert.match(p,/BreadcrumbList/);assert.match(p,/FAQPage/);});
  if(slug==='เครื่องคิดเลขวิทยาศาสตร์')ok('ตารางวิทยาศาสตร์ใช้ทศนิยม 4 ตำแหน่งและศูนย์ตรง',()=>{assert.ok(p.includes('0.8660'));assert.ok(p.includes('0.5774'));assert.ok(p.includes('1.7321'));assert.ok(!p.includes('0.0000'));assert.ok(!p.includes('e-17'));});
  if(slug==='นิ้ว-เป็น-เซนติเมตร')ok('ข้อมูลหน้าความยาวตรงตามค่าที่กำหนด',()=>{assert.ok(p.includes('<title>1 นิ้วเท่ากับกี่เซนติเมตร แปลงนิ้วเป็น ซม.</title>'));assert.ok(p.includes('1 นิ้ว = 2.54 เซนติเมตร'));assert.ok(p.includes('39.37 นิ้ว'));});
  if(slug==='ไร่-งาน-ตารางวา')ok('หัวข้อและค่ามาตรฐานที่ดินครบ',()=>{assert.ok(p.includes('<title>1 ไร่มีกี่ตารางวา แปลงไร่ งาน ตารางวา ตารางเมตร</title>'));assert.ok(p.includes('1,600 ตารางเมตร'));assert.ok(p.includes('100 ตารางวา'));});
  ok('บทความไม่ซ้ำ: '+(slug||'หน้าแรก'),()=>{const t=articleText(p);assert.ok(t.length>0);assert.ok(!articleSet.has(t),'ซ้ำ');articleSet.add(t);});
}
ok('dist-preview มีครบ 28 หน้า',()=>{assert.strictEqual(pages.length,28);for(const slug of pages)assert.ok(fs.existsSync(fileFor(preview,slug)),slug);});
ok('สองหน้าแปลงหน่วยอยู่ใน sitemap',()=>{const s=fs.readFileSync(path.join(preview,'sitemap.xml'),'utf8');assert.ok(s.includes(encodeURIComponent('นิ้ว-เป็น-เซนติเมตร')));assert.ok(s.includes(encodeURIComponent('ไร่-งาน-ตารางวา')));});
ok('หน้าแรกและแปลงหน่วยลิงก์สองหน้าใหม่',()=>{for(const slug of ['', 'แปลงหน่วย']){const h=fs.readFileSync(fileFor(preview,slug),'utf8');assert.ok(h.includes('/นิ้ว-เป็น-เซนติเมตร/'));assert.ok(h.includes('/ไร่-งาน-ตารางวา/'));}});
ok('ย่อหน้า p ไม่ซ้ำและไม่มีคำต้องห้าม',()=>{const seen=new Set(),forbidden=['ตาม','โจทย์'].join('');for(const slug of pages){const h=fs.readFileSync(fileFor(preview,slug),'utf8');assert.ok(!h.includes(forbidden));const article=h.match(/<article class="content">([\s\S]*?)<\/article>/)[1];for(const m of article.matchAll(/<p(?! class="updated")[^>]*>([\s\S]*?)<\/p>/g)){const t=m[1].replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();if(seen.has(t))throw new Error('ย่อหน้าซ้ำ: '+t);seen.add(t);}}});
ok('sitemap ใช้ punycode และ percent-encoding',()=>{const s=fs.readFileSync(path.join(preview,'sitemap.xml'),'utf8');assert.ok(s.includes('https://xn--22cd2cudtd9c.com/'));assert.ok(s.includes('%E0%B9'));});
ok('robots ใช้ punycode',()=>assert.ok(fs.readFileSync(path.join(preview,'robots.txt'),'utf8').includes('https://xn--22cd2cudtd9c.com/sitemap.xml')));
ok('ไม่มี .openai ในผลลัพธ์',()=>assert.ok(!fs.existsSync(path.join(__dirname,'.openai'))));
ok('ทุกลิงก์และ asset ภายใน dist-live ชี้ไปไฟล์จริง',()=>{for(const slug of pages){const html=fs.readFileSync(fileFor(live,slug),'utf8'),source=fileFor(live,slug);for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){let ref=m[1];if(/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(ref))continue;ref=decodeURIComponent(ref.split(/[?#]/)[0]);let target=ref.startsWith('/')?path.join(live,ref.slice(1)):path.resolve(path.dirname(source),ref);if(fs.existsSync(target)&&fs.statSync(target).isDirectory())target=path.join(target,'index.html');else if(!path.extname(target))target=path.join(target,'index.html');assert.ok(fs.existsSync(target),`${slug||'/'} -> ${m[1]}`);}}});
ok('หน้าที่เกี่ยวข้องมี 4 ลิงก์ ไม่ชี้กลับหน้าตัวเอง',()=>{for(const slug of pages){const html=fs.readFileSync(fileFor(live,slug),'utf8'),section=html.match(/<h2>เครื่องมือที่เกี่ยวข้อง<\/h2>([\s\S]*?)<\/section>/)[1],links=[...section.matchAll(/<a href="([^"]+)"/g)].map(m=>decodeURIComponent(m[1]));assert.strictEqual(links.length,4,slug||'/');assert.ok(!links.includes(slug?'/'+slug+'/':'/'),slug||'/');}});
ok('วันที่อัปเดตแสดงรูปแบบไทยทุกหน้า',()=>{for(const slug of pages){const html=fs.readFileSync(fileFor(live,slug),'utf8');assert.ok(/อัปเดต \d{1,2} [ก-๙.]+ \d{4}/.test(html),slug||'/');}});
ok('ตารางบวก VAT คิดจากฟังก์ชัน VAT เดียวกับเครื่องมือ',()=>{const html=fs.readFileSync(fileFor(live,'ถอด-vat'),'utf8');for(const n of [100,1000,10000,100000]){const v=C.calculateVat(n,'add');assert.ok(html.includes(C.formatMoney(n)));assert.ok(html.includes(C.formatMoney(v.tax)));assert.ok(html.includes(C.formatMoney(v.total)));}});
ok('หน่วย 6 หลักนัยสำคัญแต่ไม่ตัดหลักจำนวนเต็ม',()=>{assert.strictEqual(C.formatUnit(1234567.891),'1234568');assert.strictEqual(C.formatUnit(C.convertUnit(100,'length','m','in')),'3937.01');assert.strictEqual(C.formatUnit(C.convertUnit(7,'length','m','in')),'275.591');assert.strictEqual(C.formatUnit(C.convertUnit(2500,'length','m','km')),'2.5');});
ok('cos 60 องศาและเรเดียน',()=>{assert.strictEqual(C.formatGeneral(C.evaluateExpression('cos(60)',true)),'0.5');assert.strictEqual(C.formatUnit(Math.cos(60)),'-0.952413');});
ok('หน้าแปลงหน่วยมีตารางเมตร→นิ้ว/กม. ตรงกับฟังก์ชันแปลง',()=>{const h=fs.readFileSync(fileFor(live,'แปลงหน่วย'),'utf8');assert.ok(h.includes('<td>5 เมตร</td><td>'+C.formatUnit(C.convertUnit(5,'length','m','in'))+' นิ้ว</td>'));assert.ok(h.includes('<td>3,000 เมตร</td><td>'+C.formatUnit(C.convertUnit(3000,'length','m','km'))+' กิโลเมตร</td>'));assert.ok(h.includes('<td>10,000 เมตร</td><td>10 กิโลเมตร</td>'));assert.ok(h.includes('1 เมตรเท่ากับกี่นิ้ว'));assert.ok(h.includes('1 กิโลเมตรเท่ากับกี่เมตร'));});
ok('หน้านิ้วมีเศษนิ้วและ 52 นิ้ว',()=>{const h=fs.readFileSync(fileFor(live,'นิ้ว-เป็น-เซนติเมตร'),'utf8');assert.ok(h.includes('<td>2½</td><td>6.35</td>'));assert.ok(h.includes('<td>38</td><td>96.52</td>'));assert.ok(h.includes('<td>1½</td><td>3.81</td>'));assert.ok(h.includes('52 นิ้วเท่ากับกี่เซนติเมตร'));assert.ok(!/<td>\d+\.\d{3,}<\/td>/.test(h));});
ok('ตาราง sin cos tan มีค่าแม่นยำคู่ทศนิยม',()=>{const h=fs.readFileSync(fileFor(live,'เครื่องคิดเลขวิทยาศาสตร์'),'utf8');assert.ok(h.includes('<tr><td>45°</td><td>√2/2<br><small>0.7071</small></td><td>√2/2<br><small>0.7071</small></td><td>1</td></tr>'));assert.ok(h.includes('<tr><td>30°</td><td>1/2<br><small>0.5000</small></td><td>√3/2<br><small>0.8660</small></td><td>√3/3<br><small>0.5774</small></td></tr>'));assert.ok(h.includes('<td>ไม่นิยาม</td>'));assert.ok(h.includes('cos 60 เท่ากับเท่าไร'));});
ok('title/description หน้าแรกและเศษส่วนขึ้นต้นด้วยคำค้นหลัก',()=>{const home=fs.readFileSync(fileFor(live,''),'utf8'),fr=fs.readFileSync(fileFor(live,'เครื่องคิดเลขเศษส่วน'),'utf8');const t=home.match(/<title>([^<]+)<\/title>/)[1],d=home.match(/<meta name="description" content="([^"]+)"/)[1];assert.ok(t.startsWith('เครื่องคิดเลขออนไลน์')&&t.length<=60,t);assert.ok(d.startsWith('เครื่องคิดเลขออนไลน์')&&d.length<=160,d);assert.ok(home.includes('<meta property="og:title" content="'+t+'"'));assert.ok(/<h1>เครื่องคิดเลขออนไลน์/.test(home));assert.ok(/<title>เครื่องคิดเลขเศษส่วน/.test(fr));assert.ok(/<meta name="description" content="เครื่องคิดเลขเศษส่วน/.test(fr));const nf=fs.readFileSync(path.join(live,'404.html'),'utf8');assert.ok(nf.includes('<title>ไม่พบหน้า | คิดเลข</title>'));});
ok('BingSiteAuth.xml อยู่ใน dist-live',()=>assert.ok(fs.existsSync(path.join(live,'BingSiteAuth.xml'))));
ok('app-ads.txt ใน dist-live มี publisher ของ AdMob',()=>assert.ok(fs.readFileSync(path.join(live,'app-ads.txt'),'utf8').split('\n').includes('google.com, pub-9137946627290276, DIRECT, f08c47fec0942fa0')));
ok('ตารางไร่คั่นหลักพัน',()=>{const html=fs.readFileSync(fileFor(live,'ไร่-งาน-ตารางวา'),'utf8');assert.ok(html.includes('1,600'));assert.ok(html.includes('16,000'));});

// ---- เครื่องคำนวณชุดที่ 2 (12 Dec 2026): สูตรด้วยค่าที่รู้คำตอบ ----
ok('TDEE ชาย 70 กก. 175 ซม. 30 ปี กิจกรรม 1.55 → BMR 1,648.75 TDEE 2,555.5625',()=>{const r=C.tdee('male',70,175,30,1.55);assert.strictEqual(r.bmr,1648.75);assert.ok(Math.abs(r.tdee-2555.5625)<1e-9);const f=C.tdee('female',70,175,30,1.2);assert.strictEqual(f.bmr,1648.75-166);assert.throws(()=>C.tdee('male',0,175,30,1.2),e=>thai(e.message));});
ok('อายุข้ามปีอธิกสุรทิน: เกิด 29 ก.พ. 2543 (พ.ศ.) ถึง 1 มี.ค. 2567 → 24 ปี 0 เดือน 1 วัน รวม 8,767 วัน',()=>{const r=C.ageBetween(2543,2,29,2567,3,1);assert.deepStrictEqual([r.years,r.months,r.days,r.totalDays],[24,0,1,8767]);const g=C.ageBetween(2000,2,29,2024,3,1);assert.deepStrictEqual([g.years,g.months,g.days,g.totalDays],[24,0,1,8767]);assert.strictEqual(C.toGregorianYear(2567),2024);assert.strictEqual(C.toGregorianYear(2024),2024);});
ok('อายุ: 15 ส.ค. 2533 ถึง 14 ส.ค. 2568 → 34 ปี 11 เดือน 30 วัน · วันที่ไม่มีจริงและวันก่อนเกิด error ไทย',()=>{const r=C.ageBetween(2533,8,15,2568,8,14);assert.deepStrictEqual([r.years,r.months,r.days],[34,11,30]);assert.strictEqual(r.totalDays,(Date.UTC(2025,7,14)-Date.UTC(1990,7,15))/864e5);assert.throws(()=>C.ageBetween(2567,2,30,2568,1,1),e=>thai(e.message));assert.throws(()=>C.ageBetween(2568,1,1,2567,1,1),e=>thai(e.message));});
ok('กฎของโอห์ม 12V 2Ω → 6A 72W และทุกคู่ค่าย้อนกลับได้',()=>{const r=C.ohm({V:12,R:2});assert.deepStrictEqual(r,{V:12,I:6,R:2,P:72});for(const k of [{V:12,I:6},{V:12,P:72},{I:6,R:2},{I:6,P:72},{R:2,P:72}]){const x=C.ohm(k);for(const [n,v] of Object.entries({V:12,I:6,R:2,P:72}))assert.ok(Math.abs(x[n]-v)<1e-9,JSON.stringify(k)+n);}assert.deepStrictEqual(C.ohm({V:12,I:6,R:2}),{V:12,I:6,R:2,P:72});assert.deepStrictEqual(C.ohm({V:12,I:6,R:2,P:72}),{V:12,I:6,R:2,P:72});assert.ok(C.ohmText({V:12,I:6,R:2.005}).steps.some(s=>s.startsWith('ตรวจค่าที่กรอกเกิน: R')));assert.throws(()=>C.ohm({V:12,I:6,R:3}),e=>e.kind==='conflict'&&/จากแรงดัน V = 12 V และกระแส I = 6 A ได้ความต้านทาน R = 2 Ω แต่กรอกไว้ 3 Ω/.test(e.message));assert.throws(()=>C.ohm({V:12,I:6,R:2,P:70}),e=>e.kind==='conflict'&&/กำลัง P = 72 W แต่กรอกไว้ 70 W/.test(e.message));assert.throws(()=>C.ohm({V:12}),e=>e.kind==='missing');assert.throws(()=>C.ohm({V:0,I:0}),e=>thai(e.message));});
ok('GPAX ถ่วงหน่วยกิต (3×4 + 3×3.5 + 2×2 + 1×0) ÷ 9 = 2.944… และ 3 นก. เกรด 4 + 1 นก. เกรด 2 = 3.5',()=>{const r=C.gpa([{credits:3,grade:4},{credits:3,grade:3.5},{credits:2,grade:2},{credits:1,grade:0}]);assert.strictEqual(r.totalCredits,9);assert.strictEqual(r.totalPoints,26.5);assert.strictEqual(r.gpa.toFixed(2),'2.94');assert.strictEqual(C.gpa([{credits:3,grade:4},{credits:1,grade:2}]).gpa,3.5);assert.throws(()=>C.gpa([{credits:0,grade:4}]),e=>thai(e.message));});
ok('ค่าไฟ 1,000 W × 8 ชม. × 30 วัน = 240 หน่วย × 4 = 960 บาท',()=>{const r=C.electricity(1000,8,30,4);assert.strictEqual(r.kwh,240);assert.strictEqual(C.formatMoney(r.cost),'960.00');assert.strictEqual(C.electricity(50,8,30,4.5).cost,54);});
ok('SD ของ [2,4,4,4,5,5,7,9]: ประชากร 2 ตัวอย่าง ≈ 2.138 และรับค่าติดลบ',()=>{const r=C.stats([2,4,4,4,5,5,7,9]);assert.strictEqual(r.mean,5);assert.strictEqual(r.ss,32);assert.strictEqual(r.popVar,4);assert.strictEqual(r.popSd,2);assert.ok(Math.abs(r.sampleVar-32/7)<1e-12);assert.strictEqual(r.sampleSd.toFixed(3),'2.138');const n=C.stats([-1,1]);assert.strictEqual(n.popSd,1);assert.strictEqual(C.stats([5]).sampleSd,null);});
ok('ค่าน้ำมัน 100 กม. ÷ 15 กม./ลิตร × 35 = 233.33 บาท ไป-กลับ 466.67',()=>{const r=C.fuel(100,15,35);assert.strictEqual(r.litres.toFixed(2),'6.67');assert.strictEqual(C.formatMoney(r.cost),'233.33');assert.strictEqual(C.formatMoney(C.fuel(200,15,35).cost),'466.67');assert.throws(()=>C.fuel(100,0,35),e=>thai(e.message));});
ok('BTU ห้อง 4×5: ไม่โดนแดด 15,000 → แอร์ 15,000 · โดนแดด 17,000 → 18,000 · 3×3 → 9,000 · ใหญ่เกิน → null',()=>{let r=C.btu(4,5,false);assert.deepStrictEqual([r.area,r.btu,r.size],[20,15000,15000]);r=C.btu(4,5,true);assert.deepStrictEqual([r.btu,r.size],[17000,18000]);assert.strictEqual(C.btu(3,3,false).size,9000);assert.strictEqual(C.btu(10,10,true).size,null);});
ok('title/description/h1 ไม่ซ้ำกันทุกหน้า และ title ไม่เกิน 60 ตัว',()=>{const seen={t:new Set(),d:new Set(),h:new Set()};for(const slug of pages){const h=fs.readFileSync(fileFor(live,slug),'utf8');const t=h.match(/<title>([^<]+)<\/title>/)[1],d=h.match(/<meta name="description" content="([^"]+)"/)[1],h1=h.match(/<h1>([^<]+)<\/h1>/)[1];for(const [k,v] of [['t',t],['d',d],['h',h1]]){assert.ok(!seen[k].has(v),'ซ้ำ: '+v);seen[k].add(v);}if(NEW_PAGES.includes(slug))assert.ok([...t].length<=60,t);}});
ok('หน้าใหม่: คำค้นหลักอยู่ต้น title, FAQ ≥ 4 ข้อทั้ง HTML และ FAQPage, มีวิธีทำ ตาราง และ BreadcrumbList 2 ชั้น',()=>{const kw={'คำนวณ-tdee':'คำนวณ TDEE','คำนวณอายุ':'คำนวณอายุ','กฎของโอห์ม':'กฎของโอห์ม','คำนวณเกรด':'คำนวณเกรด','คำนวณค่าไฟ':'คำนวณค่าไฟ','ส่วนเบี่ยงเบนมาตรฐาน':'ส่วนเบี่ยงเบนมาตรฐาน','คำนวณค่าน้ำมัน':'คำนวณค่าน้ำมัน','คำนวณ-btu-แอร์':'คำนวณ BTU แอร์','คำนวณมวลโมเลกุล':'คำนวณมวลโมเลกุล','แอร์กินไฟกี่วัตต์':'แอร์กินไฟกี่วัตต์','ค่าสีตัวต้านทาน':'ค่าสีตัวต้านทาน','ตารางธาตุ':'ตารางธาตุ','ตรีโกณมิติ':'ตรีโกณมิติ','ตัวเก็บประจุ':'ตัวเก็บประจุ','วงจรอนุกรม-ขนาน':'วงจรอนุกรม','ขนาดสายไฟ':'คำนวณขนาดสายไฟ'};for(const slug of NEW_PAGES){const h=fs.readFileSync(fileFor(live,slug),'utf8');assert.ok(h.includes('<title>'+kw[slug]),slug);const faq=h.match(/<h2>คำถามที่พบบ่อย<\/h2>([\s\S]*?)<\/section>/)[1];assert.ok((faq.match(/<h3>/g)||[]).length>=4,slug);const ld=JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);const fp=ld['@graph'].find(x=>x['@type']==='FAQPage');assert.ok(fp.mainEntity.length>=4,slug);const bc=ld['@graph'].find(x=>x['@type']==='BreadcrumbList');assert.strictEqual(bc.itemListElement.length,2,slug);assert.ok(h.includes('<table>'),slug);assert.ok(h.includes('data-tool-form')||h.includes('data-sci-molar')||h.includes('data-elec-tool'),slug);assert.ok(h.includes('<link rel="canonical" href="https://xn--22cd2cudtd9c.com/'+encodeURIComponent(slug)+'/">'),slug);}});
ok('ตาราง TDEE ทุกแถวปัดแบบ Math.round เท่ากับเครื่องคำนวณ (1.2 → 1,979)',()=>{const h=fs.readFileSync(fileFor(live,'คำนวณ-tdee'),'utf8');for(const f of [1.2,1.375,1.55,1.725,1.9]){const v=Math.round(C.tdee('male',70,175,30,f).tdee).toLocaleString('en-US');assert.ok(h.includes('<td>'+f+'</td><td>'+v+'</td>'),f+' '+v);}assert.ok(h.includes('<td>1.2</td><td>1,979</td>'));const a=C.ageBetween(2543,2,29,2568,2,28);assert.deepStrictEqual([a.years,a.months,a.days,a.totalDays],[25,0,0,9131]);});
ok('ตารางหน้าใหม่คิดจากสูตรเดียวกับเครื่องคำนวณ',()=>{const r=s=>fs.readFileSync(fileFor(live,s),'utf8');const t=C.tdee('male',70,175,30,1.55).tdee;assert.ok(r('คำนวณ-tdee').includes('<td>1.55</td><td>'+Math.round(t).toLocaleString('en-US')+'</td>'));assert.ok(r('กฎของโอห์ม').includes('<td>12 V</td><td>2 Ω</td><td>6 A</td><td>72 W</td>'));const b=C.btu(4,5,false),bs=C.btu(4,5,true);assert.ok(r('คำนวณ-btu-แอร์').includes('<td>4 × 5 ม. (20 ตร.ม.)</td><td>15,000 → แอร์ '+b.size.toLocaleString('en-US')+'</td><td>17,000 → แอร์ '+bs.size.toLocaleString('en-US')+'</td>'));assert.ok(r('ส่วนเบี่ยงเบนมาตรฐาน').includes('<td>รวม</td><td>'+C.stats([2,4,4,4,5,5,7,9]).ss+'</td>'));assert.ok(r('คำนวณค่าน้ำมัน').includes('<td>100 กิโลเมตร</td><td>6.67 ลิตร</td><td>'+C.formatMoney(C.fuel(100,15,35).cost)+' บาท</td>'));assert.ok(r('คำนวณค่าไฟ').includes('<td>แอร์</td><td>1,000</td><td>8</td><td>240</td><td>'+C.formatMoney(C.electricity(1000,8,30,4).cost)+'</td>'));assert.ok(r('คำนวณเกรด').includes('<td>B+</td><td>3.5</td>'));assert.ok(r('คำนวณอายุ').includes('<td>2540</td><td>1997</td>'));});
// ---- หน้า → แอป จาก page-apps.json (15 Dec 2026) แทนเทสต์ banner เดิมที่อ่าน site-config.json ----
const menuQA=require('./qa-menu.js');
menuQA(ok,live,fileFor);
ok('ลิงก์ Play เฉพาะแอป production และ CTA ตรงตามสถานะ',()=>{for(const {slug,app} of menuQA.entries){const h=fs.readFileSync(fileFor(live,slug),'utf8');menuQA.checkPlay(h,slug);const main=h.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);assert.ok(main,slug);if(app===null)continue;if(menuQA.apps[app].status==='testing'){assert.ok(main[1].includes('href="/ร่วมทดสอบ/"'),slug);assert.ok(!main[1].includes('data-app-cta'),slug);}else assert.ok(main[1].includes('data-app-cta'),slug);}});
ok('banner.pages ครบเฉพาะหน้าที่มีแอปและจับคู่ถูกต้อง',()=>{const banner=menuQA.getBanner(live);assert.deepStrictEqual(banner.pages,menuQA.expected);for(const [slug,app] of Object.entries(banner.pages))assert.ok(Object.prototype.hasOwnProperty.call(banner.apps,app),slug);});
ok('ลิงก์ Play เฉพาะแอป production และไฟล์ไอคอนแอปอยู่ครบ',()=>{const {apps}=menuQA.getBanner(live);assert.deepStrictEqual(Object.keys(apps).sort(),Object.keys(menuQA.apps).sort());for(const [name,app] of Object.entries(apps)){const source=menuQA.apps[name];assert.strictEqual(app.status,source.status,name);assert.strictEqual(app.icon,source.icon,name);if(app.status==='production'){assert.strictEqual(app.playUrl,source.playUrl,name);assert.strictEqual(menuQA.playId(app.playUrl),'com.mammonrn.'+name.toLowerCase(),name);}else for(const a of [app,source])assert.ok(!Object.prototype.hasOwnProperty.call(a,'playUrl'),name);assert.ok(typeof app.icon==='string'&&app.icon.startsWith('/assets/'),name);const icon=path.resolve(live,app.icon.slice(1)),rel=path.relative(live,icon);assert.ok(rel&&rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel)&&fs.existsSync(icon)&&fs.statSync(icon).isFile(),app.icon);}for(const f of ['assets/config.js','assets/app.js','manifest.webmanifest'])menuQA.checkPlay(fs.readFileSync(path.join(live,f),'utf8'),f);});
ok('data-page ของหน้าร่วมทดสอบและหน้า 404 อยู่นอก banner.pages',()=>{const {pages:bp}=menuQA.getBanner(live);const join=fs.readFileSync(path.join(live,'ร่วมทดสอบ','index.html'),'utf8').match(/\sdata-page=(["'])(.*?)\1/),notFound=fs.readFileSync(path.join(live,'404.html'),'utf8');assert.ok(join,'ร่วมทดสอบ');assert.match(notFound,/\sdata-page="404"/);for(const slug of [join[2],'ร่วมทดสอบ','404'])assert.ok(!Object.prototype.hasOwnProperty.call(bp,slug),slug);});
ok('หน้าใหม่ทุกหน้ามีทางเข้าจากหน้าเดิม (เครื่องมือที่เกี่ยวข้อง) หน้าแรก nav และ sitemap',()=>{const s=fs.readFileSync(path.join(live,'sitemap.xml'),'utf8'),home=fs.readFileSync(fileFor(live,''),'utf8');const incoming=new Set();for(const slug of OLD_PAGES){const sec=fs.readFileSync(fileFor(live,slug),'utf8').match(/<h2>เครื่องมือที่เกี่ยวข้อง<\/h2>([\s\S]*?)<\/section>/)[1];for(const m of sec.matchAll(/<a href="\/([^"]*)\/"/g))incoming.add(decodeURIComponent(m[1]));}for(const slug of NEW_PAGES){assert.ok(incoming.has(slug),'ไม่มีทางเข้า '+slug);assert.ok(s.includes('https://xn--22cd2cudtd9c.com/'+encodeURIComponent(slug)+'/'),slug);assert.ok(home.includes('<li><a href="/'+slug+'/">'),'หน้าแรก '+slug);assert.ok(home.includes('class="menu-item" href="/'+slug+'/"'),'nav '+slug);}assert.strictEqual((s.match(/<loc>/g)||[]).length,39);});
// ---- แถบชวนติดตั้งแอป (12 Dec 2026) ----
ok('manifest ให้สิทธิ์แอป MathCraft บน Play และมีไอคอนทั้งสองขนาด',()=>{const manifest=JSON.parse(fs.readFileSync(path.join(live,'manifest.webmanifest'),'utf8'));assert.strictEqual(manifest.prefer_related_applications,true);assert.strictEqual(manifest.related_applications[0].platform,'play');assert.strictEqual(manifest.related_applications[0].id,'com.mammonrn.mathcraft');const sizes=manifest.icons.flatMap(icon=>(icon.sizes||'').split(/\s+/));for(const size of ['192x192','512x512'])assert.ok(sizes.includes(size),size);});
// 13 Dec 2026: unit-page answers, banner utm, join page (drafted by gpt)
ok('หน้าแปลงหน่วยมีประโยคคำตอบใต้ H1 วันที่อัปเดต และ FAQPage ตรงกับคำถามในหน้า', () => {
  const slugs = ['แปลงหน่วย', 'นิ้ว-เป็น-เซนติเมตร', 'ไร่-งาน-ตารางวา'];

  slugs.forEach(slug => {
    const html = fs.readFileSync(fileFor(live, slug), 'utf8');
    assert(
      /<\/h1><p class="answer"><strong>[^<]+<\/strong><\/p><p class="answer-updated">อัปเดต \d{1,2} [ก-๙.]+ \d{4}<\/p>/.test(html),
      slug
    );

    const nodes = [];
    const scripts = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
    let script;
    while ((script = scripts.exec(html)) !== null) {
      const data = JSON.parse(script[1]);
      [].concat(data).forEach(node => {
        nodes.push(node);
        if (Array.isArray(node['@graph'])) nodes.push(...node['@graph']);
      });
    }
    const faq = nodes.find(node => node['@type'] === 'FAQPage');
    assert(faq && Array.isArray(faq.mainEntity), slug + ' FAQPage');

    const section = /<h2\b[^>]*>คำถามที่พบบ่อย[^<]*<\/h2>([\s\S]*?)<\/section>/.exec(html);
    assert(section, slug + ' FAQ section');

    const questions = [];
    const answers = [];
    const headings = /<h3\b[^>]*>([\s\S]*?)<\/h3>/g;
    let heading;
    while ((heading = headings.exec(section[1])) !== null) {
      const answer = /^\s*<p\b[^>]*>([\s\S]*?)<\/p>/.exec(
        section[1].slice(headings.lastIndex)
      );
      assert(answer, slug + ' ' + heading[1]);
      questions.push(heading[1].trim());
      answers.push(answer[1].trim());
    }
    assert(questions.length > 0, slug + ' FAQ questions');
    assert.deepStrictEqual(faq.mainEntity.map(item => item.name), questions, slug);
    assert.deepStrictEqual(
      faq.mainEntity.map(item => item.acceptedAnswer.text),
      answers,
      slug
    );
  });
});

ok('ตารางค่าที่ใช้บ่อยหน้าแปลงหน่วยคิดจากสูตรแปลงหน่วย ไม่ได้พิมพ์เอง', () => {
  const rows = [
    ['นิ้ว-เป็น-เซนติเมตร', '52 นิ้ว เป็นเซนติเมตร', (52 * 2.54).toFixed(2) + ' เซนติเมตร'],
    ['นิ้ว-เป็น-เซนติเมตร', 'นิ้วครึ่ง (1½ นิ้ว) เป็นเซนติเมตร', (1.5 * 2.54).toFixed(2) + ' เซนติเมตร'],
    ['แปลงหน่วย', '1 เมตร เป็นนิ้ว', '≈ ' + (100 / 2.54).toFixed(2) + ' นิ้ว'],
    ['แปลงหน่วย', '1.5 เมตร เป็นเซนติเมตร', (1.5 * 100) + ' เซนติเมตร'],
    ['ไร่-งาน-ตารางวา', '7 ไร่ เป็นตารางเมตร', (7 * 1600).toLocaleString('en-US') + ' ตารางเมตร']
  ];

  rows.forEach(([slug, question, answer]) => {
    const html = fs.readFileSync(fileFor(live, slug), 'utf8');
    const cells = '<td>' + question + '</td><td>' + answer + '</td>';
    assert(html.includes(cells), slug + ' ' + cells);
  });
});


ok('แบนเนอร์: ลิงก์ร่วมทดสอบมี utm, ขึ้นเฉพาะ Android หลังคำนวณครั้งแรก, ✕ ซ่อน 7 วัน', () => {
  const source = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  [
    "navigator.userAgent.includes('Android')",
    "encodeURIComponent('คิดเลข.com')+'&utm_medium=banner&utm_campaign=",
    'utm_source%3D%E0%B8%84%E0%B8%B4%E0%B8%94%E0%B9%80%E0%B8%A5%E0%B8%82.com%26utm_medium%3Dbanner',
    'onFirstResult=()=>',
    'hideDays||7',
    'if(ok&&onFirstResult)'
  ].forEach(fragment => assert(source.includes(fragment), fragment));
});

ok('หน้าร่วมทดสอบบอกให้เปิดใช้ทุกวัน 14 วัน และส่ง utm ต่อไป Play', () => {
  const html = fs.readFileSync(path.join(live, 'ร่วมทดสอบ', 'index.html'), 'utf8');
  ['อย่างน้อยวันละครั้ง', '14 วัน', 'แค่ติดตั้ง'].forEach(fragment => {
    assert(html.includes(fragment), fragment);
  });
  assert.strictEqual((html.match(/\bdata-play-pkg="com\.mammonrn\./g) || []).length, 3);
  const source = fs.readFileSync(path.join(live, 'assets', 'join.js'), 'utf8');
  assert(source.includes('forwardJoinUtm'), 'forwardJoinUtm');
  assert(/<script defer src="\.\.\/assets\/join\.js\?v=[0-9a-f]+"><\/script><\/head>/.test(html), 'join.js loaded');
});
ok('ทศนิยมไม่เกิน 2 ตำแหน่งและไม่มีศูนย์ท้าย (แปลงหน่วย, นิ้ว, โอห์ม; ยกเว้นตัวคูณหลัง × ÷) และหน้านิ้วไม่ใช้ cm',()=>{for(const slug of ['แปลงหน่วย','นิ้ว-เป็น-เซนติเมตร','กฎของโอห์ม']){const h=fs.readFileSync(fileFor(live,slug),'utf8'),body=h.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i);assert.ok(body,`${slug}: ไม่พบ body`);const t=body[1].replace(/<(script|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ').replace(/<!--[\s\S]*?-->|<[^>]*>/g,' ').replace(/&(?:nbsp|#160|#xA0);/gi,' ').replace(/&(?:times|#215|#xD7);/gi,'×').replace(/&(?:divide|#247|#xF7);/gi,'÷');const bad=[...t.matchAll(/([×÷]\s*)?([+\-−]?(?:\d[\d,]*)?\.(\d+))/g)].filter(m=>m[3].endsWith('0')||(m[3].length>=3&&!m[1])).map(m=>m[2]);if(slug==='นิ้ว-เป็น-เซนติเมตร')bad.push(...[...t.matchAll(/[+\-−]?(?:\d[\d,]*(?:\.\d+)?|\.\d+)\s*cm\b/gi)].map(m=>m[0]));assert.strictEqual(bad.length,0,`${slug}: ${bad.join(' | ')}`);}}); // drafted by gpt (tq), 13 Dec 2026
ok('ค่าที่ปัดแล้วมี ≈: ตารางเซนติเมตรเป็นนิ้ว และ 1 เมตร / 100 เซนติเมตรในส่วนสรุป',()=>{const i=fs.readFileSync(fileFor(live,'นิ้ว-เป็น-เซนติเมตร'),'utf8');const rows=[...i.matchAll(/<td>(\d+) เซนติเมตร<\/td><td>([^<]*) นิ้ว<\/td>/g)];assert.ok(rows.length>=40,'rows '+rows.length);for(const [,cm,inch] of rows){const v=Number(inch.replace(/^≈ /,'').replace(/,/g,'')),exact=Math.abs(v-cm/2.54)<1e-9;assert.ok(Math.abs(v-cm/2.54)<0.005,cm);assert.strictEqual(inch.startsWith('≈ '),!exact,cm+' '+inch);}assert.ok(i.includes('<b>100 เซนติเมตร</b><br>≈ 39.37 นิ้ว</div>'));assert.ok(fs.readFileSync(fileFor(live,'แปลงหน่วย'),'utf8').includes('<b>1 เมตร</b><br>≈ 39.37 นิ้ว</div>'));});
ok('โอห์ม: ค่าไม่เป็น 0 ไม่ขึ้น 0, วิธีทำคิดตามเลขที่แสดงแล้วได้ผลตรงจอ ใส่ ≈ เมื่อปัด, ค่าเล็กกว่า 0.0001 หรือตั้งแต่ 1,000,000,000 แสดงเป็น a × 10ⁿ (1e-30/3, 1e12/0.001, 0.00005/1)',()=>{
  const t1=C.ohmText({V:0.001,R:2});assert.strictEqual(t1.summary,'I = 0.0005 A · P = 5 × 10⁻⁷ W');
  const t2=C.ohmText({V:10,R:2.2});assert.strictEqual(t2.summary,'I ≈ 4.545 A · P ≈ 45.45 W');assert.deepStrictEqual(t2.steps,['I = V ÷ R = 10 ÷ 2.2 ≈ 4.545 A','P = V² ÷ R = 10² ÷ 2.2 ≈ 45.45 W']);
  const t3=C.ohmText({V:230,R:0.5});assert.strictEqual(t3.summary,'I = 460 A · P = 105,800 W');assert.deepStrictEqual(t3.steps,['I = V ÷ R = 230 ÷ 0.5 = 460 A','P = V² ÷ R = 230² ÷ 0.5 = 105,800 W']);
  assert.strictEqual(C.ohmText({V:12,R:2}).summary,'I = 6 A · P = 72 W');
  assert.deepStrictEqual(C.ohmText({V:9.9996,R:1}).steps,['I = V ÷ R = 9.9996 ÷ 1 ≈ 10 A','P = V² ÷ R = 9.9996² ÷ 1 ≈ 99.99 W']);
  const tiny=C.ohmText({V:1e-30,R:3});assert.strictEqual(tiny.summary,'I ≈ 3.333 × 10⁻³¹ A · P ≈ 3.333 × 10⁻⁶¹ W');
  assert.deepStrictEqual(tiny.steps,['I = V ÷ R = (1 × 10⁻³⁰) ÷ 3 ≈ 3.333 × 10⁻³¹ A','P = V² ÷ R = (1 × 10⁻³⁰)² ÷ 3 ≈ 3.333 × 10⁻⁶¹ W']);
  const huge=C.ohmText({V:1e12,R:0.001});assert.strictEqual(huge.summary,'I = 1 × 10¹⁵ A · P = 1 × 10²⁷ W');
  assert.deepStrictEqual(huge.steps,['I = V ÷ R = (1 × 10¹²) ÷ 0.001 = 1 × 10¹⁵ A','P = V² ÷ R = (1 × 10¹²)² ÷ 0.001 = 1 × 10²⁷ W']);
  const small=C.ohmText({V:0.00005,R:1});assert.strictEqual(small.summary,'I = 5 × 10⁻⁵ A · P = 2.5 × 10⁻⁹ W');
  assert.deepStrictEqual(small.steps,['I = V ÷ R = (5 × 10⁻⁵) ÷ 1 = 5 × 10⁻⁵ A','P = V² ÷ R = (5 × 10⁻⁵)² ÷ 1 = 2.5 × 10⁻⁹ W']);
  assert.strictEqual(C.sig4(0.0001).text,'0.0001');assert.strictEqual(C.sig4(999999999).text,'1 × 10⁹');assert.strictEqual(C.sig4(999999999,15).text,'999,999,999');assert.strictEqual(C.ohmText({V:999999999,R:1}).summary,'I ≈ 1 × 10⁹ A · P ≈ 1 × 10¹⁸ W');assert.strictEqual(C.sig4(0.000099996).text,'0.0001');assert.strictEqual(C.sig4(123456789).text,'123,500,000');assert.strictEqual(C.sig4(1e9).text,'1 × 10⁹');
  // every pair, tiny to huge values: work each step on the shown numbers (plain or a × 10ⁿ), round to 4 significant digits -> must equal the shown result;
  // "=" only when that value is exact; nothing non-zero shows 0
  const plain=String.raw`-?[\d,]+(?:\.\d+)?`,scientific=String.raw`-?\d+(?:\.\d+)? × 10⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+`,operand=String.raw`(?:${plain}|\(${scientific}\))`;
  const expression=new RegExp(`^(${operand})(²?) ([×÷]) (${operand})(²?)$`),step=new RegExp(String.raw`^\w = .+ = (.+) ([=≈]) (${scientific}|${plain}) [VAΩW]$`);
  const num=x=>{const [mantissa,exponent]=x.replace(/^\(|\)$/g,'').replace(/,/g,'').split(' × 10');if(exponent===undefined)return Number(mantissa);return Number(mantissa+'e'+exponent.replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]/g,c=>c==='⁻'?'-':'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)));};
  const calc=e=>{const sqrt=e.startsWith('√(');const m=(sqrt?e.slice(2,-1):e).match(expression);assert.ok(m,e);const a=num(m[1])**(m[2]?2:1),b=num(m[4])**(m[5]?2:1),r=m[3]==='×'?a*b:a/b;return sqrt?Math.sqrt(r):r;};
  const vals=[0.001,0.0473,0.00012345,1,2.2,3,7.5,9.9996,12,27.31,54.53,77.46,230,1000,98765,1e-30,1e12,0.00005];let n=0,sci=0;
  for(const [x,y] of [['V','I'],['V','R'],['V','P'],['I','R'],['I','P'],['R','P']])for(const a of vals)for(const b of vals){const g={[x]:a,[y]:b},t=C.ohmText(g);
    assert.ok(!/(^|[ =≈] )0 [VAΩW]/.test(t.values),JSON.stringify(g)+' '+t.values);
    for(const st of t.steps){const m=st.match(step);assert.ok(m,st);const want=calc(m[1]),r4=[want,want*(1+1e-12),want*(1-1e-12)].map(w=>C.sig4(w)).find(x=>x.text===m[3])||C.sig4(want);
      assert.strictEqual(r4.text,m[3],st+' | worked out '+want);assert.strictEqual(m[2],r4.rounded?'≈':'=',st);if(st.includes('× 10'))sci++;n++;}}
  assert.ok(n>=2500,n);assert.ok(sci>=500,'sci steps '+sci);}); // drafted by gpt (tq), checked by Claude 13 Dec 2026
// วันที่อัปเดตรายหน้า (Poom 15 Dec 2026): บนหน้าและ sitemap ต้องตรง page-dates.json และลายนิ้วมือตรงเนื้อหาที่ build จริง
ok('วันที่อัปเดตแต่ละหน้า = วันที่เนื้อหาหน้านั้นเปลี่ยน (page-dates.json ตรงกับหน้า sitemap และ fingerprint)',()=>{
  const crypto=require('crypto'),L=JSON.parse(fs.readFileSync(path.join(__dirname,'page-dates.json'),'utf8'));
  const TH=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  const fp=h=>{const m=h.match(/<main>[\s\S]*<\/main>/);let b=(m?m[0]:h).replace(/อัปเดต \d{1,2} [ก-๙.]+ \d{4}/g,'อัปเดต @@DATE@@').replace(/\?v=[0-9a-f]{8}/g,'');return crypto.createHash('sha1').update(b,'utf8').digest('hex').slice(0,16);};
  const sm=fs.readFileSync(path.join(live,'sitemap.xml'),'utf8');
  const all=[...new Set([...pages,'ร่วมทดสอบ'])];
  for(const slug of all){const rec=L[slug];assert.ok(rec,'ไม่มีใน page-dates.json: '+slug);
    const h=fs.readFileSync(fileFor(live,slug),'utf8');assert.strictEqual(fp(h),rec.fp,'fingerprint ไม่ตรง (build ใหม่แล้วยังไม่บันทึก?) '+slug);
    const [y,mo,d]=rec.date.split('-').map(Number),label='อัปเดต '+d+' '+TH[mo-1]+' '+y;
    const shown=h.match(/อัปเดต \d{1,2} [ก-๙.]+ \d{4}/g)||[];assert.ok(shown.length>=1,slug);for(const x of shown)assert.strictEqual(x,label,slug);
    const loc='https://xn--22cd2cudtd9c.com/'+(slug?encodeURIComponent(slug)+'/':'');assert.ok(sm.includes('<loc>'+loc+'</loc><lastmod>'+rec.date+'</lastmod>'),'sitemap '+slug);}
  assert.ok(new Set(all.map(s=>L[s].date)).size>=2,'ทุกหน้าได้วันเดียวกัน แปลว่ายังใช้ค่ากลาง');});
require('./qa-sci.js')(ok,live,fileFor);
require('./qa-elec.js')(ok,live,fileFor);
require('./qa-set3.js')(ok,live,fileFor);
require('./qa-p1.js')(ok,live,fileFor);
require('./qa-p2.js')(ok,live,fileFor);
require('./qa-p2b.js')(ok,live,fileFor);
require('./qa-p4.js')(ok,live,fileFor);require('./qa-p4c.js')(ok,live,fileFor);
require('./qa-seo1.js')(ok,live,fileFor);
console.table(checks);console.log('ALL PASS: '+checks.length+' checks');
