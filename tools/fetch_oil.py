"""ดึงราคาขายปลีกน้ำมันของ ปตท. จาก API ของ สนพ. (สำนักงานนโยบายและแผนพลังงาน) ตอน build (P4 · 15 Dec 2026)

build.py เรียก refresh() ทุกครั้ง:
- ดึงได้และค่าอยู่ในช่วงที่สมเหตุสมผล -> เขียน data/oil-prices.json พร้อมวันที่ของราคาและวันที่ดึง
- ดึงไม่ได้ -> ใช้ไฟล์เดิม (หน้าเว็บแสดงวันที่ของราคาเสมอ ผู้ใช้จึงรู้ว่าเป็นราคาวันไหน) ถ้าไม่มีไฟล์เดิมเลย หน้าเว็บใช้ช่องกรอกราคาเองแบบเดิม
คีย์ที่ใช้เทียบกับตารางบนหน้า eppo.go.th แล้ว (14 Dec 2026): gh95 38.19 · gh91 37.82 · e20 29.60 · e85 31.38 · gl95 47.68 · ds 38.64 · gs95p 47.05 · gs99p 49.05
รันเอง: python tools/fetch_oil.py  (เพิ่ม --js dist-live/assets/oil-data.js เพื่อเขียนไฟล์หน้าเว็บด้วย)
checked = วันที่ดึง API สำเร็จล่าสุด หน้าเว็บใช้เตือนเมื่อข้อมูลเก่าเกิน 3 วัน
"""
import json, re, sys, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'oil-prices.json'
API = 'https://www.eppo.go.th/wp-json/oil-api/v1/oil-prices'
PAGE = 'https://www.eppo.go.th/data-energy-statistic/energy-price-th/%E0%B8%A3%E0%B8%B2%E0%B8%84%E0%B8%B2%E0%B8%82%E0%B8%B2%E0%B8%A2%E0%B8%9B%E0%B8%A5%E0%B8%B5%E0%B8%81%E0%B8%99%E0%B9%89%E0%B8%B3%E0%B8%A1%E0%B8%B1%E0%B8%99/'
GRADES = [('gh95', 'แก๊สโซฮอล์ 95'), ('gh91', 'แก๊สโซฮอล์ 91'), ('e20', 'แก๊สโซฮอล์ E20'), ('e85', 'แก๊สโซฮอล์ E85'),
          ('gl95', 'เบนซิน 95'), ('ds', 'ดีเซล B7'), ('gs95p', 'แก๊สโซฮอล์ 95 พรีเมียม'), ('gs99p', 'แก๊สโซฮอล์ 99 พรีเมียม')]


def parse(raw):
    d = json.loads(raw)
    if d.get('status') != 'success':
        raise ValueError('API ตอบสถานะไม่สำเร็จ')
    p = d['data']['ptt']
    day = p.get('oil_ptt_date', '')
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', day):
        raise ValueError('ไม่พบวันที่ของราคา')
    prices = []
    for key, name in GRADES:
        v = p.get('oil_ptt_' + key, '-')
        if re.fullmatch(r'\d+\.\d+', v or ''):
            x = float(v)
            if not 10 < x < 100:
                raise ValueError(f'ราคา {name} ผิดช่วง ({x})')
            prices.append({'id': key, 'name': name, 'price': x})
    if len(prices) < 4:
        raise ValueError('ราคาที่อ่านได้น้อยเกินไป')
    return {'date': day, 'time': p.get('oil_ptt_time', ''), 'prices': prices}


def _say(msg):
    try:
        print(msg)
    except UnicodeEncodeError:
        print(msg.encode('unicode_escape').decode('ascii'))


def _today_th():
    # วันที่ตามเวลาไทย (CI รันตอน 23:17 UTC = 6:17 น. ไทยของวันถัดไป)
    return (datetime.now(timezone.utc) + timedelta(hours=7)).date().isoformat()


def write_js(data, path):
    """เขียน assets/oil-data.js ให้หน้า /คำนวณค่าน้ำมัน/ (build.py และ workflow รายวันใช้ฟังก์ชันเดียวกัน)"""
    Path(path).write_text('/* ราคาขายปลีกน้ำมัน ปตท. จาก API สนพ. (tools/fetch_oil.py) */\nwindow.OilData=' +
                          (json.dumps(data, ensure_ascii=False, separators=(',', ':')) if data else 'null') + ';\n', encoding='utf-8')


def refresh(log=_say):
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else None
    try:
        req = urllib.request.Request(API, headers={'User-Agent': 'Mozilla/5.0 (kidlek build)'})
        new = parse(urllib.request.urlopen(req, timeout=30).read().decode('utf-8'))
    except Exception as e:
        log(f'[oil] คำเตือน: ดึงราคาน้ำมันไม่สำเร็จ ({e}) ใช้ข้อมูลเดิม' + (f' ราคา ณ {old["date"]}' if old else ' (ไม่มีข้อมูลเดิม หน้าเว็บใช้ช่องกรอกเอง)'))
        return old
    today = _today_th()
    if old and {k: old.get(k) for k in ('date', 'prices')} == {k: new[k] for k in ('date', 'prices')}:
        if old.get('checked') != today:
            old['checked'] = today
            OUT.write_text(json.dumps(old, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        log(f'[oil] ราคาน้ำมันตรงกับ API (ราคา ณ {new["date"]} ตรวจล่าสุด {today})')
        return old
    new.update({'retrieved': today, 'checked': today,
                'source': {'name': 'สำนักงานนโยบายและแผนพลังงาน (สนพ.) ราคาขายปลีกน้ำมัน ปตท.', 'url': PAGE, 'api': API}})
    OUT.write_text(json.dumps(new, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    log(f'[oil] อัปเดต {OUT.name} (ราคา ณ {new["date"]})')
    return new


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    # --js <path>: เขียน oil-data.js ด้วย (workflow รายวัน) ดึงไม่ได้ก็ยังเขียนจากข้อมูลเดิม build จึงไม่ล้ม
    data = refresh()
    if len(sys.argv) == 3 and sys.argv[1] == '--js':
        write_js(data, sys.argv[2])
        print('[oil] เขียน', sys.argv[2])
