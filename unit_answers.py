"""Answers for the unit-conversion pages (13 Dec 2026): one self-contained answer sentence under the H1, a table of
common conversions, question headings and the FAQ (also the FAQPage JSON-LD). Every number is computed here
with Decimal from exact constants at build time; build.py only places the strings. Drafted by gpt, checked by Claude.
"""
from decimal import Decimal, ROUND_HALF_UP, localcontext

IN_CM = Decimal('2.54')
M_CM = Decimal(100)
KM_M = Decimal(1000)
FT_CM = Decimal('30.48')
MILE_KM = Decimal('1.609344')
LB_KG = Decimal('0.45359237')
RAI_WA = Decimal(400)
NGAN_WA = Decimal(100)
WA_SQM = Decimal(4)
MM_PER_CM = Decimal(10)
UPDATED = '2026-12-13'
KEYS = ('unit', 'inch', 'thai-area')


def _quantized(x, places):
    with localcontext() as ctx:
        ctx.prec = max(28, len(x.as_tuple().digits), x.adjusted() + places + 2)
        return x.quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP)


def fmt(x, places=2) -> str:
    result = format(_quantized(Decimal(x), places), ',f')
    return result.rstrip('0').rstrip('.') if '.' in result else result


def approx(x, places) -> str:
    x = Decimal(x)
    return '≈ ' if _quantized(x, places) != x else ''


def _relation(x, places=2):
    return (approx(x, places) or '= ') + fmt(x, places)


def _popular(q, value, unit, calculation, places=2):
    return {'q': q, 'a': f'{approx(value, places)}{fmt(value, places)} {unit}', 'how': calculation}


def _faq(q, amount, source, value, target, places=2, suffix=''):
    return q, f'{fmt(amount)} {source} {_relation(value, places)} {target}{suffix}'


