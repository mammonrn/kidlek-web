(function(root){
  'use strict';
  const FUNCTIONS = new Set(['sin','cos','tan','sqrt','ln','log']);
  const CONSTANTS = new Set(['pi','e']);
  const isBig = v => typeof v === 'bigint';
  const asNum = v => isBig(v) ? Number(v) : v;
  const cleanZero = v => (typeof v === 'number' && Object.is(v,-0)) ? 0 : v;

  function error(message){ throw new Error(message); }
  function formatGeneral(value, significant=12){
    if (isBig(value)) return value.toString();
    value = cleanZero(Number(value));
    if (!Number.isFinite(value)) return 'ไม่เป็นจำนวนจริง';
    if (Number.isInteger(value) && Math.abs(value) < 1e21) return String(value);
    if (Math.abs(value) < 1e-12) return '0';
    const intDigits=Math.abs(value)>=1?Math.floor(Math.log10(Math.abs(value)))+1:0;
    return String(Number(value.toPrecision(Math.min(100,Math.max(significant,intDigits)))));
  }
  function formatUnit(value){ return formatGeneral(value,6); }
  // 15 Dec 2026 (P2-ข): ค่าหน่วยแบบคั่นหลักพันเสมอ ค่าที่ใหญ่หรือเล็กมากใช้รูป × 10 ยกกำลัง
  function groupUnit(value,sig=6){const s=formatGeneral(value,sig);if(/e/i.test(s)){const m=Number(value).toExponential(5).split('e');return Number(m[0])+' × 10'+String(Number(m[1])).replace(/-/,'⁻').replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);}
    const neg=s.startsWith('-'),p=(neg?s.slice(1):s).split('.');p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');return (neg?'−':'')+p.join('.');}
  function formatMoney(value){
    value = Number(value);
    if (!Number.isFinite(value)) return 'ไม่เป็นจำนวนเงิน';
    const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
    const fixed = rounded.toFixed(2).split('.');
    fixed[0] = fixed[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return fixed.join('.');
  }

  function calculateVat(amount,action='remove',rate=7){
    const n=Number(amount);if(!Number.isFinite(n))error('กรุณากรอกจำนวนเงินให้ถูกต้อง');
    const r=Number(rate);if(!Number.isFinite(r)||r<0||r>100)error('อัตรา VAT ต้องอยู่ระหว่าง 0 ถึง 100');
    if(action==='add'){const tax=Math.round((n*(r/100)+Number.EPSILON)*100)/100;return {net:n,tax,total:n+tax};}
    const net=n/(1+r/100);return {net,tax:n-net,total:n};
  }

  function tokenize(input){
    input = String(input ?? '').replace(/[−–]/g,'-').replace(/×/g,'*').replace(/÷/g,'/').trim();
    if (!input) error('กรุณากรอกโจทย์');
    const raw=[]; let i=0;
    while(i<input.length){
      if (/\s/.test(input[i])) { i++; continue; }
      const rest=input.slice(i);
      const number=rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);
      if(number){ raw.push({t:'num',v:number[0]}); i+=number[0].length; continue; }
      const word=rest.match(/^[a-z]+/i);
      if(word){
        const name=word[0].toLowerCase();
        if(!FUNCTIONS.has(name) && !CONSTANTS.has(name)) error('ไม่รู้จักคำว่า '+word[0]);
        raw.push({t:'id',v:name}); i+=word[0].length; continue;
      }
      const ch=input[i];
      if('+-*/^%!'.includes(ch)) raw.push({t:'op',v:ch});
      else if(ch==='('||ch===')') raw.push({t:ch,v:ch});
      else error('พบตัวอักษรหรือสัญลักษณ์ที่ไม่รองรับ: '+ch);
      i++;
    }
    const out=[];
    const canEnd = x => x && (x.t==='num'||x.t===')'||(x.t==='id'&&CONSTANTS.has(x.v))||x.t==='postfix');
    const canStart = x => x && (x.t==='num'||x.t==='('||(x.t==='id'&& (CONSTANTS.has(x.v)||FUNCTIONS.has(x.v))));
    for(let j=0;j<raw.length;j++){
      const prev=raw[j-1], cur=raw[j];
      if(canEnd(prev) && canStart(cur) && !(prev?.t==='id'&&FUNCTIONS.has(prev.v)&&cur.t==='(')) out.push({t:'op',v:'*',implicit:true});
      out.push(cur);
    }
    return out;
  }

  function parse(input){
    const tokens=tokenize(input); let p=0;
    const peek=()=>tokens[p];
    const take=(v)=>{ if(!peek() || (v && peek().v!==v && peek().t!==v)) error('รูปแบบโจทย์ไม่ถูกต้อง'); return tokens[p++]; };
    function addSub(){
      let left=mul();
      while(peek()?.t==='op' && (peek().v==='+'||peek().v==='-')){
        const op=take().v, right=mul();
        left = right.percent ? {k:'percent-change',op,left,right} : {k:'binary',op,left,right};
      }
      return left;
    }
    function mul(){
      let left=unary();
      while(peek()?.t==='op' && (peek().v==='*'||peek().v==='/')){
        const op=take().v, right=unary(); left={k:'binary',op,left,right};
      }
      return left;
    }
    function power(){
      let left=postfix();
      if(peek()?.t==='op' && peek().v==='^'){ take(); left={k:'binary',op:'^',left,right:unary()}; }
      return left;
    }
    function unary(){
      if(peek()?.t==='op' && (peek().v==='+'||peek().v==='-')){ const op=take().v; return {k:'unary',op,child:unary()}; }
      return power();
    }
    function postfix(){
      let node=primary();
      while(peek()?.t==='op' && (peek().v==='%'||peek().v==='!')){ const op=take().v; node=op==='%'?{k:'percent',child:node,percent:true}:{k:'factorial',child:node}; }
      return node;
    }
    function primary(){
      const token=peek(); if(!token) error('ใส่ตัวเลขให้ครบ');
      if(token.t==='num'){ take(); return {k:'num',raw:token.v}; }
      if(token.t==='('){ take('('); const n=addSub(); if(!peek()||peek().t!==')') error('วงเล็บไม่ครบ'); take(')'); return {k:'group',child:n}; }
      if(token.t==='id'){
        take();
        if(CONSTANTS.has(token.v)) return {k:'constant',name:token.v};
        if(!peek()||peek().t!=='(') error('ฟังก์ชัน '+token.v+' ต้องมีวงเล็บ');
        take('('); const child=addSub(); if(!peek()||peek().t!==')') error('วงเล็บไม่ครบ'); take(')'); return {k:'function',name:token.v,child};
      }
      error('รูปแบบโจทย์ไม่ถูกต้อง');
    }
    const ast=addSub(); if(p<tokens.length) error('รูปแบบโจทย์ไม่ถูกต้อง'); return ast;
  }

  function factorial(value){
    if(isBig(value)){ if(value<0n||value>170n) error('แฟกทอเรียลใช้ได้กับจำนวนเต็ม 0 ถึง 170'); let out=1n; for(let i=2n;i<=value;i++)out*=i; return out; }
    if(!Number.isInteger(value)||value<0||value>170) error('แฟกทอเรียลใช้ได้กับจำนวนเต็ม 0 ถึง 170');
    let out=1; for(let i=2;i<=value;i++)out*=i; return out;
  }
  function evalAst(node,degrees=false){
    switch(node.k){
      case 'num': return /^\d+$/.test(node.raw)?BigInt(node.raw):Number(node.raw);
      case 'constant': return node.name==='pi'?Math.PI:Math.E;
      case 'group': return evalAst(node.child,degrees);
      case 'unary': { const v=evalAst(node.child,degrees); return node.op==='-'?(isBig(v)?-v:-v):v; }
      case 'percent': return asNum(evalAst(node.child,degrees))/100;
      case 'factorial': return factorial(evalAst(node.child,degrees));
      case 'function': {
        const raw=asNum(evalAst(node.child,degrees));
        if(node.name==='sqrt'){ if(raw<0) error('รากที่สองของจำนวนติดลบไม่มีคำตอบจริง'); return Math.sqrt(raw); }
        if(node.name==='ln'||node.name==='log'){ if(raw<=0) error('ลอการิทึมรับเฉพาะจำนวนที่มากกว่า 0'); return node.name==='ln'?Math.log(raw):Math.log10(raw); }
        const angle=degrees?raw*Math.PI/180:raw;
        if(node.name==='tan' && degrees && Math.abs(Math.cos(angle))<1e-12) error('tan('+formatGeneral(raw)+'°) ไม่นิยาม');
        const result=node.name==='sin'?Math.sin(angle):node.name==='cos'?Math.cos(angle):Math.tan(angle);
        return Math.abs(result)<1e-12?0:result;
      }
      case 'percent-change': { const a=asNum(evalAst(node.left,degrees)), pct=asNum(evalAst(node.right,degrees)); return node.op==='+'?a+a*pct:a-a*pct; }
      case 'binary': {
        const a=evalAst(node.left,degrees), b=evalAst(node.right,degrees);
        if(node.op==='+'){ return isBig(a)&&isBig(b)?a+b:asNum(a)+asNum(b); }
        if(node.op==='-'){ return isBig(a)&&isBig(b)?a-b:asNum(a)-asNum(b); }
        if(node.op==='*'){ return isBig(a)&&isBig(b)?a*b:asNum(a)*asNum(b); }
        if(node.op==='/'){ const bn=asNum(b); if(bn===0) error('หารด้วยศูนย์ไม่ได้'); if(isBig(a)&&isBig(b)&&a%b===0n)return a/b; return asNum(a)/bn; }
        if(node.op==='^'){ if(isBig(a)&&isBig(b)&&b>=0n&&b<=10000n)return a**b; return asNum(a)**asNum(b); }
      }
    }
    error('คำนวณไม่ได้');
  }

  function nodeLabel(node,degrees=false){
    if(node.k==='num')return node.raw; if(node.k==='constant')return node.name==='pi'?'π':'e';
    if(node.k==='group')return '('+nodeLabel(node.child,degrees)+')';
    if(node.k==='percent')return nodeLabel(node.child,degrees)+'%';
    if(node.k==='factorial')return nodeLabel(node.child,degrees)+'!';
    if(node.k==='unary')return node.op+nodeLabel(node.child,degrees);
    if(node.k==='function')return node.name+'('+nodeLabel(node.child,degrees)+')';
    const op=node.k==='percent-change'?node.op:({'*':'×','/':'÷','^':'^','+':'+','-':'−'}[node.op]||node.op);
    return nodeLabel(node.left,degrees)+' '+op+' '+nodeLabel(node.right,degrees);
  }
  function evaluateWithSteps(input,degrees=false){
    const ast=parse(input), steps=[];
    function walk(node){
      if(['num','constant'].includes(node.k)) return evalAst(node,degrees);
      if(node.k==='group') return walk(node.child);
      if(node.k==='percent-change'){
        const base=walk(node.left), pct=walk(node.right), part=asNum(base)*asNum(pct);
        steps.push(formatGeneral(asNum(pct)*100)+'% ของ '+formatGeneral(base)+' = '+formatGeneral(part));
        const value=evalAst(node,degrees);steps.push(formatGeneral(base)+' '+(node.op==='+'?'+':'−')+' '+formatGeneral(part)+' = '+formatGeneral(value));return value;
      }
      if(node.k==='unary'||node.k==='percent'||node.k==='factorial'||node.k==='function'){
        const child=walk(node.child); const value=evalAst(node,degrees);
        if(node.k==='function'||node.k==='factorial'||node.k==='percent') steps.push(nodeLabel(node,degrees)+' = '+formatGeneral(value));
        return value;
      }
      const a=walk(node.left), b=walk(node.right), value=evalAst(node,degrees);
      const left=['num','constant'].includes(node.left.k)?nodeLabel(node.left,degrees):formatGeneral(a);
      const right=['num','constant'].includes(node.right.k)?nodeLabel(node.right,degrees):formatGeneral(b);
      steps.push(left+' '+(node.k==='percent-change'?node.op:({'*':'×','/':'÷','^':'^','+':'+','-':'−'}[node.op]||node.op))+' '+right+' = '+formatGeneral(value));
      return value;
    }
    const value=walk(ast); return {value,steps};
  }

  function gcd(a,b){
    if(!Number.isInteger(Number(a))||!Number.isInteger(Number(b))||Number(a)<0||Number(b)<0) error('กรุณากรอกจำนวนเต็มที่ไม่ติดลบ');
    a=BigInt(a);b=BigInt(b);while(b){const t=a%b;a=b;b=t;}return a;
  }
  function lcm(a,b){a=BigInt(a);b=BigInt(b);if(a===0n||b===0n)return 0n;return (a/gcd(a,b))*(b<0n?-b:b);}
  function normalizeFraction(n,d){ if(!/^-?\d+$/.test(String(n))||!/^\d+$/.test(String(d)))error('เศษส่วนต้องใช้จำนวนเต็มเท่านั้น'); n=BigInt(n);d=BigInt(d);if(d===0n)error('ส่วนของเศษส่วนห้ามเป็นศูนย์');if(n<0n||d<0n)error('เศษส่วนต้องไม่ติดลบ');const g=gcd(n,d);return [n/g,d/g]; }
  function fraction(a,b,op,c,d){ const [n1,d1]=normalizeFraction(a,b),[n2,d2]=normalizeFraction(c,d);let n,den;if(op==='+'){n=n1*d2+n2*d1;den=d1*d2}else if(op==='-'){n=n1*d2-n2*d1;den=d1*d2}else if(op==='×'){n=n1*n2;den=d1*d2}else{if(n2===0n)error('ตัวหารของเศษส่วนห้ามเป็นศูนย์');n=n1*d2;den=d1*n2}if(n<0n)error('ผลลัพธ์เศษส่วนติดลบไม่รองรับในเครื่องมือนี้');return normalizeFraction(n,den); }
  const DIGITS='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function parseBase(text,base){ if(!/^\d+$/.test(String(base))||Number(base)<2||Number(base)>36)error('ฐานต้องอยู่ระหว่าง 2 ถึง 36'); if(!/^[0-9a-z]+$/i.test(String(text)))error('เลขฐานรับเฉพาะตัวเลขและ A ถึง Z ที่ไม่ติดลบ');const b=BigInt(base);let out=0n;for(const ch of String(text).toUpperCase()){const v=DIGITS.indexOf(ch);if(v<0||v>=Number(base))error('ตัวเลขนี้ใช้ไม่ได้กับฐาน '+base);out=out*b+BigInt(v)}return out; }
  function convertBase(text,from,to){const v=parseBase(text,from),b=Number(to);if(!Number.isInteger(b)||b<2||b>36)error('ฐานปลายทางต้องอยู่ระหว่าง 2 ถึง 36');return v.toString(b).toUpperCase();}

  const UNIT_TABLE={length:{m:1,km:1000,cm:.01,mm:.001,in:.0254,ft:.3048,yd:.9144,mi:1609.344,khuep:.25,sok:.5,wa:2,sen:40},area:{sqm:1,sqwa:4,ngan:400,rai:1600,acre:4046.8564224},volume:{l:1,ml:.001},mass:{kg:1,g:.001,lb:.45359237},time:{s:1,min:60,h:3600,day:86400},speed:{mps:1,kph:.2777777777777778,mph:.44704},power:{W:1,kW:1000,hp:745.6999,PS:735.4988,BTUh:.2930711},data:{bit:.125,B:1,KB:1e3,MB:1e6,GB:1e9,TB:1e12,KiB:1024,MiB:1048576,GiB:1073741824,TiB:1099511627776}};
  function convertUnit(value,category,from,to){if(value===''||value===null||value===undefined||String(value).trim()==='')error('พิมพ์ตัวเลขที่ต้องการแปลงก่อน ช่องว่างไม่นับเป็นศูนย์');const n=Number(value);if(n===Infinity||n===-Infinity)error('ตัวเลขใหญ่เกินกว่าที่คำนวณได้ (ค่าสูงสุดที่เบราว์เซอร์คำนวณได้ราว 1.8 × 10³⁰⁸) ลองใส่ค่าที่เล็กลงหรือเลือกหน่วยปลายทางที่ใหญ่ขึ้น');if(!Number.isFinite(n))error('กรุณากรอกตัวเลขสำหรับแปลงหน่วย');if(category==='temp'){const t=from===to?n:from==='c'&&to==='f'?n*9/5+32:from==='f'&&to==='c'?(n-32)*5/9:NaN;if(Number.isNaN(t))error('เลือกหน่วยอุณหภูมิให้ถูกต้อง');if(!Number.isFinite(t))error('ตัวเลขใหญ่เกินกว่าที่คำนวณได้ (ค่าสูงสุดที่เบราว์เซอร์คำนวณได้ราว 1.8 × 10³⁰⁸) ลองใส่ค่าที่เล็กลงหรือเลือกหน่วยปลายทางที่ใหญ่ขึ้น');return t;}if(!UNIT_TABLE[category]||UNIT_TABLE[category][from]===undefined||UNIT_TABLE[category][to]===undefined)error('หน่วยที่เลือกไม่รองรับ');const r=n*UNIT_TABLE[category][from]/UNIT_TABLE[category][to];if(!Number.isFinite(r))error('ตัวเลขใหญ่เกินกว่าที่คำนวณได้ (ค่าสูงสุดที่เบราว์เซอร์คำนวณได้ราว 1.8 × 10³⁰⁸) ลองใส่ค่าที่เล็กลงหรือเลือกหน่วยปลายทางที่ใหญ่ขึ้น');return r;}
  root.KidlekCore={tokenize,parse,evalAst,evaluateExpression:(x,d)=>evalAst(parse(x),d),evaluateWithSteps,formatGeneral,formatUnit,groupUnit,formatMoney,calculateVat,factorial,gcd,lcm,normalizeFraction,fraction,parseBase,convertBase,convertUnit};
  if(typeof module!=='undefined')module.exports=root.KidlekCore;
})(typeof window!=='undefined'?window:globalThis);
// ---- เครื่องคำนวณชุดที่ 2 (12 Dec 2026: TDEE อายุ โอห์ม เกรด ค่าไฟ SD ค่าน้ำมัน BTU) ร่างโดย gpt ตรวจแก้โดย Claude ----
(function(root){
  'use strict';
  const core=root.KidlekCore;
  function fail(m){throw new Error(m);}
  function nonNeg(...vs){for(const v of vs)if(typeof v!=='number'||!Number.isFinite(v)||v<0)fail('กรุณากรอกตัวเลขที่ไม่ติดลบให้ครบ');}
  function positive(...vs){nonNeg(...vs);for(const v of vs)if(v===0)fail('ค่านี้ต้องมากกว่าศูนย์');}
  function div(a,b){if(b===0)fail('หารด้วยศูนย์ไม่ได้ ตรวจค่าที่กรอกอีกครั้ง');return a/b;}
  // BMR สูตร Mifflin-St Jeor: 10w + 6.25h − 5a + 5 (ชาย) / − 161 (หญิง) · TDEE = BMR × ตัวคูณกิจกรรม
  function tdee(sex,weightKg,heightCm,age,factor){positive(weightKg,heightCm,age,factor);if(age<10||age>120)fail('อายุต้องอยู่ระหว่าง 10 ถึง 120 ปี');if(weightKg<20||weightKg>400)fail('น้ำหนักต้องอยู่ระหว่าง 20 ถึง 400 กิโลกรัม');if(heightCm<100||heightCm>250)fail('ส่วนสูงต้องอยู่ระหว่าง 100 ถึง 250 เซนติเมตร');if(sex!=='male'&&sex!=='female')fail('กรุณาเลือกเพศ');const bmr=10*weightKg+6.25*heightCm-5*age+(sex==='male'?5:-161);if(bmr<=0)fail('ข้อมูลที่กรอกให้ค่า BMR ไม่สมเหตุสมผล ตรวจน้ำหนัก ส่วนสูง และอายุ');return {bmr,tdee:bmr*factor};}
  function toGregorianYear(y){if(!Number.isInteger(y)||y<1)fail('กรุณากรอกปีเป็นตัวเลขจำนวนเต็ม');return y>2400?y-543:y;}
  function utc(y,m,d){const t=new Date(Date.UTC(2000,m-1,d));t.setUTCFullYear(y);return t;}
  function realDate(y,m,d){if(!Number.isInteger(m)||m<1||m>12||!Number.isInteger(d)||d<1||d>31)fail('วันที่ไม่ถูกต้อง');const t=new Date(Date.UTC(2000,0,1));t.setUTCFullYear(y,m-1,d);if(t.getUTCFullYear()!==y||t.getUTCMonth()!==m-1||t.getUTCDate()!==d)fail('วันที่ไม่ถูกต้อง: เดือนนี้ไม่มีวันที่ '+d);return t;}
  // อายุแบบปฏิทิน: นับเดือนเต็มจากวันเกิด (วันที่ไม่มีในเดือนนั้น เช่น 29 ก.พ. ใช้วันสุดท้ายของเดือน) แล้วนับวันที่เหลือ
  function ageBetween(by,bm,bd,ty,tm,td){
    const birthYear=toGregorianYear(by),targetYear=toGregorianYear(ty);
    const birth=realDate(birthYear,bm,bd),target=realDate(targetYear,tm,td);
    if(target<birth)fail('วันที่ที่ใช้คำนวณต้องไม่อยู่ก่อนวันเกิด');
    function monthsAfter(k){const idx=bm-1+k,y=birthYear+Math.floor(idx/12),m=idx%12+1;const last=new Date(Date.UTC(2000,m,0));last.setUTCFullYear(y,m,0);const t=new Date(Date.UTC(2000,0,1));t.setUTCFullYear(y,m-1,Math.min(bd,last.getUTCDate()));return t;}
    let k=(targetYear-birthYear)*12+tm-bm,anchor=monthsAfter(k);
    if(anchor>target){k-=1;anchor=monthsAfter(k);}
    const DAY=86400000;
    return {years:Math.floor(k/12),months:k%12,days:Math.round((target-anchor)/DAY),totalDays:Math.round((target-birth)/DAY),birthYear,targetYear};
  }
  // กฎของโอห์ม V = IR และ P = VI: รับค่าที่รู้ 2 ค่าพอดี
  // ข้อผิดพลาดแยกชนิด (missing = กรอกไม่พอ · conflict = กรอกเกินแล้วขัดกัน)
  function kfail(kind,m){const e=new Error(m);e.kind=kind;throw e;}
  // กฎของโอห์ม กรอก 2-4 ค่า: คำนวณจากคู่แรกที่ใช้ได้ แล้วตรวจค่าที่กรอกเกิน (คลาดได้ 0.5% จากการปัดเศษ) ขัดกัน = ไม่แสดงผล
  const OHM_NAMES={V:'แรงดัน V',I:'กระแส I',R:'ความต้านทาน R',P:'กำลัง P'},OHM_UNITS={V:'V',I:'A',R:'Ω',P:'W'};
  function ohmSolve(input){
    const g=input||{},keys=['V','I','R','P'],known=keys.filter(k=>g[k]!==undefined&&g[k]!==null);
    if(known.length<2)kfail('missing','กรอกค่าที่รู้อย่างน้อย 2 ช่อง ตอนนี้กรอกไว้ '+known.length+' ช่อง');
    nonNeg(...known.map(k=>g[k]));
    const base=known.slice(0,2),pv={};base.forEach(k=>{pv[k]=g[k];});
    const r=ohm2(pv),bad=[],ok=[];
    known.slice(2).forEach(k=>{
      const want=r[k],typed=g[k];
      if(!Number.isFinite(want)||Math.abs(want-typed)>Math.abs(want)*0.005+1e-12)bad.push('ได้'+OHM_NAMES[k]+' = '+sig4(want,4).text+' '+OHM_UNITS[k]+' แต่กรอกไว้ '+sig4(typed,4).text+' '+OHM_UNITS[k]);
      else ok.push(k);
    });
    if(bad.length)kfail('conflict','ค่าที่กรอกขัดกัน: จาก'+base.map(k=>OHM_NAMES[k]+' = '+sig4(g[k],4).text+' '+OHM_UNITS[k]).join(' และ')+' '+bad.join(' · ')+' ลบค่าที่ไม่แน่ใจออก แล้วกดคำนวณใหม่');
    return {r,base,ok};
  }
  function ohm(input){const {r}=ohmSolve(input);return r;}
  function ohm2(input){
    let {V,I,R,P}=input||{};const known=[V,I,R,P].filter(v=>v!==undefined&&v!==null);
    if(known.length!==2)fail('กรอกค่าที่รู้ 2 ช่องพอดี แล้วเว้นว่างอีก 2 ช่อง');nonNeg(...known);
    const has=v=>v!==undefined&&v!==null;
    if(has(V)&&has(I)){R=div(V,I);P=V*I;}
    else if(has(V)&&has(R)){I=div(V,R);P=V*I;}
    else if(has(V)&&has(P)){I=div(P,V);R=div(V*V,P);}
    else if(has(I)&&has(R)){V=I*R;P=V*I;}
    else if(has(I)&&has(P)){V=div(P,I);R=div(P,I*I);}
    else {I=Math.sqrt(div(P,R));V=I*R;}
    return {V,I,R,P};
  }
  // GPA = Σ(หน่วยกิต × เกรด) ÷ Σหน่วยกิต
  function gpa(rows){if(!Array.isArray(rows)||!rows.length)fail('กรุณาใส่อย่างน้อย 1 วิชา');let totalCredits=0,totalPoints=0;for(const r of rows){nonNeg(r.credits,r.grade);if(r.grade>4)fail('เกรดต้องอยู่ระหว่าง 0 ถึง 4');totalCredits+=r.credits;totalPoints+=r.credits*r.grade;}if(totalCredits===0)fail('หน่วยกิตรวมต้องมากกว่าศูนย์');return {totalCredits,totalPoints,gpa:totalPoints/totalCredits};}
  // หน่วย (kWh) = วัตต์ × ชั่วโมง/วัน × วัน ÷ 1,000 · ค่าไฟ = หน่วย × ค่าไฟต่อหน่วย
  function electricity(watt,hoursPerDay,days,rate){nonNeg(watt,hoursPerDay,days,rate);if(hoursPerDay>24)fail('ชั่วโมงต่อวันต้องไม่เกิน 24');const kwh=watt*hoursPerDay*days/1000;return {kwh,cost:kwh*rate};}
  // ค่าเฉลี่ย ความแปรปรวน และ SD แบบประชากร (หาร n) และตัวอย่าง (หาร n − 1)
  function stats(values){if(!Array.isArray(values)||!values.length)fail('กรุณากรอกข้อมูลอย่างน้อย 1 ค่า');for(const v of values)if(typeof v!=='number'||!Number.isFinite(v))fail('ข้อมูลต้องเป็นตัวเลขทุกค่า');const n=values.length,sum=values.reduce((a,b)=>a+b,0),mean=sum/n,ss=values.reduce((a,v)=>a+(v-mean)*(v-mean),0),popVar=ss/n,sampleVar=n>1?ss/(n-1):null;return {n,sum,mean,ss,popVar,popSd:Math.sqrt(popVar),sampleVar,sampleSd:sampleVar===null?null:Math.sqrt(sampleVar)};}
  // ลิตร = ระยะทาง ÷ กม./ลิตร · ค่าน้ำมัน = ลิตร × ราคาต่อลิตร
  function fuel(distanceKm,kmPerLitre,pricePerLitre){nonNeg(distanceKm,pricePerLitre);positive(kmPerLitre);const litres=distanceKm/kmPerLitre;return {litres,cost:litres*pricePerLitre};}
  // BTU = กว้าง × ยาว × ตัวคูณ (750 ไม่โดนแดด / 850 โดนแดด) · ขนาดแอร์ = ขนาดที่ขายทั่วไปที่เล็กที่สุดซึ่งไม่ต่ำกว่าค่าที่คำนวณ
  const BTU_SIZES=[9000,12000,15000,18000,24000,30000,36000];
  // heightM ไม่บังคับ: เพดานเกิน 3 ม. คูณ ความสูง ÷ 3 (ประมาณตามปริมาตร) ต่ำกว่า 3 ม. ไม่ลด
  function ceilingFactor(heightM){if(heightM===undefined||heightM===null||heightM==='')return 1;const h=Number(heightM);if(!Number.isFinite(h)||h<=0)fail('ความสูงเพดานต้องเป็นตัวเลขมากกว่า 0');if(h>15)fail('ความสูงเพดานเกิน 15 เมตร ควรให้ช่างประเมินหน้างาน');return h>2.7?h/2.7:1;}
  function btu(widthM,lengthM,sunny,heightM){positive(widthM,lengthM);const area=widthM*lengthM,factor=sunny?850:750,hf=ceilingFactor(heightM),need=area*factor*hf,size=BTU_SIZES.find(s=>s>=need-1e-9);return {area,factor,hf,btu:need,size:size===undefined?null:size};}
  // ตามเครื่องคำนวณของ Carrier ประเทศไทย: ประเภทห้อง × กว้าง × ยาว × ตำแหน่ง (ใต้หลังคา 1.15) × แดด (1.2)
  const CARRIER_ROOMS={800:'ห้องนอน',850:'ห้องนั่งเล่น',900:'ห้องรับประทานอาหาร',1000:'สำนักงาน'};
  function btuCarrier(widthM,lengthM,room,attic,sunny,heightM){positive(widthM,lengthM);if(!CARRIER_ROOMS[room])fail('เลือกประเภทห้อง');const area=widthM*lengthM,pos=attic?1.15:1,sun=sunny?1.2:1,hf=ceilingFactor(heightM),need=area*room*pos*sun*hf,size=BTU_SIZES.find(s=>s>=need-1e-9);return {area,room,roomName:CARRIER_ROOMS[room],pos,sun,hf,btu:need,size:size===undefined?null:size};}
  Object.assign(core,{btuCarrier,ceilingFactor,CARRIER_ROOMS});
  // Ohm display (13 Dec 2026): 4 significant digits so a non-zero value never shows as 0 (V=0.001 R=2 -> P = 0.0000005 W);
  // the values the user typed are shown as typed (15 significant digits) and every step is computed from those two values only,
  // so working the shown numbers and rounding to 4 significant digits gives exactly the shown result; ≈ marks a rounded result.
  // (Steps used to chain a rounded intermediate: V=9.9996 R=1 showed "10 × 10 ≈ 99.99 W".) sig4 drafted by gpt (tq), checked by Claude.
  function sig4(n,p){
    p=p||4;
    if(n===0)return {text:'0',rounded:false};
    if(!Number.isFinite(n))return {text:String(n),rounded:false};
    const magnitude=Math.abs(n),shownMagnitude=Math.abs(Number(n.toPrecision(p))); // decide on the rounded value: 999,999,999 -> 1 × 10⁹
    // 13 Dec 2026: |n| < 0.0001 or >= 1,000,000,000 shows as a × 10ⁿ (V=1e-30 R=3 widened the page to 702 px on a 375 px phone)
    if(shownMagnitude<0.0001||shownMagnitude>=1e9){
      const scientific=n.toExponential(p-1),[mantissa,exponent]=scientific.split('e');
      const coefficient=mantissa.replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');
      const superscript=String(Number(exponent)).replace(/[-\d]/g,c=>c==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]);
      return {text:coefficient+' × 10'+superscript,rounded:Math.abs(Number(scientific)-n)>1e-12*magnitude,sci:true};
    }
    const precision=n.toPrecision(p),r=Number(precision);
    const digits=Math.min(100,Math.max(0,p-1-Math.floor(Math.log10(Math.abs(r)))));
    let fixed=r.toFixed(digits);
    if(fixed.includes('e')||Number(fixed)===0){ // beyond toFixed: expand the exponent by hand
      const [mantissa,exponent]=precision.replace(/^-/,'').split('e'),raw=mantissa.replace('.',''),point=1+Number(exponent);
      fixed=(n<0?'-':'')+(point<=0?'0.'+'0'.repeat(-point)+raw:raw.padEnd(point,'0').slice(0,point)+'.'+raw.slice(point));
    }
    const plain=fixed.replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,''),[integer,fraction]=plain.split('.');
    const grouped=integer.replace(/\B(?=(\d{3})+(?!\d))/g,',');
    return {text:fraction?grouped+'.'+fraction:grouped,rounded:Math.abs(Number(plain)-n)>1e-12*magnitude};
  }
  function ohmText(given){
    const sol=ohmSolve(given),r=sol.r,keys=['V','I','R','P'],units={V:'V',I:'A',R:'Ω',P:'W'};
    const known=sol.base;
    const shown=Object.fromEntries(keys.map(k=>[k,sig4(r[k],given[k]!=null?15:4)]));
    const sign=k=>shown[k].rounded?'≈':'=';
    const quantity=k=>shown[k].text+' '+units[k],value=k=>k+' '+sign(k)+' '+quantity(k);
    const formulas={VI:[['R','V ÷ I'],['P','V × I']],VR:[['I','V ÷ R'],['P','V² ÷ R']],VP:[['I','P ÷ V'],['R','V² ÷ P']],
      IR:[['V','I × R'],['P','I² × R']],IP:[['V','P ÷ I'],['R','P ÷ I²']],RP:[['I','√(P ÷ R)'],['V','√(P × R)']]};
    return {
      summary:keys.filter(k=>known.indexOf(k)<0).map(value).join(' · '),
      values:keys.map(value).join(' · '),
      steps:formulas[known.join('')].map(([res,formula])=>{
        const numbers=formula.replace(/[VIRP]/g,k=>shown[k].sci?'('+shown[k].text+')':shown[k].text);
        return res+' = '+formula+' = '+numbers+' '+sign(res)+' '+quantity(res);
      }).concat(sol.ok.length?['ตรวจค่าที่กรอกเกิน: '+sol.ok.join(', ')+' ตรงกับค่าที่คำนวณได้']:[]),
    };
  }
  // ---- เครื่องคิดเลขหน้าแรก (15 Dec 2026): ± สลับเครื่องหมายของตัวเลขตัวท้าย · Ans แทนด้วยคำตอบก่อนหน้า ----
  function toggleSign(text){
    const s=String(text);
    const wrapped=/\(-(\d+(?:\.\d*)?|\.\d+)\)$/.exec(s);
    if(wrapped) return s.slice(0,wrapped.index)+wrapped[1];
    const m=/(\d+(?:\.\d*)?|\.\d+|Ans)$/.exec(s);
    if(!m) return s===''?'-':s;
    return s.slice(0,m.index)+'(-'+m[1]+')';
  }
  function expandAns(text,ans){
    if(!/(?<![A-Za-z])Ans(?![A-Za-z])/.test(text)) return text;
    if(typeof ans==='bigint') ans=Number(ans);
    if(typeof ans!=='number'||!Number.isFinite(ans)) fail('ยังไม่มีคำตอบก่อนหน้าให้ใช้ Ans');
    const plain=Number(ans.toPrecision(15)).toLocaleString('en-US',{useGrouping:false,maximumFractionDigits:20});
    return String(text).replace(/(?<![A-Za-z])Ans(?![A-Za-z])/g,'('+plain+')');
  }
  Object.assign(core,{toggleSign,expandAns});
  // ---- หัก ณ ที่จ่าย (15 Dec 2026) ฐานภาษีคือยอดก่อน VAT · ปัดครึ่งขึ้นทีละรายการ 2 ตำแหน่ง ----
  const money2=x=>Math.round(Number((x*100).toPrecision(12)))/100;
  const WHT_RATES=[3,5,2,1,1.5,10,15];
  function withholding(amount,vatMode,ratePct){
    const n=Number(amount); if(!Number.isFinite(n)) fail('กรอกจำนวนเงินเป็นตัวเลข');
    if(n<=0) fail('จำนวนเงินต้องมากกว่า 0'); if(n>1e12) fail('จำนวนเงินมากเกินไป');
    const rate=Number(ratePct); if(!Number.isFinite(rate)||rate<=0||rate>15) fail('อัตราหัก ณ ที่จ่ายต้องมากกว่า 0 และไม่เกิน 15%');
    if(!['excl','incl','none'].includes(vatMode)) fail('เลือกว่ายอดนี้รวม VAT หรือไม่');
    let base,vat;
    if(vatMode==='incl'){base=money2(n/1.07);vat=money2(n-base);}
    else{base=money2(n);vat=vatMode==='excl'?money2(base*0.07):0;}
    const gross=money2(base+vat), wht=money2(base*rate/100), transfer=money2(gross-wht);
    return {base,vat,gross,wht,transfer,rate,vatMode,below1000:base<1000};
  }
  Object.assign(core,{withholding,money2});
  // ---- นับวันระหว่าง 2 วันที่ และบวกลบวัน (15 Dec 2026) ปีเป็น ค.ศ. ทั้งหมด ----
  const TH_DOW=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
  const TH_MONTH=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  function eraToCE(y,era){
    if(!Number.isInteger(y)) fail('กรุณากรอกปีเป็นตัวเลขจำนวนเต็ม');
    if(y===0)fail('ยังไม่ได้กรอกปี');
    if(era==='be'){if(y<2300)fail('ปี '+y+' ดูเหมือนเป็น ค.ศ. เปลี่ยนช่องปีที่กรอกเป็น ค.ศ. หรือกรอกเป็น พ.ศ. เช่น '+(y>0&&y<2300?y+543:2540));return y-543;}
    if(y<1)fail('ปี ค.ศ. ต้องมากกว่า 0'); if(y>2400)fail('ปี '+y+' ดูเหมือนเป็น พ.ศ. เปลี่ยนช่องปีที่กรอกเป็นปี พ.ศ. ก่อน');
    return y;
  }
  function thaiDate(t,era){const y=t.getUTCFullYear();return 'วัน'+TH_DOW[t.getUTCDay()]+' '+t.getUTCDate()+' '+TH_MONTH[t.getUTCMonth()]+' '+(era==='ce'?'ค.ศ. '+y+' (พ.ศ. '+(y+543)+')':'พ.ศ. '+(y+543)+' (ค.ศ. '+y+')');}
  function dateDiff(y1,m1,d1,y2,m2,d2){
    const a=realDate(y1,m1,d1),b=realDate(y2,m2,d2),DAY=86400000;
    const swapped=b<a,s=swapped?b:a,e=swapped?a:b,days=Math.round((e-s)/DAY);
    if(days>1e6)fail('ช่วงวันที่ยาวเกินไป');
    const n=days+1,full=Math.floor(n/7),dow=s.getUTCDay();let work5=full*5,work6=full*6;
    for(let i=0;i<n%7;i++){const w=(dow+i)%7;if(w!==0){work6++;if(w!==6)work5++;}}
    return {days,inclusive:n,work5,work6,weeks:Math.floor(days/7),restDays:days%7,swapped,start:s,end:e};
  }
  function addDays(y,m,d,n){
    if(!Number.isInteger(n))fail('จำนวนวันต้องเป็นจำนวนเต็ม');if(Math.abs(n)>1e6)fail('จำนวนวันมากเกินไป');
    const t=realDate(y,m,d),r=new Date(t.getTime()+n*86400000);
    if(r.getUTCFullYear()<1)fail('ผลลัพธ์ก่อนปี ค.ศ. 1');
    return r;
  }
  Object.assign(core,{eraToCE,thaiDate,dateDiff,addDays,TH_DOW});
  // ---- GPAX สะสม และเกรดที่ต้องได้เพื่อถึงเป้า (15 Dec 2026) ----
  function gradeIn(v,name){if(!Number.isFinite(v)||v<0||v>4)fail(name+'ต้องอยู่ระหว่าง 0 ถึง 4');return v;}
  function creditIn(v,name,positive){if(!Number.isFinite(v)||v<0||(positive&&v===0))fail(name+(positive?' ต้องมากกว่า 0':' ต้องไม่ติดลบ'));if(v>1000)fail(name+'มากเกินไป');return v;}
  function gpaxCombine(prevGpa,prevCredits,termPoints,termCredits){
    gradeIn(prevGpa,'GPAX เดิม');creditIn(prevCredits,'หน่วยกิตสะสมเดิม',false);
    const credits=prevCredits+termCredits,points=prevGpa*prevCredits+termPoints;
    if(credits===0)fail('หน่วยกิตรวมต้องมากกว่าศูนย์');
    return {prevPoints:prevGpa*prevCredits,credits,points,gpax:points/credits};
  }
  function requiredGpa(prevGpa,prevCredits,termCredits,target){
    gradeIn(prevGpa,'GPAX ปัจจุบัน');creditIn(prevCredits,'หน่วยกิตสะสมปัจจุบัน',false);creditIn(termCredits,'หน่วยกิตเทอมนี้',true);gradeIn(target,'GPAX เป้าหมาย');
    const total=prevCredits+termCredits,needPoints=target*total,prevPoints=prevGpa*prevCredits,required=(needPoints-prevPoints)/termCredits;
    return {required,total,needPoints,prevPoints,termPoints:needPoints-prevPoints,max:(prevPoints+4*termCredits)/total,min:prevPoints/total,possible:required<=4+1e-9,already:required<=1e-9};
  }
  Object.assign(core,{gpaxCombine,requiredGpa});
  // ---- TDEE ตามเป้าหมาย (15 Dec 2026): ±250/±500 kcal ต่อวัน · น้ำหนักต่อสัปดาห์ประมาณจากไขมัน 1 กก. ≈ 7,700 kcal ----
  const KCAL_PER_KG=7700;
  function tdeeGoals(tdee,bmr){
    if(!Number.isFinite(tdee)||!Number.isFinite(bmr)||tdee<=0)fail('ค่า TDEE ไม่ถูกต้อง');
    return [['ลดน้ำหนัก',-500],['ลดน้ำหนักแบบช้า',-250],['รักษาน้ำหนัก',0],['เพิ่มน้ำหนักแบบช้า',250],['เพิ่มน้ำหนัก',500]].map(([label,delta])=>{
      const kcal=tdee+delta;return {label,delta,kcal,kgPerWeek:delta*7/KCAL_PER_KG,belowBmr:kcal<bmr};});
  }
  Object.assign(core,{tdeeGoals,KCAL_PER_KG});
  Object.assign(core,{tdee,toGregorianYear,ageBetween,ohm,sig4,ohmText,gpa,electricity,stats,fuel,btu,BTU_SIZES});
})(typeof window!=='undefined'?window:globalThis);
