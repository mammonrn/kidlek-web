"""ตัวเครื่องคิดเลข 3 หน้า (หน้าแรก DailyCraft · วิทยาศาสตร์ SciCraft · /แอป/ MathCraft) ตาม W/spec.md (25 Dec 2026)
ลำดับปุ่มและ id อยู่ที่นี่ที่เดียว (qa-craft-calc.js เทียบกับตารางของตัวเอง) · data-key = id ตำแหน่งปุ่ม
"""
from html import escape as _e

def esc(s): return _e(str(s), quote=True)

# (id, ป้าย, ชนิด, aria-label ไทย)
DAILY_ROWS = [
  [('clear', 'AC', 'op', 'ล้างทั้งหมด'), ('paren', '( )', 'op', 'วงเล็บ'), ('percent', '%', 'op', 'เปอร์เซ็นต์'), ('div', '÷', 'op', 'หาร')],
  [('d7', '7', 'digit', 'เลข 7'), ('d8', '8', 'digit', 'เลข 8'), ('d9', '9', 'digit', 'เลข 9'), ('mul', '×', 'op', 'คูณ')],
  [('d4', '4', 'digit', 'เลข 4'), ('d5', '5', 'digit', 'เลข 5'), ('d6', '6', 'digit', 'เลข 6'), ('sub', '−', 'op', 'ลบ')],
  [('d1', '1', 'digit', 'เลข 1'), ('d2', '2', 'digit', 'เลข 2'), ('d3', '3', 'digit', 'เลข 3'), ('add', '+', 'op', 'บวก')],
  [('sign', '+/−', 'digit', 'สลับบวกลบ'), ('d0', '0', 'digit', 'เลข 0'), ('dot', '.', 'digit', 'จุดทศนิยม'), ('equals', '=', 'equals', 'เท่ากับ')],
]
MATH_FN_ROWS = [
  [('sqrt', '√', 'รากที่สอง'), ('cbrt', '∛', 'รากที่สาม'), ('square', 'x²', 'ยกกำลังสอง'), ('power', 'xʸ', 'ยกกำลัง'), ('reciprocal', '1/x', 'หนึ่งส่วน x'), ('pi', 'π', 'พาย')],
  [('factorial', 'n!', 'แฟกทอเรียล'), ('npr', 'nPr', 'เรียงสับเปลี่ยน nPr'), ('ncr', 'nCr', 'จัดหมู่ nCr'), ('abs', '|x|', 'ค่าสัมบูรณ์'), ('mod', 'mod', 'เศษจากการหาร'), ('ans', 'Ans', 'ผลลัพธ์ล่าสุด')],
]
SCI_FN_ROWS = [
  [('shift', '2nd', 'toggle', 'ฟังก์ชันชั้นที่สอง 2nd'), ('hyp', 'hyp', 'toggle', 'ไฮเพอร์โบลิก'), ('drg', 'DEG', 'toggle', 'หน่วยมุม DEG'), ('fmt', 'NORM', 'toggle', 'รูปแบบตัวเลข NORM'), ('ans', 'Ans', 'fn', 'ผลลัพธ์ล่าสุด')],
  [('sin', 'sin', 'fn', 'ไซน์'), ('cos', 'cos', 'fn', 'โคไซน์'), ('tan', 'tan', 'fn', 'แทนเจนต์'), ('log', 'log', 'fn', 'ลอการิทึมฐานสิบ'), ('ln', 'ln', 'fn', 'ลอการิทึมธรรมชาติ')],
  [('sq', 'x²', 'fn', 'ยกกำลังสอง'), ('pow', 'xʸ', 'fn', 'ยกกำลัง'), ('sqrt', '√', 'fn', 'รากที่สอง'), ('fact', 'n!', 'fn', 'แฟกทอเรียล'), ('inv', '1/x', 'fn', 'หนึ่งส่วน x')],
  [('lp', '(', 'fn', 'เปิดวงเล็บ'), ('rp', ')', 'fn', 'ปิดวงเล็บ'), ('pi', 'π', 'fn', 'พาย'), ('ee', 'e', 'fn', 'เลขออยเลอร์ e'), ('exp', 'EXP', 'fn', 'คูณสิบยกกำลัง')],
  [('mc', 'MC', 'fn', 'ล้างหน่วยความจำ'), ('mr', 'MR', 'fn', 'เรียกหน่วยความจำ'), ('mp', 'M+', 'fn', 'บวกเข้าหน่วยความจำ'), ('mm', 'M−', 'fn', 'ลบออกจากหน่วยความจำ'), ('pct', '%', 'fn', 'เปอร์เซ็นต์')],
]
SCI_MAIN_ROWS = [
  [('7', '7', 'digit', 'เลข 7'), ('8', '8', 'digit', 'เลข 8'), ('9', '9', 'digit', 'เลข 9'), ('div', '÷', 'op', 'หาร')],
  [('4', '4', 'digit', 'เลข 4'), ('5', '5', 'digit', 'เลข 5'), ('6', '6', 'digit', 'เลข 6'), ('mul', '×', 'op', 'คูณ')],
  [('1', '1', 'digit', 'เลข 1'), ('2', '2', 'digit', 'เลข 2'), ('3', '3', 'digit', 'เลข 3'), ('sub', '−', 'op', 'ลบ')],
  [('0', '0', 'digit', 'เลข 0'), ('.', '.', 'digit', 'จุดทศนิยม'), ('neg', '±', 'digit', 'สลับบวกลบ'), ('add', '+', 'op', 'บวก')],
  [('ac', 'AC', 'op', 'ล้างทั้งหมด'), ('del', '⌫', 'op', 'ลบทีละตัว'), ('eq', '=', 'equals', 'เท่ากับ')],
]

