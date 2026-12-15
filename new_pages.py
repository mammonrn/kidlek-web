# หน้าเครื่องคำนวณชุดที่ 2 (12 Dec 2026) แยกจาก build.py เพื่อไม่ให้กระทบการ render 12 หน้าเดิม
# build.py นำ NEW_PAGES ไปต่อท้าย PAGES หลังจับคู่ EDITORIAL แล้ว ลำดับหน้าเดิมจึงไม่เปลี่ยน
import html, math, json, subprocess
from pathlib import Path
from new_content import CONTENT
from p4_content import P4_CONTENT, P4_TABLES  # ชุด P4 (15 Dec 2026) หน้าใหม่ 9 หน้า
CONTENT={**CONTENT,**P4_CONTENT}

def esc(x): return html.escape(str(x), quote=True)
from decimal import Decimal, ROUND_HALF_UP
# ปัด .5 ขึ้นเหมือน Math.round ใน app.js (f-string ของ Python ปัด .5 ไปหาเลขคู่)
def _r(x,d): return Decimal(repr(x)).quantize(Decimal(1).scaleb(-d),rounding=ROUND_HALF_UP)
def n0(x): return f'{_r(x,0):,.0f}'
def n2(x): return f'{_r(x,2):,.2f}'
def g(x):
    s=f'{x:,.4f}'.rstrip('0').rstrip('.')
    return s

TARIFF=json.loads((Path(__file__).resolve().parent/'data'/'elec-tariff.json').read_text(encoding='utf-8'))
TH_MON=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.']
def th_date(iso):
    y,m,d=map(int,iso.split('-')); return f'{d} {TH_MON[m-1]} {y+543}'
def tariff_note():
    T=TARIFF; S=T['sources']; a=lambda k,t: f'<a href="{esc(S[k]["url"])}" rel="noopener" target="_blank">{t}</a>'
    return (f'<p class="field-note" data-tariff-source>อัตราประเภทที่ 1 บ้านอยู่อาศัย มีผลตั้งแต่ค่าไฟฟ้าประจำเดือน{esc(T["effective"])} '
            f'ตามประกาศ{a("rates","การไฟฟ้านครหลวง")} และ{a("ratesPea","การไฟฟ้าส่วนภูมิภาค")} ซึ่งใช้อัตราเดียวกัน · '
            f'ค่า Ft {g(T["ft"]*100)} สตางค์ต่อหน่วย งวด{esc(T["ftPeriod"])} จาก{a("ft","หน้าค่า Ft ของการไฟฟ้าส่วนภูมิภาค")} · '
            f'ดึงข้อมูลจากหน้าประกาศเมื่อ {th_date(T["retrieved"])}</p>')
BILL_TYPES=lambda attr: (f'<label class="field wide-field">ประเภทผู้ใช้ไฟ<select class="select" {attr}>'
    '<option value="t12" selected>1.2 เกิน 150 หน่วย/เดือน</option>'
    '<option value="t11">1.1 ไม่เกิน 150 หน่วย/เดือน</option></select></label>')
TYPE_NOTE=('<p class="field-note">ดูประเภทได้ในบิลค่าไฟ บ้านที่มิเตอร์ไม่เกิน 5 แอมป์อยู่ประเภท 1.1 ถ้าใช้ไฟเกิน 150 หน่วยติดกัน 3 เดือนจะถูกย้ายเป็น 1.2 '
           'บ้านที่มิเตอร์ใหญ่กว่า 5 แอมป์อยู่ประเภท 1.2</p>')

JOIN='/ร่วมทดสอบ/'
# แอปที่ยังไม่ production ห้ามลิงก์ Play: ส่งไปหน้าร่วมทดสอบแทน · None = ปุ่ม MathCraft เดิม (app.js เติมลิงก์ Play)
CTA={'คำนวณ-tdee':'DailyCraft','คำนวณอายุ':'DailyCraft','กฎของโอห์ม':'SciCraft','คำนวณเกรด':None,'คำนวณค่าไฟ':'DailyCraft','ส่วนเบี่ยงเบนมาตรฐาน':None,'คำนวณค่าน้ำมัน':'DailyCraft','คำนวณ-btu-แอร์':'DailyCraft','คำนวณมวลโมเลกุล':'SciCraft','แอร์กินไฟกี่วัตต์':'DailyCraft','ค่าสีตัวต้านทาน':'SciCraft','ตารางธาตุ':'SciCraft','ตรีโกณมิติ':None,'ตัวเก็บประจุ':'SciCraft','วงจรอนุกรม-ขนาน':'SciCraft','ขนาดสายไฟ':'DailyCraft'}
TOOL={'คำนวณ-tdee':'tdee','คำนวณอายุ':'age','กฎของโอห์ม':'ohm','คำนวณเกรด':'grade','คำนวณค่าไฟ':'electric','ส่วนเบี่ยงเบนมาตรฐาน':'sd','คำนวณค่าน้ำมัน':'fuel','คำนวณ-btu-แอร์':'btu','คำนวณมวลโมเลกุล':'molar','แอร์กินไฟกี่วัตต์':'acwatt','ค่าสีตัวต้านทาน':'resistor','ตารางธาตุ':'ptable','ตรีโกณมิติ':'trig','ตัวเก็บประจุ':'cap','วงจรอนุกรม-ขนาน':'circuit','ขนาดสายไฟ':'wire'}
# ชุด P4: หน้าใหม่ใช้กล่อง data-p4 ที่ p4-ui.js เติมฟอร์มให้
P4_TOOL={'เวกเตอร์':'vector','เมทริกซ์':'matrix','การเคลื่อนที่แนวตรง':'kinematics','อนุกรมเรขาคณิต':'sequence','เดซิเบล':'decibel','ดุลสมการเคมี':'balance','ลอการิทึม':'log','โมล':'mole','โมเมนตัม':'momentum'}
TOOL.update(P4_TOOL)
CTA.update({s:'SciCraft' for s in P4_TOOL})
P4_KEYS=set(P4_TOOL.values())
NAV=[('คำนวณ-tdee','TDEE'),('คำนวณอายุ','คำนวณอายุ'),('กฎของโอห์ม','กฎของโอห์ม'),('คำนวณเกรด','เกรด GPA'),('คำนวณค่าไฟ','ค่าไฟ'),('ส่วนเบี่ยงเบนมาตรฐาน','SD'),('คำนวณค่าน้ำมัน','ค่าน้ำมัน'),('คำนวณ-btu-แอร์','BTU แอร์'),('คำนวณมวลโมเลกุล','มวลโมเลกุล'),('แอร์กินไฟกี่วัตต์','แอร์กินไฟ'),('ค่าสีตัวต้านทาน','ค่าสีตัวต้านทาน'),('ตารางธาตุ','ตารางธาตุ'),('ตรีโกณมิติ','ตรีโกณมิติ'),('ตัวเก็บประจุ','ตัวเก็บประจุ'),('วงจรอนุกรม-ขนาน','วงจรอนุกรม-ขนาน'),('ขนาดสายไฟ','ขนาดสายไฟ')]
RELATED={
  'คำนวณ-tdee':['คำนวณอายุ','แปลงหน่วย','คิดเปอร์เซ็นต์',''],
  'คำนวณอายุ':['คำนวณ-tdee','คำนวณเกรด','','แปลงหน่วย'],
  'กฎของโอห์ม':['ค่าสีตัวต้านทาน','คำนวณค่าไฟ','เครื่องคิดเลขวิทยาศาสตร์','วงจรอนุกรม-ขนาน'],
  'คำนวณเกรด':['ส่วนเบี่ยงเบนมาตรฐาน','คิดเปอร์เซ็นต์','คำนวณอายุ',''],
  'คำนวณค่าไฟ':['แอร์กินไฟกี่วัตต์','คำนวณ-btu-แอร์','กฎของโอห์ม','ขนาดสายไฟ'],
  'ส่วนเบี่ยงเบนมาตรฐาน':['คำนวณเกรด','เครื่องคิดเลขวิทยาศาสตร์','คิดเปอร์เซ็นต์',''],
  'คำนวณค่าน้ำมัน':['คำนวณค่าไฟ','แปลงหน่วย','คิดเปอร์เซ็นต์','ถอด-vat'],
  'คำนวณ-btu-แอร์':['แอร์กินไฟกี่วัตต์','คำนวณค่าไฟ','แปลงหน่วย','ไร่-งาน-ตารางวา'],
  'คำนวณมวลโมเลกุล':['เครื่องคิดเลขวิทยาศาสตร์','ตารางธาตุ','คิดเปอร์เซ็นต์','แปลงหน่วย'],
  'แอร์กินไฟกี่วัตต์':['คำนวณ-btu-แอร์','คำนวณค่าไฟ','ขนาดสายไฟ','แปลงหน่วย'],
  'ค่าสีตัวต้านทาน':['กฎของโอห์ม','เครื่องคิดเลขวิทยาศาสตร์','วงจรอนุกรม-ขนาน','คำนวณค่าไฟ'],
  'ตารางธาตุ':['คำนวณมวลโมเลกุล','เครื่องคิดเลขวิทยาศาสตร์','แปลงหน่วย','คิดเปอร์เซ็นต์'],
  'ตรีโกณมิติ':['เครื่องคิดเลขวิทยาศาสตร์','แก้สมการ','แปลงหน่วย','เครื่องคิดเลขเศษส่วน'],
  'ตัวเก็บประจุ':['วงจรอนุกรม-ขนาน','ค่าสีตัวต้านทาน','กฎของโอห์ม','แปลงหน่วย'],
  'วงจรอนุกรม-ขนาน':['กฎของโอห์ม','ค่าสีตัวต้านทาน','ตัวเก็บประจุ','คำนวณค่าไฟ'],
  'ขนาดสายไฟ':['คำนวณค่าไฟ','แอร์กินไฟกี่วัตต์','กฎของโอห์ม','คำนวณ-btu-แอร์']}
