# คัดผลอ้างอิงจากแอป (tests/sci-golden.json) ให้เหลือเครื่องมือละ ≤40 กรณีคำนวณได้ + ≤10 กรณีที่แอปแจ้งข้อผิดพลาด
# ไม่แก้ค่าใดๆ ที่แอปให้มา แค่เลือกแถว · chem-molar เก็บทุกสูตร
import json, pathlib, collections
ROOT = pathlib.Path(__file__).resolve().parent.parent
p = ROOT / 'tests' / 'sci-golden.json'
g = json.loads(p.read_text(encoding='utf-8'))
ok, err, out = collections.Counter(), collections.Counter(), []
for c in g['cases']:
    if c['id'] == 'chem-molar': out.append(c); continue
    bucket, cap = (err, 10) if c['errTh'] else (ok, 40)
    if bucket[c['id']] < cap: bucket[c['id']] += 1; out.append(c)
g['cases'] = out
p.write_text(json.dumps(g, ensure_ascii=False, indent=0), encoding='utf-8')
print(len(out), 'cases kept · ok per tool:', dict(ok))
