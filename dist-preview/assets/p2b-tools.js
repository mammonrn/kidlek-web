/* p2b-tools.js ชุด P2-ข (15 Dec 2026): ร่างโดย gpt ผ่าน tq 3 ส่วน ตรวจและแก้โดย Claude
 * A: เศษส่วน จำนวนคละ ระบบสมการ (แก้ขั้นกำจัดตัวแปรเป็นตัวคูณจำนวนเต็ม) · B: สมการกำลังไม่เกิน 3 · C: ตัวต้านทาน สูตรเอมพิริคัล ตัวพิมพ์สูตรเคมี */
(function (root) {
  var parts = [];
  parts.push((function () {
  'use strict';

  var ZERO = BigInt(0);
  var ONE = BigInt(1);
  var TEN = BigInt(10);
  var MINUS = '−';

  function fail(message) {
    throw new Error(message);
  }

  function absBig(x) {
    return x < ZERO ? -x : x;
  }

  function signedBig(x) {
    return x < ZERO ? MINUS + String(-x) : String(x);
  }

  function gcd(a, b) {
    var t;
    a = absBig(a);
    b = absBig(b);
    while (b !== ZERO) {
      t = a % b;
      a = b;
      b = t;
    }
    return a;
  }

  function lcm(a, b) {
    if (a === ZERO || b === ZERO) {
      return ZERO;
    }
    return absBig((a / gcd(a, b)) * b);
  }

  function pow10(n) {
    var result = ONE;
    var base = TEN;
    while (n > 0) {
      if (n % 2 === 1) {
        result = result * base;
      }
      n = Math.floor(n / 2);
      if (n > 0) {
        base = base * base;
      }
    }
    return result;
  }

  function zeros(n) {
    return n > 0 ? new Array(n + 1).join('0') : '';
  }

  function expandDecimal(s) {
    var parts = s.toLowerCase().split('e');
    var mantissa = parts[0];
    var exponent;
    var point;
    var digits;

    if (parts.length === 1) {
      return mantissa;
    }

    exponent = Number(parts[1]);
    point = mantissa.indexOf('.');
    if (point < 0) {
      point = mantissa.length;
    }
    digits = mantissa.replace('.', '');
    point += exponent;

    if (point <= 0) {
      return '0.' + zeros(-point) + digits;
    }
    if (point >= digits.length) {
      return digits + zeros(point - digits.length);
    }
    return digits.slice(0, point) + '.' + digits.slice(point);
  }

  function groupThousands(s) {
    var first = s.length % 3;
    var result;
    var i;

    if (s.length <= 3) {
      return s;
    }
    if (first === 0) {
      first = 3;
    }
    result = s.slice(0, first);
    for (i = first; i < s.length; i += 3) {
      result += ',' + s.slice(i, i + 3);
    }
    return result;
  }

  function fmt(x, digits) {
    var negative;
    var s;
    var parts;
    var decimal;

    if (digits === undefined) {
      digits = 6;
    }

    if (typeof digits !== 'number' || !isFinite(digits) ||
        digits !== Math.floor(digits) || digits < 1 || digits > 100) {
      fail('จำนวนหลักนัยสำคัญต้องเป็นจำนวนเต็มตั้งแต่ 1 ถึง 100');
    }

    if (typeof x === 'bigint') {
      x = Number(x);
    }

    if (typeof x !== 'number' || x !== x) {
      fail('ค่าไม่ใช่ตัวเลข');
    }
    if (x === Infinity) {
      return '∞';
    }
    if (x === -Infinity) {
      return MINUS + '∞';
    }
    if (x === 0) {
      return '0';
    }

    negative = x < 0;
    s = expandDecimal(Math.abs(x).toPrecision(digits));
    parts = s.split('.');
    decimal = parts.length > 1 ? parts[1] : '';

    while (decimal.length && decimal.charAt(decimal.length - 1) === '0') {
      decimal = decimal.slice(0, -1);
    }

    s = groupThousands(parts[0]);
    if (decimal.length) {
      s += '.' + decimal;
    }

    return negative ? MINUS + s : s;
  }

  function asBigInt(x) {
    if (typeof x === 'bigint') {
      return x;
    }
    if (typeof x === 'number' && isFinite(x) && Math.floor(x) === x) {
      return BigInt(x);
    }
    if (typeof x === 'string' && /^[+−-]?[0-9]+$/.test(x)) {
      return BigInt(x.replace('−', '-'));
    }
    fail('ตัวเศษและตัวส่วนต้องเป็นจำนวนเต็ม');
  }

  function fractionMethodAdd(other) {
    return add(this, other);
  }

  function fractionMethodSub(other) {
    return sub(this, other);
  }

  function fractionMethodMul(other) {
    return mul(this, other);
  }

  function fractionMethodDiv(other) {
    return div(this, other);
  }

  function fractionMethodToString() {
    return toString(this);
  }

  function frac(n, d) {
    var factor;
    var result;

    if (d === undefined) {
      d = ONE;
    }

    n = asBigInt(n);
    d = asBigInt(d);

    if (d === ZERO) {
      fail('ส่วนต้องไม่เป็นศูนย์');
    }

    if (d < ZERO) {
      n = -n;
      d = -d;
    }

    factor = gcd(n, d);
    result = {
      n: n / factor,
      d: d / factor
    };

    Object.defineProperties(result, {
      add: { value: fractionMethodAdd },
      sub: { value: fractionMethodSub },
      mul: { value: fractionMethodMul },
      div: { value: fractionMethodDiv },
      toString: { value: fractionMethodToString }
    });

    return result;
  }

  function add(a, b) {
    var common = gcd(a.d, b.d);
    var left = b.d / common;
    var right = a.d / common;
    return frac(a.n * left + b.n * right, a.d * left);
  }

  function sub(a, b) {
    var common = gcd(a.d, b.d);
    var left = b.d / common;
    var right = a.d / common;
    return frac(a.n * left - b.n * right, a.d * left);
  }

  function mul(a, b) {
    var first = gcd(a.n, b.d);
    var second = gcd(b.n, a.d);
    return frac(
      (a.n / first) * (b.n / second),
      (a.d / second) * (b.d / first)
    );
  }

  function div(a, b) {
    if (b.n === ZERO) {
      fail('หารด้วยศูนย์ไม่ได้');
    }
    return mul(a, frac(b.d, b.n));
  }

  function toString(f) {
    if (f.d === ONE) {
      return signedBig(f.n);
    }
    return signedBig(f.n) + '/' + String(f.d);
  }

  function fracToMixed(f) {
    var magnitude = absBig(f.n);
    var whole = magnitude / f.d;
    var remainder = magnitude % f.d;
    var sign = f.n < ZERO ? MINUS : '';

    if (remainder === ZERO) {
      return sign + String(whole);
    }
    if (whole === ZERO) {
      return sign + String(remainder) + '/' + String(f.d);
    }
    return sign + String(whole) + ' ' +
      String(remainder) + '/' + String(f.d);
  }

  function fracToNumber(f) {
    var numerator;
    var denominator;
    var ns;
    var ds;
    var scaled;
    var exponent;
    var value;

    if (f.n === ZERO) {
      return 0;
    }

    numerator = Number(f.n);
    denominator = Number(f.d);

    if (isFinite(numerator) && isFinite(denominator)) {
      return numerator / denominator;
    }

    ns = String(absBig(f.n));
    ds = String(f.d);
    exponent = ns.length - ds.length;
    scaled = Number(ns.slice(0, 17)) / Number(ds.slice(0, 17));
    exponent += Math.min(ds.length, 17) - Math.min(ns.length, 17);

    value = Number(String(scaled) + 'e' + String(exponent));
    return f.n < ZERO ? -value : value;
  }

  function invalidFraction(text) {
    fail('อ่าน "' + text +
      '" เป็นเศษส่วนไม่ได้ ใช้รูปแบบ 3/4 หรือ 1 1/2');
  }

  function parseFractionDetails(text) {
    var original = String(text);
    var s;
    var match;
    var sign;
    var whole;
    var numerator;
    var denominator;
    var result;

    if (typeof text !== 'string') {
      invalidFraction(original);
    }

    s = text.trim().replace(/−/g, '-');

    match = /^(-?)([0-9]+)\s+([0-9]+)\/([0-9]+)$/.exec(s);
    if (match) {
      sign = match[1] === '-' ? -ONE : ONE;
      whole = BigInt(match[2]);
      numerator = BigInt(match[3]);
      denominator = BigInt(match[4]);
      result = frac(sign * (whole * denominator + numerator), denominator);

      return {
        kind: 'mixed',
        value: result,
        sign: sign,
        whole: whole,
        numerator: numerator,
        denominator: denominator,
        source: (sign < ZERO ? MINUS : '') +
          match[2] + ' ' + match[3] + '/' + match[4]
      };
    }

    match = /^(-?)([0-9]+)\/([0-9]+)$/.exec(s);
    if (match) {
      sign = match[1] === '-' ? -ONE : ONE;
      numerator = sign * BigInt(match[2]);
      denominator = BigInt(match[3]);

      return {
        kind: 'fraction',
        value: frac(numerator, denominator),
        numerator: numerator,
        denominator: denominator,
        source: s.replace('-', MINUS)
      };
    }

    match = /^(-?)([0-9]+)\.([0-9]+)$/.exec(s);
    if (match) {
      sign = match[1] === '-' ? -ONE : ONE;
      numerator = sign * BigInt(match[2] + match[3]);
      denominator = pow10(match[3].length);

      return {
        kind: 'decimal',
        value: frac(numerator, denominator),
        numerator: numerator,
        denominator: denominator,
        source: s.replace('-', MINUS)
      };
    }

    match = /^(-?)([0-9]+)$/.exec(s);
    if (match) {
      sign = match[1] === '-' ? -ONE : ONE;
      return {
        kind: 'integer',
        value: frac(sign * BigInt(match[2]), ONE),
        source: s.replace('-', MINUS)
      };
    }

    invalidFraction(original);
  }

  function parseFracText(text) {
    return parseFractionDetails(text).value;
  }

  function numberToFraction(x) {
    var s;
    var point;
    var sign;

    if (typeof x !== 'number' || !isFinite(x)) {
      fail('สัมประสิทธิ์และค่าคงที่ต้องเป็นจำนวนจริงที่มีค่าจำกัด');
    }

    if (x === 0) {
      return frac(ZERO, ONE);
    }

    sign = x < 0 ? -ONE : ONE;
    s = expandDecimal(String(Math.abs(x)));
    point = s.indexOf('.');

    if (point < 0) {
      return frac(sign * BigInt(s), ONE);
    }

    return frac(
      sign * BigInt(s.slice(0, point) + s.slice(point + 1)),
      pow10(s.length - point - 1)
    );
  }

  function rawFraction(n, d) {
    return signedBig(n) + '/' + String(d);
  }

  function operand(f) {
    var s = toString(f);
    return f.n < ZERO ? '(' + s + ')' : s;
  }

  function integerOperand(n) {
    return n < ZERO ? '(' + signedBig(n) + ')' : String(n);
  }

  function rawOperand(n, d) {
    var s = rawFraction(n, d);
    return n < ZERO ? '(' + s + ')' : s;
  }

  function mixedResult(f) {
    if (f.d === ONE || absBig(f.n) < f.d) {
      return null;
    }
    return fracToMixed(f);
  }

  function conversionStep(detail, steps) {
    var expression;
    var raw;
    var reduced = toString(detail.value);

    if (detail.kind === 'mixed') {
      expression = '(' + String(detail.whole) + ' × ' +
        String(detail.denominator) + ' + ' +
        String(detail.numerator) + ')/' + String(detail.denominator);

      if (detail.sign < ZERO) {
        expression = MINUS + expression;
      }

      raw = rawFraction(
        detail.sign * (detail.whole * detail.denominator + detail.numerator),
        detail.denominator
      );

      expression = 'แปลงจำนวนคละเป็นเศษเกิน: ' +
        detail.source + ' = ' + expression + ' = ' + raw;

      if (raw !== reduced) {
        expression += ' = ' + reduced;
      }
      steps.push(expression);
    } else if (detail.kind === 'decimal') {
      raw = rawFraction(detail.numerator, detail.denominator);
      expression = 'แปลงทศนิยมเป็นเศษส่วน: ' +
        detail.source + ' = ' + raw;

      if (raw !== reduced) {
        expression += ' = ' + reduced;
      }
      steps.push(expression);
    } else if (detail.kind === 'fraction') {
      raw = rawFraction(detail.numerator, detail.denominator);
      if (raw !== reduced) {
        steps.push('ตัดทอน: ' + raw + ' = ' + reduced);
      }
    }
  }

  function normalizeOperator(op) {
    if (op === '+' || op === '×' || op === '÷') {
      return op;
    }
    if (op === '-' || op === MINUS) {
      return MINUS;
    }
    if (op === '*') {
      return '×';
    }
    if (op === '/') {
      return '÷';
    }
    fail('เครื่องหมายคำนวณต้องเป็น +, −, × หรือ ÷');
  }

  function multiplyStep(a, b, op, steps) {
    var right = b;
    var result;
    var numerator;
    var denominator;
    var raw;
    var expression = 'ทำคูณหารก่อน: ' +
      toString(a) + ' ' + op + ' ' + operand(b);

    if (op === '÷') {
      if (b.n === ZERO) {
        fail('หารด้วยศูนย์ไม่ได้');
      }
      right = frac(b.d, b.n);
      expression += ' = ' + toString(a) + ' × ' + operand(right);
    }

    numerator = a.n * right.n;
    denominator = a.d * right.d;
    result = mul(a, right);
    raw = rawFraction(numerator, denominator);

    expression += ' = (' + signedBig(a.n) + ' × ' +
      integerOperand(right.n) + ')/(' + String(a.d) +
      ' × ' + String(right.d) + ') = ' + raw;

    if (raw !== toString(result)) {
      expression += ' = ' + toString(result);
    }

    steps.push(expression);
    return result;
  }

  function denominatorStep(f, multiplier, common, steps) {
    if (multiplier !== ONE) {
      steps.push(
        'ขยายเศษส่วน: ' + toString(f) + ' = (' +
        signedBig(f.n) + ' × ' + String(multiplier) + ')/(' +
        String(f.d) + ' × ' + String(multiplier) + ') = ' +
        rawFraction(f.n * multiplier, common)
      );
    }
  }

  function additionStep(a, b, op, steps) {
    var common = lcm(a.d, b.d);
    var leftMultiplier = common / a.d;
    var rightMultiplier = common / b.d;
    var leftNumerator = a.n * leftMultiplier;
    var rightNumerator = b.n * rightMultiplier;
    var numerator = op === '+' ?
      leftNumerator + rightNumerator :
      leftNumerator - rightNumerator;
    var result = frac(numerator, common);
    var raw = rawFraction(numerator, common);

    denominatorStep(a, leftMultiplier, common, steps);
    denominatorStep(b, rightMultiplier, common, steps);

    steps.push(
      'ทำส่วนให้เท่ากัน ค.ร.น. ของ ' + String(a.d) +
      ' และ ' + String(b.d) + ' คือ ' + String(common) +
      ': ' + toString(a) + ' ' + op + ' ' + operand(b) +
      ' = ' + rawFraction(leftNumerator, common) + ' ' +
      op + ' ' + rawOperand(rightNumerator, common) +
      ' = ' + raw
    );

    if (raw !== toString(result)) {
      steps.push('ตัดทอน: ' + raw + ' = ' + toString(result));
    }

    return result;
  }

  function fractionExpr(terms, ops) {
    var values = [];
    var operators = [];
    var steps = [];
    var detail;
    var result;
    var mixed;
    var i;

    if (!Array.isArray(terms) || terms.length < 2) {
      fail('กรอกเศษส่วนอย่างน้อย 2 จำนวน');
    }
    if (terms.length > 4) {
      fail('ได้ไม่เกิน 4 จำนวน');
    }
    if (!Array.isArray(ops) || ops.length !== terms.length - 1) {
      fail('จำนวนเครื่องหมายคำนวณไม่ถูกต้อง');
    }

    for (i = 0; i < terms.length; i += 1) {
      detail = parseFractionDetails(terms[i]);
      values.push(detail.value);
      conversionStep(detail, steps);
    }

    for (i = 0; i < ops.length; i += 1) {
      operators.push(normalizeOperator(ops[i]));
    }

    i = 0;
    while (i < operators.length) {
      if (operators[i] === '×' || operators[i] === '÷') {
        result = multiplyStep(
          values[i], values[i + 1], operators[i], steps
        );
        values.splice(i, 2, result);
        operators.splice(i, 1);
      } else {
        i += 1;
      }
    }

    result = values[0];
    for (i = 0; i < operators.length; i += 1) {
      result = additionStep(result, values[i + 1], operators[i], steps);
    }

    mixed = mixedResult(result);
    steps.push('คำตอบ = ' + toString(result));

    if (mixed !== null) {
      steps.push('เป็นจำนวนคละ = ' + mixed);
    }

    return {
      value: result,
      text: toString(result),
      mixed: mixed,
      decimal: fmt(fracToNumber(result), 6),
      steps: steps
    };
  }

  function toFractionText(x) {
    var limit = BigInt(10000);
    var target;
    var magnitude;
    var tolerance;
    var numerator;
    var denominator;
    var previousP = ZERO;
    var previousQ = ONE;
    var currentP = ONE;
    var currentQ = ZERO;
    var nextP;
    var nextQ;
    var quotient;
    var remainder;
    var multiplier;
    var bestP;
    var bestQ;
    var candidateP;
    var candidateQ;
    var firstError;
    var secondError;
    var result;
    var mixed;
    var output;

    if (typeof x !== 'number' || !isFinite(x) || Math.floor(x) === x) {
      return null;
    }

    magnitude = Math.abs(x);
    tolerance = 1e-9 * Math.max(1, magnitude);
    target = numberToFraction(magnitude);
    numerator = target.n;
    denominator = target.d;

    while (denominator !== ZERO) {
      quotient = numerator / denominator;
      nextP = previousP + quotient * currentP;
      nextQ = previousQ + quotient * currentQ;

      if (nextQ > limit) {
        break;
      }

      previousP = currentP;
      previousQ = currentQ;
      currentP = nextP;
      currentQ = nextQ;

      remainder = numerator % denominator;
      numerator = denominator;
      denominator = remainder;
    }

    bestP = currentP;
    bestQ = currentQ;

    if (denominator !== ZERO) {
      multiplier = (limit - previousQ) / currentQ;
      candidateP = previousP + multiplier * currentP;
      candidateQ = previousQ + multiplier * currentQ;

      firstError = absBig(target.n * bestQ - target.d * bestP);
      secondError = absBig(target.n * candidateQ - target.d * candidateP);

      if (secondError * bestQ < firstError * candidateQ) {
        bestP = candidateP;
        bestQ = candidateQ;
      }
    }

    result = frac(x < 0 ? -bestP : bestP, bestQ);

    if (Math.abs(x - fracToNumber(result)) >= tolerance) {
      return null;
    }

    output = {
      text: toString(result),
      exact: true
    };

    mixed = mixedResult(result);
    if (mixed !== null) {
      output.mixed = mixed;
    }

    return output;
  }

  function absoluteFraction(f) {
    return f.n < ZERO ? frac(-f.n, f.d) : f;
  }

  function isOne(f) {
    return f.n === ONE && f.d === ONE;
  }

  function appendTerm(expression, negative, term) {
    if (!expression) {
      return (negative ? MINUS : '') + term;
    }
    return expression + (negative ? ' − ' : ' + ') + term;
  }

  function equationText(row, names, substitutions, checking) {
    var expression = '';
    var coefficient;
    var magnitude;
    var term;
    var value;
    var i;

    for (i = 0; i < names.length; i += 1) {
      coefficient = row[i];
      if (coefficient.n === ZERO) {
        continue;
      }

      magnitude = absoluteFraction(coefficient);

      if (substitutions && substitutions[i] !== undefined) {
        value = substitutions[i];

        if (checking) {
          term = (isOne(magnitude) ? '' : toString(magnitude)) +
            '(' + toString(value) + ')';
          expression = appendTerm(expression, coefficient.n < ZERO, term);
        } else {
          value = mul(coefficient, value);
          term = toString(absoluteFraction(value));
          expression = appendTerm(expression, value.n < ZERO, term);
        }
      } else {
        term = (isOne(magnitude) ? '' : toString(magnitude)) + names[i];
        expression = appendTerm(expression, coefficient.n < ZERO, term);
      }
    }

    return (expression || '0') + ' = ' + toString(row[names.length]);
  }

  function equationReference(id) {
    return '(' + String(id) + ')';
  }

  function eliminationText(targetId, pivotId, factor) {
    var magnitude = absoluteFraction(factor);
    return equationReference(targetId) +
      (factor.n < ZERO ? ' + ' : ' − ') +
      (isOne(magnitude) ? '' : toString(magnitude) + ' × ') +
      equationReference(pivotId);
  }

  function intEliminationText(targetId, pivotId, factor) {
    var q = factor.d, p = factor.n < ZERO ? -factor.n : factor.n;
    return (q === ONE ? '' : q.toString() + ' × ') + equationReference(targetId) +
      (factor.n < ZERO ? ' + ' : ' − ') + (p === ONE ? '' : p.toString() + ' × ') + equationReference(pivotId);
  }

  function solutionText(name, value) {
    var result = name + ' = ' + toString(value);
    if (value.d !== ONE) {
      result += ' (≈ ' + fmt(fracToNumber(value), 6) + ')';
    }
    return result;
  }

  function solveLinearSystem(rows) {
    var names = ['x', 'y', 'z'];
    var matrix = [];
    var original = [];
    var identifiers = [];
    var pivots = [];
    var solutions = [];
    var values = {};
    var answers = [];
    var steps = [];
    var check = [];
    var n;
    var nextId;
    var rank = 0;
    var column;
    var pivot;
    var row;
    var factor;
    var temporary;
    var operation;
    var allZero;
    var rhs;
    var known;
    var equation;
    var sum;
    var i;
    var j;
    var k;

    if (!Array.isArray(rows) ||
        (rows.length !== 2 && rows.length !== 3)) {
      fail('กรอกระบบสมการที่มี 2 หรือ 3 ตัวแปร');
    }

    n = rows.length;
    names = names.slice(0, n);
    nextId = n + 1;

    for (i = 0; i < n; i += 1) {
      if (!Array.isArray(rows[i]) || rows[i].length !== n + 1) {
        fail('จำนวนสัมประสิทธิ์และค่าคงที่ในแต่ละสมการไม่ถูกต้อง');
      }

      row = [];
      for (j = 0; j <= n; j += 1) {
        row.push(numberToFraction(rows[i][j]));
      }

      matrix.push(row);
      original.push(row.slice());
      identifiers.push(i + 1);

      steps.push(
        'สมการ ' + equationReference(i + 1) + ': ' +
        equationText(row, names)
      );
    }

    for (column = 0; column < n && rank < n; column += 1) {
      pivot = rank;

      while (pivot < n && matrix[pivot][column].n === ZERO) {
        pivot += 1;
      }

      if (pivot === n) {
        continue;
      }

      if (pivot !== rank) {
        steps.push(
          'สลับสมการ ' + equationReference(identifiers[rank]) +
          ' กับ ' + equationReference(identifiers[pivot])
        );

        temporary = matrix[rank];
        matrix[rank] = matrix[pivot];
        matrix[pivot] = temporary;

        temporary = identifiers[rank];
        identifiers[rank] = identifiers[pivot];
        identifiers[pivot] = temporary;
      }

      pivots.push(column);

      for (i = rank + 1; i < n; i += 1) {
        if (matrix[i][column].n === ZERO) {
          continue;
        }

        // แบบที่ครูสอน: คูณด้วยจำนวนเต็มทั้งสองสมการ factor = p/q → q × (i) − p × (rank)
        factor = div(matrix[i][column], matrix[rank][column]);
        operation = intEliminationText(identifiers[i], identifiers[rank], factor);

        for (j = column; j <= n; j += 1) {
          matrix[i][j] = mul(frac(factor.d, ONE), sub(
            matrix[i][j],
            mul(factor, matrix[rank][j])
          ));
        }

        identifiers[i] = nextId;
        nextId += 1;

        steps.push(
          'กำจัด ' + names[column] + ': นำ ' + operation +
          ' ได้ ' + equationText(matrix[i], names) +
          ' … ' + equationReference(identifiers[i])
        );
      }

      rank += 1;
    }

    for (i = 0; i < n; i += 1) {
      allZero = true;

      for (j = 0; j < n; j += 1) {
        if (matrix[i][j].n !== ZERO) {
          allZero = false;
          break;
        }
      }

      if (allZero && matrix[i][n].n !== ZERO) {
        fail(n === 2 ?
          'ระบบสมการนี้ไม่มีคำตอบ (เส้นขนานกัน)' :
          'ระบบสมการนี้ไม่มีคำตอบ');
      }
    }

    if (rank < n) {
      fail('ระบบสมการนี้มีคำตอบมากมายไม่จำกัด');
    }

    for (i = rank - 1; i >= 0; i -= 1) {
      column = pivots[i];
      rhs = matrix[i][n];
      known = [];

      for (j = column + 1; j < n; j += 1) {
        if (matrix[i][j].n !== ZERO) {
          rhs = sub(rhs, mul(matrix[i][j], solutions[j]));
          known.push(names[j] + ' = ' + toString(solutions[j]));
        }
      }

      equation = equationText(matrix[i], names, solutions, false);
      solutions[column] = div(rhs, matrix[i][column]);

      if (known.length) {
        steps.push(
          'แทน ' + known.join(' และ ') + ' ใน ' +
          equationReference(identifiers[i]) + ': ' +
          equation + ' ได้ ' + names[column] +
          ' = ' + toString(solutions[column])
        );
      } else {
        steps.push(
          'จาก ' + equationReference(identifiers[i]) +
          ' ได้ ' + names[column] + ' = ' +
          toString(solutions[column])
        );
      }
    }

    for (i = 0; i < n; i += 1) {
      values[names[i]] = solutions[i];
      answers.push(solutionText(names[i], solutions[i]));
    }

    for (i = 0; i < n; i += 1) {
      sum = frac(ZERO, ONE);

      for (k = 0; k < n; k += 1) {
        sum = add(sum, mul(original[i][k], solutions[k]));
      }

      if (sum.n !== original[i][n].n || sum.d !== original[i][n].d) {
        fail('ตรวจสอบคำตอบไม่ผ่าน');
      }

      check.push(
        'ตรวจ ' + equationReference(i + 1) + ': ' +
        equationText(original[i], names, solutions, true) + ' ✓'
      );
    }

    return {
      values: values,
      text: answers.join(', '),
      steps: steps,
      check: check
    };
  }

  return {
    fmt: fmt,
    gcd: gcd,
    lcm: lcm,
    frac: frac,
    add: add,
    sub: sub,
    mul: mul,
    div: div,
    toString: toString,
    fracToMixed: fracToMixed,
    fracToNumber: fracToNumber,
    parseFracText: parseFracText,
    fractionExpr: fractionExpr,
    toFractionText: toFractionText,
    solveLinearSystem: solveLinearSystem
  };
})());
  parts.push((function () { 'use strict';

  var MINUS = '−';
  var EPS = 2.220446049250313e-16;

  function fmt(x, digits) {
    var s, parts, exponent, point, whole, fraction, result, i;

    if (digits === undefined) digits = 6;
    x = Number(x);

    if (x !== x) return 'ไม่ใช่จำนวน';
    if (x === Infinity) return '∞';
    if (x === -Infinity) return '−∞';
    if (x === 0) return '0';

    digits = Math.max(1, Math.min(21, Math.floor(Number(digits)) || 1));
    s = Math.abs(x).toPrecision(digits);
    parts = s.split('e');
    exponent = parts.length > 1 ? Number(parts[1]) : 0;
    s = parts[0];
    point = s.indexOf('.');
    if (point < 0) point = s.length;
    s = s.replace('.', '');
    point += exponent;

    if (point <= 0) {
      whole = '0';
      fraction = new Array(1 - point).join('0') + s;
    } else if (point >= s.length) {
      whole = s + new Array(point - s.length + 1).join('0');
      fraction = '';
    } else {
      whole = s.slice(0, point);
      fraction = s.slice(point);
    }

    while (fraction.length && fraction.charAt(fraction.length - 1) === '0') {
      fraction = fraction.slice(0, -1);
    }

    result = '';
    for (i = 0; i < whole.length; i++) {
      if (i && (whole.length - i) % 3 === 0) result += ',';
      result += whole.charAt(i);
    }

    if (fraction) result += '.' + fraction;
    return (x < 0 ? MINUS : '') + result;
  }

  function isInteger(x) {
    return isFinite(x) && Math.floor(x) === x;
  }

  function isDigit(ch) {
    return ch >= '0' && ch <= '9';
  }

  function degreeOf(coef) {
    var i;
    for (i = coef.length - 1; i > 0; i--) {
      if (coef[i] !== 0) return i;
    }
    return 0;
  }

  function checkDegree(coef) {
    var degree = degreeOf(coef);

    if (degree > 3) throw new Error('รองรับกำลังไม่เกิน 3');
    if (degree === 0) {
      if (coef[0] === 0) throw new Error('สมการเป็นจริงทุกค่า x');
      throw new Error('สมการนี้ไม่มีคำตอบ');
    }

    return degree;
  }

  function variable(power) {
    if (power === 3) return 'x³';
    if (power === 2) return 'x²';
    if (power === 1) return 'x';
    return '';
  }

  function polynomial(coef) {
    var result = '';
    var i, value, magnitude, term;

    for (i = coef.length - 1; i >= 0; i--) {
      value = coef[i];
      if (value === 0) continue;

      magnitude = Math.abs(value);
      term = (i && magnitude === 1 ? '' : fmt(magnitude)) + variable(i);

      if (result) {
        result += value < 0 ? ' − ' : ' + ';
      } else if (value < 0) {
        result += MINUS;
      }

      result += term;
    }

    return result || '0';
  }

  function badCharacter(ch) {
    throw new Error(
      'อ่านสมการไม่ได้ที่ "' + ch +
      '" ใช้รูปแบบเช่น 2x+3=7 หรือ x^2-5x+6=0'
    );
  }

  function parseSide(source) {
    var coef = [0, 0, 0, 0];
    var pos = 0;
    var length = source.length;
    var first = true;
    var sign, start, value, power, ch, hasNumber, hasDigit, multiplication;

    if (!length) badCharacter('');

    while (pos < length) {
      sign = 1;
      ch = source.charAt(pos);

      if (!first && ch !== '+' && ch !== '-') badCharacter(ch);

      while (pos < length) {
        ch = source.charAt(pos);
        if (ch === '-') {
          sign = -sign;
        } else if (ch !== '+') {
          break;
        }
        pos++;
      }

      if (pos >= length) badCharacter(source.charAt(length - 1));

      start = pos;
      hasDigit = false;

      while (isDigit(source.charAt(pos))) {
        hasDigit = true;
        pos++;
      }

      if (source.charAt(pos) === '.') {
        pos++;
        while (isDigit(source.charAt(pos))) {
          hasDigit = true;
          pos++;
        }
        if (!hasDigit) badCharacter('.');
      }

      hasNumber = pos > start;
      value = hasNumber ? Number(source.slice(start, pos)) : 1;

      if (!isFinite(value)) throw new Error('ตัวเลขมีค่ามากเกินไป');

      multiplication = source.charAt(pos);
      if (multiplication === '*' || multiplication === '·') {
        if (!hasNumber) badCharacter(multiplication);
        pos++;
        if (source.charAt(pos) !== 'x') {
          badCharacter(source.charAt(pos) || multiplication);
        }
      }

      power = 0;
      if (source.charAt(pos) === 'x') {
        pos++;
        power = 1;
        ch = source.charAt(pos);

        if (ch === '²' || ch === '³') {
          power = ch === '²' ? 2 : 3;
          pos++;
        } else if (ch === '^') {
          pos++;
          start = pos;

          while (isDigit(source.charAt(pos))) pos++;

          if (start === pos) badCharacter(source.charAt(pos) || '^');

          power = Number(source.slice(start, pos));
          if (power > 3) throw new Error('รองรับกำลังไม่เกิน 3');
        }
      } else if (!hasNumber) {
        badCharacter(source.charAt(pos));
      }

      coef[power] += sign * value;
      if (!isFinite(coef[power])) throw new Error('ตัวเลขมีค่ามากเกินไป');

      first = false;
    }

    return coef;
  }

  function parseEquation(text) {
    var source, equal, left, right, coef, degree, i;

    if (typeof text !== 'string') badCharacter('');

    if (text.indexOf('(') !== -1 || text.indexOf(')') !== -1) {
      throw new Error('ยังไม่รองรับวงเล็บ กระจายวงเล็บก่อน เช่น x^2 − 2x = 0');
    }

    source = text.replace(/\s/g, '').replace(/−/g, '-').replace(/X/g, 'x');
    equal = source.indexOf('=');

    if (equal !== -1 && equal !== source.lastIndexOf('=')) {
      badCharacter('=');
    }

    if (equal === -1) {
      left = parseSide(source);
      right = [0, 0, 0, 0];
    } else {
      if (equal === 0 || equal === source.length - 1) badCharacter('=');
      left = parseSide(source.slice(0, equal));
      right = parseSide(source.slice(equal + 1));
    }

    coef = [0, 0, 0, 0];
    for (i = 0; i < 4; i++) {
      coef[i] = left[i] - right[i];
      if (!isFinite(coef[i])) throw new Error('ตัวเลขมีค่ามากเกินไป');
      if (coef[i] === 0) coef[i] = 0;
    }

    degree = checkDegree(coef);

    return {
      coef: coef,
      degree: degree,
      steps: (polynomial(right) === '0' ? [] : ['ย้ายทุกพจน์ไปฝั่งซ้าย: ' + polynomial(left) +
          ' − (' + polynomial(right) + ') = 0']).concat(['จัดรูป: ' + polynomial(coef) + ' = 0'])
    };
  }

  function realRoot(value, mult) {
    var root = { re: value === 0 ? 0 : value, im: 0 };
    if (mult && mult > 1) root.mult = mult;
    return root;
  }

  function complexPair(re, im) {
    re = re === 0 ? 0 : re;
    im = Math.abs(im);
    return [
      { re: re, im: im },
      { re: re, im: -im }
    ];
  }

  function sortRoots(roots) {
    roots.sort(function (a, b) {
      if (a.im === 0 && b.im !== 0) return -1;
      if (a.im !== 0 && b.im === 0) return 1;
      if (a.re !== b.re) return a.re - b.re;
      return b.im - a.im;
    });
    return roots;
  }

  function mergeRoots(roots) {
    var result = [];
    var i, current, previous, scale;

    sortRoots(roots);

    for (i = 0; i < roots.length; i++) {
      current = roots[i];
      previous = result[result.length - 1];

      if (previous && previous.im === 0 && current.im === 0) {
        scale = Math.max(Math.abs(previous.re), Math.abs(current.re));
        if (previous.re === current.re ||
            Math.abs(previous.re - current.re) <= 32 * EPS * scale) {
          previous.mult = (previous.mult || 1) + (current.mult || 1);
          continue;
        }
      }

      result.push(current);
    }

    return result;
  }

  function imaginaryText(im) {
    return (Math.abs(im) === 1 ? '' : fmt(Math.abs(im))) + 'i';
  }

  function pairText(re, im) {
    return 'x = ' + (re === 0 ? '± ' : fmt(re) + ' ± ') + imaginaryText(im);
  }

  function rootsText(roots) {
    var parts = [];
    var i, root, next, text;

    for (i = 0; i < roots.length; i++) {
      root = roots[i];
      next = roots[i + 1];

      if (root.im === 0) {
        text = 'x = ' + fmt(root.re);
        if (root.mult === 2) text += ' (ซ้ำ)';
        if (root.mult === 3) text += ' (ซ้ำ 3 ครั้ง)';
        parts.push(text);
      } else if (next && next.re === root.re && next.im === -root.im) {
        parts.push(pairText(root.re, root.im));
        i++;
      } else {
        text = 'x = ';
        if (root.re !== 0) {
          text += fmt(root.re) + (root.im < 0 ? ' − ' : ' + ');
        } else if (root.im < 0) {
          text += MINUS;
        }
        parts.push(text + imaginaryText(root.im));
      }
    }

    return parts.join(' หรือ ');
  }

  function resultOf(roots, steps) {
    roots = mergeRoots(roots);
    return {
      roots: roots,
      text: rootsText(roots),
      steps: steps
    };
  }

  function solveLinear(a, b) {
    var x = -b / a;
    var steps = [
      polynomial([0, a]) + ' = ' + fmt(-b),
      'x = (' + fmt(-b) + ') ÷ ' + fmt(a) + ' = ' + fmt(x)
    ];

    return resultOf([realRoot(x)], steps);
  }

  function gcd(a, b) {
    var t;
    a = Math.abs(a);
    b = Math.abs(b);

    while (b !== 0) {
      t = a % b;
      a = b;
      b = t;
    }

    return a || 1;
  }

  function reducedFraction(n, d) {
    var divisor = gcd(n, d);

    if (d < 0) divisor = -divisor;

    return {
      n: n / divisor,
      d: d / divisor
    };
  }

  function fractionText(n, d) {
    var f = reducedFraction(n, d);
    return f.d === 1 ? fmt(f.n) : fmt(f.n) + '/' + fmt(f.d);
  }

  function factorText(fraction) {
    var term = fraction.d === 1 ? 'x' : fmt(fraction.d) + 'x';

    if (fraction.n > 0) term += ' − ' + fmt(fraction.n);
    if (fraction.n < 0) term += ' + ' + fmt(-fraction.n);

    return '(' + term + ')';
  }

  function quadraticFactors(a, b, squareRoot) {
    var first = reducedFraction(-b - squareRoot, 2 * a);
    var second = reducedFraction(-b + squareRoot, 2 * a);
    var multiplier = a / (first.d * second.d);
    var prefix = '';
    var temp;

    if (first.n / first.d > second.n / second.d) {
      temp = first;
      first = second;
      second = temp;
    }

    if (multiplier === -1) {
      prefix = MINUS;
    } else if (multiplier !== 1) {
      prefix = fmt(multiplier);
    }

    return prefix + factorText(first) + factorText(second);
  }

  function solveQuadratic(a, b, c) {
    var delta = b * b - 4 * a * c;
    var scale = Math.abs(b * b) + Math.abs(4 * a * c);
    var integerCoefficients = isInteger(a) && isInteger(b) && isInteger(c);
    var squareRoot, roots, steps, formula, re, im, q, first, second, text;
    var normalizedA, normalizedB, normalizedC, normalizer, normalizedDelta;

    if (!integerCoefficients && isFinite(scale) &&
        Math.abs(delta) <= 8 * EPS * scale) {
      delta = 0;
    }

    normalizedA = a;
    normalizedB = b;
    normalizedC = c;
    normalizedDelta = delta;
    normalizer = 1;

    if (!isFinite(delta) || (scale === 0 && (b !== 0 || c !== 0))) {
      normalizer = Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
      normalizedA = a / normalizer;
      normalizedB = b / normalizer;
      normalizedC = c / normalizer;
      normalizedDelta = normalizedB * normalizedB -
        4 * normalizedA * normalizedC;
      delta = normalizedDelta * normalizer * normalizer;
    }

    squareRoot = Math.sqrt(Math.abs(normalizedDelta));
    steps = [];

    if (integerCoefficients && normalizedDelta >= 0 &&
        normalizer === 1 && isInteger(squareRoot) &&
        squareRoot * squareRoot === delta) {
      steps.push('แยกตัวประกอบ: ' +
        quadraticFactors(a, b, squareRoot) + ' = 0');
    }

    steps.push(
      'Δ = b² − 4ac = (' + fmt(b) + ')² − 4(' +
      fmt(a) + ')(' + fmt(c) + ') = ' + fmt(delta)
    );

    formula = 'x = (−b ± √Δ) ÷ 2a = (' + fmt(-b) + ' ± ' +
      fmt(squareRoot * normalizer) + (normalizedDelta < 0 ? 'i' : '') +
      ') ÷ ' + fmt(2 * a);
    steps.push(formula);

    if (normalizedDelta < 0) {
      re = -normalizedB / (2 * normalizedA);
      im = squareRoot / (2 * Math.abs(normalizedA));
      roots = complexPair(re, im);
      text = pairText(re, im);
      steps.push('Δ < 0 ไม่มีคำตอบที่เป็นจำนวนจริง คำตอบเชิงซ้อนคือ ' + text);
    } else if (normalizedDelta === 0) {
      re = -normalizedB / (2 * normalizedA);
      roots = [realRoot(re, 2)];
      steps.push('มีคำตอบซ้ำ x = ' + fmt(re));
    } else {
      q = -0.5 * (normalizedB + (normalizedB >= 0 ? squareRoot : -squareRoot));
      first = q / normalizedA;
      second = normalizedC / q;
      roots = sortRoots([realRoot(first), realRoot(second)]);
      steps.push(rootsText(roots));
    }

    return resultOf(roots, steps);
  }

  function divisors(n) {
    var lower = [];
    var upper = [];
    var i, other;

    n = Math.abs(n);

    for (i = 1; i <= n / i; i++) {
      if (n % i === 0) {
        lower.push(i);
        other = n / i;
        if (other !== i) upper.push(other);
      }
    }

    return lower.concat(upper.reverse());
  }

  function rationalCandidates(a, d) {
    var numerators = divisors(d);
    var denominators = divisors(a);
    var candidates = [];
    var i, j, p, q;

    for (j = 0; j < denominators.length; j++) {
      q = denominators[j];
      for (i = 0; i < numerators.length; i++) {
        p = numerators[i];
        if (gcd(p, q) === 1) {
          candidates.push({ n: p, d: q });
        }
      }
    }

    return candidates;
  }

  function evaluateCubic(a, b, c, d, x) {
    return ((a * x + b) * x + c) * x + d;
  }

  function rationalRoot(a, b, c, d, candidates) {
    var i, sign, p, q, value, residual, scale;

    for (i = 0; i < candidates.length; i++) {
      q = candidates[i].d;

      for (sign = 1; sign >= -1; sign -= 2) {
        p = sign * candidates[i].n;
        value = p / q;
        residual = ((a * p + b * q) * p + c * q * q) * p +
          d * q * q * q;

        if (residual === 0) {
          return { n: p, d: q, value: value };
        }

        if (!isFinite(residual)) {
          residual = evaluateCubic(a, b, c, d, value);
          scale = ((Math.abs(a) * Math.abs(value) + Math.abs(b)) *
            Math.abs(value) + Math.abs(c)) * Math.abs(value) + Math.abs(d);

          if (isFinite(scale) && Math.abs(residual) <= 8 * EPS * scale) {
            return { n: p, d: q, value: value };
          }
        }
      }
    }

    return null;
  }

  function substitutionText(a, b, c, d, xText) {
    var values = [d, c, b, a];
    var result = '';
    var i, value, term;

    for (i = 3; i >= 0; i--) {
      value = values[i];
      if (value === 0) continue;

      if (result) {
        result += value < 0 ? ' − ' : ' + ';
      } else if (value < 0) {
        result += MINUS;
      }

      term = fmt(Math.abs(value));

      if (i > 0) {
        term += '(' + xText + ')';
        if (i === 3) term += '³';
        if (i === 2) term += '²';
      }

      result += term;
    }

    return result || '0';
  }

  function cubeRoot(x) {
    if (x === 0) return 0;
    return (x < 0 ? -1 : 1) * Math.pow(Math.abs(x), 1 / 3);
  }

  function refineCubicRoot(a, b, c, d, x) {
    var i, value, derivative, next, nextValue;

    for (i = 0; i < 4; i++) {
      value = evaluateCubic(a, b, c, d, x);
      derivative = (3 * a * x + 2 * b) * x + c;

      if (value === 0 || derivative === 0 ||
          !isFinite(value) || !isFinite(derivative)) break;

      next = x - value / derivative;
      if (!isFinite(next) || next === x) break;

      nextValue = evaluateCubic(a, b, c, d, next);
      if (Math.abs(nextValue) > Math.abs(value)) break;

      x = next;
    }

    return x;
  }

  function cardano(a, b, c, d, steps, integerCoefficients) {
    var A = b / a;
    var B = c / a;
    var C = d / a;
    var shift = A / 3;
    var p = B - A * A / 3;
    var q = 2 * A * A * A / 27 - A * B / 3 + C;
    var halfQ = q / 2;
    var thirdP = p / 3;
    var firstTerm = halfQ * halfQ;
    var secondTerm = thirdP * thirdP * thirdP;
    var discriminant = firstTerm + secondTerm;
    var tolerance = 32 * EPS * (Math.abs(firstTerm) + Math.abs(secondTerm));
    var roots = [];
    var u, v, x, re, im, radius, angle, argument, i, result;

    if (integerCoefficients) {
      steps.push('ไม่มีคำตอบที่เป็นจำนวนตรรกยะ ใช้สูตรของคาร์ดาโน');
    } else {
      steps.push('ใช้สูตรของคาร์ดาโน');
    }

    steps.push(
      'แทน x = t − (' + fmt(shift) +
      ') จะได้ t³' +
      (p < 0 ? ' − ' : ' + ') + fmt(Math.abs(p)) + 't' +
      (q < 0 ? ' − ' : ' + ') + fmt(Math.abs(q)) + ' = 0'
    );

    if (Math.abs(discriminant) <= tolerance) discriminant = 0;

    steps.push('คำนวณ (q ÷ 2)² + (p ÷ 3)³ = ' + fmt(discriminant));

    if (discriminant > 0) {
      u = cubeRoot(-halfQ + (halfQ >= 0 ? -1 : 1) * Math.sqrt(discriminant));
      v = u === 0 ? 0 : -thirdP / u;
      x = refineCubicRoot(a, b, c, d, u + v - shift);
      re = -(A + x) / 2;
      im = Math.sqrt(3) * Math.abs(u - v) / 2;

      roots = [realRoot(x)].concat(complexPair(re, im));
      steps.push('มีคำตอบจริงหนึ่งค่าและคำตอบเชิงซ้อนอีกสองค่า');
    } else if (discriminant === 0) {
      if (p === 0 && q === 0) {
        roots = [realRoot(-shift, 3)];
        steps.push('มีคำตอบซ้ำสามครั้ง x = ' + fmt(-shift));
      } else {
        u = cubeRoot(-halfQ);
        roots = [
          realRoot(2 * u - shift),
          realRoot(-u - shift, 2)
        ];
        steps.push('มีคำตอบจริงสองค่า โดยมีหนึ่งค่าที่เป็นคำตอบซ้ำ');
      }
    } else {
      radius = 2 * Math.sqrt(-thirdP);
      argument = -halfQ / Math.sqrt(-secondTerm);
      argument = Math.max(-1, Math.min(1, argument));
      angle = Math.acos(argument) / 3;

      steps.push('ใช้รูปตรีโกณมิติเพื่อหาคำตอบจริงทั้งสามค่า');

      for (i = 0; i < 3; i++) {
        x = radius * Math.cos(angle - 2 * Math.PI * i / 3) - shift;
        x = refineCubicRoot(a, b, c, d, x);
        roots.push(realRoot(x));
      }
    }

    result = resultOf(roots, steps);
    steps.push(result.text);
    return result;
  }

  function solveCubic(a, b, c, d) {
    var integerCoefficients = isInteger(a) && isInteger(b) &&
      isInteger(c) && isInteger(d);
    var steps = [];
    var candidates, labels, found, x, xText, quadratic, roots, result;
    var qa, qb, qc, i;

    if (d === 0) {
      steps.push('ดึง x ออกเป็นตัวประกอบ: x(' +
        polynomial([c, b, a]) + ') = 0');
      steps.push('จึงได้ x = 0 หรือ ' + polynomial([c, b, a]) + ' = 0');

      quadratic = solveQuadratic(a, b, c);
      roots = [realRoot(0)].concat(quadratic.roots);
      steps = steps.concat(quadratic.steps);
      result = resultOf(roots, steps);
      steps.push('สรุปคำตอบ: ' + result.text);
      return result;
    }

    if (integerCoefficients) {
      candidates = rationalCandidates(a, d);
      labels = [];

      for (i = 0; i < candidates.length; i++) {
        labels.push('±' + fractionText(candidates[i].n, candidates[i].d));
      }

      steps.push('ตามทฤษฎีบทคำตอบตรรกยะ ค่าที่เป็นไปได้คือ ' +
        labels.join(', '));

      found = rationalRoot(a, b, c, d, candidates);

      if (found) {
        x = found.value;
        xText = fractionText(found.n, found.d);

        steps.push('ลองแทน x = ' + xText + ': ' +
          substitutionText(a, b, c, d, xText) + ' = 0 จึงเป็นคำตอบ');

        qa = a;
        qb = b + qa * x;
        qc = c + qb * x;

        if (found.d !== 1) {
          qb = (b * found.d + a * found.n) / found.d;
          qc = -d * found.d / found.n;
        }

        steps.push('หารสังเคราะห์ได้ ' + polynomial([qc, qb, qa]));
        quadratic = solveQuadratic(qa, qb, qc);
        roots = [realRoot(x)].concat(quadratic.roots);
        steps = steps.concat(quadratic.steps);
        result = resultOf(roots, steps);
        steps.push('สรุปคำตอบ: ' + result.text);
        return result;
      }
    }

    return cardano(a, b, c, d, steps, integerCoefficients);
  }

  function solvePoly(coef) {
    var values = [0, 0, 0, 0];
    var degree, i;

    if (!Array.isArray(coef) || !coef.length) {
      throw new Error('กรุณาระบุสัมประสิทธิ์ของสมการ');
    }

    for (i = 0; i < coef.length; i++) {
      if (typeof coef[i] !== 'number' || !isFinite(coef[i])) {
        throw new Error('สัมประสิทธิ์ต้องเป็นจำนวนจริงที่มีค่าจำกัด');
      }

      if (i > 3 && coef[i] !== 0) {
        throw new Error('รองรับกำลังไม่เกิน 3');
      }

      if (i < 4) values[i] = coef[i];
    }

    degree = checkDegree(values);

    if (degree === 1) return solveLinear(values[1], values[0]);
    if (degree === 2) return solveQuadratic(values[2], values[1], values[0]);

    return solveCubic(values[3], values[2], values[1], values[0]);
  }

  return {
    fmt: fmt,
    parseEquation: parseEquation,
    solvePoly: solvePoly
  };
})());
  parts.push((function () { 'use strict';

  var MINUS = '\u2212';
  var SUB = '₀₁₂₃₄₅₆₇₈₉';
  var SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  var COLORS = [
    'black', 'brown', 'red', 'orange', 'yellow', 'green',
    'blue', 'violet', 'grey', 'white', 'gold', 'silver'
  ];
  var COLOR_NAMES = [
    'ดำ', 'น้ำตาล', 'แดง', 'ส้ม', 'เหลือง', 'เขียว',
    'น้ำเงิน', 'ม่วง', 'เทา', 'ขาว', 'ทอง', 'เงิน'
  ];
  var E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
  var E24 = [
    10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30,
    33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91
  ];

  function has(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function finiteNumber(x) {
    return typeof x === 'number' && isFinite(x);
  }

  function zeros(n) {
    return n > 0 ? new Array(n + 1).join('0') : '';
  }

  function fmt(x, digits) {
    var s, parts, exponent, point, whole, fraction, result, i;

    if (!finiteNumber(x)) {
      throw new Error('กรุณาระบุจำนวนที่เป็นตัวเลขจำกัด');
    }

    if (digits === undefined) {
      digits = 6;
    }

    if (!finiteNumber(digits) || digits !== Math.floor(digits) ||
        digits < 1 || digits > 21) {
      throw new Error('จำนวนเลขนัยสำคัญต้องเป็นจำนวนเต็มตั้งแต่ 1 ถึง 21');
    }

    if (x === 0) {
      return '0';
    }

    s = Math.abs(x).toPrecision(digits);
    parts = s.split('e');

    if (parts.length === 2) {
      exponent = Number(parts[1]);
      s = parts[0].replace('.', '');
      point = exponent + 1;

      if (point <= 0) {
        s = '0.' + zeros(-point) + s;
      } else if (point >= s.length) {
        s += zeros(point - s.length);
      } else {
        s = s.slice(0, point) + '.' + s.slice(point);
      }
    }

    parts = s.split('.');
    whole = parts[0];
    fraction = parts.length > 1 ? parts[1] : '';

    while (fraction.length &&
           fraction.charAt(fraction.length - 1) === '0') {
      fraction = fraction.slice(0, -1);
    }

    result = '';

    for (i = 0; i < whole.length; i += 1) {
      if (i > 0 && (whole.length - i) % 3 === 0) {
        result += ',';
      }
      result += whole.charAt(i);
    }

    if (fraction) {
      result += '.' + fraction;
    }

    return (x < 0 ? MINUS : '') + result;
  }

  function scriptNumber(n, alphabet) {
    var s = String(Math.abs(n));
    var result = n < 0 ? '⁻' : '';
    var i;

    for (i = 0; i < s.length; i += 1) {
      result += alphabet.charAt(Number(s.charAt(i)));
    }

    return result;
  }

  function subscript(n) {
    return scriptNumber(n, SUB);
  }

  function superscript(n) {
    return scriptNumber(n, SUP);
  }

  function resistorColors(ohms, bands) {
    var k, minDigits, maxDigits, exp, scaled, value, found;
    var digits = [];
    var colors = [];
    var descriptions = [];
    var multiplier, power, s, i, digit, message;

    if (!finiteNumber(ohms) || ohms < 0.1 || ohms > 99900000000) {
      throw new Error('ค่าความต้านทานต้องอยู่ระหว่าง 0.1 Ω ถึง 99.9 GΩ');
    }

    if (bands !== 4 && bands !== 5) {
      throw new Error('จำนวนแถบสีต้องเป็น 4 หรือ 5 แถบ');
    }

    k = bands === 4 ? 2 : 3;
    minDigits = Math.pow(10, k - 1);
    maxDigits = Math.pow(10, k) - 1;
    found = false;

    for (exp = -2; exp <= 9; exp += 1) {
      scaled = ohms / Math.pow(10, exp);
      value = Math.round(scaled);

      if (value >= minDigits && value <= maxDigits &&
          Math.abs(scaled - value) <= 1e-12 * value) {
        found = true;
        break;
      }
    }

    if (!found) {
      message = 'ค่า ' + fmt(ohms) +
        ' Ω ต้องใช้เลขนัยสำคัญมากกว่า ' + k + ' หลัก ';

      if (bands === 4) {
        message += 'ใช้ตัวต้านทาน 5 แถบ หรือเลือกค่ามาตรฐานใกล้เคียง';
      } else {
        message += 'เลือกค่ามาตรฐานใกล้เคียง';
      }

      throw new Error(message);
    }

    s = String(value);

    for (i = 0; i < s.length; i += 1) {
      digit = Number(s.charAt(i));
      digits.push(digit);
      colors.push(COLORS[digit]);
      descriptions.push(digit + ' = ' + COLOR_NAMES[digit]);
    }

    multiplier = exp === -2 ? 11 : (exp === -1 ? 10 : exp);
    colors.push(COLORS[multiplier]);
    power = '10' + superscript(exp);

    return {
      digits: digits,
      exp: exp,
      colors: colors,
      steps: [
        fmt(ohms) + ' Ω = ' + value + ' × ' + power,
        'เลข ' + descriptions.join(', '),
        'ตัวคูณ ' + power + ' = ' + COLOR_NAMES[multiplier]
      ]
    };
  }

  function formatOhms(ohms) {
    var units = ['Ω', 'kΩ', 'MΩ', 'GΩ'];
    var index = 0;

    while (ohms >= 1000 && index < units.length - 1) {
      ohms /= 1000;
      index += 1;
    }

    return fmt(ohms, 4) + ' ' + units[index];
  }

  function relativeEqual(a, b) {
    return a === b ||
      Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b));
  }

  function seriesValue(mantissa, exponent) {
    return Number(String(mantissa) + 'e' + String(exponent));
  }

  function eSeriesCheck(ohms) {
    var exponent, k, i, candidate, lower, upper, match;
    var e12 = false;
    var e24 = false;
    var nearest = [];
    var text, labels;

    if (!finiteNumber(ohms) || ohms <= 0) {
      throw new Error('ค่าความต้านทานต้องเป็นจำนวนบวก');
    }

    exponent = Number(ohms.toExponential().split('e')[1]) - 1;
    lower = null;
    upper = null;
    match = null;

    for (k = exponent - 1; k <= exponent + 1; k += 1) {
      for (i = 0; i < E24.length; i += 1) {
        candidate = seriesValue(E24[i], k);

        if (!finiteNumber(candidate) || candidate <= 0) {
          continue;
        }

        if (relativeEqual(ohms, candidate)) {
          e24 = true;
          match = candidate;

          if (E12.indexOf(E24[i]) !== -1) {
            e12 = true;
          }
        }

        if (candidate <= ohms && (lower === null || candidate > lower)) {
          lower = candidate;
        }

        if (candidate >= ohms && (upper === null || candidate < upper)) {
          upper = candidate;
        }
      }
    }

    if (match !== null) {
      lower = match;
      upper = match;
    }

    if (lower !== null) {
      nearest.push({ series: 'E24', value: lower });
    }

    if (upper !== null && upper !== lower) {
      nearest.push({ series: 'E24', value: upper });
    }

    text = formatOhms(ohms);

    if (e12 && e24) {
      text += ' เป็นค่ามาตรฐานทั้ง E12 และ E24';
    } else if (e24) {
      text += ' เป็นค่ามาตรฐาน E24 แต่ไม่อยู่ใน E12';
    } else {
      labels = [];

      for (i = 0; i < nearest.length; i += 1) {
        labels.push(formatOhms(nearest[i].value));
      }

      text += ' ไม่ใช่ค่ามาตรฐาน E12/E24';

      if (labels.length) {
        text += ' ค่าใกล้เคียงใน E24 คือ ' + labels.join(' และ ');
      }
    }

    return {
      e12: e12,
      e24: e24,
      nearest: nearest,
      text: text
    };
  }

  function nearInteger(x) {
    return Math.abs(x - Math.round(x)) <= 0.1 + 1e-12;
  }

  function greatestCommonDivisor(a, b) {
    var remainder;

    while (b !== 0) {
      remainder = a % b;
      a = b;
      b = remainder;
    }

    return a;
  }

  function hillOrder(symbols) {
    var carbon = symbols.indexOf('C') !== -1;

    symbols.sort(function (a, b) {
      if (a === b) {
        return 0;
      }

      if (carbon) {
        if (a === 'C') {
          return -1;
        }
        if (b === 'C') {
          return 1;
        }
        if (a === 'H') {
          return -1;
        }
        if (b === 'H') {
          return 1;
        }
      }

      return a < b ? -1 : 1;
    });

    return symbols;
  }

  function buildFormula(symbols, ratio, multiplier, useSubscript) {
    var result = '';
    var i, symbol, count;

    for (i = 0; i < symbols.length; i += 1) {
      symbol = symbols[i];
      count = ratio[symbol] * multiplier;
      result += symbol;

      if (count !== 1) {
        result += useSubscript ? subscript(count) : String(count);
      }
    }

    return result;
  }

  function empiricalFormula(items, weights, molarMass) {
    var symbols = [];
    var percentages = Object.create(null);
    var moles = Object.create(null);
    var normalized = Object.create(null);
    var ratio = {};
    var steps = [];
    var warnings = [];
    var amounts = [];
    var divisions = [];
    var multiplied = [];
    var massTerms = [];
    var total = 0;
    var minimum = Infinity;
    var empiricalMass = 0;
    var n = null;
    var molecular = null;
    var molecularSub = null;
    var i, j, item, symbol, pct, weight, value, multiplier;
    var allNear, deviation, bestDeviation, bestMultiplier;
    var divisor, formula, formulaSub, rawN, count;

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('กรุณาระบุธาตุอย่างน้อยหนึ่งชนิด');
    }

    for (i = 0; i < items.length; i += 1) {
      item = items[i];

      if (!item || typeof item.symbol !== 'string') {
        throw new Error('กรุณาระบุสัญลักษณ์ธาตุให้ถูกต้อง');
      }

      symbol = item.symbol;
      pct = item.pct;

      if (!weights || !has(weights, symbol)) {
        throw new Error('ไม่รู้จักธาตุ "' + symbol + '"');
      }

      weight = weights[symbol];

      if (!finiteNumber(weight) || weight <= 0) {
        throw new Error('มวลอะตอมของ ' + symbol + ' ต้องเป็นจำนวนบวก');
      }

      if (!finiteNumber(pct) || pct <= 0) {
        throw new Error('ร้อยละของ ' + symbol + ' ต้องมากกว่า 0');
      }

      if (!has(percentages, symbol)) {
        symbols.push(symbol);
        percentages[symbol] = 0;
      }

      percentages[symbol] += pct;
      total += pct;
    }

    if (molarMass !== undefined && molarMass !== null &&
        (!finiteNumber(molarMass) || molarMass <= 0)) {
      throw new Error('มวลโมเลกุลต้องเป็นจำนวนบวก');
    }

    if (Math.abs(total - 100) > 1 + 1e-12) {
      warnings.push('ร้อยละรวมได้ ' + fmt(total) +
        ' ไม่ใช่ 100 ตรวจข้อมูลอีกครั้ง');
    }

    for (i = 0; i < symbols.length; i += 1) {
      symbol = symbols[i];
      amounts.push(symbol + ' ' + fmt(percentages[symbol]) + ' กรัม');
    }

    steps.push('สมมติสาร 100 กรัม จะมี ' + amounts.join(', '));

    for (i = 0; i < symbols.length; i += 1) {
      symbol = symbols[i];
      pct = percentages[symbol];
      weight = weights[symbol];
      value = pct / weight;

      if (!finiteNumber(value) || value <= 0) {
        throw new Error('ไม่สามารถคำนวณจำนวนโมลของ ' + symbol + ' ได้');
      }

      moles[symbol] = value;
      minimum = Math.min(minimum, value);

      steps.push(symbol + ': ' + fmt(pct) + ' ÷ ' +
        fmt(weight) + ' = ' + fmt(value, 5) + ' โมล');
    }

    for (i = 0; i < symbols.length; i += 1) {
      symbol = symbols[i];
      value = moles[symbol] / minimum;

      if (!finiteNumber(value)) {
        throw new Error('ไม่สามารถคำนวณอัตราส่วนจำนวนโมลได้');
      }

      normalized[symbol] = value;
      divisions.push(symbol + ' = ' + fmt(value, 4));
    }

    steps.push('หารด้วยค่าน้อยที่สุด ' + fmt(minimum, 5) +
      ': ' + divisions.join(', '));

    bestDeviation = Infinity;
    bestMultiplier = 1;

    for (j = 1; j <= 6; j += 1) {
      allNear = true;
      deviation = 0;

      for (i = 0; i < symbols.length; i += 1) {
        value = normalized[symbols[i]] * j;

        if (!nearInteger(value)) {
          allNear = false;
        }

        deviation = Math.max(deviation, Math.abs(value - Math.round(value)));
      }

      if (deviation < bestDeviation) {
        bestDeviation = deviation;
        bestMultiplier = j;
      }

      if (allNear) {
        bestMultiplier = j;
        break;
      }
    }

    multiplier = bestMultiplier;

    if (!allNear) {
      warnings.push('อัตราส่วนจำนวนโมลไม่ใกล้จำนวนเต็ม ตรวจข้อมูลอีกครั้ง');
    }

    divisor = 0;

    for (i = 0; i < symbols.length; i += 1) {
      symbol = symbols[i];
      value = normalized[symbol] * multiplier;
      count = Math.round(value);

      if (!finiteNumber(count) || count < 1 ||
          count > 9007199254740991) {
        throw new Error('อัตราส่วนจำนวนโมลอยู่นอกช่วงที่คำนวณได้');
      }

      Object.defineProperty(ratio, symbol, {
        value: count,
        enumerable: true,
        writable: true,
        configurable: true
      });

      divisor = greatestCommonDivisor(divisor, count);

      if (multiplier > 1) {
        multiplied.push(symbol + ' = ' + fmt(value, 4) +
          (Math.abs(value - count) > 1e-12 ? ' ≈ ' + fmt(count) : ''));
      }
    }

    if (multiplier > 1) {
      steps.push('คูณด้วย ' + multiplier + ' ให้ใกล้จำนวนเต็ม: ' +
        multiplied.join(', '));
    }

    if (divisor > 1) {
      for (i = 0; i < symbols.length; i += 1) {
        ratio[symbols[i]] /= divisor;
      }

      steps.push('หารอัตราส่วนทุกจำนวนด้วย ' + fmt(divisor) +
        ' เพื่อให้ได้อัตราส่วนอย่างต่ำ');
    }

    hillOrder(symbols);

    formula = buildFormula(symbols, ratio, 1, false);
    formulaSub = buildFormula(symbols, ratio, 1, true);

    steps.push('สูตรเอมพิริคัล = ' + formula);

    for (i = 0; i < symbols.length; i += 1) {
      symbol = symbols[i];
      count = ratio[symbol];
      weight = weights[symbol];
      empiricalMass += count * weight;

      massTerms.push((count === 1 ? '' : fmt(count) + ' × ') + fmt(weight));
    }

    if (!finiteNumber(empiricalMass) || empiricalMass <= 0) {
      throw new Error('ไม่สามารถคำนวณมวลสูตรเอมพิริคัลได้');
    }

    if (molarMass !== undefined && molarMass !== null) {
      steps.push('มวลสูตรเอมพิริคัล ' + formula + ' = ' +
        massTerms.join(' + ') + ' = ' + fmt(empiricalMass));

      rawN = molarMass / empiricalMass;

      if (!finiteNumber(rawN) || rawN > 9007199254740991) {
        throw new Error('จำนวนเท่าของมวลสูตรเอมพิริคัลอยู่นอกช่วงที่คำนวณได้');
      }

      n = Math.max(1, Math.round(rawN));

      steps.push('n = ' + fmt(molarMass) + ' ÷ ' +
        fmt(empiricalMass) + ' = ' + fmt(rawN, 3) + ' ≈ ' + fmt(n));

      if (Math.abs(rawN - n) > 0.1 + 1e-12) {
        warnings.push('มวลโมเลกุลไม่ใช่จำนวนเท่าของมวลสูตรเอมพิริคัล ตรวจข้อมูล');
      }

      for (i = 0; i < symbols.length; i += 1) {
        if (ratio[symbols[i]] * n > 9007199254740991) {
          throw new Error('จำนวนอะตอมในสูตรโมเลกุลอยู่นอกช่วงที่คำนวณได้');
        }
      }

      molecular = buildFormula(symbols, ratio, n, false);
      molecularSub = buildFormula(symbols, ratio, n, true);

      steps.push('สูตรโมเลกุล = (' + formula + ')' +
        subscript(n) + ' = ' + molecular);
    }

    return {
      formula: formula,
      formulaSub: formulaSub,
      ratio: ratio,
      empiricalMass: empiricalMass,
      n: n,
      molecular: molecular,
      molecularSub: molecularSub,
      steps: steps,
      warning: warnings.length ? warnings.join(' และ ') : null
    };
  }

  function isUpper(ch) {
    return ch >= 'A' && ch <= 'Z';
  }

  function isLower(ch) {
    return ch >= 'a' && ch <= 'z';
  }

  function isLetter(ch) {
    return isUpper(ch) || isLower(ch);
  }

  function isFormulaSeparator(ch) {
    return (ch >= '0' && ch <= '9') ||
      ch === '(' || ch === ')' || ch === '[' || ch === ']' ||
      ch === '·' || ch === '.';
  }

  function symbolLabel(symbol, names) {
    if (names && has(names, symbol) &&
        typeof names[symbol] === 'string' && names[symbol]) {
      return symbol + ' (' + names[symbol] + ')';
    }

    return symbol;
  }

  function symbolName(symbol, names) {
    if (names && has(names, symbol) &&
        typeof names[symbol] === 'string' && names[symbol]) {
      return names[symbol];
    }

    return symbol;
  }

  function tokenizeValidRun(run, valid) {
    var tokens = [];
    var i = 0;
    var first, second, pair;

    while (i < run.length) {
      first = run.charAt(i);

      if (!isUpper(first)) {
        return null;
      }

      second = run.charAt(i + 1);
      pair = first + second;

      if (isLower(second) && has(valid, pair)) {
        tokens.push(pair);
        i += 2;
      } else if (has(valid, first)) {
        tokens.push(first);
        i += 1;
      } else {
        return null;
      }
    }

    return tokens;
  }

  function segmentRun(run, valid) {
    var length = run.length;
    var possible = new Array(length + 1);
    var choice = new Array(length);
    var tokens = [];
    var i, one, two, next;

    possible[length] = true;

    for (i = length - 1; i >= 0; i -= 1) {
      one = run.charAt(i).toUpperCase();
      two = one + run.charAt(i + 1).toLowerCase();
      possible[i] = false;

      if (i + 1 < length && has(valid, two) && possible[i + 2]) {
        choice[i] = two;
        possible[i] = true;
      } else if (has(valid, one) && possible[i + 1]) {
        choice[i] = one;
        possible[i] = true;
      }
    }

    if (!possible[0]) {
      return null;
    }

    i = 0;

    while (i < length) {
      next = choice[i];
      tokens.push(next);
      i += next.length;
    }

    return tokens;
  }

  function suggestCase(text, symbols, names) {
    var valid = Object.create(null);
    var seen = Object.create(null);
    var notes = [];
    var output = [];
    var changed = false;
    var failed = false;
    var i, j, start, ch, run, tokens, corrected;
    var first, second, pair, original, position, note;

    function addNote(message) {
      if (!has(seen, message)) {
        seen[message] = true;
        notes.push(message);
      }
    }

    if (typeof text !== 'string') {
      throw new Error('กรุณาระบุสูตรเคมีเป็นข้อความ');
    }

    if (!Array.isArray(symbols)) {
      throw new Error('กรุณาระบุรายการสัญลักษณ์ธาตุ');
    }

    for (i = 0; i < symbols.length; i += 1) {
      if (typeof symbols[i] === 'string' && symbols[i].length > 0) {
        valid[symbols[i]] = true;
      }
    }

    i = 0;

    while (i < text.length) {
      ch = text.charAt(i);

      if (!isLetter(ch)) {
        if (!isFormulaSeparator(ch)) {
          failed = true;
        }

        output.push(ch);
        i += 1;
        continue;
      }

      start = i;

      while (i < text.length && isLetter(text.charAt(i))) {
        i += 1;
      }

      run = text.slice(start, i);
      tokens = tokenizeValidRun(run, valid);

      if (tokens !== null) {
        output.push(run);

        for (j = 0; j + 1 < tokens.length; j += 1) {
          first = tokens[j];
          second = tokens[j + 1];

          if (first.length !== 1 || second.length !== 1) {
            continue;
          }

          pair = first + second.toLowerCase();

          if (has(valid, pair)) {
            addNote('"' + first + second + '" อ่านเป็น ' +
              symbolLabel(first, names) + ' กับ ' +
              symbolLabel(second, names) + ' ถ้าหมายถึง' +
              symbolName(pair, names) + 'ให้พิมพ์ ' + pair);
          }
        }

        continue;
      }

      tokens = segmentRun(run, valid);

      if (tokens === null) {
        failed = true;
        output.push(run);
        continue;
      }

      corrected = tokens.join('');
      output.push(corrected);

      if (corrected === run) {
        continue;
      }

      changed = true;
      position = 0;

      for (j = 0; j < tokens.length; j += 1) {
        pair = tokens[j];
        original = run.slice(position, position + pair.length);
        position += pair.length;

        if (original === pair) {
          continue;
        }

        if (pair.length === 2) {
          first = pair.charAt(0);
          second = pair.charAt(1).toUpperCase();

          note = 'พิมพ์ "' + original + '" หมายถึง ' +
            symbolLabel(pair, names) + ' ใช่ไหม ' +
            'ตัวแรกของสัญลักษณ์ธาตุต้องเป็นตัวพิมพ์ใหญ่' +
            'และตัวที่สองต้องเป็นตัวพิมพ์เล็ก';

          if (has(valid, first) && has(valid, second)) {
            note += ' หรืออาจหมายถึง ' + first + second +
              ' ซึ่งอ่านเป็น ' + symbolLabel(first, names) +
              ' กับ ' + symbolLabel(second, names);
          }

          addNote(note);
        } else {
          addNote('พิมพ์ "' + original + '" หมายถึง ' +
            symbolLabel(pair, names) + ' ใช่ไหม ' +
            'ตัวแรกของสัญลักษณ์ธาตุต้องเป็นตัวพิมพ์ใหญ่');
        }
      }
    }

    return {
      fixed: changed && !failed ? output.join('') : null,
      notes: notes
    };
  }

  return {
    fmt: fmt,
    resistorColors: resistorColors,
    eSeriesCheck: eSeriesCheck,
    empiricalFormula: empiricalFormula,
    suggestCase: suggestCase
  };
})());
  var api = {};
  parts.forEach(function (p) { Object.keys(p).forEach(function (k) { if (!(k in api)) api[k] = p[k]; }); });

  // Claude (หลังผู้ตรวจ 15 Dec 2026): สูตรที่อ่านไม่ได้ ให้ลองแบ่งตัวอักษรแบบไม่สนตัวพิมพ์ทุกแบบ
  // เลือกแบบที่ใช้ธาตุที่ไม่ค่อยพบในสูตรเคมีน้อยที่สุด ถ้าเท่ากันเลือกแบบที่มีสัญลักษณ์น้อยกว่า
  var COMMON = ' H Li Be B C N O F Na Mg Al Si P S Cl K Ca Ti Cr Mn Fe Ni Cu Zn Br Ag Sn I Ba Pt Au Hg Pb ';
  function bestSegment(run, lower) {
    var best = [{ cost: 0, n: 0, out: '' }];
    for (var i = 1; i <= run.length; i++) {
      best[i] = null;
      for (var len = 1; len <= 2; len++) {
        if (i - len < 0 || !best[i - len]) continue;
        var sym = lower[run.slice(i - len, i)];
        if (!sym) continue;
        var c = { cost: best[i - len].cost + (COMMON.indexOf(' ' + sym + ' ') >= 0 ? 0 : 1), n: best[i - len].n + 1, out: best[i - len].out + sym };
        if (!best[i] || c.cost < best[i].cost || (c.cost === best[i].cost && c.n < best[i].n)) best[i] = c;
      }
    }
    return best[run.length];
  }
  var baseSuggest = api.suggestCase;
  api.suggestCase = function (text, symbols, names) {
    var r = baseSuggest(text, symbols, names);
    var lower = {}; symbols.forEach(function (s) { lower[s.toLowerCase()] = s; });
    if (r.fixed === null) {
      // อ่านได้ตามตัวพิมพ์ แต่ใช้ธาตุที่ไม่ค่อยพบ เช่น CUSO4 = C + U (ยูเรเนียม) ถ้าแบ่งใหม่ได้ธาตุที่พบบ่อยกว่า ให้แนะนำ
      var lit = 0, alt = 0, altOut = '', okAlt = true;
      // นับเฉพาะธาตุอักษรเดียวที่ไม่ค่อยพบและตามหลังตัวพิมพ์ใหญ่ทันที (เช่น U ใน CUSO4) ไม่แตะสัญลักษณ์ 2 ตัวที่ผู้ใช้พิมพ์ถูกรูปแล้ว เช่น Co ใน CoCl2
      String(text).replace(/[A-Z](?=([A-Z])(?![a-z]))/g, function (m0, nx) { if (COMMON.indexOf(' ' + nx + ' ') < 0) lit += 1; return m0; });
      String(text).replace(/[A-Za-z]+|[^A-Za-z]+/g, function (part) {
        if (!/[A-Za-z]/.test(part)) { altOut += part; return part; }
        var b2 = bestSegment(part.toLowerCase(), lower);
        if (!b2) okAlt = false; else { alt += b2.cost; altOut += b2.out; }
        return part;
      });
      if (okAlt && alt < lit && altOut !== text) return { fixed: altOut, notes: ['"' + text + '" อ่านตามตัวพิมพ์ได้ แต่มีธาตุที่ไม่ค่อยพบในสูตรทั่วไป ถ้าหมายถึง ' + altOut + ' ให้กดใช้สูตรนี้'].concat(r.notes) };
      return r;
    }
    var out = '', ok = true;
    String(text).replace(/[A-Za-z]+|[^A-Za-z]+/g, function (part) {
      if (!/[A-Za-z]/.test(part)) { out += part; return part; }
      var b = bestSegment(part.toLowerCase(), lower);
      if (!b) ok = false; else out += b.out;
      return part;
    });
    if (!ok || out === text) return r;
    var again = baseSuggest(out, symbols, names);
    return { fixed: out, notes: ['พิมพ์ "' + text + '" หมายถึง ' + out + ' ใช่ไหม สัญลักษณ์ธาตุขึ้นต้นด้วยตัวพิมพ์ใหญ่ ตัวที่สองเป็นตัวพิมพ์เล็ก'].concat(again.notes) };
  };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.P2bTools = api;
})(this);