RELATED.update({'เวกเตอร์':['เมทริกซ์','ตรีโกณมิติ','การเคลื่อนที่แนวตรง','เครื่องคิดเลขวิทยาศาสตร์'],
  'เมทริกซ์':['เวกเตอร์','แก้สมการ','เครื่องคิดเลขเศษส่วน','เครื่องคิดเลขวิทยาศาสตร์'],
  'การเคลื่อนที่แนวตรง':['โมเมนตัม','เวกเตอร์','แก้สมการ','เครื่องคิดเลขวิทยาศาสตร์'],
  'อนุกรมเรขาคณิต':['ลอการิทึม','แก้สมการ','เครื่องคิดเลขเศษส่วน','เครื่องคิดเลขวิทยาศาสตร์'],
  'เดซิเบล':['ลอการิทึม','กฎของโอห์ม','วงจรอนุกรม-ขนาน','ตัวเก็บประจุ'],
  'ดุลสมการเคมี':['คำนวณมวลโมเลกุล','โมล','ตารางธาตุ','เครื่องคิดเลขวิทยาศาสตร์'],
  'ลอการิทึม':['อนุกรมเรขาคณิต','เดซิเบล','แก้สมการ','เครื่องคิดเลขวิทยาศาสตร์'],
  'โมล':['คำนวณมวลโมเลกุล','ดุลสมการเคมี','ตารางธาตุ','เครื่องคิดเลขวิทยาศาสตร์'],
  'โมเมนตัม':['การเคลื่อนที่แนวตรง','เวกเตอร์','แปลงหน่วย','เครื่องคิดเลขวิทยาศาสตร์']})
# ลิงก์เพิ่มจากหน้าเดิมที่เกี่ยวข้องไปหน้าใหม่ (แสดงเป็นบรรทัด ดูเพิ่ม ใต้รายการ 4 ลิงก์เดิม) คีย์เป็น slug
P4_EXTRA={'คำนวณมวลโมเลกุล':['ดุลสมการเคมี','โมล'],'ตารางธาตุ':['โมล','ดุลสมการเคมี'],'เครื่องคิดเลขวิทยาศาสตร์':['ลอการิทึม','เมทริกซ์','เวกเตอร์'],'ตรีโกณมิติ':['เวกเตอร์'],
  'แก้สมการ':['เมทริกซ์','ลอการิทึม','อนุกรมเรขาคณิต'],'กฎของโอห์ม':['เดซิเบล'],'วงจรอนุกรม-ขนาน':['เดซิเบล'],'ตัวเก็บประจุ':['เดซิเบล'],'เครื่องคิดเลขเศษส่วน':['เมทริกซ์'],'แปลงหน่วย':['การเคลื่อนที่แนวตรง','โมเมนตัม']}

PAGES={slug:dict(tool=TOOL[slug],title=c['title'],h1=c['h1'],desc=c['desc'],intro=c['intro'],detail=c['detail'],use=c['use']) for slug,c in CONTENT.items()}
FAQ={TOOL[s]:c['faq'] for s,c in CONTENT.items()}
EXAMPLES={TOOL[s]:c['examples'] for s,c in CONTENT.items()}
HTABLE={TOOL[s]:c['h_table'] for s,c in CONTENT.items()}
KEYS=set(TOOL.values())

# ---------- สูตร (ต้องตรงกับ calc-core.js · qa-tests.js ตรวจทั้งสองฝั่ง) ----------
ACT=[(1.2,'นั่งทำงาน แทบไม่ออกกำลังกาย'),(1.375,'ออกกำลังกาย 1–3 วันต่อสัปดาห์'),(1.55,'ออกกำลังกาย 3–5 วันต่อสัปดาห์'),(1.725,'ออกกำลังกาย 6–7 วันต่อสัปดาห์'),(1.9,'ออกกำลังกายหนักมากหรือใช้แรงงาน')]
def bmr(sex,w,h,a): return 10*w+6.25*h-5*a+(5 if sex=='male' else -161)
BTU_SIZES=[9000,12000,15000,18000,24000,30000,36000]
def btu_size(b): return next((s for s in BTU_SIZES if s>=b),None)
# มวลโมเลกุลจากแอป SciCraft 1.1.x (ตารางมวลอะตอมชุดเดียวกัน) · qa-tests.js คำนวณซ้ำด้วย sci-tools.js
MOLAR_TABLE=[('น้ำ','H2O','18.015'),('คาร์บอนไดออกไซด์','CO2','44.009'),('แอมโมเนีย','NH3','17.031'),('กรดไฮโดรคลอริก','HCl','36.458'),
 ('โซเดียมคลอไรด์ (เกลือแกง)','NaCl','58.44'),('กรดแอซีติก (น้ำส้มสายชู)','CH3COOH','60.052'),('เอทานอล','C2H5OH','46.069'),
 ('แคลเซียมไฮดรอกไซด์ (ปูนขาว)','Ca(OH)2','74.092'),('โซเดียมไบคาร์บอเนต (เบกกิ้งโซดา)','NaHCO3','84.006'),('กรดซัลฟิวริก','H2SO4','98.072'),
 ('โพแทสเซียมเปอร์แมงกาเนต','KMnO4','158.032'),('กลูโคส','C6H12O6','180.156'),('คอปเปอร์ซัลเฟตเพนตะไฮเดรต','CuSO4·5H2O','249.677'),('ซูโครส (น้ำตาลทราย)','C12H22O11','342.297')]
# แอร์กินไฟ: SEER ขั้นต่ำฉลากเบอร์ 5 ของ กฟผ. (Inverter 17.06 ที่ ≤27,296 BTU, 16.04 ที่ ≤40,944 BTU) · elec-tools.js ใช้ตัวเลขชุดเดียวกัน qa-elec.js ตรวจ
AC_SEER5=[(27296,17.06),(40944,16.04)]
AC_SEER5_FIXED=[(27296,13.17),(40944,12.56)] # SEER ขั้นต่ำเบอร์ 5 แอร์ธรรมดา ชุดเดียวกับ elec-tools.js
def ac_row(btu,hours=8,days=30,rate=4):
    seer=next(s for m,s in AC_SEER5 if btu<=m); w=round(btu/seer)
    kwh=round(w*hours*days/1000,1)
    return seer,w,kwh,kwh*rate
# รหัสสีตัวต้านทาน IEC 60062:2016 (ชุดเดียวกับ elec-tools.js · qa-elec.js ตรวจ)
RES_COLORS=[('ดำ','#111111','0','× 1','–','250'),('น้ำตาล','#7b4a1e','1','× 10','±1%','100'),('แดง','#d32f2f','2','× 100','±2%','50'),
 ('ส้ม','#f57c00','3','× 1k','±0.05%','15'),('เหลือง','#fbc02d','4','× 10k','±0.02%','25'),('เขียว','#2e7d32','5','× 100k','±0.5%','20'),
 ('น้ำเงิน','#1565c0','6','× 1M','±0.25%','10'),('ม่วง','#7b1fa2','7','× 10M','±0.1%','5'),('เทา','#8a8a8a','8','× 100M','±0.01%','1'),
 ('ขาว','#f5f5f5','9','× 1G','–','–'),('ทอง','#c9a227','–','× 0.1','±5%','–'),('เงิน','#b8bcc2','–','× 0.01','±10%','–'),
 ('ชมพู','#f48fb1','–','× 0.001','–','–'),('ไม่มีแถบ','transparent','–','–','±20%','–')]
GRADES=[('A',4),('B+',3.5),('B',3),('C+',2.5),('C',2),('D+',1.5),('D',1),('F',0)]