with localcontext() as _ctx:
    _ctx.prec = 40
    one, one_half = Decimal(1), Decimal('1.5')
    inch_mm = IN_CM * MM_PER_CM
    meter_in = M_CM / IN_CM
    rai_ngan = RAI_WA / NGAN_WA
    rai_sqm = RAI_WA * WA_SQM
    ANSWER = {
        'unit': (f'{fmt(one)} เมตร {_relation(meter_in)} นิ้ว และ '
                 f'{fmt(one)} นิ้ว {_relation(IN_CM)} เซนติเมตร'),
        'inch': (f'{fmt(one)} นิ้ว {_relation(IN_CM)} เซนติเมตร '
                 f'{_relation(inch_mm)} มิลลิเมตร และนิ้วครึ่ง ({fmt(one)}½ นิ้ว) '
                 f'{_relation(one_half * IN_CM)} เซนติเมตร'),
        'thai-area': (f'{fmt(one)} ไร่ {_relation(rai_ngan)} งาน '
                      f'{_relation(RAI_WA)} ตารางวา {_relation(rai_sqm)} ตารางเมตร และ '
                      f'{fmt(one)} ตารางวา {_relation(WA_SQM)} ตารางเมตร'),
    }

    POPULAR = {key: [] for key in KEYS}
    for amount, label in (
        (1, '1 เมตร เป็นนิ้ว'),
        (2, '2 เมตร เป็นนิ้ว'),
        (3, '3 เมตร เป็นนิ้ว'),
        (10, '10 เมตร เป็นนิ้ว'),
    ):
        POPULAR['unit'].append(_popular(
            label, amount * M_CM / IN_CM, 'นิ้ว',
            f'{fmt(amount)} × {fmt(M_CM)} ÷ {fmt(IN_CM)}',
        ))
    POPULAR['unit'].extend([
        _popular('1.5 เมตร เป็นเซนติเมตร', one_half * M_CM, 'เซนติเมตร',
                 f'{fmt(one_half)} × {fmt(M_CM)}'),
        _popular('1,000 เมตร เป็นกิโลเมตร', Decimal(1000) / KM_M, 'กิโลเมตร',
                 f'{fmt(1000)} ÷ {fmt(KM_M)}'),
        _popular('1 ฟุต เป็นเซนติเมตร', FT_CM, 'เซนติเมตร', f'{fmt(one)} × {fmt(FT_CM)}'),
        _popular('1 ไมล์ เป็นกิโลเมตร', MILE_KM, 'กิโลเมตร',
                 f'{fmt(one)} × {fmt(MILE_KM, 6)}'),
    ])
    for amount, label, places in (
        (52, '52 นิ้ว เป็นเซนติเมตร', 2),
        (one_half, 'นิ้วครึ่ง (1½ นิ้ว) เป็นเซนติเมตร', 2),
        (Decimal('1.25'), '1¼ นิ้ว เป็นเซนติเมตร', 2),
        (Decimal('4.5'), '4½ นิ้ว เป็นเซนติเมตร', 2),
        (Decimal('5.5'), '5½ นิ้ว เป็นเซนติเมตร', 2),
        (22, '22 นิ้ว เป็นเซนติเมตร', 2),
    ):
        POPULAR['inch'].append(_popular(
            label, amount * IN_CM, 'เซนติเมตร', f'{fmt(amount)} × {fmt(IN_CM)}', places,
        ))
    POPULAR['inch'].extend([
        _popular('1 นิ้ว เป็นเซนติเมตรและมิลลิเมตร', IN_CM,
                 f'เซนติเมตร หรือ {fmt(inch_mm)} มิลลิเมตร',
                 f'{fmt(one)} × {fmt(IN_CM)} แล้วคูณ {fmt(MM_PER_CM)} เพื่อแปลงเป็นมิลลิเมตร'),
        _popular('100 เซนติเมตร เป็นนิ้ว', meter_in, 'นิ้ว', f'{fmt(100)} ÷ {fmt(IN_CM)}'),
    ])
    rai, ngan, wa = map(fmt, (RAI_WA, NGAN_WA, WA_SQM))
    POPULAR['thai-area'] = [
        _popular('7 ไร่ เป็นตารางเมตร', 7 * rai_sqm, 'ตารางเมตร', f'{fmt(7)} × {rai} × {wa}'),
        _popular('3 ไร่ เป็นตารางวา', 3 * RAI_WA, 'ตารางวา', f'{fmt(3)} × {rai}'),
        _popular('1 ไร่ 1 งาน เป็นตารางวา', RAI_WA + NGAN_WA, 'ตารางวา', f'{rai} + {ngan}'),
        _popular('2 งาน เป็นตารางเมตร', 2 * NGAN_WA * WA_SQM, 'ตารางเมตร', f'{fmt(2)} × {ngan} × {wa}'),
        _popular('1 ไร่ เป็นตารางเมตร', rai_sqm, 'ตารางเมตร', f'{rai} × {wa}'),
        _popular('100 ตารางวา เป็นงาน', Decimal(100) / NGAN_WA, 'งาน', f'{fmt(100)} ÷ {ngan}'),
    ]

    FAQ = {
        'unit': [
            _faq('1 เมตรเท่ากับกี่นิ้ว', one, 'เมตร', meter_in, 'นิ้ว'),
            _faq('1 กิโลเมตรเท่ากับกี่เมตร', one, 'กิโลเมตร', KM_M, 'เมตร'),
            _faq('1.5 เมตรเท่ากับกี่เซนติเมตร', one_half, 'เมตร', one_half * M_CM, 'เซนติเมตร'),
            _faq('1 เมตรเท่ากับกี่เซนติเมตร', one, 'เมตร', M_CM, 'เซนติเมตร'),
            _faq('1 ฟุตเท่ากับกี่เซนติเมตร', one, 'ฟุต', FT_CM, 'เซนติเมตร'),
            _faq('1 ปอนด์เท่ากับกี่กิโลกรัม', one, 'ปอนด์', LB_KG, 'กิโลกรัม'),
            _faq('1 ไมล์เท่ากับกี่กิโลเมตร', one, 'ไมล์', MILE_KM, 'กิโลเมตร'),
        ],
        'inch': [
            _faq('52 นิ้วเท่ากับกี่เซนติเมตร', 52, 'นิ้ว', 52 * IN_CM, 'เซนติเมตร'),
            _faq('นิ้วครึ่งเท่ากับกี่เซนติเมตร', one_half, 'นิ้ว', one_half * IN_CM, 'เซนติเมตร'),
            _faq('1¼ นิ้วเท่ากับกี่เซนติเมตร', Decimal('1.25'), 'นิ้ว', Decimal('1.25') * IN_CM, 'เซนติเมตร',
                 suffix=f' หรือ {fmt(Decimal("1.25") * inch_mm)} มิลลิเมตร'),
            _faq('1 นิ้วเท่ากับกี่มิลลิเมตร', one, 'นิ้ว', inch_mm, 'มิลลิเมตร'),
            _faq('100 เซนติเมตรเท่ากับกี่นิ้ว', 100, 'เซนติเมตร', meter_in, 'นิ้ว'),
            _faq('32 นิ้วเท่ากับกี่เซนติเมตร', 32, 'นิ้ว', 32 * IN_CM, 'เซนติเมตร',
                 suffix=' สำหรับหน้าจอ ตัวเลขนี้คือความยาวแนวทแยง'),
        ],
        'thai-area': [
            _faq('1 ไร่เท่ากับกี่ตารางวา', one, 'ไร่', RAI_WA, 'ตารางวา'),
            _faq('1 ไร่ 1 งานเท่ากับกี่ตารางวา', one, f'ไร่ {fmt(one)} งาน', RAI_WA + NGAN_WA, 'ตารางวา'),
            _faq('1 งานเท่ากับกี่ตารางวา', one, 'งาน', NGAN_WA, 'ตารางวา'),
            _faq('1 ไร่เท่ากับกี่งาน', one, 'ไร่', rai_ngan, 'งาน'),
            _faq('1 ตารางวาเท่ากับกี่ตารางเมตร', one, 'ตารางวา', WA_SQM, 'ตารางเมตร'),
            _faq('7 ไร่เท่ากับกี่ตารางเมตร', 7, 'ไร่', 7 * rai_sqm, 'ตารางเมตร'),
        ],
    }

    assert fmt(Decimal(100) / IN_CM) == '39.37'
    assert fmt(52 * IN_CM) == '132.08'
    assert fmt(Decimal('1.25') * IN_CM) == '3.18'
    assert fmt(7 * RAI_WA * WA_SQM) == '11,200'
    assert fmt(Decimal(10) * M_CM / IN_CM) == '393.7'
    assert abs(Decimal(100) / IN_CM * IN_CM - Decimal(100)) <= Decimal('1e-20')
    assert POPULAR['inch'][0]['a'].startswith(fmt(Decimal(52) * IN_CM) + ' ')
    assert POPULAR['unit'][4]['a'].startswith(fmt(Decimal('1.5') * M_CM) + ' ')
    assert POPULAR['thai-area'][0]['a'].startswith(fmt(Decimal(7) * RAI_WA * WA_SQM) + ' ')
    questions = [q for items in FAQ.values() for q, _ in items]
    assert len(questions) == len(set(questions))
    answers = [*ANSWER.values(), *(a for items in FAQ.values() for _, a in items)]
    assert len(answers) == len(set(answers))

