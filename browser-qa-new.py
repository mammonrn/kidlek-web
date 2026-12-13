# ทดสอบ 8 หน้าเครื่องคำนวณชุดที่ 2 ใน Chromium จริง (12 Dec 2026)
# ใช้: python -m http.server 8765 -d dist-live  แล้ว  python browser-qa-new.py [base_url]
# ตรวจ: กรอกค่าผ่านหน้าจอแล้วกดปุ่ม ผลตรงค่าที่รู้คำตอบ · ไม่มี console error · ไม่มีเลย์เอาต์ล้นแนวนอน · 1280px, 390px และ 375px
import re, sys, json
from playwright.sync_api import sync_playwright

BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8765'

def fill(page,sel,val): page.locator(sel).fill(str(val))
def submit(page): page.locator('[data-tool-form] button[type="submit"]').click(); return page.locator('[data-result]').inner_text()

def tdee(page):
    page.locator('[data-tdee-sex]').select_option('male'); fill(page,'[data-tdee-age]',30); fill(page,'[data-tdee-w]',70); fill(page,'[data-tdee-h]',175); page.locator('[data-tdee-act]').select_option('1.55'); return submit(page)
def age(page):
    fill(page,'[data-birth-d]',29); page.locator('[data-birth-m]').select_option('2'); fill(page,'[data-birth-y]',2543)
    fill(page,'[data-to-d]',1); page.locator('[data-to-m]').select_option('3'); fill(page,'[data-to-y]',2567); return submit(page)
def ohm(page):
    page.locator('[data-ohm-clear]').click(); fill(page,'[data-ohm-v]',12); fill(page,'[data-ohm-r]',2); return submit(page)
def ohm_case(v,r):
    def f(page):
        page.locator('[data-ohm-clear]').click(); fill(page,'[data-ohm-v]',v); fill(page,'[data-ohm-r]',r); return submit(page)
    return f
def grade(page):
    page.locator('[data-grade-add]').click()  # 3 แถวเริ่มต้น + 1 = 4 แถว
    page.locator('[data-grade-add]').click(); page.locator('[data-grade-del]').last.click()  # เพิ่มแล้วลบ ทดสอบปุ่มลบ
    rows=page.locator('[data-grade-row]'); assert rows.count()==4,rows.count()
    for i,(c,g) in enumerate([(3,'4'),(3,'3.5'),(2,'2'),(1,'0')]):
        rows.nth(i).locator('[data-grade-credit]').fill(str(c)); rows.nth(i).locator('[data-grade-value]').select_option(g)
    return submit(page)
def electric(page):
    fill(page,'[data-el-w]',1000); fill(page,'[data-el-h]',8); fill(page,'[data-el-d]',30); fill(page,'[data-el-rate]',4); return submit(page)
def sd(page):
    fill(page,'[data-sd-input]','2, 4, 4, 4, 5, 5, 7, 9'); return submit(page)
def fuel(page):
    fill(page,'[data-fuel-km]',100); fill(page,'[data-fuel-kml]',15); fill(page,'[data-fuel-price]',35); page.locator('[data-fuel-trip]').select_option('2'); return submit(page)
def btu(page):
    fill(page,'[data-btu-w]',4); fill(page,'[data-btu-l]',5); page.locator('[data-btu-sun]').select_option('1'); return submit(page)

CASES=[('/คำนวณ-tdee/',tdee,r'TDEE ≈ 2,556[\s\S]*BMR ≈ 1,649[\s\S]*1,648\.75 × 1\.55 = 2,555\.56'),
       ('/คำนวณอายุ/',age,r'อายุ 24 ปี 0 เดือน 1 วัน[\s\S]*รวม 8,767 วัน[\s\S]*พ\.ศ\. 2543 − 543 = ค\.ศ\. 2000'),
       ('/กฎของโอห์ม/',ohm,r'I = 6 A · P = 72 W'),
       ('/กฎของโอห์ม/',ohm_case('1e-30',3),r'I ≈ 3\.333 × 10⁻³¹ A · P ≈ 3\.333 × 10⁻⁶¹ W[\s\S]*\(1 × 10⁻³⁰\)² ÷ 3'),  # 13 Dec 2026: เคยทำหน้ากว้าง 702px ที่จอ 375px
       ('/กฎของโอห์ม/',ohm_case('1e12','0.001'),r'I = 1 × 10¹⁵ A · P = 1 × 10²⁷ W'),
       ('/กฎของโอห์ม/',ohm_case('0.00005',1),r'I = 5 × 10⁻⁵ A · P = 2\.5 × 10⁻⁹ W'),
       ('/คำนวณเกรด/',grade,r'เกรดเฉลี่ย = 2\.94[\s\S]*26\.5 ÷ 9 = 2\.9444'),
       ('/คำนวณค่าไฟ/',electric,r'ค่าไฟประมาณ 960\.00 บาท[\s\S]*240 หน่วย'),
       ('/ส่วนเบี่ยงเบนมาตรฐาน/',sd,r'SD ประชากร \(σ\) = 2 · SD ตัวอย่าง \(s\) = 2\.1381[\s\S]*ค่าเฉลี่ย = 5'),
       ('/คำนวณค่าน้ำมัน/',fuel,r'ค่าน้ำมันประมาณ 466\.67 บาท[\s\S]*13\.33 ลิตร'),
       ('/คำนวณ-btu-แอร์/',btu,r'ต้องการประมาณ 17,000 BTU · แอร์ขนาด 18,000 BTU')]

def main():
    rows=[]; fails=[]
    with sync_playwright() as p:
        try: browser=p.chromium.launch(headless=True); used='chromium'
        except Exception: browser=p.chromium.launch(headless=True,channel='msedge'); used='msedge'
        for w,h in [(1280,900),(390,844),(375,812)]:  # 375 = จอมือถือเล็ก: scrollWidth ต้องไม่เกินความกว้างจอ
            ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1)
            for url,fn,expect in CASES:
                page=ctx.new_page(); errs=[]
                page.on('console',lambda m: errs.append(m.text) if m.type=='error' else None); page.on('pageerror',lambda e: errs.append(str(e)))
                r=page.goto(BASE+url,wait_until='networkidle'); status=r.status if r else None
                try: out=fn(page)
                except Exception as e: out='EXCEPTION '+str(e).splitlines()[0]
                ok_result=bool(re.search(expect,out))
                over=page.evaluate('''w=>{const d=document.documentElement.scrollWidth,b=document.body.scrollWidth;const bad=[...document.querySelectorAll('.tool-card, .tool-card *, .content section')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>w+0.5||r.left<-0.5)&&!e.closest('.table-wrap')}).slice(0,3).map(e=>e.className||e.tagName);return {d,b,bad};}''',w)
                ok_layout=over['d']<=w and over['b']<=w and not over['bad']
                row={'url':url,'viewport':f'{w}x{h}','status':status,'result':ok_result,'layout':ok_layout,'console':not errs}
                rows.append(row)
                if not (status==200 and ok_result and ok_layout and not errs): fails.append({**row,'screen':out[:300],'overflow':over,'errors':errs[:3]})
                page.close()
            ctx.close()
        browser.close()
    print(json.dumps({'browser':used,'checked':len(rows),'fails':fails},ensure_ascii=False,indent=1))
    print('ALL PASS' if not fails else f'FAIL {len(fails)}')
    sys.exit(1 if fails else 0)

if __name__=='__main__': main()