# ตารางของชุดที่ 3 อ่านจาก set3-tools.js ตัวเดียวกับเครื่องคำนวณ (qa-set3.js ตรวจซ้ำกับค่าอ้างอิงที่เขียนมือ)
_S3_JS = """
const T=require(%s);
const zs=[...Array.from({length:20},(_,i)=>i+1),26,29,30,35,43,47,53,56,57,58,71,79,80,82,92,118];
const els=zs.map(z=>{const e=T.element(z);return {z,symbol:e.symbol,th:e.th,en:e.en,weight:e.weightText,group:e.group,period:e.period,series:e.series}});
const trig=[0,30,45,60,90].map(d=>{const r=T.trigValues(String(d),'deg');return {deg:d,rad:r.radText,sin:r.sin.text,cos:r.cos.text,tan:r.tan.text}});
const caps=['109','229','101','221','471','102','222','472','103','223','473','104','224','474','105','106'].map(c=>{const r=T.decodeCap(c);return {code:c,pf:r.text.pf,nf:r.text.nf,uf:r.text.uf}});
const tol=Object.keys(T.CAP_TOL).map(k=>[k,T.CAP_TOL[k].label]);
const cir=[[100,100],[1000,1000],[1000,2200],[220,330],[1000,2200,3300],[10000,10000,10000,10000]].map(l=>{const s=T.circuit('series',l,12),p=T.circuit('parallel',l,12);return {r:l.map(x=>T.eng(x,[[1e6,'MΩ'],[1e3,'kΩ'],[1,'Ω']],4).text),sr:s.total.text.R,si:s.total.text.I,pr:p.total.text.R,pi:p.total.text.I}});
console.log(JSON.stringify({els,trig,caps,tol,cir}));
""" % json.dumps(str(Path(__file__).resolve().parent/'set3-tools.js'))
S3=json.loads(subprocess.check_output(['node','-e',_S3_JS],text=True,encoding='utf-8'))
# ตาราง 5-20 ของหน้าขนาดสายไฟ อ่านจาก elec-tools.js ตัวเดียวกับเครื่องคำนวณ (qa-elec.js ตรวจกับค่าที่เขียนมือจาก 2 แหล่ง)
WIRE=json.loads(subprocess.check_output(['node','-e','const E=require(%s);console.log(JSON.stringify({cols:E.WIRE_COLS,rows:E.WIRE_5_20}))' % json.dumps(str(Path(__file__).resolve().parent/'elec-tools.js'))],text=True,encoding='utf-8'))
# ตาราง 5-22 วสท. (เดินบนลูกถ้วย) : (ขนาด ตร.มม., เรียงแนวตั้ง A, เรียงแนวนอน A) อ่านจากภาพหน้า Bangkok Cable หน้า 162 และ Yazaki หน้า 218 ตรงกันทุกช่อง (15 Dec 2026)
WIRE_5_22=[(4,30,37),(6,39,48),(10,56,67),(16,78,92),(25,113,127),(35,141,157),(50,171,191),(70,221,244),(95,271,297),(120,315,345),(150,365,397),(185,418,453),(240,495,535),(300,573,617),(400,692,741)]
TRIG_FORMULAS=[('sin A = ด้านตรงข้าม ÷ ด้านตรงข้ามมุมฉาก','สามเหลี่ยมมุมฉาก'),('cos A = ด้านประชิด ÷ ด้านตรงข้ามมุมฉาก','สามเหลี่ยมมุมฉาก'),('tan A = ด้านตรงข้าม ÷ ด้านประชิด = sin A ÷ cos A','สามเหลี่ยมมุมฉาก'),
 ('a² + b² = c²','ทฤษฎีบทพีทาโกรัส เมื่อ c เป็นด้านตรงข้ามมุมฉาก'),('a ÷ sin A = b ÷ sin B = c ÷ sin C','กฎของไซน์ ใช้เมื่อรู้ด้านกับมุมตรงข้าม (ASA AAS SSA)'),
 ('c² = a² + b² − 2ab cos C','กฎของโคไซน์ ใช้เมื่อรู้ 3 ด้าน (SSS) หรือ 2 ด้านกับมุมระหว่าง (SAS)'),('A + B + C = 180°','ผลรวมมุมภายในสามเหลี่ยม'),
 ('พื้นที่ = ½ × a × b × sin C','สามเหลี่ยมทั่วไป'),('sin² A + cos² A = 1','ใช้ได้กับทุกมุม'),('เรเดียน = องศา × π ÷ 180','แปลงองศาเป็นเรเดียน')]


