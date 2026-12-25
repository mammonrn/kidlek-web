/* Craft engine: พอร์ตจากโค้ดแอป (craft-calc) เป็น JS ให้ตรงตามต้นฉบับ Dart ทีละส่วน (ขั้น p2 · 25 Dec 2026)
 *   CalcEngine / CalcFormat   <- packages/craft_core/lib/src/engine/calc_engine.dart
 *   CalcInput                 <- packages/craft_core/lib/src/engine/calc_input.dart
 *   D                         <- apps/scicraft/lib/engine/dnum.dart
 *   SciEngine / SciFormat     <- apps/scicraft/lib/engine/sci_engine.dart
 *   SciInput                  <- apps/scicraft/lib/engine/sci_input.dart
 *   DailyPage / MathPage / SciPage <- ตรรกะกดปุ่มใน widget: apps/dailycraft/lib/calculator_screen.dart,
 *        apps/mathcraft/lib/tabs/general_tab.dart, apps/scicraft/lib/sci_screen.dart (_press, _equals, _resultText ...)
 * ไฟล์นี้ไม่แตะ DOM ใช้ได้ทั้งในเบราว์เซอร์ (window.CraftEngine) และ node (require) · ไม่เกี่ยวกับ calc-core.js / sci-tools.js
 * ข้อควรระวังที่ต่างจาก Dart: % ของ double ใน Dart เป็น Euclidean (ไม่ติดลบ) ต้องเลียนแบบเอง (dartMod) */
