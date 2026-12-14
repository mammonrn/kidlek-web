# หน้าเครื่องคำนวณชุดที่ 2 (12 Dec 2026) แยกจาก build.py เพื่อไม่ให้กระทบการ render 12 หน้าเดิม
# build.py นำ NEW_PAGES ไปต่อท้าย PAGES หลังจับคู่ EDITORIAL แล้ว ลำดับหน้าเดิมจึงไม่เปลี่ยน
import html, math
from new_content import CONTENT

def esc(x): return html.escape(str(x), quote=True)
from decimal import Decimal, ROUND_HALF_UP
# ปัด .5 ขึ้นเหมือน Math.round ใน app.js (f-string ของ Python ปัด .5 ไปหาเลขคู่)
def _r(x,d): return Decimal(repr(x)).quantize(Decimal(1).scaleb(-d),rounding=ROUND_HALF_UP)
def n0(x): return f'{_r(x,0):,.0f}'
def n2(x): return f'{_r(x,2):,.2f}'
def g(x):
    s=f'{x:,.4f}'.rstrip('0').rstrip('.')
    return s

JOIN='/ร่วมทดสอบ/'
# แอปที่ยังไม่ production ห้ามลิงก์ Play: ส่งไปหน้าร่วมทดสอบแทน · None = ปุ่ม MathCraft เดิม (app.js เติมลิงก์ Play)
CTA={'คำนวณ-tdee':'DailyCraft','คำนวณอายุ':'DailyCraft','กฎของโอห์ม':'SciCraft','คำนวณเกรด':None,'คำนวณค่าไฟ':'DailyCraft','ส่วนเบี่ยงเบนมาตรฐาน':None,'คำนวณค่าน้ำมัน':'DailyCraft','คำนวณ-btu-แอร์':'DailyCraft','คำนวณมวลโมเลกุล':'SciCraft'}
TOOL={'คำนวณ-tdee':'tdee','คำนวณอายุ':'age','กฎของโอห์ม':'ohm','คำนวณเกรด':'grade','คำนวณค่าไฟ':'electric','ส่วนเบี่ยงเบนมาตรฐาน':'sd','คำนวณค่าน้ำมัน':'fuel','คำนวณ-btu-แอร์':'btu','คำนวณมวลโมเลกุล':'molar'}
NAV=[('คำนวณ-tdee','TDEE'),('คำนวณอายุ','คำนวณอายุ'),('กฎของโอห์ม','กฎของโอห์ม'),('คำนวณเกรด','เกรด GPA'),('คำนวณค่าไฟ','ค่าไฟ'),('ส่วนเบี่ยงเบนมาตรฐาน','SD'),('คำนวณค่าน้ำมัน','ค่าน้ำมัน'),('คำนวณ-btu-แอร์','BTU แอร์'),('คำนวณมวลโมเลกุล','มวลโมเลกุล')]
RELATED={
  'คำนวณ-tdee':['คำนวณอายุ','แปลงหน่วย','คิดเปอร์เซ็นต์',''],
  'คำนวณอายุ':['คำนวณ-tdee','คำนวณเกรด','','แปลงหน่วย'],
  'กฎของโอห์ม':['คำนวณค่าไฟ','เครื่องคิดเลขวิทยาศาสตร์','แก้สมการ','แปลงหน่วย'],
  'คำนวณเกรด':['ส่วนเบี่ยงเบนมาตรฐาน','คิดเปอร์เซ็นต์','คำนวณอายุ',''],
  'คำนวณค่าไฟ':['คำนวณ-btu-แอร์','กฎของโอห์ม','ถอด-vat','คำนวณค่าน้ำมัน'],
  'ส่วนเบี่ยงเบนมาตรฐาน':['คำนวณเกรด','เครื่องคิดเลขวิทยาศาสตร์','คิดเปอร์เซ็นต์',''],
  'คำนวณค่าน้ำมัน':['คำนวณค่าไฟ','แปลงหน่วย','คิดเปอร์เซ็นต์','ถอด-vat'],
  'คำนวณ-btu-แอร์':['คำนวณค่าไฟ','แปลงหน่วย','ไร่-งาน-ตารางวา',''],
  'คำนวณมวลโมเลกุล':['เครื่องคิดเลขวิทยาศาสตร์','กฎของโอห์ม','คิดเปอร์เซ็นต์','แปลงหน่วย']}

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
GRADES=[('A',4),('B+',3.5),('B',3),('C+',2.5),('C',2),('D+',1.5),('D',1),('F',0)]