ICON = {
  'history': 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
  'backspace': 'M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.97.89 1.66.89H22c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H7.07L2.4 12l4.66-7H22v14zm-11.59-2L14 13.41 17.59 17 19 15.59 15.41 12 19 8.41 17.59 7 14 10.59 10.41 7 9 8.41 12.59 12 9 15.59z',
  'tag': 'M20 10V8h-4V4h-2v4h-4V4H8v4H4v2h4v4H4v2h4v4h2v-4h4v4h2v-4h4v-2h-4v-4h4zm-6 4h-4v-4h4v4z',
  'straighten': 'M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 10H3V8h2v4h2V8h2v4h2V8h2v4h2V8h2v4h2V8h2v8z',
  'functions': 'M18 4H6v2l6.5 6L6 18v2h12v-3h-7l5-5-5-5h7z',
  'bar_chart': 'M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z',
}

def icon_svg(name):
    return f'<svg class="cc-ico" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="{ICON[name]}"/></svg>'

def hist_btn():
    return f'<button type="button" class="cc-ibtn" data-cc-open-history aria-label="ประวัติ" aria-expanded="false" title="ประวัติ">{icon_svg("history")}</button>'

def back_btn():
    return f'<button type="button" class="cc-ibtn" data-key="back" aria-label="ลบทีละตัว" title="ลบทีละตัว">{icon_svg("backspace")}</button>'

def link_btn(href, icon, label):
    return f'<a class="cc-ibtn cc-cat" href="{esc(href)}" aria-label="{esc(label)}" title="{esc(label)}">{icon_svg(icon)}</a>'

def slot(inner=''):
    return '<span class="cc-slot">' + inner + '</span>'

def key_btn(kid, label, style, aria, extra=''):
    if extra == 'LONG': extra = ' cc-long' if len(label) > 1 else ''
    return f'<button type="button" class="cc-k cc-{style}{extra}" data-key="{esc(kid)}" aria-label="{esc(aria)}">{esc(label)}</button>'

def screen(mode_badge=False):
    badge = '<span class="cc-mode" data-cc-mode aria-label="หน่วยมุม">DEG</span>' if mode_badge else ''
    return ('<div class="cc-screen" data-cc-screen>' + badge +
            '<div class="cc-expr" data-cc-expr aria-label="โจทย์"><span></span></div>'
            '<div class="cc-res" data-cc-res role="button" tabindex="0" aria-live="polite" aria-label="ผลลัพธ์ แตะเพื่อคัดลอก"><span>0</span></div>'
            '</div>')

def history_panel():
    return ('<section class="calc-history cc-hist" data-history hidden aria-label="ประวัติการคำนวณ"><div class="cc-hist-head"><h3>ประวัติการคำนวณ</h3>'
            '<button type="button" class="cc-ibtn cc-hist-close" data-cc-close-history aria-label="ปิดประวัติ">✕</button></div>'
            '<ol data-history-list></ol><button type="button" class="button" data-history-clear>ล้างประวัติ</button></section>')

def appbar(title):
    return f'<div class="cc-appbar"><span class="cc-title">{esc(title)}</span><span class="cc-sp"></span>{hist_btn()}</div>'

def foot(frac):
    fr = '<button type="button" class="button" data-frac-toggle hidden>แสดงเป็นเศษส่วน</button>' if frac else ''
    return (('<div class="cc-extra">' + fr + '</div>') if frac else '') + '<div class="result" data-result hidden></div>'

NOTE = '<p class="field-note">พิมพ์จากคีย์บอร์ดได้ Enter = เท่ากับ Esc = ล้าง</p>'
NOTE_SCI = '<p class="field-note">พิมพ์จากคีย์บอร์ดได้ Enter = เท่ากับ Esc = ล้าง · ประวัติจำไว้ในเครื่องนี้ · เปิดมาเป็นองศา (DEG) ทุกครั้งเหมือนแอป</p>'
CTA = '<div class="app-cta" data-app-cta></div>'