(function (root) {
  'use strict';

  const MINUS = '−';

  // ---------------------------------------------------------------- helpers
  function count(s, ch) { let n = 0; for (let i = 0; i < s.length; i++) if (s[i] === ch) n++; return n; }
  function isDigitCh(c) { const u = c.charCodeAt(0); return u >= 48 && u <= 57; }
  /** Dart: double % double (Euclidean, never negative; 0 for a zero remainder). */
  function dartMod(a, b) {
    let r = a % b;
    if (r === 0) return 0;
    if (r < 0) r = b < 0 ? r - b : r + b;
    return r;
  }
  /** Dart: double.toString() with ".0" dropped and '-' -> '−' (CalcInput.plain). Same digits as JS String(). */
  function plain(v) {
    let t = String(v);
    if (Object.is(v, -0)) t = '-0';
    if (t.endsWith('.0')) t = t.slice(0, -2);
    return t.split('-').join(MINUS);
  }
  function trimZeros(s) { if (!s.includes('.')) return s; return s.replace(/0+$/, '').replace(/\.$/, ''); }

  // ---------------------------------------------------------------- CalcEngine (calc_engine.dart)
  const ERR = { divideByZero: 'divideByZero', syntax: 'syntax', overflow: 'overflow' };
  class CalcException { constructor(error) { this.error = error; } }
  const fail = (e) => { throw new CalcException(e); };

  function sqrtD(v) { if (v < 0) fail(ERR.syntax); return Math.sqrt(v); }
  function factorialD(v) {
    if (v < 0 || v !== Math.round(v)) fail(ERR.syntax);
    if (v > 170) fail(ERR.overflow);
    let r = 1;
    for (let k = 2; k <= v; k++) r *= k;
    return r;
  }
  function exactRoot(r, v) { const n = Math.round(r); return n * n * n === v ? n : r; }
  function cbrtD(v) { return v < 0 ? -Math.pow(-v, 1 / 3) : exactRoot(Math.pow(v, 1 / 3), v); }
  function isCount(v) { return v >= 0 && v === Math.round(v); }

  // Node: { eval(): number }
  const Num = (v) => ({ kind: 'num', eval: () => v });
  const Neg = (a) => ({ kind: 'neg', a, eval: () => -a.eval() });
  const Pct = (a) => ({ kind: 'pct', a, raw: () => a.eval(), eval: () => a.eval() / 100 });
  function signedPercent(n) {
    if (n.kind === 'pct') return n.raw();
    if (n.kind === 'neg') { const inner = signedPercent(n.a); return inner === null ? null : -inner; }
    return null;
  }
  const Fn = (f, a) => ({ kind: 'fn', eval: () => f(a.eval()) });

  function Pow(op, l, r) {
    return {
      kind: 'pow',
      eval() {
        const b = l.eval(), e = r.eval();
        if (op === '^') {
          if (b === 0 && e < 0) fail(ERR.divideByZero);
          const p = Math.pow(b, e);
          if (!Number.isFinite(p) && !Number.isNaN(p) && Number.isFinite(b) && Number.isFinite(e)) fail(ERR.overflow);
          return p;
        }
        if (!isCount(b) || !isCount(e) || e > b) fail(ERR.syntax);
        if (op === 'P') {
          if (e > 170) fail(ERR.overflow);
          let out = 1;
          for (let j = 0; j < e; j++) out *= b - j;
          return out;
        }
        const k = Math.min(e, b - e);
        if (k > 600) fail(ERR.overflow);
        let out = 1n;
        const bb = BigInt(b), kk = BigInt(k);
        for (let j = 1n; j <= kk; j++) out = out * (bb - kk + j) / j;
        return Number(out);
      },
    };
  }

  function binFin(v, a, b) {
    if (!Number.isFinite(v) && !Number.isNaN(v) && Number.isFinite(a) && Number.isFinite(b)) fail(ERR.overflow);
    return v;
  }
  function sumClean(v, a, b) {
    if (v === 0) return 0;
    const scale = Math.max(Math.abs(a), Math.abs(b));
    return Math.abs(v) < scale * 5e-16 ? 0 : v;
  }
  function Bin(op, l, r) {
    return {
      kind: 'bin',
      eval() {
        const lv = l.eval();
        const pct = (op === '+' || op === MINUS) ? signedPercent(r) : null;
        if (pct !== null) {
          const f = 100 + (op === '+' ? pct : -pct);
          const v = lv * f / 100;
          return binFin(Number.isFinite(v) ? v : lv / 100 * f, lv, f);
        }
        const rv = r.eval();
        switch (op) {
          case '+': return sumClean(binFin(lv + rv, lv, rv), lv, rv);
          case MINUS: return sumClean(binFin(lv - rv, lv, rv), lv, rv);
          case '×': return binFin(lv * rv, lv, rv);
          case '÷':
            if (rv === 0) fail(ERR.divideByZero);
            return binFin(lv / rv, lv, rv);
          case 'm': {
            if (rv === 0) fail(ERR.divideByZero);
            const m = dartMod(lv, rv);
            if (lv !== Math.trunc(lv) || rv !== Math.trunc(rv)) {
              const d = Math.abs(rv);
              const tol = Math.abs(lv) * 1e-15;
              if (Math.abs(m) < tol || (d - Math.abs(m)) < tol) return 0;
            }
            return m;
          }
        }
        return fail(ERR.syntax);
      },
    };
  }

  class CalcParser {
    constructor(s, ans) { this.s = s; this.ans = ans; this.i = 0; }
    get atEnd() { return this.i >= this.s.length; }
    get peek() { return this.atEnd ? null : this.s[this.i]; }
    lastWasClose() { return this.i > 0 && ')%²!πA|'.includes(this.s[this.i - 1]); }
    parseExpr() {
      let node = this.parseTerm();
      while (this.peek === '+' || this.peek === MINUS) {
        const op = this.s[this.i++];
        node = Bin(op, node, this.parseTerm());
      }
      return node;
    }
    parseTerm() {
      let node = this.parseUnary();
      for (;;) {
        const c = this.peek;
        if (c === '×' || c === '÷' || c === 'm') {
          this.i++;
          node = Bin(c, node, this.parseUnary());
        } else if (c === '(' || c === '√' || c === '∛' || c === 'π' || c === 'A' ||
          (c !== null && (isDigitCh(c) || c === '.') && this.lastWasClose())) {
          node = Bin('×', node, this.parseUnary());
        } else return node;
      }
    }
    parseUnary() {
      if (this.peek === MINUS) { this.i++; return Neg(this.parseUnary()); }
      if (this.peek === '+') { this.i++; return this.parseUnary(); }
      return this.parsePower();
    }
    parsePower() {
      const base = this.parsePostfix();
      const op = this.peek;
      if (op !== '^' && op !== 'P' && op !== 'C') return base;
      this.i++;
      return Pow(op, base, this.parseUnary());
    }
    parsePostfix() {
      let node = this.parsePrimary();
      for (;;) {
        if (this.peek === '%') node = Pct(node);
        else if (this.peek === '²') { const n = node; node = Fn((v) => v * v, n); }
        else if (this.peek === '!') { const n = node; node = Fn(factorialD, n); }
        else return node;
        this.i++;
      }
    }
    parsePrimary() {
      const c = this.peek;
      if (c === null) fail(ERR.syntax);
      if (c === 'π') { this.i++; return Num(Math.PI); }
      if (c === 'A') { this.i++; return Num(this.ans); }
      if (c === '√') { this.i++; return Fn(sqrtD, this.parsePrimary()); }
      if (c === '∛') {
        this.i++;
        if (this.peek === MINUS) { this.i++; return Fn(cbrtD, Neg(this.parsePrimary())); }
        return Fn(cbrtD, this.parsePrimary());
      }
      if (c === '|') {
        this.i++;
        const node = this.parseExpr();
        if (this.peek === '|') this.i++;
        else if (!this.atEnd) fail(ERR.syntax);
        return Fn((v) => Math.abs(v), node);
      }
      if (c === '(') {
        this.i++;
        const node = this.parseExpr();
        if (this.peek === ')') this.i++;
        else if (!this.atEnd) fail(ERR.syntax);
        return node;
      }
      if (isDigitCh(c) || c === '.') {
        const s = this.s, start = this.i;
        while (!this.atEnd && (isDigitCh(s[this.i]) || s[this.i] === '.')) this.i++;
        if (this.i < s.length && (s[this.i] === 'e' || s[this.i] === 'E')) {
          this.i++;
          if (!this.atEnd && (s[this.i] === '+' || s[this.i] === MINUS)) this.i++;
          while (!this.atEnd && isDigitCh(s[this.i])) this.i++;
        }
        const text = s.substring(start, this.i).split(MINUS).join('-');
        if (text === '.') fail(ERR.syntax);
        // Dart double.parse throws FormatException (-> syntax) for text JS cannot read as a number either
        if (!/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(text)) fail(ERR.syntax);
        return Num(parseFloat(text));
      }
      return fail(ERR.syntax);
    }
  }

  const CalcEngine = {
    operators: new Set(['+', MINUS, '×', '÷', '^', 'P', 'C', 'm']),
    /** => { ok, value, raw, error } */
    evaluate(expr, ans = 0) {
      const src = expr.split('-').join(MINUS).split('*').join('×').split('/').join('÷').split(',').join('').split(' ').join('');
      if (src.length === 0) return { ok: false, value: null, raw: null, error: ERR.syntax };
      try {
        const p = new CalcParser(src, ans);
        const node = p.parseExpr();
        if (!p.atEnd) fail(ERR.syntax);
        const v = node.eval();
        if (Number.isNaN(v) || !Number.isFinite(v)) return { ok: false, value: null, raw: null, error: ERR.overflow };
        return { ok: true, value: CalcEngine.clean(v), raw: v, error: null };
      } catch (e) {
        if (e instanceof CalcException) return { ok: false, value: null, raw: null, error: e.error };
        throw e;
      }
    },
    clean(v) {
      if (v === 0) return 0;
      const c = parseFloat(v.toPrecision(15));
      return Number.isFinite(c) ? c : v;
    },
  };

  // ---------------------------------------------------------------- CalcFormat
  const CalcFormat = {
    maxDigits: 12,
    format(v, grouping = true) {
      if (v === 0) return '0';
      const abs = Math.abs(v);
      if (abs >= 1e12 || abs < 1e-9) return CalcFormat.scientific(v);
      const intDigits = abs < 1 ? 0 : Math.floor(Math.log(abs) / Math.LN10) + 1;
      const decimals = Math.min(Math.max(CalcFormat.maxDigits - intDigits, 0), CalcFormat.maxDigits);
      let text = v.toFixed(decimals);
      if (text.includes('.')) {
        text = text.replace(/0+$/, '');
        text = text.replace(/\.$/, '');
      }
      if (text === '-0') text = '0';
      if (text === '0' && abs > 0) return CalcFormat.scientific(v);
      return grouping ? CalcFormat.group(text) : text;
    },
    scientific(v) {
      const text = v.toExponential(CalcFormat.maxDigits - 4);
      const parts = text.split('e');
      let mant = parts[0];
      if (mant.includes('.')) mant = mant.replace(/0+$/, '').replace(/\.$/, '');
      const exp = parts[1].replace('+', '');
      return mant + 'e' + exp;
    },
    group(text) {
      const neg = text.startsWith('-') || text.startsWith(MINUS);
      const body = neg ? text.substring(1) : text;
      const dot = body.indexOf('.');
      const intPart = dot < 0 ? body : body.substring(0, dot);
      const frac = dot < 0 ? '' : body.substring(dot);
      let buf = '';
      for (let k = 0; k < intPart.length; k++) {
        if (k > 0 && (intPart.length - k) % 3 === 0) buf += ',';
        buf += intPart[k];
      }
      return (neg ? MINUS : '') + buf + frac;
    },
  };

  /** calc_display.dart groupExpression: every number in an expression gets thousands separators. */
  function groupExpression(expr) {
    return expr.replace(/\d+(\.\d*)?/g, (m) => CalcFormat.group(m));
  }

  // ---------------------------------------------------------------- CalcInput (calc_input.dart)
  const CALC_KEYS = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9',
    'dot', 'add', 'sub', 'mul', 'div', 'percent', 'paren', 'sign', 'back', 'clear', 'equals',
    'sqrt', 'cbrt', 'square', 'power', 'reciprocal', 'pi', 'factorial', 'npr', 'ncr', 'abs', 'mod', 'ans'];

  class CalcInput {
    constructor() {
      this.expression = '';
      this.ans = 0;
      this.lastExpression = null;
      this.error = null;
      this._justEvaluated = false;
      this._signedResult = false;
      this._signedPrev = false;
      this._carried = null;
      this._carriedValue = null;
      this._lastDisplay = null;
    }
    static get maxLength() { return 80; }
    get displayExpression() { return this.shorten(this.expression); }
    get displayLastExpression() { return this.lastExpression === null ? null : this._lastDisplay; }
    shorten(e) {
      const c = this._carried, v = this._carriedValue;
      if (c === null || v === null || !e.startsWith(c)) return e;
      if (e.length > c.length && /[0-9.e]/.test(e[c.length])) return e;
      const shown = CalcFormat.format(v, false).split('-').join(MINUS);
      return shown + e.substring(c.length);
    }
    get isEmpty() { return this.expression.length === 0; }
    get preview() {
      if (this.expression.length === 0) return null;
      let e = this.expression;
      while (e.length > 0 && (CalcEngine.operators.has(e[e.length - 1]) || e.endsWith('(') || e.endsWith('√') ||
        e.endsWith('∛') || (e.endsWith('|') && CalcInput._openBar(e)))) {
        e = e.substring(0, e.length - 1);
      }
      if (e.length === 0) return null;
      return CalcEngine.evaluate(e, this.ans);
    }
    setExpression(value) {
      this.expression = value;
      this.lastExpression = null;
      this.error = null;
      this._justEvaluated = false;
      this._carried = null;
      this._signedResult = false;
    }
    /** Returns the evaluation when key is 'equals' (ok or failed), else null. */
    press(key) {
      this.error = null;
      this._signedPrev = this._signedResult;
      this._signedResult = false;
      this.lastExpression = null;
      switch (key) {
        case 'clear':
          this.expression = '';
          this.lastExpression = null;
          this._justEvaluated = false;
          this._carried = null;
          return null;
        case 'back':
          if (this._justEvaluated && this.expression.includes('e')) {
            this.expression = '';
            this._carried = null;
          } else if (this.expression.length > 0) {
            this.expression = this.expression.substring(0, this.expression.length - 1);
          }
          this._justEvaluated = false;
          return null;
        case 'equals': return this._equals();
        case 'sign': {
          const wasResult = this._justEvaluated || this._signedPrev;
          this._toggleSign();
          this._justEvaluated = false;
          this._signedResult = wasResult;
          return null;
        }
        case 'paren': this._paren(); return null;
        case 'percent':
          if (this._lastIsValue) this._append('%');
          this._justEvaluated = false;
          return null;
        case 'add': case 'sub': case 'mul': case 'div':
          this._operator(CalcInput._opSymbol(key));
          return null;
        case 'dot': this._dot(); return null;
        case 'sqrt': this._root('√'); return null;
        case 'cbrt': this._root('∛'); return null;
        case 'abs': this._abs(); return null;
        case 'ans': this._value('A'); return null;
        case 'square': this._postfix('²'); return null;
        case 'factorial': this._postfix('!'); return null;
        case 'npr': case 'ncr': case 'mod': case 'power':
          if (this._lastIsValue) {
            this._wrapNegativeResult();
            this._operator(key === 'npr' ? 'P' : key === 'ncr' ? 'C' : key === 'mod' ? 'm' : '^');
          }
          return null;
        case 'reciprocal': this._reciprocal(); return null;
        case 'pi': this._value('π'); return null;
        default:
          this._digit(String(CALC_KEYS.indexOf(key)));
          return null;
      }
    }
    get _last() { return this.expression.length === 0 ? '' : this.expression[this.expression.length - 1]; }
    get _lastIsDigit() { return this._last.length > 0 && '0123456789'.includes(this._last); }
    get _lastIsValue() { return this._lastIsDigit || this._last === '.' || this._closesValue; }
    get _closesValue() {
      return this._last.length > 0 && (')%²!πA'.includes(this._last) || (this._last === '|' && !CalcInput._openBar(this.expression)));
    }
    static _openBar(e) { return count(e, '|') % 2 === 1; }
    _currentNumber() { const m = /[0-9.]*$/.exec(this.expression); return m ? m[0] : ''; }
    _append(s) {
      if (this.expression.length + s.length > CalcInput.maxLength) return;
      this.expression += s;
    }
    _digit(d) {
      if (this._justEvaluated) { this.expression = ''; this._justEvaluated = false; this._carried = null; }
      if (this._closesValue) this._append('×');
      const num = this._currentNumber();
      if (num.split('.').join('').length >= 15) return;
      if (num === '0') this.expression = this.expression.substring(0, this.expression.length - 1);
      this._append(d);
    }
    _dot() {
      if (this._justEvaluated) { this.expression = ''; this._justEvaluated = false; this._carried = null; }
      const num = this._currentNumber();
      if (num.includes('.')) return;
      if (this._closesValue) this._append('×');
      this._append(num.length === 0 ? '0.' : '.');
    }
    _operator(op) {
      this._justEvaluated = false;
      const ex = this.expression;
      if (ex.length === 0) { if (op === MINUS) this._append(MINUS); return; }
      if (this._last === '(' || (this._last === '|' && CalcInput._openBar(ex))) {
        if (op === MINUS) this._append(MINUS);
        return;
      }
      if (op === MINUS && '^×÷'.includes(this._last)) { this._append(MINUS); return; }
      if (op === MINUS && this._last === MINUS && ex.length >= 2 && '^×÷'.includes(ex[ex.length - 2])) return;
      if (CalcEngine.operators.has(this._last)) {
        const before = ex.length >= 2 ? ex[ex.length - 2] : '';
        if (before === '(' || before === '') return;
        this.expression = this.expression.substring(0, this.expression.length - 1);
        if (CalcEngine.operators.has(this._last)) this.expression = this.expression.substring(0, this.expression.length - 1);
      }
      if (this._last === '.') this.expression = this.expression.substring(0, this.expression.length - 1);
      this._append(op);
    }
    /** true when the ( ) key would close a bracket now (for typing ")" on a keyboard) */
    get parenCloses() {
      const open = count(this.expression, '(') - count(this.expression, ')');
      return open > 0 && this._lastIsValue;
    }
    _paren() {
      if (this._justEvaluated) this._justEvaluated = false;
      const open = count(this.expression, '(') - count(this.expression, ')');
      if (open > 0 && this._lastIsValue) this._append(')');
      else {
        if (this._lastIsValue) this._append('×');
        this._append('(');
      }
    }
    get _resultLike() { return this._justEvaluated || this._signedPrev; }
    _wrapNegativeResult() {
      if (this._resultLike && this.expression.startsWith(MINUS)) {
        this.expression = '(' + this.expression + ')';
        this._carried = null;
      }
      this._justEvaluated = false;
    }
    _postfix(sym) {
      if (!this._lastIsValue) return;
      this._wrapNegativeResult();
      if (this._last === '.') this.expression = this.expression.substring(0, this.expression.length - 1);
      this._append(sym);
    }
    _root(sym) {
      if (this._resultLike) {
        this._justEvaluated = false;
        this._carried = null;
        this.expression = sym + '(' + this.expression + ')';
        return;
      }
      if (this._last === '.') this.expression = this.expression.substring(0, this.expression.length - 1);
      if (this._lastIsValue) this._append('×');
      this._append(sym);
    }
    _value(sym) {
      if (this._justEvaluated) { this.expression = ''; this._justEvaluated = false; this._carried = null; }
      if (this._last === '.') this.expression = this.expression.substring(0, this.expression.length - 1);
      if (this._lastIsValue) this._append('×');
      this._append(sym);
    }
    _abs() {
      if (this._resultLike) {
        this._justEvaluated = false;
        this._carried = null;
        this.expression = '|' + this.expression + '|';
        return;
      }
      if (this._last === '.') this.expression = this.expression.substring(0, this.expression.length - 1);
      if (this._lastIsValue) {
        if (CalcInput._openBar(this.expression)) { this._append('|'); return; }
        let start = this._operandStart();
        const ex = this.expression;
        if (start > 0 && ex[start - 1] === MINUS &&
          (start === 1 || '(|'.includes(ex[start - 2]) || CalcEngine.operators.has(ex[start - 2]))) start--;
        const wrapped = ex.substring(0, start) + '|' + ex.substring(start) + '|';
        if (wrapped.length <= CalcInput.maxLength) this.expression = wrapped;
        return;
      }
      this._append('|');
    }
    _reciprocal() {
      if (!this._lastIsValue) {
        if (this.expression.length === 0) this._append('1÷');
        return;
      }
      if (this._last === '.') this.expression = this.expression.substring(0, this.expression.length - 1);
      if (this._resultLike) {
        this._justEvaluated = false;
        this._carried = null;
        this.expression = '1÷(' + this.expression + ')';
        return;
      }
      const start = this._operandStart();
      const wrapped = this.expression.substring(0, start) + '(1÷' + this.expression.substring(start) + ')';
      if (wrapped.length > CalcInput.maxLength) return;
      this.expression = wrapped;
    }
    _operandStart() {
      const ex = this.expression;
      let i = ex.length;
      while (i > 0 && '%²!'.includes(ex[i - 1])) i--;
      if (i > 0 && ex[i - 1] === ')') {
        let depth = 0;
        while (i > 0) {
          const ch = ex[--i];
          if (ch === ')') depth++;
          if (ch === '(') depth--;
          if (depth === 0) break;
        }
      } else if (i > 0 && (ex[i - 1] === 'π' || ex[i - 1] === 'A')) {
        i--;
      } else if (i > 0 && ex[i - 1] === '|') {
        i--;
        while (i > 0 && ex[i - 1] !== '|') i--;
        if (i > 0) i--;
      } else {
        while (i > 0 && /[0-9.]/.test(ex[i - 1])) i--;
        if (i > 1 && (ex[i - 1] === '+' || ex[i - 1] === MINUS) && ex[i - 2] === 'e') {
          i -= 2;
          while (i > 0 && /[0-9.]/.test(ex[i - 1])) i--;
        }
      }
      while (i > 0 && '√∛'.includes(ex[i - 1])) i--;
      return i;
    }
    _toggleSign() {
      const ex = this.expression;
      const sci = /[0-9.]+e[+−]?[0-9]+$/.exec(ex);
      const num = sci ? sci[0] : this._currentNumber();
      const start = ex.length - num.length;
      if (num.length === 0) {
        if (ex.length === 0 || this._last === '(' || CalcEngine.operators.has(this._last)) {
          if (this._last === MINUS && (ex.length === 1 || ex[ex.length - 2] === '(' || CalcEngine.operators.has(ex[ex.length - 2]))) {
            this.expression = ex.substring(0, ex.length - 1);
          } else {
            this._append(MINUS);
          }
        }
        return;
      }
      const prev = start > 0 ? ex[start - 1] : '';
      const prevPrev = start > 1 ? ex[start - 2] : '';
      const isUnary = prev === MINUS && (start === 1 || prevPrev === '(' || CalcEngine.operators.has(prevPrev));
      if (isUnary) this.expression = ex.substring(0, start - 1) + num;
      else this.expression = ex.substring(0, start) + MINUS + num;
    }
    _equals() {
      if (this.expression.length === 0) return null;
      let e = this.expression;
      while (e.length > 0 && (CalcEngine.operators.has(e[e.length - 1]) || e.endsWith('√') || e.endsWith('∛'))) {
        e = e.substring(0, e.length - 1);
      }
      if (e.length === 0) return null;
      const r = CalcEngine.evaluate(e, this.ans);
      if (!r.ok) { this.error = r.error; return r; }
      const open = count(e, '(') - count(e, ')');
      this.lastExpression = e + ')'.repeat(open > 0 ? open : 0) + (CalcInput._openBar(e) ? '|' : '');
      this.ans = r.raw !== null ? r.raw : r.value;
      this._lastDisplay = this.shorten(this.lastExpression);
      const cleaned = r.value;
      const digits = String(cleaned).split('e')[0].replace(/[^0-9]/g, '');
      const kept = digits.length < 15 ? cleaned : (r.raw !== null ? r.raw : cleaned);
      this.expression = plain(kept);
      this._carried = this.expression;
      this._carriedValue = kept;
      this._justEvaluated = true;
      return r;
    }
    static _opSymbol(k) { return k === 'add' ? '+' : k === 'sub' ? MINUS : k === 'mul' ? '×' : '÷'; }
  }

  // ---------------------------------------------------------------- D (dnum.dart): n / 10^e, e >= 0
  const TEN = 10n;
  const pow10 = (k) => TEN ** BigInt(k);
  const bigAbs = (x) => (x < 0n ? -x : x);
  const SCALE = 40;
  class D {
    constructor(n, e = 0) {
      let m = n, k = e;
      if (m === 0n) { this.n = 0n; this.e = 0; return; }
      while (k > 0 && m % TEN === 0n) { m = m / TEN; k--; }
      if (k < 0) { m = m * pow10(-k); k = 0; }
      this.n = m; this.e = k;
    }
    static fromInt(v) { return new D(BigInt(v)); }
    static fromDouble(v) {
      if (!Number.isFinite(v)) throw new SyntaxError('not finite');
      if (v === 0) return D.zero;
      return D.parse(v.toPrecision(15));
    }
    static parse(s) {
      let text = s.trim();
      let neg = false;
      if (text.startsWith('-') || text.startsWith(MINUS)) { neg = true; text = text.substring(1); }
      else if (text.startsWith('+')) text = text.substring(1);
      let exp = 0;
      const ei = text.toLowerCase().indexOf('e');
      if (ei >= 0) {
        const t = text.substring(ei + 1);
        if (!/^[+-]?\d+$/.test(t)) throw new SyntaxError('bad exponent');
        exp = parseInt(t, 10);
        text = text.substring(0, ei);
      }
      const dot = text.indexOf('.');
      let frac = 0;
      if (dot >= 0) { frac = text.length - dot - 1; text = text.substring(0, dot) + text.substring(dot + 1); }
      if (text.length === 0) text = '0';
      if (!/^\d+$/.test(text)) throw new SyntaxError('bad number');
      let m = BigInt(text);
      if (neg) m = -m;
      return new D(m, frac - exp);
    }
    get isZero() { return this.n === 0n; }
    get isNegative() { return this.n < 0n; }
    get isInteger() { return this.e === 0; }
    get abs() { return this.n < 0n ? new D(-this.n, this.e) : this; }
    neg() { return new D(-this.n, this.e); }
    get _digits() { return bigAbs(this.n).toString().length; }
    get exponent10() { return this.isZero ? 0 : this._digits - this.e - 1; }
    add(o) {
      const k = this.e > o.e ? this.e : o.e;
      return new D(this.n * pow10(k - this.e) + o.n * pow10(k - o.e), k);
    }
    sub(o) { return this.add(o.neg()); }
    mul(o) { return new D(this.n * o.n, this.e + o.e).roundScale(SCALE + 20); }
    div(o) {
      const num = this.n * pow10(SCALE + 1 + o.e);
      const den = o.n * pow10(this.e);
      let q = num / den;
      const last = Number(bigAbs(q) % TEN);
      q = q / TEN;
      if (last >= 5) q += ((num < 0n) !== (den < 0n)) ? -1n : 1n;
      return new D(q, SCALE);
    }
    roundScale(s) {
      if (this.e <= s) return this;
      const div = pow10(this.e - s);
      let q = this.n / div;
      const r = bigAbs(this.n - q * div);
      if (r * 2n >= div) q += this.n < 0n ? -1n : 1n;
      return new D(q, s);
    }
    roundSig(sig) {
      if (this.isZero || this._digits <= sig) return this;
      const drop = this._digits - sig;
      const div = pow10(drop);
      let q = this.n / div;
      const r = bigAbs(this.n - q * div);
      if (r * 2n >= div) q += this.n < 0n ? -1n : 1n;
      return new D(q, this.e - drop);
    }
    powInt(k) {
      if (k === 0) return D.one;
      const ak = BigInt(Math.abs(k));
      const p = new D(this.n ** ak, this.e * Math.abs(k)).roundScale(SCALE + 20);
      return k > 0 ? p : D.one.div(p);
    }
    sqrt() {
      const v = this.roundScale(SCALE);
      const shift = 2 * SCALE - v.e;
      const r = D._isqrt(v.n * pow10(shift));
      return new D(r, SCALE);
    }
    static _isqrt(x) {
      if (x < 2n) return x;
      let r = 1n << BigInt((x.toString(2).length + 1) >> 1);
      for (;;) {
        const y = (r + x / r) >> 1n;
        if (y >= r) return r;
        r = y;
      }
    }
    toDouble() { return Number(this.toPlainString()); }
    toPlainString(minus = '-') {
      const digits = bigAbs(this.n).toString();
      let s = digits;
      if (this.e > 0) {
        s = digits.padStart(this.e + 1, '0');
        s = s.substring(0, s.length - this.e) + '.' + s.substring(s.length - this.e);
      }
      return this.n < 0n ? minus + s : s;
    }
    compareTo(o) {
      const k = this.e > o.e ? this.e : o.e;
      const a = this.n * pow10(k - this.e), b = o.n * pow10(k - o.e);
      return a < b ? -1 : a > b ? 1 : 0;
    }
    equals(o) { return this.n === o.n && this.e === o.e; }
    toString() { return this.toPlainString(); }
  }
  D.zero = new D(0n, 0);
  D.one = new D(1n, 0);

  // ---------------------------------------------------------------- SciEngine (sci_engine.dart)
  const SCI_ERR = { syntax: 'syntax', divideByZero: 'divideByZero', domain: 'domain', overflow: 'overflow' };
  class SciFail { constructor(error) { this.error = error; } }
  const sfail = (e) => { throw new SciFail(e); };
  const SCI_FUNCTIONS = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh',
    'asinh', 'acosh', 'atanh', 'log', 'ln', '√', '∛', 'abs']);
  const LIMIT = D.parse('1e100');
  const ANGLES = ['deg', 'rad', 'grad'];

  class SciEngine {
    constructor() { this.angle = 'deg'; this.ans = D.zero; }
    evaluate(expr) {
      try {
        const p = new SciParser(SciEngine._tokenize(expr), this);
        const v = p.parseAll();
        SciEngine._check(v);
        return { ok: true, value: v, error: null };
      } catch (f) {
        if (f instanceof SciFail) return { ok: false, value: null, error: f.error };
        if (f instanceof SyntaxError || f instanceof RangeError) return { ok: false, value: null, error: SCI_ERR.syntax };
        throw f;
      }
    }
    static _check(v) { if (v.abs.compareTo(LIMIT) >= 0) sfail(SCI_ERR.overflow); }
    static _tokenize(s) {
      const out = [];
      let i = 0;
      const digit = (c) => c.charCodeAt(0) >= 48 && c.charCodeAt(0) <= 57;
      while (i < s.length) {
        const c = s[i];
        if (c === ' ') i++;
        else if (digit(c) || c === '.') {
          let j = i, dots = 0;
          while (j < s.length && (digit(s[j]) || s[j] === '.')) { if (s[j] === '.') dots++; j++; }
          if (dots > 1) sfail(SCI_ERR.syntax);
          if (j < s.length && s[j] === 'E') {
            let k = j + 1;
            if (k < s.length && (s[k] === '-' || s[k] === MINUS || s[k] === '+')) k++;
            const start = k;
            while (k < s.length && digit(s[k])) k++;
            if (k === start) sfail(SCI_ERR.syntax);
            out.push(s.substring(i, j) + 'e' + s.substring(j + 1, k).split(MINUS).join('-'));
            i = k;
          } else { out.push(s.substring(i, j)); i = j; }
        } else if ('+−×÷^!%()πePC'.includes(c) && c !== 'A') {
          out.push(c); i++;
        } else if (s.startsWith('Ans', i)) { out.push('Ans'); i += 3; }
        else if (s.startsWith('ʸ√', i)) { out.push('ʸ√'); i += 2; }
        else if (c === '√' || c === '∛') { out.push(c); i++; }
        else if (c === '-' || c === '*' || c === '/') { out.push(c === '-' ? MINUS : c === '*' ? '×' : '÷'); i++; }
        else {
          let j = i;
          while (j < s.length && s.charCodeAt(j) >= 97 && s.charCodeAt(j) <= 122) j++;
          const word = s.substring(i, j);
          if (word.length === 0 || !SCI_FUNCTIONS.has(word)) sfail(SCI_ERR.syntax);
          out.push(word); i = j;
        }
      }
      return out;
    }
    _toDegrees(x) {
      switch (this.angle) {
        case 'deg': return x;
        case 'grad': return x.mul(D.parse('0.9'));
        default: return D.fromDouble(x.toDouble() * 180 / Math.PI);
      }
    }
    _toRadians(x) {
      switch (this.angle) {
        case 'deg': return x.toDouble() * Math.PI / 180;
        case 'grad': return x.toDouble() * Math.PI / 200;
        default: return x.toDouble();
      }
    }
    _fromRadians(r) {
      switch (this.angle) {
        case 'deg': return D.fromDouble(r * 180 / Math.PI);
        case 'grad': return D.fromDouble(r * 200 / Math.PI);
        default: return D.fromDouble(r);
      }
    }
    static _tidy(v) { if (Math.abs(v) < 1e-14) return D.zero; return D.fromDouble(v); }
    _exactTrig(fn, x) {
      if (this.angle === 'rad') return null;
      const deg = this._toDegrees(x);
      if (!deg.isInteger) return null;
      const k = Number(deg.n % 360n);
      const a = k < 0 ? k + 360 : k;
      const t = (m) => (m[a] === undefined ? null : D.parse(m[a]));
      switch (fn) {
        case 'sin': return t({ 0: '0', 30: '0.5', 90: '1', 150: '0.5', 180: '0', 210: '-0.5', 270: '-1', 330: '-0.5' });
        case 'cos': return t({ 0: '1', 60: '0.5', 90: '0', 120: '-0.5', 180: '-1', 240: '-0.5', 270: '0', 300: '0.5' });
        case 'tan':
          if (a === 90 || a === 270) sfail(SCI_ERR.domain);
          return t({ 0: '0', 45: '1', 135: '-1', 180: '0', 225: '1', 315: '-1' });
      }
      return null;
    }
    call(fn, x) {
      const v = x.toDouble();
      switch (fn) {
        case 'sin': case 'cos': case 'tan': {
          const exact = this._exactTrig(fn, x);
          if (exact !== null) return exact;
          const r = this._toRadians(x);
          return SciEngine._tidy(fn === 'sin' ? Math.sin(r) : fn === 'cos' ? Math.cos(r) : Math.tan(r));
        }
        case 'asin':
          if (v < -1 || v > 1) sfail(SCI_ERR.domain);
          return this._fromRadians(Math.asin(v));
        case 'acos':
          if (v < -1 || v > 1) sfail(SCI_ERR.domain);
          return this._fromRadians(Math.acos(v));
        case 'atan': return this._fromRadians(Math.atan(v));
        case 'sinh': return SciEngine._tidy((Math.exp(v) - Math.exp(-v)) / 2);
        case 'cosh': return SciEngine._tidy((Math.exp(v) + Math.exp(-v)) / 2);
        case 'tanh': {
          if (v > 20) return D.one;
          if (v < -20) return D.one.neg();
          const a = Math.exp(v), b = Math.exp(-v);
          return SciEngine._tidy((a - b) / (a + b));
        }
        case 'asinh': return SciEngine._tidy(Math.log(v + Math.sqrt(v * v + 1)));
        case 'acosh':
          if (v < 1) sfail(SCI_ERR.domain);
          return SciEngine._tidy(Math.log(v + Math.sqrt(v * v - 1)));
        case 'atanh':
          if (v <= -1 || v >= 1) sfail(SCI_ERR.domain);
          return SciEngine._tidy(0.5 * Math.log((1 + v) / (1 - v)));
        case 'log': {
          if (x.isNegative || x.isZero) sfail(SCI_ERR.domain);
          const p = SciEngine._powerOfTen(x);
          if (p !== null) return D.fromInt(p);
          return D.fromDouble(Math.log(v) / Math.LN10);
        }
        case 'ln':
          if (x.isNegative || x.isZero) sfail(SCI_ERR.domain);
          if (x.equals(D.one)) return D.zero;
          return D.fromDouble(Math.log(v));
        case '√':
          if (x.isNegative) sfail(SCI_ERR.domain);
          return x.sqrt();
        case '∛':
          return D.fromDouble(v < 0 ? -Math.pow(-v, 1 / 3) : Math.pow(v, 1 / 3));
        case 'abs': return x.abs;
      }
      return sfail(SCI_ERR.syntax);
    }
    static _powerOfTen(x) {
      const an = bigAbs(x.n);
      if (an !== pow10(an.toString().length - 1) && an !== 1n) return null;
      const digits = x.n.toString().length; // Dart: n.toString().length (counts the '-' sign)
      return digits - 1 - x.e;
    }
    power(a, b) {
      if (b.isInteger) {
        if (bigAbs(b.n) > 2000n) {
          if (a.isZero || a.abs.equals(D.one)) {
            if (a.isZero) { if (b.isNegative) sfail(SCI_ERR.divideByZero); return D.zero; }
            return (a.isNegative && (bigAbs(b.n) % 2n === 1n)) ? a : D.one;
          }
          sfail(SCI_ERR.overflow);
        }
        const k = Number(b.n);
        if (a.isZero) {
          if (k < 0) sfail(SCI_ERR.divideByZero);
          return k === 0 ? D.one : D.zero;
        }
        const est = a.exponent10 * k;
        if (est > 100) sfail(SCI_ERR.overflow);
        if (est < -400) return D.zero;
        return a.powInt(k);
      }
      if (a.isNegative) sfail(SCI_ERR.domain);
      if (a.isZero) return D.zero;
      const r = Math.pow(a.toDouble(), b.toDouble());
      if (!Number.isFinite(r)) sfail(SCI_ERR.overflow);
      return D.fromDouble(r);
    }
    nthRoot(x, y) {
      if (y.isZero) sfail(SCI_ERR.divideByZero);
      if (x.isNegative) {
        if (y.isInteger && (bigAbs(y.n) % 2n === 1n)) return this.nthRoot(x.neg(), y).neg();
        sfail(SCI_ERR.domain);
      }
      if (x.isZero) return D.zero;
      const r = D.fromDouble(Math.pow(x.toDouble(), 1 / y.toDouble()));
      if (y.isInteger && Math.abs(Number(y.n)) < 100) {
        const k = Number(y.n);
        if (k > 0 && this.power(r, y).equals(x)) return r;
      }
      return r;
    }
    factorial(x) {
      if (!x.isInteger || x.isNegative) sfail(SCI_ERR.domain);
      if (x.compareTo(D.fromInt(69)) > 0) sfail(SCI_ERR.overflow);
      let r = 1n;
      for (let i = 2; i <= Number(x.n); i++) r *= BigInt(i);
      return new D(r);
    }
    permutations(n, r) {
      this._checkNr(n, r);
      let res = 1n;
      for (let i = 0; i < Number(r.n); i++) res *= (n.n - BigInt(i));
      return new D(res);
    }
    combinations(n, r) {
      this._checkNr(n, r);
      const rn = Number(r.n), nr = Number(n.n - r.n);
      const k = rn > nr ? nr : rn;
      let res = 1n;
      for (let i = 1; i <= k; i++) res = res * (n.n - BigInt(k - i)) / BigInt(i);
      return new D(res);
    }
    _checkNr(n, r) {
      if (!n.isInteger || !r.isInteger || n.isNegative || r.isNegative || r.compareTo(n) > 0) sfail(SCI_ERR.domain);
      if (n.compareTo(D.fromInt(1000)) > 0) sfail(SCI_ERR.overflow);
    }
  }

  class SciParser {
    constructor(t, eng) { this.t = t; this.eng = eng; this.i = 0; this._depth = 0; }
    get peek() { return this.i < this.t.length ? this.t[this.i] : null; }
    parseAll() {
      if (this.t.length === 0) sfail(SCI_ERR.syntax);
      const v = this._sum();
      if (this.i !== this.t.length) sfail(SCI_ERR.syntax);
      return v;
    }
    _sum() {
      let v = this._product();
      while (this.peek === '+' || this.peek === MINUS) {
        const op = this.t[this.i++];
        const r = this._product();
        v = op === '+' ? v.add(r) : v.sub(r);
        SciEngine._check(v);
      }
      return v;
    }
    _startsValue(s) {
      if (s === null) return false;
      if (s === '(' || s === 'π' || s === 'e' || s === 'Ans') return true;
      if (SCI_FUNCTIONS.has(s)) return true;
      const c = s.charCodeAt(0);
      return (c >= 48 && c <= 57) || s[0] === '.';
    }
    _product() {
      let v = this._unary();
      for (;;) {
        const p = this.peek;
        if (p === '×' || p === '÷') {
          this.i++;
          const r = this._unary();
          if (p === '×') v = v.mul(r);
          else {
            if (r.isZero) sfail(SCI_ERR.divideByZero);
            v = v.div(r);
          }
          SciEngine._check(v);
        } else if (this._startsValue(p)) {
          v = v.mul(this._unary());
          SciEngine._check(v);
        } else return v;
      }
    }
    _unary() {
      const p = this.peek;
      if (p === MINUS) { this.i++; return this._unary().neg(); }
      if (p === '+') { this.i++; return this._unary(); }
      return this._power();
    }
    _power() {
      let base = this._postfix();
      const p = this.peek;
      if (p === '^') { this.i++; base = this.eng.power(base, this._unary()); }
      else if (p === 'ʸ√') { this.i++; base = this.eng.nthRoot(base, this._unary()); }
      else if (p === 'P' || p === 'C') {
        this.i++;
        const r = this._unary();
        base = p === 'P' ? this.eng.permutations(base, r) : this.eng.combinations(base, r);
      }
      SciEngine._check(base);
      return base;
    }
    _postfix() {
      let v = this._primary();
      for (;;) {
        const p = this.peek;
        if (p === '!') { this.i++; v = this.eng.factorial(v); }
        else if (p === '%') { this.i++; v = v.div(D.fromInt(100)); }
        else return v;
      }
    }
    _primary() {
      const p = this.peek;
      if (p === null) sfail(SCI_ERR.syntax);
      this.i++;
      if (p === '(') return this._group();
      if (p === 'π') return D.parse('3.14159265358979323846264338327950288');
      if (p === 'e') return D.parse('2.71828182845904523536028747135266250');
      if (p === 'Ans') return this.eng.ans;
      if (SCI_FUNCTIONS.has(p)) {
        if (this.peek !== '(') sfail(SCI_ERR.syntax);
        this.i++;
        const arg = this._group();
        return this.eng.call(p, arg);
      }
      const c = p.charCodeAt(0);
      if ((c >= 48 && c <= 57) || p[0] === '.') {
        if (p === '.') sfail(SCI_ERR.syntax);
        return D.parse(p);
      }
      return sfail(SCI_ERR.syntax);
    }
    _group() {
      if (++this._depth > 50) sfail(SCI_ERR.syntax);
      const v = this._sum();
      this._depth--;
      if (this.peek === ')') this.i++;
      else if (this.peek !== null) sfail(SCI_ERR.syntax);
      return v;
    }
  }

  // ---------------------------------------------------------------- SciFormat
  const FORMATS = ['normal', 'sci', 'eng'];
  const SciFormat = {
    maxDigits: 12,
    format(v, mode = 'normal', sig = 12, grouping = true) {
      if (v.isZero) return '0';
      const r = v.roundSig(sig);
      const exp = r.exponent10;
      if (mode === 'normal' && exp < 12 && exp >= -9) {
        const pl = trimZeros(r.toPlainString(MINUS));
        return grouping ? SciFormat.group(pl) : pl;
      }
      const neg = r.isNegative;
      const digits = bigAbs(r.n).toString();
      let shift = 0;
      if (mode === 'eng') shift = ((exp % 3) + 3) % 3;
      const intLen = 1 + shift;
      const d = digits.padEnd(intLen, '0');
      let mant = d.length > intLen ? d.substring(0, intLen) + '.' + d.substring(intLen) : d;
      mant = trimZeros(mant);
      const e = exp - shift;
      return (neg ? MINUS : '') + mant + 'E' + e;
    },
    group(text) { return CalcFormat.group(text); },
  };

  // ---------------------------------------------------------------- SciInput (sci_input.dart)
  const SCI_BINARY = new Set(['+', MINUS, '×', '÷', '^', 'ʸ√', 'P', 'C']);
  class SciInput {
    constructor() { this.expr = ''; this.lastExpr = null; this._signedAns = false; }
    append(text) {
      let t = this.expr;
      if (this.lastExpr !== null) {
        const isOp = SCI_BINARY.has(text) || text.startsWith('^') || text === '!' || text === '%';
        t = isOp ? 'Ans' : '';
        this.lastExpr = null;
      }
      const postfix = text.startsWith('^') || text === '!' || text === '%';
      if (this._signedAns && postfix && t === MINUS + 'Ans') t = '(' + MINUS + 'Ans)';
      if (t.length + text.length > 120) return;
      this._signedAns = false;
      this.expr = t + text;
    }
    typeNumber(ch) {
      if (ch === '.') {
        const m = /[0-9.]*$/.exec(this.expr);
        if (m && m[0].includes('.') && this.lastExpr === null) return;
      }
      this.append(ch);
    }
    backspace() {
      this._signedAns = false;
      if (this.lastExpr !== null) { this.lastExpr = null; return; }
      if (this.expr.length === 0) return;
      for (const f of ['asinh(', 'acosh(', 'atanh(', 'sinh(', 'cosh(', 'tanh(', 'asin(', 'acos(', 'atan(', 'sin(', 'cos(', 'tan(', 'log(', 'ln(', 'abs(', '√(', '∛(', 'Ans', 'ʸ√']) {
        if (this.expr.endsWith(f)) { this.expr = this.expr.substring(0, this.expr.length - f.length); return; }
      }
      this.expr = this.expr.substring(0, this.expr.length - 1);
    }
    toggleSign() {
      let fromResult = false;
      if (this.lastExpr !== null) { this.expr = 'Ans'; this.lastExpr = null; fromResult = true; }
      const wasSigned = this._signedAns;
      this._signedAns = false;
      const m = /[0-9.]+(E[−+]?[0-9]+)?$/.exec(this.expr) || /Ans$|[πe]$/.exec(this.expr);
      if (m === null) { this.append(MINUS); return; }
      const start = m.index;
      const before = this.expr.substring(0, start);
      const isNeg = before.endsWith(MINUS) && (before.length === 1 || /[+−×÷^(PC]$|ʸ√$/.test(before.substring(0, before.length - 1)));
      if (isNeg) this.expr = before.substring(0, before.length - 1) + this.expr.substring(start);
      else this.expr = before + MINUS + this.expr.substring(start);
      this._signedAns = (fromResult || wasSigned) && (this.expr === MINUS + 'Ans' || this.expr === 'Ans');
    }
  }

  // ---------------------------------------------------------------- page controllers
  const ERROR_TEXT = {
    divideByZero: 'ไม่สามารถหารด้วยศูนย์ได้',
    syntax: 'รูปแบบสมการไม่ถูกต้อง',
    overflow: 'ตัวเลขใหญ่เกินกว่าจะคำนวณได้',
  };

  /** DailyCraft: calculator_screen.dart */
  class DailyPage {
    constructor() { this.input = new CalcInput(); this.kind = 'daily'; this.history = null; }
    press(id) {
      this.history = null;
      const r = this.input.press(id);
      if (id === 'equals' && r !== null && r.ok && this.input.lastExpression !== null &&
        this.input.lastExpression !== this.input.expression) {
        this.history = { e: this.input.displayLastExpression, r: CalcFormat.format(r.value, false) };
      }
    }
    get resultText() {
      const inp = this.input;
      if (inp.lastExpression !== null) {
        const v = CalcEngine.evaluate(inp.expression).value;
        return CalcFormat.format(v === null ? 0 : v);
      }
      const p = inp.preview;
      if (p === null) return '0';
      if (!p.ok) return inp.expression.length === 0 ? '0' : '';
      return CalcFormat.format(p.value);
    }
    get expressionText() {
      const inp = this.input;
      return inp.lastExpression !== null ? inp.displayLastExpression + ' =' : inp.displayExpression;
    }
    snap() {
      const err = this.input.error;
      return { expression: groupExpression(this.expressionText), result: err !== null ? '' : this.resultText, error: err !== null ? ERROR_TEXT[err] : '' };
    }
    /** a history row tapped: calculator_screen.dart _useValue */
    useValue(value) {
      const e = this.input.expression;
      const last = e.length === 0 ? '' : e[e.length - 1];
      const insert = value.split(',').join('').split('-').join(MINUS);
      if (CalcEngine.operators.has(last) || last === '(') {
        const needsParens = insert.startsWith(MINUS);
        this.input.setExpression(e + (needsParens ? '(' + insert + ')' : insert));
      } else this.input.setExpression(insert);
    }
    get copyText() { return this.resultText.split(',').join('').split(MINUS).join('-'); }
    /** the result "=" just made (for history/steps) */
    get justEvaluated() { return this.input.lastExpression !== null; }
  }

  /** MathCraft calculator: general_tab.dart (same engine as Daily, math rows, Ans) */
  class MathPage extends DailyPage {
    constructor() { super(); this.kind = 'math'; }
    static shown(e) { return e.split('m').join(' mod ').split('A').join('Ans'); }
    press(id) {
      this.history = null;
      const r = this.input.press(id);
      if (id === 'equals' && r !== null && r.ok && this.input.lastExpression !== null &&
        this.input.lastExpression !== this.input.expression) {
        this.history = { e: MathPage.shown(this.input.lastExpression), r: CalcFormat.format(r.value, false) };
      }
    }
    get resultText() {
      const inp = this.input;
      if (inp.lastExpression !== null) {
        const v = CalcEngine.evaluate(inp.expression, inp.ans).value;
        return CalcFormat.format(v === null ? 0 : v);
      }
      const p = inp.preview;
      if (p === null) return '0';
      if (!p.ok) return inp.expression.length === 0 ? '0' : '';
      return CalcFormat.format(p.value);
    }
    get expressionText() {
      const inp = this.input;
      return MathPage.shown(inp.lastExpression !== null ? inp.lastExpression + ' =' : inp.expression);
    }
  }

  /** SciCraft portrait: sci_screen.dart */
  class SciPage {
    constructor() {
      this.kind = 'sci';
      this.engine = new SciEngine();
      this.k = new SciInput();
      this.error = null;
      this.result = null;
      this.shift = false;
      this.hyp = false;
      this.format = 'normal';
      this.memory = D.zero;
      this.history = null;
    }
    get expr() { return this.k.expr; }
    set expr(v) { this.k.expr = v; }
    get lastExpr() { return this.k.lastExpr; }
    set lastExpr(v) { this.k.lastExpr = v; }
    _append(text) { this.error = null; this.k.append(text); }
    _equals() {
      if (this.expr.length === 0) return;
      this.engine.ans = this.result !== null ? this.result : this.engine.ans;
      const r = this.engine.evaluate(this.expr);
      if (!r.ok) { this.error = r.error; return; }
      this.result = r.value;
      this.engine.ans = r.value;
      this.lastExpr = this.expr;
      const shown = SciFormat.format(r.value, this.format);
      if (this.expr !== shown) this.history = { e: this.expr, r: shown, m: this.angleLabel };
    }
    get _current() {
      if (this.lastExpr !== null) return this.result;
      if (this.expr.length === 0) return this.result;
      const r = this.engine.evaluate(this.expr);
      return r.ok ? r.value : null;
    }
    /** which id a physical key sends given 2nd / hyp (sci_screen.dart _portraitFunctions) */
    resolve(physical) {
      switch (physical) {
        case 'sin': case 'cos': case 'tan':
          if (this.shift && this.hyp) return 'a' + physical + 'h';
          if (this.shift) return 'a' + physical;
          if (this.hyp) return physical + 'h';
          return physical;
        case 'log': return this.shift ? 'p10' : 'log';
        case 'ln': return this.shift ? 'pe' : 'ln';
        case 'sq': return this.shift ? 'cube' : 'sq';
        case 'pow': return this.shift ? 'root' : 'pow';
        case 'sqrt': return this.shift ? 'cbrt' : 'sqrt';
        case 'fact': return this.shift ? 'npr' : 'fact';
        case 'inv': return this.shift ? 'ncr' : 'inv';
      }
      return physical;
    }
    press(physical) {
      this.history = null;
      const id = this.resolve(physical);
      switch (id) {
        case 'ac': this.expr = ''; this.lastExpr = null; this.error = null; break;
        case 'del': this.error = null; this.k.backspace(); break;
        case 'eq': this._equals(); break;
        case 'neg': this.k.toggleSign(); break;
        case 'shift': this.shift = !this.shift; break;
        case 'hyp': this.hyp = !this.hyp; break;
        case 'drg': this.engine.angle = ANGLES[(ANGLES.indexOf(this.engine.angle) + 1) % 3]; break;
        case 'fmt': this.format = FORMATS[(FORMATS.indexOf(this.format) + 1) % 3]; break;
        case 'mc': this.memory = D.zero; break;
        case 'mr': this._append(this.memory.isZero ? '0' : SciFormat.format(this.memory, 'normal', 40, false)); break;
        case 'mp': { const v = this._current; if (v !== null) this.memory = this.memory.add(v); break; }
        case 'mm': { const v = this._current; if (v !== null) this.memory = this.memory.sub(v); break; }
        case 'pi': this._append('π'); break;
        case 'ee': this._append('e'); break;
        case 'ans': this._append('Ans'); break;
        case 'lp': this._append('('); break;
        case 'rp': this._append(')'); break;
        case 'exp': if (/[0-9.]$/.test(this.expr) && this.lastExpr === null) this._append('E'); break;
        case 'add': this._append('+'); break;
        case 'sub': this._append(MINUS); break;
        case 'mul': this._append('×'); break;
        case 'div': this._append('÷'); break;
        case 'pct': this._append('%'); break;
        case 'pow': this._append('^'); break;
        case 'root': this._append('ʸ√'); break;
        case 'sq': this._append('^2'); break;
        case 'cube': this._append('^3'); break;
        case 'inv': this._append('^' + MINUS + '1'); break;
        case 'fact': this._append('!'); break;
        case 'npr': this._append('P'); break;
        case 'ncr': this._append('C'); break;
        case 'sqrt': this._append('√('); break;
        case 'cbrt': this._append('∛('); break;
        case 'log': this._append('log('); break;
        case 'ln': this._append('ln('); break;
        case 'p10': this._append('10^('); break;
        case 'pe': this._append('e^('); break;
        case 'sin': case 'cos': case 'tan': case 'asin': case 'acos': case 'atan':
        case 'sinh': case 'cosh': case 'tanh': case 'asinh': case 'acosh': case 'atanh':
          this._append(id + '('); break;
        default:
          if (id.length === 1 && '0123456789.'.includes(id)) this.k.typeNumber(id);
      }
      if (id !== 'shift' && id !== 'hyp') { this.shift = false; this.hyp = false; }
    }
    get resultText() {
      if (this.lastExpr !== null && this.result !== null) return SciFormat.format(this.result, this.format);
      if (this.expr.length === 0) return '0';
      const r = this.engine.evaluate(this.expr);
      if (!r.ok) return '';
      return SciFormat.format(r.value, this.format);
    }
    get expressionText() { return this.lastExpr !== null ? this.lastExpr + ' =' : this.expr; }
    get displayError() {
      switch (this.error) {
        case null: return null;
        case 'divideByZero': return 'divideByZero';
        case 'overflow': return 'overflow';
        default: return 'syntax';
      }
    }
    get angleLabel() { return this.engine.angle === 'deg' ? 'DEG' : this.engine.angle === 'rad' ? 'RAD' : 'GRAD'; }
    get formatLabel() { return this.format === 'normal' ? 'NORM' : this.format === 'sci' ? 'SCI' : 'ENG'; }
    get memoryOn() { return !this.memory.isZero; }
    snap() {
      const err = this.displayError;
      return {
        expression: groupExpression(this.expressionText),
        result: err !== null ? '' : this.resultText,
        error: err !== null ? ERROR_TEXT[err] : '',
        state: { drg: this.angleLabel, fmt: this.formatLabel, shift: this.shift, hyp: this.hyp, mem: this.memoryOn },
      };
    }
    useValue(value) { this._append(value.split(',').join('')); }
    get copyText() { return this.resultText.split(',').join('').split(MINUS).join('-'); }
    get justEvaluated() { return this.lastExpr !== null; }
  }

  const api = {
    CalcEngine, CalcFormat, CalcInput, D, SciEngine, SciFormat, SciInput, groupExpression, ERROR_TEXT,
    DailyPage, MathPage, SciPage, CALC_KEYS, plain, dartMod,
    newPage(kind) { return kind === 'sci' ? new SciPage() : kind === 'math' ? new MathPage() : new DailyPage(); },
  };
  root.CraftEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