HEADINGS = {
    'unit': {
        'popular': '1 เมตรเท่ากับกี่นิ้ว และค่าที่ใช้บ่อย',
        'use': 'แปลงหน่วยคิดยังไง?',
        'table': 'เมตรเป็นนิ้วและเมตรเป็นกิโลเมตรได้เท่าไร?',
        'faq': 'คำถามที่พบบ่อยเรื่องการแปลงหน่วย',
    },
    'inch': {
        'popular': '1 นิ้วเท่ากับกี่เซนติเมตร และค่าที่ใช้บ่อย',
        'use': 'แปลงนิ้วเป็นเซนติเมตรคิดยังไง?',
        'table': '½ ถึง 60 นิ้วเท่ากับกี่เซนติเมตร?',
        'faq': 'คำถามที่พบบ่อยเรื่องนิ้วกับเซนติเมตร',
    },
    'thai-area': {
        'popular': '1 ไร่เท่ากับกี่ตารางวา และค่าที่ใช้บ่อย',
        'use': 'แปลงไร่ งาน ตารางวาคิดยังไง?',
        'table': '1 ถึง 10 ไร่ และ 1 ถึง 3 งาน เท่ากับกี่ตารางวาและตารางเมตร?',
        'faq': 'คำถามที่พบบ่อยเรื่องไร่ งาน ตารางวา',
    },
}


def popular_table(key, esc) -> str:
    header = '<div class="table-wrap"><table class="popular">'
    header += '<tr><th>แปลงจาก</th><th>ได้เท่ากับ</th><th>วิธีคิด</th></tr>'
    rows = (
        '<tr>' + ''.join(f'<td>{esc(item[field])}</td>' for field in ('q', 'a', 'how')) + '</tr>'
        for item in POPULAR[key]
    )
    return header + ''.join(rows) + '</table></div>'
