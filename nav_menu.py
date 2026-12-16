"""เมนูหลักแบ่งหมวดตามแอป (15 Dec 2026) — ร่างโดย gpt ตรวจโดย Claude

ข้อมูลทั้งหมดมาจาก page-apps.json (แหล่งเดียวของ หน้า → แอป): หมวด สีหมวด ป้ายชื่อ คำอธิบาย 1 บรรทัด
build.py เรียก menu_html(slug) ทุกหน้า · check(PAGES) ยืนยันว่าทุกหน้าอยู่ในเมนูครบและไม่มีหน้าเกิน
"""
import html, json
from pathlib import Path

MENU = json.loads((Path(__file__).resolve().parent / 'page-apps.json').read_text(encoding='utf-8'))
PRIMARY = [('', 'คิดเลข'), ('เครื่องคิดเลขวิทยาศาสตร์', 'วิทยาศาสตร์'), ('ถอด-vat', 'VAT'),
           ('คิดเปอร์เซ็นต์', 'เปอร์เซ็นต์'), ('แปลงหน่วย', 'แปลงหน่วย')]


def esc(x):
    return html.escape(str(x), quote=True)


def all_pages():
    """ทุกหน้าในเมนู (รวมลิงก์แอปท้ายเมนู) ตามลำดับที่แสดง"""
    return [p for c in MENU['categories'] for p in c['pages']] + [MENU['appLink']]


def page_app(slug):
    """แอปของหน้า (None = ไม่มีแอปที่มีฟีเจอร์นี้ ไม่มีกล่องและแบนเนอร์)"""
    for p in all_pages():
        if p['slug'] == slug:
            return p['app']
    return None


def check(pages):
    menu = [p['slug'] for p in all_pages()]
    assert len(menu) == len(set(menu)), 'หน้าซ้ำในเมนู'
    assert set(menu) == set(pages), f'เมนูไม่ตรงกับหน้าเว็บ ขาด {set(pages) - set(menu)} เกิน {set(menu) - set(pages)}'
    for c in MENU['categories']:
        assert c['app'] is None or c['app'] in MENU['apps'], c['id']
        # หมวดสีแอปรวมเฉพาะหน้าที่แอปนั้นมีฟีเจอร์จริง · หมวดสีกลางรวมเฉพาะหน้าที่ไม่มีแอป (16 Dec 2026)
        for p in c['pages']:
            assert p['app'] == c['app'], f"{p['slug']} (app={p['app']}) อยู่ในหมวด {c['id']} (app={c['app']})"
        assert c.get('column') in (1, 2, 3, 4), c['id']
    for p in all_pages():
        assert p['app'] is None or p['app'] in MENU['apps'], p['slug']
        assert p['app'] is None or p.get('evidence'), p['slug']


def menu_html(current_slug):
    """HTML ของ <nav> ใหม่: ลิงก์หลัก 5 ตัว (จอ ≥720) + ปุ่มเมนูเดียวที่เปิดแผงแบ่งหมวด (คอม = คอลัมน์ มือถือ = พับ/กาง)"""
    def href(slug):
        return esc('/' + slug + '/' if slug else '/')

    def current_attr(slug):
        return ' aria-current="page"' if slug == current_slug else ''

    def menu_item(page, is_app=False):
        slug = page['slug']
        cls = 'menu-item menu-app' if is_app else 'menu-item'
        check_mark = '<span class="menu-check" aria-hidden="true">✓</span>' if slug == current_slug else ''
        return (f'<a class="{cls}" href="{href(slug)}"{current_attr(slug)}>'
                f'<span class="menu-icon" aria-hidden="true">{esc(page["icon"])}</span>'
                '<span class="menu-copy">'
                f'<span class="menu-name">{esc(page["label"])}</span>'
                f'<span class="menu-blurb">{esc(page["blurb"])}</span>'
                f'</span>{check_mark}</a>')

    primary = ''.join(f'<a class="nav-primary-link" href="{href(slug)}"{current_attr(slug)}>{esc(label)}</a>'
                      for slug, label in PRIMARY)
    cols = {}
    for cat in MENU['categories']:
        pages = cat['pages']
        app = cat['app']
        color = MENU['apps'][app]['color'] if app else MENU['neutralColor']
        app_attr = f' data-app="{esc(app)}"' if app else ' data-app-none'
        active = any(p['slug'] == current_slug for p in pages)
        open_attr = ' open data-open-default="1"' if active else ''
        items = ''.join(f'<li>{menu_item(p)}</li>' for p in pages)
        cols.setdefault(cat['column'], []).append(
                    f'<details class="menu-cat" data-cat="{esc(cat["id"])}"{app_attr} style="--cat:{esc(color)}"{open_attr}>'
                    '<summary class="menu-title"><span class="menu-cat-bar" aria-hidden="true"></span>'
                    f'<span class="menu-cat-name">{esc(cat["label"])}</span>'
                    f'<span class="menu-count" aria-hidden="true">{len(pages)}</span></summary>'
                    f'<ul class="menu-list">{items}</ul></details>')
    # คอลัมน์บนจอคอม (มือถือ .menu-col = display:contents เรียงหมวดต่อกันตามเดิม)
    cats = [f'<div class="menu-col">{"".join(cols[k])}</div>' for k in sorted(cols)]
    return ('<nav class="nav" aria-label="เมนูหลัก">'
            f'<div class="nav-primary-list">{primary}</div>'
            '<details class="menu" data-menu><summary class="menu-toggle" aria-controls="menu-panel">'
            '<span class="menu-wide">เครื่องมือทั้งหมด</span><span class="menu-small">เมนู</span></summary>'
            f'<div class="menu-panel" id="menu-panel"><div class="menu-grid">{"".join(cats)}</div>'
            f'<div class="menu-foot">{menu_item(MENU["appLink"], is_app=True)}'
            '<button type="button" class="menu-close" data-menu-close>ปิดเมนู</button></div></div></details></nav>')
