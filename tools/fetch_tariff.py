"""ดึงอัตราค่าไฟประเภทที่ 1 บ้านอยู่อาศัย (กฟน.) และค่า Ft (กฟภ.) จากหน้าประกาศจริง แล้วเขียน data/elec-tariff.json

build.py เรียก refresh() ทุกครั้ง:
- ดึงได้และอ่านค่าได้ครบ -> ถ้าค่าเปลี่ยน เขียนไฟล์ใหม่พร้อมวันที่ดึง ถ้าไม่เปลี่ยน ไม่แตะไฟล์ (วันที่บนหน้าเว็บจึงไม่เปลี่ยนทุกวัน)
- ดึงไม่ได้หรือหน้าเปลี่ยนรูปจนอ่านไม่ได้ -> ใช้ไฟล์เดิมและพิมพ์คำเตือน ไม่ทำให้ build ล้ม
รันเอง: python tools/fetch_tariff.py
"""
import html, json, re, sys, urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'elec-tariff.json'
MEA_URL = 'https://www.mea.or.th/our-services/service-rates/other/D5xEaEwgU'
PEA_FT_URL = 'https://www.pea.co.th/our-services/tariff/ft'
PEA_RATE_URL = 'https://www.pea.co.th/sites/default/files/users/user34/attachments/Electricity_Tariff_SEP_2026_3.pdf'


def text_of(raw):
    t = re.sub(r'<(script|style)[^>]*>.*?</\1>', ' ', raw, flags=re.S | re.I)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'\s+', ' ', html.unescape(t)).replace('–', '-')


def parse_mea(raw):
    t = text_of(raw)
    i, j, k = t.find('1.1 อัตราปกติ'), t.find('1.2 อัตราปกติ'), t.find('1.3 อัตรา')
    if min(i, j, k) < 0 or not i < j < k:
        raise ValueError('ไม่พบหัวข้อ 1.1 / 1.2 / 1.3 ในหน้า กฟน.')

    def block(s):
        steps = []
        for a, b, rate in re.findall(r'หน่วยที่ (\d+) - (\d+) ?\) หน่วยละ (\d+\.\d+) บาท', s):
            steps.append([int(b), float(rate)])
        last = re.search(r'หน่วยที่ (\d+) เป็นต้นไป\) หน่วยละ (\d+\.\d+) บาท', s)
        svc = re.search(r'ค่าบริการ \(บาท/เดือน\) : (\d+\.\d+)', s)
        if not steps or not last or not svc:
            raise ValueError('อ่านขั้นอัตราหรือค่าบริการไม่ได้')
        steps.append([None, float(last.group(2))])
        return {'steps': steps, 'service': float(svc.group(1))}

    eff = re.search(r'เริ่มใช้ตั้งแต่ค่าไฟฟ้า ?ประจำเดือน ?(\S+ \d{4})', t)
    if not eff:
        raise ValueError('ไม่พบวันที่เริ่มใช้อัตรา')
    # P4 (15 Dec 2026): อัตรา TOU ประเภท 1.3 (กฟภ. ใช้ตัวเลขเดียวกันในข้อ 1.2 ของ PDF โครงสร้างอัตรา หน้า 3)
    tou = re.search(r'1\.3\.1 (.+?) (\d+\.\d+) (\d+\.\d+) (\d+\.\d+) 1\.3\.2 (.+?) (\d+\.\d+) (\d+\.\d+) (\d+\.\d+) ', t[k:])
    peak = re.search(r'(On Peak เวลา .+?) ?(?:หมายเหตุ|ข้อกำหนด)', t[k:])
    if not tou or not peak:
        raise ValueError('อ่านอัตรา TOU 1.3 ไม่ได้')
    g = tou.groups()
    rate = lambda a, b, c, name: {'on': float(a), 'off': float(b), 'service': float(c), 'name': name}
    touD = {'high': rate(g[1], g[2], g[3], g[0] + ' (กฟน.) หรือ 22 - 33 กิโลโวลต์ (กฟภ.)'),
            'low': rate(g[5], g[6], g[7], g[4] + ' (กฟน.) หรือต่ำกว่า 22 กิโลโวลต์ (กฟภ.)'),
            'peakText': 'กฟน. ' + peak.group(1).strip() + ' · กฟภ. ช่วง Peak รวมวันพืชมงคลที่ตรงกับวันจันทร์ถึงศุกร์ด้วย ดูเงื่อนไขเต็มในประกาศ',
            'source': {'name': 'การไฟฟ้านครหลวง อัตราประเภท 1.3 TOU', 'url': MEA_URL},
            'sourcePea': {'name': 'การไฟฟ้าส่วนภูมิภาค อัตราประเภท 1.2 TOU (PDF หน้า 3)', 'url': PEA_RATE_URL}}
    return {'t11': block(t[i:j]), 't12': block(t[j:k]), 'effective': eff.group(1), 'tou': touD}