def table(key,updated_year):
    extra=''
    if key in P4_KEYS:
        slug=next(s for s,k in P4_TOOL.items() if k==key); t=P4_TABLES[slug]
        rows='<tr>'+''.join(f'<th>{esc(h)}</th>' for h in t[0])+'</tr>'+''.join('<tr>'+''.join(f'<td>{esc(c)}</td>' for c in r)+'</tr>' for r in t[1:])
    elif key=='tdee':
        b=bmr('male',70,175,30)
        rows='<tr><th>ระดับกิจกรรม</th><th>ตัวคูณ</th><th>TDEE (kcal/วัน)</th></tr>'+''.join(f'<tr><td>{esc(d)}</td><td>{f}</td><td>{n0(b*f)}</td></tr>' for f,d in ACT)
        rows+=f'<tr><td colspan="3">ตัวอย่าง: ชาย 70 กก. สูง 175 ซม. อายุ 30 ปี BMR = {n2(b)} ≈ {n0(b)} kcal</td></tr>'
    elif key=='age':
        th=updated_year+543
        rows=f'<tr><th>ปีเกิด (พ.ศ.)</th><th>ปีเกิด (ค.ศ.)</th><th>อายุเมื่อถึงวันเกิดในปี {th}</th></tr>'+''.join(f'<tr><td>{y}</td><td>{y-543}</td><td>{th-y} ปี</td></tr>' for y in range(2510,2566,5))
    elif key=='ohm':
        ex=[(5,10),(9,3),(12,2),(12,100),(24,8),(220,44)]
        rows='<tr><th>แรงดัน V</th><th>ความต้านทาน R</th><th>กระแส I = V ÷ R</th><th>กำลัง P = V × I</th></tr>'+''.join(f'<tr><td>{v} V</td><td>{r} Ω</td><td>{g(v/r)} A</td><td>{g(v*v/r)} W</td></tr>' for v,r in ex)
    elif key=='grade':
        rows='<tr><th>เกรดตัวอักษร</th><th>ค่าระดับคะแนน</th></tr>'+''.join(f'<tr><td>{l}</td><td>{p}</td></tr>' for l,p in GRADES)
    elif key=='electric':
        ex=[('หลอด LED',10,8),('พัดลมตั้งพื้น',50,8),('ทีวี',100,5),('คอมพิวเตอร์ตั้งโต๊ะ',200,6),('หม้อหุงข้าว',700,1),('แอร์',1000,8)]
        rows='<tr><th>เครื่องใช้ (ตัวอย่างสมมติ)</th><th>วัตต์</th><th>ชม./วัน</th><th>หน่วยต่อ 30 วัน</th><th>ค่าไฟที่ 4 บาท/หน่วย</th></tr>'+''.join(f'<tr><td>{esc(n)}</td><td>{n0(w)}</td><td>{h}</td><td>{g(w*h*30/1000)}</td><td>{n2(w*h*30/1000*4)}</td></tr>' for n,w,h in ex)
    elif key=='sd':
        xs=[2,4,4,4,5,5,7,9]; m=sum(xs)/len(xs)
        rows='<tr><th>x</th><th>x − x̄</th><th>(x − x̄)²</th></tr>'+''.join(f'<tr><td>{x}</td><td>{g(x-m).replace('-','−')}</td><td>{g((x-m)**2)}</td></tr>' for x in xs)
        ss=sum((x-m)**2 for x in xs)
        rows+=f'<tr><td>Σx = {g(sum(xs))}, x̄ = {g(m)}</td><td>รวม</td><td>{g(ss)}</td></tr>'
    elif key=='fuel':
        rows='<tr><th>ระยะทาง</th><th>น้ำมันที่ใช้ (15 กม./ลิตร)</th><th>ค่าน้ำมันที่ 35 บาท/ลิตร</th></tr>'+''.join(f'<tr><td>{n0(d)} กิโลเมตร</td><td>{n2(d/15)} ลิตร</td><td>{n2(d/15*35)} บาท</td></tr>' for d in (50,100,200,300,500,1000))
    elif key=='btu':
        rooms=[(3,3),(3,4),(4,4),(4,5),(5,5),(5,6),(6,6),(6,8)]
        def sz(b):
            s=btu_size(b); return f'{s:,}' if s else 'เกิน 36,000 ควรปรึกษาช่าง'
        rows='<tr><th>ขนาดห้อง</th><th>ไม่โดนแดด (× 750)</th><th>โดนแดด (× 850)</th></tr>'+''.join(f'<tr><td>{w} × {l} ม. ({w*l} ตร.ม.)</td><td>{n0(w*l*750)} → แอร์ {sz(w*l*750)}</td><td>{n0(w*l*850)} → แอร์ {sz(w*l*850)}</td></tr>' for w,l in rooms)
    elif key=='molar':
        extra='<p class="field-note">Tc (เทคนีเชียม) ไม่มีมวลอะตอมมาตรฐาน เครื่องนี้ใช้ [98] ซึ่งเป็นเลขมวลของไอโซโทปที่อายุยืนที่สุด ตาม Royal Society of Chemistry ค่าเดียวกับหน้าตารางธาตุ</p>'
        rows='<tr><th>สาร</th><th>สูตรเคมี</th><th>มวลโมเลกุล (g/mol)</th></tr>'+''.join(f'<tr><td>{esc(n)}</td><td>{esc(f)}</td><td data-molar-check="{esc(f)}">{m}</td></tr>' for n,f,m in MOLAR_TABLE)
    elif key=='acwatt':
        rows='<tr><th>ขนาดแอร์ (BTU)</th><th>อินเวอร์เตอร์ (SEER)</th><th>อินเวอร์เตอร์กินไฟ (วัตต์)</th><th>ธรรมดา (SEER)</th><th>ธรรมดากินไฟ (วัตต์)</th><th>หน่วยต่อเดือนของอินเวอร์เตอร์ (8 ชั่วโมง × 30 วัน)</th><th>ค่าไฟอินเวอร์เตอร์ที่ 4 บาทต่อหน่วย</th></tr>'
        for b in BTU_SIZES:
            s,w,k,c=ac_row(b)
            sf=next(x for m,x in AC_SEER5_FIXED if b<=m); wf=round(b/sf)
            rows+=f'<tr data-ac-check="{b}"><td>{b:,}</td><td>{s:g}</td><td>{w:,}</td><td>{sf:g}</td><td data-ac-fixed="{b}">{wf:,}</td><td>{k:,.1f}</td><td>{c:,.2f}</td></tr>'
    elif key=='resistor':
        rows='<tr><th>สี</th><th>ตัวเลข</th><th>ตัวคูณ</th><th>ค่าคลาดเคลื่อน</th><th>สัมประสิทธิ์อุณหภูมิ (ppm/K)</th></tr>'+''.join(
            f'<tr><td><span class="swatch" style="background:{hx}"></span>{esc(th)}</td><td>{d}</td><td>{m}</td><td>{t}</td><td>{tc}</td></tr>' for th,hx,d,m,t,tc in RES_COLORS)
    elif key=='ptable':
        rows='<tr><th>เลขอะตอม</th><th>สัญลักษณ์</th><th>ชื่อไทย</th><th>ชื่ออังกฤษ</th><th>มวลอะตอม (g/mol)</th><th>หมู่</th><th>คาบ</th></tr>'+''.join(
            f'<tr data-pt-check="{e["z"]}"><td>{e["z"]}</td><td>{esc(e["symbol"])}</td><td>{esc(e["th"])}</td><td>{esc(e["en"])}</td><td>{e["weight"]}</td><td>{e["group"]}{" (แถวแยก)" if e["series"] else ""}</td><td>{e["period"]}</td></tr>' for e in S3['els'])
        extra='<p class="field-note">ตัวเลขในวงเล็บเหลี่ยม เช่น Tc [98] หมายถึงธาตุนี้ไม่มีมวลอะตอมมาตรฐาน จึงใช้เลขมวลของไอโซโทปที่อายุยืนที่สุด ตาม Royal Society of Chemistry</p><p class="field-note">ชื่อหมู่ IA ถึง VIIIA และ IIIB ถึง IIB ในตารางด้านบนใช้แบบเดียวกับหนังสือเรียนเคมีของไทย หมู่ 8 9 และ 10 รวมกันเรียกว่าหมู่ VIIIB ส่วนสีของช่องแบ่งตามหมวดธาตุ (GroupBlock) ของ PubChem สถาบันสุขภาพแห่งชาติสหรัฐอเมริกา</p>'
    elif key=='trig':
        rows='<tr><th>มุม</th><th>เรเดียน</th><th>sin</th><th>cos</th><th>tan</th></tr>'+''.join(
            f'<tr data-trig-check="{t["deg"]}"><td>{t["deg"]}°</td><td>{esc(t["rad"])}</td><td>{esc(t["sin"])}</td><td>{esc(t["cos"])}</td><td>{esc(t["tan"])}</td></tr>' for t in S3['trig'])
        extra='<div class="table-wrap"><table><tr><th>สูตร</th><th>ใช้เมื่อ</th></tr>'+''.join(f'<tr><td>{esc(a)}</td><td>{esc(b)}</td></tr>' for a,b in TRIG_FORMULAS)+'</table></div>'
    elif key=='cap':
        rows='<tr><th>รหัส</th><th>pF</th><th>nF</th><th>µF</th></tr>'+''.join(
            f'<tr data-cap-check="{c["code"]}"><td>{c["code"]}</td><td>{esc(c["pf"])}</td><td>{esc(c["nf"])}</td><td>{esc(c["uf"])}</td></tr>' for c in S3['caps'])
        extra='<div class="table-wrap"><table><tr><th>ตัวอักษร</th><th>ค่าคลาดเคลื่อน</th></tr>'+''.join(f'<tr><td>{k}</td><td>{esc(v)}</td></tr>' for k,v in S3['tol'])+'</table></div>'
        extra+='<p class="field-note">รหัสตัวเลข 3 หลักและตัวอักษรค่าคลาดเคลื่อนเป็นไปตามมาตรฐาน IEC 60062 (Marking codes for resistors and capacitors) ของคณะกรรมการระหว่างประเทศว่าด้วยเทคนิคไฟฟ้า</p>'
    elif key=='wire':
        rows=('<tr><th rowspan="3">ขนาดสาย (ตร.มม.)</th><th colspan="4">กลุ่มที่ 1 ร้อยท่อที่มีฉนวนความร้อนล้อมรอบ</th><th colspan="4">กลุ่มที่ 2 ร้อยท่อเดินเกาะผนัง</th></tr>'
              '<tr>'+'<th colspan="2">1 เฟส (2 เส้น)</th><th colspan="2">3 เฟส (3 เส้น)</th>'*2+'</tr><tr>'+'<th>แกนเดียว</th><th>หลายแกน</th>'*4+'</tr>'
              +''.join(f'<tr data-wire-check="{r["size"]:g}"><td>{r["size"]:g}</td>'+''.join(f'<td>{a}</td>' for a in r['amps'])+'</tr>' for r in WIRE['rows']))
        extra=('<p class="field-note">ขนาดกระแสเป็นแอมป์ สายทองแดงหุ้มฉนวนพีวีซี เช่น 60227 IEC 01, VCT, NYY อุณหภูมิตัวนำ 70 °C อุณหภูมิโดยรอบ 40 °C วงจรเดียวในท่อ '
               'ที่มา: ตารางที่ 5-20 มาตรฐานการติดตั้งทางไฟฟ้าสำหรับประเทศไทย พ.ศ. 2556 ของวิศวกรรมสถานแห่งประเทศไทย ตามที่พิมพ์ใน <a href="https://storage.bangkokcable.com/bcc/BCC_Electric_Design_Installation_Guide_2d9bc2ea5f.pdf" rel="noopener">คู่มือการออกแบบและติดตั้งระบบไฟฟ้าของ Bangkok Cable</a> หน้า 159 '
               'และ <a href="https://thaiyazaki-electricwire.co.th/images/downloadcatalog/_20240253132453Electrical%20Installation%20Book%20(EIT%20Standard%202564)%20Revise%202.pdf" rel="noopener">คู่มือการติดตั้งระบบไฟฟ้าอย่างมืออาชีพของ Thai Yazaki</a> ภาคผนวก A หน้า 218 (ฉบับปรับปรุงตามมาตรฐานปี 2564 ค่าในตารางนี้ตรงกับฉบับ 2556 ทุกช่อง) '
               'สาย 1 ถึง 2.5 ตร.มม. ตรงกับ <a href="https://web.archive.org/web/20240717152448/https://blog.rmutl.ac.th/montri/assets/%E0%B8%9A%E0%B8%97%E0%B8%97%E0%B8%B5%E0%B9%88-5--rev1-%E0%B8%A5%E0%B8%B7%E0%B8%AD%E0%B8%8A%E0%B8%B1%E0%B8%A2.pdf" rel="noopener">เอกสารบทที่ 5 มหาวิทยาลัยเทคโนโลยีราชมงคลล้านนา</a> '
               'ทุกช่องตรงกันทุกแหล่ง ต้นฉบับแบ่งกลุ่มที่ 1 และ 2 ด้วยรูปวาดการติดตั้ง ไม่มีคำบรรยาย คำอธิบายกลุ่มบนหน้านี้อ่านจากรูปวาด ให้ช่างไฟตรวจหน้างานก่อนติดตั้งทุกครั้ง</p>')
        # P4 ปิดงาน: ตาราง 5-22 เดินบนลูกถ้วยในอากาศ เปิดภาพหน้าจริง 2 แหล่งแล้วตรงกันทุกช่อง (Bangkok Cable หน้า 162 · Yazaki ภาคผนวก A หน้า 218)
        extra+=('<h3>ตารางที่ 5-22 สายแกนเดียวเดินบนลูกถ้วยในอากาศ (กลุ่มที่ 4)</h3><div class="table-wrap"><table><tr><th>ขนาดสาย (ตร.มม.)</th><th>เรียงแนวตั้งห่างกัน D</th><th>เรียงแนวนอนห่างกัน D</th></tr>'
                +''.join(f'<tr data-wire522-check="{z}"><td>{z}</td><td>{a}</td><td>{b}</td></tr>' for z,a,b in WIRE_5_22)+'</table></div>'
                '<p class="field-note">ขนาดกระแสเป็นแอมป์ สายทองแดงแกนเดียวหุ้มฉนวนพีวีซีตาม มอก.11-2553 ไม่เกิน 450/750 โวลต์ (60227 IEC 01, NYY) อุณหภูมิตัวนำ 70 °C อุณหภูมิโดยรอบ 40 °C '
                'D คือเส้นผ่านศูนย์กลางของสาย ระยะห่างระหว่างสายและจากผนังเท่ากับ D ตามรูปวาดในต้นฉบับ (แนวตั้งคือสายเรียงซ้อนกันขึ้นไปข้างผนัง แนวนอนคือสายเรียงเป็นแถวออกจากผนัง) '
                'ที่มา: ตารางที่ 5-22 ตามที่พิมพ์ใน <a href="https://storage.bangkokcable.com/bcc/BCC_Electric_Design_Installation_Guide_2d9bc2ea5f.pdf" rel="noopener">คู่มือของ Bangkok Cable</a> หน้า 162 '
                'และ <a href="https://image.makewebeasy.net/makeweb/0/Pf1yju86r/Document/_20220656034556Yazaki_Electrical_Installation_Book_compressed_A.pdf" rel="noopener">ภาคผนวก A คู่มือของ Thai Yazaki</a> หน้า 218 ตรงกันทุกช่อง '
                'ตารางนี้ไม่ได้ใช้ในเครื่องคำนวณด้านบน ซึ่งใช้ตาราง 5-20 สำหรับสายร้อยท่อ ให้ช่างไฟตรวจหน้างานก่อนติดตั้งทุกครั้ง</p>')
    elif key=='circuit':
        rows='<tr><th>ตัวต้านทาน</th><th>อนุกรม R รวม</th><th>อนุกรม I (12 V)</th><th>ขนาน R รวม</th><th>ขนาน I รวม (12 V)</th></tr>'+''.join(
            f'<tr data-cir-check="{i}"><td>{esc(" + ".join(c["r"]))}</td><td>{esc(c["sr"])}</td><td>{esc(c["si"])}</td><td>{esc(c["pr"])}</td><td>{esc(c["pi"])}</td></tr>' for i,c in enumerate(S3['cir']))
    return '<div class="table-wrap"><table>'+rows+'</table></div>'+extra

