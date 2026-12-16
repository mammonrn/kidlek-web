// QA ชุด P4 (15 Dec 2026): ค่าอ้างอิงคิดแยกจากไลบรารี (สูตรเขียนใหม่ในไฟล์นี้ + ค่าที่คิดมือ) ≥ 20 กรณีต่อหน้าใหม่
const fs = require('fs'), assert = require('assert');
module.exports = function (ok, live, fileFor) {
  const { P4Chem: C, P4Lin: L, P4Phys: P } = require('./p4-tools.js');
  const S = require('./sci-tools.js'), ca = S.countAtoms;
  const close = (a, b, id, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), id + ' ได้ ' + a + ' ควรได้ ' + b);
  const noDot = (steps, id) => { for (const s of steps) assert.ok(!/[ก-๙]\.?\s*\.$/.test(s) && !/\.$/.test(s.trim()), id + ': ขั้นตอนจบด้วยจุด ' + s); };

  ok('P4 เลขออกซิเดชัน: 24 กรณีคิดมือตามกฎหนังสือเรียน', () => {
    const cases = [['KMnO4', 'Mn', '+7'], ['SO4^2-', 'S', '+6'], ['H2O2', 'O', '−1'], ['NaH', 'H', '−1'], ['Fe3O4', 'Fe', '+8/3'], ['Cr2O7^2-', 'Cr', '+6'], ['NH4^+', 'N', '−3'], ['OF2', 'O', '+2'],
      ['H2SO4', 'S', '+6'], ['O2', 'O', '0'], ['Fe^3+', 'Fe', '+3'], ['NaCl', 'Cl', '−1'], ['CaH2', 'H', '−1'], ['K2Cr2O7', 'Cr', '+6'], ['NO3^-', 'N', '+5'], ['CO2', 'C', '+4'],
      ['CH4', 'C', '−4'], ['KO2', 'O', '−1/2'], ['SO4 2-', 'S', '+6'], ['MnO4-', 'Mn', '+7'], ['NH4+', 'N', '−3'], ['H2O', 'H', '+1'], ['Na2S2O3', 'S', '+2'], ['HClO4', 'Cl', '+7']];
    for (const [sp, sym, want] of cases) {
      const p = C.parseSpecies(sp), r = C.oxidationStates(p.formula, p.charge, ca), s = r.states.find(x => x.symbol === sym);
      assert.strictEqual(s && s.text, want, sp); noDot(r.steps, sp);
    }
  });

  ok('P4 ดุลสมการเคมี: 20 สมการ สัมประสิทธิ์ตรงค่าคิดมือ และอะตอมสองฝั่งเท่ากันจริง (นับด้วย countAtoms แยก)', () => {
    const cases = [['H2 + O2 -> H2O', '2,1,2'], ['Fe + O2 = Fe2O3', '4,3,2'], ['C3H8 + O2 → CO2 + H2O', '1,5,3,4'], ['KMnO4 + HCl → KCl + MnCl2 + Cl2 + H2O', '2,16,2,2,5,8'],
      ['Al + O2 → Al2O3', '4,3,2'], ['CH4 + O2 → CO2 + H2O', '1,2,1,2'], ['NaOH + H2SO4 → Na2SO4 + H2O', '2,1,1,2'], ['Cu + HNO3 → Cu(NO3)2 + NO + H2O', '3,8,3,2,4'],
      ['C6H12O6 + O2 → CO2 + H2O', '1,6,6,6'], ['2H2 + O2 -> 2H2O', '2,1,2'], ['N2 + H2 -> NH3', '1,3,2'], ['Ca(OH)2 + HCl -> CaCl2 + H2O', '1,2,1,2'],
      ['C2H6 + O2 -> CO2 + H2O', '2,7,4,6'], ['Fe2O3 + CO -> Fe + CO2', '1,3,2,3'], ['KClO3 -> KCl + O2', '2,2,3'], ['Na + H2O -> NaOH + H2', '2,2,2,1'],
      ['Zn + HCl -> ZnCl2 + H2', '1,2,1,1'], ['CaCO3 -> CaO + CO2', '1,1,1'], ['P4 + O2 -> P4O10', '1,5,1'], ['Al + HCl -> AlCl3 + H2', '2,6,2,3']];
    for (const [t, want] of cases) {
      const r = C.balanceEquation(t, ca); assert.strictEqual(r.coefficients.join(','), want, t); noDot(r.steps, t);
      const sides = t.replace(/^\s*\d+/, '').split(/->|→|=/).map(x => x.split('+').map(y => y.trim().replace(/^\d+/, '')));
      const cf = want.split(',').map(Number), tot = [{}, {}]; let i = 0;
      sides.forEach((side, k) => side.forEach(f => { const a = ca(f); for (const e in a) tot[k][e] = (tot[k][e] || 0) + a[e] * cf[i]; i++; }));
      assert.deepStrictEqual(tot[0], tot[1], t);
    }
    assert.throws(() => C.balanceEquation('H2 + O2 -> CO2', ca), /ฝั่งเดียว/);
  });

  ok('P4 โมล: 20 กรณี สูตร n = m/M, N = n·NA, V = n·22.4, c = n/V คิดแยก', () => {
    const NA = 6.02e23, V0 = 22.4;
    for (const [m, M] of [[36, 18.015], [44, 44.009], [10, 58.44], [100, 100.086], [1, 2.016], [5.6, 55.845], [0.5, 32.06]]) {
      const r = C.moleConvert2({ known: 'mass', value: m, molarMass: M, avogadro: NA, stp: V0 }); close(r.mol, m / M, 'mol ' + m); close(r.particles, m / M * NA, 'N ' + m); close(r.volume, m / M * V0, 'V ' + m);
    }
    for (const n of [2, 0.5, 0.025, 3.5, 10]) { const r = C.moleConvert2({ known: 'mol', value: n, avogadro: NA, stp: V0 }); close(r.particles, n * NA, 'N ' + n); close(r.volume, n * V0, 'V ' + n); }
    for (const [N, n] of [[3.01e23, 0.5], [1.204e24, 2], [6.02e22, 0.1]]) close(C.moleConvert2({ known: 'particles', value: N, avogadro: NA, stp: V0 }).mol, n, 'P ' + N);
    for (const [v, n] of [[11.2, 0.5], [44.8, 2], [2.24, 0.1]]) close(C.moleConvert2({ known: 'volume', value: v, avogadro: NA, stp: V0 }).mol, n, 'V ' + v);
    for (const [c, vol, n] of [[0.1, 0.25, 0.025], [2, 0.5, 1]]) close(C.moleConvert2({ known: 'conc', value: c, volumeDm3: vol, avogadro: NA, stp: V0 }).mol, n, 'c ' + c);
  });

  ok('P4 เวกเตอร์: 24 กรณี เทียบสูตรที่เขียนแยกในเทสต์', () => {
    const vs = [[[1, 2, 3], [4, -5, 6]], [[3, 4], [1, 0]], [[-2, 7, 1], [0, 3, -4]], [[1, 1], [1, -1]], [[2, 0, 0], [0, 2, 0]], [[1.5, -2.5, 4], [2, 2, 2]]];
    const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), mag = a => Math.sqrt(dot(a, a));
    for (const [a, b] of vs) {
      assert.deepStrictEqual(L.vecOp('add', a, b).value.map(Number), a.map((x, i) => x + b[i]));
      close(L.vecOp('dot', a, b).value, dot(a, b), 'dot ' + a);
      close(L.vecOp('mag', a).value, mag(a), 'mag ' + a);
      close(L.vecOp('angle', a, b).value, Math.acos(dot(a, b) / mag(a) / mag(b)) * 180 / Math.PI, 'ang ' + a, 1e-4);
    }
    const a3 = [1, 2, 3], b3 = [4, -5, 6], cr = [a3[1] * b3[2] - a3[2] * b3[1], a3[2] * b3[0] - a3[0] * b3[2], a3[0] * b3[1] - a3[1] * b3[0]];
    assert.deepStrictEqual(L.vecOp('cross', a3, b3).value.map(Number), cr); noDot(L.vecOp('cross', a3, b3).steps, 'cross');
  });

  ok('P4 เมทริกซ์: 20 กรณี det/inv/mul/transpose เทียบสูตรแยก และ A·A⁻¹ = I', () => {
    const val = f => f.n / f.d, M = a => a.map(r => r.map(v => L.parseEntry(String(v))));
    const det = m => m.length === 1 ? m[0][0] : m.length === 2 ? m[0][0] * m[1][1] - m[0][1] * m[1][0]
      : m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const mats = [[[1, 2], [3, 4]], [[2, 0, 1], [1, 3, 2], [1, 1, 2]], [[1, 2, 3], [0, 1, 4], [5, 6, 0]], [[4, 7], [2, 6]], [[3]], [[2, -1, 0], [-1, 2, -1], [0, -1, 2]], [[0.5, 1], [1, 4]]];
    for (const m of mats) {
      close(val(L.matOp('det', M(m)).value), det(m), 'det ' + JSON.stringify(m));
      const inv = L.matOp('inv', M(m)).value.map(r => r.map(val)), n = m.length;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) close(m[i].reduce((s, x, k) => s + x * inv[k][j], 0), i === j ? 1 : 0, 'AA⁻¹ ' + i + j);
      noDot(L.matOp('inv', M(m)).steps, 'inv');
    }
    const A = [[1, 2, 3], [4, 5, 6]], B = [[7, 8], [9, 10], [11, 12]];
    const prod = L.matOp('mul', M(A), M(B)).value.map(r => r.map(val));
    assert.deepStrictEqual(prod, [[58, 64], [139, 154]]);
    assert.deepStrictEqual(L.matOp('transpose', M(A)).value.map(r => r.map(val)), [[1, 4], [2, 5], [3, 6]]);
    assert.deepStrictEqual(L.matOp('sub', M([[1, 2], [3, 4]]), M([[4, 3], [2, 1]])).value.map(r => r.map(val)), [[-3, -1], [1, 3]]);
    assert.throws(() => L.matOp('inv', M([[1, 2], [2, 4]])), /0/);
    assert.throws(() => L.matOp('mul', M([[1, 2]]), M([[1, 2]])));
  });

  ok('P4 การเคลื่อนที่แนวตรง: 21 กรณี ตรวจผลด้วยสมการทั้ง 5 ตัว และตกอิสระ', () => {
    const chk = (r, id) => { const { u, v, a, s, t } = r; close(v, u + a * t, id + ' v=u+at'); close(s, u * t + a * t * t / 2, id + ' s'); close(v * v, u * u + 2 * a * s, id + ' v²'); };
    const pick = x => Array.isArray(x) ? x[0] : x;
    const known = [{ u: 0, a: 2, t: 5 }, { u: 10, v: 30, s: 100 }, { u: 20, a: -4, v: 0 }, { u: 5, a: 2, s: 14 }, { u: 3, v: 15, t: 4 }, { v: 20, a: 2, t: 5 }, { u: 12, s: 60, t: 4 },
      { u: 0, v: 9, a: 3 }, { u: 4, a: 0.5, t: 8 }, { v: 0, a: -5, s: 40 }, { u: 25, v: 5, t: 4 }, { u: 2, s: 30, a: 1 }, { s: 18, t: 3, a: 2 }, { u: 6, v: 6, t: 10 },
      { u: 1, a: 4, t: 2.5 }, { u: 30, v: 10, s: 80 }, { u: 0, s: 50, t: 5 }, { v: 12, s: 36, t: 6 }];
    for (const k of known) { const r = P.suvat(k).values, full = {}; for (const x of ['u', 'v', 'a', 's', 't']) full[x] = pick(r[x] !== undefined ? r[x] : k[x]); if (r.t !== undefined && Array.isArray(r.t)) full.t = Math.max(...r.t); chk(full, JSON.stringify(k)); noDot(P.suvat(k).steps, JSON.stringify(k)); }
    for (const [g, h] of [[9.8, 44.1], [9.81, 19.62], [9.8, 4.9]]) { const r = P.freeFall({ g, h }); close(r.t, Math.sqrt(2 * h / g), 'ff t'); close(r.v, g * Math.sqrt(2 * h / g), 'ff v'); }
    assert.throws(() => P.suvat({ u: 1, a: 2 }), e => e.kind === 'missing' && /อย่างน้อย 3/.test(e.message));
  });

  // Poom 16 ธ.ค. 2026: กรอกเกิน = ตรวจค่าที่เหลือ · ขัดกัน = บอกค่าที่ขัดและไม่คืนผล · น้อยไป = บอกว่าขาด
  ok('P4 SUVAT กรอกเกิน/ขัดกัน/น้อยไป: 4-5 ค่าที่ตรงกันได้ผลเดิม, ค่าขัดกันบอกค่าที่คาดไว้และค่าที่กรอก', () => {
    for (const k of [{ u: 0, a: 2, t: 5, v: 10 }, { u: 0, a: 2, t: 5, v: 10, s: 25 }, { u: 0, a: 2, t: 5, s: 25.1 }]) {
      const r = P.suvat(k);
      close(r.values.v, 10, JSON.stringify(k)); close(r.values.s, 25, JSON.stringify(k));
      assert.ok(r.steps.some(s => s.startsWith('ตรวจค่าที่กรอกเกิน')), JSON.stringify(k));
    }
    assert.throws(() => P.suvat({ u: 0, a: 2, t: 5, v: 11 }), e => e.kind === 'conflict' && /ได้เวลา t = 5\.5 แต่กรอกไว้ 5/.test(e.message));
    assert.throws(() => P.suvat({ u: 0, a: 2, t: 5, v: 10, s: 30 }), e => e.kind === 'conflict' && /การกระจัด s = 25 แต่กรอกไว้ 30/.test(e.message));
    assert.throws(() => P.suvat({ u: 0 }), e => e.kind === 'missing');
  });

  ok('P4 ลำดับและอนุกรม: 22 กรณี เทียบการบวกพจน์จริงทีละพจน์', () => {
    const cs = [['arith', 3, 4, 10], ['arith', -5, 2, 7], ['arith', 10, -3, 12], ['arith', 0.5, 0.25, 20], ['arith', 7, 0, 5], ['geom', 2, 3, 5], ['geom', 8, 0.5, 4], ['geom', 1, -2, 6],
      ['geom', 81, 1 / 3, 5], ['geom', 5, 1, 4], ['geom', 3, -0.5, 7], ['geom', 1, 1.1, 10], ['arith', 100, -7.5, 9], ['geom', 1000, 0.1, 4], ['arith', 1, 1, 100], ['geom', 2, 2, 10]];
    for (const [type, a1, k, n] of cs) {
      const terms = []; for (let i = 0; i < n; i++) terms.push(type === 'arith' ? a1 + i * k : a1 * Math.pow(k, i));
      const r = P.sequence(type === 'arith' ? { type, a1, d: k, n } : { type, a1, r: k, n });
      close(r.an, terms[n - 1], type + a1 + ' an', 1e-9); close(r.sn, terms.reduce((s, x) => s + x, 0), type + a1 + ' sn', 1e-9);
      if (type === 'geom' && Math.abs(k) < 1) close(r.sInf, a1 / (1 - k), 'sinf'); else assert.strictEqual(r.sInf, null, 'sinf null');
      noDot(r.steps, type + a1);
    }
    for (const [arr, type, key, v] of [[[2, 6, 18], 'geom', 'r', 3], [[5, 8, 11], 'arith', 'd', 3], [[100, 50, 25, 12.5], 'geom', 'r', 0.5], [[-3, -1, 1, 3], 'arith', 'd', 2]]) { const r = P.seqFromTerms(arr); assert.strictEqual(r.type, type); close(r[key], v, 'from'); }
    assert.throws(() => P.seqFromTerms([1, 2, 4, 7]));
  });

  ok('P4 เดซิเบล: 22 กรณี 10log/20log/dBm เทียบสูตรแยก', () => {
    for (const x of [2, 10, 100, 0.5, 0.01, 1, 3.16, 1000]) { close(P.decibel({ mode: 'powerRatio', value: x }).value, 10 * Math.log10(x), 'p' + x); close(P.decibel({ mode: 'voltRatio', value: x }).value, 20 * Math.log10(x), 'v' + x); }
    for (const d of [30, 0, -30, 20, 43]) close(P.decibel({ mode: 'dbmToW', value: d }).value, Math.pow(10, d / 10) / 1000, 'dbm' + d);
    for (const w of [0.1, 1, 0.001]) close(P.decibel({ mode: 'wToDbm', value: w }).value, 10 * Math.log10(w * 1000), 'w' + w);
    close(P.decibel({ mode: 'dbToRatio', kind: 'power', value: 3 }).value, Math.pow(10, 0.3), 'r3'); close(P.decibel({ mode: 'dbToRatio', kind: 'volt', value: 6 }).value, Math.pow(10, 0.3), 'r6');
    assert.throws(() => P.decibel({ mode: 'powerRatio', value: 0 }));
  });

  ok('P4 ลอการิทึม: 21 กรณี เทียบ Math.log แยก', () => {
    for (const [b, x] of [[2, 8], [10, 1000], [3, 10], [5, 0.04], [0.5, 8], [7, 7], [2, 1], [10, 2], [16, 4], [1.5, 20]]) close(P.logCalc({ mode: 'log', b, x }).value, Math.log(x) / Math.log(b), 'log' + b + ',' + x);
    for (const x of [Math.E, 1, 10, 0.5]) close(P.logCalc({ mode: 'ln', x }).value, Math.log(x), 'ln' + x);
    for (const [a, b, c] of [[1, 2, 32], [3, 10, 300], [5, 1.05, 10], [2, 3, 162], [1, 0.5, 0.125]]) close(P.logCalc({ mode: 'solveExp', a, b, c }).value, Math.log(c / a) / Math.log(b), 'exp' + c);
    assert.throws(() => P.logCalc({ mode: 'log', b: 10, x: -1 })); assert.throws(() => P.logCalc({ mode: 'log', b: 1, x: 5 }));
  });

  ok('P4 โมเมนตัม: 20 กรณี อนุรักษ์โมเมนตัมและพลังงาน (ยืดหยุ่น) เทียบสูตรแยก', () => {
    for (const [m, v] of [[2, 3], [0.5, -4], [1000, 20], [0.145, 40]]) close(P.momentum({ mode: 'p', m, v }).p, m * v, 'p');
    for (const [F, t] of [[10, 0.5], [250, 0.02], [-30, 2]]) close(P.momentum({ mode: 'impulse', F, t }).J, F * t, 'J');
    for (const [m, u, v] of [[2, 3, -2], [0.06, 0, 50], [70, 5, 0]]) close(P.momentum({ mode: 'impulse', m, u, v }).J, m * (v - u), 'J2');
    for (const [m1, u1, m2, u2] of [[2, 3, 1, 0], [1, 2, 1, 0], [5, 4, 3, -2], [0.2, 10, 0.8, 0], [3, 1, 3, -1]]) {
      const el = P.momentum({ mode: 'collision', type: 'elastic', m1, u1, m2, u2 });
      close(m1 * el.v1 + m2 * el.v2, m1 * u1 + m2 * u2, 'p el'); close(m1 * el.v1 ** 2 + m2 * el.v2 ** 2, m1 * u1 ** 2 + m2 * u2 ** 2, 'ke el');
      const ie = P.momentum({ mode: 'collision', type: 'inelastic', m1, u1, m2, u2 });
      close(ie.v, (m1 * u1 + m2 * u2) / (m1 + m2), 'v ie'); close(ie.keLost, (m1 * u1 ** 2 + m2 * u2 ** 2) / 2 - (m1 + m2) * ie.v ** 2 / 2, 'lost');
      noDot(el.steps, 'el'); noDot(ie.steps, 'ie');
    }
  });

  // P4 ผู้ตรวจพบเศษลอยตัวใกล้ศูนย์หลุด 2 ครั้ง (dBm, suvat) จึงสแกนผลและวิธีทำของกรณีเลขทศนิยมสวย ๆ ทั้งชุด
  ok('P4 ไม่มีเศษลอยตัวใกล้ศูนย์ (เช่น 3.55e−15 หรือ × 10⁻¹⁷) ในผลและวิธีทำ', () => {
    const bad = /e-(1[3-9]|[2-9]\d)\b|10⁻(¹[³⁴⁵⁶⁷⁸⁹]|[²³⁴⁵⁶⁷⁸⁹][⁰¹²³⁴⁵⁶⁷⁸⁹])/;  // เลขชี้กำลัง −13 ลงไป
    const scan = (id, r) => { const t = JSON.stringify(r); assert.ok(!bad.test(t), id + ' มีเศษลอยตัว: ' + (t.match(bad) || [''])[0]); };
    const ds = [0.1, 0.2, 0.3, 0.7, 1.1, 2.3];
    for (const u of ds) for (const a of [-0.1, 0.1, -0.3, 0.2]) for (const t of [1, 3, 7]) scan('suvat ' + [u, a, t], P.suvat({ u, a, t }));
    for (const u of ds) for (const v of ds) if (u !== v) scan('suvat uv ' + [u, v], P.suvat({ u, v, t: 2 }));
    for (const w of [0.001, 0.01, 0.1, 1, 10, 100, 1000]) { scan('wToDbm ' + w, P.decibel({ mode: 'wToDbm', value: w })); scan('pr ' + w, P.decibel({ mode: 'powerRatio', value: w })); scan('vr ' + w, P.decibel({ mode: 'voltRatio', value: w })); }
    for (const x of [0.001, 0.01, 0.1, 1, 10, 1000]) scan('log ' + x, P.logCalc({ mode: 'log', b: 10, x }));
    for (const [a, b] of [[[0.1, 0.2, 0.3], [0.3, 0.2, 0.1]], [[0.7, -0.1], [0.1, 0.7]]]) for (const op of ['add', 'sub', 'dot', 'cross']) scan('vec ' + op, L.vecOp(op, a, b));
    for (const [m1, u1, m2, u2] of [[0.1, 0.3, 0.2, 0.1], [0.3, 0.7, 0.3, -0.1]]) for (const type of ['elastic', 'inelastic']) scan('col', P.momentum({ mode: 'collision', type, m1, u1, m2, u2 }));
    assert.throws(() => P.momentum({ mode: 'collision', type: 'elastic', m1: 1, u1: 1, m2: 1, u2: 5 }), /u₁ > u₂/);
  });

  ok('P4 เลขออกซิเดชันกรณีพิเศษ: ไฮไดรด์ที่มี B และสารเปอร์ออกไซด์ที่กฎพื้นฐานใช้ไม่ได้', () => {
    const st = (f, sym) => C.oxidationStates(f, 0, ca).states.find(x => x.symbol === sym).text;
    assert.strictEqual(st('NaBH4', 'B'), '+3'); assert.strictEqual(st('NaBH4', 'H'), '−1'); assert.strictEqual(st('LiAlH4', 'H'), '−1');
    assert.throws(() => C.oxidationStates('H2S2O8', 0, ca), /นอกช่วง/);
    // ผู้ตรวจรอบ 2: ไฮไดรด์โลหะแทรนซิชันและ B2H6/SiH4 ต้อง H = −1, ค่าเฉลี่ยต้องบอกว่าเฉลี่ย, ข้อความช่วงไม่ว่าง
    [['TiH2','Ti','+2'],['ZnH2','Zn','+2'],['CuH','Cu','+1'],['B2H6','B','+3'],['SiH4','Si','+4'],['CH4','C','−4'],['NH3','N','−3']].forEach(([f, e, v]) => assert.strictEqual(st(f, e), v, f));
    // ปิดงาน P4: หมายเหตุค่าเฉลี่ยเฉพาะผลไม่ใช่จำนวนเต็ม และอยู่หลังบรรทัดคำตอบ
    const avgIdx = (f, q) => { const p = C.parseSpecies(f), st = C.oxidationStates(p.formula, p.charge, ca).steps; return [st.findIndex(x => /ค่าเฉลี่ย/.test(x)), st.findIndex(x => /^x = /.test(x))]; };
    { const [a, x] = avgIdx('Fe3O4'); assert.ok(a > x && x >= 0, 'Fe3O4 ต้องมีหมายเหตุหลังคำตอบ'); }
    ['Cr2O7^2-', 'H2O2', 'NH4NO3', 'KMnO4'].forEach(f => assert.strictEqual(avgIdx(f)[0], -1, f));
    { const [a, x] = avgIdx('S4O6^2-'); assert.ok(a > x, 'S4O6^2- (+5/2) ต้องมีหมายเหตุ'); }
    assert.throws(() => C.oxidationStates('CrO5', 0, ca), e => /สูงสุด \+6/.test(e.message) && !/\(\s+ถึง/.test(e.message));
    // ค่าเล็กจริงต้องไม่ถูกปัดเป็น 0 และค่าปกติต้องไม่มีเศษ
    const Ph = P;
    assert.strictEqual(Ph.decibel({ mode: 'dbToRatio', kind: 'power', value: -140 }).value, 1e-14);
    assert.strictEqual(Ph.momentum({ mode: 'p', m: 1e-9, v: 1e-4 }).p, 1e-13);
    // ปิดงาน P4: ผลคูณค่าเล็กมากต้องไม่เป็น 0 และแสดงแบบ a × 10ⁿ
    { const r = Ph.momentum({ mode: 'p', m: 1e-15, v: 1e-15 }); assert.strictEqual(r.p, 1e-30); assert.ok(/1 × 10⁻³⁰ kg·m\/s/.test(r.text), r.text); }
    assert.strictEqual(Ph.momentum({ mode: 'impulse', F: 1e-20, t: 1e-20 }).J, 1e-40);
    assert.strictEqual(Ph.suvat({ u: 1e-13, v: 3e-13, t: 1 }).values.a, 2e-13);
    assert.strictEqual(Ph.suvat({ a: 7.5, v: 5, s: -2.6 }).values.u, -8);
    assert.strictEqual(Ph.suvat({ v: 10.3, t: 4.8, u: -10 }).values.s, 0.72);
    assert.deepStrictEqual(Ph.suvat({ s: -34.8, a: 3.8, u: -16.3 }).values.v, [-1.1, 1.1]);
  });

  const NEW = { 'เวกเตอร์': 'vector', 'เมทริกซ์': 'matrix', 'การเคลื่อนที่แนวตรง': 'kinematics', 'อนุกรมเรขาคณิต': 'sequence', 'เดซิเบล': 'decibel', 'ดุลสมการเคมี': 'balance', 'ลอการิทึม': 'log', 'โมล': 'mole', 'โมเมนตัม': 'momentum' };
  ok('P4 หน้าใหม่ 9 หน้า: กล่องเครื่องคำนวณ สคริปต์ p4 FAQ ≥ 3 ตรง JSON-LD อยู่ใน sitemap และมีลิงก์จากหน้าอื่น', () => {
    const sitemap = fs.readFileSync(fileFor(live, '').replace(/index\.html$/, 'sitemap.xml'), 'utf8');
    const all = {};
    for (const slug of Object.keys(NEW)) {
      const h = fs.readFileSync(fileFor(live, slug), 'utf8');
      assert.ok(h.includes('data-p4="' + NEW[slug] + '"'), slug + ' ไม่มีกล่อง');
      assert.ok(/p4-tools\.js/.test(h) && /p4-ui\.js/.test(h), slug + ' ไม่โหลดสคริปต์');
      const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
      const fp = ld.find(x => x['@type'] === 'FAQPage') || ld.flatMap(x => x['@graph'] || []).find(x => x['@type'] === 'FAQPage');
      assert.ok(fp && fp.mainEntity.length >= 3, slug + ' JSON-LD FAQ');
      for (const q of fp.mainEntity) assert.ok(h.includes('<h3>' + q.name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;') + '</h3>'), slug + ' FAQ บนหน้าไม่ตรง JSON-LD: ' + q.name);
      assert.ok(sitemap.includes(encodeURI('/' + slug + '/')) || sitemap.includes('/' + slug + '/'), slug + ' ไม่อยู่ใน sitemap');
    }
    for (const f of fs.readdirSync(live, { withFileTypes: true })) {
      if (!f.isDirectory()) continue; const p = live + '/' + f.name + '/index.html'; if (!fs.existsSync(p) || NEW[f.name]) continue;
      const h = fs.readFileSync(p, 'utf8'); for (const slug of Object.keys(NEW)) if (h.includes('href="/' + slug + '/"')) all[slug] = (all[slug] || 0) + 1;
    }
    for (const slug of Object.keys(NEW)) assert.ok(all[slug] >= 1, slug + ' ไม่มีลิงก์จากหน้าเดิม');
  });
};
