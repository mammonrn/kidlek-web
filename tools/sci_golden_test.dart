// ผลอ้างอิงจากโค้ดแอป SciCraft จริง (คัดลอกไปไว้ที่ craft-calc/apps/scicraft/tmp/ แล้วรัน flutter test tmp/sci_golden_test.dart)
// อ่าน SCI_CASES (tests/sci-cases.json ของ kidlek-web) เขียน SCI_GOLDEN · การอ่านค่าที่กรอกเหมือน formula_page.dart _calculate
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:scicraft/tool_list.dart';
import 'package:scicraft/tools/chem.dart';
import 'package:scicraft/tools/formulas.dart';
import 'package:scicraft/constants.dart';

Map<String, Object?> run(FormulaTool tool, Map<String, dynamic> rawIn) {
  final nums = <String, double>{};
  final texts = <String, String>{};
  for (final f in tool.fields) {
    final raw = ((rawIn[f.key] ?? '') as String).trim();
    if (f.text) {
      texts[f.key] = raw;
      continue;
    }
    if (raw.isEmpty) continue;
    final v = double.tryParse(raw.replaceAll('−', '-').replaceAll(',', ''));
    if (v == null || !v.isFinite) return {'errTh': 'ค่าในช่อง "${f.th}" ไม่ใช่ตัวเลข', 'rows': []};
    nums[f.key] = v;
  }
  Outcome out;
  try {
    out = tool.solve(nums, texts);
  } catch (_) {
    out = const Outcome.error('ไม่สามารถคำนวณได้ กรุณาตรวจสอบค่าที่กรอก', 'Cannot calculate. Please check the values.');
  }
  return {
    'errTh': out.errTh,
    'rows': [for (final r in out.rows) {'th': r.th, 'value': r.value, 'unit': r.unit, 'sub': r.sub}],
  };
}

void main() {
  test('golden', () {
    final casesFile = File(Platform.environment['SCI_CASES']!);
    final cases = casesFile.existsSync() ? jsonDecode(casesFile.readAsStringSync()) as List : const [];
    final byId = {for (final t in formulaTools) t.id: t};
    final out = [
      for (final c in cases) {'id': c['id'], 'raw': c['raw'], ...run(byId[c['id']]!, c['raw'] as Map<String, dynamic>)}
    ];
    final meta = {
      'atomicWeights': atomicWeights,
      'constants': [for (final k in physicsConstants) {'symbol': k.symbol, 'value': k.value, 'unit': k.unit, 'exact': k.exact}],
      'tools': [for (final t in formulaTools) {'id': t.id, 'th': t.th, 'formulas': t.formulas, 'fields': [for (final f in t.fields) {'key': f.key, 'th': f.th, 'unit': f.unit, 'text': f.text, 'initial': f.initial, 'optional': f.optional}]}],
    };
    File(Platform.environment['SCI_GOLDEN']!).writeAsStringSync(const JsonEncoder.withIndent(' ').convert({'meta': meta, 'cases': out}));
  });
}