def cta(slug):
    app=CTA[slug]
    if not app: return '<div class="app-cta" data-app-cta></div>'
    return f'<div class="app-cta"><a class="button primary" href="{JOIN}"><span class="nw">แอป {app} กำลังเปิดทดสอบ</span> <span class="nw">ร่วมทดสอบฟรี</span></a></div>'

def opt(v,label,sel=False): return f'<option value="{v}"{" selected" if sel else ""}>{esc(label)}</option>'
MONTHS=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม']
# 15 Dec 2026 (P2-ข): ช่องตัวเลขคู่กับตัวเลือกหน่วย ค่าในตัวเลือกคือตัวคูณไปหน่วยหลัก
def ufield(label,key,value,units):
    o=''.join(f'<option value="{f}"'+(' selected' if f=='1' else '')+f'>{u}</option>' for f,u in units)
    return f'<label class="field">{label}<span class="unit-pair"><input data-ohm-{key} inputmode="decimal" value="{value}"><select class="select" data-ohm-{key}u aria-label="หน่วยของ{label}">{o}</select></span></label>'
OHM_EX=[('หลอด LED ต่อแหล่งจ่าย 12 V กินกระแส 500 mA หลอดมีความต้านทานและกินไฟเท่าไร',
         ['500 mA = 500 × 0.001 = 0.5 A','R = V ÷ I = 12 ÷ 0.5 = 24 Ω','P = V × I = 12 × 0.5 = 6 W'],'ความต้านทาน 24 Ω กินไฟ 6 W','12,1,500,0.001,,,,'),
        ('ต่อตัวต้านทาน 4.7 kΩ กับแบตเตอรี่ 9 V มีกระแสไหลกี่มิลลิแอมแปร์',
         ['4.7 kΩ = 4.7 × 1,000 = 4,700 Ω','I = V ÷ R = 9 ÷ 4,700 แอมแปร์ คูณ 1,000 ให้เป็นมิลลิแอมแปร์ = 9,000 ÷ 4,700 ≈ 1.91 mA','P = V² ÷ R = 81 ÷ 4,700 วัตต์ = 81,000 ÷ 4,700 มิลลิวัตต์ ≈ 17.23 mW'],'กระแสประมาณ 1.91 mA','9,1,,,4.7,1000,,'),
        ('กาต้มน้ำไฟฟ้า 2 kW ใช้กับไฟบ้าน 230 V กินกระแสกี่แอมแปร์',
         ['2 kW = 2 × 1,000 = 2,000 W','I = P ÷ V = 2,000 ÷ 230 ≈ 8.7 A','R = V² ÷ P = 52,900 ÷ 2,000 = 26.45 Ω'],'กระแสประมาณ 8.7 A','230,1,,,,,2,1000')]
OHM_EXAMPLES=('<section class="tool-card"><h2>ตัวอย่างโจทย์กฎของโอห์มพร้อมเฉลย</h2>'+''.join(
    f'<h3 class="sub-h">ข้อ {i+1}</h3><p>{q}</p><ol class="steps">'+''.join(f'<li>{s}</li>' for s in st)+f'</ol><p><strong>ตอบ {a}</strong></p>'
    f'<button type="button" class="button" data-ohm-fill="{fill}">ลองกับเครื่องคำนวณ</button>' for i,(q,st,a,fill) in enumerate(OHM_EX))+'</section>')
def field(label,attr,value='',mode='decimal',extra=''):
    return f'<label class="field">{label}<input {attr} inputmode="{mode}" value="{value}"{extra}></label>'
def date_fields(prefix,label):
    months=''.join(opt(i+1,m) for i,m in enumerate(MONTHS))
    return (f'<fieldset class="date-set"><legend>{label}</legend><div class="form-grid">'
            f'{field("วัน",f"data-{prefix}-d","","numeric")}'
            f'<label class="field">เดือน<select class="select" data-{prefix}-m>{months}</select></label>'
            f'{field("ปี",f"data-{prefix}-y","","numeric",' placeholder="เช่น 2540"')}</div></fieldset>')