def parse_pea_ft(raw):
    t = text_of(raw)
    m = re.search(r'ค่า Ft ประจำเดือน ?(\S+ ?- ?\S+ \d{4}) สำหรับผู้ใช้ไฟฟ้า ประเภทที่ 1 บ้านอยู่อาศัย.{0,120}?หน่วยละ (\d+\.\d+) บาท', t)
    if not m:
        raise ValueError('ไม่พบค่า Ft บ้านอยู่อาศัยในหน้า กฟภ.')
    return {'period': re.sub(r'\s*-\s*', ' - ', m.group(1)), 'ft': float(m.group(2))}


def sane(d):
    for key in ('t11', 't12'):
        b = d[key]
        rates = [r for _, r in b['steps']]
        ends = [e for e, _ in b['steps'][:-1]]
        assert all(1 < r < 10 for r in rates), 'อัตราต่อหน่วยผิดช่วง'
        assert ends == sorted(ends) and b['steps'][-1][0] is None, 'ขั้นอัตราไม่เรียง'
        assert 0 < b['service'] < 100, 'ค่าบริการผิดช่วง'
    assert 0 <= d['ft'] < 2, 'Ft ผิดช่วง'
    for key in ('low', 'high'):
        r = d['tou'][key]
        assert 1 < r['off'] < r['on'] < 10 and 0 < r['service'] < 1000, 'อัตรา TOU ผิดช่วง'


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (kidlek-build)'})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode('utf-8', 'replace')


def _say(msg):
    try: print(msg)
    except UnicodeEncodeError: print(msg.encode('ascii', 'backslashreplace').decode('ascii'))


def refresh(log=_say):
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else None
    try:
        mea = parse_mea(fetch(MEA_URL))
        ft = parse_pea_ft(fetch(PEA_FT_URL))
    except Exception as e:  # ดึงไม่ได้ ใช้ไฟล์เดิม
        log(f'[tariff] คำเตือน: ดึงอัตราค่าไฟจากหน้าประกาศไม่สำเร็จ ({e}) ใช้ข้อมูลเดิมใน {OUT.name}')
        if old is None:
            raise
        return old
    new = {
        't11': mea['t11'], 't12': mea['t12'], 'effective': mea['effective'], 'tou': mea['tou'],
        'ft': ft['ft'], 'ftPeriod': ft['period'], 'vat': 0.07,
    }
    sane(new)
    core = lambda d: {k: d.get(k) for k in ('t11', 't12', 'effective', 'ft', 'ftPeriod', 'vat', 'tou')}
    if old and core(old) == core(new):
        log('[tariff] อัตราค่าไฟและ Ft ตรงกับหน้าประกาศ ไม่ต้องแก้ไฟล์')
        return old
    new.update({
        'retrieved': date.today().isoformat(),
        'sources': {
            'rates': {'name': 'การไฟฟ้านครหลวง ประเภทที่ 1 บ้านอยู่อาศัย', 'url': MEA_URL},
            'ratesPea': {'name': 'การไฟฟ้าส่วนภูมิภาค โครงสร้างอัตราค่าไฟฟ้า (มีผลตั้งแต่ค่าไฟฟ้าประจำเดือนกันยายน 2569)', 'url': PEA_RATE_URL},
            'ft': {'name': 'การไฟฟ้าส่วนภูมิภาค ค่า Ft', 'url': PEA_FT_URL},
        },
        'note': 'ตัวเลข steps คือหน่วยสุดท้ายของแต่ละขั้น null = ขั้นสุดท้ายไม่มีเพดาน อัตราและ Ft ยังไม่รวม VAT',
    })
    OUT.write_text(json.dumps(new, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    log(f'[tariff] อัปเดต {OUT.name} จากหน้าประกาศ (Ft {new["ft"]} งวด {new["ftPeriod"]})')
    return new


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    refresh()
