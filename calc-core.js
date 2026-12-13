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

  const UNIT_TABLE={length:{m:1,km:1000,cm:.01,mm:.001,in:.0254,ft:.3048,yd:.9144,mi:1609.344},area:{sqm:1,sqwa:4,ngan:400,rai:1600,acre:4046.8564224},volume:{l:1,ml:.001},mass:{kg:1,g:.001,lb:.45359237},time:{s:1,min:60,h:3600,day:86400},speed:{mps:1,kph:.2777777777777778,mph:.44704}};
  function convertUnit(value,category,from,to){const n=Number(value);if(!Number.isFinite(n))error('กรุณากรอกตัวเลขสำหรับแปลงหน่วย');if(category==='temp'){if(from===to)return n;if(from==='c'&&to==='f')return n*9/5+32;if(from==='f'&&to==='c')return (n-32)*5/9;error('เลือกหน่วยอุณหภูมิให้ถูกต้อง');}if(!UNIT_TABLE[category]||UNIT_TABLE[category][from]===undefined||UNIT_TABLE[category][to]===undefined)error('หน่วยที่เลือกไม่รองรับ');return n*UNIT_TABLE[category][from]/UNIT_TABLE[category][to];}
  root.KidlekCore={tokenize,parse,evalAst,evaluateExpression:(x,d)=>evalAst(parse(x),d),evaluateWithSteps,formatGeneral,formatUnit,formatMoney,calculateVat,factorial,gcd,lcm,normalizeFraction,fraction,parseBase,convertBase,convertUnit};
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
  function tdee(sex,weightKg,heightCm,age,factor){positive(weightKg,heightCm,age,factor);if(sex!=='male'&&sex!=='female')fail('กรุณาเลือกเพศ');const bmr=10*weightKg+6.25*heightCm-5*age+(sex==='male'?5:-161);if(bmr<=0)fail('ข้อมูลที่กรอกให้ค่า BMR ไม่สมเหตุสมผล ตรวจน้ำหนัก ส่วนสูง และอายุ');return {bmr,tdee:bmr*factor};}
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
  function ohm(input){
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
  function btu(widthM,lengthM,sunny){positive(widthM,lengthM);const area=widthM*lengthM,factor=sunny?850:750,need=area*factor,size=BTU_SIZES.find(s=>s>=need-1e-9);return {area,factor,btu:need,size:size===undefined?null:size};}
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
    const r=ohm(given),keys=['V','I','R','P'],units={V:'V',I:'A',R:'Ω',P:'W'};
    const known=keys.filter(k=>given[k]!=null);
    const shown=Object.fromEntries(keys.map(k=>[k,sig4(r[k],given[k]!=null?15:4)]));
    const sign=k=>shown[k].rounded?'≈':'=';
    const quantity=k=>shown[k].text+' '+units[k],value=k=>k+' '+sign(k)+' '+quantity(k);
    const formulas={VI:[['R','V ÷ I'],['P','V × I']],VR:[['I','V ÷ R'],['P','V² ÷ R']],VP:[['I','P ÷ V'],['R','V² ÷ P']],
      IR:[['V','I × R'],['P','I² × R']],IP:[['V','P ÷ I'],['R','P ÷ I²']],RP:[['I','√(P ÷ R)'],['V','√(P × R)']]};
    return {
      summary:keys.filter(k=>given[k]==null).map(value).join(' · '),
      values:keys.map(value).join(' · '),
      steps:formulas[known.join('')].map(([res,formula])=>{
        const numbers=formula.replace(/[VIRP]/g,k=>shown[k].sci?'('+shown[k].text+')':shown[k].text);
        return res+' = '+formula+' = '+numbers+' '+sign(res)+' '+quantity(res);
      }),
    };
  }
  Object.assign(core,{tdee,toGregorianYear,ageBetween,ohm,sig4,ohmText,gpa,electricity,stats,fuel,btu,BTU_SIZES});
})(typeof window!=='undefined'?window:globalThis);