def markup(slug):
    key=TOOL[slug]; end='<div class="result" data-result hidden></div>'+cta(slug)+'</form>'
    if key=='acwatt':
        types=opt('inverter','อินเวอร์เตอร์ เบอร์ 5 (SEER ขั้นต่ำ)',True)+opt('fixed','ธรรมดา เบอร์ 5 (SEER ขั้นต่ำ)')+opt('custom','กรอก SEER จากฉลากเอง')
        sizes=''.join(f'<option value="{b}">' for b in BTU_SIZES)
        return ('<form class="tool-card" data-ac-tool data-elec-tool><h2>คำนวณแอร์กินไฟกี่วัตต์</h2><div class="form-grid two">'
                +field('ขนาดแอร์ (BTU)','data-ac-btu list="ac-sizes"','12000','numeric')+f'<datalist id="ac-sizes">{sizes}</datalist>'
                +'<label class="field">ชนิดแอร์<select class="select" data-ac-type>'+types+'</select></label>'
                +field('SEER (ดูบนฉลากเบอร์ 5)','data-ac-seer','17.06')+field('เปิดวันละ (ชั่วโมง)','data-ac-hours','8')
                +field('จำนวนวันต่อเดือน','data-ac-days','30','numeric')
                +'<label class="field">วิธีคิดค่าไฟ<select class="select" data-ac-mode><option value="flat" selected>ราคาต่อหน่วยคงที่</option><option value="bill">บิลจริง อัตราก้าวหน้า + Ft + VAT</option></select></label>'
                +'<label class="field" data-ac-flat>ค่าไฟต่อหน่วย (บาท)<input data-ac-rate inputmode="decimal" value="4"></label>'
                +'<label class="field" data-ac-billfield hidden>หน่วยไฟอื่นในบ้านต่อเดือน<input data-ac-other inputmode="decimal" value="200"></label>'
                +'</div><div data-ac-billfield hidden>'+BILL_TYPES('data-ac-billtype')+'</div>'
                '<div data-ac-billfield hidden><p class="field-note">โหมดบิลจริงคิดค่าไฟส่วนที่เพิ่มขึ้นเพราะแอร์ คือบิลเมื่อมีแอร์ลบบิลเมื่อไม่มีแอร์ หน่วยไฟอื่นในบ้านดูได้จากบิลเดือนที่ไม่ได้เปิดแอร์</p>'+tariff_note()+'</div>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณ</button></div>'
                '<p class="field-note">SEER ตั้งต้นเป็นค่าต่ำสุดของฉลากเบอร์ 5 ที่การไฟฟ้าฝ่ายผลิตแห่งประเทศไทยใช้ตั้งแต่ 1 ม.ค. 2567 แอร์ที่ได้ดาวเพิ่มมี SEER สูงกว่านี้ ค่าไฟต่อหน่วยใช้ 4 บาทเท่ากับหน้าคำนวณค่าไฟ</p>'
                '<p class="field-note" data-ac-source>ที่มาของค่า SEER: <a href="https://labelno5.egat.co.th/home/wp-content/uploads/2026/12/02_handbook2_AC_69.pdf" rel="noopener">ข้อกำหนดโครงการฉลากประหยัดไฟฟ้าเบอร์ 5 เครื่องปรับอากาศ EGAT AC ED.5/01-2026 ของการไฟฟ้าฝ่ายผลิตแห่งประเทศไทย</a> ตารางที่ 6 (แอร์ธรรมดา Fixed Speed ไม่เกิน 27,296 BTU ต่ำสุด 13.17 และ 27,297 ถึง 40,944 BTU ต่ำสุด 12.56) และตารางที่ 7 (อินเวอร์เตอร์ ไม่เกิน 27,296 BTU ต่ำสุด 17.06 และ 27,297 ถึง 40,944 BTU ต่ำสุด 16.04)</p>'
                '<div class="result" data-result hidden></div>'+cta(slug)+'</form>')
    if key=='ptable':
        return ('<section class="tool-card"><h2>ตารางธาตุ 118 ธาตุ</h2><div data-pt-tool data-elec-tool></div>'
                '<noscript><p class="field-note">ตารางธาตุแบบกดดูครบ 118 ธาตุต้องเปิด JavaScript ด้านล่างของหน้ามีตารางธาตุที่ใช้บ่อยไว้ดูแทน</p></noscript>'+cta(slug)+'</section>')
    if key=='trig':
        return ('<section class="tool-card"><h2>คำนวณตรีโกณมิติ</h2><div data-trig-tool data-elec-tool></div>'
                '<noscript><p class="field-note">เครื่องคำนวณนี้ต้องเปิด JavaScript</p></noscript>'+cta(slug)+'</section>')
    if key in P4_KEYS:
        return (f'<section class="tool-card"><h2>{esc(CONTENT[slug]["h1"])}</h2><div data-p4="{key}"></div>'
                '<noscript><p class="field-note">เครื่องคำนวณนี้ต้องเปิด JavaScript</p></noscript>'+cta(slug)+'</section>')
    if key=='cap':
        return ('<section class="tool-card"><h2>ตัวเก็บประจุ อ่านรหัส แปลงหน่วย ต่ออนุกรมขนาน</h2><div data-cap-tool data-elec-tool></div>'
                '<noscript><p class="field-note">เครื่องคำนวณนี้ต้องเปิด JavaScript</p></noscript>'+cta(slug)+'</section>')
    if key=='wire':
        return ('<form class="tool-card" data-wire-tool data-elec-tool><h2>คำนวณขนาดสายไฟและเบรกเกอร์</h2><div class="form-grid two">'
                +field('กำลังไฟรวมในวงจร (วัตต์)','data-wire-watts','3500')
                +'<label class="field">ระบบไฟ<select class="select" data-wire-phase>'+opt('1','1 เฟส (ไฟบ้าน)',True)+opt('3','3 เฟส')+'</select></label>'
                +field('แรงดัน (โวลต์)','data-wire-volts','230')+field('ตัวประกอบกำลัง PF','data-wire-pf','1')
                +'<label class="field">วิธีเดินสาย<select class="select" data-wire-group>'+opt('2','ร้อยท่อเดินเกาะผนัง (กลุ่มที่ 2)',True)+opt('1','ร้อยท่อที่มีฉนวนความร้อนล้อมรอบ (กลุ่มที่ 1)')+'</select></label>'
                +'<label class="field">ชนิดสาย<select class="select" data-wire-core>'+opt('single','สายแกนเดียว เช่น 60227 IEC 01',True)+opt('multi','สายหลายแกน เช่น VCT หรือ NYY')+'</select></label></div>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณ</button></div>'
                '<p class="field-note">แรงดันตั้งต้น 230 โวลต์สำหรับ 1 เฟส และ 400 โวลต์สำหรับ 3 เฟส ตามที่การไฟฟ้านครหลวงระบุ เครื่องทำความร้อนใช้ PF = 1 เครื่องที่มีมอเตอร์ดูค่า PF บนฉลาก</p>'
                '<div class="result" data-result hidden></div>'+cta(slug)+'</form>')
    if key=='circuit':
        return ('<section class="tool-card"><h2>คำนวณวงจรตัวต้านทานอนุกรมและขนาน</h2><div data-circuit-tool data-elec-tool></div>'
                '<noscript><p class="field-note">เครื่องคำนวณนี้ต้องเปิด JavaScript</p></noscript>'+cta(slug)+'</section>')
    if key=='resistor':
        return ('<section class="tool-card"><h2>อ่านค่าสีตัวต้านทาน</h2><div data-resistor-tool data-elec-tool></div>'
                '<p class="field-note">เลือกสีจากแถบที่อยู่ชิดขาด้านหนึ่งก่อน แถบค่าคลาดเคลื่อนมักเป็นสีทอง เงิน หรือน้ำตาล และเว้นห่างจากแถบอื่นเล็กน้อย</p>'
                '<noscript><p class="field-note">เครื่องคำนวณนี้ต้องเปิด JavaScript</p></noscript>'+cta(slug)+'</section>')
    if key=='molar':
        return ('<section class="tool-card"><h2>คำนวณมวลโมเลกุลจากสูตรเคมี</h2><div data-sci-molar></div>'
                '<noscript><p class="field-note">เครื่องคำนวณนี้ต้องเปิด JavaScript</p></noscript>'+cta(slug)+'</section>')
    if key=='tdee':
        acts=''.join(opt(f,f'{d} (× {f})',f==1.55) for f,d in ACT)
        return ('<form class="tool-card" data-tool-form><h2>คำนวณ BMR และ TDEE</h2><div class="form-grid two">'
                '<label class="field">เพศ<select class="select" data-tdee-sex>'+opt('male','ชาย',True)+opt('female','หญิง')+'</select></label>'
                +field('อายุ (ปี)','data-tdee-age','30','numeric')+field('น้ำหนัก (กก.)','data-tdee-w','70')+field('ส่วนสูง (ซม.)','data-tdee-h','175')+'</div>'
                '<label class="field wide-field">ระดับกิจกรรม<select class="select" data-tdee-act>'+acts+'</select></label>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณ TDEE</button></div>'
                '<p class="field-note">สูตร Mifflin-St Jeor เป็นค่าประมาณทั่วไป ไม่ใช่ผลตรวจทางการแพทย์</p>'+end)
    if key=='age':
        # 15 Dec 2026 (P1): เลือก พ.ศ./ค.ศ. + ฟอร์มนับวันระหว่าง 2 วันที่ (ทุกวัน/ทำงาน 5 วัน/6 วัน) และบวกลบวัน
        era=lambda attr:f'<label class="field wide-field">ปีที่กรอก<select class="select" {attr}><option value="be" selected>พ.ศ.</option><option value="ce">ค.ศ.</option></select></label>'
        dd=('<form class="tool-card" data-dd-form><h2>นับวันระหว่าง 2 วันที่ และบวกลบวัน</h2>'+era('data-dd-era')+date_fields('dda','วันเริ่มต้น')+date_fields('ddb','วันสิ้นสุด')+
            '<div class="tool-actions"><button class="button primary" type="submit">นับวัน</button></div><div class="result" data-dd-result hidden></div>'
            '<label class="field wide-field">จำนวนวันที่จะบวกหรือลบจากวันเริ่มต้น<input data-dd-n inputmode="numeric" value="30"></label>'
            '<div class="tool-actions"><button class="button" type="button" data-dd-add>บวกวัน</button><button class="button" type="button" data-dd-sub>ลบวัน</button></div><div class="result" data-dd-add-result hidden></div>'
            '<p class="field-note">วันทำงานนับรวมวันแรกและวันสุดท้าย ทำงาน 5 วันคือจันทร์ถึงศุกร์ ทำงาน 6 วันคือจันทร์ถึงเสาร์ ยังไม่หักวันหยุดนักขัตฤกษ์</p>'
            '<noscript><p>เปิด JavaScript เพื่อใช้เครื่องคำนวณ</p></noscript></form>')
        return ('<form class="tool-card" data-tool-form><h2>คำนวณอายุจากวันเกิด</h2>'+era('data-age-era')+date_fields('birth','วันเกิด')+date_fields('to','คำนวณถึงวันที่ (ตั้งต้นเป็นวันนี้)')+
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณอายุ</button><button class="button" type="button" data-age-today>ใช้วันนี้</button></div>'
                '<p class="field-note">เลือก พ.ศ. หรือ ค.ศ. ได้ ถ้าเลือก พ.ศ. ระบบลบ 543 ให้เป็น ค.ศ. ก่อนคำนวณ</p>'+end+dd)
    if key=='ohm':
        return ('<form class="tool-card" data-tool-form><h2>คำนวณกฎของโอห์ม</h2><p class="field-note">กรอก 2 ช่อง แล้วเว้นว่าง 2 ช่องที่ต้องการหา</p><div class="form-grid two">'
                +ufield('แรงดัน V','v','12',[('0.001','mV'),('1','V'),('1000','kV')])+ufield('กระแส I','i','',[('0.001','mA'),('1','A')])+ufield('ความต้านทาน R','r','2',[('1','Ω'),('1000','kΩ'),('1000000','MΩ')])+ufield('กำลังไฟฟ้า P','p','',[('1','W'),('1000','kW')])+'</div>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณ</button><button class="button" type="button" data-ohm-clear>ล้างค่า</button></div>'+end
                +OHM_EXAMPLES)
    if key=='grade':
        grades=''.join(opt(p,f'{l} ({p})',p==4) for l,p in GRADES)
        row=('<div class="grade-row" data-grade-row><label class="field">วิชา<input data-grade-name placeholder="ชื่อวิชา (ไม่บังคับ)"></label>'
             '<label class="field">หน่วยกิต<input data-grade-credit inputmode="decimal" value="3"></label>'
             '<label class="field">เกรด<select class="select" data-grade-value>'+grades+'</select></label>'
             '<button type="button" class="button grade-del" data-grade-del aria-label="ลบวิชานี้">ลบ</button></div>')
        return ('<form class="tool-card" data-tool-form><h2>คำนวณเกรดเฉลี่ย GPA / GPAX</h2><div data-grade-rows>'+row*3+'</div><template data-grade-template>'+row+'</template>'
                # 15 Dec 2026 (P1): GPAX สะสม (เกรดเดิม + หน่วยกิตเดิม) และฟอร์มหาเกรดเทอมนี้ที่ต้องได้เพื่อถึง GPAX เป้าหมาย
                '<fieldset class="prev-set"><legend>เกรดสะสมก่อนเทอมนี้ (ไม่บังคับ ใส่เพื่อคิด GPAX ใหม่)</legend><div class="form-grid two">'
                +field('GPAX เดิม','data-prev-gpax','','decimal',' placeholder="เช่น 3.25"')+field('หน่วยกิตสะสมเดิม','data-prev-credits','','decimal',' placeholder="เช่น 60"')+'</div></fieldset>'
                '<div class="tool-actions"><button class="button" type="button" data-grade-add>+ เพิ่มวิชา</button><button class="button primary" type="submit">คำนวณเกรดเฉลี่ย</button></div>'+end
                +'<form class="tool-card" data-target-form><h2>เทอมนี้ต้องได้เกรดเท่าไรถึงจะได้ GPAX ตามเป้า</h2><div class="form-grid two">'
                +field('GPAX ปัจจุบัน','data-t-gpax','2.80')+field('หน่วยกิตสะสมปัจจุบัน','data-t-credits','60')+field('หน่วยกิตเทอมนี้','data-t-term','21')+field('GPAX เป้าหมาย','data-t-target','3.00')+'</div>'
                '<div class="tool-actions"><button class="button primary" type="submit">หาเกรดที่ต้องได้</button></div><div class="result" data-target-result hidden></div>'
                '<p class="field-note">GPAX บนใบเกรดมักปัดหรือตัดทศนิยมไว้แล้ว ผลจึงคลาดได้เล็กน้อย ควรเผื่อเกรดเทอมนี้ไว้สูงกว่าที่คำนวณเล็กน้อย</p>'
                '<noscript><p>เปิด JavaScript เพื่อใช้เครื่องคำนวณ</p></noscript></form>')
    if key=='electric':
        return ('<form class="tool-card" data-tool-form><h2>คำนวณค่าไฟเครื่องใช้ไฟฟ้า</h2><div class="form-grid two">'
                +field('กำลังไฟ (วัตต์)','data-el-w','1000')+field('ใช้วันละ (ชั่วโมง)','data-el-h','8')+field('จำนวนวัน','data-el-d','30','numeric')+field('ค่าไฟต่อหน่วย (บาท)','data-el-rate','4')+'</div>'
                '<p class="field-note">4 บาทต่อหน่วยเป็นค่าตั้งต้นสำหรับประมาณเท่านั้น อัตราจริงขึ้นกับการไฟฟ้า อัตราขั้นบันได และค่า Ft ในบิลของคุณ</p>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณค่าไฟ</button></div>'+end
                +'<form class="tool-card" data-bill-tool><h2>คิดค่าไฟแบบบิลจริง (บ้านอยู่อาศัย)</h2><div class="form-grid two">'
                +field('หน่วยไฟที่ใช้ทั้งเดือน (kWh)','data-bill-units','300')+field('ค่า Ft (สตางค์ต่อหน่วย)','data-bill-ft',g(TARIFF['ft']*100))+'</div>'+BILL_TYPES('data-bill-type')+TYPE_NOTE
                +'<p class="field-note">ค่า Ft ตั้งต้นเป็นค่าของงวดล่าสุดตามประกาศ ถ้าจะเทียบกับบิลงวดอื่น แก้เป็นค่า Ft ที่พิมพ์ในบิลนั้น ค่า Ft ติดลบได้ ถ้าบิลงวดนั้นเป็นค่าลบ</p>'
                +'<div class="tool-actions"><button class="button primary" type="submit">คิดค่าไฟแบบบิลจริง</button></div>'+tariff_note()
                +'<div class="result" data-result hidden></div><noscript><p class="field-note">เครื่องคำนวณนี้ต้องเปิด JavaScript</p></noscript></form>'
                +'<form class="tool-card" data-p2-appl novalidate><h2>รวมค่าไฟหลายเครื่องใช้ไฟฟ้า คิดแบบบิลจริง</h2><p class="field-note">ใส่เครื่องใช้ทุกชิ้นในบ้าน ระบบรวมเป็นหน่วยต่อเดือน แล้วคิดค่าไฟด้วยอัตราก้าวหน้า ค่าบริการ Ft และ VAT แบบเดียวกับเครื่องคิดบิลจริงด้านบน ตู้เย็นคอมเพรสเซอร์ไม่ได้ทำงานตลอด 24 ชั่วโมง ใส่ชั่วโมงประมาณ 8 ถึง 12 จะใกล้จริงกว่า</p><div data-p2-rows><div class="appl-row" data-p2-row><label class="field">เครื่องใช้<input data-p2-an value="แอร์ 12,000 BTU"></label><label class="field">วัตต์<input data-p2-aw inputmode="decimal" value="1000"></label><label class="field">ชั่วโมงต่อวัน<input data-p2-ah inputmode="decimal" value="8"></label><label class="field">จำนวน<input data-p2-aq inputmode="numeric" value="1"></label><button type="button" class="button appl-del" data-p2-del aria-label="ลบรายการนี้">ลบ</button></div><div class="appl-row" data-p2-row><label class="field">เครื่องใช้<input data-p2-an value="ตู้เย็น"></label><label class="field">วัตต์<input data-p2-aw inputmode="decimal" value="150"></label><label class="field">ชั่วโมงต่อวัน<input data-p2-ah inputmode="decimal" value="24"></label><label class="field">จำนวน<input data-p2-aq inputmode="numeric" value="1"></label><button type="button" class="button appl-del" data-p2-del aria-label="ลบรายการนี้">ลบ</button></div><div class="appl-row" data-p2-row><label class="field">เครื่องใช้<input data-p2-an value="หลอด LED"></label><label class="field">วัตต์<input data-p2-aw inputmode="decimal" value="10"></label><label class="field">ชั่วโมงต่อวัน<input data-p2-ah inputmode="decimal" value="6"></label><label class="field">จำนวน<input data-p2-aq inputmode="numeric" value="5"></label><button type="button" class="button appl-del" data-p2-del aria-label="ลบรายการนี้">ลบ</button></div></div><template data-p2-row-tpl><div class="appl-row" data-p2-row><label class="field">เครื่องใช้<input data-p2-an value=""></label><label class="field">วัตต์<input data-p2-aw inputmode="decimal" value=""></label><label class="field">ชั่วโมงต่อวัน<input data-p2-ah inputmode="decimal" value=""></label><label class="field">จำนวน<input data-p2-aq inputmode="numeric" value="1"></label><button type="button" class="button appl-del" data-p2-del aria-label="ลบรายการนี้">ลบ</button></div></template><div class="tool-actions"><button type="button" class="button" data-p2-add>เพิ่มเครื่องใช้</button></div><div class="form-grid two">'+field('จำนวนวันต่อเดือน','data-p2-days','30','numeric')+'</div>'+BILL_TYPES('data-p2-type')+'<div class="tool-actions"><button class="button primary" type="submit">รวมค่าไฟทั้งบ้าน</button></div><div class="result" data-p2-out hidden></div></form>')
    if key=='sd':
        return ('<form class="tool-card" data-tool-form><h2>หาส่วนเบี่ยงเบนมาตรฐาน</h2><label class="field">ข้อมูล (คั่นด้วยจุลภาค เว้นวรรค หรือขึ้นบรรทัดใหม่)<textarea class="textarea" data-sd-input rows="3">2, 4, 4, 4, 5, 5, 7, 9</textarea></label>'
                '<label class="field wide-field">ข้อมูลชุดนี้เป็น<select class="select" data-sd-mode><option value="pop" selected>ประชากร ทั้งหมดที่สนใจ (หารด้วย N)</option><option value="sample">ตัวอย่าง สุ่มมาบางส่วน (หารด้วย n − 1)</option></select></label>'
                '<p class="field-note">ใช้แบบประชากรเมื่อข้อมูลครบทุกหน่วยที่สนใจ เช่น คะแนนนักเรียนทุกคนในห้อง ใช้แบบตัวอย่างเมื่อข้อมูลสุ่มมาบางส่วนเพื่อประมาณทั้งกลุ่ม เช่น สอบถาม 30 คนจากทั้งโรงเรียน</p>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณ SD</button></div>'+end)
    if key=='fuel':
        return ('<form class="tool-card" data-tool-form><h2>คำนวณค่าน้ำมันเดินทาง</h2><div class="form-grid two">'
                +field('ระยะทาง (กม.)','data-fuel-km','100')+field('อัตราสิ้นเปลือง','data-fuel-kml','15')+'<label class="field">หน่วยอัตรา<select class="select" data-fuel-unit><option value="kmpl" selected>กิโลเมตรต่อลิตร</option><option value="l100">ลิตรต่อ 100 กิโลเมตร</option></select></label>'+field('ราคาน้ำมัน (บาท/ลิตร)','data-fuel-price','35')+
                '<label class="field">เที่ยว<select class="select" data-fuel-trip>'+opt('1','เที่ยวเดียว',True)+opt('2','ไป-กลับ')+'</select></label></div>'
                '<p class="field-note">35 บาทเป็นค่าตั้งต้นเท่านั้น ราคาน้ำมันเปลี่ยนบ่อย ใส่ราคาที่ปั๊มวันนี้</p>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณค่าน้ำมัน</button></div>'+end
                +'<form class="tool-card" data-p2-fuel-rev novalidate><h2>หาน้ำมันที่ต้องใช้ หรือหาอัตราสิ้นเปลืองของรถ</h2><label class="field wide-field">ต้องการหา<select class="select" data-p2-fmode><option value="eco" selected>อัตราสิ้นเปลืองจากระยะทางกับลิตรที่เติม</option><option value="need">น้ำมันที่ต้องใช้ในการเดินทาง</option></select></label><div class="form-grid two">'+field('ระยะทาง (กิโลเมตร)','data-p2-fkm','450')+'<label class="field" data-p2-feco>ลิตรที่เติมจนเต็มถัง<input data-p2-flit inputmode="decimal" value="30"></label><label class="field" data-p2-fneed>อัตราสิ้นเปลือง<input data-p2-frate inputmode="decimal" value="15"></label><label class="field" data-p2-fneed>หน่วยอัตรา<select class="select" data-p2-funit><option value="kmpl" selected>กิโลเมตรต่อลิตร</option><option value="l100">ลิตรต่อ 100 กิโลเมตร</option></select></label></div><p class="field-note" data-p2-feco>วิธีวัดเอง เติมน้ำมันเต็มถังแล้วจดเลขไมล์ ขับตามปกติ แล้วเติมเต็มถังอีกครั้ง ระยะทางที่ขับ ÷ ลิตรที่เติมรอบหลัง คืออัตราสิ้นเปลืองจริงของรถคุณ</p><div class="tool-actions"><button class="button primary" type="submit">คำนวณ</button></div><div class="result" data-p2-out hidden></div></form><section class="tool-card"><h2>อัตราสิ้นเปลืองโดยประมาณตามประเภทรถ</h2><div class="table-wrap"><table class="mini-table"><tr><th>ประเภท</th><th>รุ่นตัวอย่าง</th><th>ลิตรต่อ 100 กิโลเมตร</th><th>กิโลเมตรต่อลิตร</th></tr><tr><td>รถเก๋งอีโคคาร์ เบนซิน 1.2 ลิตร</td><td><a href="https://car.ecosticker.go.th/landing-page/detail/7a0dd5d3-17c0-4cab-ba52-bcbf66b008c6" rel="noopener">Toyota Yaris Ativ Premium 1.2 (2026)</a></td><td>4.3</td><td>23.3</td></tr><tr><td>รถเก๋งเบนซิน 1.8 ลิตร</td><td><a href="https://car.ecosticker.go.th/landing-page/detail/01e6ce81-c0ce-43b4-bce5-4f27bc938a30" rel="noopener">Toyota Corolla Altis 1.8G (2026)</a></td><td>6.6</td><td>15.2</td></tr><tr><td>รถไฮบริด</td><td><a href="https://car.ecosticker.go.th/landing-page/detail/839dcd92-35c9-486e-824b-85c9a0a332ba" rel="noopener">Toyota Corolla Cross HEV Smart 1.8 (2026)</a></td><td>4.2</td><td>23.8</td></tr><tr><td>รถกระบะดีเซล 2.4 ลิตร</td><td><a href="https://car.ecosticker.go.th/landing-page/detail/09e86fd8-1726-4eef-bdcc-ab43717bb8c6" rel="noopener">Toyota Hilux Revo DC Prerunner 2.4 AT (2024)</a></td><td>7.3</td><td>13.7</td></tr><tr><td>รถกระบะดีเซล 2.2 ลิตร</td><td><a href="https://car.ecosticker.go.th/landing-page/detail/9ffe2074-7712-435f-808b-2a52d18cd889" rel="noopener">Isuzu D-Max Hi-Lander 2.2 Ddi Z AT (2027)</a></td><td>6.6</td><td>15.2</td></tr><tr><td>มอเตอร์ไซค์ 110 cc</td><td><a href="https://motorcycle.ecosticker.go.th/" rel="noopener">Honda Wave110i (2025)</a></td><td>1.31</td><td>76.3</td></tr><tr><td>มอเตอร์ไซค์ 125 cc</td><td><a href="https://motorcycle.ecosticker.go.th/" rel="noopener">Honda Click125 (2024)</a></td><td>1.96</td><td>51.0</td></tr></table></div><p class="field-note">ค่าจาก <a href="https://car.ecosticker.go.th/" rel="noopener">ECO Sticker ของสำนักงานเศรษฐกิจอุตสาหกรรม</a> สภาวะรวม (Combined) รถยนต์ทดสอบในห้องปฏิบัติการตาม UN R101 ส่วนมอเตอร์ไซค์มาจาก<a href="https://motorcycle.ecosticker.go.th/" rel="noopener">เว็บ ECO Sticker รถจักรยานยนต์</a> ขับจริงบนถนนมักกินน้ำมันมากกว่าค่าในตารางนี้ ใช้เป็นจุดเริ่มต้นแล้ววัดจากรถของคุณเอง</p></section>')
    if key=='btu':
        return ('<form class="tool-card" data-tool-form><h2>คำนวณ BTU แอร์ตามขนาดห้อง</h2><div class="form-grid two">'
                +field('กว้าง (เมตร)','data-btu-w','4')+field('ยาว (เมตร)','data-btu-l','5')
                +field('ความสูงเพดาน (เมตร)','data-btu-h','','decimal',' placeholder="2.7"')+'</div>'
                # 15 Dec 2026 (P1): เลือกวิธีคิด แบบง่าย 750/850 หรือประเภทห้องตามเครื่องคำนวณของ Carrier (+ ห้องใต้หลังคา × 1.15, แดดส่อง × 1.2)
                '<label class="field wide-field">วิธีคิด<select class="select" data-btu-mode>'+opt('simple','แบบง่าย 750 หรือ 850 BTU ต่อตารางเมตร',True)+opt('carrier','ตามประเภทห้อง (ตัวคูณของ Carrier)')+'</select></label>'
                '<div data-btu-simple><label class="field wide-field">แดด<select class="select" data-btu-sun>'+opt('0','ห้องไม่โดนแดด (× 750)',True)+opt('1','ห้องโดนแดด (× 850)')+'</select></label></div>'
                '<div data-btu-carrier hidden><label class="field wide-field">ประเภทห้อง<select class="select" data-btu-room>'+opt('800','ห้องนอน (× 800)',True)+opt('850','ห้องนั่งเล่น (× 850)')+opt('900','ห้องรับประทานอาหาร (× 900)')+opt('1000','สำนักงาน (× 1,000)')+'</select></label>'
                '<label class="check"><input type="checkbox" data-btu-attic> ห้องใต้หลังคา (× 1.15)</label><label class="check"><input type="checkbox" data-btu-csun> แดดส่องถึงห้อง (× 1.2)</label></div>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณ BTU</button></div>'
                '<p class="field-note">ตัวคูณประเภทห้อง ห้องใต้หลังคา และแดด มาจาก<a href="https://carrierthailand.com/btu-calculator/" rel="noopener">เครื่องคำนวณ BTU ของ Carrier ประเทศไทย</a> · ความสูงฐาน 2.70 เมตรมาจาก<a href="https://www.daikin.co.th/service-btu-calculation" rel="noopener">เครื่องคำนวณ BTU ของ Daikin ประเทศไทย</a> ซึ่งระบุว่าการคำนวณใช้กับห้องสูงประมาณ 2.70 เมตร · เพดานสูงกว่านี้คูณเพิ่มตามสัดส่วน ความสูง ÷ 2.7 เป็นค่าประมาณจากปริมาตรห้อง ผู้ผลิตไม่ได้ให้สูตรนี้</p>'+end)
