const C=require('./calc-core.js');
const f=(n,mode='general')=>mode==='money'?C.formatMoney(n):mode==='unit'?C.formatUnit(n):C.formatGeneral(n,12);
const f2=n=>(Math.round(n*100)/100).toLocaleString('en-US',{maximumFractionDigits:2}); // unit page: 2 decimals everywhere (13 Dec 2026)
const comma=s=>String(s).replace(/^-?\d+/,m=>Number(m).toLocaleString('en-US'));
const data={
  inch:{examples:{oneCm:'2.54',hundredIn:'39.37'},table:[]},
  'thai-area':{examples:{rai:'400',sqm:'1600'},table:[]},
  vat:{
    examples:{base:f(107,'money'),net:f(C.calculateVat(107).net,'money'),tax:f(C.calculateVat(107).tax,'money'),large:f(C.calculateVat(1234567).net,'money'),largeTax:f(C.calculateVat(1234567).tax,'money'),add:f(C.calculateVat(999999.99,'add').total,'money')},
    table:[100,1000,10000,100000].map(n=>{const v=C.calculateVat(n,'add');return {base:f(n,'money'),tax:f(v.tax,'money'),total:f(v.total,'money')}})
  },
  percent:{examples:{p15:f(15),n200:f(200),answer:f(15*200/100),p7:f(7),n1500:f(1500),a7:f(7*1500/100)},table:[5,7,10,15,20,25,50].map(p=>({p:String(p)+'%',of200:f(p*200/100)}))},
  unit:{examples:{meterInch:f2(C.convertUnit(1,'length','m','in')),mileKm:f2(C.convertUnit(1,'length','mi','km')),raiSqm:f2(C.convertUnit(1,'area','rai','sqm')),yardMeter:f2(C.convertUnit(1,'length','yd','m'))},table:[['1 หลา',f2(C.convertUnit(1,'length','yd','m'))+' เมตร'],['1 ไมล์',f2(C.convertUnit(1,'length','mi','km'))+' กิโลเมตร'],['1 ไร่','1,600 ตารางเมตร'],['1 ลิตร','1,000 มิลลิลิตร']].map(([from,to])=>({from,to})),
    meterInch:[1,2,5,10,100].map(n=>({from:comma(n)+' เมตร',to:f2(C.convertUnit(n,'length','m','in'))+' นิ้ว'})),
    meterKm:[100,500,1000,1500,2000,3000,5000,10000].map(n=>({from:comma(n)+' เมตร',to:f2(C.convertUnit(n,'length','m','km'))+' กิโลเมตร'}))},
  equation:{examples:{quadratic:'x² − 7x + 10 = 0',roots:'2 และ 5',linear:'3x − 12 = 0',linearRoot:'4'},table:[['x²−5x+6=0','2, 3'],['x²−7x+10=0','2, 5'],['2x−10=0','5'],['4x+8=0','−2']].map(([q,a])=>({q,a}))},
  base:{examples:{ff:C.convertBase('FF',16,10),binary:C.convertBase('101101',2,10)},table:Array.from({length:17},(_,n)=>({n:String(n),b2:C.convertBase(String(n),10,2),b8:C.convertBase(String(n),10,8),b10:String(n),b16:C.convertBase(String(n),10,16)}))},
  gcd:{examples:{gcd:String(C.gcd(12,18)),lcm:String(C.lcm(12,18)),gcd2:String(C.gcd(24,36)),lcm2:String(C.lcm(24,36))},table:[['12, 18','6','36'],['8, 20','4','40'],['15, 25','5','75'],['24, 36','12','72']].map(([n,g,l])=>({n,g,l}))},
  fraction:{examples:{sum:'5/6',product:'1/2',diff:'1/6',divide:'3/2'},table:[['1/2 + 1/3','5/6'],['3/4 × 2/3','1/2'],['5/6 − 1/3','1/2'],['3/5 ÷ 2/5','3/2']].map(([q,a])=>({q,a}))},
  scientific:{trig:[0,30,45,60,90].map(deg=>{const fmt=x=>Math.abs(x)<1e-12?'0':x.toFixed(4),sin=C.evaluateExpression(`sin(${deg})`,true),cos=C.evaluateExpression(`cos(${deg})`,true),tan=deg===90?null:C.evaluateExpression(`tan(${deg})`,true);const ex={0:['0','1','0'],30:['1/2','√3/2','√3/3'],45:['√2/2','√2/2','1'],60:['√3/2','1/2','√3'],90:['1','0','ไม่นิยาม']}[deg];return {deg:String(deg),sin:fmt(sin),cos:fmt(cos),tan:deg===90?'ไม่นิยาม':fmt(tan),exact:{sin:ex[0],cos:ex[1],tan:ex[2]}}}),examples:{sin30:f(C.evaluateExpression('sin(30)',true)),sqrt144:f(C.evaluateExpression('sqrt(144)',true)),power:f(C.evaluateExpression('2^3'))}},
  basic:{examples:{precedence:f(C.evaluateExpression('12+8*3')),grouped:f(C.evaluateExpression('(12+8)*3')),decimal:f(C.evaluateExpression('0.1+0.2')),integer:'121932631112635269'},table:[['12 + 8 × 3','36'],['(12 + 8) × 3','60'],['0.1 + 0.2','0.3'],['123456789 × 987654321','121932631112635269']].map(([q,a])=>({q,a}))},
  app:{features:[['แก้สมการ','กำลังหนึ่งและกำลังสอง'],['เศษส่วน','บวก ลบ คูณ หารและตัดทอน'],['เปอร์เซ็นต์','คำนวณร้อยละ'],['สูตรเรขาคณิต','คำนวณพื้นที่และปริมาตร'],['แปลงเลขฐาน','ฐาน 2 ถึง 36'],['แปลงหน่วย','ความยาว น้ำหนัก และหมวดอื่น']]}
};
process.stdout.write(JSON.stringify(data));