def daily_markup(title='เครื่องคิดเลขออนไลน์'):
    pad = ''.join(key_btn(k, l, s, a, 'LONG') for row in DAILY_ROWS for (k, l, s, a) in row)
    return (f'<form class="craft-form" data-tool-form data-craft="daily" data-skin="blue" novalidate>'
            f'<h2 class="cc-h2">{esc(title)}</h2>'
            '<div class="cc cc-daily">' + screen() +
            f'<div class="cc-tools">{hist_btn()}<span class="cc-sp"></span>{back_btn()}</div><div class="cc-div"></div>'
            f'<div class="cc-pad">{pad}</div>' + history_panel() + '<div class="cc-toast" data-cc-toast hidden></div></div>'
            + foot(False) + NOTE + CTA + '</form>')

def math_markup(title='ลองคิดเลขก่อนติดตั้ง'):
    fn = ''.join('<div class="cc-fnrow">' + ''.join(key_btn(k, l, 'fn', a) for (k, l, a) in row) + '</div>' for row in MATH_FN_ROWS)
    pad = ''.join(key_btn(k, l, s, a, 'LONG') for row in DAILY_ROWS for (k, l, s, a) in row)
    # 5 ช่องเท่ากันเหมือนแอป (สมการ รูปทรง สถิติ ตัวเลข แปลงหน่วย) · ช่องที่เว็บไม่มีหน้าเทียบเท่าเว้นว่างไว้ให้ไอคอนอยู่ตำแหน่งเดียวกับแอป
    cats = (slot(link_btn('/แก้สมการ/', 'functions', 'สมการ ไปหน้าแก้สมการ')) + slot() + slot(link_btn('/ส่วนเบี่ยงเบนมาตรฐาน/', 'bar_chart', 'สถิติ ไปหน้าส่วนเบี่ยงเบนมาตรฐาน'))
            + slot() + slot(link_btn('/แปลงหน่วย/', 'straighten', 'แปลงหน่วย ไปหน้าแปลงหน่วย')))
    return (f'<form class="craft-form" data-tool-form data-craft="math" data-skin="purple" novalidate>'
            f'<h2 class="cc-h2">{esc(title)}</h2>'
            '<div class="cc cc-math">' + appbar('MathCraft') + screen() +
            f'<div class="cc-tools cc-cats">{cats}{back_btn()}</div><div class="cc-div"></div>'
            f'<div class="cc-fn cc-fn6">{fn}</div><div class="cc-pad">{pad}</div>' + history_panel() +
            '<div class="cc-toast" data-cc-toast hidden></div></div>' + foot(False) + NOTE + CTA + '</form>')

def sci_markup(title='เครื่องคิดเลขวิทยาศาสตร์'):
    fn = ''.join('<div class="cc-fnrow">' + ''.join(key_btn(k, l, s, a, ' cc-tg' if s == 'toggle' else '') .replace('cc-toggle', 'cc-toggle') for (k, l, s, a) in row) + '</div>' for row in SCI_FN_ROWS)
    main = ''.join(key_btn(k, l, s, a, ' cc-wide' if k == 'eq' else '') for row in SCI_MAIN_ROWS for (k, l, s, a) in row)
    # 5 ช่องเท่ากันเหมือนแอป (ฟิสิกส์ เคมี จำนวนเชิงซ้อน ฐานเลข แปลงหน่วย) แล้วช่องไอคอนค่าคงที่ 44px · ช่องที่เว็บไม่มีเว้นว่าง
    cats = slot() + slot() + slot() + slot(link_btn('/แปลงเลขฐาน/', 'tag', 'ฐานเลข ไปหน้าแปลงเลขฐาน')) + slot(link_btn('/แปลงหน่วย/', 'straighten', 'แปลงหน่วย ไปหน้าแปลงหน่วย')) + '<span class="cc-book"></span>'
    return (f'<form class="craft-form" data-tool-form data-craft="sci" data-skin="teal" novalidate>'
            f'<h2 class="cc-h2">{esc(title)}</h2>'
            '<div class="cc cc-sci">' + appbar('SciCraft') + screen(True) +
            f'<div class="cc-tools cc-cats">{cats}<span class="cc-memflag" data-cc-memflag hidden>M</span></div><div class="cc-div"></div>'
            f'<div class="cc-fn cc-fn5">{fn}</div><div class="cc-main">{main}</div>' + history_panel() +
            '<div class="cc-toast" data-cc-toast hidden></div></div>' + foot(True) + NOTE_SCI + CTA + '</form>')

# ลำดับปุ่มที่ qa-craft-calc.js ตรวจ (data-key ตามลำดับใน HTML)
ORDER = {
  'daily': [k for row in DAILY_ROWS for (k, *_r) in row] + ['back'],
  'math': ['back'] + [k for row in MATH_FN_ROWS for (k, *_r) in row] + [k for row in DAILY_ROWS for (k, *_r) in row],
  'sci': [k for row in SCI_FN_ROWS for (k, *_r) in row] + [k for row in SCI_MAIN_ROWS for (k, *_r) in row],
}
