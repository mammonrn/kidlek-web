/* SciCraft formula tools: a line-by-line JavaScript port of the Dart sources
 * (sig_format.dart, formulas.dart, chem.dart, cx_bases.dart, constants.dart).
 * Pure logic, no DOM. Every result is computed; nothing is looked up in a table of answers.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SciTools = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MINUS = '−';

  // ---------------------------------------------------------------------------
  // Number formatting (sig_format.dart and the helpers at the top of formulas.dart)
  // ---------------------------------------------------------------------------

  function trimZeros(value) {
    if (value.indexOf('.') < 0) return value;
    return value.replace(/0+$/, '').replace(/\.$/, '');
  }

  function formatSig6(x) {
    if (!isFinite(x)) return String(x).replace('-', MINUS);
    if (x === 0) return '0';

    const negative = x < 0;
    const absolute = Math.abs(x);
    let result;

    if (absolute < 1e15 && absolute === Math.trunc(absolute)) {
      result = absolute.toFixed(0);
    } else if (absolute >= 1e12 || absolute < 1e-6) {
      const parts = absolute.toExponential(5).split('e');
      const mantissa = trimZeros(parts[0]);
      const exponent = parseInt(parts[1], 10);
      result = mantissa + '×10^' + (exponent < 0 ? MINUS + (-exponent) : String(exponent));
    } else {
      const parts = absolute.toExponential(5).split('e');
      const exponent = parseInt(parts[1], 10);
      const digits = parts[0].replace('.', '');
      const decimalPosition = exponent + 1;

      if (decimalPosition <= 0) {
        result = '0.' + '0'.repeat(-decimalPosition) + digits;
      } else if (decimalPosition >= digits.length) {
        result = digits + '0'.repeat(decimalPosition - digits.length);
      } else {
        result = digits.substring(0, decimalPosition) + '.' + digits.substring(decimalPosition);
      }
      result = trimZeros(result);
    }

    return negative ? MINUS + result : result;
  }

  const fmt = formatSig6;

  function fmtFixed(x, places) {
    if (!isFinite(x)) return String(x).replace('-', MINUS);
    const result = trimZeros(Math.abs(x).toFixed(places));
    if (parseFloat(result) === 0) return '0';
    return x < 0 ? MINUS + result : result;
  }

  /** Percent with exactly 2 decimals, zeros kept (40.10, 100.00). */
  function fmtPct(x) {
    if (!isFinite(x)) return String(x).replace('-', MINUS);
    const result = Math.abs(x).toFixed(2);
    if (parseFloat(result) === 0) return '0.00';
    return x < 0 ? MINUS + result : result;
  }

  function fmtAngle(x) {
    return fmtFixed(x, 4);
  }

  function agrees(a, b) {
    if (!isFinite(a) || !isFinite(b)) return false;
    return Math.abs(a - b) <= 1e-6 * Math.max(1.0, Math.max(Math.abs(a), Math.abs(b)));
  }

  /** x with the float noise of a trig result removed (cos 90 deg = 6.1e-17 becomes 0). */
  function clean(x, scale) {
    return Math.abs(x) <= 1e-12 * Math.abs(scale) ? 0 : x;
  }

  function fmtComplex(re, im) {
    const scale = Math.max(Math.abs(re), Math.abs(im));
    re = clean(re, scale);
    im = clean(im, scale);
    return fmt(re) + ' ' + (im < 0 ? MINUS : '+') + ' ' + fmt(Math.abs(im)) + 'i';
  }

  /** Dart's double '%': the result is never negative (for a positive divisor). */
  function dartMod(a, b) {
    const result = a % b;
    if (result === 0) return 0;
    if (result < 0) return b < 0 ? result - b : result + b;
    return result;
  }

  /** Dart's double.compareTo (treats -0.0 as smaller than 0.0). */
  function dartCompare(a, b) {
    if (a < b) return -1;
    if (a > b) return 1;
    if (a === 0 && b === 0) {
      const aNegative = 1 / a < 0;
      const bNegative = 1 / b < 0;
      if (aNegative && !bNegative) return -1;
      if (!aNegative && bNegative) return 1;
    }
    return 0;
  }

  // ---------------------------------------------------------------------------
  // Physical constants (constants.dart)
  // ---------------------------------------------------------------------------

  function constant(symbol, th, en, value, unit, exact) {
    return { symbol: symbol, th: th, en: en, value: value, unit: unit, exact: !!exact };
  }

  const CONSTANTS = [
    constant('c', 'ความเร็วแสงในสุญญากาศ', 'Speed of light in vacuum', '299792458', 'm/s', true),
    constant('h', 'ค่าคงที่ของพลังค์', 'Planck constant', '6.62607015E−34', 'J·s', true),
    constant('ħ', 'ค่าคงที่ของพลังค์ลดทอน', 'Reduced Planck constant', '1.054571817E−34', 'J·s'),
    constant('e', 'ประจุมูลฐาน', 'Elementary charge', '1.602176634E−19', 'C', true),
    constant('k_B', 'ค่าคงที่ของโบลต์ซมันน์', 'Boltzmann constant', '1.380649E−23', 'J/K', true),
    constant('N_A', 'เลขอาโวกาโดร', 'Avogadro constant', '6.02214076E23', '1/mol', true),
    constant('R', 'ค่าคงที่ของแก๊ส', 'Molar gas constant', '8.314462618', 'J/(mol·K)', true),
    constant('F', 'ค่าคงที่ฟาราเดย์', 'Faraday constant', '96485.33212', 'C/mol', true),
    constant('G', 'ค่าคงที่โน้มถ่วง', 'Gravitational constant', '6.67430E−11', 'm³/(kg·s²)'),
    constant('g', 'ความเร่งโน้มถ่วงมาตรฐาน', 'Standard gravity', '9.80665', 'm/s²', true),
    constant('m_e', 'มวลอิเล็กตรอน', 'Electron mass', '9.1093837139E−31', 'kg'),
    constant('m_p', 'มวลโปรตอน', 'Proton mass', '1.67262192595E−27', 'kg'),
    constant('m_n', 'มวลนิวตรอน', 'Neutron mass', '1.67492750056E−27', 'kg'),
    constant('u', 'หน่วยมวลอะตอม', 'Atomic mass unit', '1.66053906892E−27', 'kg'),
    constant('ε₀', 'สภาพยอมสัมพัทธ์ของสุญญากาศ', 'Vacuum permittivity', '8.8541878188E−12', 'F/m'),
    constant('μ₀', 'สภาพซึมซาบแม่เหล็กของสุญญากาศ', 'Vacuum permeability', '1.25663706127E−6', 'N/A²'),
    constant('σ', 'ค่าคงที่สเตฟาน–โบลต์ซมันน์', 'Stefan–Boltzmann constant', '5.670374419E−8', 'W/(m²·K⁴)'),
    constant('b', 'ค่าคงที่การกระจัดของวีน', 'Wien displacement constant', '2.897771955E−3', 'm·K'),
    constant('a₀', 'รัศมีโบร์', 'Bohr radius', '5.29177210544E−11', 'm'),
    constant('α', 'ค่าคงที่โครงสร้างละเอียด', 'Fine-structure constant', '7.2973525643E−3', ''),
    constant('R∞', 'ค่าคงที่ริดเบิร์ก', 'Rydberg constant', '10973731.568157', '1/m'),
    constant('μ_B', 'แมกนีตอนของโบร์', 'Bohr magneton', '9.2740100657E−24', 'J/T'),
    constant('atm', 'ความดันบรรยากาศมาตรฐาน', 'Standard atmosphere', '101325', 'Pa', true),
    constant('V_m', 'ปริมาตรโมลาร์ของแก๊สอุดมคติ (273.15 K, 100 kPa)', 'Molar volume of ideal gas (273.15 K, 100 kPa)', '0.022710954', 'm³/mol'),
    constant('eV', 'อิเล็กตรอนโวลต์', 'Electronvolt', '1.602176634E−19', 'J', true),
    constant('AU', 'หน่วยดาราศาสตร์', 'Astronomical unit', '149597870700', 'm', true),
    constant('ly', 'ปีแสง', 'Light-year', '9460730472580800', 'm', true),
    constant('pc', 'พาร์เซก', 'Parsec', '3.0856775814913673E16', 'm'),
    constant('M☉', 'มวลดวงอาทิตย์', 'Solar mass', '1.98847E30', 'kg'),
    constant('M⊕', 'มวลโลก', 'Earth mass', '5.9722E24', 'kg'),
    constant('R⊕', 'รัศมีเฉลี่ยของโลก', 'Earth mean radius', '6371000', 'm'),
    constant('T₀', 'ศูนย์องศาเซลเซียส', 'Zero of Celsius scale', '273.15', 'K', true),
  ];

  function constNum(symbol) {
    for (let i = 0; i < CONSTANTS.length; i++) {
      if (CONSTANTS[i].symbol === symbol) return Number(CONSTANTS[i].value.replace(/−/g, '-'));
    }
    return NaN;
  }

  // ---------------------------------------------------------------------------
  // Atomic weights and the chemical formula parser (chem.dart)
  // ---------------------------------------------------------------------------

  // Tc ไม่มีมวลอะตอมมาตรฐาน ใช้ [98] เลขมวลของไอโซโทปที่อายุยืนที่สุดตาม Royal Society of Chemistry (Poom ตัดสิน 15 Dec 2026 · แอป SciCraft ใช้ 97)
  const NO_STANDARD_WEIGHT = { Tc: true };
  const ATOMIC_WEIGHTS = {
    H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81,
    C: 12.011, N: 14.007, O: 15.999, F: 18.998, Ne: 20.180,
    Na: 22.990, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974,
    S: 32.06, Cl: 35.45, Ar: 39.95, K: 39.098, Ca: 40.078,
    Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938,
    Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38,
    Ga: 69.723, Ge: 72.630, As: 74.922, Se: 78.971, Br: 79.904,
    Kr: 83.798, Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224,
    Nb: 92.906, Mo: 95.95, Tc: 98, Ru: 101.07, Rh: 102.91,
    Pd: 106.42, Ag: 107.87, Cd: 112.41, In: 114.82, Sn: 118.71,
    Sb: 121.76, Te: 127.60, I: 126.90, Xe: 131.29, Cs: 132.91,
    Ba: 137.33, La: 138.91, Ce: 140.12, Pr: 140.91, Nd: 144.24,
    Pm: 145, Sm: 150.36, Eu: 151.96, Gd: 157.25, Tb: 158.93,
    Dy: 162.50, Ho: 164.93, Er: 167.26, Tm: 168.93, Yb: 173.05,
    Lu: 174.97, Hf: 178.49, Ta: 180.95, W: 183.84, Re: 186.21,
    Os: 190.23, Ir: 192.22, Pt: 195.08, Au: 196.97, Hg: 200.59,
    Tl: 204.38, Pb: 207.2, Bi: 208.98, Po: 209, At: 210,
    Rn: 222, Fr: 223, Ra: 226, Ac: 227, Th: 232.04,
    Pa: 231.04, U: 238.03, Np: 237, Pu: 244, Am: 243,
    Cm: 247, Bk: 247, Cf: 251, Es: 252, Fm: 257,
    Md: 258, No: 259, Lr: 266, Rf: 267, Db: 268,
    Sg: 269, Bh: 270, Hs: 277, Mt: 278, Ds: 281,
    Rg: 282, Cn: 285, Nh: 286, Fl: 290, Mc: 290,
    Lv: 293, Ts: 294, Og: 294,
  };

  function hasKey(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  /** Port of the Dart _FormulaParser. Methods return null where Dart returns null. */
  function FormulaParser(source) {
    this.source = source;
    this.pos = 0;
  }

  FormulaParser.prototype.done = function () {
    return this.pos >= this.source.length;
  };

  FormulaParser.prototype.isDigit = function (c) { return c >= '0' && c <= '9'; };
  FormulaParser.prototype.isUpper = function (c) { return c >= 'A' && c <= 'Z'; };
  FormulaParser.prototype.isLower = function (c) { return c >= 'a' && c <= 'z'; };

  FormulaParser.prototype.number = function () {
    const start = this.pos;
    while (!this.done() && this.isDigit(this.source[this.pos])) this.pos++;
    if (start === this.pos) return 1;
    const value = Number(this.source.substring(start, this.pos));
    if (!isFinite(value) || value <= 0) return null;
    return value;
  };

  FormulaParser.prototype.merge = function (into, from, factor) {
    const keys = Object.keys(from);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const value = (hasKey(into, key) ? into[key] : 0) + from[key] * factor;
      if (!isFinite(value)) return false;
      into[key] = value;
    }
    return true;
  };

  FormulaParser.prototype.group = function (closing) {
    const atoms = {};
    let found = false;
    while (!this.done()) {
      const c = this.source[this.pos];
      if (c === ')' || c === ']') {
        if (closing !== c || !found) return null;
        this.pos++;
        return atoms;
      }
      if (c === '.' || c === '·' || c === '*') break;
      if (c === '(' || c === '[') {
        this.pos++;
        const nested = this.group(c === '(' ? ')' : ']');
        if (nested === null) return null;
        const count = this.number();
        if (count === null || !this.merge(atoms, nested, count)) return null;
        found = true;
      } else if (this.isUpper(c)) {
        const start = this.pos++;
        if (!this.done() && this.isLower(this.source[this.pos])) this.pos++;
        const symbol = this.source.substring(start, this.pos);
        if (!hasKey(ATOMIC_WEIGHTS, symbol)) return null;
        const count = this.number();
        if (count === null) return null;
        const value = (hasKey(atoms, symbol) ? atoms[symbol] : 0) + count;
        if (!isFinite(value)) return null;
        atoms[symbol] = value;
        found = true;
      } else {
        return null;
      }
    }
    if (closing !== undefined || !found) return null;
    return atoms;
  };

  FormulaParser.prototype.parse = function () {
    const result = {};
    while (!this.done()) {
      const multiplier = this.number();
      if (multiplier === null) return null;
      const part = this.group(undefined);
      if (part === null || !this.merge(result, part, multiplier)) return null;
      if (this.done()) break;
      const c = this.source[this.pos];
      if (c !== '.' && c !== '·' && c !== '*') return null;
      this.pos++;
      if (this.done()) return null;
    }
    return Object.keys(result).length === 0 ? null : result;
  };

  /** {element: count} in insertion order, or null when the formula is invalid. */
  function countAtoms(formula) {
    const subscripts = '₀₁₂₃₄₅₆₇₈₉';
    let normalized = '';
    for (const character of String(formula)) {
      if (/\s/.test(character)) continue;
      const index = subscripts.indexOf(character);
      normalized += index >= 0 ? String(index) : character;
    }
    return new FormulaParser(normalized).parse();
  }

  function molarMass(formula) {
    const atoms = countAtoms(formula);
    if (atoms === null) return null;
    let total = 0.0;
    Object.keys(atoms).forEach(function (symbol) {
      total += atoms[symbol] * ATOMIC_WEIGHTS[symbol];
    });
    return isFinite(total) && total > 0 ? total : null;
  }

  // 15 Dec 2026 (P1): มวลอะตอมแบบปัดที่โจทย์ในห้องเรียนมักใช้ = ปัดเป็นจำนวนเต็ม ยกเว้น Cl 35.5 และ Cu 63.5
  const TEXTBOOK_EXCEPTIONS = { Cl: 35.5, Cu: 63.5 };
  // 15 Dec 2026: ตารางธาตุในข้อสอบ A-Level เคมี ทปอ. (TCAS69 หน้า 4) ทศนิยม 1 ตำแหน่ง ธาตุในวงเล็บใช้เลขมวล เช่น Tc (98)
  const ALEVEL_WEIGHTS = { H: 1.0, He: 4.0, Li: 6.9, Be: 9.0, B: 10.8, C: 12.0, N: 14.0, O: 16.0, F: 19.0, Ne: 20.2, Na: 23.0, Mg: 24.3, Al: 27.0, Si: 28.1, P: 31.0, S: 32.1, Cl: 35.5, Ar: 40.0, K: 39.1, Ca: 40.1, Sc: 45.0, Ti: 47.9, V: 50.9, Cr: 52.0, Mn: 54.9, Fe: 55.8, Co: 58.9, Ni: 58.7, Cu: 63.5, Zn: 65.4, Ga: 69.7, Ge: 72.6, As: 74.9, Se: 79.0, Br: 79.9, Kr: 83.8, Rb: 85.5, Sr: 87.6, Y: 88.9, Zr: 91.2, Nb: 92.9, Mo: 96.0, Tc: 98, Ru: 101.1, Rh: 102.9, Pd: 106.4, Ag: 107.9, Cd: 112.4, In: 114.8, Sn: 118.7, Sb: 121.8, Te: 127.6, I: 126.9, Xe: 131.3, Cs: 132.9, Ba: 137.3, Hf: 178.5, Ta: 181.0, W: 183.8, Re: 186.2, Os: 190.2, Ir: 192.2, Pt: 195.1, Au: 197.0, Hg: 200.6, Tl: 204.4, Pb: 207.2, Bi: 209.0, Po: 209, At: 210, Rn: 222, Fr: 223, Ra: 226, Rf: 267, Db: 268, Sg: 269, Bh: 270, Hs: 269, Mt: 277, Ds: 281, Rg: 282, Cn: 285, Nh: 286, Fl: 290, Mc: 290, Lv: 293, Ts: 294, Og: 294, La: 138.9, Ce: 140.1, Pr: 140.9, Nd: 144.2, Pm: 145, Sm: 150.4, Eu: 152.0, Gd: 157.3, Tb: 158.9, Dy: 162.5, Ho: 164.9, Er: 167.3, Tm: 168.9, Yb: 173.1, Lu: 175.0, Ac: 227, Th: 232.0, Pa: 231.0, U: 238.0, Np: 237, Pu: 244, Am: 243, Cm: 247, Bk: 247, Cf: 251, Es: 252, Fm: 257, Md: 258, No: 259, Lr: 262 };
  function atomicWeight(symbol, mode) {
    if (mode === 'alevel') return ALEVEL_WEIGHTS[symbol];
    if (mode === 'textbook') return hasKey(TEXTBOOK_EXCEPTIONS, symbol) ? TEXTBOOK_EXCEPTIONS[symbol] : Math.round(ATOMIC_WEIGHTS[symbol]);
    return ATOMIC_WEIGHTS[symbol];
  }
  function molarMassWith(formula, mode) {
    const atoms = countAtoms(formula);
    if (atoms === null) return null;
    let total = 0;
    Object.keys(atoms).forEach(function (s) { total += atoms[s] * atomicWeight(s, mode); });
    return isFinite(total) && total > 0 ? total : null;
  }
  // กรัม ↔ โมล ↔ จำนวนอนุภาค ↔ ลิตรของแก๊สที่ STP (0 °C 1 atm = 22.4 L/mol)
  const AVOGADRO_TEXTBOOK = 6.02e23, STP_LITRES = 22.4; // AVOGADRO (6.02214076e23) ประกาศไว้แล้วด้านล่าง
  function moleConvert(molarMassGmol, value, unit, mode) {
    const M = Number(molarMassGmol), v = Number(value);
    if (!isFinite(M) || M <= 0) return { errTh: 'คำนวณมวลโมเลกุลให้ได้ก่อน' };
    if (!isFinite(v)) return { errTh: 'กรอกปริมาณเป็นตัวเลข' };
    if (v <= 0) return { errTh: 'ปริมาณต้องมากกว่า 0' };
    const NA = mode === 'textbook' || mode === 'alevel' ? AVOGADRO_TEXTBOOK : AVOGADRO;
    let mol;
    if (unit === 'g') mol = v / M;
    else if (unit === 'mol') mol = v;
    else if (unit === 'particles') mol = v / NA;
    else if (unit === 'L') mol = v / STP_LITRES;
    else return { errTh: 'เลือกหน่วยของปริมาณ' };
    return { mol: mol, grams: mol * M, particles: mol * NA, litres: mol * STP_LITRES, NA: NA, M: M, unit: unit, value: v };
  }

  // ---------------------------------------------------------------------------
  // Outcome helpers (OutRow / Outcome in formulas.dart)
  // ---------------------------------------------------------------------------

  function row(th, value, unit, sub) {
    return { th: th, value: value, unit: unit || '', sub: sub === undefined ? null : sub };
  }

  function success(rows, steps) {
    return { rows: rows, errTh: null, steps: steps || [] };
  }

  function fail(th) {
    return { rows: [], errTh: th, steps: [] };
  }

  const ERR_INVALID = 'ค่าที่ได้ไม่เป็นจำนวนจริง';
  const ERR_ZERO = 'หารด้วยศูนย์ไม่ได้';
  const ERR_DISAGREE = 'ค่าที่กรอกขัดกัน';
  const ERR_NUMBERS = 'กรุณากรอกค่าตัวเลขที่ถูกต้อง';
  const ERR_FORMULA = 'กรุณากรอกสูตรเคมีที่ถูกต้อง';

  function has(nums, key) {
    return hasKey(nums, key);
  }

  function valuesOf(nums) {
    return Object.keys(nums).map(function (k) { return nums[k]; });
  }

  function allFinite(list) {
    return list.every(function (x) { return isFinite(x); });
  }

  /** _check: every given value must be finite. */
  function checkFinite(nums) {
    return allFinite(valuesOf(nums)) ? null : fail(ERR_INVALID);
  }

  function needAtLeast(nums, names, k) {
    const count = names.filter(function (n) { return has(nums, n); }).length;
    if (count < k) return fail('กรุณากรอกอย่างน้อย ' + k + ' ค่า');
    return null;
  }

  const FIELD_SYMBOLS = {
    theta: 'θ', lambda: 'λ', h0: 'h₀', sp: 's′', m1: 'm₁', m2: 'm₂', u1: 'u₁', u2: 'u₂',
    a1: 'a₁', b1: 'b₁', a2: 'a₂', b2: 'b₂',
  };

  function fieldSymbol(name) {
    return hasKey(FIELD_SYMBOLS, name) ? FIELD_SYMBOLS[name] : name;
  }

  function required(nums, keys) {
    const missing = keys.filter(function (key) { return !has(nums, key); });
    if (missing.length === 0) return null;
    return fail('กรุณากรอก ' + missing.map(fieldSymbol).join(', '));
  }

  // ---------------------------------------------------------------------------
  // Step helpers
  // ---------------------------------------------------------------------------

  /** What the user typed, trimmed, with '-' shown as the minus sign. */
  function typed(text) {
    return String(text).trim().replace(/^\+/, '').replace(/-/g, MINUS);
  }

  /** Parenthesise a negative operand. */
  function w(text) {
    return text.charAt(0) === MINUS ? '(' + text + ')' : text;
  }

  /** Square of an operand: 5², (1.5)², (−3)². */
  function sq(text) {
    return (/^\d+$/.test(text) ? text : '(' + text + ')') + '²';
  }

  function negate(text) {
    if (text === '0') return '0';
    return text.charAt(0) === MINUS ? text.slice(1) : MINUS + text;
  }

  const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

  function digitsIn(alphabet, n) {
    return String(n).split('').map(function (d) { return alphabet[Number(d)]; }).join('');
  }

  /** The number a shown value stands for ('1.5×10^−7' becomes 1.5e-7). */
  function shownNumber(text) {
    return Number(text.replace(/−/g, '-').replace('×10^', 'e'));
  }

  /** Same number up to binary floating-point noise (−log₁₀(0.001) = 2.9999999999999996 counts as 3). */
  function same(a, b) {
    return a === b || Math.abs(a - b) <= 1e-12 * Math.max(Math.abs(a), Math.abs(b));
  }

  /** '=' when the shown value is exact, '≈' when it was rounded. */
  function equalsSign(shown, exact) {
    return same(shownNumber(shown), exact) ? '=' : '≈';
  }

  /** head = formula = substituted = result unit   (the last '=' becomes '≈' when rounded). */
  function step(head, parts, shown, unit, exact) {
    return head + ' = ' + parts.join(' = ') + ' ' + equalsSign(shown, exact) + ' ' + shown + (unit ? ' ' + unit : '');
  }

  /** Same shape for results that are not a single number (complex numbers, polar form). */
  function stepWith(head, parts, sign, shown) {
    // ไม่เขียนผลซ้ำเมื่อขั้นสุดท้ายเป็นค่าเดียวกับที่แสดงอยู่แล้ว (1 − 1i = 1 − 1i, 1.41421 ∠ 45° ≈ 1.41421 ∠ 45°)
    if (parts.length > 1 && parts[parts.length - 1] === shown) return head + ' = ' + parts.join(' = ');
    return head + ' = ' + parts.join(' = ') + ' ' + sign + ' ' + shown;
  }

  /** Helpers bound to one calculation: ref() gives the typed text of a given input or the shown computed value. */
  function bindInputs(nums, raw) {
    return {
      ref: function (key, computed) {
        if (has(nums, key)) {
          return raw && raw[key] !== undefined && raw[key] !== null ? typed(raw[key]) : fmt(nums[key]);
        }
        return fmt(computed);
      },
      // true when the row only repeats an input (no step is needed for it)
      copied: function (key, shown) {
        return has(nums, key) && fmt(nums[key]) === shown;
      },
    };
  }

  function verification(text) {
    return 'ตรวจสอบ ' + text;
  }

  // ---------------------------------------------------------------------------
  // Field / tool definitions
  // ---------------------------------------------------------------------------

  function field(key, th, en, options) {
    const o = options || {};
    return {
      key: key,
      th: th,
      en: en,
      unit: o.unit || '',
      text: !!o.text,
      initial: o.initial || '',
      optional: !!o.optional,
    };
  }

  function tool(definition) {
    return {
      id: definition.id,
      category: definition.category,
      th: definition.th,
      en: definition.en,
      formulas: definition.formulas,
      noteTh: definition.noteTh || '',
      fields: definition.fields,
      solve: definition.solve,
    };
  }

  // ---------------------------------------------------------------------------
  // Physics: straight-line motion (phy-suvat)
  // ---------------------------------------------------------------------------

  function quadratic(a, b, c) {
    if (a === 0) {
      if (b === 0) return [];
      return [-c / b];
    }
    let d = b * b - 4 * a * c;
    if (!isFinite(d)) return [];
    if (d < 0 && Math.abs(d) <= 1e-12 * Math.max(1.0, b * Math.abs(b))) d = 0;
    if (d < 0) return [];
    const rootOfD = Math.sqrt(d);
    if (rootOfD === 0) return [-b / (2 * a)];
    const q = -0.5 * (b + (b >= 0 ? rootOfD : -rootOfD));
    return [q / a, c / q];
  }

  /** How each branch of the solver derives a value: the formula in symbols and the substituted text. */
  const SUVAT_HOW = {
    vFromUat: { sym: 'u + at', sub: function (r) { return r.u + ' + ' + w(r.a) + ' × ' + w(r.t); } },
    uFromVat: { sym: 'v − at', sub: function (r) { return r.v + ' − ' + w(r.a) + ' × ' + w(r.t); } },
    aFromUvt: { sym: '(v − u)/t', sub: function (r) { return '(' + r.v + ' − ' + w(r.u) + ') ÷ ' + w(r.t); } },
    tFromUva: { sym: '(v − u)/a', sub: function (r) { return '(' + r.v + ' − ' + w(r.u) + ') ÷ ' + w(r.a); } },
    sFromUat: {
      sym: 'ut + ½at²',
      sub: function (r) { return r.u + ' × ' + w(r.t) + ' + ½ × ' + w(r.a) + ' × ' + sq(r.t); },
    },
    uFromSat: {
      sym: '(s − ½at²)/t',
      sub: function (r) { return '(' + r.s + ' − ½ × ' + w(r.a) + ' × ' + sq(r.t) + ') ÷ ' + w(r.t); },
    },
    aFromSut: {
      sym: '2(s − ut)/t²',
      sub: function (r) { return '2 × (' + r.s + ' − ' + w(r.u) + ' × ' + w(r.t) + ') ÷ ' + sq(r.t); },
    },
    tFromSuaLinear: { sym: 's/u', sub: function (r) { return r.s + ' ÷ ' + w(r.u); } },
    tFromSuaQuadratic: {
      sym: '(−u ± √(u² + 2as))/a',
      sub: function (r, vals, entry) {
        const discriminant = vals.u * vals.u + 2 * vals.a * vals.s;
        const plus = (-vals.u + Math.sqrt(Math.max(discriminant, 0))) / vals.a;
        const sign = agrees(plus, entry.value) ? '+' : MINUS;
        return '(−' + w(r.u) + ' ' + sign + ' √(' + sq(r.u) + ' + 2 × ' + w(r.a) + ' × ' + w(r.s) + ')) ÷ ' + w(r.a);
      },
    },
    sFromUvt: { sym: '½(u + v)t', sub: function (r) { return '½ × (' + r.u + ' + ' + w(r.v) + ') × ' + w(r.t); } },
    uFromSvt: { sym: '2s/t − v', sub: function (r) { return '2 × ' + w(r.s) + ' ÷ ' + w(r.t) + ' − ' + w(r.v); } },
    vFromSut: { sym: '2s/t − u', sub: function (r) { return '2 × ' + w(r.s) + ' ÷ ' + w(r.t) + ' − ' + w(r.u); } },
    tFromSuv: { sym: '2s/(u + v)', sub: function (r) { return '2 × ' + w(r.s) + ' ÷ (' + r.u + ' + ' + w(r.v) + ')'; } },
    vFromUas: {
      sym: '±√(u² + 2as)',
      sub: function (r, vals, entry) {
        return (entry.index === 1 ? MINUS : '') + '√(' + sq(r.u) + ' + 2 × ' + w(r.a) + ' × ' + w(r.s) + ')';
      },
    },
    uFromVas: {
      sym: '±√(v² − 2as)',
      sub: function (r, vals, entry) {
        return (entry.index === 1 ? MINUS : '') + '√(' + sq(r.v) + ' − 2 × ' + w(r.a) + ' × ' + w(r.s) + ')';
      },
    },
    aFromUvs: {
      sym: '(v² − u²)/(2s)',
      sub: function (r) { return '(' + sq(r.v) + ' − ' + sq(r.u) + ') ÷ (2 × ' + w(r.s) + ')'; },
    },
    sFromUva: {
      sym: '(v² − u²)/(2a)',
      sub: function (r) { return '(' + sq(r.v) + ' − ' + sq(r.u) + ') ÷ (2 × ' + w(r.a) + ')'; },
    },
  };

  const SUVAT_LABELS = {
    u: ['ความเร็วต้น u', 'm/s'],
    v: ['ความเร็วปลาย v', 'm/s'],
    a: ['ความเร่ง a', 'm/s²'],
    t: ['เวลา t', 's'],
    s: ['ระยะกระจัด s', 'm'],
  };

  function solveSuvat(nums, texts, raw) {
    const error = checkFinite(nums) || needAtLeast(nums, ['u', 'v', 'a', 't', 's'], 3);
    if (error) return error;
    if (has(nums, 't') && nums.t < 0) return fail('กรุณากรอกเวลาที่ไม่เป็นลบ');

    // Every pending state remembers how each computed value was derived (the trail), for the steps.
    const candidates = [];
    const pending = [{ vals: Object.assign({}, nums), trail: [] }];
    let divideByZero = false;
    let loops = 0;

    function branch(base, key, list, how) {
      list.forEach(function (value, index) {
        if (isFinite(value) && (key !== 't' || value >= 0)) {
          const vals = Object.assign({}, base.vals);
          vals[key] = value;
          pending.push({ vals: vals, trail: base.trail.concat([{ key: key, value: value, how: how, index: index }]) });
        }
      });
    }

    function known(value) {
      return value !== undefined;
    }

    while (pending.length > 0 && loops++ < 1000) {
      const x = pending.pop();
      const u = x.vals.u, v = x.vals.v, a = x.vals.a, t = x.vals.t, s = x.vals.s;
      if (known(u) && known(v) && known(a) && known(t) && known(s)) {
        if (t >= 0 &&
            agrees(v, u + a * t) &&
            agrees(s, u * t + 0.5 * a * t * t) &&
            agrees(v * v, u * u + 2 * a * s) &&
            agrees(s, 0.5 * (u + v) * t)) {
          const duplicate = candidates.some(function (c) {
            return agrees(c.vals.t, t) && agrees(c.vals.u, u) && agrees(c.vals.v, v) &&
              agrees(c.vals.a, a) && agrees(c.vals.s, s);
          });
          if (!duplicate) candidates.push(x);
        }
        continue;
      }
      if (known(u) && known(a) && known(t) && !known(v)) {
        branch(x, 'v', [u + a * t], 'vFromUat');
      } else if (known(v) && known(a) && known(t) && !known(u)) {
        branch(x, 'u', [v - a * t], 'uFromVat');
      } else if (known(u) && known(v) && known(t) && !known(a)) {
        if (t === 0) {
          divideByZero = true;
        } else {
          branch(x, 'a', [(v - u) / t], 'aFromUvt');
        }
      } else if (known(u) && known(v) && known(a) && !known(t) && a !== 0) {
        branch(x, 't', [(v - u) / a], 'tFromUva');
      } else if (known(u) && known(a) && known(t) && !known(s)) {
        branch(x, 's', [u * t + 0.5 * a * t * t], 'sFromUat');
      } else if (known(s) && known(a) && known(t) && !known(u)) {
        if (t === 0) {
          divideByZero = true;
        } else {
          branch(x, 'u', [(s - 0.5 * a * t * t) / t], 'uFromSat');
        }
      } else if (known(s) && known(u) && known(t) && !known(a)) {
        if (t === 0) {
          divideByZero = true;
        } else {
          branch(x, 'a', [2 * (s - u * t) / (t * t)], 'aFromSut');
        }
      } else if (known(s) && known(u) && known(a) && !known(t)) {
        branch(x, 't', quadratic(0.5 * a, u, -s), a === 0 ? 'tFromSuaLinear' : 'tFromSuaQuadratic');
      } else if (known(u) && known(v) && known(t) && !known(s)) {
        branch(x, 's', [0.5 * (u + v) * t], 'sFromUvt');
      } else if (known(s) && known(v) && known(t) && !known(u) && t !== 0) {
        branch(x, 'u', [2 * s / t - v], 'uFromSvt');
      } else if (known(s) && known(u) && known(t) && !known(v) && t !== 0) {
        branch(x, 'v', [2 * s / t - u], 'vFromSut');
      } else if (known(s) && known(u) && known(v) && !known(t) && u + v !== 0) {
        branch(x, 't', [2 * s / (u + v)], 'tFromSuv');
      } else if (known(u) && known(a) && known(s) && !known(v)) {
        const square = u * u + 2 * a * s;
        if (square >= 0) {
          const rootOfSquare = Math.sqrt(square);
          branch(x, 'v', [rootOfSquare, -rootOfSquare], 'vFromUas');
        }
      } else if (known(v) && known(a) && known(s) && !known(u)) {
        const square = v * v - 2 * a * s;
        if (square >= 0) {
          const rootOfSquare = Math.sqrt(square);
          branch(x, 'u', [rootOfSquare, -rootOfSquare], 'uFromVas');
        }
      } else if (known(u) && known(v) && known(s) && !known(a) && s !== 0) {
        branch(x, 'a', [(v * v - u * u) / (2 * s)], 'aFromUvs');
      } else if (known(u) && known(v) && known(a) && !known(s) && a !== 0) {
        branch(x, 's', [(v * v - u * u) / (2 * a)], 'sFromUva');
      } else {
        divideByZero = true;
      }
    }

    if (candidates.length === 0) {
      if (divideByZero) return fail(ERR_ZERO);
      return fail(ERR_DISAGREE);
    }
    candidates.sort(function (p, q) { return dartCompare(p.vals.t, q.vals.t); });

    const inputs = bindInputs(nums, raw);
    const rows = [];
    const steps = [];

    // The text of a quantity inside a candidate: typed when given, otherwise the value shown in its row.
    function shownIn(candidate, key) {
      return has(nums, key) ? inputs.ref(key) : fmt(candidate.vals[key]);
    }

    function derivation(candidate, key, symbol, shown, unit) {
      const entry = candidate.trail.filter(function (e) { return e.key === key; })[0];
      const how = SUVAT_HOW[entry.how];
      const r = {};
      Object.keys(SUVAT_LABELS).forEach(function (k) { r[k] = shownIn(candidate, k); });
      return step(symbol, [how.sym, how.sub(r, candidate.vals, entry)], shown, unit, entry.value);
    }

    Object.keys(SUVAT_LABELS).forEach(function (key) {
      const label = SUVAT_LABELS[key];
      const distinct = [];
      candidates.forEach(function (candidate) {
        const value = candidate.vals[key];
        if (!distinct.some(function (other) { return agrees(other, value); })) distinct.push(value);
      });
      distinct.forEach(function (value, i) {
        let suffix = '';
        if (distinct.length > 1) suffix = i === 0 ? '₁' : i === 1 ? '₂' : String(i + 1);
        rows.push(row(label[0] + suffix, fmt(value), label[1]));
        if (has(nums, key)) return;
        const owner = candidates.filter(function (c) { return agrees(c.vals[key], value); })[0];
        steps.push(derivation(owner, key, key + suffix, fmt(value), label[1]));
      });
    });

    if (steps.length === 0) {
      // all five values were given and agree: show the check of v = u + at
      const first = candidates[0];
      steps.push(verification(step('v', ['u + at',
        inputs.ref('u') + ' + ' + w(inputs.ref('a')) + ' × ' + w(inputs.ref('t'))],
        fmt(first.vals.v), 'm/s', first.vals.u + first.vals.a * first.vals.t)));
    }
    return success(rows, steps);
  }

  const phySuvat = tool({
    id: 'phy-suvat',
    category: 'physics',
    th: 'การเคลื่อนที่แนวตรง',
    en: 'Straight-line motion',
    formulas: ['v = u + at', 's = ut + ½at²', 'v² = u² + 2as', 's = ½(u + v)t'],
    noteTh: 'กำหนดทิศทางบวกให้สอดคล้องกัน และเวลาไม่เป็นลบ',
    fields: [
      field('u', 'ความเร็วต้น u', 'Initial velocity u', { unit: 'm/s', optional: true }),
      field('v', 'ความเร็วปลาย v', 'Final velocity v', { unit: 'm/s', optional: true }),
      field('a', 'ความเร่ง a', 'Acceleration a', { unit: 'm/s²', optional: true }),
      field('t', 'เวลา t', 'Time t', { unit: 's', optional: true }),
      field('s', 'ระยะกระจัด s', 'Displacement s', { unit: 'm', optional: true }),
    ],
    solve: solveSuvat,
  });

  // ---------------------------------------------------------------------------
  // Physics: free fall (phy-freefall)
  // ---------------------------------------------------------------------------

  const phyFreefall = tool({
    id: 'phy-freefall',
    category: 'physics',
    th: 'การตกอย่างอิสระ',
    en: 'Free fall',
    formulas: ['h = ½gt²', 'v = gt', 'v² = 2gh'],
    fields: [
      field('g', 'ความเร่งโน้มถ่วง g', 'Gravitational acceleration g', { unit: 'm/s²', initial: '9.81' }),
      field('h', 'ความสูง h', 'Height h', { unit: 'm', optional: true }),
      field('t', 'เวลา t', 'Time t', { unit: 's', optional: true }),
      field('v', 'ความเร็ว v', 'Velocity v', { unit: 'm/s', optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const error = checkFinite(nums) || required(nums, ['g']) || needAtLeast(nums, ['h', 't', 'v'], 1);
      if (error) return error;
      const g = nums.g;
      if (g <= 0 || ['h', 't', 'v'].some(function (k) { return has(nums, k) && nums[k] < 0; })) {
        return fail('กรุณากรอก g ที่เป็นบวกและค่าอื่นที่ไม่เป็นลบ');
      }
      const t = has(nums, 't') ? nums.t : has(nums, 'v') ? nums.v / g : Math.sqrt(2 * nums.h / g);
      const h = 0.5 * g * t * t;
      const v = g * t;
      if (!isFinite(t) || !isFinite(h) || !isFinite(v)) return fail(ERR_INVALID);
      if ((has(nums, 'h') && !agrees(nums.h, h)) || (has(nums, 'v') && !agrees(nums.v, v))) {
        return fail(ERR_DISAGREE);
      }

      const inputs = bindInputs(nums, raw);
      const gS = inputs.ref('g');
      const tS = inputs.ref('t', t);
      const steps = [];
      const hStep = step('h', ['½gt²', '½ × ' + w(gS) + ' × ' + sq(tS)], fmt(h), 'm', h);
      const tStep = has(nums, 'v')
        ? step('t', ['v/g', inputs.ref('v') + ' ÷ ' + w(gS)], fmt(t), 's', t)
        : step('t', ['√(2h/g)', '√(2 × ' + w(inputs.ref('h')) + ' ÷ ' + w(gS) + ')'], fmt(t), 's', t);
      const vStep = step('v', ['gt', w(gS) + ' × ' + w(tS)], fmt(v), 'm/s', v);
      if (!inputs.copied('h', fmt(h))) steps.push(hStep);
      if (!has(nums, 't')) steps.push(tStep);
      if (!inputs.copied('v', fmt(v))) steps.push(vStep);
      if (steps.length === 0) steps.push(verification(vStep));

      return success([
        row('ความสูง h', fmt(h), 'm'),
        row('เวลา t', fmt(t), 's'),
        row('ความเร็ว v', fmt(v), 'm/s'),
      ], steps);
    },
  });

  // ---------------------------------------------------------------------------
  // Physics: projectile (phy-projectile)
  // ---------------------------------------------------------------------------

  const phyProjectile = tool({
    id: 'phy-projectile',
    category: 'physics',
    th: 'การเคลื่อนที่แบบโพรเจกไทล์',
    en: 'Projectile motion',
    formulas: ['x = u cos θ · t', 'y = h₀ + u sin θ · t − ½gt²'],
    fields: [
      field('u', 'ความเร็วต้น u', 'Initial speed u', { unit: 'm/s' }),
      field('theta', 'มุมยิง θ', 'Launch angle θ', { unit: '°' }),
      field('h0', 'ความสูงเริ่มต้น h₀', 'Launch height h₀', { unit: 'm', initial: '0' }),
      field('g', 'ความเร่งโน้มถ่วง g', 'Gravitational acceleration g', { unit: 'm/s²', initial: '9.81' }),
    ],
    solve: function (nums, texts, raw) {
      const error = checkFinite(nums) || required(nums, ['u', 'theta', 'h0', 'g']);
      if (error) return error;
      const u = nums.u, h = nums.h0, g = nums.g;
      if (u < 0 || h < 0 || g <= 0) {
        return fail('กรุณากรอก u และ h₀ ที่ไม่เป็นลบ และ g ที่เป็นบวก');
      }
      const angle = nums.theta * Math.PI / 180;
      const ux = clean(u * Math.cos(angle), u);
      const uy = clean(u * Math.sin(angle), u);
      const t = (uy + Math.sqrt(uy * uy + 2 * g * h)) / g;
      const maxHeight = h + (uy > 0 ? uy * uy / (2 * g) : 0);
      const range = ux * t;
      if (!allFinite([t, maxHeight, range, ux, uy])) return fail(ERR_INVALID);

      const inputs = bindInputs(nums, raw);
      const uS = inputs.ref('u'), thetaS = inputs.ref('theta'), hS = inputs.ref('h0'), gS = inputs.ref('g');
      const uxS = fmt(ux), uyS = fmt(uy), tS = fmt(t);
      const steps = [];
      steps.push(step('t', ['(uᵧ + √(uᵧ² + 2gh₀))/g',
        '(' + uyS + ' + √(' + sq(uyS) + ' + 2 × ' + w(gS) + ' × ' + w(hS) + ')) ÷ ' + w(gS)], tS, 's', t));
      if (uy > 0) {
        steps.push(step('H', ['h₀ + uᵧ²/(2g)', hS + ' + ' + sq(uyS) + ' ÷ (2 × ' + w(gS) + ')'],
          fmt(maxHeight), 'm', maxHeight));
      } else if (!inputs.copied('h0', fmt(maxHeight))) {
        steps.push(step('H', ['h₀', hS], fmt(maxHeight), 'm', maxHeight));
      }
      steps.push(step('R', ['uₓ × t', w(uxS) + ' × ' + w(tS)], fmt(range), 'm', range));
      steps.push(step('uₓ', ['u cos θ', w(uS) + ' × cos(' + thetaS + '°)'], uxS, 'm/s', ux));
      steps.push(step('uᵧ', ['u sin θ', w(uS) + ' × sin(' + thetaS + '°)'], uyS, 'm/s', uy));

      return success([
        row('เวลาที่อยู่ในอากาศ', tS, 's'),
        row('ความสูงสูงสุดเหนือพื้น', fmt(maxHeight), 'm'),
        row('ระยะทางแนวราบ', fmt(range), 'm'),
        row('ความเร็วต้นแนวราบ uₓ', uxS, 'm/s'),
        row('ความเร็วต้นแนวดิ่ง uᵧ', uyS, 'm/s'),
      ], steps);
    },
  });

  // ---------------------------------------------------------------------------
  // Physics: circular motion (phy-circular)
  // ---------------------------------------------------------------------------

  const phyCircular = tool({
    id: 'phy-circular',
    category: 'physics',
    th: 'การเคลื่อนที่แบบวงกลม',
    en: 'Circular motion',
    formulas: ['v = 2πr/T', 'f = 1/T', 'ω = v/r', 'a_c = v²/r', 'F_c = ma_c'],
    fields: [
      field('r', 'รัศมี r', 'Radius r', { unit: 'm' }),
      field('v', 'อัตราเร็ว v', 'Speed v', { unit: 'm/s', optional: true }),
      field('T', 'คาบ T', 'Period T', { unit: 's', optional: true }),
      field('m', 'มวล m', 'Mass m', { unit: 'kg', optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const error = checkFinite(nums) || required(nums, ['r']) || needAtLeast(nums, ['v', 'T'], 1);
      if (error) return error;
      const r = nums.r;
      if (r === 0 || nums.v === 0 || nums.T === 0) return fail(ERR_ZERO);
      if (r < 0 || (has(nums, 'v') && nums.v < 0) || (has(nums, 'T') && nums.T < 0) ||
          (has(nums, 'm') && nums.m < 0)) {
        return fail('กรุณากรอก r, v และ T ที่เป็นบวก และ m ที่ไม่เป็นลบ');
      }
      const v = has(nums, 'v') ? nums.v : 2 * Math.PI * r / nums.T;
      const period = 2 * Math.PI * r / v;
      const f = 1 / period, omega = v / r, ac = v * v / r;
      const force = has(nums, 'm') ? nums.m * ac : null;
      const all = [v, period, f, omega, ac];
      if (force !== null) all.push(force);
      if (!allFinite(all)) return fail(ERR_INVALID);
      if (has(nums, 'T') && !agrees(nums.T, period)) return fail(ERR_DISAGREE);

      const inputs = bindInputs(nums, raw);
      const rS = inputs.ref('r'), vS = inputs.ref('v', v), tS = inputs.ref('T', period);
      const steps = [];
      if (!has(nums, 'v')) {
        steps.push(step('v', ['2πr/T', '2 × π × ' + w(rS) + ' ÷ ' + w(tS)], fmt(v), 'm/s', v));
      }
      if (!inputs.copied('T', fmt(period))) {
        steps.push(step('T', ['2πr/v', '2 × π × ' + w(rS) + ' ÷ ' + w(vS)], fmt(period), 's', period));
      }
      steps.push(step('f', ['1/T', '1 ÷ ' + w(tS)], fmt(f), 'Hz', f));
      steps.push(step('ω', ['v/r', vS + ' ÷ ' + w(rS)], fmt(omega), 'rad/s', omega));
      steps.push(step('a_c', ['v²/r', sq(vS) + ' ÷ ' + w(rS)], fmt(ac), 'm/s²', ac));
      if (force !== null) {
        steps.push(step('F_c', ['ma_c', inputs.ref('m') + ' × ' + w(fmt(ac))], fmt(force), 'N', force));
      }

      const rows = [
        row('อัตราเร็ว v', fmt(v), 'm/s'),
        row('คาบ T', fmt(period), 's'),
        row('ความถี่ f', fmt(f), 'Hz'),
        row('อัตราเร็วเชิงมุม ω', fmt(omega), 'rad/s'),
        row('ความเร่งสู่ศูนย์กลาง a_c', fmt(ac), 'm/s²'),
      ];
      if (force !== null) rows.push(row('แรงสู่ศูนย์กลาง F_c', fmt(force), 'N'));
      return success(rows, steps);
    },
  });

  // ---------------------------------------------------------------------------
  // Physics: energy (phy-energy)
  // ---------------------------------------------------------------------------

  const phyEnergy = tool({
    id: 'phy-energy',
    category: 'physics',
    th: 'พลังงานจลน์และพลังงานศักย์',
    en: 'Kinetic & potential energy',
    formulas: ['Eₖ = ½mv²', 'Eₚ = mgh'],
    fields: [
      field('m', 'มวล m', 'Mass m', { unit: 'kg' }),
      field('v', 'ความเร็ว v', 'Velocity v', { unit: 'm/s', optional: true }),
      field('h', 'ความสูง h', 'Height h', { unit: 'm', optional: true }),
      field('g', 'ความเร่งโน้มถ่วง g', 'Gravitational acceleration g', { unit: 'm/s²', initial: '9.81' }),
    ],
    solve: function (nums, texts, raw) {
      const error = checkFinite(nums) || required(nums, ['m', 'g']) || needAtLeast(nums, ['v', 'h'], 1);
      if (error) return error;
      const m = nums.m, g = nums.g;
      if (m < 0 || g <= 0) return fail('กรุณากรอก m ที่ไม่เป็นลบและ g ที่เป็นบวก');
      const kinetic = has(nums, 'v') ? 0.5 * m * nums.v * nums.v : null;
      const potential = has(nums, 'h') ? m * g * nums.h : null;
      const total = kinetic !== null && potential !== null ? kinetic + potential : null;
      const present = [kinetic, potential, total].filter(function (x) { return x !== null; });
      if (!allFinite(present)) return fail(ERR_INVALID);

      const inputs = bindInputs(nums, raw);
      const mS = inputs.ref('m'), gS = inputs.ref('g');
      const rows = [];
      const steps = [];
      if (kinetic !== null) {
        rows.push(row('พลังงานจลน์', fmt(kinetic), 'J'));
        steps.push(step('Eₖ', ['½mv²', '½ × ' + w(mS) + ' × ' + sq(inputs.ref('v'))], fmt(kinetic), 'J', kinetic));
      }
      if (potential !== null) {
        rows.push(row('พลังงานศักย์', fmt(potential), 'J'));
        steps.push(step('Eₚ', ['mgh', w(mS) + ' × ' + w(gS) + ' × ' + w(inputs.ref('h'))], fmt(potential), 'J', potential));
      }
      if (total !== null) {
        rows.push(row('พลังงานรวม', fmt(total), 'J'));
        steps.push(step('E', ['Eₖ + Eₚ', fmt(kinetic) + ' + ' + w(fmt(potential))], fmt(total), 'J', total));
      }
      return success(rows, steps);
    },
  });

  // ---------------------------------------------------------------------------
  // Physics: work and power (phy-work)
  // ---------------------------------------------------------------------------

  const phyWork = tool({
    id: 'phy-work',
    category: 'physics',
    th: 'งานและกำลัง',
    en: 'Work & power',
    formulas: ['W = Fs cos θ', 'P = W/t'],
    fields: [
      field('F', 'แรง F', 'Force F', { unit: 'N' }),
      field('s', 'ระยะกระจัด s', 'Displacement s', { unit: 'm' }),
      field('theta', 'มุม θ', 'Angle θ', { unit: '°', initial: '0' }),
      field('t', 'เวลา t', 'Time t', { unit: 's', optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const error = checkFinite(nums) || required(nums, ['F', 's', 'theta']);
      if (error) return error;
      if (nums.t === 0) return fail(ERR_ZERO);
      if (has(nums, 't') && nums.t < 0) return fail('กรุณากรอกเวลาที่เป็นบวก');
      const work = nums.F * nums.s * clean(Math.cos(nums.theta * Math.PI / 180), 1);
      const power = has(nums, 't') ? work / nums.t : null;
      if (!isFinite(work) || (power !== null && !isFinite(power))) return fail(ERR_INVALID);

      const inputs = bindInputs(nums, raw);
      const rows = [row('งาน W', fmt(work), 'J')];
      const steps = [step('W', ['Fs cos θ',
        w(inputs.ref('F')) + ' × ' + w(inputs.ref('s')) + ' × cos(' + inputs.ref('theta') + '°)'],
        fmt(work), 'J', work)];
      if (power !== null) {
        rows.push(row('กำลัง P', fmt(power), 'W'));
        steps.push(step('P', ['W/t', w(fmt(work)) + ' ÷ ' + w(inputs.ref('t'))], fmt(power), 'W', power));
      }
      return success(rows, steps);
    },
  });

  // ---------------------------------------------------------------------------
  // Physics: momentum and collisions (phy-momentum)
  // ---------------------------------------------------------------------------

  const phyMomentum = tool({
    id: 'phy-momentum',
    category: 'physics',
    th: 'โมเมนตัมและการชน',
    en: 'Momentum & collisions',
    formulas: ['p = mu', 'v = (m₁u₁ + m₂u₂)/(m₁ + m₂)'],
    noteTh: 'กำหนดเครื่องหมายความเร็วตามทิศทาง',
    fields: [
      field('m1', 'มวล m₁', 'Mass m₁', { unit: 'kg' }),
      field('u1', 'ความเร็วต้น u₁', 'Initial velocity u₁', { unit: 'm/s' }),
      field('m2', 'มวล m₂', 'Mass m₂', { unit: 'kg' }),
      field('u2', 'ความเร็วต้น u₂', 'Initial velocity u₂', { unit: 'm/s' }),
    ],
    solve: function (nums, texts, raw) {
      const error = checkFinite(nums) || required(nums, ['m1', 'u1', 'm2', 'u2']);
      if (error) return error;
      const m1 = nums.m1, m2 = nums.m2, u1 = nums.u1, u2 = nums.u2;
      if (m1 < 0 || m2 < 0) return fail('กรุณากรอกมวลที่ไม่เป็นลบ');
      const mass = m1 + m2;
      if (mass === 0) return fail(ERR_ZERO);
      const p1 = m1 * u1, p2 = m2 * u2, p = p1 + p2;
      const v = p / mass;
      const v1 = ((m1 - m2) * u1 + 2 * m2 * u2) / mass;
      const v2 = ((m2 - m1) * u2 + 2 * m1 * u1) / mass;
      const lost = 0.5 * m1 * m2 / mass * (u1 - u2) * (u1 - u2);
      if (!allFinite([p1, p2, p, v, v1, v2, lost])) return fail(ERR_INVALID);

      const inputs = bindInputs(nums, raw);
      const M1 = w(inputs.ref('m1')), M2 = w(inputs.ref('m2'));
      const U1 = w(inputs.ref('u1')), U2 = w(inputs.ref('u2'));
      const sum = M1 + ' + ' + M2;
      const steps = [
        step('p₁', ['m₁u₁', M1 + ' × ' + U1], fmt(p1), 'kg·m/s', p1),
        step('p₂', ['m₂u₂', M2 + ' × ' + U2], fmt(p2), 'kg·m/s', p2),
        step('p', ['p₁ + p₂', fmt(p1) + ' + ' + w(fmt(p2))], fmt(p), 'kg·m/s', p),
        step('v', ['(m₁u₁ + m₂u₂)/(m₁ + m₂)',
          '(' + M1 + ' × ' + U1 + ' + ' + M2 + ' × ' + U2 + ') ÷ (' + sum + ')'], fmt(v), 'm/s', v),
        step('v₁′', ['((m₁ − m₂)u₁ + 2m₂u₂)/(m₁ + m₂)',
          '((' + M1 + ' − ' + M2 + ') × ' + U1 + ' + 2 × ' + M2 + ' × ' + U2 + ') ÷ (' + sum + ')'],
          fmt(v1), 'm/s', v1),
        step('v₂′', ['((m₂ − m₁)u₂ + 2m₁u₁)/(m₁ + m₂)',
          '((' + M2 + ' − ' + M1 + ') × ' + U2 + ' + 2 × ' + M1 + ' × ' + U1 + ') ÷ (' + sum + ')'],
          fmt(v2), 'm/s', v2),
        step('ΔEₖ', ['½ × m₁m₂/(m₁ + m₂) × (u₁ − u₂)²',
          '½ × ' + M1 + ' × ' + M2 + ' ÷ (' + sum + ') × (' + U1 + ' − ' + U2 + ')²'], fmt(lost), 'J', lost),
      ];

      return success([
        row('โมเมนตัม p₁', fmt(p1), 'kg·m/s'),
        row('โมเมนตัม p₂', fmt(p2), 'kg·m/s'),
        row('โมเมนตัมรวม', fmt(p), 'kg·m/s'),
        row('ความเร็วร่วมหลังชนไม่ยืดหยุ่น', fmt(v), 'm/s'),
        row('ความเร็ว v₁′ หลังชนยืดหยุ่น', fmt(v1), 'm/s'),
        row('ความเร็ว v₂′ หลังชนยืดหยุ่น', fmt(v2), 'm/s'),
        row('พลังงานจลน์ที่สูญเสียในการชนไม่ยืดหยุ่น', fmt(lost), 'J'),
      ], steps);
    },
  });

  // ---------------------------------------------------------------------------
  // Physics: waves (phy-wave)
  // ---------------------------------------------------------------------------

  const phyWave = tool({
    id: 'phy-wave',
    category: 'physics',
    th: 'คลื่น',
    en: 'Waves',
    formulas: ['v = fλ', 'T = 1/f'],
    fields: [
      field('v', 'อัตราเร็วคลื่น v', 'Wave speed v', { unit: 'm/s', optional: true }),
      field('f', 'ความถี่ f', 'Frequency f', { unit: 'Hz', optional: true }),
      field('lambda', 'ความยาวคลื่น λ', 'Wavelength λ', { unit: 'm', optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const error = checkFinite(nums) || needAtLeast(nums, ['v', 'f', 'lambda'], 2);
      if (error) return error;
      if (valuesOf(nums).some(function (x) { return x === 0; })) return fail(ERR_ZERO);
      if (valuesOf(nums).some(function (x) { return x < 0; })) return fail('กรุณากรอกค่าที่เป็นบวก');
      const v = has(nums, 'v') ? nums.v : nums.f * nums.lambda;
      const f = has(nums, 'f') ? nums.f : v / nums.lambda;
      const wavelength = has(nums, 'lambda') ? nums.lambda : v / f;
      const period = 1 / f;
      if (!allFinite([v, f, wavelength, period])) return fail(ERR_INVALID);
      if (!agrees(v, f * wavelength)) return fail(ERR_DISAGREE);

      const inputs = bindInputs(nums, raw);
      const vS = inputs.ref('v', v), fS = inputs.ref('f', f), lS = inputs.ref('lambda', wavelength);
      const steps = [];
      if (!inputs.copied('v', fmt(v))) steps.push(step('v', ['f × λ', w(fS) + ' × ' + w(lS)], fmt(v), 'm/s', v));
      if (!inputs.copied('f', fmt(f))) steps.push(step('f', ['v/λ', vS + ' ÷ ' + w(lS)], fmt(f), 'Hz', f));
      if (!inputs.copied('lambda', fmt(wavelength))) {
        steps.push(step('λ', ['v/f', vS + ' ÷ ' + w(fS)], fmt(wavelength), 'm', wavelength));
      }
      steps.push(step('T', ['1/f', '1 ÷ ' + w(fS)], fmt(period), 's', period));

      return success([
        row('อัตราเร็วคลื่น v', fmt(v), 'm/s'),
        row('ความถี่ f', fmt(f), 'Hz'),
        row('ความยาวคลื่น λ', fmt(wavelength), 'm'),
        row('คาบ T', fmt(period), 's'),
      ], steps);
    },
  });

  // ---------------------------------------------------------------------------
  // Physics: lenses and mirrors (phy-lens)
  // ---------------------------------------------------------------------------

  const phyLens = tool({
    id: 'phy-lens',
    category: 'physics',
    th: 'เลนส์และกระจก',
    en: 'Lenses & mirrors',
    formulas: ['1/f = 1/s + 1/s′', 'm = −s′/s'],
    noteTh: 'ระยะภาพจริงเป็นบวก ภาพเสมือนเป็นลบ เลนส์เว้าและกระจกนูนมี f เป็นลบ',
    fields: [
      field('f', 'ระยะโฟกัส f', 'Focal length f', { unit: 'cm', optional: true }),
      field('s', 'ระยะวัตถุ s', 'Object distance s', { unit: 'cm', optional: true }),
      field('sp', 'ระยะภาพ s′', 'Image distance s′', { unit: 'cm', optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const error = checkFinite(nums) || needAtLeast(nums, ['f', 's', 'sp'], 2);
      if (error) return error;
      if (['f', 's', 'sp'].some(function (k) { return nums[k] === 0; })) return fail(ERR_ZERO);
      let f, s, sp;
      let computedKey = null;
      if (!has(nums, 'f')) {
        s = nums.s;
        sp = nums.sp;
        const denominator = 1 / s + 1 / sp;
        if (denominator === 0) return fail(ERR_ZERO);
        f = 1 / denominator;
        computedKey = 'f';
      } else if (!has(nums, 's')) {
        f = nums.f;
        sp = nums.sp;
        const denominator = 1 / f - 1 / sp;
        if (denominator === 0) return fail(ERR_ZERO);
        s = 1 / denominator;
        computedKey = 's';
      } else if (!has(nums, 'sp')) {
        f = nums.f;
        s = nums.s;
        const denominator = 1 / f - 1 / s;
        if (denominator === 0) return fail(ERR_ZERO);
        sp = 1 / denominator;
        computedKey = 'sp';
      } else {
        f = nums.f;
        s = nums.s;
        sp = nums.sp;
        if (!agrees(1 / f, 1 / s + 1 / sp)) return fail(ERR_DISAGREE);
      }
      const magnification = -sp / s;
      if (!allFinite([f, s, sp, magnification])) return fail(ERR_INVALID);

      const inputs = bindInputs(nums, raw);
      const fS = w(inputs.ref('f', f)), sS = w(inputs.ref('s', s)), spS = w(inputs.ref('sp', sp));
      const steps = [];
      if (computedKey === 'f') {
        steps.push(step('f', ['1/(1/s + 1/s′)', '1 ÷ (1 ÷ ' + sS + ' + 1 ÷ ' + spS + ')'], fmt(f), 'cm', f));
      } else if (computedKey === 's') {
        steps.push(step('s', ['1/(1/f − 1/s′)', '1 ÷ (1 ÷ ' + fS + ' − 1 ÷ ' + spS + ')'], fmt(s), 'cm', s));
      } else if (computedKey === 'sp') {
        steps.push(step('s′', ['1/(1/f − 1/s)', '1 ÷ (1 ÷ ' + fS + ' − 1 ÷ ' + sS + ')'], fmt(sp), 'cm', sp));
      }
      steps.push(step('m', ['−s′/s', '−' + spS + ' ÷ ' + sS], fmt(magnification), '', magnification));

      const imageType = sp > 0 ? 'ภาพจริง' : 'ภาพเสมือน';
      const orientation = magnification < 0 ? 'หัวกลับ' : 'หัวตั้ง';
      steps.push('s′ = ' + fmt(sp) + (sp > 0 ? ' > 0' : ' ≤ 0') + ' ดังนั้น ชนิดภาพ = ' + imageType);
      steps.push('m = ' + fmt(magnification) + (magnification < 0 ? ' < 0' : ' ≥ 0') +
        ' ดังนั้น การวางตัวของภาพ = ' + orientation);

      return success([
        row('ระยะโฟกัส f', fmt(f), 'cm'),
        row('ระยะวัตถุ s', fmt(s), 'cm'),
        row('ระยะภาพ s′', fmt(sp), 'cm'),
        row('กำลังขยาย m', fmt(magnification)),
        row('ชนิดภาพ', imageType),
        row('การวางตัวของภาพ', orientation),
      ], steps);
    },
  });

  // ---------------------------------------------------------------------------
  // Chemistry (chem.dart)
  // ---------------------------------------------------------------------------

  const AVOGADRO = 6.02214076e23;
  const AVOGADRO_TEXT = '6.02214076×10^23';
  const GAS_R = 0.082057366;

  function textOf(texts, key) {
    return texts[key] === undefined ? '' : texts[key];
  }

  /** _rows: rows from (th, value, unit) triples; a unit that starts with '%' is shown as a percent. */
  function chemRows(list) {
    if (list.some(function (item) { return !isFinite(item[1]); })) return null;
    return list.map(function (item) {
      return row(item[0], item[2].indexOf('%') === 0 ? fmtPct(item[1]) : fmt(item[1]), item[2]);
    });
  }

  const chemMolar = tool({
    id: 'chem-molar',
    category: 'chemistry',
    th: 'มวลโมเลกุล',
    en: 'Molar mass',
    formulas: ['M = Σ (n × Ar)'],
    fields: [field('formula', 'สูตรเคมี', 'Chemical formula', { text: true })],
    solve: function (nums, texts) {
      const atoms = countAtoms(textOf(texts, 'formula'));
      if (atoms === null) return fail(ERR_FORMULA);
      const symbols = Object.keys(atoms);
      let mass = 0.0;
      symbols.forEach(function (symbol) { mass += atoms[symbol] * ATOMIC_WEIGHTS[symbol]; });
      if (!isFinite(mass) || mass <= 0) return fail(ERR_INVALID);
      const rows = [row('มวลโมเลกุล M', fmt(mass), 'g/mol')];
      const steps = [];
      const contributions = [];
      for (let i = 0; i < symbols.length; i++) {
        const symbol = symbols[i];
        const contribution = atoms[symbol] * ATOMIC_WEIGHTS[symbol];
        const percent = contribution / mass * 100;
        if (!isFinite(contribution) || !isFinite(percent)) return fail(ERR_INVALID);
        const value = fmt(atoms[symbol]) + ' × ' + (NO_STANDARD_WEIGHT[symbol] ? '[' + fmt(ATOMIC_WEIGHTS[symbol]) + ']' : fmt(ATOMIC_WEIGHTS[symbol])) + ' = ' + fmt(contribution) + ' g/mol';
        rows.push(row('ธาตุ ' + symbol, value, '', fmtPct(percent) + '%'));
        steps.push(symbol + ': ' + value);
        contributions.push(fmt(contribution));
      }
      steps.push(contributions.length === 1
        ? 'M = ' + fmt(mass) + ' g/mol'
        : 'M = ' + contributions.join(' + ') + ' ' + equalsSign(fmt(mass), mass) + ' ' + fmt(mass) + ' g/mol');
      symbols.forEach(function (symbol) { if (NO_STANDARD_WEIGHT[symbol]) steps.push(symbol + ' ไม่มีมวลอะตอมมาตรฐาน ใช้ [98] ซึ่งเป็นเลขมวลของไอโซโทปที่อายุยืนที่สุด ตาม Royal Society of Chemistry'); });
      return success(rows, steps);
    },
  });

  const chemMole = tool({
    id: 'chem-mole',
    category: 'chemistry',
    th: 'โมล มวล และจำนวนอนุภาค',
    en: 'Moles, mass & particles',
    formulas: ['n = m/M', 'N = nNₐ', 'V = 22.4n'],
    fields: [
      field('formula', 'สูตรเคมี', 'Chemical formula', { text: true }),
      field('mass', 'มวล', 'Mass', { unit: 'g', optional: true }),
      field('n', 'จำนวนสาร n', 'Amount n', { unit: 'mol', optional: true }),
      field('particles', 'จำนวนอนุภาค N', 'Particles N', { optional: true }),
      field('volume', 'ปริมาตรแก๊สที่ภาวะมาตรฐาน', 'Gas volume at STP', { unit: 'L', optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const mass = molarMass(textOf(texts, 'formula'));
      if (mass === null) return fail(ERR_FORMULA);
      const missing = needAtLeast(nums, ['mass', 'n', 'particles', 'volume'], 1);
      if (missing) return missing;
      if (!allFinite(valuesOf(nums)) || valuesOf(nums).some(function (v) { return v < 0; })) return fail(ERR_NUMBERS);
      const candidates = [];
      if (has(nums, 'mass')) candidates.push(nums.mass / mass);
      if (has(nums, 'n')) candidates.push(nums.n);
      if (has(nums, 'particles')) candidates.push(nums.particles / AVOGADRO);
      if (has(nums, 'volume')) candidates.push(nums.volume / 22.4);
      const n = candidates[0];
      if (candidates.some(function (v) { return !isFinite(v); })) return fail(ERR_INVALID);
      if (candidates.some(function (v) { return !agrees(v, n); })) return fail(ERR_DISAGREE);
      const rows = chemRows([
        ['มวล', n * mass, 'g'],
        ['จำนวนสาร n', n, 'mol'],
        ['จำนวนอนุภาค N', n * AVOGADRO, ''],
        ['ปริมาตรแก๊สที่ภาวะมาตรฐาน', n * 22.4, 'L'],
      ]);
      if (rows === null) return fail(ERR_INVALID);

      const inputs = bindInputs(nums, raw);
      const mS = fmt(mass);
      const nS = inputs.ref('n', n);
      const steps = [];
      if (!inputs.copied('mass', rows[0].value)) {
        steps.push(step('m', ['nM', nS + ' × ' + mS], rows[0].value, 'g', n * mass));
      }
      if (!inputs.copied('n', rows[1].value)) {
        if (has(nums, 'mass')) {
          steps.push(step('n', ['m/M', inputs.ref('mass') + ' ÷ ' + mS], rows[1].value, 'mol', n));
        } else if (has(nums, 'particles')) {
          steps.push(step('n', ['N/Nₐ', inputs.ref('particles') + ' ÷ ' + AVOGADRO_TEXT], rows[1].value, 'mol', n));
        } else {
          steps.push(step('n', ['V/22.4', inputs.ref('volume') + ' ÷ 22.4'], rows[1].value, 'mol', n));
        }
      }
      if (!inputs.copied('particles', rows[2].value)) {
        steps.push(step('N', ['nNₐ', nS + ' × ' + AVOGADRO_TEXT], rows[2].value, '', n * AVOGADRO));
      }
      if (!inputs.copied('volume', rows[3].value)) {
        steps.push(step('V', ['22.4n', '22.4 × ' + nS], rows[3].value, 'L', n * 22.4));
      }
      if (steps.length === 0) {
        steps.push(verification(step('V', ['22.4n', '22.4 × ' + nS], rows[3].value, 'L', n * 22.4)));
      }
      return success(rows, steps);
    },
  });

  const chemConc = tool({
    id: 'chem-conc',
    category: 'chemistry',
    th: 'ความเข้มข้นของสารละลาย',
    en: 'Solution concentration',
    formulas: ['n = m/M', 'C = n/V', '% w/v = 100m/V'],
    fields: [
      field('formula', 'สูตรเคมีของตัวละลาย', 'Solute formula', { text: true }),
      field('mass', 'มวลตัวละลาย', 'Solute mass', { unit: 'g' }),
      field('volume', 'ปริมาตรสารละลาย', 'Solution volume', { unit: 'mL' }),
    ],
    solve: function (nums, texts, raw) {
      const mass = molarMass(textOf(texts, 'formula'));
      if (mass === null) return fail(ERR_FORMULA);
      if (!has(nums, 'mass') || !has(nums, 'volume')) return fail('กรุณากรอกมวลและปริมาตร');
      if (!allFinite(valuesOf(nums)) || nums.mass < 0 || nums.volume < 0) return fail(ERR_NUMBERS);
      if (nums.volume === 0) return fail(ERR_ZERO);
      const n = nums.mass / mass;
      const molarity = n / (nums.volume / 1000);
      const percent = nums.mass / nums.volume * 100;
      const rows = chemRows([
        ['จำนวนสาร n', n, 'mol'],
        ['ความเข้มข้น', molarity, 'mol/L'],
        ['ร้อยละมวลต่อปริมาตร', percent, '% w/v'],
      ]);
      if (rows === null) return fail(ERR_INVALID);

      const inputs = bindInputs(nums, raw);
      const massS = w(inputs.ref('mass')), volumeS = w(inputs.ref('volume'));
      const steps = [
        step('n', ['m/M', massS + ' ÷ ' + fmt(mass)], rows[0].value, 'mol', n),
        step('C', ['n/V', rows[0].value + ' ÷ (' + volumeS + ' ÷ 1000)'], rows[1].value, 'mol/L', molarity),
        step('% w/v', ['100m/V', '100 × ' + massS + ' ÷ ' + volumeS], rows[2].value, '% w/v', percent),
      ];
      return success(rows, steps);
    },
  });

  // Dilution: C1V1 = C2V2 (_productEquation of chem.dart)
  const DILUTION_KEYS = ['c1', 'v1', 'c2', 'v2'];
  const DILUTION_SYMBOLS = ['C₁', 'V₁', 'C₂', 'V₂'];
  const DILUTION_LABELS = ['ความเข้มข้นต้น C₁', 'ปริมาตรต้น V₁', 'ความเข้มข้นสุดท้าย C₂', 'ปริมาตรสุดท้าย V₂'];

  const chemDilution = tool({
    id: 'chem-dilution',
    category: 'chemistry',
    th: 'การเจือจาง',
    en: 'Dilution',
    formulas: ['C₁V₁ = C₂V₂'],
    noteTh: 'ใช้หน่วยเดียวกันสำหรับความเข้มข้นทั้งสองและปริมาตรทั้งสอง',
    fields: [
      field('c1', 'ความเข้มข้นต้น C₁', 'Initial concentration C₁', { optional: true }),
      field('v1', 'ปริมาตรต้น V₁', 'Initial volume V₁', { optional: true }),
      field('c2', 'ความเข้มข้นสุดท้าย C₂', 'Final concentration C₂', { optional: true }),
      field('v2', 'ปริมาตรสุดท้าย V₂', 'Final volume V₂', { optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const keys = DILUTION_KEYS;
      const missing = needAtLeast(nums, keys, 3);
      if (missing) return missing;
      if (!allFinite(valuesOf(nums)) || keys.some(function (k) { return has(nums, k) && nums[k] < 0; })) {
        return fail(ERR_NUMBERS);
      }
      const known = {};
      keys.forEach(function (k) { if (has(nums, k)) known[k] = nums[k]; });
      const absent = keys.filter(function (k) { return !has(known, k); });
      let absentIndex = -1;
      if (absent.length > 0) {
        absentIndex = keys.indexOf(absent[0]);
        const numerator = absentIndex < 2 ? known[keys[2]] * known[keys[3]] : known[keys[0]] * known[keys[1]];
        const divisor = known[keys[absentIndex % 2 === 0 ? absentIndex + 1 : absentIndex - 1]];
        if (divisor === 0) return fail(ERR_ZERO);
        known[absent[0]] = numerator / divisor;
      }
      const left = known[keys[0]] * known[keys[1]];
      const right = known[keys[2]] * known[keys[3]];
      if (!isFinite(left) || !isFinite(right)) return fail(ERR_INVALID);
      if (!agrees(left, right)) return fail(ERR_DISAGREE);
      const rows = chemRows(keys.map(function (k, i) { return [DILUTION_LABELS[i], known[k], '']; }));
      if (rows === null) return fail(ERR_INVALID);

      // C1V1 = C2V2 solved for the unknown (or, when all four are given, for V2 as a check)
      const inputs = bindInputs(nums, raw);
      const target = absentIndex >= 0 ? absentIndex : 3;
      const first = target < 2 ? 2 : 0;
      const divisorIndex = target % 2 === 0 ? target + 1 : target - 1;
      const shown = function (i) { return w(inputs.ref(keys[i], known[keys[i]])); };
      const text = step(DILUTION_SYMBOLS[target],
        [DILUTION_SYMBOLS[first] + DILUTION_SYMBOLS[first + 1] + '/' + DILUTION_SYMBOLS[divisorIndex],
          shown(first) + ' × ' + shown(first + 1) + ' ÷ ' + shown(divisorIndex)],
        rows[target].value, '', (known[keys[first]] * known[keys[first + 1]]) / known[keys[divisorIndex]]);
      return success(rows, [absentIndex >= 0 ? text : verification(text)]);
    },
  });

  const chemStoich = tool({
    id: 'chem-stoich',
    category: 'chemistry',
    th: 'ปริมาณสารสัมพันธ์และร้อยละผลได้',
    en: 'Stoichiometry & percent yield',
    formulas: ['n_B = n_A × b/a'],
    fields: [
      field('formulaA', 'สูตรเคมีของ A', 'Formula A', { text: true }),
      field('a', 'สัมประสิทธิ์ a', 'Coefficient a', { initial: '1' }),
      field('massA', 'มวลของ A', 'Mass of A', { unit: 'g' }),
      field('formulaB', 'สูตรเคมีของ B', 'Formula B', { text: true }),
      field('b', 'สัมประสิทธิ์ b', 'Coefficient b', { initial: '1' }),
      field('actual', 'มวลจริงของ B', 'Actual mass of B', { unit: 'g', optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const ma = molarMass(textOf(texts, 'formulaA'));
      const mb = molarMass(textOf(texts, 'formulaB'));
      if (ma === null || mb === null) return fail(ERR_FORMULA);
      if (!has(nums, 'a') || !has(nums, 'b') || !has(nums, 'massA')) {
        return fail('กรุณากรอกสัมประสิทธิ์และมวลของ A');
      }
      if (!allFinite(valuesOf(nums)) || nums.a < 0 || nums.b <= 0 || nums.massA < 0 ||
          (has(nums, 'actual') ? nums.actual : 0) < 0) {
        return fail(ERR_NUMBERS);
      }
      if (nums.a === 0) return fail(ERR_ZERO);
      const na = nums.massA / ma;
      const nb = na * nums.b / nums.a;
      const theoretical = nb * mb;
      if (has(nums, 'actual') && theoretical === 0) return fail(ERR_ZERO);
      const list = [
        ['จำนวนสาร A', na, 'mol'],
        ['จำนวนสาร B', nb, 'mol'],
        ['มวลตามทฤษฎีของ B', theoretical, 'g'],
      ];
      let yieldPercent = null;
      if (has(nums, 'actual')) {
        yieldPercent = nums.actual / theoretical * 100;
        list.push(['ร้อยละผลได้', yieldPercent, '%']);
      }
      const rows = chemRows(list);
      if (rows === null) return fail(ERR_INVALID);

      const inputs = bindInputs(nums, raw);
      const steps = [
        step('n_A', ['m/M', w(inputs.ref('massA')) + ' ÷ ' + fmt(ma)], rows[0].value, 'mol', na),
        step('n_B', ['n_A × b/a', rows[0].value + ' × ' + w(inputs.ref('b')) + ' ÷ ' + w(inputs.ref('a'))],
          rows[1].value, 'mol', nb),
        step('m_B', ['n_B × M_B', rows[1].value + ' × ' + fmt(mb)], rows[2].value, 'g', theoretical),
      ];
      if (yieldPercent !== null) {
        steps.push(step('ร้อยละผลได้', ['มวลจริง/มวลตามทฤษฎี × 100',
          w(inputs.ref('actual')) + ' ÷ ' + rows[2].value + ' × 100'], rows[3].value, '%', yieldPercent));
      }
      return success(rows, steps);
    },
  });

  const chemGas = tool({
    id: 'chem-gas',
    category: 'chemistry',
    th: 'กฎแก๊สอุดมคติ',
    en: 'Ideal gas law',
    formulas: ['PV = nRT', 'R = 0.082057366 L·atm/(mol·K)'],
    fields: [
      field('p', 'ความดัน P', 'Pressure P', { unit: 'atm', optional: true }),
      field('v', 'ปริมาตร V', 'Volume V', { unit: 'L', optional: true }),
      field('n', 'จำนวนสาร n', 'Amount n', { unit: 'mol', optional: true }),
      field('t', 'อุณหภูมิ T', 'Temperature T', { unit: 'K', optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const r = GAS_R;
      const missing = needAtLeast(nums, ['p', 'v', 'n', 't'], 3);
      if (missing) return missing;
      if (!allFinite(valuesOf(nums)) || valuesOf(nums).some(function (v) { return v < 0; }) ||
          (has(nums, 't') && nums.t === 0)) {
        return fail(ERR_NUMBERS);
      }
      const val = Object.assign({}, nums);
      let computedKey = null;
      if (!has(val, 'p')) {
        if (val.v === 0) return fail(ERR_ZERO);
        val.p = val.n * r * val.t / val.v;
        computedKey = 'p';
      } else if (!has(val, 'v')) {
        if (val.p === 0) return fail(ERR_ZERO);
        val.v = val.n * r * val.t / val.p;
        computedKey = 'v';
      } else if (!has(val, 'n')) {
        val.n = val.p * val.v / (r * val.t);
        computedKey = 'n';
      } else if (!has(val, 't')) {
        if (val.n === 0) return fail(ERR_ZERO);
        val.t = val.p * val.v / (val.n * r);
        if (val.t === 0) return fail(ERR_NUMBERS);
        computedKey = 't';
      }
      const left = val.p * val.v;
      const right = val.n * r * val.t;
      if (!isFinite(left) || !isFinite(right)) return fail(ERR_INVALID);
      if (!agrees(left, right)) return fail(ERR_DISAGREE);
      const celsius = val.t - 273.15;
      const rows = chemRows([
        ['ความดัน P', val.p, 'atm'],
        ['ปริมาตร V', val.v, 'L'],
        ['จำนวนสาร n', val.n, 'mol'],
        ['อุณหภูมิ T', val.t, 'K'],
        ['อุณหภูมิ', celsius, '°C'],
      ]);
      if (rows === null) return fail(ERR_INVALID);

      const inputs = bindInputs(nums, raw);
      const P = w(inputs.ref('p', val.p)), V = w(inputs.ref('v', val.v));
      const N = w(inputs.ref('n', val.n)), T = w(inputs.ref('t', val.t));
      const steps = [];
      if (computedKey === 'p') {
        steps.push(step('P', ['nRT/V', N + ' × ' + GAS_R + ' × ' + T + ' ÷ ' + V], rows[0].value, 'atm', val.p));
      } else if (computedKey === 'v') {
        steps.push(step('V', ['nRT/P', N + ' × ' + GAS_R + ' × ' + T + ' ÷ ' + P], rows[1].value, 'L', val.v));
      } else if (computedKey === 'n') {
        steps.push(step('n', ['PV/(RT)', P + ' × ' + V + ' ÷ (' + GAS_R + ' × ' + T + ')'], rows[2].value, 'mol', val.n));
      } else if (computedKey === 't') {
        steps.push(step('T', ['PV/(nR)', P + ' × ' + V + ' ÷ (' + N + ' × ' + GAS_R + ')'], rows[3].value, 'K', val.t));
      }
      steps.push(step('T(°C)', ['T − 273.15', T + ' − 273.15'], rows[4].value, '°C', celsius));
      return success(rows, steps);
    },
  });

  const GAS2_KEYS = ['p1', 'v1', 't1', 'p2', 'v2', 't2'];
  const GAS2_SYMBOLS = { p1: 'P₁', v1: 'V₁', t1: 'T₁', p2: 'P₂', v2: 'V₂', t2: 'T₂' };
  const GAS2_LABELS = {
    p1: ['ความดัน P₁', ''], v1: ['ปริมาตร V₁', ''], t1: ['อุณหภูมิ T₁', 'K'],
    p2: ['ความดัน P₂', ''], v2: ['ปริมาตร V₂', ''], t2: ['อุณหภูมิ T₂', 'K'],
  };
  // unknown: [numerator keys, denominator keys] of the combined gas law solved for it
  const GAS2_SOLVE = {
    p1: [['p2', 'v2', 't1'], ['t2', 'v1']],
    v1: [['p2', 'v2', 't1'], ['t2', 'p1']],
    t1: [['p1', 'v1', 't2'], ['p2', 'v2']],
    p2: [['p1', 'v1', 't2'], ['t1', 'v2']],
    v2: [['p1', 'v1', 't2'], ['t1', 'p2']],
    t2: [['p2', 'v2', 't1'], ['p1', 'v1']],
  };

  const chemGas2 = tool({
    id: 'chem-gas2',
    category: 'chemistry',
    th: 'กฎรวมแก๊ส',
    en: 'Combined gas law',
    formulas: ['P₁V₁/T₁ = P₂V₂/T₂'],
    noteTh: 'ใช้หน่วยเดียวกันสำหรับความดันทั้งสองและปริมาตรทั้งสอง',
    fields: [
      field('p1', 'ความดัน P₁', 'Pressure P₁', { optional: true }),
      field('v1', 'ปริมาตร V₁', 'Volume V₁', { optional: true }),
      field('t1', 'อุณหภูมิ T₁', 'Temperature T₁', { unit: 'K', optional: true }),
      field('p2', 'ความดัน P₂', 'Pressure P₂', { optional: true }),
      field('v2', 'ปริมาตร V₂', 'Volume V₂', { optional: true }),
      field('t2', 'อุณหภูมิ T₂', 'Temperature T₂', { unit: 'K', optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const keys = GAS2_KEYS;
      const missing = needAtLeast(nums, keys, 5);
      if (missing) return missing;
      if (!allFinite(valuesOf(nums)) || valuesOf(nums).some(function (v) { return v < 0; }) ||
          (has(nums, 't1') && nums.t1 === 0) || (has(nums, 't2') && nums.t2 === 0)) {
        return fail(ERR_NUMBERS);
      }
      const v = Object.assign({}, nums);
      function divide(numerator, denominator) {
        return denominator === 0 ? NaN : numerator / denominator;
      }
      let computedKey = null;
      if (!has(v, 'p1')) {
        v.p1 = divide(v.p2 * v.v2 * v.t1, v.t2 * v.v1);
        computedKey = 'p1';
      } else if (!has(v, 'v1')) {
        v.v1 = divide(v.p2 * v.v2 * v.t1, v.t2 * v.p1);
        computedKey = 'v1';
      } else if (!has(v, 't1')) {
        v.t1 = divide(v.p1 * v.v1 * v.t2, v.p2 * v.v2);
        computedKey = 't1';
      } else if (!has(v, 'p2')) {
        v.p2 = divide(v.p1 * v.v1 * v.t2, v.t1 * v.v2);
        computedKey = 'p2';
      } else if (!has(v, 'v2')) {
        v.v2 = divide(v.p1 * v.v1 * v.t2, v.t1 * v.p2);
        computedKey = 'v2';
      } else if (!has(v, 't2')) {
        v.t2 = divide(v.p2 * v.v2 * v.t1, v.p1 * v.v1);
        computedKey = 't2';
      }
      if (keys.some(function (k) { return isNaN(v[k]); })) return fail(ERR_ZERO);
      if (keys.some(function (k) { return !isFinite(v[k]); })) return fail(ERR_INVALID);
      if (v.t1 === 0 || v.t2 === 0) return fail(ERR_NUMBERS);
      const left = v.p1 * v.v1 / v.t1;
      const right = v.p2 * v.v2 / v.t2;
      if (!isFinite(left) || !isFinite(right)) return fail(ERR_INVALID);
      if (!agrees(left, right)) return fail(ERR_DISAGREE);
      const rows = chemRows(keys.map(function (k) { return [GAS2_LABELS[k][0], v[k], GAS2_LABELS[k][1]]; }));
      if (rows === null) return fail(ERR_INVALID);

      // the combined gas law solved for the unknown (or, when all six are given, for P2 as a check)
      const target = computedKey === null ? 'p2' : computedKey;
      const inputs = bindInputs(nums, raw);
      const numeratorKeys = GAS2_SOLVE[target][0];
      const denominatorKeys = GAS2_SOLVE[target][1];
      const symbols = function (list) { return list.map(function (k) { return GAS2_SYMBOLS[k]; }).join(''); };
      const shownList = function (list) { return list.map(function (k) { return w(inputs.ref(k, v[k])); }).join(' × '); };
      const product = function (list) { return list.reduce(function (acc, k) { return acc * v[k]; }, 1); };
      const text = step(GAS2_SYMBOLS[target],
        [symbols(numeratorKeys) + '/(' + symbols(denominatorKeys) + ')',
          shownList(numeratorKeys) + ' ÷ (' + shownList(denominatorKeys) + ')'],
        rows[keys.indexOf(target)].value, GAS2_LABELS[target][1], product(numeratorKeys) / product(denominatorKeys));
      return success(rows, [computedKey === null ? verification(text) : text]);
    },
  });

  const chemPh = tool({
    id: 'chem-ph',
    category: 'chemistry',
    th: 'pH และ pOH',
    en: 'pH & pOH',
    formulas: ['pH + pOH = 14', 'pH = −log₁₀[H₃O⁺]', 'pOH = −log₁₀[OH⁻]'],
    noteTh: 'ที่อุณหภูมิ 25 °C',
    fields: [
      field('ph', 'ค่า pH', 'pH', { optional: true }),
      field('poh', 'ค่า pOH', 'pOH', { optional: true }),
      field('h', 'ความเข้มข้น H₃O⁺', 'H₃O⁺ concentration', { unit: 'mol/L', optional: true }),
      field('oh', 'ความเข้มข้น OH⁻', 'OH⁻ concentration', { unit: 'mol/L', optional: true }),
    ],
    solve: function (nums, texts, raw) {
      const missing = needAtLeast(nums, ['ph', 'poh', 'h', 'oh'], 1);
      if (missing) return missing;
      if (!allFinite(valuesOf(nums)) || (has(nums, 'h') && nums.h <= 0) || (has(nums, 'oh') && nums.oh <= 0)) {
        return fail(ERR_NUMBERS);
      }
      const candidates = [];
      if (has(nums, 'ph')) candidates.push(nums.ph);
      if (has(nums, 'poh')) candidates.push(14 - nums.poh);
      if (has(nums, 'h')) candidates.push(-Math.log(nums.h) / Math.LN10);
      if (has(nums, 'oh')) candidates.push(14 + Math.log(nums.oh) / Math.LN10);
      const ph = candidates[0];
      if (candidates.some(function (x) { return !isFinite(x); })) return fail(ERR_INVALID);
      if (candidates.some(function (x) { return !agrees(x, ph); })) return fail(ERR_DISAGREE);
      const poh = 14 - ph;
      const h = Math.pow(10, -ph);
      const oh = Math.pow(10, -poh);
      if (!isFinite(poh) || !isFinite(h) || !isFinite(oh) || h === 0 || oh === 0) return fail(ERR_INVALID);
      const neutral = Math.abs(ph - 7) < 1e-9;
      const solution = neutral ? 'เป็นกลาง' : ph < 7 ? 'กรด' : 'เบส';

      const inputs = bindInputs(nums, raw);
      const phS = fmt(ph), pohS = fmt(poh);
      const steps = [];
      if (!has(nums, 'ph')) {
        if (has(nums, 'poh')) {
          steps.push(step('pH', ['14 − pOH', '14 − ' + w(inputs.ref('poh'))], phS, '', ph));
        } else if (has(nums, 'h')) {
          steps.push(step('pH', ['−log₁₀[H₃O⁺]', '−log₁₀(' + inputs.ref('h') + ')'], phS, '', ph));
        } else {
          steps.push(step('pH', ['14 + log₁₀[OH⁻]', '14 + log₁₀(' + inputs.ref('oh') + ')'], phS, '', ph));
        }
      }
      if (!inputs.copied('poh', pohS)) steps.push(step('pOH', ['14 − pH', '14 − ' + w(phS)], pohS, '', poh));
      if (!inputs.copied('h', fmt(h))) {
        steps.push(step('[H₃O⁺]', ['10^(−pH)', '10^(' + negate(phS) + ')'], fmt(h), 'mol/L', h));
      }
      if (!inputs.copied('oh', fmt(oh))) {
        steps.push(step('[OH⁻]', ['10^(−pOH)', '10^(' + negate(pohS) + ')'], fmt(oh), 'mol/L', oh));
      }
      steps.push('pH = ' + phS + (neutral ? ' ≈ 7' : ph < 7 ? ' < 7' : ' > 7') + ' ดังนั้น สมบัติของสารละลาย = ' + solution);

      return success([
        row('ค่า pH', phS),
        row('ค่า pOH', pohS),
        row('ความเข้มข้น H₃O⁺', fmt(h), 'mol/L'),
        row('ความเข้มข้น OH⁻', fmt(oh), 'mol/L'),
        row('สมบัติของสารละลาย', solution),
      ], steps);
    },
  });

  // ---------------------------------------------------------------------------
  // Complex numbers (cx_bases.dart)
  // ---------------------------------------------------------------------------

  const COMPLEX_FIELDS = [
    field('a1', 'ส่วนจริง a1', 'Real part a1'),
    field('b1', 'ส่วนจินตภาพ b1', 'Imaginary part b1'),
    field('a2', 'ส่วนจริง a2', 'Real part a2'),
    field('b2', 'ส่วนจินตภาพ b2', 'Imaginary part b2'),
  ];

  function checkNumbers(nums, keys) {
    for (let i = 0; i < keys.length; i++) {
      const value = nums[keys[i]];
      if (value === undefined || !isFinite(value)) return fail('กรุณากรอก ' + fieldSymbol(keys[i]));
    }
    return null;
  }

  function magnitude(re, im) {
    const a = Math.abs(re);
    const b = Math.abs(im);
    const largest = Math.max(a, b);
    if (largest === 0) return 0;
    const smallest = Math.min(a, b);
    return largest * Math.sqrt(1 + (smallest / largest) * (smallest / largest));
  }

  function argument(re, im) {
    if (re === 0 && im === 0) return 0;
    const angle = Math.atan2(im, re);
    return angle <= -Math.PI ? Math.PI : angle;
  }

  function polarText(radius, degrees) {
    return fmt(radius) + ' ∠ ' + fmtAngle(degrees) + '°';
  }

  /** The two rows of a complex result: a + bi and its polar form (null when not real). */
  function complexRows(th, re, im) {
    if (!isFinite(re) || !isFinite(im)) return null;
    const radius = magnitude(re, im);
    if (!isFinite(radius)) return null;
    const degrees = argument(re, im) * 180 / Math.PI;
    return [
      row(th, fmtComplex(re, im)),
      row('รูปเชิงขั้ว ' + th, polarText(radius, degrees)),
    ];
  }

  // Steps for complex results ------------------------------------------------

  /** '=' unless the shown a + bi rounded one of its parts. */
  function complexSign(re, im) {
    const scale = Math.max(Math.abs(re), Math.abs(im));
    const exactRe = same(shownNumber(fmt(clean(re, scale))), clean(re, scale));
    const exactIm = same(shownNumber(fmt(clean(im, scale))), clean(im, scale));
    return exactRe && exactIm ? '=' : '≈';
  }

  /** The parts of a + bi the way fmtComplex shows them. */
  function shownParts(re, im) {
    const scale = Math.max(Math.abs(re), Math.abs(im));
    return [fmt(clean(re, scale)), fmt(clean(im, scale))];
  }

  /** a + bi written from typed (or already shown) parts: ('3', '−4') gives '3 − 4i'. */
  function complexText(reText, imText) {
    const negative = imText.charAt(0) === MINUS;
    return reText + ' ' + (negative ? MINUS : '+') + ' ' + (negative ? imText.slice(1) : imText) + 'i';
  }

  /** '=' unless the polar form shown for (radius, degrees) was rounded. */
  function polarSign(radius, degrees) {
    return !same(shownNumber(fmt(radius)), radius) || !same(shownNumber(fmtAngle(degrees)), degrees) ? '≈' : '=';
  }

  /** Step for the polar-form row of a complex number re + im i. */
  function polarStep(head, re, im) {
    const radius = magnitude(re, im);
    const degrees = argument(re, im) * 180 / Math.PI;
    const parts = shownParts(re, im);
    return stepWith(head, ['r ∠ θ', '√(a² + b²) ∠ atan2(b, a)',
      '√(' + sq(parts[0]) + ' + ' + sq(parts[1]) + ') ∠ atan2(' + parts[1] + ', ' + parts[0] + ')'],
      polarSign(radius, degrees), polarText(radius, degrees));
  }

  function binarySteps(op, nums, raw, re, im) {
    const inputs = bindInputs(nums, raw);
    const A = w(inputs.ref('a1')), B = w(inputs.ref('b1')), C = w(inputs.ref('a2')), D = w(inputs.ref('b2'));
    let head, symbolic, substituted;
    if (op === 'add') {
      head = 'z₁ + z₂';
      symbolic = '(a₁ + a₂) + (b₁ + b₂)i';
      substituted = '(' + A + ' + ' + C + ') + (' + B + ' + ' + D + ')i';
    } else if (op === 'sub') {
      head = 'z₁ − z₂';
      symbolic = '(a₁ − a₂) + (b₁ − b₂)i';
      substituted = '(' + A + ' − ' + C + ') + (' + B + ' − ' + D + ')i';
    } else if (op === 'mul') {
      head = 'z₁z₂';
      symbolic = '(a₁a₂ − b₁b₂) + (a₁b₂ + b₁a₂)i';
      substituted = '(' + A + '×' + C + ' − ' + B + '×' + D + ') + (' + A + '×' + D + ' + ' + B + '×' + C + ')i';
    } else {
      head = 'z₁/z₂';
      symbolic = 'z₁z̄₂/|z₂|² = ((a₁a₂ + b₁b₂) + (b₁a₂ − a₁b₂)i)/(a₂² + b₂²)';
      substituted = '((' + A + '×' + C + ' + ' + B + '×' + D + ') + (' + B + '×' + C + ' − ' + A + '×' + D + ')i) ÷ (' +
        sq(inputs.ref('a2')) + ' + ' + sq(inputs.ref('b2')) + ')';
    }
    return [
      stepWith(head, [symbolic, substituted], complexSign(re, im), fmtComplex(re, im)),
      polarStep('z (รูปเชิงขั้ว)', re, im),
    ];
  }

  function solveBinary(nums, raw, operation) {
    const error = checkNumbers(nums, ['a1', 'b1', 'a2', 'b2']);
    if (error) return error;
    const a = nums.a1, b = nums.b1, c = nums.a2, d = nums.b2;
    let re, im;

    if (operation === 'add') {
      re = a + c;
      im = b + d;
    } else if (operation === 'sub') {
      re = a - c;
      im = b - d;
    } else if (operation === 'mul') {
      re = a * c - b * d;
      im = a * d + b * c;
    } else if (operation === 'div') {
      if (c === 0 && d === 0) return fail(ERR_ZERO);
      const scale = Math.max(Math.abs(c), Math.abs(d));
      const cs = c / scale;
      const ds = d / scale;
      const denominator = cs * cs + ds * ds;
      const ar = a / scale;
      const br = b / scale;
      re = (ar * cs + br * ds) / denominator;
      im = (br * cs - ar * ds) / denominator;
    } else {
      return fail(ERR_INVALID);
    }

    const rows = complexRows('ผลลัพธ์', re, im);
    if (rows === null) return fail(ERR_INVALID);
    return success(rows, binarySteps(operation, nums, raw, re, im));
  }

  const cxAdd = tool({
    id: 'cx-add',
    category: 'complex',
    th: 'บวกจำนวนเชิงซ้อน',
    en: 'Add complex numbers',
    formulas: ['z₁ + z₂ = (a₁ + a₂) + (b₁ + b₂)i'],
    fields: COMPLEX_FIELDS,
    solve: function (nums, texts, raw) { return solveBinary(nums, raw, 'add'); },
  });

  const cxSub = tool({
    id: 'cx-sub',
    category: 'complex',
    th: 'ลบจำนวนเชิงซ้อน',
    en: 'Subtract complex numbers',
    formulas: ['z₁ − z₂ = (a₁ − a₂) + (b₁ − b₂)i'],
    fields: COMPLEX_FIELDS,
    solve: function (nums, texts, raw) { return solveBinary(nums, raw, 'sub'); },
  });

  const cxMul = tool({
    id: 'cx-mul',
    category: 'complex',
    th: 'คูณจำนวนเชิงซ้อน',
    en: 'Multiply complex numbers',
    formulas: ['z₁z₂ = (a₁a₂ − b₁b₂) + (a₁b₂ + b₁a₂)i'],
    fields: COMPLEX_FIELDS,
    solve: function (nums, texts, raw) { return solveBinary(nums, raw, 'mul'); },
  });

  const cxDiv = tool({
    id: 'cx-div',
    category: 'complex',
    th: 'หารจำนวนเชิงซ้อน',
    en: 'Divide complex numbers',
    formulas: ['z₁ / z₂ = z₁z̄₂ / |z₂|²'],
    fields: COMPLEX_FIELDS,
    solve: function (nums, texts, raw) { return solveBinary(nums, raw, 'div'); },
  });

  const cxPolar = tool({
    id: 'cx-polar',
    category: 'complex',
    th: 'มอดุลัส อาร์กิวเมนต์ และสังยุค',
    en: 'Modulus, argument & conjugate',
    formulas: ['|z| = √(a² + b²)', 'z̄ = a − bi', '1/z = z̄ / |z|²'],
    fields: [
      field('a', 'ส่วนจริง a', 'Real part a'),
      field('b', 'ส่วนจินตภาพ b', 'Imaginary part b'),
    ],
    solve: function (nums, texts, raw) {
      const error = checkNumbers(nums, ['a', 'b']);
      if (error) return error;
      const a = nums.a;
      const b = nums.b;
      const radius = magnitude(a, b);
      if (!isFinite(radius)) return fail(ERR_INVALID);
      const radians = argument(a, b);
      const degrees = radians * 180 / Math.PI;
      const conjugate = complexRows('สังยุค', a, -b);
      if (conjugate === null) return fail(ERR_INVALID);
      const rows = [
        row('มอดุลัส', fmt(radius)),
        row('อาร์กิวเมนต์', fmtAngle(degrees), '°'),
        row('อาร์กิวเมนต์', fmtAngle(radians), 'rad'),
      ].concat(conjugate);
      rows.push(row('รูปเชิงขั้ว', polarText(radius, degrees)));

      const inputs = bindInputs(nums, raw);
      const aS = inputs.ref('a'), bS = inputs.ref('b');
      const steps = [
        step('|z|', ['√(a² + b²)', '√(' + sq(aS) + ' + ' + sq(bS) + ')'], fmt(radius), '', radius),
        step('arg z', ['atan2(b, a) × 180/π', 'atan2(' + bS + ', ' + aS + ') × 180 ÷ π'],
          fmtAngle(degrees), '°', degrees),
        step('arg z', ['atan2(b, a)', 'atan2(' + bS + ', ' + aS + ')'], fmtAngle(radians), 'rad', radians),
        stepWith('z̄', ['a − bi', aS + ' − ' + w(bS) + 'i'], complexSign(a, -b), fmtComplex(a, -b)),
        polarStep('z̄ (รูปเชิงขั้ว)', a, -b),
        stepWith('z (รูปเชิงขั้ว)', ['|z| ∠ arg z', fmt(radius) + ' ∠ ' + fmtAngle(degrees) + '°'],
          polarSign(radius, degrees), polarText(radius, degrees)),
      ];

      if (a !== 0 || b !== 0) {
        const scale = Math.max(Math.abs(a), Math.abs(b));
        const ar = a / scale;
        const br = b / scale;
        const denominator = ar * ar + br * br;
        const re = (ar / denominator) / scale;
        const im = (-br / denominator) / scale;
        const reciprocal = complexRows('ส่วนกลับ', re, im);
        if (reciprocal === null) return fail(ERR_INVALID);
        rows.push(reciprocal[0], reciprocal[1]);
        steps.push(stepWith('1/z', ['z̄/|z|²', '(a − bi)/(a² + b²)',
          '(' + complexText(aS, negate(bS)) + ') ÷ (' + sq(aS) + ' + ' + sq(bS) + ')'],
          complexSign(re, im), fmtComplex(re, im)));
        steps.push(polarStep('1/z (รูปเชิงขั้ว)', re, im));
      }
      return success(rows, steps);
    },
  });

  const cxRect = tool({
    id: 'cx-rect',
    category: 'complex',
    th: 'จากรูปเชิงขั้วเป็น a + bi',
    en: 'Polar to a + bi',
    formulas: ['a = r cos θ', 'b = r sin θ', 'z = a + bi'],
    fields: [
      field('r', 'มอดุลัส r', 'Modulus r'),
      field('theta', 'มุม θ', 'Angle θ', { unit: '°' }),
    ],
    solve: function (nums, texts, raw) {
      const error = checkNumbers(nums, ['r', 'theta']);
      if (error) return error;
      const r = nums.r;
      if (r < 0) return fail('กรุณากรอก r ที่ไม่ติดลบ');
      const radians = dartMod(nums.theta, 360) * Math.PI / 180;
      const a = clean(r * Math.cos(radians), r);
      const b = clean(r * Math.sin(radians), r);
      const complex = complexRows('จำนวนเชิงซ้อน z', a, b);
      if (complex === null) return fail(ERR_INVALID);

      const inputs = bindInputs(nums, raw);
      const rS = inputs.ref('r'), thetaS = inputs.ref('theta');
      const steps = [
        step('a', ['r cos θ', w(rS) + ' × cos(' + thetaS + '°)'], fmt(a), '', a),
        step('b', ['r sin θ', w(rS) + ' × sin(' + thetaS + '°)'], fmt(b), '', b),
        stepWith('z', ['a + bi', complexText(fmt(a), fmt(b))], complexSign(a, b), fmtComplex(a, b)),
        polarStep('z (รูปเชิงขั้ว)', a, b),
      ];
      return success([
        row('ส่วนจริง a', fmt(a)),
        row('ส่วนจินตภาพ b', fmt(b)),
        complex[0],
        complex[1],
      ], steps);
    },
  });

  const cxPower = tool({
    id: 'cx-power',
    category: 'complex',
    th: 'ยกกำลังและรากที่ n',
    en: 'Powers & n-th roots',
    formulas: [
      'zⁿ = rⁿ(cos nθ + i sin nθ)',
      'wₖ = r^(1/n)(cos((θ + 2πk)/n) + i sin((θ + 2πk)/n))',
    ],
    fields: [
      field('a', 'ส่วนจริง a', 'Real part a'),
      field('b', 'ส่วนจินตภาพ b', 'Imaginary part b'),
      field('n', 'จำนวนเต็ม n', 'Integer n'),
    ],
    solve: function (nums, texts, raw) {
      const error = checkNumbers(nums, ['a', 'b', 'n']);
      if (error) return error;
      const a = nums.a;
      const b = nums.b;
      const n = nums.n;
      if (n < 1 || n > 20 || n !== Math.trunc(n)) return fail('กรุณากรอก n เป็นจำนวนเต็มตั้งแต่ 1 ถึง 20');
      const radius = magnitude(a, b);
      if (!isFinite(radius)) return fail(ERR_INVALID);
      const angle = argument(a, b);
      const powerRadius = Math.pow(radius, n);
      const rootRadius = Math.pow(radius, 1 / n);
      if (!isFinite(powerRadius) || !isFinite(rootRadius)) return fail(ERR_INVALID);

      const radiusS = fmt(radius);
      const degreesS = fmtAngle(angle * 180 / Math.PI);
      const base = /^\d+$/.test(radiusS) ? radiusS : '(' + radiusS + ')';

      const powerAngle = angle * n;
      const powerRe = powerRadius * Math.cos(powerAngle);
      const powerIm = powerRadius * Math.sin(powerAngle);
      const powerRows = complexRows('ผลยกกำลัง zⁿ', powerRe, powerIm);
      if (powerRows === null) return fail(ERR_INVALID);
      const rows = powerRows.slice();
      const steps = [
        stepWith('zⁿ', ['rⁿ(cos nθ + i sin nθ)',
          base + digitsIn(SUPERSCRIPTS, n) + '(cos(' + n + ' × ' + degreesS + '°) + i sin(' + n + ' × ' + degreesS + '°))'],
          complexSign(powerRe, powerIm), fmtComplex(powerRe, powerIm)),
        polarStep('zⁿ (รูปเชิงขั้ว)', powerRe, powerIm),
      ];
      for (let k = 0; k < n; k++) {
        const rootAngle = (angle + 2 * Math.PI * k) / n;
        const re = rootRadius * Math.cos(rootAngle);
        const im = rootRadius * Math.sin(rootAngle);
        const rootRows = complexRows('ราก w' + k, re, im);
        if (rootRows === null) return fail(ERR_INVALID);
        rows.push(rootRows[0], rootRows[1]);
        const turn = '(' + degreesS + '° + 360° × ' + k + ') ÷ ' + n;
        const head = 'w' + digitsIn(SUBSCRIPTS, k);
        steps.push(stepWith(head, ['r^(1/n)(cos((θ + 2πk)/n) + i sin((θ + 2πk)/n))',
          base + '^(1/' + n + ')(cos(' + turn + ') + i sin(' + turn + '))'],
          complexSign(re, im), fmtComplex(re, im)));
        steps.push(polarStep(head + ' (รูปเชิงขั้ว)', re, im));
      }
      return success(rows, steps);
    },
  });

  // ---------------------------------------------------------------------------
  // The tool list and the input parser (formula_page.dart _calculate)
  // ---------------------------------------------------------------------------

  const TOOLS = [
    phySuvat, phyFreefall, phyProjectile, phyCircular, phyEnergy, phyWork, phyMomentum, phyWave, phyLens,
    chemMolar, chemMole, chemConc, chemDilution, chemStoich, chemGas, chemGas2, chemPh,
    cxAdd, cxSub, cxMul, cxDiv, cxPolar, cxRect, cxPower,
  ];

  const NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

  /** Same accept/reject rules as Dart double.tryParse for what a user types; null when not a finite number. */
  function parseNumber(text) {
    const cleaned = text.replace(/−/g, '-').replace(/,/g, '');
    if (!NUMBER_PATTERN.test(cleaned)) return null;
    const value = Number(cleaned);
    return isFinite(value) ? value : null;
  }

  function solveInput(selectedTool, rawMap) {
    const nums = {};
    const texts = {};
    const raw = {};
    const source = rawMap || {};
    for (let i = 0; i < selectedTool.fields.length; i++) {
      const f = selectedTool.fields[i];
      const text = source[f.key] === undefined || source[f.key] === null ? '' : String(source[f.key]).trim();
      if (f.text) {
        texts[f.key] = text;
        if (text !== '') raw[f.key] = text;
        continue;
      }
      if (text === '') continue;
      const value = parseNumber(text);
      if (value === null) return fail('ค่าในช่อง "' + f.th + '" ไม่ใช่ตัวเลข');
      nums[f.key] = value;
      raw[f.key] = text;
    }
    try {
      return selectedTool.solve(nums, texts, raw);
    } catch (e) {
      return fail('ไม่สามารถคำนวณได้ กรุณาตรวจสอบค่าที่กรอก');
    }
  }

  return {
    formatSig6: formatSig6,
    fmt: fmt,
    fmtPct: fmtPct,
    fmtAngle: fmtAngle,
    fmtComplex: fmtComplex,
    clean: clean,
    agrees: agrees,
    CONSTANTS: CONSTANTS,
    constNum: constNum,
    ATOMIC_WEIGHTS: ATOMIC_WEIGHTS,
    NO_STANDARD_WEIGHT: NO_STANDARD_WEIGHT,
    countAtoms: countAtoms,
    molarMass: molarMass,
    atomicWeight: atomicWeight,
    molarMassWith: molarMassWith,
    moleConvert: moleConvert,
    AVOGADRO: AVOGADRO,
    AVOGADRO_TEXTBOOK: AVOGADRO_TEXTBOOK,
    ALEVEL_WEIGHTS: ALEVEL_WEIGHTS,
    STP_LITRES: STP_LITRES,
    TOOLS: TOOLS,
    solveInput: solveInput,
  };
});