def table(key,updated_year):
    if key=='tdee':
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
        rows='<tr><th>x</th><th>x − x̄</th><th>(x − x̄)²</th></tr>'+''.join(f'<tr><td>{x}</td><td>{g(x-m)}</td><td>{g((x-m)**2)}</td></tr>' for x in xs)
        ss=sum((x-m)**2 for x in xs)
        rows+=f'<tr><td>Σx = {g(sum(xs))}, x̄ = {g(m)}</td><td>รวม</td><td>{g(ss)}</td></tr>'
    elif key=='fuel':
        rows='<tr><th>ระยะทาง</th><th>น้ำมันที่ใช้ (15 กม./ลิตร)</th><th>ค่าน้ำมันที่ 35 บาท/ลิตร</th></tr>'+''.join(f'<tr><td>{n0(d)} กม.</td><td>{n2(d/15)} ลิตร</td><td>{n2(d/15*35)} บาท</td></tr>' for d in (50,100,200,300,500,1000))
    elif key=='btu':
        rooms=[(3,3),(3,4),(4,4),(4,5),(5,5),(5,6),(6,6),(6,8)]
        def sz(b):
            s=btu_size(b); return f'{s:,}' if s else 'เกิน 36,000 ควรปรึกษาช่าง'
        rows='<tr><th>ขนาดห้อง</th><th>ไม่โดนแดด (× 750)</th><th>โดนแดด (× 850)</th></tr>'+''.join(f'<tr><td>{w} × {l} ม. ({w*l} ตร.ม.)</td><td>{n0(w*l*750)} → แอร์ {sz(w*l*750)}</td><td>{n0(w*l*850)} → แอร์ {sz(w*l*850)}</td></tr>' for w,l in rooms)
    elif key=='molar':
        rows='<tr><th>สาร</th><th>สูตรเคมี</th><th>มวลโมเลกุล (g/mol)</th></tr>'+''.join(f'<tr><td>{esc(n)}</td><td>{esc(f)}</td><td data-molar-check="{esc(f)}">{m}</td></tr>' for n,f,m in MOLAR_TABLE)
    return '<div class="table-wrap"><table>'+rows+'</table></div>'

def cta(slug):
    app=CTA[slug]
    if not app: return '<div class="app-cta" data-app-cta></div>'
    return f'<div class="app-cta"><a class="button primary" href="{JOIN}"><span class="nw">แอป {app} กำลังเปิดทดสอบ</span> <span class="nw">ร่วมทดสอบฟรี</span></a></div>'

