/* p4-tools.js ชุด P4 (15 Dec 2026): ร่างโดย gpt ผ่าน tq 3 ส่วน ตรวจค่าอ้างอิงโดย Claude
 * P4Chem: เลขออกซิเดชัน ดุลสมการ แปลงโมล · P4Lin: เวกเตอร์ เมทริกซ์ · P4Phys: การเคลื่อนที่ ลำดับ เดซิเบล ลอการิทึม โมเมนตัม */
(function (root, factory) {
    var api = factory();
    root.P4Chem = api; if (typeof module === 'object' && module.exports) module.exports.P4Chem = api;
})(this, function () {
    'use strict';

    var MINUS = '\u2212';
    var GROUP1 = ['Li', 'Na', 'K', 'Rb', 'Cs', 'Fr'];
    var GROUP2 = ['Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Ra'];
    var HALOGENS = ['Cl', 'Br', 'I'];
    var BALANCE_ERROR = 'ดุลสมการนี้ไม่ได้ด้วยวิธีพีชคณิต ตรวจสูตรสารอีกครั้ง';
    var UNKNOWN_ERROR = 'สารนี้มีธาตุที่ไม่รู้ค่ามากกว่า 1 ธาตุ ใช้กฎพื้นฐานหาไม่ได้';

    function has(obj, key) {
        return Object.prototype.hasOwnProperty.call(obj, key);
    }

    function isNumber(value) {
        return typeof value === 'number' && isFinite(value);
    }

    function isInteger(value) {
        return isNumber(value) && Math.floor(value) === value;
    }

    function trim(text) {
        return text.replace(/^\s+|\s+$/g, '');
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

        return a;
    }

    function lcm(a, b) {
        if (a === 0 || b === 0) {
            return 0;
        }
        return Math.abs((a / gcd(a, b)) * b);
    }

    function fraction(n, d) {
        var g;

        if (typeof d === 'undefined') {
            d = 1;
        }

        if (!isInteger(n) || !isInteger(d) || d === 0) {
            throw new Error('เศษส่วนไม่ถูกต้อง');
        }

        if (n === 0) {
            return { n: 0, d: 1 };
        }

        if (d < 0) {
            n = -n;
            d = -d;
        }

        g = gcd(n, d);
        return { n: n / g, d: d / g };
    }

    function subtract(a, b) {
        var g = gcd(a.d, b.d);
        return fraction(
            a.n * (b.d / g) - b.n * (a.d / g),
            (a.d / g) * b.d
        );
    }

    function multiply(a, b) {
        var g1 = gcd(a.n, b.d);
        var g2 = gcd(b.n, a.d);

        return fraction(
            (a.n / g1) * (b.n / g2),
            (a.d / g2) * (b.d / g1)
        );
    }

    function divide(a, b) {
        if (b.n === 0) {
            throw new Error('ไม่สามารถหารด้วยศูนย์ได้');
        }

        return multiply(a, fraction(b.d, b.n));
    }

    function negate(a) {
        return fraction(-a.n, a.d);
    }

    function groupDigits(text) {
        var parts = text.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return parts.join('.');
    }

    function decimalText(text) {
        var parts = text.toLowerCase().split('e');
        var digits;
        var point;
        var exponent;
        var i;

        if (parts.length === 1) {
            return text;
        }

        exponent = parseInt(parts[1], 10);
        point = parts[0].indexOf('.');

        if (point < 0) {
            point = parts[0].length;
        }

        digits = parts[0].replace('.', '');
        point += exponent;

        if (point <= 0) {
            for (i = 0; i < -point; i += 1) {
                digits = '0' + digits;
            }
            return '0.' + digits;
        }

        if (point >= digits.length) {
            while (digits.length < point) {
                digits += '0';
            }
            return digits;
        }

        return digits.slice(0, point) + '.' + digits.slice(point);
    }

    function integerText(value) {
        return (value < 0 ? MINUS : '') +
            groupDigits(decimalText(String(Math.abs(value))));
    }

    function fractionText(value, showPlus) {
        var sign = '';
        var result;

        if (value.n < 0) {
            sign = MINUS;
        } else if (value.n > 0 && showPlus) {
            sign = '+';
        }

        result = sign + integerText(Math.abs(value.n));

        if (value.d !== 1) {
            result += '/' + integerText(value.d);
        }

        return result;
    }

    function signedInteger(value) {
        return fractionText(fraction(value), true);
    }

    function superscript(value) {
        var digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
        return String(value).replace(/[-+0-9]/g, function (ch) {
            if (ch === '-') {
                return '⁻';
            }
            if (ch === '+') {
                return '⁺';
            }
            return digits.charAt(parseInt(ch, 10));
        });
    }

    function removeTrailingZeros(text) {
        if (text.indexOf('.') !== -1) {
            text = text.replace(/0+$/, '').replace(/\.$/, '');
        }
        return text;
    }

    function scientificText(value) {
        var parts;
        var mantissa;
        var exponent;

        if (value === 0) {
            return '0';
        }

        parts = Math.abs(value).toExponential(3).split('e');
        mantissa = removeTrailingZeros(parts[0]);
        exponent = parseInt(parts[1], 10);

        return (value < 0 ? MINUS : '') +
            mantissa + ' × 10' + superscript(exponent);
    }

    function numberText(value) {
        var text;

        if (value === 0) {
            return '0';
        }

        if (Math.abs(value) < 0.0001) {
            return scientificText(value);
        }

        text = decimalText(Math.abs(value).toPrecision(4));
        text = removeTrailingZeros(text);

        return (value < 0 ? MINUS : '') + groupDigits(text);
    }

    function readAtoms(formula, countAtoms) {
        var atoms;
        var symbols;
        var i;
        var symbol;

        if (typeof countAtoms !== 'function') {
            throw new Error('กรุณาระบุฟังก์ชันนับอะตอม');
        }

        try {
            atoms = countAtoms(formula);
        } catch (error) {
            throw new Error('สูตรสารไม่ถูกต้อง กรุณาตรวจสอบสูตรสารอีกครั้ง');
        }

        if (!atoms || typeof atoms !== 'object' || Array.isArray(atoms)) {
            throw new Error('ข้อมูลจำนวนอะตอมไม่ถูกต้อง');
        }

        symbols = Object.keys(atoms);

        if (symbols.length === 0) {
            throw new Error('ไม่พบธาตุในสูตรสาร');
        }

        for (i = 0; i < symbols.length; i += 1) {
            symbol = symbols[i];

            if (!/^[A-Z][a-z]*$/.test(symbol) ||
                    !isInteger(atoms[symbol]) ||
                    atoms[symbol] <= 0) {
                throw new Error('ข้อมูลจำนวนอะตอมไม่ถูกต้อง');
            }
        }

        return atoms;
    }

    function parseSpecies(text) {
        var source;
        var formula;
        var suffix;
        var match;
        var magnitude;
        var sign;
        var charge = 0;

        if (typeof text !== 'string' || !trim(text)) {
            throw new Error('กรุณาระบุสูตรสาร');
        }

        source = trim(text).replace(/\u2212/g, '-');
        formula = source;

        match = source.match(/^(.*?)(?:\s*\^\s*|\s+)(\d+\s*[+-]|[+-]\s*\d+|[+-])$/);

        if (match) {
            formula = trim(match[1]);
            suffix = match[2].replace(/\s+/g, '');
        } else {
            match = source.match(/^(.*?)([+-]\d+)$/);

            if (match) {
                formula = trim(match[1]);
                suffix = match[2];
            } else {
                match = source.match(/^([A-Z][a-z]?|\[.*\])(\d+)([+-])$/);

                if (match) {
                    formula = match[1];
                    suffix = match[2] + match[3];
                } else {
                    match = source.match(/^(.*?)([+-])$/);

                    if (match) {
                        formula = trim(match[1]);
                        suffix = match[2];
                    }
                }
            }
        }

        if (!formula || /[\^+\-\s]/.test(formula) ||
                !/[A-Z]/.test(formula)) {
            throw new Error('สูตรสารหรือประจุไม่ถูกต้อง');
        }

        if (suffix) {
            sign = suffix.indexOf('-') !== -1 ? -1 : 1;
            magnitude = suffix.replace(/[+-]/g, '');
            magnitude = magnitude ? Number(magnitude) : 1;

            if (!isInteger(magnitude) || magnitude <= 0) {
                throw new Error('ประจุไม่ถูกต้อง');
            }

            charge = sign * magnitude;
        }

        return {
            formula: formula,
            charge: charge
        };
    }

    var OX_MAX = { B: 3, C: 4, Si: 4, N: 5, P: 5, As: 5, Sb: 5, S: 6, Se: 6, Te: 6, Cl: 7, Br: 7, I: 7, Mn: 7, Cr: 6, V: 5, Ti: 4, Zn: 2, Sn: 4, Pb: 4 };
    var OX_MIN = { C: -4, Si: -4, N: -3, P: -3, As: -3, S: -2, Se: -2, Te: -2, Cl: -1, Br: -1, I: -1 };

    function oxidationStates(formula, charge, countAtoms) {
        var atoms;
        var symbols;
        var values = Object.create(null);
        var steps = [];
        var states = [];
        var unknown = [];
        var terms = [];
        var sum = 0;
        var hydride = true;
        var metalFound = false;
        var symbol;
        var value;
        var i;
        var x;

        function assign(element, n, reason) {
            var v = fraction(n);
            values[element] = v;
            steps.push(
                element + (reason ? ' ' + reason : '') +
                ' มีเลขออกซิเดชัน ' + fractionText(v, true)
            );
        }

        // P4: นับโลหะทุกตัว (รวมโลหะแทรนซิชัน) = ธาตุที่ไม่อยู่ในรายการอโลหะและกึ่งโลหะ
        var NONMETAL = ['H', 'He', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Si', 'P', 'S', 'Cl', 'Ar', 'Ge', 'As', 'Se', 'Br', 'Kr', 'Sb', 'Te', 'I', 'Xe', 'At', 'Rn'];
        function isMetal(element) {
            return NONMETAL.indexOf(element) === -1;
        }

        if (typeof formula !== 'string' || !trim(formula)) {
            throw new Error('กรุณาระบุสูตรสาร');
        }

        if (!isInteger(charge)) {
            throw new Error('ประจุรวมต้องเป็นจำนวนเต็ม');
        }

        formula = trim(formula);
        atoms = readAtoms(formula, countAtoms);
        symbols = Object.keys(atoms);

        if (symbols.length === 1 && charge === 0) {
            assign(symbols[0], 0, 'เป็นธาตุอิสระ');
        } else if (symbols.length === 1 && atoms[symbols[0]] === 1) {
            assign(symbols[0], charge, 'เป็นไอออนอะตอมเดียว');
        } else {
            if (has(atoms, 'F')) {
                assign('F', -1, '');
            }

            for (i = 0; i < symbols.length; i += 1) {
                symbol = symbols[i];

                if (GROUP1.indexOf(symbol) !== -1) {
                    assign(symbol, 1, 'อยู่หมู่ 1');
                } else if (GROUP2.indexOf(symbol) !== -1) {
                    assign(symbol, 2, 'อยู่หมู่ 2');
                } else if (symbol === 'Al') {
                    assign(symbol, 3, '');
                }

                if (isMetal(symbol)) {
                    metalFound = true;
                } else if (symbol !== 'H' && symbol !== 'B' && symbol !== 'Si') {
                    // P4: B และ Si มีค่าอิเล็กโทรเนกาติวิตีต่ำกว่า H จึงยังนับเป็นไฮไดรด์ เช่น NaBH4 (H = −1)
                    hydride = false;
                }
            }

            if (has(atoms, 'H')) {
                if (hydride && symbols.length > 1) {
                    assign('H', -1, metalFound ? 'อยู่ในไฮไดรด์ของโลหะ' : 'สารนี้มีแต่ H กับธาตุที่มีค่าอิเล็กโทรเนกาติวิตีต่ำกว่า H (B หรือ Si)');
                } else {
                    assign('H', 1, '');
                }
            }

            if (has(atoms, 'O')) {
                for (i = 0; i < symbols.length; i += 1) {
                    symbol = symbols[i];

                    if (symbol !== 'O' && !has(values, symbol)) {
                        assign('O', -2, '');
                        break;
                    }
                }
            }

            if (!has(atoms, 'O') && !has(atoms, 'F')) {
                for (i = 0; i < HALOGENS.length; i += 1) {
                    symbol = HALOGENS[i];

                    if (has(atoms, symbol)) {
                        assign(symbol, -1, 'อยู่หมู่ 17 และมีค่าอิเล็กโทรเนกาติวิตีสูงสุดในสาร');
                        break;
                    }
                }
            }

            for (i = 0; i < symbols.length; i += 1) {
                symbol = symbols[i];

                if (has(values, symbol)) {
                    value = values[symbol];
                    sum += atoms[symbol] * value.n / value.d;
                    terms.push(
                        integerText(atoms[symbol]) +
                        '(' + fractionText(value, true) + ')'
                    );
                } else {
                    unknown.push(symbol);
                    terms.push(integerText(atoms[symbol]) + '(x)');
                }
            }

            if (unknown.length > 1) {
                throw new Error(UNKNOWN_ERROR);
            }

            steps.push(
                'ผลรวมเลขออกซิเดชันต้องเท่ากับประจุรวม ' +
                signedInteger(charge)
            );

            steps.push(terms.join(' + ') + ' = ' + signedInteger(charge));

            if (unknown.length === 1) {
                symbol = unknown[0];
                x = fraction(charge - sum, atoms[symbol]);
                // P4: ค่าที่เกินช่วงที่เป็นไปได้ของธาตุ แปลว่ากฎพื้นฐานใช้ไม่ได้ (เช่น มีพันธะเปอร์ออกไซด์ใน H2S2O8)
                if (has(OX_MAX, symbol) && x.n / x.d > OX_MAX[symbol] + 1e-9 || has(OX_MIN, symbol) && x.n / x.d < OX_MIN[symbol] - 1e-9) {
                    throw new Error('ได้ ' + symbol + ' = ' + fractionText(x, true) + ' ซึ่งอยู่นอกช่วงที่เป็นไปได้ของ ' + symbol + ' (' + (has(OX_MIN, symbol) ? signedInteger(OX_MIN[symbol]) + ' ถึง ' : 'สูงสุด ') + (has(OX_MAX, symbol) ? signedInteger(OX_MAX[symbol]) : '') + ') สารนี้อาจมีพันธะเปอร์ออกไซด์ (O−O) หรือโครงสร้างพิเศษ กฎพื้นฐานในหนังสือเรียนจึงหาค่าที่ถูกต้องไม่ได้');
                }
                values[symbol] = x;
                steps.push(
                    'x = ' + fractionText(x, true) +
                    ' ดังนั้น ' + symbol +
                    ' มีเลขออกซิเดชัน ' + fractionText(x, true)
                );
                // P4 ปิดงาน: หมายเหตุค่าเฉลี่ยขึ้นเฉพาะผลที่ไม่ใช่จำนวนเต็ม (Fe3O4 ขึ้น · Cr2O7^2- และ H2O2 ไม่ขึ้น) วางหลังบรรทัดคำตอบ
                if (atoms[symbol] > 1 && x.n % x.d !== 0) {
                    steps.push('ค่า ' + fractionText(x, true) + ' ไม่ใช่จำนวนเต็ม จึงเป็นค่าเฉลี่ยของ ' + symbol + ' ทั้ง ' + atoms[symbol] + ' อะตอม ในโครงสร้างจริงแต่ละอะตอมอาจมีเลขออกซิเดชันไม่เท่ากัน เช่น Fe3O4 มี Fe +2 หนึ่งอะตอมและ +3 สองอะตอม แต่บางสาร เช่น KO2 อะตอมทั้งสองเท่ากันจริงที่ −1/2');
                }
            } else if (sum !== charge) {
                throw new Error('ผลรวมเลขออกซิเดชันไม่ตรงกับประจุรวม ตรวจสูตรสารและประจุอีกครั้ง');
            } else {
                steps.push(
                    'ตรวจสอบแล้วผลรวมเลขออกซิเดชันเท่ากับ ' +
                    signedInteger(charge)
                );
            }
        }

        for (i = 0; i < symbols.length; i += 1) {
            symbol = symbols[i];
            value = values[symbol];

            states.push({
                symbol: symbol,
                count: atoms[symbol],
                value: { n: value.n, d: value.d },
                text: fractionText(value, true)
            });
        }

        return {
            states: states,
            steps: steps
        };
    }

    function variableName(index) {
        var result = '';

        do {
            result = String.fromCharCode(97 + index % 26) + result;
            index = Math.floor(index / 26) - 1;
        } while (index >= 0);

        return result;
    }

    function parseEquationSide(text) {
        var parts = text.split('+');
        var formulas = [];
        var formula;
        var i;

        for (i = 0; i < parts.length; i += 1) {
            formula = trim(parts[i]).replace(/^\d+\s*/, '');

            if (!formula || /[\^+\-\u2212=→⇒]/.test(formula)) {
                throw new Error('รูปแบบสมการไม่ถูกต้อง กรุณาตรวจสูตรสารอีกครั้ง');
            }

            formulas.push(formula);
        }

        return formulas;
    }

    function solveNullSpace(matrix, columns) {
        var rows = matrix.length;
        var pivots = [];
        var pivotFlags = [];
        var vector = [];
        var coefficients = [];
        var pivotRow = 0;
        var freeColumn = -1;
        var denominator = 1;
        var common = 0;
        var pivot;
        var factor;
        var temp;
        var i;
        var j;
        var k;

        for (j = 0; j < columns && pivotRow < rows; j += 1) {
            i = pivotRow;

            while (i < rows && matrix[i][j].n === 0) {
                i += 1;
            }

            if (i === rows) {
                continue;
            }

            if (i !== pivotRow) {
                temp = matrix[i];
                matrix[i] = matrix[pivotRow];
                matrix[pivotRow] = temp;
            }

            pivot = matrix[pivotRow][j];

            for (k = 0; k < columns; k += 1) {
                matrix[pivotRow][k] = divide(matrix[pivotRow][k], pivot);
            }

            for (i = 0; i < rows; i += 1) {
                if (i === pivotRow || matrix[i][j].n === 0) {
                    continue;
                }

                factor = matrix[i][j];

                for (k = 0; k < columns; k += 1) {
                    matrix[i][k] = subtract(
                        matrix[i][k],
                        multiply(factor, matrix[pivotRow][k])
                    );
                }
            }

            pivots.push(j);
            pivotFlags[j] = true;
            pivotRow += 1;
        }

        if (columns - pivots.length !== 1) {
            throw new Error(BALANCE_ERROR);
        }

        for (j = 0; j < columns; j += 1) {
            vector[j] = fraction(0);

            if (!pivotFlags[j]) {
                freeColumn = j;
            }
        }

        vector[freeColumn] = fraction(1);

        for (i = 0; i < pivots.length; i += 1) {
            vector[pivots[i]] = negate(matrix[i][freeColumn]);
        }

        for (j = 0; j < columns; j += 1) {
            if (vector[j].n <= 0) {
                throw new Error(BALANCE_ERROR);
            }

            denominator = lcm(denominator, vector[j].d);
        }

        for (j = 0; j < columns; j += 1) {
            coefficients[j] = vector[j].n * (denominator / vector[j].d);

            if (!isInteger(coefficients[j]) || coefficients[j] <= 0) {
                throw new Error(BALANCE_ERROR);
            }

            common = gcd(common, coefficients[j]);
        }

        for (j = 0; j < columns; j += 1) {
            coefficients[j] /= common;
        }

        return {
            coefficients: coefficients,
            freeColumn: freeColumn,
            vector: vector,
            multiplier: denominator,
            divisor: common
        };
    }

    function equationTerm(count, name) {
        return (count === 1 ? '' : integerText(count)) + name;
    }

    function renderSide(side) {
        var parts = [];
        var i;

        for (i = 0; i < side.length; i += 1) {
            parts.push(
                (side[i].coef === 1 ? '' : integerText(side[i].coef)) +
                side[i].formula
            );
        }

        return parts.join(' + ');
    }

    function balanceEquation(text, countAtoms) {
        var sides;
        var leftFormulas;
        var rightFormulas;
        var formulas;
        var leftCount;
        var atoms = [];
        var symbols = [];
        var seen = Object.create(null);
        var matrix = [];
        var names = [];
        var assignments = [];
        var initialValues = [];
        var finalValues = [];
        var left = [];
        var right = [];
        var table = [];
        var steps = [];
        var solution;
        var coefficients;
        var resultText;
        var keys;
        var row;
        var symbol;
        var count;
        var leftTerms;
        var rightTerms;
        var leftTotal;
        var rightTotal;
        var entry;
        var free;
        var i;
        var j;

        if (typeof text !== 'string' || !trim(text)) {
            throw new Error('กรุณาระบุสมการเคมี');
        }

        sides = trim(text).split(/->|→|=|⇒/);

        if (sides.length !== 2 || !trim(sides[0]) || !trim(sides[1])) {
            throw new Error('สมการต้องมีสารทั้งสองฝั่งและมีลูกศรเพียงหนึ่งตำแหน่ง');
        }

        leftFormulas = parseEquationSide(sides[0]);
        rightFormulas = parseEquationSide(sides[1]);
        formulas = leftFormulas.concat(rightFormulas);
        leftCount = leftFormulas.length;

        for (i = 0; i < formulas.length; i += 1) {
            atoms[i] = readAtoms(formulas[i], countAtoms);
            names[i] = variableName(i);
            assignments.push(names[i] + ' แทน ' + formulas[i]);
            keys = Object.keys(atoms[i]);

            for (j = 0; j < keys.length; j += 1) {
                symbol = keys[j];

                if (!has(seen, symbol)) {
                    seen[symbol] = true;
                    symbols.push(symbol);
                }
            }
        }

        steps.push(
            'ตั้งตัวแปร ' + names.join(', ') +
            ' แทนสัมประสิทธิ์ของสารตามลำดับ'
        );
        steps.push(assignments.join(', '));

        for (i = 0; i < symbols.length; i += 1) {
            symbol = symbols[i];
            row = [];
            leftTerms = [];
            rightTerms = [];

            for (j = 0; j < formulas.length; j += 1) {
                count = has(atoms[j], symbol) ? atoms[j][symbol] : 0;

                row.push(fraction(j < leftCount ? count : -count));

                if (count > 0) {
                    if (j < leftCount) {
                        leftTerms.push(equationTerm(count, names[j]));
                    } else {
                        rightTerms.push(equationTerm(count, names[j]));
                    }
                }
            }

            if (leftTerms.length === 0 || rightTerms.length === 0) {
                throw new Error('ธาตุ ' + symbol + ' มีอยู่ฝั่งเดียว ดุลไม่ได้');
            }

            matrix.push(row);

            steps.push(
                symbol + ': ' +
                leftTerms.join(' + ') + ' = ' +
                rightTerms.join(' + ')
            );
        }

        solution = solveNullSpace(matrix, formulas.length);
        coefficients = solution.coefficients;
        free = solution.freeColumn;

        steps.push('สร้างเมทริกซ์จากจำนวนอะตอมของแต่ละธาตุ โดยกำหนดจำนวนอะตอมฝั่งขวาเป็นค่าลบ');
        steps.push('ใช้การกำจัดแบบเกาส์ด้วยเศษส่วนเพื่อหาความสัมพันธ์ของสัมประสิทธิ์');

        for (i = 0; i < formulas.length; i += 1) {
            if (i !== free) {
                initialValues.push(
                    names[i] + ' = ' + fractionText(solution.vector[i], false)
                );
                finalValues.push(
                    names[i] + ' = ' + integerText(coefficients[i])
                );
            }

            entry = {
                coef: coefficients[i],
                formula: formulas[i]
            };

            if (i < leftCount) {
                left.push(entry);
            } else {
                right.push(entry);
            }
        }

        steps.push(
            'เลือกค่าเริ่มต้นให้ ' + names[free] +
            ' = 1 ได้ ' + initialValues.join(', ')
        );

        steps.push(
            'คูณสัมประสิทธิ์ทุกตัวด้วย ' +
            integerText(solution.multiplier) +
            ' ซึ่งเป็นตัวคูณร่วมน้อยของตัวส่วน'
        );

        if (solution.divisor > 1) {
            steps.push(
                'หารสัมประสิทธิ์ทุกตัวด้วย ' +
                integerText(solution.divisor) +
                ' เพื่อให้เป็นจำนวนเต็มบวกน้อยที่สุด'
            );
        }

        steps.push(
            'ให้ ' + names[free] + ' = ' +
            integerText(coefficients[free]) +
            ' ได้ ' + finalValues.join(', ') +
            ' ซึ่งเป็นอัตราส่วนจำนวนเต็มบวกน้อยที่สุด'
        );

        resultText = renderSide(left) + ' → ' + renderSide(right);
        steps.push('สมการที่ดุลแล้ว: ' + resultText);

        for (i = 0; i < symbols.length; i += 1) {
            symbol = symbols[i];
            leftTotal = 0;
            rightTotal = 0;

            for (j = 0; j < formulas.length; j += 1) {
                count = has(atoms[j], symbol) ? atoms[j][symbol] : 0;

                if (j < leftCount) {
                    leftTotal += count * coefficients[j];
                } else {
                    rightTotal += count * coefficients[j];
                }
            }

            if (leftTotal !== rightTotal) {
                throw new Error(BALANCE_ERROR);
            }

            table.push({
                symbol: symbol,
                left: leftTotal,
                right: rightTotal
            });

            steps.push(
                'ตรวจจำนวนอะตอม ' + symbol +
                ' ซ้าย ' + integerText(leftTotal) +
                ' ขวา ' + integerText(rightTotal)
            );
        }

        return {
            coefficients: coefficients,
            left: left,
            right: right,
            text: resultText,
            table: table,
            steps: steps
        };
    }

    function checkResult(value) {
        if (!isNumber(value)) {
            throw new Error('ผลการคำนวณเกินช่วงตัวเลขที่รองรับ');
        }
        return value === 0 ? 0 : value;
    }

    function moleConvert2(o) {
        var known;
        var value;
        var molarMass;
        var volumeDm3;
        var avogadro;
        var stp;
        var hasMass;
        var hasVolume;
        var mol = null;
        var mass = null;
        var particles = null;
        var volume = null;
        var conc = null;
        var steps = [];
        var molText;

        if (!o || typeof o !== 'object') {
            throw new Error('กรุณาระบุข้อมูลสำหรับคำนวณโมล');
        }

        known = o.known;
        value = o.value;
        molarMass = o.molarMass;
        volumeDm3 = o.volumeDm3;
        avogadro = o.avogadro;
        stp = o.stp;

        hasMass = molarMass !== null && typeof molarMass !== 'undefined';
        hasVolume = volumeDm3 !== null && typeof volumeDm3 !== 'undefined';

        if (['mass', 'mol', 'particles', 'volume', 'conc'].indexOf(known) === -1) {
            throw new Error('ชนิดของปริมาณที่ทราบไม่ถูกต้อง');
        }

        if (!isNumber(value) || value < 0) {
            throw new Error('ค่าที่ทราบต้องเป็นจำนวนที่ไม่ติดลบ');
        }

        if (!isNumber(avogadro) || avogadro <= 0) {
            throw new Error('กรุณาระบุค่าคงตัวอาโวกาโดรที่มากกว่าศูนย์');
        }

        if (!isNumber(stp) || stp <= 0) {
            throw new Error('กรุณาระบุปริมาตรต่อโมลของแก๊สที่ STP ที่มากกว่าศูนย์');
        }

        if (hasMass && (!isNumber(molarMass) || molarMass <= 0)) {
            throw new Error('มวลโมเลกุลต้องเป็นจำนวนที่มากกว่าศูนย์');
        }

        if (hasVolume && (!isNumber(volumeDm3) || volumeDm3 <= 0)) {
            throw new Error('ปริมาตรสารละลายต้องเป็นจำนวนที่มากกว่าศูนย์');
        }

        if (known === 'conc' && !hasVolume) {
            throw new Error('กรุณาระบุปริมาตรสารละลายเป็น dm³ เพื่อคำนวณจำนวนโมล');
        }

        switch (known) {
        case 'mass':
            mass = value;

            if (!hasMass) {
                steps.push('ทราบมวลสาร ' + numberText(value) + ' g');
                steps.push('ต้องใส่มวลโมเลกุลเพื่อคำนวณจำนวนโมลจากมวลสาร');
                steps.push('ยังคำนวณจำนวนอนุภาค ปริมาตรแก๊ส และความเข้มข้นไม่ได้');

                return {
                    mol: null,
                    mass: mass,
                    particles: null,
                    volume: null,
                    conc: null,
                    steps: steps
                };
            }

            mol = checkResult(value / molarMass);

            steps.push(
                'จำนวนโมล = มวลสาร ÷ มวลโมเลกุล = ' +
                numberText(value) + ' ÷ ' +
                numberText(molarMass) + ' = ' +
                numberText(mol) + ' mol'
            );
            break;

        case 'mol':
            mol = value;
            steps.push('ทราบจำนวนโมล ' + numberText(mol) + ' mol');
            break;

        case 'particles':
            particles = value;
            mol = checkResult(value / avogadro);

            steps.push(
                'จำนวนโมล = จำนวนอนุภาค ÷ ค่าคงตัวอาโวกาโดร = (' +
                scientificText(value) + ') ÷ (' +
                scientificText(avogadro) + ') = ' +
                numberText(mol) + ' mol'
            );
            break;

        case 'volume':
            volume = value;
            mol = checkResult(value / stp);

            steps.push(
                'จำนวนโมล = ปริมาตรแก๊สที่ STP ÷ ปริมาตรต่อโมล = ' +
                numberText(value) + ' ÷ ' +
                numberText(stp) + ' = ' +
                numberText(mol) + ' mol'
            );
            break;

        case 'conc':
            conc = value;
            mol = checkResult(value * volumeDm3);

            steps.push(
                'จำนวนโมล = ความเข้มข้น × ปริมาตรสารละลาย = ' +
                numberText(value) + ' × ' +
                numberText(volumeDm3) + ' = ' +
                numberText(mol) + ' mol'
            );
            break;
        }

        molText = numberText(mol);

        if (known !== 'mass') {
            if (hasMass) {
                mass = checkResult(mol * molarMass);

                steps.push(
                    'มวลสาร = จำนวนโมล × มวลโมเลกุล = ' +
                    molText + ' × ' +
                    numberText(molarMass) + ' = ' +
                    numberText(mass) + ' g'
                );
            } else {
                steps.push('ต้องใส่มวลโมเลกุลเพื่อคำนวณมวลสาร');
            }
        }

        if (known !== 'particles') {
            particles = checkResult(mol * avogadro);

            steps.push(
                'จำนวนอนุภาค = จำนวนโมล × ค่าคงตัวอาโวกาโดร = ' +
                molText + ' × (' +
                scientificText(avogadro) + ') = ' +
                scientificText(particles) + ' อนุภาค'
            );
        }

        if (known !== 'volume') {
            volume = checkResult(mol * stp);

            steps.push(
                'ปริมาตรแก๊สที่ STP = จำนวนโมล × ปริมาตรต่อโมล = ' +
                molText + ' × ' +
                numberText(stp) + ' = ' +
                numberText(volume) + ' dm³'
            );
        }

        if (known !== 'conc') {
            if (hasVolume) {
                conc = checkResult(mol / volumeDm3);

                steps.push(
                    'ความเข้มข้น = จำนวนโมล ÷ ปริมาตรสารละลาย = ' +
                    molText + ' ÷ ' +
                    numberText(volumeDm3) + ' = ' +
                    numberText(conc) + ' mol/dm³'
                );
            } else {
                steps.push('ต้องใส่ปริมาตรสารละลายเป็น dm³ เพื่อคำนวณความเข้มข้น');
            }
        }

        return {
            mol: mol,
            mass: mass,
            particles: particles,
            volume: volume,
            conc: conc,
            steps: steps
        };
    }

    return {
        parseSpecies: parseSpecies,
        oxidationStates: oxidationStates,
        balanceEquation: balanceEquation,
        moleConvert2: moleConvert2
    };
});
(function (root, factory) {
    var api = factory();
    root.P4Lin = api; if (typeof module === 'object' && module.exports) module.exports.P4Lin = api;
})(this, function () {
    'use strict';

    var MINUS = '−';
    var SUB = '₀₁₂₃₄₅₆₇₈₉';
    var MAX_INT = 9007199254740991;

    function fail(message) {
        throw new Error(message);
    }

    function finiteNumber(x) {
        return typeof x === 'number' && isFinite(x);
    }

    function checkedNumber(x) {
        if (!finiteNumber(x)) {
            fail('ผลลัพธ์เกินขอบเขตของตัวเลข');
        }
        return x === 0 ? 0 : x;
    }

    function checkedInt(x) {
        if (!finiteNumber(x) || Math.floor(x) !== x ||
                Math.abs(x) > MAX_INT) {
            fail('จำนวนเต็มเกินขอบเขตที่คำนวณได้อย่างแม่นยำ');
        }
        return x === 0 ? 0 : x;
    }

    function groupDigits(s) {
        return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    function intText(x) {
        return (x < 0 ? MINUS : '') + groupDigits(String(Math.abs(x)));
    }

    function trimDecimal(s) {
        if (s.indexOf('.') !== -1) {
            s = s.replace(/0+$/, '').replace(/\.$/, '');
        }
        return s;
    }

    function numberText(x) {
        var sign, s, parts, exponent, digits, position;

        x = checkedNumber(x);
        if (x === 0) {
            return '0';
        }

        sign = x < 0 ? MINUS : '';
        x = Math.abs(x);

        if (Math.floor(x) === x && x <= MAX_INT) {
            return sign + groupDigits(String(x));
        }

        s = x.toPrecision(6);
        parts = s.split('e');

        if (parts.length === 2) {
            exponent = parseInt(parts[1], 10);
            digits = parts[0].replace('.', '');
            position = exponent + 1;

            if (position <= 0) {
                s = '0.' + new Array(1 - position).join('0') + digits;
            } else if (position >= digits.length) {
                s = digits + new Array(position - digits.length + 1).join('0');
            } else {
                s = digits.slice(0, position) + '.' + digits.slice(position);
            }
        }

        parts = trimDecimal(s).split('.');
        return sign + groupDigits(parts[0]) +
            (parts.length > 1 ? '.' + parts[1] : '');
    }

    function angleText(x) {
        var s = trimDecimal(checkedNumber(x).toFixed(4));
        return s.replace(/-/g, MINUS) + '°';
    }

    function subscript(x) {
        return String(x).replace(/\d/g, function (digit) {
            return SUB.charAt(Number(digit));
        });
    }

    function cellName(name, i, j) {
        return name + subscript(i + 1) + subscript(j + 1);
    }

    function paren(s) {
        return '(' + s + ')';
    }

    function signedSum(values, formatter) {
        var result = '';
        var i, s;

        for (i = 0; i < values.length; i += 1) {
            s = formatter(values[i]);
            if (i === 0) {
                result = s;
            } else if (s.charAt(0) === MINUS) {
                result += ' ' + MINUS + ' ' + s.slice(1);
            } else {
                result += ' + ' + s;
            }
        }

        return result;
    }

    function vectorText(v) {
        return '[' + v.map(numberText).join(', ') + ']';
    }

    function validateVector(v, name) {
        var i;

        if (!Array.isArray(v) || (v.length !== 2 && v.length !== 3)) {
            fail('เวกเตอร์ ' + name + ' ต้องมี 2 หรือ 3 มิติ');
        }

        for (i = 0; i < v.length; i += 1) {
            if (!finiteNumber(v[i])) {
                fail('ส่วนประกอบของเวกเตอร์ ' + name + ' ต้องเป็นตัวเลขจำกัด');
            }
        }

        return v.slice();
    }

    function magnitude(v) {
        var scale = 0;
        var sum = 0;
        var i, t;

        for (i = 0; i < v.length; i += 1) {
            scale = Math.max(scale, Math.abs(v[i]));
        }

        if (scale === 0) {
            return 0;
        }

        for (i = 0; i < v.length; i += 1) {
            t = v[i] / scale;
            sum += t * t;
        }

        return checkedNumber(scale * Math.sqrt(sum));
    }

    function magnitudeSteps(v, name, steps) {
        var axes = ['x', 'y', 'z'];
        var formula = [];
        var terms = [];
        var squares = [];
        var sum = 0;
        var mag = magnitude(v);
        var i, square;

        for (i = 0; i < v.length; i += 1) {
            formula.push(axes[i] + '²');
            terms.push(paren(numberText(v[i])) + '²');
            square = v[i] * v[i];
            squares.push(square);
            sum += square;
        }

        steps.push('หาขนาดของเวกเตอร์ ' + name);
        steps.push('|' + name + '| = √(' + formula.join(' + ') + ')');
        steps.push('= √(' + terms.join(' + ') + ')');

        if (isFinite(sum) && (sum !== 0 || mag === 0)) {
            steps.push('= √(' + squares.map(numberText).join(' + ') +
                ') = √(' + numberText(sum) + ') = ' + numberText(mag));
        } else {
            steps.push('= ' + numberText(mag));
        }

        return mag;
    }

    function dotSteps(a, b, steps) {
        var terms = [];
        var products = [];
        var sum = 0;
        var i, product;

        for (i = 0; i < a.length; i += 1) {
            terms.push(paren(numberText(a[i])) + paren(numberText(b[i])));
            product = checkedNumber(a[i] * b[i]);
            products.push(product);
            sum = checkedNumber(sum + product);
        }

        steps.push('หาผลคูณเชิงสเกลาร์');
        steps.push('A · B = ' + terms.join(' + '));
        steps.push('= ' + signedSum(products, numberText) +
            ' = ' + numberText(sum));

        return sum;
    }

    function vecOp(op, a, b) {
        var steps = [];
        var value, text, i, j, k, p, q, sign;
        var axes = ['x', 'y', 'z'];
        var units = ['i', 'j', 'k'];
        var magA, magB, dot, cosine, degrees;
        var normalizedDot = 0;
        var expression;

        if (op !== 'add' && op !== 'sub' && op !== 'dot' &&
                op !== 'cross' && op !== 'angle' && op !== 'mag') {
            fail('ไม่พบการดำเนินการเวกเตอร์ที่ระบุ');
        }

        a = validateVector(a, 'A');

        if (op !== 'mag') {
            b = validateVector(b, 'B');
            if (a.length !== b.length) {
                fail('เวกเตอร์ทั้งสองต้องมีมิติเท่ากัน');
            }
        }

        if (op === 'mag') {
            steps.push('กำหนด A = ' + vectorText(a));
            value = magnitudeSteps(a, 'A', steps);
            text = numberText(value);
        } else {
            steps.push('กำหนด A = ' + vectorText(a) +
                ' และ B = ' + vectorText(b));

            if (op === 'add' || op === 'sub') {
                value = [];
                sign = op === 'add' ? '+' : MINUS;

                steps.push(op === 'add' ?
                    'บวกส่วนประกอบที่อยู่ตำแหน่งเดียวกัน' :
                    'ลบส่วนประกอบที่อยู่ตำแหน่งเดียวกัน');

                for (i = 0; i < a.length; i += 1) {
                    value[i] = checkedNumber(op === 'add' ?
                        a[i] + b[i] : a[i] - b[i]);

                    steps.push('แกน ' + axes[i] + ' = ' +
                        paren(numberText(a[i])) + ' ' + sign + ' ' +
                        paren(numberText(b[i])) + ' = ' +
                        numberText(value[i]));
                }

                text = vectorText(value);
                steps.push('A ' + sign + ' B = ' + text);
            } else if (op === 'dot') {
                value = dotSteps(a, b, steps);
                text = numberText(value);
            } else if (op === 'cross') {
                if (a.length === 2) {
                    a.push(0);
                    b.push(0);
                    steps.push('เวกเตอร์ 2 มิติ ให้ถือว่าส่วนประกอบแกน z = 0');
                    steps.push('จึงได้ A = ' + vectorText(a) +
                        ' และ B = ' + vectorText(b));
                }

                steps.push('หาผลคูณเชิงเวกเตอร์ด้วยดีเทอร์มิแนนต์');
                steps.push('A × B = | i  j  k |');
                steps.push('          | ' + a.map(numberText).join('  ') + ' |');
                steps.push('          | ' + b.map(numberText).join('  ') + ' |');
                steps.push('กระจายดีเทอร์มิแนนต์ตามแถวแรก');
                steps.push('A × B = i(AᵧB𝓏 − A𝓏Bᵧ) − ' +
                    'j(AₓB𝓏 − A𝓏Bₓ) + k(AₓBᵧ − AᵧBₓ)');

                value = [];

                for (i = 0; i < 3; i += 1) {
                    j = (i + 1) % 3;
                    k = (i + 2) % 3;
                    p = checkedNumber(a[j] * b[k]);
                    q = checkedNumber(a[k] * b[j]);
                    value[i] = checkedNumber(p - q);

                    expression = paren(numberText(a[j])) +
                        paren(numberText(b[k])) + ' − ' +
                        paren(numberText(a[k])) +
                        paren(numberText(b[j]));

                    if (i === 1) {
                        steps.push('สัมประสิทธิ์ของ j = −[' +
                            paren(numberText(a[k])) +
                            paren(numberText(b[j])) + ' − ' +
                            paren(numberText(a[j])) +
                            paren(numberText(b[k])) + ']');
                        steps.push('= ' + expression + ' = ' +
                            paren(numberText(p)) + ' − ' +
                            paren(numberText(q)) + ' = ' +
                            numberText(value[i]));
                    } else {
                        steps.push('สัมประสิทธิ์ของ ' + units[i] +
                            ' = ' + expression + ' = ' +
                            paren(numberText(p)) + ' − ' +
                            paren(numberText(q)) + ' = ' +
                            numberText(value[i]));
                    }
                }

                text = vectorText(value);
                steps.push('ดังนั้น A × B = ' + text);
            } else {
                magA = magnitude(a);
                magB = magnitude(b);

                if (magA === 0 || magB === 0) {
                    fail('หามุมกับเวกเตอร์ศูนย์ไม่ได้');
                }

                steps.push('หามุมระหว่างเวกเตอร์ด้วยสูตร');
                steps.push('cos θ = (A · B) ÷ (|A||B|)');

                dot = dotSteps(a, b, steps);
                magnitudeSteps(a, 'A', steps);
                magnitudeSteps(b, 'B', steps);

                for (i = 0; i < a.length; i += 1) {
                    normalizedDot += (a[i] / magA) * (b[i] / magB);
                }

                cosine = Math.max(-1, Math.min(1, normalizedDot));

                if (Math.abs(1 - Math.abs(cosine)) < 1e-15) {
                    cosine = cosine < 0 ? -1 : 1;
                }

                degrees = checkedNumber(Math.acos(cosine) * 180 / Math.PI);

                steps.push('cos θ = ' + paren(numberText(dot)) +
                    ' ÷ [' + paren(numberText(magA)) +
                    paren(numberText(magB)) + ']');
                steps.push('cos θ ≈ ' + numberText(cosine));
                steps.push('θ = arccos(' + numberText(cosine) +
                    ') ≈ ' + angleText(degrees));

                value = degrees;
                text = angleText(degrees);
            }
        }

        return {
            value: value,
            text: text,
            steps: steps
        };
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

        return a;
    }

    function fraction(n, d) {
        var g;

        n = checkedInt(n);
        d = checkedInt(d);

        if (d === 0) {
            fail('ตัวส่วนเป็นศูนย์ไม่ได้');
        }

        if (n === 0) {
            return { n: 0, d: 1 };
        }

        if (d < 0) {
            n = -n;
            d = -d;
        }

        g = gcd(n, d);

        return {
            n: n / g,
            d: d / g
        };
    }

    function decimalFraction(s) {
        var match, sign, whole, decimals, exponent;
        var digits, scale, n, d, i;

        match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(s);

        if (!match) {
            fail('รูปแบบตัวเลขไม่ถูกต้อง');
        }

        sign = match[1] === '-' ? -1 : 1;
        whole = match[2] || '0';
        decimals = match[3] || match[4] || '';
        exponent = match[5] ? Number(match[5]) : 0;

        digits = (whole + decimals).replace(/^0+/, '');

        if (digits === '') {
            return fraction(0, 1);
        }

        if (!finiteNumber(exponent) || Math.floor(exponent) !== exponent) {
            fail('เลขชี้กำลังไม่ถูกต้อง');
        }

        scale = decimals.length - exponent;

        while (digits.charAt(digits.length - 1) === '0' && scale > 0) {
            digits = digits.slice(0, -1);
            scale -= 1;
        }

        if (scale < -15 || scale > 53 || digits.length > 16) {
            fail('จำนวนเกินขอบเขตที่คำนวณได้อย่างแม่นยำ');
        }

        n = checkedInt(Number(digits));
        d = 1;

        if (scale < 0) {
            for (i = 0; i < -scale; i += 1) {
                n = checkedInt(n * 10);
            }
        } else {
            for (i = 0; i < scale; i += 1) {
                if (n % 10 === 0) {
                    n /= 10;
                } else if (n % 5 === 0) {
                    n /= 5;
                    d = checkedInt(d * 2);
                } else if (n % 2 === 0) {
                    n /= 2;
                    d = checkedInt(d * 5);
                } else {
                    d = checkedInt(d * 10);
                }
            }
        }

        return fraction(sign * n, d);
    }

    function parseEntry(s) {
        var parts, left, right;

        if (typeof s === 'number') {
            if (!finiteNumber(s)) {
                fail('ค่าที่ระบุต้องเป็นตัวเลขจำกัด');
            }
            s = String(s);
        }

        if (typeof s !== 'string') {
            fail('ค่าที่ระบุต้องเป็นตัวเลขหรือข้อความแสดงจำนวน');
        }

        s = s.replace(/−/g, '-').replace(/^\s+|\s+$/g, '');

        if (s === '') {
            fail('กรุณาระบุจำนวน');
        }

        parts = s.split('/');

        if (parts.length === 1) {
            return decimalFraction(parts[0]);
        }

        if (parts.length !== 2) {
            fail('รูปแบบเศษส่วนไม่ถูกต้อง');
        }

        left = decimalFraction(parts[0].replace(/^\s+|\s+$/g, ''));
        right = decimalFraction(parts[1].replace(/^\s+|\s+$/g, ''));

        if (right.n === 0) {
            fail('ตัวส่วนเป็นศูนย์ไม่ได้');
        }

        return divFrac(left, right);
    }

    function asFraction(x) {
        if (typeof x === 'number' || typeof x === 'string') {
            return parseEntry(x);
        }

        if (x && typeof x === 'object' &&
                finiteNumber(x.n) && finiteNumber(x.d) &&
                Math.floor(x.n) === x.n && Math.floor(x.d) === x.d) {
            return fraction(x.n, x.d);
        }

        fail('สมาชิกเมทริกซ์ต้องเป็นจำนวนหรือเศษส่วนที่ถูกต้อง');
    }

    function fracText(x) {
        var f = asFraction(x);

        if (f.d === 1) {
            return intText(f.n);
        }

        return intText(f.n) + '/' + intText(f.d);
    }

    function negFrac(a) {
        return fraction(-a.n, a.d);
    }

    function addFrac(a, b) {
        var g = gcd(a.d, b.d);
        var left = checkedInt(a.n * (b.d / g));
        var right = checkedInt(b.n * (a.d / g));
        var n = checkedInt(left + right);
        var h = gcd(n, g);
        var d = checkedInt((a.d / g) * (b.d / h));

        return fraction(n / h, d);
    }

    function subFrac(a, b) {
        return addFrac(a, negFrac(b));
    }

    function mulFrac(a, b) {
        var g1 = gcd(a.n, b.d);
        var g2 = gcd(b.n, a.d);

        return fraction(
            checkedInt((a.n / g1) * (b.n / g2)),
            checkedInt((a.d / g2) * (b.d / g1))
        );
    }

    function divFrac(a, b) {
        if (b.n === 0) {
            fail('หารด้วยศูนย์ไม่ได้');
        }

        return mulFrac(a, fraction(b.d, b.n));
    }

    function zero() {
        return { n: 0, d: 1 };
    }

    function one() {
        return { n: 1, d: 1 };
    }

    function fracParen(x) {
        return paren(fracText(x));
    }

    function productText(values) {
        return values.map(fracParen).join('');
    }

    function productFrac(values) {
        var result = one();
        var i;

        for (i = 0; i < values.length; i += 1) {
            result = mulFrac(result, values[i]);
        }

        return result;
    }

    function sumFrac(values) {
        var result = zero();
        var i;

        for (i = 0; i < values.length; i += 1) {
            result = addFrac(result, values[i]);
        }

        return result;
    }

    function validateMatrix(matrix, name) {
        var result = [];
        var rows, cols, i, j;

        if (!Array.isArray(matrix) ||
                matrix.length < 1 || matrix.length > 3) {
            fail('เมทริกซ์ ' + name + ' ต้องมี 1 ถึง 3 แถว');
        }

        rows = matrix.length;

        if (!Array.isArray(matrix[0]) ||
                matrix[0].length < 1 || matrix[0].length > 3) {
            fail('เมทริกซ์ ' + name + ' ต้องมี 1 ถึง 3 คอลัมน์');
        }

        cols = matrix[0].length;

        for (i = 0; i < rows; i += 1) {
            if (!Array.isArray(matrix[i]) || matrix[i].length !== cols) {
                fail('ทุกแถวของเมทริกซ์ ' + name +
                    ' ต้องมีจำนวนคอลัมน์เท่ากัน');
            }

            result[i] = [];

            for (j = 0; j < cols; j += 1) {
                result[i][j] = asFraction(matrix[i][j]);
            }
        }

        return result;
    }

    function matrixText(matrix) {
        return '[' + matrix.map(function (row) {
            return '[' + row.map(fracText).join(', ') + ']';
        }).join(', ') + ']';
    }

    function matrixSize(matrix) {
        return matrix.length + '×' + matrix[0].length;
    }

    function transpose(matrix) {
        var result = [];
        var i, j;

        for (j = 0; j < matrix[0].length; j += 1) {
            result[j] = [];

            for (i = 0; i < matrix.length; i += 1) {
                result[j][i] = fraction(matrix[i][j].n, matrix[i][j].d);
            }
        }

        return result;
    }

    function minorMatrix(matrix, row, col) {
        var result = [];
        var current, i, j;

        for (i = 0; i < matrix.length; i += 1) {
            if (i !== row) {
                current = [];

                for (j = 0; j < matrix[i].length; j += 1) {
                    if (j !== col) {
                        current.push(matrix[i][j]);
                    }
                }

                result.push(current);
            }
        }

        return result;
    }

    function det2(matrix) {
        return subFrac(
            mulFrac(matrix[0][0], matrix[1][1]),
            mulFrac(matrix[0][1], matrix[1][0])
        );
    }

    function det2Expression(matrix) {
        return productText([matrix[0][0], matrix[1][1]]) +
            ' − ' + productText([matrix[0][1], matrix[1][0]]);
    }

    function determinant(matrix, steps) {
        var size = matrix.length;
        var result, ad, bc;
        var down, up, downProducts, upProducts, downSum, upSum;
        var i;

        if (size !== matrix[0].length) {
            fail('การหาดีเทอร์มิแนนต์ต้องใช้เมทริกซ์จัตุรัส');
        }

        if (size === 1) {
            result = fraction(matrix[0][0].n, matrix[0][0].d);
            steps.push('ดีเทอร์มิแนนต์ของเมทริกซ์ 1×1 เท่ากับสมาชิกเพียงตัวเดียว');
            steps.push('det(A) = ' + fracText(result));
            return result;
        }

        if (size === 2) {
            ad = mulFrac(matrix[0][0], matrix[1][1]);
            bc = mulFrac(matrix[0][1], matrix[1][0]);
            result = subFrac(ad, bc);

            steps.push('หาดีเทอร์มิแนนต์ของเมทริกซ์ 2×2 ด้วยสูตร ad − bc');
            steps.push('det(A) = ' + det2Expression(matrix));
            steps.push('= ' + fracParen(ad) + ' − ' +
                fracParen(bc) + ' = ' + fracText(result));

            return result;
        }

        steps.push('หาดีเทอร์มิแนนต์ของเมทริกซ์ 3×3 ด้วยกฎซาร์รัส');
        steps.push('เขียนสองคอลัมน์แรกซ้ำทางขวา');

        for (i = 0; i < 3; i += 1) {
            steps.push('แถวที่ ' + (i + 1) + '  ' +
                matrix[i].concat(matrix[i].slice(0, 2)).map(fracText).join('  '));
        }

        down = [
            [matrix[0][0], matrix[1][1], matrix[2][2]],
            [matrix[0][1], matrix[1][2], matrix[2][0]],
            [matrix[0][2], matrix[1][0], matrix[2][1]]
        ];

        up = [
            [matrix[2][0], matrix[1][1], matrix[0][2]],
            [matrix[2][1], matrix[1][2], matrix[0][0]],
            [matrix[2][2], matrix[1][0], matrix[0][1]]
        ];

        downProducts = down.map(productFrac);
        upProducts = up.map(productFrac);
        downSum = sumFrac(downProducts);
        upSum = sumFrac(upProducts);
        result = subFrac(downSum, upSum);

        steps.push('ผลรวมแนวทแยงลง = ' +
            down.map(productText).join(' + '));
        steps.push('= ' + signedSum(downProducts, fracText) +
            ' = ' + fracText(downSum));

        steps.push('ผลรวมแนวทแยงขึ้น = ' +
            up.map(productText).join(' + '));
        steps.push('= ' + signedSum(upProducts, fracText) +
            ' = ' + fracText(upSum));

        steps.push('det(A) = ผลรวมแนวทแยงลง − ผลรวมแนวทแยงขึ้น');
        steps.push('= [' + down.map(productText).join(' + ') +
            '] − [' + up.map(productText).join(' + ') + ']');
        steps.push('= ' + fracParen(downSum) + ' − ' +
            fracParen(upSum) + ' = ' + fracText(result));

        return result;
    }

    function inverse(matrix, steps) {
        var det = determinant(matrix, steps);
        var size = matrix.length;
        var cofactors = [];
        var adj, result = [];
        var minor, minorDet, cofactor, sign;
        var i, j, label, minorLabel;

        if (det.n === 0) {
            fail('ดีเทอร์มิแนนต์เป็น 0 จึงไม่มีอินเวอร์ส');
        }

        steps.push('เนื่องจาก det(A) ≠ 0 จึงหาอินเวอร์สได้');

        if (size === 1) {
            result = [[divFrac(one(), det)]];
            steps.push('อินเวอร์สของเมทริกซ์ 1×1 คือส่วนกลับของสมาชิก');
            steps.push('A⁻¹ = [[1 ÷ ' + fracParen(det) +
                ']] = ' + matrixText(result));
            return result;
        }

        if (size === 2) {
            adj = [
                [matrix[1][1], negFrac(matrix[0][1])],
                [negFrac(matrix[1][0]), matrix[0][0]]
            ];

            steps.push('ใช้สูตร A⁻¹ = (1/det(A)) [[d, −b], [−c, a]]');
            steps.push('สลับตำแหน่ง a กับ d และเปลี่ยนเครื่องหมายของ b กับ c');
            steps.push('adj(A) = ' + matrixText(adj));
            steps.push('A⁻¹ = (1 ÷ ' + fracParen(det) +
                ') ' + matrixText(adj));
        } else {
            steps.push('หาโคแฟกเตอร์ทีละช่องด้วยสูตร Cᵢⱼ = (−1)ⁱ⁺ʲ Mᵢⱼ');
            steps.push('ไมเนอร์ Mᵢⱼ คือดีเทอร์มิแนนต์ที่ได้เมื่อตัดแถว i และคอลัมน์ j');
            steps.push('เครื่องหมายโคแฟกเตอร์เรียงเป็น [[+, −, +], [−, +, −], [+, −, +]]');

            for (i = 0; i < size; i += 1) {
                cofactors[i] = [];

                for (j = 0; j < size; j += 1) {
                    minor = minorMatrix(matrix, i, j);
                    minorDet = det2(minor);
                    sign = (i + j) % 2 === 0 ? 1 : -1;
                    cofactor = sign === 1 ? minorDet : negFrac(minorDet);
                    cofactors[i][j] = cofactor;

                    label = cellName('C', i, j);
                    minorLabel = cellName('M', i, j);

                    steps.push('ตัดแถวที่ ' + (i + 1) +
                        ' และคอลัมน์ที่ ' + (j + 1) +
                        ' เพื่อหา ' + label);
                    steps.push(minorLabel + ' = det(' +
                        matrixText(minor) + ')');
                    steps.push('= ' + det2Expression(minor) +
                        ' = ' + fracText(minorDet));
                    steps.push(label + ' = (−1)^(' +
                        (i + 1) + ' + ' + (j + 1) + ') ' +
                        fracParen(minorDet) + ' = ' + fracText(cofactor));
                }
            }

            steps.push('เมทริกซ์โคแฟกเตอร์ C = ' + matrixText(cofactors));
            steps.push('ทรานสโพสเมทริกซ์โคแฟกเตอร์เพื่อหาเมทริกซ์ผูกพัน');
            adj = transpose(cofactors);
            steps.push('adj(A) = Cᵀ = ' + matrixText(adj));
            steps.push('A⁻¹ = adj(A) ÷ det(A)');
            steps.push('= ' + matrixText(adj) + ' ÷ ' + fracParen(det));
        }

        steps.push('นำสมาชิกทุกช่องของเมทริกซ์ผูกพันหารด้วยดีเทอร์มิแนนต์');

        for (i = 0; i < size; i += 1) {
            result[i] = [];

            for (j = 0; j < size; j += 1) {
                result[i][j] = divFrac(adj[i][j], det);
                steps.push(cellName('a⁻¹', i, j) + ' = ' +
                    fracParen(adj[i][j]) + ' ÷ ' +
                    fracParen(det) + ' = ' + fracText(result[i][j]));
            }
        }

        steps.push('ดังนั้น A⁻¹ = ' + matrixText(result));

        return result;
    }

    function matOp(op, A, B) {
        var steps = [];
        var value, text, sign, i, j, k, sum, terms, products, product;
        var binary = op === 'add' || op === 'sub' || op === 'mul';

        if (!binary && op !== 'det' && op !== 'inv' && op !== 'transpose') {
            fail('ไม่พบการดำเนินการเมทริกซ์ที่ระบุ');
        }

        A = validateMatrix(A, 'A');

        if (binary) {
            B = validateMatrix(B, 'B');
        }

        if ((op === 'add' || op === 'sub') &&
                (A.length !== B.length || A[0].length !== B[0].length)) {
            fail('เมทริกซ์ที่จะบวกหรือลบกันต้องมีขนาดเท่ากัน');
        }

        if (op === 'mul' && A[0].length !== B.length) {
            fail('จำนวนคอลัมน์ของ A ต้องเท่ากับจำนวนแถวของ B');
        }

        if ((op === 'det' || op === 'inv') && A.length !== A[0].length) {
            fail(op === 'det' ?
                'การหาดีเทอร์มิแนนต์ต้องใช้เมทริกซ์จัตุรัส' :
                'การหาอินเวอร์สต้องใช้เมทริกซ์จัตุรัส');
        }

        steps.push('กำหนด A = ' + matrixText(A) +
            ' ขนาด ' + matrixSize(A));

        if (binary) {
            steps.push('กำหนด B = ' + matrixText(B) +
                ' ขนาด ' + matrixSize(B));
        }

        if (op === 'add' || op === 'sub') {
            value = [];
            sign = op === 'add' ? '+' : MINUS;

            steps.push('เมทริกซ์ทั้งสองมีขนาดเท่ากัน');
            steps.push(op === 'add' ?
                'บวกสมาชิกที่อยู่ตำแหน่งเดียวกัน' :
                'ลบสมาชิกที่อยู่ตำแหน่งเดียวกัน');

            for (i = 0; i < A.length; i += 1) {
                value[i] = [];

                for (j = 0; j < A[0].length; j += 1) {
                    value[i][j] = op === 'add' ?
                        addFrac(A[i][j], B[i][j]) :
                        subFrac(A[i][j], B[i][j]);

                    steps.push(cellName('c', i, j) + ' = ' +
                        fracParen(A[i][j]) + ' ' + sign + ' ' +
                        fracParen(B[i][j]) + ' = ' +
                        fracText(value[i][j]));
                }
            }

            text = matrixText(value);
            steps.push('ดังนั้น A ' + sign + ' B = ' + text);
        } else if (op === 'mul') {
            value = [];

            steps.push('จำนวนคอลัมน์ของ A และจำนวนแถวของ B เท่ากับ ' +
                A[0].length + ' จึงคูณกันได้');
            steps.push('ผลคูณ AB มีขนาด ' + A.length + '×' + B[0].length);
            steps.push('หาแต่ละช่องด้วยผลคูณเชิงสเกลาร์ของแถวจาก A กับคอลัมน์จาก B');

            for (i = 0; i < A.length; i += 1) {
                value[i] = [];

                for (j = 0; j < B[0].length; j += 1) {
                    sum = zero();
                    terms = [];
                    products = [];

                    for (k = 0; k < A[0].length; k += 1) {
                        product = mulFrac(A[i][k], B[k][j]);
                        products.push(product);
                        terms.push(productText([A[i][k], B[k][j]]));
                        sum = addFrac(sum, product);
                    }

                    value[i][j] = sum;

                    steps.push(cellName('c', i, j) +
                        ' = แถวที่ ' + (i + 1) +
                        ' ของ A · คอลัมน์ที่ ' + (j + 1) + ' ของ B');
                    steps.push(cellName('c', i, j) + ' = ' +
                        terms.join(' + ') + ' = ' + fracText(sum));

                    if (products.length > 1) {
                        steps.push('ผลรวมของผลคูณ = ' +
                            signedSum(products, fracText) +
                            ' = ' + fracText(sum));
                    }
                }
            }

            text = matrixText(value);
            steps.push('ดังนั้น AB = ' + text);
        } else if (op === 'det') {
            value = determinant(A, steps);
            text = fracText(value);
        } else if (op === 'inv') {
            value = inverse(A, steps);
            text = matrixText(value);
        } else {
            steps.push('ทรานสโพสโดยสลับแถวเป็นหลักและสลับหลักเป็นแถว');
            steps.push('สมาชิกตำแหน่ง (i, j) ย้ายไปตำแหน่ง (j, i)');

            for (i = 0; i < A.length; i += 1) {
                steps.push('แถวที่ ' + (i + 1) + ' ของ A คือ [' +
                    A[i].map(fracText).join(', ') +
                    '] กลายเป็นหลักที่ ' + (i + 1) + ' ของ Aᵀ');
            }

            value = transpose(A);
            text = matrixText(value);

            steps.push('เมทริกซ์หลังทรานสโพสมีขนาด ' + matrixSize(value));
            steps.push('ดังนั้น Aᵀ = ' + text);
        }

        return {
            value: value,
            text: text,
            steps: steps
        };
    }

    return {
        vecOp: vecOp,
        parseEntry: parseEntry,
        matOp: matOp,
        fracText: fracText
    };
});
(function (root, factory) {
    var api = factory();
    root.P4Phys = api; if (typeof module === 'object' && module.exports) module.exports.P4Phys = api;
}(this, function () {
    'use strict';

    var own = Object.prototype.hasOwnProperty;
    var units = {
        u: 'm/s',
        v: 'm/s',
        a: 'm/s²',
        s: 'm',
        t: 's'
    };

    function has(o, key) {
        return o != null && own.call(o, key);
    }

    function fail(message) {
        throw new Error(message);
    }

    function number(x) {
        if (typeof x !== 'number' || !isFinite(x)) {
            fail('กรุณากรอกตัวเลขที่มีค่าจำกัด');
        }
        return x;
    }

    function positive(x, message) {
        number(x);
        if (x <= 0) {
            fail(message || 'ค่าที่กรอกต้องมากกว่าศูนย์');
        }
        return x;
    }

    // ปัดเศษลอยตัวใกล้ศูนย์ (เช่น 0.3 − 0.1×3 = −5.55e−17) ให้เป็น 0 · ผลที่เล็กจริงได้ (dBm → W, พจน์ลำดับ) ใช้ cleanRaw
    // SCALE = ค่าที่เล็กที่สุดที่ผู้ใช้กรอก (ไม่เกิน 1) (ตั้งตอนเริ่มฟังก์ชันหลัก) เศษที่เล็กกว่า 1e−12 เท่าของ SCALE ถือเป็นเศษลอยตัว
    var SCALE = 1;
    function setScale(o) {
        var m = Infinity, k, v;
        for (k in o) {
            if (Object.prototype.hasOwnProperty.call(o, k)) {
                v = Math.abs(Number(o[k]));
                if (isFinite(v) && v > 0 && v < m) { m = v; }
            }
        }
        SCALE = isFinite(m) ? Math.min(m, 1) : 1;
    }
    function clean(x) {
        number(x);
        if (Math.abs(x) < 1e-12 * SCALE) {
            return 0;
        }
        return Number(x.toPrecision(15));
    }
    // P4 ปิดงาน: ผลคูณล้วน (p = mv, J = FΔt) ไม่มีเศษจากการลบ จึงไม่ปัดค่าเล็กเป็น 0 (1e−15 × 1e−15 = 1 × 10⁻³⁰)
    function prod(x) {
        number(x);
        return Number(x.toPrecision(15));
    }
    // ปัดผลสุดท้ายที่ส่งออกเป็นเลขนัยสำคัญ 10 ตัว (ภายในคิดละเอียด 15 ตัว ไม่ให้ความคลาดเคลื่อนสะสม)
    function final(v) {
        if (Array.isArray(v)) { return v.map(final); }
        return typeof v === 'number' && isFinite(v) && v !== 0 ? Number(v.toPrecision(10)) : v;
    }

    function cleanRaw(x) {
        number(x);
        if (x === 0) {
            return 0;
        }
        return Number(x.toPrecision(15));
    }

    function close(a, b) {
        return a === b ||
            Math.abs(a - b) <= 1e-10 *
            Math.max(Math.abs(a), Math.abs(b), 1e-14);
    }

    function superscript(x) {
        var digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
        return String(x).replace(/[-+0-9]/g, function (c) {
            if (c === '-') {
                return '⁻';
            }
            if (c === '+') {
                return '⁺';
            }
            return digits.charAt(Number(c));
        });
    }

    function fmt(x) {
        var sign, value, parts, exponent, decimal;
        number(x);
        if (x === 0) {
            return '0';
        }

        sign = x < 0 ? '−' : '';
        value = Math.abs(x);
        parts = value.toExponential(5).split('e');
        exponent = Number(parts[1]);

        if (exponent >= 6 || exponent < -4) {
            return sign + String(Number(parts[0])) +
                ' × 10' + superscript(exponent);
        }

        decimal = Number(value.toPrecision(6))
            .toFixed(Math.max(0, 5 - exponent));

        decimal = decimal.replace(/(\.\d*?)0+$/, '$1')
            .replace(/\.$/, '');

        parts = decimal.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');

        return sign + parts.join('.');
    }

    function par(x) {
        return x < 0 ? '(' + fmt(x) + ')' : fmt(x);
    }

    function log10(x) {
        return Math.log(x) / Math.LN10;
    }

    function powerText(base, exponent) {
        if (Math.floor(exponent) === exponent &&
                Math.abs(exponent) < 1000000) {
            return par(base) + superscript(exponent);
        }
        return par(base) + '^(' + fmt(exponent) + ')';
    }

    function unique(values) {
        var result = [];
        var i, j, found;
        for (i = 0; i < values.length; i += 1) {
            found = false;
            for (j = 0; j < result.length; j += 1) {
                if (close(values[i], result[j])) {
                    found = true;
                    break;
                }
            }
            if (!found) {
                result.push(clean(values[i]));
            }
        }
        return result;
    }

    function singleOrArray(values) {
        var a = unique(values);
        return a.length === 1 ? a[0] : a;
    }

    function listText(values) {
        var a = Array.isArray(values) ? values : [values];
        var result = [];
        var i;
        for (i = 0; i < a.length; i += 1) {
            result.push(fmt(a[i]));
        }
        return result.join(' หรือ ');
    }

    function inconsistent() {
        fail('ค่าที่กรอกเป็นไปไม่ได้ ไม่มีคำตอบจริง เช่น วัตถุชะลอจนหยุดก่อนถึงระยะที่กรอก ลองตรวจเครื่องหมาย + − ของ u a และ s');
    }

    function insufficient() {
        fail('ข้อมูลไม่เพียงพอสำหรับหาคำตอบที่แน่นอน');
    }

    function divide(numerator, denominator) {
        if (denominator === 0) {
            if (numerator === 0) {
                insufficient();
            }
            inconsistent();
        }
        return clean(numerator / denominator);
    }

    function squareRoot(value, scale) {
        if (value < 0) {
            if (Math.abs(value) <= 1e-14 * Math.abs(scale)) {
                return 0;
            }
            inconsistent();
        }
        return Math.sqrt(value);
    }

    /** SUVAT กรอก 3-5 ค่า: เกิน 3 ค่า คำนวณจากชุด 3 ค่าแรกที่คำนวณได้ แล้วตรวจค่าที่เหลือ (คลาดได้ 0.5%) ขัดกัน = ไม่แสดงผล */
    var SUVAT_NAMES = { u: 'ความเร็วต้น u', v: 'ความเร็วปลาย v', a: 'ความเร่ง a', s: 'การกระจัด s', t: 'เวลา t' };
    function suvat(known) {
        var keys = ['u', 'v', 'a', 's', 't'], given = [], i, j, k, r, base, firstErr, e;
        if (!known || typeof known !== 'object' || Array.isArray(known)) {
            fail('กรอกค่าที่รู้อย่างน้อย 3 ค่า');
        }
        for (i = 0; i < keys.length; i += 1) {
            if (has(known, keys[i])) { given.push(keys[i]); }
        }
        if (given.length < 3) {
            e = new Error('กรอกค่าที่รู้อย่างน้อย 3 ค่า ตอนนี้กรอกไว้ ' + given.length + ' ค่า');
            e.kind = 'missing';
            throw e;
        }
        if (given.length === 3) { return suvat3(known); }
        var combos = [];
        for (i = 0; i < given.length; i += 1) {
            for (j = i + 1; j < given.length; j += 1) {
                for (k = j + 1; k < given.length; k += 1) { combos.push([given[i], given[j], given[k]]); }
            }
        }
        // ชุดที่ได้คำตอบเดียวก่อน (เช่น u a s ให้ v = ±10 สองคำตอบ ส่วน u a t ให้คำตอบเดียว)
        var single = function (res) { return !Object.keys(res.values).some(function (x) { return Array.isArray(res.values[x]); }); };
        for (i = 0; i < combos.length; i += 1) {
            var sub = {}, got;
            combos[i].forEach(function (key) { sub[key] = known[key]; });
            try { got = suvat3(sub); } catch (err) { if (!firstErr) { firstErr = err; } continue; }
            if (!r) { r = got; base = combos[i]; }
            if (single(got)) { r = got; base = combos[i]; break; }
        }
        if (!r) { throw firstErr; }
        var bad = [], ok = [];
        given.forEach(function (key) {
            if (base.indexOf(key) >= 0) { return; }
            var want = r.values[key], typed = Number(known[key]);
            var list = Array.isArray(want) ? want : [want];
            var match = list.some(function (w) {
                var x = Number(w);
                return isFinite(x) && Math.abs(x - typed) <= Math.abs(x) * 0.005 + 1e-9;
            });
            if (match) { ok.push(key); } else {
                bad.push('ได้' + SUVAT_NAMES[key] + ' = ' + list.join(' หรือ ') + ' แต่กรอกไว้ ' + known[key]);
            }
        });
        if (bad.length) {
            e = new Error('ค่าที่กรอกขัดกัน: จาก ' + base.map(function (key) { return key + ' = ' + known[key]; }).join(', ') +
                ' ' + bad.join(' · ') + ' ลบค่าที่ไม่แน่ใจออก แล้วกดคำนวณใหม่');
            e.kind = 'conflict';
            throw e;
        }
        r.steps.push('ตรวจค่าที่กรอกเกิน: ' + ok.join(', ') + ' ตรงกับค่าที่คำนวณได้');
        return r;
    }

    function suvat3(known) {
        setScale(known || {});
        var keys = ['u', 'v', 'a', 's', 't'];
        var values = {};
        var steps = [];
        var missing = [];
        var count = 0;
        var i, k, pair, u, v, a, s, t;
        var rootValue, candidates, times, speeds, d, q;
        var denominator, rejected, candidate, time;

        if (!known || typeof known !== 'object' ||
                Array.isArray(known)) {
            fail('กรอกค่าที่รู้ 3 ค่า');
        }

        for (i = 0; i < keys.length; i += 1) {
            k = keys[i];
            if (has(known, k)) {
                count += 1;
                values[k] = known[k];
            } else {
                missing.push(k);
            }
        }

        if (count !== 3) {
            fail('กรอกค่าที่รู้ 3 ค่า');
        }

        for (i = 0; i < keys.length; i += 1) {
            k = keys[i];
            if (has(values, k)) {
                number(values[k]);
            }
        }

        u = values.u;
        v = values.v;
        a = values.a;
        s = values.s;
        t = values.t;

        if (has(values, 't') && t < 0) {
            fail('เวลาต้องไม่ติดลบ');
        }

        function record(key, value, equation, substitution) {
            var result = Array.isArray(value) ?
                singleOrArray(value) : clean(value);

            if (key === 't') {
                if (Array.isArray(result)) {
                    for (var j = 0; j < result.length; j += 1) {
                        if (result[j] < 0) {
                            fail('เวลาต้องไม่ติดลบ');
                        }
                    }
                } else if (result < 0) {
                    fail('เวลาต้องไม่ติดลบ');
                }
            }

            values[key] = result;
            steps.push('ใช้สมการ ' + equation);
            steps.push('แทนค่า ' + substitution);
            steps.push('ได้ ' + key + ' = ' +
                listText(result) + ' ' + units[key]);

            return result;
        }

        function solveTimeFromSpeed(initialKnown) {
            var initial = initialKnown ? u : v;
            var acceleration = initialKnown ? a : -a;
            var equation = initialKnown ?
                's = ut + ½at²' : 's = vt − ½at²';
            var substitution = fmt(s) + ' = ' +
                par(initial) + 't ' +
                (acceleration < 0 ? '− ' : '+ ') +
                '½ × ' + fmt(Math.abs(acceleration)) + ' × t²';
            var roots = [];
            var valid = [];
            var otherSpeeds = [];
            var j, x, linear, discriminant, radical, stable;
            var speedKey = initialKnown ? 'v' : 'u';

            if (acceleration === 0) {
                linear = divide(s, initial);
                roots.push(linear);
            } else {
                discriminant = initial * initial +
                    2 * acceleration * s;
                radical = squareRoot(discriminant,
                    initial * initial +
                    Math.abs(2 * acceleration * s));

                stable = -initial -
                    (initial >= 0 ? radical : -radical);

                if (stable === 0) {
                    roots.push(0);
                } else {
                    roots.push(stable / acceleration);
                    roots.push(-2 * s / stable);
                }
            }

            roots = unique(roots);
            roots.sort(function (x1, x2) {
                return x1 - x2;
            });

            steps.push('ใช้สมการ ' + equation);
            steps.push('แทนค่า ' + substitution);

            if (acceleration !== 0) {
                steps.push('แก้สมการกำลังสองได้ t = ' +
                    listText(roots) + ' s');
            }

            for (j = 0; j < roots.length; j += 1) {
                x = roots[j];
                if (x < 0) {
                    steps.push('ตัด t = ' + fmt(x) +
                        ' s เพราะเวลาต้องไม่ติดลบ');
                } else {
                    valid.push(x);
                    otherSpeeds.push(clean(initial +
                        acceleration * x));
                }
            }

            if (!valid.length) {
                fail('ไม่มีคำตอบที่เวลาไม่ติดลบ');
            }

            values.t = singleOrArray(valid);
            values[speedKey] = singleOrArray(otherSpeeds);

            steps.push('ได้ t = ' + listText(values.t) + ' s');
            steps.push('ใช้สมการ v = u + at');

            for (j = 0; j < valid.length; j += 1) {
                steps.push('เมื่อ t = ' + fmt(valid[j]) +
                    ' s จะได้ ' + speedKey + ' = ' +
                    par(initial) +
                    (initialKnown ? ' + ' : ' − ') +
                    par(a) + ' × ' + par(valid[j]) +
                    ' = ' + fmt(otherSpeeds[j]) + ' m/s');
            }

            if (otherSpeeds.length > 1) {
                steps.push('เลือกทิศของความเร็วตามโจทย์และใช้คู่เวลาที่สอดคล้องกัน');
            }
        }

        pair = missing.join('');

        switch (pair) {
        case 'uv':
            u = record('u',
                divide(s - 0.5 * a * t * t, t),
                's = ut + ½at²',
                'u = (' + fmt(s) + ' − ½ × ' +
                par(a) + ' × ' + par(t) + '²) ÷ ' + par(t));

            record('v', u + a * t,
                'v = u + at',
                'v = ' + par(u) + ' + ' +
                par(a) + ' × ' + par(t));
            break;

        case 'ua':
            u = record('u',
                divide(2 * s, t) - v,
                's = ((u + v) ÷ 2)t',
                'u = 2 × ' + par(s) + ' ÷ ' +
                par(t) + ' − ' + par(v));

            record('a', divide(v - u, t),
                'v = u + at',
                'a = (' + par(v) + ' − ' +
                par(u) + ') ÷ ' + par(t));
            break;

        case 'us':
            u = record('u', v - a * t,
                'v = u + at',
                'u = ' + par(v) + ' − ' +
                par(a) + ' × ' + par(t));

            record('s', v * t - 0.5 * a * t * t,
                's = vt − ½at²',
                's = ' + par(v) + ' × ' + par(t) +
                ' − ½ × ' + par(a) + ' × ' + par(t) + '²');
            break;

        case 'ut':
            solveTimeFromSpeed(false);
            break;

        case 'va':
            v = record('v',
                divide(2 * s, t) - u,
                's = ((u + v) ÷ 2)t',
                'v = 2 × ' + par(s) + ' ÷ ' +
                par(t) + ' − ' + par(u));

            record('a', divide(v - u, t),
                'v = u + at',
                'a = (' + par(v) + ' − ' +
                par(u) + ') ÷ ' + par(t));
            break;

        case 'vs':
            v = record('v', u + a * t,
                'v = u + at',
                'v = ' + par(u) + ' + ' +
                par(a) + ' × ' + par(t));

            record('s', u * t + 0.5 * a * t * t,
                's = ut + ½at²',
                's = ' + par(u) + ' × ' + par(t) +
                ' + ½ × ' + par(a) + ' × ' + par(t) + '²');
            break;

        case 'vt':
            if (u !== 0 || a === 0) {
                solveTimeFromSpeed(true);
                break;
            }

            d = u * u + 2 * a * s;
            rootValue = squareRoot(d,
                u * u + Math.abs(2 * a * s));

            candidates = unique([rootValue, -rootValue]);
            times = [];
            speeds = [];
            rejected = [];

            record('v', candidates,
                'v² = u² + 2as',
                'v² = ' + par(u) + '² + 2 × ' +
                par(a) + ' × ' + par(s) + ' = ' + fmt(d));

            if (candidates.length > 1) {
                steps.push('ความเร็วมีได้สองเครื่องหมายจากการถอดราก ให้เลือกทิศตามโจทย์');
            }

            steps.push('ใช้สมการ v = u + at');

            for (i = 0; i < candidates.length; i += 1) {
                candidate = candidates[i];
                time = clean((candidate - u) / a);

                steps.push('เมื่อ v = ' + fmt(candidate) +
                    ' m/s จะได้ t = (' + par(candidate) +
                    ' − ' + par(u) + ') ÷ ' + par(a) +
                    ' = ' + fmt(time) + ' s');

                if (time >= 0) {
                    times.push(time);
                    speeds.push(candidate);
                } else {
                    rejected.push(time);
                    steps.push('ตัด t = ' + fmt(time) +
                        ' s เพราะเวลาต้องไม่ติดลบ');
                }
            }

            if (!times.length) {
                fail('ไม่มีคำตอบที่เวลาไม่ติดลบ');
            }

            values.t = singleOrArray(times);
            steps.push('ได้ t = ' + listText(values.t) + ' s');

            if (rejected.length) {
                steps.push('ความเร็วที่สอดคล้องกับเวลาไม่ติดลบคือ ' +
                    listText(speeds) + ' m/s');
            }
            break;

        case 'as':
            a = record('a', divide(v - u, t),
                'v = u + at',
                'a = (' + par(v) + ' − ' +
                par(u) + ') ÷ ' + par(t));

            record('s', (u + v) * t / 2,
                's = ((u + v) ÷ 2)t',
                's = ((' + par(u) + ' + ' +
                par(v) + ') ÷ 2) × ' + par(t));
            break;

        case 'at':
            denominator = u + v;

            if (denominator === 0) {
                if (s !== 0) {
                    inconsistent();
                }
                insufficient();
            }

            t = record('t', divide(2 * s, denominator),
                's = ((u + v) ÷ 2)t',
                't = 2 × ' + par(s) + ' ÷ (' +
                par(u) + ' + ' + par(v) + ')');

            if (t === 0) {
                if (u !== v) {
                    inconsistent();
                }
                insufficient();
            }

            q = divide(v - u, t);
            record('a', q,
                'v = u + at',
                'a = (' + par(v) + ' − ' +
                par(u) + ') ÷ ' + par(t));
            break;

        case 'st':
            t = record('t', divide(v - u, a),
                'v = u + at',
                't = (' + par(v) + ' − ' +
                par(u) + ') ÷ ' + par(a));

            record('s', (u + v) * t / 2,
                's = ((u + v) ÷ 2)t',
                's = ((' + par(u) + ' + ' +
                par(v) + ') ÷ 2) × ' + par(t));
            break;

        default:
            fail('กรอกค่าที่รู้ 3 ค่า');
        }

        return {
            values: (function () { var o = {}, k; for (k in values) { if (Object.prototype.hasOwnProperty.call(values, k)) { o[k] = final(values[k]); } } return o; })(),
            steps: steps
        };
    }

    function freeFall(o) {
        setScale(o || {});
        var g, u, known, result, times, velocities, i, h, steps;

        o = o || {};
        g = has(o, 'g') ? number(o.g) : 9.8;
        u = has(o, 'u') ? number(o.u) : 0;

        if (g <= 0) {
            fail('ความเร่งโน้มถ่วงต้องมากกว่าศูนย์');
        }

        if (has(o, 'h') === has(o, 't')) {
            fail('กรอกความสูงหรือเวลาอย่างใดอย่างหนึ่ง');
        }

        known = { u: u, a: g };

        if (has(o, 'h')) {
            known.s = number(o.h);
        } else {
            known.t = number(o.t);
        }

        result = suvat(known);
        times = Array.isArray(result.values.t) ?
            result.values.t : [result.values.t];
        velocities = [];

        for (i = 0; i < times.length; i += 1) {
            velocities.push(clean(u + g * times[i]));
        }

        h = result.values.s;

        steps = [
            'กำหนดให้ทิศลงเป็นบวก',
            'ใช้ g = ' + fmt(g) + ' m/s² และ u = ' +
                fmt(u) + ' m/s'
        ].concat(result.steps);

        steps.push('ระยะกระจัดแนวดิ่ง h = ' +
            listText(h) + ' m');
        steps.push('เวลาที่ใช้ t = ' +
            listText(times) + ' s');
        steps.push('ความเร็วปลายที่สอดคล้องกับเวลา v = ' +
            listText(velocities) + ' m/s');

        return {
            t: result.values.t,
            v: singleOrArray(velocities),
            h: h,
            steps: steps
        };
    }

    function sequence(o) {
        var a1, n, d, r, an, sn, sInf = null;
        var terms = [];
        var steps = [];
        var i, termText = [];

        o = o || {};
        a1 = number(o.a1);
        n = number(o.n);

        if (n <= 0 || Math.floor(n) !== n) {
            fail('จำนวนพจน์ต้องเป็นจำนวนเต็มบวก');
        }

        if (o.type === 'arith') {
            d = number(o.d);
            an = cleanRaw(a1 + (n - 1) * d);
            sn = cleanRaw(n / 2 * (2 * a1 + (n - 1) * d));

            for (i = 0; i < 5; i += 1) {
                terms.push(cleanRaw(a1 + i * d));
            }

            steps.push('ลำดับเลขคณิตมีผลต่างร่วม d = ' + fmt(d));
            steps.push('ใช้สูตร aₙ = a₁ + (n − 1)d');
            steps.push('แทนค่า aₙ = ' + par(a1) +
                ' + (' + fmt(n) + ' − 1) × ' + par(d) +
                ' = ' + fmt(an));
            steps.push('ใช้สูตร Sₙ = n ÷ 2 × (2a₁ + (n − 1)d)');
            steps.push('แทนค่า Sₙ = ' + fmt(n) +
                ' ÷ 2 × (2 × ' + par(a1) +
                ' + (' + fmt(n) + ' − 1) × ' +
                par(d) + ') = ' + fmt(sn));

        } else if (o.type === 'geom') {
            r = number(o.r);
            an = a1 === 0 ? 0 :
                cleanRaw(a1 * Math.pow(r, n - 1));

            for (i = 0; i < 5; i += 1) {
                terms.push(a1 === 0 ? 0 :
                    cleanRaw(a1 * Math.pow(r, i)));
            }

            steps.push('ลำดับเรขาคณิตมีอัตราส่วนร่วม r = ' + fmt(r));
            steps.push('ใช้สูตร aₙ = a₁rⁿ⁻¹');
            steps.push('แทนค่า aₙ = ' + par(a1) +
                ' × ' + powerText(r, n - 1) +
                ' = ' + fmt(an));

            if (r === 1) {
                sn = cleanRaw(n * a1);
                steps.push('เมื่อ r = 1 ใช้สูตร Sₙ = na₁');
                steps.push('แทนค่า Sₙ = ' + fmt(n) +
                    ' × ' + par(a1) + ' = ' + fmt(sn));
            } else {
                sn = a1 === 0 ? 0 :
                    cleanRaw(a1 * (1 - Math.pow(r, n)) / (1 - r));

                steps.push('ใช้สูตร Sₙ = a₁(1 − rⁿ) ÷ (1 − r)');
                steps.push('แทนค่า Sₙ = ' + par(a1) +
                    ' × (1 − ' + powerText(r, n) +
                    ') ÷ (1 − ' + par(r) +
                    ') = ' + fmt(sn));
            }

            if (Math.abs(r) < 1) {
                sInf = cleanRaw(a1 / (1 - r));
                steps.push('เมื่อ |r| < 1 อนุกรมอนันต์ลู่เข้า');
                steps.push('ใช้สูตร S∞ = a₁ ÷ (1 − r)');
                steps.push('แทนค่า S∞ = ' + par(a1) +
                    ' ÷ (1 − ' + par(r) +
                    ') = ' + fmt(sInf));
            } else {
                steps.push('เมื่อ |r| ≥ 1 อนุกรมอนันต์ลู่ออก');
            }
        } else {
            fail('กรุณาเลือกชนิดลำดับเลขคณิตหรือเรขาคณิต');
        }

        for (i = 0; i < terms.length; i += 1) {
            termText.push(fmt(terms[i]));
        }

        steps.push('ห้าพจน์แรกคือ ' + termText.join('  '));

        return {
            an: an,
            sn: sn,
            terms: terms,
            sInf: sInf,
            steps: steps
        };
    }

    function seqFromTerms(arr) {
        var i, d, r, arithmetic = true, geometric = true;
        var differences = [];
        var ratios = [];
        var steps = [];

        if (!Array.isArray(arr) || arr.length < 3) {
            fail('กรอกลำดับตัวเลขอย่างน้อย 3 พจน์');
        }

        for (i = 0; i < arr.length; i += 1) {
            number(arr[i]);
        }

        d = arr[1] - arr[0];

        for (i = 1; i < arr.length; i += 1) {
            differences.push(fmt(arr[i] - arr[i - 1]));
            if (!close(arr[i] - arr[i - 1], d)) {
                arithmetic = false;
            }
        }

        steps.push('ตรวจผลต่างระหว่างพจน์ติดกันได้ ' +
            differences.join('  '));

        if (arithmetic) {
            steps.push('ผลต่างเท่ากันทุกคู่ จึงเป็นลำดับเลขคณิต');
            steps.push('ผลต่างร่วม d = ' + par(arr[1]) +
                ' − ' + par(arr[0]) + ' = ' + fmt(d));

            return {
                type: 'arith',
                d: clean(d),
                steps: steps
            };
        }

        if (arr[0] === 0) {
            geometric = false;
        } else {
            r = arr[1] / arr[0];

            if (!isFinite(r)) {
                geometric = false;
            }

            for (i = 1; i < arr.length && geometric; i += 1) {
                if (!close(arr[i], arr[i - 1] * r)) {
                    geometric = false;
                    break;
                }

                if (arr[i - 1] !== 0) {
                    ratios.push(fmt(arr[i] / arr[i - 1]));
                }
            }
        }

        if (geometric) {
            steps.push('ผลต่างไม่เท่ากัน จึงตรวจอัตราส่วนร่วม');
            steps.push('อัตราส่วนที่คำนวณได้คือ ' +
                ratios.join('  '));
            steps.push('ทุกพจน์ถัดไปเท่ากับพจน์ก่อนหน้าคูณอัตราส่วนร่วม');
            steps.push('เป็นลำดับเรขาคณิตที่มี r = ' +
                par(arr[1]) + ' ÷ ' + par(arr[0]) +
                ' = ' + fmt(r));

            return {
                type: 'geom',
                r: clean(r),
                steps: steps
            };
        }

        fail('ไม่ใช่ลำดับเลขคณิตหรือเรขาคณิต');
    }

    function wattText(watts) {
        if (watts >= 1) {
            return fmt(watts) + ' W';
        }
        if (watts >= 0.001) {
            return fmt(watts * 1000) + ' mW';
        }
        return fmt(watts * 1000000) + ' µW';
    }

    function decibel(o) {
        SCALE = 1;  // ผลเป็นสเกล dB/log ใช้เกณฑ์สัมบูรณ์ ส่วนอัตราส่วนและวัตต์ใช้ cleanRaw
        var x, value, text, factor, label;
        var steps = [];

        o = o || {};
        x = number(o.value);

        switch (o.mode) {
        case 'powerRatio':
        case 'voltRatio':
            positive(x, 'อัตราส่วนต้องมากกว่าศูนย์');

            factor = o.mode === 'powerRatio' ? 10 : 20;
            label = o.mode === 'powerRatio' ? 'P₂/P₁' : 'V₂/V₁';

            value = clean(factor * log10(x));
            text = fmt(value) + ' dB';

            steps.push('ใช้สูตร dB = ' + factor +
                ' log₁₀(' + label + ')');
            steps.push('แทนค่า dB = ' + factor +
                ' × log₁₀(' + fmt(x) + ')');
            steps.push('ได้ระดับสัญญาณ ' + text);
            break;

        case 'dbmToW':
            value = cleanRaw(Math.pow(10, (x - 30) / 10));

            if (value === 0) {
                fail('กำลังที่คำนวณได้เล็กเกินช่วงที่รองรับ');
            }

            text = wattText(value);
            steps.push('ใช้สูตร P = 10^(dBm ÷ 10) mW');
            steps.push('แทนค่า P = 10^(' + par(x) +
                ' ÷ 10) mW');
            steps.push('แปลงเป็นวัตต์ด้วย P = 10^((dBm − 30) ÷ 10) W');
            steps.push('ได้กำลัง ' + text);
            break;

        case 'wToDbm':
            positive(x, 'กำลังต้องมากกว่าศูนย์');
            value = clean(10 * log10(x) + 30);
            text = fmt(value) + ' dBm';

            steps.push('ใช้สูตร dBm = 10 log₁₀(P ÷ 1 mW)');
            steps.push('กำลังที่กรอกเท่ากับ ' + wattText(x));
            steps.push('แทนค่า dBm = 10 × log₁₀(' +
                fmt(x) + ' ÷ 0.001)');
            steps.push('ได้ระดับกำลัง ' + text);
            break;

        case 'dbToRatio':
            if (o.kind !== 'power' && o.kind !== 'volt') {
                fail('กรุณาเลือกอัตราส่วนกำลังหรือแรงดัน');
            }

            factor = o.kind === 'power' ? 10 : 20;
            label = o.kind === 'power' ? 'P₂/P₁' : 'V₂/V₁';

            value = cleanRaw(Math.pow(10, x / factor));

            if (value === 0) {
                fail('อัตราส่วนที่คำนวณได้เล็กเกินช่วงที่รองรับ');
            }

            text = fmt(value);
            steps.push('ใช้สูตร ' + label +
                ' = 10^(dB ÷ ' + factor + ')');
            steps.push('แทนค่า ' + label +
                ' = 10^(' + par(x) + ' ÷ ' + factor + ')');
            steps.push('ได้อัตราส่วน ' + label + ' = ' + text);
            break;

        default:
            fail('ไม่พบโหมดคำนวณเดซิเบล');
        }

        return {
            value: value,
            text: text,
            steps: steps
        };
    }

    function validBase(b) {
        number(b);
        if (b <= 0 || b === 1) {
            fail('ฐานลอการิทึมต้องมากกว่าศูนย์และไม่เท่ากับหนึ่ง');
        }
        return b;
    }

    function validLogArgument(x) {
        number(x);
        if (x <= 0) {
            fail('ลอการิทึมใช้ได้กับจำนวนบวกเท่านั้น');
        }
        return x;
    }

    function logCalc(o) {
        SCALE = 1;
        var a, b, c, x, value, rounded, text;
        var steps = [];

        o = o || {};

        switch (o.mode) {
        case 'log':
        case 'changeBase':
            x = validLogArgument(o.x);
            b = validBase(o.b);
            value = Math.log(x) / Math.log(b);

            steps.push('หาลอการิทึมฐาน ' + fmt(b) +
                ' ของ ' + fmt(x));
            steps.push('ใช้สูตร log_b x = ln x ÷ ln b');
            steps.push('แทนค่า ln(' + fmt(x) +
                ') ÷ ln(' + fmt(b) + ') = ' + fmt(value));

            if (o.mode === 'changeBase') {
                steps.push('ใช้สูตร log_b x = log x ÷ log b');
                steps.push('แทนค่า log(' + fmt(x) +
                    ') ÷ log(' + fmt(b) + ') = ' + fmt(value));
            }
            break;

        case 'ln':
            x = validLogArgument(o.x);
            b = Math.E;
            value = Math.log(x);

            steps.push('ลอการิทึมธรรมชาติใช้ฐาน e');
            steps.push('แทนค่า ln(' + fmt(x) +
                ') = ' + fmt(value));
            break;

        case 'solveExp':
            a = number(o.a);
            b = validBase(o.b);
            c = number(o.c);

            if (a === 0) {
                fail('สัมประสิทธิ์ a ต้องไม่เท่ากับศูนย์');
            }

            if (c === 0 || (a < 0) !== (c < 0)) {
                fail('ค่า c ÷ a ต้องมากกว่าศูนย์');
            }

            x = c / a;

            if (isFinite(x) && x > 0) {
                value = Math.log(x) / Math.log(b);
            } else {
                value = (Math.log(Math.abs(c)) -
                    Math.log(Math.abs(a))) / Math.log(b);
            }

            steps.push('แก้สมการ a × bˣ = c');
            steps.push('แทนค่า ' + par(a) + ' × ' +
                par(b) + 'ˣ = ' + fmt(c));
            steps.push('หารทั้งสองข้างด้วย ' + par(a) +
                ' ได้ ' + par(b) + 'ˣ = ' +
                par(c) + ' ÷ ' + par(a));
            steps.push('ใช้สูตร x = log(c ÷ a) ÷ log b');
            steps.push('แทนค่า x = log(' + par(c) +
                ' ÷ ' + par(a) + ') ÷ log(' + fmt(b) +
                ') = ' + fmt(value));
            break;

        default:
            fail('ไม่พบโหมดคำนวณลอการิทึม');
        }

        number(value);
        rounded = Math.round(value);

        if (Math.abs(value - rounded) <=
                1e-12 * Math.max(1, Math.abs(value)) &&
                (rounded !== 0 || value === 0)) {
            value = rounded;

            if (o.mode === 'ln') {
                steps.push('ตรวจคำตอบได้ e' +
                    superscript(value) + ' = ' +
                    (x === Math.E ? 'e' : fmt(x)));
            } else if (isFinite(x) && x > 0) {
                steps.push('ตรวจคำตอบได้ ' +
                    powerText(b, value) + ' = ' + fmt(x));
            } else {
                steps.push('ตรวจคำตอบได้ ' +
                    powerText(b, value) + ' = ' +
                    par(c) + ' ÷ ' + par(a));
            }
        }

        value = clean(value);
        text = fmt(value);
        steps.push(o.mode === 'solveExp' ?
            'คำตอบคือ x = ' + text :
            'ผลลัพธ์เท่ากับ ' + text);

        return {
            value: value,
            text: text,
            steps: steps
        };
    }

    function mass(x) {
        return positive(x, 'มวลต้องมากกว่าศูนย์');
    }

    function momentum(o) {
        setScale(o || {});
        var m, u, v, F, t, value, text;
        var m1, m2, u1, u2, v1, v2, e, totalMass;
        var pBefore, pAfter, keBefore, keAfter, keLost;
        var commonVelocity, result, relative;
        var steps = [];

        o = o || {};

        switch (o.mode) {
        case 'p':
            m = mass(o.m);
            v = number(o.v);
            value = prod(m * v);
            text = fmt(value) + ' kg·m/s';

            steps.push('ใช้สูตรโมเมนตัม p = mv');
            steps.push('แทนค่า p = ' + fmt(m) +
                ' × ' + par(v));
            steps.push('ได้โมเมนตัม p = ' + text);

            return {
                p: value,
                value: value,
                text: text,
                steps: steps
            };

        case 'impulse':
            steps.push('ใช้สูตรการดล J = FΔt = Δp = m(v − u)');

            if (has(o, 'F') && has(o, 't')) {
                F = number(o.F);
                t = number(o.t);

                if (t < 0) {
                    fail('ช่วงเวลาต้องไม่ติดลบ');
                }

                value = prod(F * t);
                steps.push('แทนค่า J = ' + par(F) +
                    ' × ' + fmt(t));

            } else if (has(o, 'm') && has(o, 'u') &&
                    has(o, 'v')) {
                m = mass(o.m);
                u = number(o.u);
                v = number(o.v);
                value = prod(m * clean(v - u));

                steps.push('แทนค่า J = ' + fmt(m) +
                    ' × (' + par(v) + ' − ' + par(u) + ')');
                steps.push('โมเมนตัมเปลี่ยนไป ' +
                    fmt(value) + ' kg·m/s');
            } else {
                fail('กรอกแรงและช่วงเวลา หรือมวลกับความเร็วต้นและความเร็วปลาย');
            }

            text = fmt(value) + ' N·s';
            steps.push('ได้การดล J = ' + text);

            return {
                J: value,
                deltaP: value,
                value: value,
                text: text,
                steps: steps
            };

        case 'collision':
            m1 = mass(o.m1);
            m2 = mass(o.m2);
            u1 = number(o.u1);
            u2 = number(o.u2);
            totalMass = number(m1 + m2);
            // P4: วัตถุ 1 อยู่ทางซ้ายของวัตถุ 2 (ทิศขวาเป็นบวก) จะชนกันได้เมื่อ u₁ > u₂ เท่านั้น
            if (!(u1 > u2)) {
                fail('วัตถุ 1 (อยู่ทางซ้าย) ต้องเคลื่อนที่ไปทางขวาเร็วกว่าวัตถุ 2 คือ u₁ > u₂ จึงจะชนกัน ค่าที่กรอกทำให้วัตถุไม่เข้าใกล้กันจึงไม่เกิดการชน');
            }

            if (o.type === 'elastic') {
                e = 1;
            } else if (o.type === 'inelastic') {
                e = 0;
            } else if (o.type === 'cor') {
                e = number(o.e);
                if (e < 0 || e > 1) {
                    fail('สัมประสิทธิ์การคืนตัวต้องอยู่ระหว่าง 0 ถึง 1');
                }
            } else {
                fail('กรุณาเลือกชนิดการชน');
            }

            pBefore = clean(m1 * u1 + m2 * u2);
            relative = u1 - u2;

            steps.push('กำหนดให้ทิศขวาเป็นบวก');
            steps.push('ใช้กฎอนุรักษ์โมเมนตัม m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂');
            steps.push('โมเมนตัมก่อนชน = ' +
                fmt(m1) + ' × ' + par(u1) + ' + ' +
                fmt(m2) + ' × ' + par(u2) +
                ' = ' + fmt(pBefore) + ' kg·m/s');

            if (o.type === 'inelastic') {
                commonVelocity = clean(pBefore / totalMass);
                v1 = commonVelocity;
                v2 = commonVelocity;

                steps.push('การชนไม่ยืดหยุ่นสมบูรณ์ วัตถุทั้งสองติดกันไป');
                steps.push('ใช้สูตร v = (m₁u₁ + m₂u₂) ÷ (m₁ + m₂)');
                steps.push('แทนค่า v = (' + fmt(m1) +
                    ' × ' + par(u1) + ' + ' + fmt(m2) +
                    ' × ' + par(u2) + ') ÷ (' +
                    fmt(m1) + ' + ' + fmt(m2) + ')');
                steps.push('ได้ความเร็วร่วม v = ' +
                    fmt(commonVelocity) + ' m/s');

            } else if (o.type === 'elastic') {
                v1 = clean(((m1 - m2) * u1 +
                    2 * m2 * u2) / totalMass);
                v2 = clean(((m2 - m1) * u2 +
                    2 * m1 * u1) / totalMass);

                steps.push('การชนยืดหยุ่นสมบูรณ์มี e = 1');
                steps.push('ใช้สูตร v₁ = ((m₁ − m₂)u₁ + 2m₂u₂) ÷ (m₁ + m₂)');
                steps.push('แทนค่า v₁ = ((' + fmt(m1) +
                    ' − ' + fmt(m2) + ') × ' + par(u1) +
                    ' + 2 × ' + fmt(m2) + ' × ' + par(u2) +
                    ') ÷ (' + fmt(m1) + ' + ' + fmt(m2) +
                    ') = ' + fmt(v1) + ' m/s');

                steps.push('ใช้สูตร v₂ = ((m₂ − m₁)u₂ + 2m₁u₁) ÷ (m₁ + m₂)');
                steps.push('แทนค่า v₂ = ((' + fmt(m2) +
                    ' − ' + fmt(m1) + ') × ' + par(u2) +
                    ' + 2 × ' + fmt(m1) + ' × ' + par(u1) +
                    ') ÷ (' + fmt(m1) + ' + ' + fmt(m2) +
                    ') = ' + fmt(v2) + ' m/s');

            } else {
                v1 = clean((pBefore - m2 * e * relative) /
                    totalMass);
                v2 = clean((pBefore + m1 * e * relative) /
                    totalMass);

                steps.push('สัมประสิทธิ์การคืนตัว e = ' + fmt(e));
                steps.push('ใช้ความสัมพันธ์ v₂ − v₁ = e(u₁ − u₂)');
                steps.push('แทนค่า v₂ − v₁ = ' +
                    fmt(e) + ' × (' + par(u1) +
                    ' − ' + par(u2) + ') = ' +
                    fmt(e * relative) + ' m/s');

                steps.push('ใช้สูตร v₁ = (pก่อน − m₂e(u₁ − u₂)) ÷ (m₁ + m₂)');
                steps.push('แทนค่า v₁ = (' + par(pBefore) +
                    ' − ' + fmt(m2) + ' × ' + fmt(e) +
                    ' × ' + par(relative) + ') ÷ ' +
                    fmt(totalMass) + ' = ' + fmt(v1) + ' m/s');

                steps.push('ใช้สูตร v₂ = (pก่อน + m₁e(u₁ − u₂)) ÷ (m₁ + m₂)');
                steps.push('แทนค่า v₂ = (' + par(pBefore) +
                    ' + ' + fmt(m1) + ' × ' + fmt(e) +
                    ' × ' + par(relative) + ') ÷ ' +
                    fmt(totalMass) + ' = ' + fmt(v2) + ' m/s');
            }

            pAfter = clean(m1 * v1 + m2 * v2);

            if (Math.abs(pAfter - pBefore) <=
                    1e-12 * Math.max(
                        Math.abs(m1 * u1),
                        Math.abs(m2 * u2),
                        Math.abs(m1 * v1),
                        Math.abs(m2 * v2)
                    )) {
                pAfter = pBefore;
            }

            keBefore = clean(0.5 * m1 * u1 * u1 +
                0.5 * m2 * u2 * u2);
            keAfter = clean(0.5 * m1 * v1 * v1 +
                0.5 * m2 * v2 * v2);

            if (e === 1 && close(keBefore, keAfter)) {
                keAfter = keBefore;
            }

            keLost = clean(0.5 * (m1 / totalMass) * m2 *
                (1 - e * e) * relative * relative);

            steps.push('โมเมนตัมหลังชน = ' +
                fmt(m1) + ' × ' + par(v1) + ' + ' +
                fmt(m2) + ' × ' + par(v2) +
                ' = ' + fmt(pAfter) + ' kg·m/s');

            steps.push('โมเมนตัมก่อนชน = โมเมนตัมหลังชน = ' +
                fmt(pBefore) + ' kg·m/s');

            steps.push('ใช้สูตรพลังงานจลน์รวม KE = ½m₁v₁² + ½m₂v₂²');

            steps.push('พลังงานจลน์ก่อนชน = ½ × ' +
                fmt(m1) + ' × ' + par(u1) + '² + ½ × ' +
                fmt(m2) + ' × ' + par(u2) + '² = ' +
                fmt(keBefore) + ' J');

            steps.push('พลังงานจลน์หลังชน = ½ × ' +
                fmt(m1) + ' × ' + par(v1) + '² + ½ × ' +
                fmt(m2) + ' × ' + par(v2) + '² = ' +
                fmt(keAfter) + ' J');

            if (e === 1) {
                steps.push('พลังงานจลน์ก่อนชนเท่ากับหลังชน');
            } else {
                steps.push('พลังงานจลน์ที่หายไป = ' +
                    fmt(keBefore) + ' − ' + fmt(keAfter) +
                    ' = ' + fmt(keLost) + ' J');
            }

            result = {
                type: o.type,
                e: e,
                v1: v1,
                v2: v2,
                pBefore: pBefore,
                pAfter: pAfter,
                keBefore: keBefore,
                keAfter: keAfter,
                keLost: keLost,
                steps: steps
            };

            if (e === 0) {
                result.v = v1;
            }

            return result;

        default:
            fail('ไม่พบโหมดคำนวณโมเมนตัม');
        }
    }

    return {
        suvat: suvat,
        freeFall: freeFall,
        sequence: sequence,
        seqFromTerms: seqFromTerms,
        decibel: decibel,
        logCalc: logCalc,
        momentum: momentum
    };
}));
