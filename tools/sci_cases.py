# สร้างกรณีทดสอบเครื่องมือ SciCraft บนเว็บ (tests/sci-cases.json) จากรายการช่องกรอกใน sci-tools.js
# ผลอ้างอิง (tests/sci-golden.json) มาจากโค้ดแอปจริง: tools/sci_golden_test.dart รันใน apps/scicraft ของ repo craft-calc
# วิธีอัปเดต: python tools/sci_cases.py && (ใน craft-calc/apps/scicraft) flutter test tmp/sci_golden_test.dart
import json, random, subprocess, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
# รายการเครื่องมือและช่องกรอกมาจากแอปจริง (meta ใน tests/sci-golden.json ที่ได้จากรอบแรกซึ่งยังไม่มี cases)
tools = [t for t in json.loads((ROOT / 'tests' / 'sci-golden.json').read_text(encoding='utf-8'))['meta']['tools'] if t['id'] != 'base-convert']
NUMS = ['2', '3.5', '10', '0.25', '12', '9.81', '100', '45', '30', '60', '1.2345678', '1e-8', '4.5e12', '0', '−3', '-2.5', '1,500', '0.001', '7', '250', '1e5', '0.5', 'abc', '15']
FORMULAS = ['H2O', 'H2SO4', 'Ca(OH)2', 'CuSO4·5H2O', 'CuSO4.5H2O', 'NaCl', 'C6H12O6', 'Fe2(SO4)3', 'K4[Fe(CN)6]', 'Mg3(PO4)2', '(NH4)2SO4',
            'Al2(SO4)3', 'CH3COOH', 'C2H5OH', 'NaHCO3', 'KMnO4', 'CO2', 'O2', 'Na2CO3·10H2O', 'C12H22O11', 'Ba(NO3)2', 'HCl', 'NH3', 'U', 'Xx2',
            'H2O)', '', 'h2o', '2H2O', 'Ca(OH', 'H0', 'C60', 'Pb(C2H3O2)2']
rng = random.Random(20261214)
cases = []
for t in tools:
    seen = set()
    nums = [f for f in t['fields'] if not f['text']]
    texts = [f for f in t['fields'] if f['text']]
    tries = 0
    while len([c for c in cases if c['id'] == t['id']]) < (len(FORMULAS) if t['id'] == 'chem-molar' else 400) and tries < 20000:
        tries += 1
        raw = {}
        for f in texts:
            raw[f['key']] = FORMULAS[(tries - 1) % len(FORMULAS)] if t['id'] == 'chem-molar' else rng.choice(FORMULAS[:22])
        # จำนวนช่องที่กรอกสุ่มแบบเท่ากันทุกขนาด เพื่อให้มีชุด "กรอกครบพอดี" ของทุกเครื่องมือ
        keep = rng.randint(1, len(nums)) if nums else 0
        chosen = set(rng.sample([f['key'] for f in nums], keep)) | {f['key'] for f in nums if not f['optional']}
        for f in nums:
            if f['key'] not in chosen: continue
            # ค่าปกติส่วนใหญ่ ค่าสุดโต่ง/ผิดบ้าง
            raw[f['key']] = rng.choice(NUMS[:13]) if rng.random() < 0.8 else rng.choice(NUMS)
        key = json.dumps(raw, ensure_ascii=False, sort_keys=True)
        if key in seen: continue
        seen.add(key); cases.append({'id': t['id'], 'raw': raw})
(ROOT / 'tests').mkdir(exist_ok=True)
(ROOT / 'tests' / 'sci-cases.json').write_text(json.dumps(cases, ensure_ascii=False, indent=0), encoding='utf-8')
print(len(cases), 'cases', len(tools), 'tools')
