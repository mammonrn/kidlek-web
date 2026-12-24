// คำนวณตัวเลขตัวอย่างของเนื้อหาเพิ่ม 5 หน้า จากเครื่องคำนวณจริง (calc-core.js, bill-tools.js) แล้วพิมพ์เป็น JSON
// รัน: node tools/extra_numbers.js > data/extra-numbers.json  (extra_content.py อ่านไฟล์นี้ ไม่มีเลขตัวอย่างที่พิมพ์มือ)
'use strict';
const path=require('path'),fs=require('fs');
const ROOT=path.join(__dirname,'..');
const K=require(path.join(ROOT,'calc-core.js'));
const BT=require(path.join(ROOT,'bill-tools.js'));
const T=JSON.parse(fs.readFileSync(path.join(ROOT,'data','elec-tariff.json'),'utf8'));
const S=v=>JSON.parse(JSON.stringify(v,(k,x)=>typeof x==='bigint'?x.toString():x));
const out={};
// เศษส่วน: fraction(a,b,op,c,d) คืน [เศษ, ส่วน] ที่ตัดทอนแล้ว
const fr=(a,b,op,c,d)=>S(K.fraction(a,b,op,c,d));
out.fraction={
  add:{a:[2,3],b:[3,4],r:fr(2,3,'+',3,4)},
  sub:{a:[5,6],b:[3,8],r:fr(5,6,'-',3,8)},
  mul:{a:[3,4],b:[2,9],r:fr(3,4,'×',2,9)},
  div:{a:[2,3],b:[4,9],r:fr(2,3,'÷',4,9)},
  wrongAdd:{a:[1,2],b:[1,3],r:fr(1,2,'+',1,3)},
  reduce:{a:[18,48],gcd:S(K.gcd(18,48)),r:S(K.normalizeFraction(18,48))},
  reduce2:{a:[84,126],gcd:S(K.gcd(84,126)),r:S(K.normalizeFraction(84,126))}
};
// แปลงหน่วย
const cv=(v,c,f,t)=>K.convertUnit(v,c,f,t);
out.unit={
  rows:[
    ['1 นิ้ว','เซนติเมตร',cv(1,'length','in','cm')],
    ['1 ฟุต','เซนติเมตร',cv(1,'length','ft','cm')],
    ['1 ไมล์','กิโลเมตร',cv(1,'length','mi','km')],
    ['1 วา','เมตร',cv(1,'length','wa','m')],
    ['1 เส้น','เมตร',cv(1,'length','sen','m')],
    ['1 ตารางวา','ตารางเมตร',cv(1,'area','sqwa','sqm')],
    ['1 งาน','ตารางวา',cv(1,'area','ngan','sqwa')],
    ['1 ไร่','ตารางเมตร',cv(1,'area','rai','sqm')],
    ['1 ไร่','ตารางวา',cv(1,'area','rai','sqwa')],
    ['1 ปอนด์','กิโลกรัม',cv(1,'mass','lb','kg')],
    ['1 กิโลวัตต์','วัตต์',cv(1,'power','kW','W')],
    ['1 แรงม้า (hp)','วัตต์',cv(1,'power','hp','W')],
    ['1 กิโลเมตรต่อชั่วโมง','เมตรต่อวินาที',cv(1,'speed','kph','mps')]
  ],
  ex:{
    rai:{v:3.5,sqwa:cv(3.5,'area','rai','sqwa'),sqm:cv(3.5,'area','rai','sqm')},
    kph:{v:90,mps:cv(90,'speed','kph','mps')},
    temp:{c:37,f:cv(37,'temp','c','f'),f2:100,c2:cv(100,'temp','f','c')},
    mi:{v:26.2,km:cv(26.2,'length','mi','km')},
    gb:{v:500,gib:cv(500,'data','GB','GiB')},
    lb:{v:150,kg:cv(150,'mass','lb','kg')}
  }
};
// เกรด: gpa(rows) = Σ(หน่วยกิต×เกรด)÷Σหน่วยกิต, gpaxCombine(เกรดเฉลี่ยเดิม, หน่วยกิตเดิม, แต้มเทอมนี้, หน่วยกิตเทอมนี้)
const terms=[
  [[3,4],[3,3.5],[3,3],[2,3.5],[1,4]],
  [[3,3],[3,2.5],[3,3.5],[3,3],[2,4]],
  [[3,3.5],[3,3],[3,4],[3,3.5]]
];
let prev=0,prevCr=0;const tr=[];
for(const t of terms){
  const rows=t.map(([credits,grade])=>({credits,grade}));
  const g=S(K.gpa(rows));
  const cr=t.reduce((s,r)=>s+r[0],0),pts=t.reduce((s,r)=>s+r[0]*r[1],0);
  const c=S(K.gpaxCombine(prev,prevCr,pts,cr));
  tr.push({rows:t,gpa:g,credits:cr,points:pts,cum:c});
  prev=c.gpax;prevCr=c.credits;
}
out.grade={terms:tr,final:{gpax:prev,credits:prevCr}};
out.grade.need=S(K.requiredGpa(2.8,60,18,3.0));
// ค่าไฟ
const bill=(u,t)=>{const b=BT.bill(u,t,T);return {units:u,type:t,energy:b.energy,service:b.service,base:b.base,ft:b.ft,vat:b.vat,total:b.total,steps:b.steps};};
out.elec={tariff:{effective:T.effective,ft:T.ft,ftPeriod:T.ftPeriod,vat:T.vat,retrieved:T.retrieved,t11:T.t11,t12:T.t12},
  bills:[bill(120,'t11'),bill(280,'t12')]};
// เครื่องใช้ไฟฟ้า: กำลังไฟเป็นค่าที่เลือกในช่วงของ กฟผ. ชั่วโมง/วัน × 30 วัน
const appl=[['พัดลมตั้งพื้น',50,8],['ตู้เย็น 1 ประตู (ทำงานเฉลี่ย)',100,24],['หม้อหุงข้าว',700,1],['เครื่องซักผ้า',500,1],['ไมโครเวฟ',1000,0.5],['เครื่องทำน้ำอุ่น',3500,0.5],['แอร์ธรรมดา 9,000 BTU',900,8]];
out.elec.appl=appl.map(([n,w,h])=>{const e=K.electricity(w,h,30,0);return {name:n,w,h,kwh:e.kwh,extra120:BT.extra(e.kwh,120,'t11',T).extra,extra200:BT.extra(e.kwh,200,'t12',T).extra};});
// วิทยาศาสตร์: ตัวอย่างพร้อมลำดับปุ่ม
const ev=(e,deg)=>{const r=K.evaluateWithSteps(e,deg);return {e,v:S(r.value),steps:r.steps};};
out.sci={
  ex:[ev('sin(30)',true),ev('sin(30)',false),ev('sqrt(3^2+4^2)',false),ev('log(1000)',false),ev('ln(e^2)',false),ev('5!',false),ev('(3+4)*2^2',false),ev('2^10',false),ev('10!/(8!*2!)',false),ev('tan(45)',true),ev('cos(60)',true),ev('(1+0.05)^10',false),ev('10000*(1+0.05)^10',false),ev('3+4*2^2',false)]
};
console.log(JSON.stringify(out,null,1));