def opt(v,label,sel=False): return f'<option value="{v}"{" selected" if sel else ""}>{esc(label)}</option>'
MONTHS=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม']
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
        return ('<form class="tool-card" data-tool-form><h2>คำนวณอายุจากวันเกิด</h2>'+date_fields('birth','วันเกิด')+date_fields('to','คำนวณถึงวันที่ (ตั้งต้นเป็นวันนี้)')+
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณอายุ</button><button class="button" type="button" data-age-today>ใช้วันนี้</button></div>'
                '<p class="field-note">ปีที่มากกว่า 2400 ถือเป็น พ.ศ. และลบ 543 ให้อัตโนมัติ</p>'+end)
    if key=='ohm':
        return ('<form class="tool-card" data-tool-form><h2>คำนวณกฎของโอห์ม</h2><p class="field-note">กรอก 2 ช่อง แล้วเว้นว่าง 2 ช่องที่ต้องการหา</p><div class="form-grid two">'
                +field('แรงดัน V (โวลต์)','data-ohm-v','12')+field('กระแส I (แอมแปร์)','data-ohm-i','')+field('ความต้านทาน R (โอห์ม)','data-ohm-r','2')+field('กำลังไฟฟ้า P (วัตต์)','data-ohm-p','')+'</div>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณ</button><button class="button" type="button" data-ohm-clear>ล้างค่า</button></div>'+end)
    if key=='grade':
        grades=''.join(opt(p,f'{l} ({p})',p==4) for l,p in GRADES)
        row=('<div class="grade-row" data-grade-row><label class="field">วิชา<input data-grade-name placeholder="ชื่อวิชา (ไม่บังคับ)"></label>'
             '<label class="field">หน่วยกิต<input data-grade-credit inputmode="decimal" value="3"></label>'
             '<label class="field">เกรด<select class="select" data-grade-value>'+grades+'</select></label>'
             '<button type="button" class="button grade-del" data-grade-del aria-label="ลบวิชานี้">ลบ</button></div>')
        return ('<form class="tool-card" data-tool-form><h2>คำนวณเกรดเฉลี่ย GPA / GPAX</h2><div data-grade-rows>'+row*3+'</div><template data-grade-template>'+row+'</template>'
                '<div class="tool-actions"><button class="button" type="button" data-grade-add>+ เพิ่มวิชา</button><button class="button primary" type="submit">คำนวณเกรดเฉลี่ย</button></div>'+end)
    if key=='electric':
        return ('<form class="tool-card" data-tool-form><h2>คำนวณค่าไฟเครื่องใช้ไฟฟ้า</h2><div class="form-grid two">'
                +field('กำลังไฟ (วัตต์)','data-el-w','1000')+field('ใช้วันละ (ชั่วโมง)','data-el-h','8')+field('จำนวนวัน','data-el-d','30','numeric')+field('ค่าไฟต่อหน่วย (บาท)','data-el-rate','4')+'</div>'
                '<p class="field-note">4 บาทต่อหน่วยเป็นค่าตั้งต้นสำหรับประมาณเท่านั้น อัตราจริงขึ้นกับการไฟฟ้า อัตราขั้นบันได และค่า Ft ในบิลของคุณ</p>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณค่าไฟ</button></div>'+end)
    if key=='sd':
        return ('<form class="tool-card" data-tool-form><h2>หาส่วนเบี่ยงเบนมาตรฐาน</h2><label class="field">ข้อมูล (คั่นด้วยจุลภาค เว้นวรรค หรือขึ้นบรรทัดใหม่)<textarea class="textarea" data-sd-input rows="3">2, 4, 4, 4, 5, 5, 7, 9</textarea></label>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณ SD</button></div>'+end)
    if key=='fuel':
        return ('<form class="tool-card" data-tool-form><h2>คำนวณค่าน้ำมันเดินทาง</h2><div class="form-grid two">'
                +field('ระยะทาง (กม.)','data-fuel-km','100')+field('อัตราสิ้นเปลือง (กม./ลิตร)','data-fuel-kml','15')+field('ราคาน้ำมัน (บาท/ลิตร)','data-fuel-price','35')+
                '<label class="field">เที่ยว<select class="select" data-fuel-trip>'+opt('1','เที่ยวเดียว',True)+opt('2','ไป-กลับ')+'</select></label></div>'
                '<p class="field-note">35 บาทเป็นค่าตั้งต้นเท่านั้น ราคาน้ำมันเปลี่ยนบ่อย ใส่ราคาที่ปั๊มวันนี้</p>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณค่าน้ำมัน</button></div>'+end)
    if key=='btu':
        return ('<form class="tool-card" data-tool-form><h2>คำนวณ BTU แอร์ตามขนาดห้อง</h2><div class="form-grid two">'
                +field('ความกว้างห้อง (เมตร)','data-btu-w','4')+field('ความยาวห้อง (เมตร)','data-btu-l','5')+
                '<label class="field">แดด<select class="select" data-btu-sun>'+opt('0','ห้องไม่โดนแดด (× 750)',True)+opt('1','ห้องโดนแดด (× 850)')+'</select></label></div>'
                '<div class="tool-actions"><button class="button primary" type="submit">คำนวณ BTU</button></div>'+end)
