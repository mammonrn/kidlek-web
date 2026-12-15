"""วันที่ "อัปเดต" ของแต่ละหน้า = วันที่เนื้อหาหน้านั้นเปลี่ยนจริง (Poom 15 Dec 2026)

ลายนิ้วมือ (fingerprint) ของหน้า = sha1 ของ <main>...</main> หลังตัดวันที่อัปเดตและ ?v=xxxx ออก
- page-dates.json เก็บ {slug: {fp, date}} ของเนื้อหาปัจจุบัน
- slug ที่ยังไม่มีใน page-dates.json: ไล่ประวัติ git ของ dist-live/<slug>/index.html ย้อนหลัง
  แล้วใช้วันที่ commit แรกที่เนื้อหาเท่ากับปัจจุบัน (ถ้าไม่เคยมีใน git = วันนี้)
- fingerprint ไม่ตรงกับที่บันทึกไว้ = หน้าถูกแก้ ใช้วันนี้ (เวลาไทย)
qa-tests.js ตรวจว่าวันที่บนหน้าและใน sitemap ตรงกับ page-dates.json และ fp ตรงกับหน้าที่ build
"""
import hashlib, json, re, subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LEDGER = ROOT / 'page-dates.json'
DATE_RE = re.compile(r'อัปเดต \d{1,2} [ก-๙.]+ \d{4}')
TOKEN = 'อัปเดต @@DATE@@'


def today():
    return datetime.now(timezone(timedelta(hours=7))).strftime('%Y-%m-%d')


def fingerprint(html):
    m = re.search(r'<main>.*</main>', html, re.S)
    body = m.group(0) if m else html
    body = DATE_RE.sub(TOKEN, body)
    body = re.sub(r'\?v=[0-9a-f]{8}', '', body)
    return hashlib.sha1(body.encode('utf-8')).hexdigest()[:16]


def _git(*args):
    return subprocess.run(['git', '-c', 'core.quotepath=false', '-C', str(ROOT), *args],
                          capture_output=True, text=True, encoding='utf-8').stdout


def from_git(slug, fp):
    """วันที่ commit แรกที่ dist-live/<slug>/index.html มีเนื้อหาเท่ากับ fp (ติดต่อกันจนถึง commit ล่าสุด)"""
    rel = 'dist-live/' + (slug + '/' if slug else '') + 'index.html'
    found = None
    for line in _git('log', '--format=%H %cs', '--', rel).splitlines():
        sha, day = line.split()
        if fingerprint(_git('show', f'{sha}:{rel}')) != fp:
            break
        found = day
    return found


class Dates:
    def __init__(self):
        self.data = json.loads(LEDGER.read_text(encoding='utf-8')) if LEDGER.exists() else {}
        self.changed = False

    def date_for(self, slug, html):
        fp = fingerprint(html)
        rec = self.data.get(slug)
        if rec and rec['fp'] == fp:
            return rec['date']
        day = (None if rec else from_git(slug, fp)) or today()
        self.data[slug] = {'fp': fp, 'date': day}
        self.changed = True
        return day

    def save(self):
        if self.changed:
            LEDGER.write_text(json.dumps(dict(sorted(self.data.items())), ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
