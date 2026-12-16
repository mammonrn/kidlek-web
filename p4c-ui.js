/* P4 กลุ่ม ค (15 Dec 2026): เครื่องมือเสริมหน้าเดิม ร่างโดย gpt ผ่าน tq ตรวจและแก้โดย Claude */
(function () {
    'use strict';

    var root = typeof window !== 'undefined' ? window : globalThis;
    var api = root.P4cTools = root.P4cTools || {};
    var own = Object.prototype.hasOwnProperty;

    function esc(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function num(text, name) {
        var s;
        var value;

        if (typeof text !== 'number' && typeof text !== 'string') {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        s = String(text)
            .replace(/\u2212/g, '-')
            .replace(/,/g, '')
            .replace(/^\s+|\s+$/g, '');

        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        value = Number(s);

        if (!isFinite(value)) {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        return value;
    }

    function positive(value, name) {
        value = num(value, name);

        if (value <= 0) {
            throw new Error(name + ' ต้องมากกว่า 0');
        }

        return value;
    }

    function nonNegative(value, name) {
        value = num(value, name);

        if (value < 0) {
            throw new Error(name + ' ต้องไม่ติดลบ');
        }

        return value;
    }

    function finiteResult(value) {
        if (typeof value !== 'number' || !isFinite(value)) {
            throw new Error('ผลลัพธ์อยู่นอกช่วงที่คำนวณได้');
        }

        return value;
    }

    function divide(a, b) {
        if (b === 0) {
            throw new Error('ไม่สามารถหารด้วยศูนย์ได้');
        }

        return finiteResult(a / b);
    }

    function squareRoot(value) {
        finiteResult(value);

        if (value < 0) {
            throw new Error('ไม่สามารถถอดรากที่สองของจำนวนลบในระบบจำนวนจริงได้');
        }

        return Math.sqrt(value);
    }

    function superscript(value) {
        var chars = {
            '0': '⁰',
            '1': '¹',
            '2': '²',
            '3': '³',
            '4': '⁴',
            '5': '⁵',
            '6': '⁶',
            '7': '⁷',
            '8': '⁸',
            '9': '⁹',
            '-': '⁻',
            '+': '⁺'
        };

        return String(value).replace(/[0-9+-]/g, function (c) {
            return chars[c];
        });
    }

    function format(value) {
        var rounded;
        var parts;
        var result;

        finiteResult(value);

        if (value === 0) {
            return '0';
        }

        rounded = Number(value.toPrecision(6));

        if (Math.abs(value) >= 1e9 || Math.abs(value) < 1e-4) {
            parts = value.toExponential(5).split('e');
            result = String(Number(parts[0])) + ' × 10' +
                superscript(Number(parts[1]));
        } else {
            result = String(rounded);
        }

        return result.replace(/-/g, '−');
    }

    function fixed(value, digits) {
        var result;

        finiteResult(value);

        result = value.toFixed(digits);

        if (Number(result) === 0) {
            result = (0).toFixed(digits);
        }

        return result.replace(/-/g, '−');
    }

    function money(value) {
        return fixed(value, 2);
    }

    function subscript(value) {
        var digits = '₀₁₂₃₄₅₆₇₈₉';

        return String(value).replace(/\d/g, function (c) {
            return digits.charAt(Number(c));
        });
    }

    function parseCapList(list) {
        var items;
        var result = [];
        var i;

        if (typeof list === 'string') {
            items = list.split(',');
        } else if (Array.isArray(list)) {
            items = list;
        } else {
            throw new Error('กรอกค่าความจุ 2 ถึง 10 ตัว คั่นด้วยจุลภาค');
        }

        if (items.length < 2 || items.length > 10) {
            throw new Error('จำนวนตัวเก็บประจุต้องอยู่ระหว่าง 2 ถึง 10 ตัว');
        }

        for (i = 0; i < items.length; i += 1) {
            result.push(positive(items[i], 'ความจุตัวที่ ' + (i + 1)));
        }

        return result;
    }

    api.capCharge = function (C_uF, V) {
        var C_F;
        var Q_C;
        var Q_uC;
        var E_J;

        C_uF = positive(C_uF, 'ความจุ');
        V = num(V, 'แรงดันไฟฟ้า');

        C_F = finiteResult(C_uF * 1e-6);
        Q_C = finiteResult(C_F * V);
        Q_uC = finiteResult(C_uF * V);
        E_J = finiteResult(0.5 * C_F * V * V);

        return {
            Q_uC: Q_uC,
            Q_C: Q_C,
            E_J: E_J,
            steps: [
                'แปลงความจุ C = ' + format(C_uF) +
                    ' µF = ' + format(C_F) + ' F',
                'คำนวณประจุ Q = CV = ' + format(C_F) +
                    ' × (' + format(V) + ') = ' + format(Q_C) + ' C',
                'แปลงประจุเป็นไมโครคูลอมบ์ Q = ' +
                    format(Q_C) + ' × 10⁶ = ' + format(Q_uC) + ' µC',
                'คำนวณพลังงานสะสม E = ½CV² = ½ × ' +
                    format(C_F) + ' × (' + format(V) +
                    ')² = ' + format(E_J) + ' J'
            ]
        };
    };

    api.capSeries = function (list_uF, V) {
        var caps = parseCapList(list_uF);
        var inverseSum = 0;
        var terms = [];
        var volts = [];
        var voltageTerms = [];
        var steps = [];
        var Ceq_uF;
        var Q_uC;
        var voltage;
        var voltageSum = 0;
        var i;
        var index;

        V = num(V, 'แรงดันรวม');

        for (i = 0; i < caps.length; i += 1) {
            inverseSum = finiteResult(inverseSum + divide(1, caps[i]));
            terms.push('1/' + format(caps[i]));
        }

        Ceq_uF = divide(1, inverseSum);
        Q_uC = finiteResult(Ceq_uF * V);

        steps.push(
            'หาผลรวมส่วนกลับ 1/Ceq = ' +
            terms.join(' + ') + ' = ' + format(inverseSum) + ' µF⁻¹'
        );

        steps.push(
            'ความจุสมมูล Ceq = 1/' + format(inverseSum) +
            ' = ' + format(Ceq_uF) + ' µF'
        );

        steps.push(
            'ตัวเก็บประจุทุกตัวมีประจุเท่ากัน Q = Ceq × V = ' +
            format(Ceq_uF) + ' × (' + format(V) +
            ') = ' + format(Q_uC) + ' µC'
        );

        for (i = 0; i < caps.length; i += 1) {
            index = subscript(i + 1);
            voltage = divide(Q_uC, caps[i]);
            volts.push(voltage);
            voltageTerms.push(format(voltage));
            voltageSum = finiteResult(voltageSum + voltage);

            steps.push(
                'แรงดันตัวที่ ' + (i + 1) +
                ' V' + index + ' = Q/C' + index + ' = ' +
                format(Q_uC) + '/' + format(caps[i]) +
                ' = ' + format(voltage) + ' V'
            );
        }

        steps.push(
            'ตรวจสอบผลรวมแรงดัน ' + voltageTerms.join(' + ') +
            ' ≈ ' + format(voltageSum) + ' V เท่ากับแรงดันรวม ' +
            format(V) + ' V'
        );

        return {
            Ceq_uF: Ceq_uF,
            Q_uC: Q_uC,
            volts: volts,
            steps: steps
        };
    };

    function rcFraction(x, mode) {
        var decay = Math.exp(-x);

        if (mode === 'discharge') {
            return decay;
        }

        if (x < 1e-5) {
            return x * (1 - x * (0.5 - x * (1 / 6 - x / 24)));
        }

        return 1 - decay;
    }

    api.rc = function (R_ohm, C_uF, V0, t_s, mode) {
        var C_F;
        var tau;
        var ratio;
        var fraction;
        var v;
        var percent;
        var table = [];
        var steps = [];
        var n;
        var formula;
        var substitution;

        R_ohm = positive(R_ohm, 'ความต้านทาน');
        C_uF = positive(C_uF, 'ความจุ');
        V0 = num(V0, 'แรงดัน V₀');
        t_s = nonNegative(t_s, 'เวลา');

        if (mode !== 'charge' && mode !== 'discharge') {
            throw new Error('เลือกโหมดชาร์จหรือคายประจุ');
        }

        C_F = finiteResult(C_uF * 1e-6);
        tau = finiteResult(R_ohm * C_F);

        if (tau <= 0) {
            throw new Error('ค่าคงตัวเวลาต้องมากกว่า 0');
        }

        ratio = divide(t_s, tau);
        fraction = finiteResult(rcFraction(ratio, mode));
        v = finiteResult(V0 * fraction);
        percent = finiteResult(fraction * 100);

        steps.push(
            'แปลงความจุ C = ' + format(C_uF) +
            ' µF = ' + format(C_F) + ' F'
        );

        steps.push(
            'ค่าคงตัวเวลา τ = RC = ' + format(R_ohm) +
            ' × ' + format(C_F) + ' = ' + format(tau) + ' s'
        );

        steps.push(
            'คำนวณอัตราส่วนเวลา t/τ = ' + format(t_s) +
            '/' + format(tau) + ' = ' + format(ratio)
        );

        if (mode === 'charge') {
            formula = 'ชาร์จ V(t) = V₀(1 − e^(−t/τ))';
            substitution = format(V0) +
                ' × (1 − e^(−' + format(ratio) + '))';
        } else {
            formula = 'คายประจุ V(t) = V₀ × e^(−t/τ)';
            substitution = format(V0) +
                ' × e^(−' + format(ratio) + ')';
        }

        steps.push(
            formula + ' = ' + substitution + ' = ' + format(v) + ' V'
        );

        steps.push(
            (mode === 'charge' ? 'สัดส่วนการชาร์จ' : 'สัดส่วนแรงดันคงเหลือ') +
            ' = ' + format(fraction) + ' × 100 = ' +
            format(percent) + '%'
        );

        for (n = 1; n <= 5; n += 1) {
            table.push({
                n: n,
                t: finiteResult(n * tau),
                percent: finiteResult(rcFraction(n, mode) * 100)
            });
        }

        return {
            tau: tau,
            v: v,
            percent: percent,
            table: table,
            steps: steps
        };
    };

    var electricalNames = {
        V: 'แรงดันไฟฟ้า',
        I: 'กระแสไฟฟ้า',
        R: 'ความต้านทาน',
        P: 'กำลังไฟฟ้า'
    };

    var electricalUnits = {
        V: 'V',
        I: 'A',
        R: 'Ω',
        P: 'W'
    };

    var wheelGroups = [
        ['V=IR', 'V=P/I', 'V=√(PR)'],
        ['I=V/R', 'I=P/V', 'I=√(P/R)'],
        ['R=V/I', 'R=V²/P', 'R=P/I²'],
        ['P=VI', 'P=I²R', 'P=V²/R']
    ];

    var wheelRules = {
        'V=IR': {
            keys: ['I', 'R'],
            calculate: function (a, b) {
                return a * b;
            },
            expression: function (a, b) {
                return a + ' × ' + b;
            }
        },
        'V=P/I': {
            keys: ['P', 'I'],
            calculate: function (a, b) {
                return divide(a, b);
            },
            expression: function (a, b) {
                return a + ' / ' + b;
            }
        },
        'V=√(PR)': {
            keys: ['P', 'R'],
            calculate: function (a, b) {
                return squareRoot(a * b);
            },
            expression: function (a, b) {
                return '√(' + a + ' × ' + b + ')';
            }
        },
        'I=V/R': {
            keys: ['V', 'R'],
            calculate: function (a, b) {
                return divide(a, b);
            },
            expression: function (a, b) {
                return a + ' / ' + b;
            }
        },
        'I=P/V': {
            keys: ['P', 'V'],
            calculate: function (a, b) {
                return divide(a, b);
            },
            expression: function (a, b) {
                return a + ' / ' + b;
            }
        },
        'I=√(P/R)': {
            keys: ['P', 'R'],
            calculate: function (a, b) {
                return squareRoot(divide(a, b));
            },
            expression: function (a, b) {
                return '√(' + a + ' / ' + b + ')';
            }
        },
        'R=V/I': {
            keys: ['V', 'I'],
            calculate: function (a, b) {
                return divide(a, b);
            },
            expression: function (a, b) {
                return a + ' / ' + b;
            }
        },
        'R=V²/P': {
            keys: ['V', 'P'],
            calculate: function (a, b) {
                return divide(a * a, b);
            },
            expression: function (a, b) {
                return '(' + a + ')² / ' + b;
            }
        },
        'R=P/I²': {
            keys: ['P', 'I'],
            calculate: function (a, b) {
                return divide(a, b * b);
            },
            expression: function (a, b) {
                return a + ' / (' + b + ')²';
            }
        },
        'P=VI': {
            keys: ['V', 'I'],
            calculate: function (a, b) {
                return a * b;
            },
            expression: function (a, b) {
                return a + ' × ' + b;
            }
        },
        'P=I²R': {
            keys: ['I', 'R'],
            calculate: function (a, b) {
                return a * a * b;
            },
            expression: function (a, b) {
                return '(' + a + ')² × ' + b;
            }
        },
        'P=V²/R': {
            keys: ['V', 'R'],
            calculate: function (a, b) {
                return divide(a * a, b);
            },
            expression: function (a, b) {
                return '(' + a + ')² / ' + b;
            }
        }
    };

    api.ohmWheel = function (formula, values) {
        var rule;
        var target;
        var first;
        var second;
        var a;
        var b;
        var value;
        var unit;

        if (typeof formula !== 'string' || !own.call(wheelRules, formula)) {
            throw new Error('เลือกสูตรที่ถูกต้องจากวงล้อสูตร');
        }

        if (!values || typeof values !== 'object') {
            throw new Error('กรอกค่าที่สูตรต้องใช้ให้ครบ');
        }

        rule = wheelRules[formula];
        target = formula.charAt(0);
        first = rule.keys[0];
        second = rule.keys[1];

        a = num(values[first], electricalNames[first]);
        b = num(values[second], electricalNames[second]);

        if ((first === 'R' && a < 0) || (second === 'R' && b < 0)) {
            throw new Error('ความต้านทานต้องไม่ติดลบ');
        }

        value = finiteResult(rule.calculate(a, b));
        if (target === 'R' && value < 0) {
            throw new Error('ได้ความต้านทานติดลบ ซึ่งเป็นไปไม่ได้ ตรวจเครื่องหมายของค่าที่กรอก (แรงดัน กระแส และกำลังต้องมีทิศเดียวกัน)');
        }
        unit = electricalUnits[target];

        return {
            value: value,
            unit: unit,
            steps: [
                'กำหนด ' + first + ' = ' + format(a) + ' ' +
                    electricalUnits[first] + ' และ ' + second +
                    ' = ' + format(b) + ' ' + electricalUnits[second],
                'เลือกสูตร ' + formula + ' เพื่อหา' +
                    electricalNames[target],
                'แทนค่า ' + target + ' = ' +
                    rule.expression(format(a), format(b)) +
                    ' = ' + format(value) + ' ' + unit
            ]
        };
    };

    api.touBill = function (onKwh, offKwh, rate, ft, vat) {
        var onRate;
        var offRate;
        var onAmount;
        var offAmount;
        var totalKwh;
        var energy;
        var service;
        var base;
        var ftAmount;
        var beforeVat;
        var vatAmount;
        var total;
        var avg;
        var steps = [];

        onKwh = nonNegative(onKwh, 'หน่วย On Peak');
        offKwh = nonNegative(offKwh, 'หน่วย Off Peak');

        if (!rate || typeof rate !== 'object') {
            throw new Error('ไม่พบข้อมูลอัตราค่าไฟ TOU');
        }

        onRate = nonNegative(rate.on, 'อัตรา On Peak');
        offRate = nonNegative(rate.off, 'อัตรา Off Peak');
        service = nonNegative(rate.service, 'ค่าบริการ');
        ft = num(ft, 'ค่า Ft');
        vat = nonNegative(vat, 'อัตราภาษีมูลค่าเพิ่ม');

        totalKwh = finiteResult(onKwh + offKwh);
        onAmount = finiteResult(onKwh * onRate);
        offAmount = finiteResult(offKwh * offRate);
        energy = finiteResult(onAmount + offAmount);
        base = finiteResult(energy + service);
        ftAmount = finiteResult(totalKwh * ft);
        beforeVat = finiteResult(base + ftAmount);
        vatAmount = finiteResult(beforeVat * vat);
        total = finiteResult(beforeVat + vatAmount);
        avg = totalKwh === 0 ? 0 : divide(total, totalKwh);

        steps.push(
            'ค่าไฟ On Peak = ' + format(onKwh) + ' × ' +
            format(onRate) + ' = ' + money(onAmount) + ' บาท'
        );

        steps.push(
            'ค่าไฟ Off Peak = ' + format(offKwh) + ' × ' +
            format(offRate) + ' = ' + money(offAmount) + ' บาท'
        );

        steps.push(
            'ค่าพลังงานไฟฟ้า = ' + money(onAmount) + ' + ' +
            money(offAmount) + ' ≈ ' + money(energy) + ' บาท'
        );

        steps.push(
            'ค่าไฟฐาน = ค่าพลังงานไฟฟ้า + ค่าบริการ = ' +
            money(energy) + ' + ' + money(service) +
            ' ≈ ' + money(base) + ' บาท'
        );

        steps.push(
            'หน่วยรวม = ' + format(onKwh) + ' + ' +
            format(offKwh) + ' = ' + format(totalKwh) + ' หน่วย'
        );

        steps.push(
            'ค่า Ft = ' + format(totalKwh) + ' × (' +
            format(ft) + ') = ' + money(ftAmount) + ' บาท'
        );

        steps.push(
            'ภาษีมูลค่าเพิ่ม ' + format(vat * 100) +
            '% = (' + money(base) + ' + (' + money(ftAmount) +
            ')) × ' + format(vat) + ' ≈ ' + money(vatAmount) + ' บาท'
        );

        steps.push(
            'ค่าไฟรวม = ' + money(base) + ' + (' +
            money(ftAmount) + ') + ' + money(vatAmount) +
            ' ≈ ' + money(total) + ' บาท'
        );

        if (totalKwh > 0) {
            steps.push(
                'ค่าไฟเฉลี่ยต่อหน่วย = ' + money(total) +
                ' / ' + format(totalKwh) + ' ≈ ' +
                money(avg) + ' บาท/หน่วย'
            );
        } else {
            steps.push('ไม่มีการใช้ไฟฟ้า จึงไม่สามารถหารค่าเฉลี่ยต่อหน่วยได้');
        }

        return {
            energy: energy,
            service: service,
            ftAmount: ftAmount,
            vatAmount: vatAmount,
            total: total,
            avg: avg,
            steps: steps
        };
    };

    function field(key, label, value, wide, inputMode) {
        return '<label class="' +
            (wide ? 'field wide-field' : 'field') + '">' +
            esc(label) +
            '<input data-x="' + esc(key) +
            '" inputmode="' + esc(inputMode || 'decimal') +
            '" value="' + esc(value) + '">' +
            '</label>';
    }

    function selectField(key, label, options, selected, wide) {
        var html = '<label class="' +
            (wide ? 'field wide-field' : 'field') + '">' +
            esc(label) +
            '<select class="select" data-x="' + esc(key) + '">';
        var i;
        var option;

        for (i = 0; i < options.length; i += 1) {
            option = options[i];

            html += '<option value="' + esc(option.value) + '"' +
                (option.value === selected ? ' selected' : '') +
                '>' + esc(option.text) + '</option>';
        }

        return html + '</select></label>';
    }

    function createCard(name, title, fields, beforeGrid) {
        var form = document.createElement('form');

        form.className = 'tool-card';
        form.setAttribute('data-p4c', name);
        form.setAttribute('novalidate', '');

        form.innerHTML =
            '<h2>' + esc(title) + '</h2>' +
            (beforeGrid || '') +
            '<div class="form-grid two">' + fields + '</div>' +
            '<button class="button primary" type="submit">' +
            esc('คำนวณ') + '</button>' +
            '<div class="result" data-p4c-out hidden></div>';

        return form;
    }

    function insertAfter(anchor, node) {
        if (anchor && anchor.parentNode) {
            anchor.parentNode.insertBefore(node, anchor.nextSibling);
        }

        return node;
    }

    function findSection(selector) {
        var node = document.querySelector(selector);

        while (node && node.nodeType === 1) {
            if (String(node.tagName).toLowerCase() === 'section') {
                return node;
            }

            node = node.parentNode;
        }

        return null;
    }

    function hasCard(name) {
        return !!document.querySelector('[data-p4c="' + name + '"]');
    }

    function readField(form, key) {
        var input = form.querySelector('[data-x="' + key + '"]');

        if (!input) {
            throw new Error('ไม่พบช่องกรอกข้อมูล');
        }

        return input.value;
    }

    function readNumber(form, key, label) {
        return num(readField(form, key), label);
    }

    function resultHtml(main, steps, extra) {
        var html = '<strong>' + esc(main) + '</strong>' +
            '<ol class="steps">';
        var i;

        for (i = 0; i < steps.length; i += 1) {
            html += '<li>' + esc(steps[i]) + '</li>';
        }

        return html + '</ol>' + (extra || '');
    }

    function bindCard(form, calculate) {
        var out = form.querySelector('[data-p4c-out]');

        function run() {
            var result;

            try {
                result = calculate();

                out.innerHTML = resultHtml(
                    result.main,
                    result.steps,
                    result.extra
                );
            } catch (error) {
                out.innerHTML =
                    '<strong>' + esc('คำนวณไม่ได้') + '</strong>' +
                    '<p>' + esc(error && error.message ?
                        error.message : 'ตรวจสอบข้อมูลที่กรอก') + '</p>';
            }

            out.removeAttribute('hidden');
        }

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            run();
        });

        run();

        return run;
    }

    function tableHtml(headers, rows) {
        var html = '<table><thead><tr>';
        var i;
        var j;

        for (i = 0; i < headers.length; i += 1) {
            html += '<th scope="col">' + esc(headers[i]) + '</th>';
        }

        html += '</tr></thead><tbody>';

        for (i = 0; i < rows.length; i += 1) {
            html += '<tr>';

            for (j = 0; j < rows[i].length; j += 1) {
                html += '<td>' + esc(rows[i][j]) + '</td>';
            }

            html += '</tr>';
        }

        return html + '</tbody></table>';
    }

    function initCap() {
        var anchor = findSection('[data-cap-tool]');
        var chargeForm;
        var seriesForm;
        var rcForm;

        if (!anchor) {
            return;
        }

        chargeForm = document.querySelector('[data-p4c="capCharge"]');

        if (!chargeForm) {
            chargeForm = createCard(
                'capCharge',
                'ประจุและพลังงานสะสมในตัวเก็บประจุ',
                field('C', 'ความจุ (µF)', '100') +
                field('V', 'แรงดันไฟฟ้า (V)', '12')
            );

            insertAfter(anchor, chargeForm);

            bindCard(chargeForm, function () {
                var result = api.capCharge(
                    readNumber(chargeForm, 'C', 'ความจุ'),
                    readNumber(chargeForm, 'V', 'แรงดันไฟฟ้า')
                );

                return {
                    main: 'Q = ' + format(result.Q_uC) +
                        ' µC = ' + format(result.Q_C) +
                        ' C และ E = ' + format(result.E_J) + ' J',
                    steps: result.steps
                };
            });
        }

        anchor = chargeForm;
        seriesForm = document.querySelector('[data-p4c="capSeries"]');

        if (!seriesForm) {
            seriesForm = createCard(
                'capSeries',
                'ตัวเก็บประจุต่ออนุกรม',
                field(
                    'list',
                    'ความจุแต่ละตัว (µF) คั่นด้วยจุลภาค 2 ถึง 10 ตัว',
                    '10, 22, 47',
                    true,
                    'text'
                ) +
                field('V', 'แรงดันรวม (V)', '12')
            );

            insertAfter(anchor, seriesForm);

            bindCard(seriesForm, function () {
                var list = parseCapList(readField(seriesForm, 'list'));
                var result = api.capSeries(
                    list,
                    readNumber(seriesForm, 'V', 'แรงดันรวม')
                );
                var rows = [];
                var i;

                for (i = 0; i < result.volts.length; i += 1) {
                    rows.push([
                        'C' + subscript(i + 1),
                        format(list[i]),
                        format(result.volts[i])
                    ]);
                }

                return {
                    main: 'Ceq = ' + format(result.Ceq_uF) +
                        ' µF และ Q = ' + format(result.Q_uC) +
                        ' µC เท่ากันทุกตัว',
                    steps: result.steps,
                    extra: tableHtml(
                        ['ตัวเก็บประจุ', 'ความจุ (µF)', 'แรงดัน (V)'],
                        rows
                    )
                };
            });
        }

        anchor = seriesForm;

        if (!hasCard('rc')) {
            rcForm = createCard(
                'rc',
                'การชาร์จและคายประจุวงจร RC',
                field('R', 'ความต้านทาน (Ω)', '10000') +
                field('C', 'ความจุ (µF)', '100') +
                field('V0', 'แรงดัน V₀ (V)', '12') +
                field('t', 'เวลา (s)', '1') +
                selectField(
                    'mode',
                    'โหมดการทำงาน',
                    [
                        { value: 'charge', text: 'ชาร์จ' },
                        { value: 'discharge', text: 'คายประจุ' }
                    ],
                    'charge',
                    true
                )
            );

            insertAfter(anchor, rcForm);

            bindCard(rcForm, function () {
                var mode = readField(rcForm, 'mode');
                var result = api.rc(
                    readNumber(rcForm, 'R', 'ความต้านทาน'),
                    readNumber(rcForm, 'C', 'ความจุ'),
                    readNumber(rcForm, 'V0', 'แรงดัน V₀'),
                    readNumber(rcForm, 't', 'เวลา'),
                    mode
                );
                var rows = [];
                var row;
                var i;

                for (i = 0; i < result.table.length; i += 1) {
                    row = result.table[i];

                    rows.push([
                        row.n + 'τ',
                        format(row.t),
                        fixed(row.percent, 1) + '%'
                    ]);
                }

                return {
                    main: 'τ = ' + format(result.tau) +
                        ' s, V(t) = ' + format(result.v) +
                        ' V (' + format(result.percent) + '%)',
                    steps: result.steps,
                    extra: tableHtml(
                        [
                            'จำนวนค่าคงตัวเวลา',
                            'เวลา (s)',
                            mode === 'charge' ?
                                'สัดส่วนการชาร์จ (%)' :
                                'แรงดันคงเหลือ (%)'
                        ],
                        rows
                    )
                };
            });
        }
    }

    function wheelHtml() {
        var html = '<div class="p4c-wheel" ' +
            'style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr))">';
        var i;
        var j;
        var group;
        var formula;
        var target;

        for (i = 0; i < wheelGroups.length; i += 1) {
            group = wheelGroups[i];
            target = group[0].charAt(0);

            html += '<div><h3>' +
                esc(target + ' ' + electricalNames[target] +
                    ' (' + electricalUnits[target] + ')') +
                '</h3>';

            for (j = 0; j < group.length; j += 1) {
                formula = group[j];

                html += '<button type="button" class="button chip" data-f="' +
                    esc(formula) + '" aria-pressed="' +
                    (formula === 'P=VI' ? 'true' : 'false') + '">' +
                    esc(formula) + '</button>';
            }

            html += '</div>';
        }

        return html + '</div>';
    }

    function wheelFields(formula, values) {
        var keys = wheelRules[formula].keys;
        var html = '';
        var key;
        var i;

        for (i = 0; i < keys.length; i += 1) {
            key = keys[i];

            html += field(
                key,
                electricalNames[key] + ' ' + key +
                    ' (' + electricalUnits[key] + ')',
                values[key]
            );
        }

        return html;
    }

    function initOhm() {
        var anchor = document.querySelector('form[data-tool-form]');
        var formula = 'P=VI';
        var values = {
            V: '230',
            I: '5',
            R: '46',
            P: '1150'
        };
        var form;
        var grid;
        var buttons;
        var run;
        var i;

        if (!anchor || hasCard('ohmWheel')) {
            return;
        }

        form = createCard(
            'ohmWheel',
            'วงล้อสูตร P I V R',
            wheelFields(formula, values),
            wheelHtml()
        );

        insertAfter(anchor, form);

        grid = form.querySelector('.form-grid');
        buttons = form.querySelectorAll('button[data-f]');

        function saveValues() {
            var inputs = grid.querySelectorAll('[data-x]');
            var j;
            var key;

            for (j = 0; j < inputs.length; j += 1) {
                key = inputs[j].getAttribute('data-x');
                values[key] = inputs[j].value;
            }
        }

        function chooseFormula(event) {
            var selected = event.currentTarget.getAttribute('data-f');
            var j;

            if (!own.call(wheelRules, selected)) {
                return;
            }

            saveValues();
            formula = selected;

            for (j = 0; j < buttons.length; j += 1) {
                buttons[j].setAttribute(
                    'aria-pressed',
                    buttons[j].getAttribute('data-f') === formula ?
                        'true' : 'false'
                );
            }

            grid.innerHTML = wheelFields(formula, values);
            run();
        }

        run = bindCard(form, function () {
            var keys = wheelRules[formula].keys;
            var inputValues = {};
            var result;
            var target = formula.charAt(0);
            var j;

            saveValues();

            for (j = 0; j < keys.length; j += 1) {
                inputValues[keys[j]] = num(
                    values[keys[j]],
                    electricalNames[keys[j]]
                );
            }

            result = api.ohmWheel(formula, inputValues);

            return {
                main: electricalNames[target] + ' ' + target +
                    ' = ' + format(result.value) + ' ' + result.unit,
                steps: result.steps
            };
        });

        for (i = 0; i < buttons.length; i += 1) {
            buttons[i].addEventListener('click', chooseFormula);
        }
    }

    function hasValue(value) {
        return value !== undefined && value !== null && value !== '';
    }

    function chartNumber(value) {
        if (!hasValue(value) || !isFinite(Number(value))) {
            return '—';
        }

        return format(Number(value));
    }

    function multiplierText(exponent) {
        var n;
        var group;
        var suffixes = ['', 'k', 'M', 'G', 'T', 'P', 'E'];
        var value;

        if (!hasValue(exponent)) {
            return '—';
        }

        n = Number(exponent);

        if (!isFinite(n) || Math.floor(n) !== n) {
            return '—';
        }

        if (n < 0) {
            if (n >= -20) {
                return '×' + Math.pow(10, n).toFixed(-n);
            }

            return '×10' + superscript(n);
        }

        group = Math.floor(n / 3);

        if (group >= suffixes.length) {
            return '×10' + superscript(n);
        }

        value = Math.pow(10, n % 3);

        return '×' + String(value) + suffixes[group];
    }

    function colorCell(color) {
        var hex = hasValue(color.hex) ? String(color.hex) : '';
        var name = hasValue(color.th) ? color.th : '—';
        var swatch = '';

        if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) {
            swatch = '<span aria-hidden="true" style="' +
                'display:inline-block;width:1em;height:1em;' +
                'vertical-align:middle;margin-right:0.5em;' +
                'border:1px solid #888;background-color:' +
                esc(hex) + ';print-color-adjust:exact;' +
                '-webkit-print-color-adjust:exact"></span>';
        }

        return swatch + esc(name);
    }

    function colorList(colors) {
        var result = [];
        var key;

        if (Array.isArray(colors)) {
            return colors;
        }

        if (colors && typeof colors === 'object') {
            for (key in colors) {
                if (own.call(colors, key)) {
                    result.push(colors[key]);
                }
            }
        }

        return result;
    }

    function initResistor() {
        var anchor;
        var colors;
        var section;
        var html;
        var headers;
        var color;
        var tolerance;
        var i;
        var button;

        if (!root.ElecTools || !root.ElecTools.COLORS || hasCard('chart')) {
            return;
        }

        anchor = findSection('[data-resistor-tool]');

        if (!anchor) {
            return;
        }

        colors = colorList(root.ElecTools.COLORS);

        if (!colors.length) {
            return;
        }

        section = document.createElement('section');
        section.className = 'tool-card p4c-print';
        section.setAttribute('data-p4c', 'chart');

        headers = [
            'สี',
            'ตัวเลข',
            'ตัวคูณ',
            'ค่าคลาดเคลื่อน',
            'ค่าสัมประสิทธิ์อุณหภูมิ (ppm/K)'
        ];

        html = '<h2>' + esc('ผังสีตัวต้านทาน (พิมพ์ได้)') +
            '</h2><table><thead><tr>';

        for (i = 0; i < headers.length; i += 1) {
            html += '<th scope="col">' + esc(headers[i]) + '</th>';
        }

        html += '</tr></thead><tbody>';

        for (i = 0; i < colors.length; i += 1) {
            color = colors[i];

            if (!color || typeof color !== 'object') {
                continue;
            }

            tolerance = chartNumber(color.tol);

            html += '<tr>' +
                '<th scope="row">' + colorCell(color) + '</th>' +
                '<td>' + esc(chartNumber(color.digit)) + '</td>' +
                '<td>' + esc(multiplierText(color.mult)) + '</td>' +
                '<td>' + esc(tolerance === '—' ?
                    '—' : '±' + tolerance + '%') + '</td>' +
                '<td>' + esc(chartNumber(color.tcr)) + '</td>' +
                '</tr>';
        }

        html += '</tbody></table>' +
            '<button type="button" class="button primary">' +
            esc('พิมพ์ผังสี') + '</button>';

        section.innerHTML = html;
        insertAfter(anchor, section);

        button = section.querySelector('button');

        function clearPrinting() {
            document.body.classList.remove('p4c-printing');
        }

        root.addEventListener('afterprint', clearPrinting);

        button.addEventListener('click', function () {
            document.body.classList.add('p4c-printing');

            try {
                root.print();
            } catch (error) {
                clearPrinting();
            }
        });
    }

    function sourceLink(source) {
        var url;

        if (!source || !hasValue(source.name) || !hasValue(source.url)) {
            return '';
        }

        url = String(source.url).replace(/^\s+|\s+$/g, '');

        if (!/^https?:\/\/[^\s]+$/i.test(url)) {
            return '';
        }

        return '<a href="' + esc(url) +
            '" rel="noopener" target="_blank">' +
            esc(source.name) + '</a>';
    }

    function touDetails(tou, tariff) {
        var html = '';
        var links = [];
        var first = sourceLink(tou.source);
        var second = sourceLink(tou.sourcePea);

        if (hasValue(tou.peakText)) {
            html += '<p>' + esc(tou.peakText) + '</p>';
        }

        if (hasValue(tariff.ftPeriod)) {
            html += '<p>' + esc('Ft งวด ' + tariff.ftPeriod) + '</p>';
        }

        if (first) {
            links.push(first);
        }

        if (second) {
            links.push(second);
        }

        if (links.length) {
            html += '<p>' + esc('แหล่งข้อมูล ') +
                links.join(esc(' · ')) + '</p>';
        }

        return html;
    }

    function initElectric() {
        var tariff = root.TariffData;
        var tou;
        var anchor;
        var form;
        var options;

        if (!tariff || !tariff.tou || hasCard('touBill')) {
            return;
        }

        tou = tariff.tou;

        if (!tou.low || !tou.high) {
            return;
        }

        anchor = document.querySelector('form[data-bill-tool]') ||
            document.querySelector('form[data-tool-form]');

        if (!anchor) {
            return;
        }

        options = [
            { value: 'low', text: tou.low.name },
            { value: 'high', text: tou.high.name }
        ];

        form = createCard(
            'touBill',
            'ค่าไฟอัตรา TOU',
            field('on', 'หน่วย On Peak (kWh)', '150') +
            field('off', 'หน่วย Off Peak (kWh)', '350') +
            selectField('voltage', 'แรงดัน', options, 'low', true)
        );

        insertAfter(anchor, form);

        bindCard(form, function () {
            var onKwh = readNumber(form, 'on', 'หน่วย On Peak');
            var offKwh = readNumber(form, 'off', 'หน่วย Off Peak');
            var voltage = readField(form, 'voltage');
            var result;
            var main;

            if (voltage !== 'low' && voltage !== 'high') {
                throw new Error('เลือกแรงดันที่ต้องการคำนวณ');
            }

            result = api.touBill(
                onKwh,
                offKwh,
                tou[voltage],
                tariff.ft,
                tariff.vat
            );

            main = 'ค่าไฟรวม ' + money(result.total) + ' บาท';

            if (onKwh + offKwh > 0) {
                main += ' เฉลี่ย ' + money(result.avg) + ' บาท/หน่วย';
            }

            return {
                main: main,
                steps: result.steps,
                extra: touDetails(tou, tariff)
            };
        });
    }

    function init() {
        var tool;

        if (!document.body) {
            return;
        }

        tool = document.body.getAttribute('data-tool');

        switch (tool) {
        case 'cap':
            initCap();
            break;
        case 'ohm':
            initOhm();
            break;
        case 'resistor':
            initResistor();
            break;
        case 'electric':
            initElectric();
            break;
        }
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
        } else {
            init();
        }
    }

    if (typeof module === 'object' && module.exports) module.exports = api;
})();

(function () {
    'use strict';

    var root = typeof window !== 'undefined' ? window : globalThis;
    var api = root.P4cTools = root.P4cTools || {};

    function esc(value) {
        return String(value).replace(/[&<>"']/g, function (ch) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[ch];
        });
    }

    function trim(value) {
        return String(value).replace(/^\s+|\s+$/g, '');
    }

    function num(text, name) {
        var s;
        var value;

        if (typeof text !== 'string' && typeof text !== 'number') {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        s = trim(text).replace(/−/g, '-').replace(/,/g, '');

        if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        value = Number(s);

        if (!isFinite(value)) {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        return value;
    }

    function checked(value) {
        if (!isFinite(value)) {
            throw new Error('ค่าที่คำนวณได้เกินขอบเขตของตัวเลข');
        }
        return value;
    }

    function superNumber(value) {
        var digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';

        return String(value).replace(/[-+\d]/g, function (ch) {
            if (ch === '-') {
                return '⁻';
            }
            if (ch === '+') {
                return '⁺';
            }
            return digits.charAt(Number(ch));
        });
    }

    function format(value) {
        var rounded;
        var parts;

        checked(value);

        if (value === 0) {
            return '0';
        }

        rounded = Number(value.toPrecision(6));

        if (Math.abs(value) >= 1e9 || Math.abs(value) < 1e-4) {
            parts = value.toExponential(5).split('e');
            return String(Number(parts[0])).replace(/-/g, '−') +
                ' × 10' + superNumber(Number(parts[1]));
        }

        return String(rounded).replace(/-/g, '−');
    }

    function polynomial(coefficients, variable) {
        var result = '';
        var degree = coefficients.length - 1;
        var i;
        var power;
        var value;
        var magnitude;
        var term;

        for (i = 0; i < coefficients.length; i += 1) {
            value = coefficients[i];

            if (value === 0) {
                continue;
            }

            power = degree - i;
            magnitude = Math.abs(value);
            term = power > 0 && magnitude === 1 ? '' : format(magnitude);

            if (power > 0) {
                term += variable;
                if (power > 1) {
                    term += superNumber(power);
                }
            }

            if (result) {
                result += value < 0 ? ' − ' : ' + ';
            } else if (value < 0) {
                result += '−';
            }

            result += term;
        }

        return result || '0';
    }

    function complex(re, im) {
        return {
            re: re,
            im: im
        };
    }

    function cAdd(a, b) {
        return complex(a.re + b.re, a.im + b.im);
    }

    function cSub(a, b) {
        return complex(a.re - b.re, a.im - b.im);
    }

    function cMul(a, b) {
        return complex(
            a.re * b.re - a.im * b.im,
            a.re * b.im + a.im * b.re
        );
    }

    function cAbs(z) {
        var x = Math.abs(z.re);
        var y = Math.abs(z.im);
        var m = Math.max(x, y);

        if (m === 0) {
            return 0;
        }

        return m * Math.sqrt((x / m) * (x / m) + (y / m) * (y / m));
    }

    function cDiv(a, b) {
        var ratio;
        var denominator;

        if (Math.abs(b.re) >= Math.abs(b.im)) {
            ratio = b.im / b.re;
            denominator = b.re + b.im * ratio;

            return complex(
                (a.re + a.im * ratio) / denominator,
                (a.im - a.re * ratio) / denominator
            );
        }

        ratio = b.re / b.im;
        denominator = b.im + b.re * ratio;

        return complex(
            (a.re * ratio + a.im) / denominator,
            (a.im * ratio - a.re) / denominator
        );
    }

    function cSqrt(z) {
        var magnitude = cAbs(z);
        var re;
        var im;

        if (magnitude === 0) {
            return complex(0, 0);
        }

        if (z.re >= 0) {
            re = Math.sqrt(magnitude / 2 + z.re / 2);
            im = z.im / (2 * re);
        } else {
            im = Math.sqrt(magnitude / 2 - z.re / 2);

            if (z.im < 0) {
                im = -im;
            }

            re = z.im / (2 * im);
        }

        return complex(re, im);
    }

    function complexText(z) {
        var magnitude = Math.abs(z.im);
        var imaginary;

        if (z.im === 0) {
            return format(z.re);
        }

        imaginary = (magnitude === 1 ? '' : format(magnitude)) + 'i';

        if (z.re === 0) {
            return (z.im < 0 ? '−' : '') + imaginary;
        }

        return format(z.re) + (z.im < 0 ? ' − ' : ' + ') + imaginary;
    }

    function evaluateReal(coefficients, x) {
        var result = coefficients[0];
        var i;

        for (i = 1; i < coefficients.length; i += 1) {
            result = result * x + coefficients[i];
        }

        return result;
    }

    function evaluateComplex(coefficients, z) {
        var result = complex(coefficients[0], 0);
        var i;

        for (i = 1; i < coefficients.length; i += 1) {
            result = cAdd(cMul(result, z), complex(coefficients[i], 0));
        }

        return result;
    }

    function derivative(coefficients) {
        var result = [];
        var degree = coefficients.length - 1;
        var i;

        for (i = 0; i < degree; i += 1) {
            result.push(coefficients[i] * (degree - i));
        }

        return result;
    }

    function quadraticRoots(a, b, c) {
        var scale = Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
        var aa = a / scale;
        var bb = b / scale;
        var cc = c / scale;
        var discriminant = b * b - 4 * a * c;
        var delta = bb * bb - 4 * aa * cc;
        var square;
        var q;
        var first;
        var second;
        var center;
        var imaginary;

        if (isFinite(discriminant) && discriminant !== 0) {
            delta = discriminant / scale / scale;
        } else if (discriminant === 0 &&
                (b * b !== 0 || a * c !== 0 || (b === 0 && c === 0))) {
            delta = 0;
        }

        if (aa === 0) {
            throw new Error('สัมประสิทธิ์มีขนาดต่างกันเกินขอบเขตที่คำนวณได้');
        }

        if (delta > 0) {
            square = Math.sqrt(delta);
            q = -0.5 * (bb + (bb >= 0 ? square : -square));
            first = checked(q / aa);
            second = checked(cc / q);

            return {
                sign: 1,
                roots: [
                    complex(Math.min(first, second), 0),
                    complex(Math.max(first, second), 0)
                ]
            };
        }

        center = checked(-bb / (2 * aa));

        if (delta === 0) {
            return {
                sign: 0,
                roots: [complex(center, 0), complex(center, 0)]
            };
        }

        imaginary = checked(Math.sqrt(-delta) / (2 * Math.abs(aa)));

        return {
            sign: -1,
            roots: [
                complex(center, imaginary),
                complex(center, -imaginary)
            ]
        };
    }

    function discriminantText(a, b, c) {
        var value = b * b - 4 * a * c;
        var expression = '(' + format(b) + ')² − 4(' +
            format(a) + ')(' + format(c) + ')';

        if (isFinite(value)) {
            return expression + ' = ' + format(value);
        }

        return expression;
    }

    function durandKerner(coefficients) {
        var degree = coefficients.length - 1;
        var roots = [];
        var next;
        var seed = complex(0.4, 0.9);
        var current = complex(1, 0);
        var iteration;
        var i;
        var j;
        var denominator;
        var change;
        var maximum;
        var candidate;
        var distance;

        for (i = 0; i < degree; i += 1) {
            roots.push(current);
            current = cMul(current, seed);
        }

        for (iteration = 0; iteration < 2000; iteration += 1) {
            next = [];
            maximum = 0;

            for (i = 0; i < degree; i += 1) {
                denominator = complex(1, 0);

                for (j = 0; j < degree; j += 1) {
                    if (i !== j) {
                        denominator = cMul(
                            denominator,
                            cSub(roots[i], roots[j])
                        );
                    }
                }

                if (denominator.re === 0 && denominator.im === 0) {
                    candidate = cAdd(
                        roots[i],
                        complex((i + 1) * 1e-12, (i + 1) * 1e-12)
                    );
                } else {
                    change = cDiv(
                        evaluateComplex(coefficients, roots[i]),
                        denominator
                    );
                    candidate = cSub(roots[i], change);
                }

                if (!isFinite(candidate.re) || !isFinite(candidate.im)) {
                    throw new Error('ไม่สามารถหารากได้ภายในขอบเขตของตัวเลข');
                }

                distance = cAbs(cSub(candidate, roots[i]));
                maximum = Math.max(maximum, distance);
                next.push(candidate);
            }

            roots = next;

            if (maximum < 1e-14) {
                return {
                    roots: roots,
                    iterations: iteration + 1,
                    converged: true
                };
            }
        }

        return {
            roots: roots,
            iterations: 2000,
            converged: false
        };
    }

    function dividePolynomial(coefficients, rootValue) {
        var quotient = [coefficients[0]];
        var i;

        for (i = 1; i < coefficients.length - 1; i += 1) {
            quotient.push(coefficients[i] + quotient[i - 1] * rootValue);
        }

        return quotient;
    }

    function cubicRealRoots(a, b, c, d) {
        var A = b / a;
        var B = c / a;
        var C = d / a;
        var p = B - A * A / 3;
        var q = 2 * A * A * A / 27 - A * B / 3 + C;
        var delta = q * q / 4 + p * p * p / 27;
        var result = [];
        var radius;
        var angle;
        var u;
        var v;
        var i;

        function cubeRoot(x) {
            return x < 0 ? -Math.pow(-x, 1 / 3) : Math.pow(x, 1 / 3);
        }

        if (delta > 0) {
            u = cubeRoot(-q / 2 + Math.sqrt(delta));
            v = cubeRoot(-q / 2 - Math.sqrt(delta));
            result.push(u + v - A / 3);
        } else if (delta === 0) {
            u = cubeRoot(-q / 2);
            result.push(2 * u - A / 3);
            result.push(-u - A / 3);
        } else {
            radius = 2 * Math.sqrt(-p / 3);
            angle = Math.acos(Math.max(-1, Math.min(
                1,
                -q / (2 * Math.sqrt(-p * p * p / 27))
            ))) / 3;

            for (i = 0; i < 3; i += 1) {
                result.push(
                    radius * Math.cos(angle - 2 * Math.PI * i / 3) - A / 3
                );
            }
        }

        return result;
    }

    function polynomialScale(coefficients, x) {
        var scale = Math.abs(coefficients[0]);
        var i;

        for (i = 1; i < coefficients.length; i += 1) {
            scale = scale * Math.abs(x) + Math.abs(coefficients[i]);
        }

        return scale;
    }

    function repairRepeatedRoots(coefficients, roots) {
        var first = derivative(coefficients);
        var second = derivative(first);
        var candidates = cubicRealRoots(
            first[0], first[1], first[2], first[3]
        );
        var extra = quadraticRoots(second[0], second[1], second[2]);
        var i;
        var j;
        var x;
        var slope;
        var value;
        var scale;
        var quotient;
        var remaining;
        var result;
        var rounded;
        var center = -coefficients[1] / 4;

        candidates.push(center);

        if (extra.sign >= 0) {
            candidates.push(extra.roots[0].re);
            candidates.push(extra.roots[1].re);
        }

        candidates.reverse();

        for (i = 0; i < candidates.length; i += 1) {
            x = candidates[i];

            if (!isFinite(x)) {
                continue;
            }

            for (j = 0; j < 8; j += 1) {
                slope = evaluateReal(second, x);
                value = evaluateReal(first, x);

                if (value === 0 || slope === 0 ||
                        !isFinite(value / slope)) {
                    break;
                }

                x -= value / slope;
            }

            rounded = Math.round(x);

            if (Math.abs(x - rounded) < 1e-7 &&
                    evaluateReal(coefficients, rounded) === 0 &&
                    evaluateReal(first, rounded) === 0) {
                x = rounded;
            }

            scale = polynomialScale(coefficients, x);

            if (Math.abs(evaluateReal(coefficients, x)) >
                    8e-16 * scale ||
                    Math.abs(evaluateReal(first, x)) >
                    8e-16 * polynomialScale(first, x)) {
                continue;
            }

            if (!isFinite(scale) || !isFinite(x)) {
                continue;
            }

            quotient = dividePolynomial(
                dividePolynomial(coefficients, x), x
            );

            if (!isFinite(quotient[1]) || !isFinite(quotient[2])) {
                continue;
            }

            remaining = quadraticRoots(
                quotient[0], quotient[1], quotient[2]
            );

            result = [complex(x, 0), complex(x, 0)];

            if (Math.abs(evaluateReal(second, x)) <=
                    8e-16 * polynomialScale(second, x)) {
                result.push(complex(x, 0));
                result.push(complex(-coefficients[1] - 3 * x, 0));
            } else {
                result.push(remaining.roots[0]);
                result.push(remaining.roots[1]);
            }

            return result;
        }

        return roots;
    }

    function quartic(a, b, c, d, e) {
        var coefficients;
        var monic;
        var first;
        var roots = [];
        var real = [];
        var nonReal = [];
        var steps = [];
        var solution;
        var y;
        var square;
        var i;
        var j;
        var x;
        var slope;
        var residual;
        var improved;
        var rounded;
        var unique = [];
        var descriptions = [];

        a = num(a, 'a');
        b = num(b, 'b');
        c = num(c, 'c');
        d = num(d, 'd');
        e = num(e, 'e');

        if (a === 0) {
            throw new Error('สัมประสิทธิ์ a ต้องไม่เป็นศูนย์');
        }

        coefficients = [a, b, c, d, e];
        monic = [
            1,
            checked(b / a),
            checked(c / a),
            checked(d / a),
            checked(e / a)
        ];
        first = derivative(monic);

        steps.push('กำหนดสมการ ' + polynomial(coefficients, 'x') + ' = 0');
        steps.push(
            'หารทุกพจน์ด้วย a = ' + format(a) +
            ' เพื่อให้เป็นพหุนามโมนิก ได้ ' +
            polynomial(monic, 'x') + ' = 0'
        );

        if (b === 0 && d === 0) {
            steps.push(
                'เนื่องจาก b = 0 และ d = 0 ให้แทน y = x² จึงได้ ' +
                polynomial([1, monic[2], monic[4]], 'y') + ' = 0'
            );

            y = quadraticRoots(a, c, e);

            steps.push(
                'ดิสคริมิแนนต์ของสมการเดิมในตัวแปร y คือ Δ = ' +
                discriminantText(a, c, e)
            );

            steps.push(
                'ใช้สูตร y = (−(' + format(c) + ') ± √Δ) / (2 × ' +
                format(a) + ') ได้ y₁ = ' + complexText(y.roots[0]) +
                ' และ y₂ = ' + complexText(y.roots[1])
            );

            for (i = 0; i < y.roots.length; i += 1) {
                square = cSqrt(y.roots[i]);
                roots.push(square);
                roots.push(complex(-square.re, -square.im));

                steps.push(
                    'แทนกลับ x² = ' + complexText(y.roots[i]) +
                    ' ได้ x = ' + complexText(square) +
                    ' หรือ ' + complexText(complex(-square.re, -square.im))
                );
            }
        } else {
            solution = durandKerner(monic);
            roots = repairRepeatedRoots(monic, solution.roots);

            steps.push(
                'ใช้วิธี Durand–Kerner เริ่มด้วย (0.4 + 0.9i)ᵏ เมื่อ k = 0, 1, 2, 3'
            );

            steps.push(
                'ปรับค่ารากพร้อมกัน ' + solution.iterations + ' รอบ ' +
                (solution.converged ?
                    'จนขนาดการเปลี่ยนแปลงสูงสุดน้อยกว่า 10⁻¹⁴' :
                    'จนครบจำนวนรอบสูงสุด 2,000 รอบ')
            );

            if (roots !== solution.roots) {
                steps.push('ตรวจพบรากซ้ำจากพหุนามและอนุพันธ์ จึงแยกตัวประกอบเพื่อหารากที่เหลือ');
            }

            steps.push('นับรากที่มีค่าสัมบูรณ์ของส่วนจินตภาพน้อยกว่า 10⁻⁹ เป็นรากจริง');
        }

        for (i = 0; i < roots.length; i += 1) {
            checked(roots[i].re);
            checked(roots[i].im);

            if (Math.abs(roots[i].im) < 1e-9) {
                x = roots[i].re;

                for (j = 0; j < 3; j += 1) {
                    slope = evaluateReal(first, x);
                    residual = evaluateReal(monic, x);

                    if (slope !== 0 && isFinite(slope) && residual !== 0) {
                        improved = x - residual / slope;

                        if (isFinite(improved) &&
                                Math.abs(evaluateReal(monic, improved)) <=
                                Math.abs(residual)) {
                            x = improved;
                        }
                    }
                }

                rounded = Number(x.toFixed(10));
                real.push(rounded === 0 ? 0 : rounded);
            } else {
                nonReal.push(complex(
                    roots[i].re === 0 ? 0 : roots[i].re,
                    roots[i].im
                ));
            }
        }

        real.sort(function (left, right) {
            return left - right;
        });

        for (i = 0; i < real.length; i += 1) {
            if (i === 0 || real[i] !== real[i - 1]) {
                unique.push(real[i]);
            }
        }

        nonReal.sort(function (left, right) {
            return left.re - right.re || left.im - right.im;
        });

        if (unique.length) {
            steps.push('ขัดเกลารากจริงด้วยวิธีนิวตัน 3 รอบเมื่ออนุพันธ์ไม่เป็นศูนย์ แล้วปัดเป็นทศนิยม 10 ตำแหน่งและตัดค่าซ้ำ');
            steps.push('รากจริงคือ ' + unique.map(format).join(', '));
        } else {
            steps.push('ไม่มีรากจริง');
        }

        for (i = 0; i < nonReal.length; i += 1) {
            descriptions.push(complexText(nonReal[i]));
        }

        if (descriptions.length) {
            steps.push('รากเชิงซ้อนที่ไม่เป็นจำนวนจริงคือ ' + descriptions.join(', '));
        }

        for (i = 0; i < unique.length; i += 1) {
            residual = checked(evaluateReal(coefficients, unique[i]));

            steps.push(
                'ตรวจคำตอบโดยแทน x = ' + format(unique[i]) +
                ' ได้ P(' + format(unique[i]) + ') = ' +
                format(residual) + ' ≈ 0'
            );
        }

        return {
            real: unique,
            complex: nonReal,
            steps: steps
        };
    }

    function inequality(kind, op, a, b, c) {
        var symbols = {
            lt: '<',
            le: '≤',
            gt: '>',
            ge: '≥'
        };
        var reversed = {
            lt: 'gt',
            le: 'ge',
            gt: 'lt',
            ge: 'le'
        };
        var aliases = {
            '<': 'lt',
            '<=': 'le',
            '≤': 'le',
            '>': 'gt',
            '>=': 'ge',
            '≥': 'ge'
        };
        var steps = [];
        var inclusive;
        var positive;
        var outside;
        var solution;
        var left;
        var right;
        var boundary;
        var finalOp;
        var text;
        var interval;
        var outerSign;
        var innerSign;

        if (kind !== 'linear' && kind !== 'quad') {
            throw new Error('เลือกชนิดอสมการให้ถูกต้อง');
        }

        if (Object.prototype.hasOwnProperty.call(aliases, op)) {
            op = aliases[op];
        }

        if (!Object.prototype.hasOwnProperty.call(symbols, op)) {
            throw new Error('เลือกเครื่องหมายอสมการให้ถูกต้อง');
        }

        a = num(a, 'a');
        b = num(b, 'b');

        if (a === 0) {
            throw new Error('สัมประสิทธิ์ a ต้องไม่เป็นศูนย์');
        }

        inclusive = op === 'le' || op === 'ge';
        positive = op === 'gt' || op === 'ge';

        function allReal() {
            text = 'ทุกจำนวนจริง';
            interval = '(−∞, ∞)';
        }

        function empty() {
            text = 'ไม่มีจำนวนจริงที่สอดคล้อง';
            interval = '∅';
        }

        if (kind === 'linear') {
            steps.push(
                'กำหนดอสมการ ' + polynomial([a, b], 'x') +
                ' ' + symbols[op] + ' 0'
            );

            steps.push(
                'ย้ายพจน์คงที่ไปอีกข้าง ได้ ' +
                polynomial([a, 0], 'x') + ' ' +
                symbols[op] + ' ' + format(-b)
            );

            finalOp = a < 0 ? reversed[op] : op;
            boundary = format(checked(-b / a));

            steps.push(
                'หารทั้งสองข้างด้วย ' + format(a) +
                (a < 0 ?
                    ' ซึ่งเป็นค่าลบ จึงต้องกลับเครื่องหมายจาก ' +
                    symbols[op] + ' เป็น ' + symbols[finalOp] :
                    ' ซึ่งเป็นค่าบวก จึงคงเครื่องหมายเดิม')
            );

            text = 'x ' + symbols[finalOp] + ' ' + boundary;

            if (finalOp === 'lt' || finalOp === 'le') {
                interval = '(−∞, ' + boundary + (inclusive ? ']' : ')');
            } else {
                interval = (inclusive ? '[' : '(') + boundary + ', ∞)';
            }
        } else {
            c = num(c, 'c');

            steps.push(
                'กำหนดอสมการ ' + polynomial([a, b, c], 'x') +
                ' ' + symbols[op] + ' 0'
            );

            solution = quadraticRoots(a, b, c);
            outside = positive === (a > 0);
            outerSign = a > 0 ? 'บวก' : 'ลบ';
            innerSign = a > 0 ? 'ลบ' : 'บวก';

            steps.push(
                'คำนวณดิสคริมิแนนต์ Δ = b² − 4ac = ' +
                discriminantText(a, b, c)
            );

            steps.push(
                'เนื่องจาก a = ' + format(a) +
                ' กราฟพาราโบลาจึง' + (a > 0 ? 'หงาย' : 'คว่ำ')
            );

            if (solution.sign < 0) {
                steps.push(
                    'Δ < 0 จึงไม่มีรากจริง และพหุนามมีค่าเป็น' +
                    outerSign + 'สำหรับทุกค่า x'
                );

                if (outside) {
                    allReal();
                } else {
                    empty();
                }
            } else if (solution.sign === 0) {
                boundary = format(solution.roots[0].re);

                steps.push(
                    'Δ = 0 ได้รากซ้ำ x = −b / (2a) = ' + boundary
                );

                steps.push(
                    'พหุนามเป็นศูนย์ที่ x = ' + boundary +
                    ' และมีค่าเป็น' + outerSign + 'ทั้งสองด้านของราก'
                );

                if (outside && inclusive) {
                    allReal();
                } else if (outside) {
                    text = 'x < ' + boundary + ' หรือ x > ' + boundary;
                    interval = '(−∞, ' + boundary + ') ∪ (' +
                        boundary + ', ∞)';
                } else if (inclusive) {
                    text = 'x = ' + boundary;
                    interval = '{' + boundary + '}';
                } else {
                    empty();
                }
            } else {
                left = format(solution.roots[0].re);
                right = format(solution.roots[1].re);

                steps.push(
                    'Δ > 0 ใช้สูตร x = (−b ± √Δ) / (2a) ได้ราก ' +
                    left + ' และ ' + right
                );

                steps.push(
                    'เมื่อ x < ' + left + ' พหุนามมีค่าเป็น' + outerSign +
                    ' เมื่อ ' + left + ' < x < ' + right +
                    ' มีค่าเป็น' + innerSign +
                    ' และเมื่อ x > ' + right + ' มีค่าเป็น' + outerSign
                );

                steps.push(
                    'ที่ x = ' + left + ' และ x = ' + right +
                    ' พหุนามมีค่าเป็นศูนย์ จึง' +
                    (inclusive ? 'รวมจุดปลายทั้งสอง' : 'ไม่รวมจุดปลายทั้งสอง')
                );

                if (outside) {
                    text = 'x ' + (inclusive ? '≤' : '<') + ' ' + left +
                        ' หรือ x ' + (inclusive ? '≥' : '>') + ' ' + right;

                    interval = '(−∞, ' + left + (inclusive ? ']' : ')') +
                        ' ∪ ' + (inclusive ? '[' : '(') + right + ', ∞)';
                } else {
                    text = left + (inclusive ? ' ≤ x ≤ ' : ' < x < ') + right;
                    interval = (inclusive ? '[' : '(') + left + ', ' +
                        right + (inclusive ? ']' : ')');
                }
            }
        }

        steps.push('สรุปคำตอบ ' + text);
        steps.push('เขียนในรูปเซตคำตอบได้ ' + interval);

        return {
            text: text,
            interval: interval,
            steps: steps
        };
    }

    function allBases(text, from) {
        var alphabet = '0123456789ABCDEF';
        var original;
        var input;
        var big = typeof BigInt === 'function';
        var value = big ? BigInt(0) : 0;
        var base;
        var maximum = 9007199254740991;
        var digits = [];
        var rows = [];
        var steps = [];
        var terms = [];
        var i;
        var digit;
        var decimal;
        var power;
        var place;
        var contribution;

        from = num(from, 'ฐานต้นทาง');

        if (from < 2 || from > 16 || Math.floor(from) !== from) {
            throw new Error('ฐานต้นทางต้องเป็นจำนวนเต็มตั้งแต่ 2 ถึง 16');
        }

        if (typeof text !== 'string' && typeof text !== 'number') {
            throw new Error('กรอกจำนวนเต็มไม่ติดลบ');
        }

        if (typeof text === 'number' &&
                (!isFinite(text) || text < 0 || Math.floor(text) !== text ||
                text > maximum)) {
            throw new Error('กรอกจำนวนเต็มไม่ติดลบโดยใช้ข้อความสำหรับจำนวนขนาดใหญ่');
        }

        original = trim(text);

        if (!original) {
            throw new Error('กรอกจำนวนเต็มไม่ติดลบ');
        }

        if (original.length > 64) {
            throw new Error('จำนวนต้องยาวไม่เกิน 64 หลัก');
        }

        input = original.toUpperCase();
        base = big ? BigInt(from) : from;

        for (i = 0; i < original.length; i += 1) {
            if (!/^[0-9a-fA-F]$/.test(original.charAt(i))) {
                throw new Error(
                    'ตัวอักษร “' + original.charAt(i) +
                    '” ใช้ไม่ได้ในฐาน ' + from +
                    ' กรุณากรอกจำนวนเต็มไม่ติดลบ'
                );
            }

            digit = alphabet.indexOf(input.charAt(i));

            if (digit < 0 || digit >= from) {
                throw new Error(
                    'ตัวเลข “' + original.charAt(i) +
                    '” ใช้ไม่ได้ในฐาน ' + from
                );
            }

            digits.push(digit);
        }

        for (i = 0; i < digits.length; i += 1) {
            digit = digits[i];

            if (big) {
                value = value * base + BigInt(digit);
            } else {
                if (value > Math.floor((maximum - digit) / from)) {
                    throw new Error('เบราว์เซอร์นี้รองรับจำนวนไม่เกิน 2⁵³ − 1');
                }

                value = value * from + digit;
            }
        }

        decimal = value.toString(10);

        steps.push('จำนวนต้นทางคือ ' + input + ' ในฐาน ' + from);

        if (digits.length <= 8) {
            for (i = 0; i < digits.length; i += 1) {
                power = digits.length - i - 1;
                place = Math.pow(from, power);
                contribution = digits[i] * place;

                terms.push(
                    String(digits[i]) + ' × ' + from + superNumber(power)
                );

                steps.push(
                    'หลัก ' + input.charAt(i) + ' มีค่า ' +
                    digits[i] + ' × ' + from + superNumber(power) +
                    ' = ' + contribution
                );
            }

            steps.push(
                'รวมค่าประจำหลัก ' + terms.join(' + ') +
                ' = ' + decimal + ' ในฐาน 10'
            );
        } else {
            steps.push(
                'คูณค่าของแต่ละหลักด้วย ' + from +
                ' ยกกำลังตามตำแหน่ง เริ่มจากกำลัง ' +
                (digits.length - 1) + ' ทางซ้ายจนถึงกำลัง 0 ทางขวา'
            );

            steps.push(
                'รวมค่าทั้ง ' + digits.length +
                ' หลัก ได้ ' + decimal + ' ในฐาน 10'
            );
        }

        for (i = 2; i <= 16; i += 1) {
            rows.push({
                base: i,
                text: value.toString(i).toUpperCase()
            });
        }

        steps.push(
            'แปลง ' + decimal +
            ' เป็นฐานอื่นด้วยการหารซ้ำด้วยฐานปลายทาง แล้วอ่านเศษจากครั้งสุดท้ายย้อนกลับไปครั้งแรก'
        );

        if (decimal === '0') {
            steps.push('จำนวนศูนย์เขียนเป็น 0 ได้ในทุกฐาน');
        }

        return {
            decimal: decimal,
            rows: rows,
            steps: steps
        };
    }

    function parseList(list) {
        var values;
        var result = [];
        var i;

        if (Array.isArray(list)) {
            values = list;
        } else if (typeof list === 'string') {
            values = trim(list).split(/[,\s]+/);

            while (values.length && values[0] === '') {
                values.shift();
            }

            while (values.length && values[values.length - 1] === '') {
                values.pop();
            }
        } else {
            throw new Error('กรอกข้อมูลเป็นรายการตัวเลข');
        }

        if (values.length < 2) {
            throw new Error('กรอกข้อมูลอย่างน้อย 2 ค่า');
        }

        for (i = 0; i < values.length; i += 1) {
            result.push(num(values[i], 'ข้อมูลลำดับที่ ' + (i + 1)));
        }

        return result;
    }

    function empirical(list, kind) {
        var values = parseList(list);
        var n = values.length;
        var sample;
        var divisor;
        var mean = 0;
        var sum = 0;
        var compensation = 0;
        var corrected;
        var temporary;
        var squared = 0;
        var difference;
        var sd;
        var expected = [68.27, 95.45, 99.73];
        var rows = [];
        var steps = [];
        var i;
        var k;
        var lo;
        var hi;
        var count;
        var percent;
        var symbol;

        if (kind === 'pop') {
            kind = 'population';
        }

        if (kind !== 'population' && kind !== 'sample') {
            throw new Error('เลือกชนิดข้อมูลเป็นประชากรหรือตัวอย่าง');
        }

        sample = kind === 'sample';
        divisor = sample ? n - 1 : n;
        symbol = sample ? 's' : 'σ';

        for (i = 0; i < n; i += 1) {
            corrected = values[i] - compensation;
            temporary = sum + corrected;
            compensation = (temporary - sum) - corrected;
            sum = temporary;
        }

        if (isFinite(sum)) {
            mean = sum / n;
        } else {
            for (i = 0; i < n; i += 1) {
                mean += values[i] / n;
            }
        }

        checked(mean);

        for (i = 0; i < n; i += 1) {
            difference = values[i] - mean;
            squared += difference * difference;
        }

        sd = checked(Math.sqrt(squared / divisor));

        steps.push(
            'ข้อมูลมีทั้งหมด ' + n + ' ค่า เป็นข้อมูล' +
            (sample ? 'ตัวอย่าง' : 'ประชากร')
        );

        if (isFinite(sum)) {
            steps.push(
                'ค่าเฉลี่ย x̄ = ' + format(sum) + ' / ' + n +
                ' = ' + format(mean)
            );
        } else {
            steps.push(
                'หาค่าเฉลี่ยโดยรวมค่าที่หารด้วย ' + n +
                ' แล้ว ได้ x̄ = ' + format(mean)
            );
        }

        steps.push(
            'ผลรวมกำลังสองของส่วนต่างจากค่าเฉลี่ย Σ(x − x̄)² = ' +
            format(squared)
        );

        steps.push(
            'ส่วนเบี่ยงเบนมาตรฐาน' + (sample ? 'ตัวอย่าง' : 'ประชากร') +
            ' ' + symbol + ' = √(' + format(squared) +
            ' / ' + divisor + ') = ' + format(sd) +
            (sample ? ' โดยใช้ n − 1 = ' + divisor : ' โดยใช้ N = ' + n)
        );

        for (k = 1; k <= 3; k += 1) {
            lo = checked(mean - k * sd);
            hi = checked(mean + k * sd);
            count = 0;

            for (i = 0; i < n; i += 1) {
                if (values[i] >= lo && values[i] <= hi) {
                    count += 1;
                }
            }

            percent = count / n * 100;

            rows.push({
                k: k,
                lo: lo,
                hi: hi,
                count: count,
                percent: percent,
                expected: expected[k - 1]
            });

            steps.push(
                'ช่วง x̄ ± ' + k + symbol + ' คือ ' +
                format(mean) + ' ± ' + k + ' × ' + format(sd) +
                ' ได้ ' + format(lo) + ' ถึง ' + format(hi) +
                ' มีข้อมูล ' + count + ' จาก ' + n +
                ' ค่า คิดเป็น ' + format(percent) +
                '% เทียบกับค่าทฤษฎี ' + format(expected[k - 1]) + '%'
            );
        }

        if (sd === 0) {
            steps.push('ข้อมูลทุกค่าเท่ากัน ส่วนเบี่ยงเบนมาตรฐานจึงเป็นศูนย์และทั้งสามช่วงตรงกัน');
        }

        return {
            mean: mean,
            sd: sd,
            rows: rows,
            steps: steps
        };
    }

    api.quartic = quartic;
    api.inequality = inequality;
    api.allBases = allBases;
    api.empirical = empirical;

    function field(key, label, value, mode, wide) {
        return '<label class="field' + (wide ? ' wide-field' : '') + '">' +
            esc(label) +
            '<input data-x="' + esc(key) + '" inputmode="' +
            esc(mode || 'decimal') + '" value="' + esc(value) + '">' +
            '</label>';
    }

    function selectField(key, label, options, selected, wide) {
        var html = '<label class="field' + (wide ? ' wide-field' : '') +
            '">' + esc(label) +
            '<select class="select" data-x="' + esc(key) + '">';
        var i;

        for (i = 0; i < options.length; i += 1) {
            html += '<option value="' + esc(options[i][0]) + '"' +
                (String(options[i][0]) === String(selected) ?
                    ' selected' : '') +
                '>' + esc(options[i][1]) + '</option>';
        }

        return html + '</select></label>';
    }

    function textareaField(key, label, value) {
        return '<label class="field wide-field">' + esc(label) +
            '<textarea class="textarea" data-x="' + esc(key) + '">' +
            esc(value) + '</textarea></label>';
    }

    function stepsHtml(steps) {
        var html = '<ol class="steps">';
        var i;

        for (i = 0; i < steps.length; i += 1) {
            html += '<li>' + esc(steps[i]) + '</li>';
        }

        return html + '</ol>';
    }

    function resultHtml(main, steps, extra) {
        return '<strong>' + esc(main) + '</strong>' +
            (extra || '') + stepsHtml(steps);
    }

    function tableHtml(headers, rows, breakColumn) {
        var html = '<table><thead><tr>';
        var i;
        var j;

        for (i = 0; i < headers.length; i += 1) {
            html += '<th scope="col">' + esc(headers[i]) + '</th>';
        }

        html += '</tr></thead><tbody>';

        for (i = 0; i < rows.length; i += 1) {
            html += '<tr>';

            for (j = 0; j < rows[i].length; j += 1) {
                html += '<td' +
                    (j === breakColumn ? ' style="word-break:break-all"' : '') +
                    '>' + esc(rows[i][j]) + '</td>';
            }

            html += '</tr>';
        }

        return html + '</tbody></table>';
    }

    function control(form, key) {
        return form.querySelector('[data-x="' + key + '"]');
    }

    function read(form, key) {
        return control(form, key).value;
    }

    function readNumber(form, key) {
        return num(read(form, key), key);
    }

    function makeCard(anchor, name, title, fields, calculate) {
        var form = document.createElement('form');
        var output;

        form.className = 'tool-card';
        form.setAttribute('data-p4c', name);
        form.setAttribute('novalidate', '');

        form.innerHTML =
            '<h2>' + esc(title) + '</h2>' +
            '<div class="form-grid two">' + fields + '</div>' +
            '<button class="button primary" type="submit">' +
            esc('คำนวณ') + '</button>' +
            '<div class="result" data-p4c-out hidden></div>';

        output = form.querySelector('[data-p4c-out]');

        function run() {
            try {
                output.innerHTML = calculate(form);
            } catch (error) {
                output.innerHTML =
                    '<strong>' + esc('คำนวณไม่ได้') + '</strong>' +
                    '<p>' + esc(error.message || 'กรุณาตรวจสอบข้อมูล') + '</p>';
            }

            output.removeAttribute('hidden');
        }

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            run();
        });

        anchor.parentNode.insertBefore(form, anchor.nextSibling);

        return {
            form: form,
            run: run
        };
    }

    function renderQuartic(form) {
        var result = api.quartic(
            readNumber(form, 'a'),
            readNumber(form, 'b'),
            readNumber(form, 'c'),
            readNumber(form, 'd'),
            readNumber(form, 'e')
        );
        var main = result.real.length ?
            'รากจริง x = ' + result.real.map(format).join(', ') :
            'ไม่มีรากจริง';
        var extra = '';

        if (result.complex.length) {
            extra = '<p>' + esc(
                'รากเชิงซ้อนที่ไม่เป็นจำนวนจริง ' +
                result.complex.map(complexText).join(', ')
            ) + '</p>';
        }

        return resultHtml(main, result.steps, extra);
    }

    function renderInequality(form) {
        var kind = read(form, 'kind');
        var result = api.inequality(
            kind,
            read(form, 'op'),
            readNumber(form, 'a'),
            readNumber(form, 'b'),
            kind === 'quad' ? readNumber(form, 'c') : 0
        );

        return resultHtml(
            result.text,
            result.steps,
            '<p>' + esc('เซตคำตอบ ' + result.interval) + '</p>'
        );
    }

    function renderBases(form) {
        var result = api.allBases(
            read(form, 'text'),
            num(read(form, 'from'), 'ฐานต้นทาง')
        );
        var rows = result.rows.map(function (row) {
            return [row.base, row.text];
        });

        return resultHtml(
            'ฐาน 10 = ' + result.decimal,
            result.steps,
            tableHtml(['ฐาน', 'ค่า'], rows, 1)
        );
    }

    function renderEmpirical(form) {
        var values = parseList(read(form, 'data'));
        var kind = read(form, 'kind');
        var result = api.empirical(values, kind);
        var symbol = kind === 'sample' ? 's' : 'σ';
        var rows = result.rows.map(function (row) {
            return [
                'x̄ ± ' + row.k + symbol + ' (' +
                    format(row.lo) + ' ถึง ' + format(row.hi) + ')',
                row.count + ' จาก ' + values.length +
                    ' = ' + format(row.percent) + '%',
                format(row.expected) + '%'
            ];
        });
        var extra = tableHtml([
            'ช่วง',
            'ข้อมูลที่อยู่ในช่วง',
            'ตามทฤษฎีการแจกแจงปกติ'
        ], rows, -1);

        extra += '<p>' + esc(
            'ข้อควรระวัง กฎ 68-95-99.7 ใช้กับข้อมูลที่มีการแจกแจงแบบปกติ'
        ) + '</p>';

        return resultHtml(
            'ค่าเฉลี่ย x̄ = ' + format(result.mean) +
            ' และ ' + symbol + ' = ' + format(result.sd),
            result.steps,
            extra
        );
    }

    function dispatchEventOfType(element, type) {
        var event = document.createEvent('Event');

        event.initEvent(type, true, true);
        element.dispatchEvent(event);
    }

    function submitMain(form) {
        if (typeof form.requestSubmit === 'function') {
            try {
                form.requestSubmit();
                return;
            } catch (error) {
                dispatchEventOfType(form, 'submit');
                return;
            }
        }

        dispatchEventOfType(form, 'submit');
    }

    function hasOption(select, value) {
        var i;

        if (!select || value === null) {
            return false;
        }

        for (i = 0; i < select.options.length; i += 1) {
            if (select.options[i].value === value) {
                return true;
            }
        }

        return false;
    }

    function numericSet(values, names) {
        var result = [];
        var i;

        if (values.length !== names.length) {
            return null;
        }

        try {
            for (i = 0; i < names.length; i += 1) {
                result.push(String(num(values[i], names[i])));
            }
        } catch (error) {
            return null;
        }

        return result;
    }

    function pageUrl(params) {
        var origin = root.location.origin ||
            root.location.protocol + '//' + root.location.host;

        return origin + root.location.pathname + '?' + params.toString();
    }

    function createParams(search) {
        var pairs = [];
        var source;
        var parts;
        var i;
        var index;
        var key;
        var value;

        if (typeof root.URLSearchParams === 'function') {
            return new root.URLSearchParams(search || '');
        }

        source = String(search || '').replace(/^\?/, '');

        function decode(s) {
            try {
                return decodeURIComponent(s.replace(/\+/g, ' '));
            } catch (error) {
                return s;
            }
        }

        function encode(s) {
            return encodeURIComponent(String(s))
                .replace(/%20/g, '+')
                .replace(/[!'()~]/g, function (ch) {
                    return '%' + ch.charCodeAt(0).toString(16).toUpperCase();
                });
        }

        if (source) {
            parts = source.split('&');

            for (i = 0; i < parts.length; i += 1) {
                if (!parts[i]) {
                    continue;
                }

                index = parts[i].indexOf('=');
                key = index < 0 ? parts[i] : parts[i].slice(0, index);
                value = index < 0 ? '' : parts[i].slice(index + 1);
                pairs.push([decode(key), decode(value)]);
            }
        }

        return {
            get: function (name) {
                var j;

                for (j = 0; j < pairs.length; j += 1) {
                    if (pairs[j][0] === name) {
                        return pairs[j][1];
                    }
                }

                return null;
            },
            has: function (name) {
                return this.get(name) !== null;
            },
            set: function (name, newValue) {
                var found = false;
                var j;

                for (j = 0; j < pairs.length; j += 1) {
                    if (pairs[j][0] === name) {
                        if (!found) {
                            pairs[j][1] = String(newValue);
                            found = true;
                        } else {
                            pairs.splice(j, 1);
                            j -= 1;
                        }
                    }
                }

                if (!found) {
                    pairs.push([name, String(newValue)]);
                }
            },
            toString: function () {
                return pairs.map(function (pair) {
                    return encode(pair[0]) + '=' + encode(pair[1]);
                }).join('&');
            }
        };
    }

    function attachShare(form, buildParams) {
        var button = document.createElement('button');
        var status = document.createElement('div');
        var message = document.createElement('span');
        var manual = document.createElement('input');
        var output = form.querySelector('[data-p4c-out]');
        var requestId = 0;

        button.type = 'button';
        button.className = 'button';
        button.textContent = 'คัดลอกลิงก์โจทย์';
        button.setAttribute('data-p4c-share', '');

        status.setAttribute('aria-live', 'polite');
        status.setAttribute('hidden', '');

        manual.type = 'text';
        manual.readOnly = true;
        manual.setAttribute('readonly', '');
        manual.setAttribute('aria-label', 'ลิงก์โจทย์สำหรับคัดลอก');
        manual.setAttribute('hidden', '');

        status.appendChild(message);
        status.appendChild(manual);

        if (output) {
            form.insertBefore(button, output);
            form.insertBefore(status, output);
        } else {
            form.appendChild(button);
            form.appendChild(status);
        }

        manual.addEventListener('click', function () {
            manual.select();
        });

        manual.addEventListener('copy', function () {
            message.textContent = 'คัดลอกลิงก์แล้ว';
        });

        button.addEventListener('click', function () {
            var url;
            var promise;
            var id = requestId + 1;

            requestId = id;
            status.removeAttribute('hidden');
            manual.setAttribute('hidden', '');
            message.textContent = '';

            function success() {
                if (id !== requestId) {
                    return;
                }

                manual.setAttribute('hidden', '');
                message.textContent = 'คัดลอกลิงก์แล้ว';
            }

            function fallback() {
                if (id !== requestId) {
                    return;
                }

                manual.value = url;
                manual.removeAttribute('hidden');
                message.textContent = 'คัดลอกลิงก์จากช่องด้านล่าง';
                manual.focus();
                manual.select();
            }

            try {
                url = pageUrl(buildParams());
            } catch (error) {
                message.textContent = error.message || 'กรุณาตรวจสอบข้อมูล';
                return;
            }

            try {
                if (root.navigator && root.navigator.clipboard &&
                        typeof root.navigator.clipboard.writeText === 'function') {
                    promise = root.navigator.clipboard.writeText(url);

                    if (promise && typeof promise.then === 'function') {
                        promise.then(success, fallback);
                    } else {
                        fallback();
                    }
                } else {
                    fallback();
                }
            } catch (error) {
                fallback();
            }
        });
    }

    function mainControls(form) {
        return {
            mode: form.querySelector('select[data-equation-mode]'),
            a: form.querySelector('input[data-eq-a]'),
            b: form.querySelector('input[data-eq-b]'),
            c: form.querySelector('input[data-eq-c]')
        };
    }

    function mainParams(form) {
        var elements = mainControls(form);
        var params = createParams();

        if (!elements.mode || !elements.a || !elements.b || !elements.c ||
                !hasOption(elements.mode, elements.mode.value)) {
            throw new Error('ไม่พบช่องข้อมูลสมการที่ครบถ้วน');
        }

        params.set('m', elements.mode.value);
        params.set('a', String(num(elements.a.value, 'a')));
        params.set('b', String(num(elements.b.value, 'b')));
        params.set('c', String(num(elements.c.value, 'c')));

        return params;
    }

    function quarticParams(form) {
        var params = createParams();
        var values = ['a', 'b', 'c', 'd', 'e'].map(function (key) {
            return String(readNumber(form, key));
        });

        params.set('q4', values.join(','));

        return params;
    }

    function inequalityParams(form) {
        var params = createParams();
        var kind = read(form, 'kind');
        var op = read(form, 'op');
        var values;

        if (!hasOption(control(form, 'kind'), kind) ||
                !hasOption(control(form, 'op'), op)) {
            throw new Error('เลือกชนิดและเครื่องหมายอสมการให้ถูกต้อง');
        }

        values = [
            kind,
            op,
            String(readNumber(form, 'a')),
            String(readNumber(form, 'b')),
            String(readNumber(form, 'c'))
        ];

        params.set('iq', values.join(','));

        return params;
    }

    function restoreMain(form, params) {
        var elements = mainControls(form);
        var mode = params.get('m');
        var names = ['a', 'b', 'c'];
        var values;
        var i;

        if (!elements.mode || !elements.a || !elements.b || !elements.c ||
                !hasOption(elements.mode, mode)) {
            return;
        }

        values = numericSet([
            params.get('a'),
            params.get('b'),
            params.get('c')
        ], names);

        if (!values) {
            return;
        }

        elements.mode.value = mode;

        for (i = 0; i < names.length; i += 1) {
            elements[names[i]].value = values[i];
        }

        dispatchEventOfType(elements.mode, 'change');

        elements = mainControls(form);

        for (i = 0; i < names.length; i += 1) {
            if (elements[names[i]]) {
                elements[names[i]].value = values[i];
            }
        }

        submitMain(form);
    }

    function restoreQuartic(form, params) {
        var raw = params.get('q4');
        var names = ['a', 'b', 'c', 'd', 'e'];
        var values;
        var i;

        if (raw === null) {
            return false;
        }

        values = numericSet(raw.split(','), names);

        if (!values) {
            return false;
        }

        for (i = 0; i < names.length; i += 1) {
            control(form, names[i]).value = values[i];
        }

        return true;
    }

    function restoreInequality(form, params) {
        var raw = params.get('iq');
        var parts;
        var names = ['a', 'b', 'c'];
        var values;
        var i;

        if (raw === null) {
            return false;
        }

        parts = raw.split(',');

        if (parts.length !== 5 ||
                !hasOption(control(form, 'kind'), parts[0]) ||
                !hasOption(control(form, 'op'), parts[1])) {
            return false;
        }

        values = numericSet(parts.slice(2), names);

        if (!values) {
            return false;
        }

        control(form, 'kind').value = parts[0];
        control(form, 'op').value = parts[1];

        for (i = 0; i < names.length; i += 1) {
            control(form, names[i]).value = values[i];
        }

        return true;
    }

    function updateInequalityFields(form) {
        var linear = read(form, 'kind') === 'linear';
        var c = control(form, 'c');

        if (linear) {
            c.parentNode.setAttribute('hidden', '');
            c.disabled = true;
        } else {
            c.parentNode.removeAttribute('hidden');
            c.disabled = false;
        }
    }

    function scrollToCard(form) {
        function scroll() {
            if (typeof form.scrollIntoView === 'function') {
                try {
                    form.scrollIntoView({
                        block: 'start',
                        behavior: 'smooth'
                    });
                } catch (error) {
                    form.scrollIntoView(true);
                }
            }
        }

        if (typeof root.requestAnimationFrame === 'function') {
            root.requestAnimationFrame(scroll);
        } else if (typeof root.setTimeout === 'function') {
            root.setTimeout(scroll, 0);
        } else {
            scroll();
        }
    }

    function setupEquation(anchor) {
        var params = createParams(root.location ? root.location.search : '');
        var quarticCard;
        var inequalityCard;
        var loadedQuartic;
        var loadedInequality;

        quarticCard = makeCard(
            anchor,
            'quartic',
            'สมการกำลังสี่',
            '<div class="field wide-field">' +
                esc('ax⁴ + bx³ + cx² + dx + e = 0 โดย a ≠ 0') +
            '</div>' +
            field('a', 'a', '1') +
            field('b', 'b', '0') +
            field('c', 'c', '−5') +
            field('d', 'd', '0') +
            field('e', 'e', '4'),
            renderQuartic
        );

        inequalityCard = makeCard(
            quarticCard.form,
            'inequality',
            'อสมการ',
            selectField('kind', 'ชนิดอสมการ', [
                ['linear', 'เชิงเส้น ax + b'],
                ['quad', 'กำลังสอง ax² + bx + c']
            ], 'quad') +
            selectField('op', 'เครื่องหมายเทียบกับ 0', [
                ['lt', '<'],
                ['le', '≤'],
                ['gt', '>'],
                ['ge', '≥']
            ], 'lt') +
            field('a', 'a', '1') +
            field('b', 'b', '−5') +
            field('c', 'c', '6'),
            renderInequality
        );

        control(inequalityCard.form, 'kind').addEventListener(
            'change',
            function () {
                updateInequalityFields(inequalityCard.form);
                inequalityCard.run();
            }
        );

        attachShare(anchor, function () {
            return mainParams(anchor);
        });

        attachShare(quarticCard.form, function () {
            return quarticParams(quarticCard.form);
        });

        attachShare(inequalityCard.form, function () {
            return inequalityParams(inequalityCard.form);
        });

        restoreMain(anchor, params);

        loadedQuartic = restoreQuartic(quarticCard.form, params);
        loadedInequality = restoreInequality(inequalityCard.form, params);

        updateInequalityFields(inequalityCard.form);

        quarticCard.run();
        inequalityCard.run();

        if (loadedQuartic) {
            scrollToCard(quarticCard.form);
        } else if (loadedInequality) {
            scrollToCard(inequalityCard.form);
        }
    }

    function setupBase(anchor) {
        var options = [];
        var i;
        var card;

        for (i = 2; i <= 16; i += 1) {
            options.push([String(i), 'ฐาน ' + i]);
        }

        card = makeCard(
            anchor,
            'allBases',
            'แสดงทุกฐาน 2 ถึง 16',
            field('text', 'จำนวนเต็มไม่ติดลบ', '255', 'text') +
            selectField('from', 'ฐานต้นทาง', options, '10'),
            renderBases
        );

        card.run();
    }

    function setupSd(anchor) {
        var source = document.querySelector('[data-sd-input]');
        var initial = '52, 55, 58, 60, 61, 63, 64, 66, 70, 75';
        var card;

        if (source && typeof source.value === 'string' &&
                trim(source.value) !== '') {
            initial = source.value;
        }

        card = makeCard(
            anchor,
            'empirical',
            'กฎ 68-95-99.7',
            textareaField(
                'data',
                'ข้อมูล แยกด้วยจุลภาค ช่องว่าง หรือขึ้นบรรทัดใหม่',
                initial
            ) +
            selectField('kind', 'ชนิดข้อมูล', [
                ['population', 'ประชากร (σ หาร N)'],
                ['sample', 'ตัวอย่าง (s หาร n−1)']
            ], 'population', true),
            renderEmpirical
        );

        card.run();
    }

    function init() {
        var tool;
        var anchor;

        if (!document.body) {
            return;
        }

        tool = document.body.getAttribute('data-tool');

        if (tool !== 'equation' && tool !== 'base' && tool !== 'sd') {
            return;
        }

        anchor = document.querySelector('form[data-tool-form]');

        if (!anchor || !anchor.parentNode) {
            return;
        }

        if (tool === 'equation' &&
                !document.querySelector('form[data-p4c="quartic"]')) {
            setupEquation(anchor);
        } else if (tool === 'base' &&
                !document.querySelector('form[data-p4c="allBases"]')) {
            setupBase(anchor);
        } else if (tool === 'sd' &&
                !document.querySelector('form[data-p4c="empirical"]')) {
            setupSd(anchor);
        }
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
        } else {
            init();
        }
    }

    if (typeof module === 'object' && module.exports) module.exports = api;
})();

(function () {
    'use strict';

    var root = typeof window !== 'undefined' ? window : globalThis;
    var api = root.P4cTools = root.P4cTools || {};

    function esc(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function num(text, name) {
        var s, v;

        if (typeof text !== 'number' && typeof text !== 'string') {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        s = String(text)
            .replace(/−/g, '-')
            .replace(/,/g, '')
            .replace(/^\s+|\s+$/g, '');

        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        v = Number(s);

        if (!isFinite(v)) {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        return v;
    }

    function positive(value, name) {
        var v = num(value, name);

        if (v <= 0) {
            throw new Error(name + ' ต้องมากกว่า 0');
        }

        return v;
    }

    function nonNegative(value, name) {
        var v = num(value, name);

        if (v < 0) {
            throw new Error(name + ' ต้องไม่ติดลบ');
        }

        return v;
    }

    function finiteResult(value) {
        if (!isFinite(value)) {
            throw new Error('ผลคำนวณมีค่าเกินช่วงที่รองรับ');
        }

        return value;
    }

    function superscript(value) {
        var digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';

        return String(value).replace(/[0-9+-]/g, function (ch) {
            if (ch === '-') {
                return '⁻';
            }

            if (ch === '+') {
                return '';
            }

            return digits.charAt(Number(ch));
        });
    }

    function format(value) {
        var v = finiteResult(value);
        var rounded, parts;

        if (v === 0) {
            return '0';
        }

        rounded = Number(v.toPrecision(6));

        if (Math.abs(v) >= 1e9 || Math.abs(v) < 1e-4 || !isFinite(rounded)) {
            parts = v.toExponential(5).split('e');

            return String(Number(parts[0])).replace(/-/g, '−') +
                ' × 10' + superscript(Number(parts[1]));
        }

        return String(rounded).replace(/-/g, '−');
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

    function signedExact(text, negative) {
        if (!negative || text === '0' || text === 'ไม่นิยาม') {
            return text;
        }

        return '−' + text;
    }

    function radianText(deg) {
        var divisor, numerator, denominator;

        if (deg % 15 !== 0) {
            return (deg * Math.PI / 180).toFixed(4);
        }

        if (deg === 0) {
            return '0';
        }

        divisor = gcd(deg, 180);
        numerator = deg / divisor;
        denominator = 180 / divisor;

        return (numerator === 1 ? '' : String(numerator)) +
            'π' + (denominator === 1 ? '' : '/' + denominator);
    }

    function exactTrig(deg) {
        var reference, index;
        var sinValues = [
            '0',
            '(√6−√2)/4',
            '1/2',
            '√2/2',
            '√3/2',
            '(√6+√2)/4',
            '1'
        ];
        var tanValues = [
            '0',
            '2−√3',
            '√3/3',
            '1',
            '√3',
            '2+√3',
            'ไม่นิยาม'
        ];
        var tanText, negativeTan;

        if (deg % 15 !== 0) {
            return null;
        }

        reference = deg % 180;

        if (reference > 90) {
            reference = 180 - reference;
        }

        index = reference / 15;
        tanText = tanValues[index];
        negativeTan = (deg > 90 && deg < 180) ||
            (deg > 270 && deg < 360);

        if (negativeTan && (index === 1 || index === 5)) {
            tanText = '−(' + tanText + ')';
        } else {
            tanText = signedExact(tanText, negativeTan);
        }

        return {
            sin: signedExact(sinValues[index], deg > 180),
            cos: signedExact(sinValues[6 - index], deg > 90 && deg < 270),
            tan: tanText
        };
    }

    api.unitCircle = function (deg) {
        var original = num(deg, 'มุม');
        var d = original % 360;
        var rad, radText, sin, cos, tan, exact, quadrant;
        var steps = [];

        if (d < 0) {
            d += 360;
        }

        if (d === 0 || d === 360) {
            d = 0;
        }

        if (original !== d) {
            steps.push(
                'ปรับมุม ' + format(original) +
                '° ให้เหลือมุมร่วมปลายภายในหนึ่งรอบ ได้ ' +
                format(d) + '°'
            );
        }

        rad = d * Math.PI / 180;
        radText = radianText(d);
        sin = Math.sin(rad);
        cos = Math.cos(rad);

        if (d === 0 || d === 180) {
            sin = 0;
            cos = d === 0 ? 1 : -1;
        } else if (d === 90 || d === 270) {
            sin = d === 90 ? 1 : -1;
            cos = 0;
        }

        tan = cos === 0 ? null : sin / cos;

        if (tan === 0) {
            tan = 0;
        }

        quadrant = d % 90 === 0 ?
            'บนแกน' : Math.floor(d / 90) + 1;

        exact = exactTrig(d);

        steps.push(
            'แปลงองศาเป็นเรเดียน ' + format(d) +
            ' × π / 180 ' + (exact ? '= ' : '≈ ') + radText
        );

        steps.push(
            'มุม ' + format(d) + '° อยู่' +
            (quadrant === 'บนแกน' ? 'บนแกน' : 'ในจตุภาคที่ ' + quadrant)
        );

        steps.push(
            'พิกัดจุดบนวงกลมหนึ่งหน่วย (cos θ, sin θ) ≈ (' +
            format(cos) + ', ' + format(sin) + ')'
        );

        steps.push(
            'sin θ ' + (exact ? '= ' + exact.sin + ' ' : '') +
            '≈ ' + format(sin)
        );

        steps.push(
            'cos θ ' + (exact ? '= ' + exact.cos + ' ' : '') +
            '≈ ' + format(cos)
        );

        if (tan === null) {
            steps.push('tan θ ไม่นิยาม เพราะ cos θ = 0');
        } else {
            steps.push(
                'tan θ = sin θ / cos θ ' +
                (exact ? '= ' + exact.tan + ' ' : '') +
                '≈ ' + format(tan)
            );
        }

        return {
            deg: d,
            radText: radText,
            sin: sin,
            cos: cos,
            tan: tan,
            exact: exact || {
                sin: null,
                cos: null,
                tan: null
            },
            quadrant: quadrant,
            steps: steps
        };
    };

    api.inchFraction = function (cm, denom) {
        var length = nonNegative(cm, 'ความยาวเซนติเมตร');
        var resolution = num(denom, 'ความละเอียด');
        var inches, units, whole, numerator, denominator;
        var divisor, rounded, error, text;
        var steps = [];

        if ([2, 4, 8, 16, 32].indexOf(resolution) === -1) {
            throw new Error('ความละเอียดต้องเป็น 2, 4, 8, 16 หรือ 32');
        }

        inches = length / 2.54;
        units = Math.round(inches * resolution);

        if (!isFinite(units) || units > 9007199254740991) {
            throw new Error('ความยาวมากเกินช่วงที่รองรับ');
        }

        whole = Math.floor(units / resolution);
        numerator = units % resolution;
        denominator = resolution;
        divisor = gcd(numerator, denominator);
        rounded = units / resolution;
        error = Math.abs(rounded - inches);

        steps.push(
            'แปลงเซนติเมตรเป็นนิ้ว ' + format(length) +
            ' ÷ 2.54 ≈ ' + format(inches) + ' นิ้ว'
        );

        steps.push(
            'หาจำนวนส่วนขนาด 1/' + resolution +
            ' นิ้ว โดยนำ ' + format(inches) + ' × ' +
            resolution + ' ≈ ' + format(inches * resolution) +
            ' แล้วปัดเป็น ' + format(units) + ' ส่วน'
        );

        steps.push(
            'แบ่ง ' + format(units) + ' ด้วย ' + resolution +
            ' ได้จำนวนเต็ม ' + format(whole) +
            ' เหลือเศษ ' + numerator
        );

        if (numerator !== 0 && divisor > 1) {
            steps.push(
                'ตัดทอน ' + numerator + '/' + denominator +
                ' โดยหารทั้งเศษและส่วนด้วย ' + divisor +
                ' ได้ ' + (numerator / divisor) + '/' +
                (denominator / divisor)
            );
        }

        numerator /= divisor;
        denominator /= divisor;

        if (numerator === 0) {
            text = String(whole) + '"';
        } else {
            text = (whole ? whole + ' ' : '') +
                numerator + '/' + denominator + '"';
        }

        steps.push('ได้ความยาวประมาณ ' + text);

        steps.push(
            'ค่าคลาดเคลื่อนสัมบูรณ์ |' + format(rounded) +
            ' − ' + format(inches) + '| ≈ ' + format(error) + ' นิ้ว'
        );

        return {
            inches: inches,
            whole: whole,
            num: numerator,
            den: denominator,
            text: text,
            error: error,
            steps: steps
        };
    };

    api.fractionToCm = function (text) {
        var s, match, whole, numerator, denominator;
        var inches, cm;
        var steps = [];

        if (typeof text !== 'string' && typeof text !== 'number') {
            throw new Error('กรอกความยาวเป็นจำนวนนิ้วหรือเศษส่วน');
        }

        s = String(text)
            .replace(/−/g, '-')
            .replace(/^\s+|\s+$/g, '')
            .replace(/["″]\s*$/, '')
            .replace(/\s+$/g, '');

        whole = 0;
        numerator = 0;
        denominator = 1;

        match = /^(\d+)(?:\s*-\s*|\s+)(\d+)\s*\/\s*(\d+)$/.exec(s);

        if (match) {
            whole = Number(match[1]);
            numerator = Number(match[2]);
            denominator = Number(match[3]);
        } else {
            match = /^(\d+)\s*\/\s*(\d+)$/.exec(s);

            if (match) {
                numerator = Number(match[1]);
                denominator = Number(match[2]);
            } else if (/^\d+$/.test(s)) {
                whole = Number(s);
            } else {
                throw new Error('กรอกนิ้วในรูป 5 3/4, 3/8, 12 หรือ 5-3/4');
            }
        }

        if (denominator === 0) {
            throw new Error('ตัวส่วนต้องไม่เป็นศูนย์');
        }

        if (whole > 9007199254740991 ||
                numerator > 9007199254740991 ||
                denominator > 9007199254740991) {
            throw new Error('จำนวนนิ้วหรือเศษส่วนมากเกินช่วงที่รองรับ');
        }

        inches = whole + numerator / denominator;
        cm = finiteResult(inches * 2.54);

        if (s.indexOf('/') !== -1) {
            steps.push(
                'แปลงเศษส่วน ' + numerator + '/' + denominator +
                ' = ' + numerator + ' ÷ ' + denominator +
                ' ≈ ' + format(numerator / denominator) + ' นิ้ว'
            );

            steps.push(
                'รวมจำนวนเต็มกับเศษส่วน ' + format(whole) +
                ' + ' + format(numerator / denominator) +
                ' ≈ ' + format(inches) + ' นิ้ว'
            );
        } else {
            steps.push('ความยาวที่กรอกเท่ากับ ' + format(inches) + ' นิ้ว');
        }

        steps.push(
            'ใช้ 1 นิ้ว = 2.54 เซนติเมตร จึงได้ ' +
            format(inches) + ' × 2.54 ≈ ' + format(cm) + ' เซนติเมตร'
        );

        return {
            inches: inches,
            cm: cm,
            steps: steps
        };
    };

    api.imperial = function (lb, ft, inch) {
        var pounds = positive(lb, 'น้ำหนักปอนด์');
        var feet = nonNegative(ft, 'ส่วนสูงฟุต');
        var extra = nonNegative(inch, 'ส่วนสูงนิ้ว');
        var totalInches, kg, cm;

        if (feet !== Math.floor(feet)) {
            throw new Error('จำนวนฟุตต้องเป็นจำนวนเต็ม');
        }

        if (extra >= 12) {
            throw new Error('จำนวนนิ้วต้องน้อยกว่า 12');
        }

        totalInches = finiteResult(feet * 12 + extra);

        if (totalInches <= 0) {
            throw new Error('ส่วนสูงต้องมากกว่า 0');
        }

        kg = finiteResult(pounds * 0.45359237);
        cm = finiteResult(totalInches * 2.54);

        return {
            kg: kg,
            cm: cm,
            steps: [
                'แปลงน้ำหนัก ' + format(pounds) +
                    ' × 0.45359237 ≈ ' + format(kg) + ' กิโลกรัม',
                'แปลงส่วนสูงเป็นนิ้ว (' + format(feet) +
                    ' × 12) + ' + format(extra) +
                    ' = ' + format(totalInches) + ' นิ้ว',
                'แปลงส่วนสูงเป็นเซนติเมตร ' + format(totalInches) +
                    ' × 2.54 ≈ ' + format(cm) + ' เซนติเมตร'
            ]
        };
    };

    api.macros = function (kcal, bmr, pPct, fPct, cPct) {
        var energy = num(kcal, 'พลังงานเป้าหมาย');
        var basal = positive(bmr, 'BMR');
        var p = num(pPct, 'ร้อยละโปรตีน');
        var f = num(fPct, 'ร้อยละไขมัน');
        var c = num(cPct, 'ร้อยละคาร์โบไฮเดรต');
        var total = p + f + c;
        var rows, steps, i, row;

        if (energy < basal) {
            throw new Error(
                'พลังงานเป้าหมายต่ำกว่า BMR (' + format(basal) +
                ' kcal) ไม่ควรกินต่ำกว่านี้โดยไม่ปรึกษาแพทย์หรือนักกำหนดอาหาร'
            );
        }

        // P4 ปิดงาน: ปฏิเสธเฉพาะค่าติดลบ ผลรวมไม่เท่ากับ 100 และพลังงานต่ำกว่า BMR (ด้านบน)
        // สัดส่วนนอกช่วง DRI ไทย 2563 ยังคำนวณกรัมให้ แล้วคืนคำเตือนใน warnings
        var bad = [];
        if (p < 0) { bad.push('ร้อยละโปรตีน ต้องไม่ติดลบ'); }
        if (f < 0) { bad.push('ร้อยละไขมัน ต้องไม่ติดลบ'); }
        if (c < 0) { bad.push('ร้อยละคาร์โบไฮเดรต ต้องไม่ติดลบ'); }
        if (Math.abs(total - 100) > 1e-10) { bad.push('ผลรวมต้องเท่ากับ 100% ขณะนี้รวม ' + format(total) + '%'); }
        if (bad.length) {
            throw new Error('ปรับสัดส่วนก่อน: ' + bad.join(' · '));
        }
        var warnings = [];
        if (p < 10 || p > 15) { warnings.push('โปรตีน ' + format(p) + '% (ช่วงที่แนะนำ 10–15%)'); }
        if (f < 20 || f > 35) { warnings.push('ไขมัน ' + format(f) + '% (ช่วงที่แนะนำ 20–35%)'); }
        if (c < 45 || c > 65) { warnings.push('คาร์โบไฮเดรต ' + format(c) + '% (ช่วงที่แนะนำ 45–65%)'); }

        rows = [
            {
                name: 'โปรตีน',
                pct: p,
                kcal: energy * (p / 100),
                kcalPerGram: 4
            },
            {
                name: 'ไขมัน',
                pct: f,
                kcal: energy * (f / 100),
                kcalPerGram: 9
            },
            {
                name: 'คาร์โบไฮเดรต',
                pct: c,
                kcal: energy * (c / 100),
                kcalPerGram: 4
            }
        ];

        steps = [
            'ตรวจพลังงานเป้าหมาย ' + format(energy) +
                ' kcal/วัน เทียบกับ BMR ' + format(basal) + ' kcal/วัน',
            'ตรวจสัดส่วนโปรตีน ไขมัน และคาร์โบไฮเดรต ' +
                format(p) + '% + ' + format(f) + '% + ' +
                format(c) + '% = 100%'
        ];

        for (i = 0; i < rows.length; i += 1) {
            row = rows[i];
            row.grams = finiteResult(row.kcal / row.kcalPerGram);

            steps.push(
                row.name + ' ' + format(energy) + ' × ' +
                format(row.pct) + ' ÷ 100 = ' + format(row.kcal) +
                ' kcal แล้วหารด้วย ' + row.kcalPerGram +
                ' ได้ประมาณ ' + format(row.grams) + ' กรัม/วัน'
            );
        }

        return {
            protein_g: rows[0].grams,
            fat_g: rows[1].grams,
            carb_g: rows[2].grams,
            rows: rows,
            warnings: warnings,
            steps: steps
        };
    };

    function calculateTdee(sex, age, weight, height, activity) {
        var a = positive(age, 'อายุ');
        var w = positive(weight, 'น้ำหนัก');
        var h = positive(height, 'ส่วนสูง');
        var factor = positive(activity, 'ตัวคูณกิจกรรม');
        var offset, bmr, tdee;

        if (sex !== 'male' && sex !== 'female') {
            throw new Error('เลือกเพศชายหรือหญิง');
        }

        // P4 ปิดงาน: ช่วงเดียวกับฟอร์ม TDEE หลัก (calc-core.js tdee) การ์ดสารอาหารจึงไม่คำนวณจากค่าที่ผิดช่วง
        if (a < 10 || a > 120) {
            throw new Error('ปรับข้อมูลในฟอร์ม TDEE ก่อน: อายุต้องอยู่ระหว่าง 10 ถึง 120 ปี');
        }
        if (w < 20 || w > 400) {
            throw new Error('ปรับข้อมูลในฟอร์ม TDEE ก่อน: น้ำหนักต้องอยู่ระหว่าง 20 ถึง 400 กิโลกรัม');
        }
        if (h < 100 || h > 250) {
            throw new Error('ปรับข้อมูลในฟอร์ม TDEE ก่อน: ส่วนสูงต้องอยู่ระหว่าง 100 ถึง 250 เซนติเมตร');
        }

        offset = sex === 'male' ? 5 : -161;
        bmr = finiteResult(10 * w + 6.25 * h - 5 * a + offset);

        if (bmr <= 0) {
            throw new Error('ค่า BMR ต้องมากกว่า 0 กรุณาตรวจสอบข้อมูล');
        }

        tdee = finiteResult(bmr * factor);

        return {
            bmr: bmr,
            tdee: tdee,
            steps: [
                'คำนวณ BMR = 10 × ' + format(w) +
                    ' + 6.25 × ' + format(h) +
                    ' − 5 × ' + format(a) +
                    (offset > 0 ? ' + 5' : ' − 161') +
                    ' = ' + format(bmr) + ' kcal/วัน',
                'คำนวณ TDEE = ' + format(bmr) +
                    ' × ' + format(factor) +
                    ' = ' + format(tdee) + ' kcal/วัน'
            ]
        };
    }

    function field(key, label, value, wide, isText) {
        return '<label class="field' + (wide ? ' wide-field' : '') + '">' +
            esc(label) +
            '<input data-x="' + esc(key) + '"' +
            (isText ? ' type="text"' : ' inputmode="decimal"') +
            ' value="' + esc(value) + '"></label>';
    }

    function selectField(key, label, options, selected, wide) {
        var html = '<label class="field' +
            (wide ? ' wide-field' : '') + '">' +
            esc(label) + '<select class="select" data-x="' +
            esc(key) + '">';
        var i, option;

        for (i = 0; i < options.length; i += 1) {
            option = options[i];

            html += '<option value="' + esc(option.value) + '"' +
                (String(option.value) === String(selected) ?
                    ' selected' : '') +
                '>' + esc(option.label) + '</option>';
        }

        return html + '</select></label>';
    }

    function card(name, title, fields, buttonText) {
        var form = document.createElement('form');

        form.className = 'tool-card';
        form.setAttribute('data-p4c', name);
        form.setAttribute('novalidate', '');

        form.innerHTML =
            '<h2>' + esc(title) + '</h2>' +
            '<div class="form-grid two">' + fields + '</div>' +
            '<button class="button primary" type="submit">' +
            esc(buttonText || 'คำนวณ') + '</button>' +
            '<div class="result" data-p4c-out hidden></div>';

        return form;
    }

    function insertAfter(anchor, node) {
        anchor.parentNode.insertBefore(node, anchor.nextSibling);
    }

    function input(form, key) {
        return form.querySelector('[data-x="' + key + '"]');
    }

    function read(form, key, name) {
        return num(input(form, key).value, name);
    }

    function output(form) {
        return form.querySelector('[data-p4c-out]');
    }

    function resultHTML(main, steps) {
        var html = '<strong>' + esc(main) + '</strong>' +
            '<ol class="steps">';
        var i;

        for (i = 0; i < steps.length; i += 1) {
            html += '<li>' + esc(steps[i]) + '</li>';
        }

        return html + '</ol>';
    }

    function errorHTML(error) {
        return '<strong class="calc-error">' + esc('คำนวณไม่ได้') + '</strong>' +
            '<p>' + esc(error && error.message ?
                error.message : 'กรุณาตรวจสอบข้อมูล') + '</p>';
    }

    function showResult(out, main, steps) {
        out.innerHTML = resultHTML(main, steps);
        out.hidden = false;
    }

    function showError(out, error) {
        out.innerHTML = errorHTML(error);
        out.hidden = false;
    }

    function bindCalculation(form, calculate) {
        function run() {
            try {
                calculate();
            } catch (error) {
                showError(output(form), error);
            }
        }

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            run();
        });

        return run;
    }

    function parentSection(node) {
        while (node && node.nodeType === 1) {
            if (node.tagName.toLowerCase() === 'section') {
                return node;
            }

            node = node.parentNode;
        }

        return null;
    }

    function trigValue(exact, decimal) {
        if (decimal === null) {
            return 'ไม่นิยาม';
        }

        return exact !== null ? exact : format(decimal);
    }

    function svgElement(tag, attrs, text) {
        var node = document.createElementNS(
            'http://www.w3.org/2000/svg',
            tag
        );
        var key;

        for (key in attrs) {
            if (Object.prototype.hasOwnProperty.call(attrs, key)) {
                node.setAttribute(key, String(attrs[key]));
            }
        }

        if (typeof text !== 'undefined') {
            node.textContent = text;
        }

        return node;
    }

    function createCircle() {
        var svg = svgElement('svg', {
            viewBox: '-1.3 -1.3 2.6 2.6',
            width: '100%',
            role: 'img',
            'aria-label': 'วงกลมหนึ่งหน่วยแสดงมุม ค่าไซน์ และค่าโคไซน์',
            preserveAspectRatio: 'xMidYMid meet'
        });
        var radius, horizontal, vertical, point, theta, arc;

        svg.style.display = 'block';
        svg.style.maxWidth = '320px';
        svg.style.height = 'auto';
        svg.style.margin = '0 auto';
        svg.style.touchAction = 'none';
        svg.style.cursor = 'crosshair';
        svg.style.userSelect = 'none';

        function add(tag, attrs, text) {
            var node = svgElement(tag, attrs, text);
            svg.appendChild(node);
            return node;
        }

        function line(x1, y1, x2, y2, stroke, width) {
            return add('line', {
                x1: x1,
                y1: y1,
                x2: x2,
                y2: y2,
                stroke: stroke,
                'stroke-width': width,
                'stroke-linecap': 'round'
            });
        }

        function label(x, y, text, color) {
            return add('text', {
                x: x,
                y: y,
                fill: color || 'currentColor',
                'font-size': 0.115,
                'text-anchor': 'middle',
                'dominant-baseline': 'middle'
            }, text);
        }

        function setLine(node, x1, y1, x2, y2) {
            node.setAttribute('x1', x1);
            node.setAttribute('y1', y1);
            node.setAttribute('x2', x2);
            node.setAttribute('y2', y2);
        }

        add('rect', {
            x: -1.3,
            y: -1.3,
            width: 2.6,
            height: 2.6,
            fill: 'transparent'
        });

        line(-1.18, 0, 1.18, 0, 'currentColor', 0.009);
        line(0, -1.18, 0, 1.18, 'currentColor', 0.009);

        add('circle', {
            cx: 0,
            cy: 0,
            r: 1,
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': 0.013
        });

        label(1.21, 0.1, 'x');
        label(0.1, -1.2, 'y');
        label(1, 0.11, '1');
        label(-1, 0.11, '−1');
        label(-0.1, -1, '1');
        label(-0.12, 1, '−1');

        horizontal = line(0, 0, 0, 0, '#2563eb', 0.035);
        vertical = line(0, 0, 0, 0, '#dc2626', 0.035);
        radius = line(0, 0, 0, 0, 'currentColor', 0.017);

        arc = add('path', {
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': 0.012
        });

        theta = label(0.36, -0.08, 'θ');

        add('circle', {
            cx: 0,
            cy: 0,
            r: 0.025,
            fill: 'currentColor'
        });

        point = add('circle', {
            cx: 1,
            cy: 0,
            r: 0.045,
            fill: '#7c3aed',
            stroke: 'currentColor',
            'stroke-width': 0.008
        });

        function draw(result) {
            var x = result.cos;
            var y = -result.sin;
            var angle = result.deg * Math.PI / 180;
            var half = angle / 2;
            var arcRadius = 0.23;

            setLine(horizontal, 0, 0, x, 0);
            setLine(vertical, x, 0, x, y);
            setLine(radius, 0, 0, x, y);

            point.setAttribute('cx', x);
            point.setAttribute('cy', y);

            if (result.deg === 0) {
                arc.setAttribute('d', '');
            } else {
                arc.setAttribute(
                    'd',
                    'M ' + arcRadius + ' 0 A ' +
                    arcRadius + ' ' + arcRadius + ' 0 ' +
                    (result.deg > 180 ? '1' : '0') +
                    ' 0 ' + (arcRadius * x) + ' ' + (arcRadius * y)
                );
            }

            theta.setAttribute('x', 0.36 * Math.cos(half));
            theta.setAttribute(
                'y',
                result.deg === 0 ? -0.09 : -0.36 * Math.sin(half)
            );

            svg.setAttribute(
                'aria-label',
                'วงกลมหนึ่งหน่วย มุม ' + format(result.deg) +
                ' องศา โคไซน์ ' + format(result.cos) +
                ' ไซน์ ' + format(result.sin)
            );
        }

        return {
            svg: svg,
            draw: draw
        };
    }

    function circleCoordinates(svg, event) {
        var matrix, point, transformed, bounds, size;

        if (svg.createSVGPoint && svg.getScreenCTM) {
            try {
                matrix = svg.getScreenCTM();

                if (matrix && matrix.inverse) {
                    point = svg.createSVGPoint();
                    point.x = event.clientX;
                    point.y = event.clientY;
                    transformed = point.matrixTransform(matrix.inverse());

                    return {
                        x: transformed.x,
                        y: transformed.y
                    };
                }
            } catch (ignore) {
                matrix = null;
            }
        }

        bounds = svg.getBoundingClientRect();
        size = Math.min(bounds.width, bounds.height);

        if (!size) {
            return null;
        }

        return {
            x: (event.clientX - bounds.left - bounds.width / 2) * 2.6 / size,
            y: (event.clientY - bounds.top - bounds.height / 2) * 2.6 / size
        };
    }

    function initTrig() {
        var anchor = parentSection(document.querySelector('[data-trig-tool]'));
        var angles = [
            0, 30, 45, 60, 90, 120, 135, 150,
            180, 210, 225, 240, 270, 300, 315, 330
        ];
        var fields, form, circle, degInput, buttons, run;
        var activePointer = null;
        var i;

        if (!anchor || document.querySelector('[data-p4c="unitCircle"]')) {
            return;
        }

        fields = field('deg', 'มุม (องศา)', 30, true) +
            '<div class="field wide-field" data-circle-view></div>' +
            '<div class="field wide-field" data-angle-buttons>';

        for (i = 0; i < angles.length; i += 1) {
            fields += '<button type="button" class="button chip" ' +
                'data-angle="' + esc(angles[i]) + '">' +
                esc(angles[i] + '°') + '</button>';
        }

        fields += '</div>';

        form = card('unitCircle', 'วงกลมหนึ่งหน่วย', fields);
        insertAfter(anchor, form);

        circle = createCircle();
        form.querySelector('[data-circle-view]').appendChild(circle.svg);
        degInput = input(form, 'deg');
        buttons = form.querySelectorAll('[data-angle]');

        run = bindCalculation(form, function () {
            var result = api.unitCircle(read(form, 'deg', 'มุม'));
            var main, j;

            circle.draw(result);

            main = 'θ = ' + format(result.deg) + '°' +
                (result.deg % 15 === 0 ? ' = ' : ' ≈ ') +
                result.radText + ' เรเดียน' +
                ' · sin θ = ' + trigValue(result.exact.sin, result.sin) +
                ' · cos θ = ' + trigValue(result.exact.cos, result.cos) +
                ' · tan θ ' + (result.tan === null ?
                    'ไม่นิยาม' : '= ' + trigValue(result.exact.tan, result.tan));

            showResult(output(form), main, result.steps);

            for (j = 0; j < buttons.length; j += 1) {
                buttons[j].setAttribute(
                    'aria-pressed',
                    Number(buttons[j].getAttribute('data-angle')) === result.deg ?
                        'true' : 'false'
                );
            }
        });

        function setAngle(value) {
            degInput.value = String(value);
            run();
        }

        // P4 ปิดงาน: พิมพ์มุมแล้วรูปวงกลม aria-label และตัวเลขขยับทันที (ระหว่างพิมพ์ค่าที่ยังไม่ครบ เช่น "-" หรือว่าง ไม่ขึ้นข้อความผิดพลาด)
        degInput.addEventListener('input', function () {
            if (/^\s*[-+−]?(\d+([.,]\d*)?|[.,]\d+)\s*$/.test(degInput.value)) {
                run();
            }
        });

        function setFromPointer(event) {
            var point = circleCoordinates(circle.svg, event);
            var angle, nearest;

            if (!point || (point.x === 0 && point.y === 0)) {
                return;
            }

            angle = Math.atan2(-point.y, point.x) * 180 / Math.PI;

            if (angle < 0) {
                angle += 360;
            }

            nearest = Math.round(angle / 15) * 15;

            if (Math.abs(angle - nearest) <= 3 + 1e-10) {
                angle = nearest % 360;
            } else {
                angle = Number(angle.toPrecision(6)) % 360;
            }

            setAngle(angle);
        }

        function endPointer(event) {
            if (activePointer !== event.pointerId) {
                return;
            }

            activePointer = null;

            if (circle.svg.releasePointerCapture) {
                try {
                    circle.svg.releasePointerCapture(event.pointerId);
                } catch (ignore) {
                    return;
                }
            }
        }

        for (i = 0; i < buttons.length; i += 1) {
            buttons[i].addEventListener('click', function () {
                setAngle(Number(this.getAttribute('data-angle')));
            });
        }

        degInput.addEventListener('change', run);

        circle.svg.addEventListener('pointerdown', function (event) {
            if (activePointer !== null ||
                    (event.pointerType === 'mouse' && event.button !== 0)) {
                return;
            }

            event.preventDefault();
            activePointer = event.pointerId;

            if (circle.svg.setPointerCapture) {
                try {
                    circle.svg.setPointerCapture(event.pointerId);
                } catch (ignore) {
                    activePointer = event.pointerId;
                }
            }

            setFromPointer(event);
        });

        document.addEventListener('pointermove', function (event) {
            if (activePointer === null || activePointer !== event.pointerId) {
                return;
            }

            if (event.pointerType === 'mouse' && event.buttons === 0) {
                endPointer(event);
                return;
            }

            event.preventDefault();
            setFromPointer(event);
        });

        document.addEventListener('pointerup', endPointer);
        document.addEventListener('pointercancel', endPointer);

        circle.svg.addEventListener('lostpointercapture', function (event) {
            if (activePointer === event.pointerId) {
                activePointer = null;
            }
        });

        run();
    }

    function initInch() {
        var anchor = document.querySelector('form[data-inch-form]');
        var resolutions = [2, 4, 8, 16, 32];
        var options = [];
        var fields, form, run, i;

        if (!anchor || document.querySelector('[data-p4c="inchFraction"]')) {
            return;
        }

        for (i = 0; i < resolutions.length; i += 1) {
            options.push({
                value: resolutions[i],
                label: '1/' + resolutions[i] + ' นิ้ว'
            });
        }

        fields =
            '<h3 class="wide-field">' +
            esc('เซนติเมตร → นิ้วแบบเศษส่วน') + '</h3>' +
            field('cm', 'เซนติเมตร', '14.6') +
            selectField('denom', 'ความละเอียด', options, 16) +
            '<h3 class="wide-field">' +
            esc('นิ้วแบบเศษส่วน → เซนติเมตร') + '</h3>' +
            field('fraction', 'นิ้วแบบเศษส่วน', '5 3/4', true, true);

        form = card(
            'inchFraction',
            'เซนติเมตรเป็นนิ้วแบบเศษส่วน',
            fields
        );

        insertAfter(anchor, form);

        run = bindCalculation(form, function () {
            var out = output(form);
            var html, forward, reverse;

            html = '<h3>' + esc('เซนติเมตร → นิ้วแบบเศษส่วน') + '</h3>';

            try {
                forward = api.inchFraction(
                    read(form, 'cm', 'ความยาวเซนติเมตร'),
                    read(form, 'denom', 'ความละเอียด')
                );

                html += resultHTML(
                    forward.text + ' · คลาดเคลื่อนประมาณ ' +
                    format(forward.error) + ' นิ้ว',
                    forward.steps
                );
            } catch (error) {
                html += errorHTML(error);
            }

            html += '<h3>' + esc('นิ้วแบบเศษส่วน → เซนติเมตร') + '</h3>';

            try {
                reverse = api.fractionToCm(input(form, 'fraction').value);

                html += resultHTML(
                    format(reverse.cm) + ' เซนติเมตร',
                    reverse.steps
                );
            } catch (error) {
                html += errorHTML(error);
            }

            out.innerHTML = html;
            out.hidden = false;
        });

        input(form, 'denom').addEventListener('change', run);
        run();
    }

    function submitMainForm(form) {
        var event;

        if (typeof form.requestSubmit === 'function') {
            form.requestSubmit();
            return;
        }

        event = document.createEvent('Event');
        event.initEvent('submit', true, true);
        form.dispatchEvent(event);
    }

    function initTdee() {
        var main = document.querySelector('form[data-tool-form]');
        var imperialForm, macroForm, target, runMacros;
        var weight, height, sex, age, activity;
        var targetEdited = false;
        var initialEnergy = '';
        var initialError = null;

        if (!main ||
                document.querySelector('[data-p4c="imperial"]') ||
                document.querySelector('[data-p4c="macros"]')) {
            return;
        }

        weight = main.querySelector('input[data-tdee-w]');
        height = main.querySelector('input[data-tdee-h]');
        sex = main.querySelector('select[data-tdee-sex]');
        age = main.querySelector('input[data-tdee-age]');
        activity = main.querySelector('select[data-tdee-act]');

        function getTdee() {
            if (!weight || !height || !sex || !age || !activity) {
                throw new Error('ไม่พบช่องข้อมูลที่จำเป็นในฟอร์ม TDEE');
            }

            return calculateTdee(
                sex.value,
                age.value,
                weight.value,
                height.value,
                activity.value
            );
        }

        function energyText(value) {
            return String(Number(value.toPrecision(6)));
        }

        try {
            initialEnergy = energyText(getTdee().tdee);
        } catch (error) {
            initialError = error;
        }

        imperialForm = card(
            'imperial',
            'กรอกเป็นปอนด์และฟุต-นิ้ว',
            field('lb', 'น้ำหนัก (ปอนด์)', 154, true) +
            field('ft', 'ส่วนสูง (ฟุต)', 5) +
            field('inch', 'ส่วนสูง (นิ้ว)', 9),
            'แปลงแล้วคำนวณ TDEE'
        );

        macroForm = card(
            'macros',
            'แบ่งโปรตีน คาร์บ ไขมัน',
            field('kcal', 'พลังงานเป้าหมาย (kcal/วัน)', initialEnergy, true) +
            field('pPct', 'โปรตีน (%)', 15) +
            field('fPct', 'ไขมัน (%)', 30) +
            field('cPct', 'คาร์โบไฮเดรต (%)', 55) +
            '<p class="wide-field field-note">ช่วงที่แนะนำสำหรับผู้ใหญ่ตาม ' +
            '<a href="https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/202101/m_news/9457/176096/file_download/a72848fb8557732574f6afd877a0a0a3.pdf" rel="noopener" target="_blank">ปริมาณสารอาหารอ้างอิงที่ควรได้รับประจำวันสำหรับคนไทย พ.ศ. 2563 (กรมอนามัย)</a>' +
            ' คาร์โบไฮเดรตร้อยละ 45 ถึง 65 ไขมันร้อยละ 20 ถึง 35 โปรตีนร้อยละ 10 ถึง 15 ของพลังงาน ' +
            'ตัวเลขนี้ใช้วางแผนเบื้องต้น ผู้มีโรคประจำตัวควรปรึกษาแพทย์หรือนักกำหนดอาหาร</p>'
        );

        insertAfter(main, imperialForm);
        insertAfter(imperialForm, macroForm);

        target = input(macroForm, 'kcal');

        function markEdited() {
            targetEdited = true;
        }

        target.addEventListener('input', markEdited);
        target.addEventListener('change', markEdited);

        function convertImperial(apply) {
            var result = api.imperial(
                read(imperialForm, 'lb', 'น้ำหนักปอนด์'),
                read(imperialForm, 'ft', 'ส่วนสูงฟุต'),
                read(imperialForm, 'inch', 'ส่วนสูงนิ้ว')
            );
            var steps = result.steps.slice();

            if (apply) {
                if (!weight || !height) {
                    throw new Error('ไม่พบช่องน้ำหนักหรือส่วนสูงในฟอร์ม TDEE');
                }

                weight.value = result.kg.toFixed(1);
                height.value = result.cm.toFixed(1);

                steps.push(
                    'กรอกน้ำหนัก ' + result.kg.toFixed(1) +
                    ' กิโลกรัม และส่วนสูง ' + result.cm.toFixed(1) +
                    ' เซนติเมตรลงในฟอร์ม TDEE'
                );

                submitMainForm(main);
            }

            showResult(
                output(imperialForm),
                format(result.kg) + ' กิโลกรัม · ' +
                format(result.cm) + ' เซนติเมตร',
                steps
            );
        }

        bindCalculation(imperialForm, function () {
            convertImperial(true);
        });

        runMacros = bindCalculation(macroForm, function () {
            var base = getTdee();
            var result = api.macros(
                read(macroForm, 'kcal', 'พลังงานเป้าหมาย'),
                base.bmr,
                read(macroForm, 'pPct', 'ร้อยละโปรตีน'),
                read(macroForm, 'fPct', 'ร้อยละไขมัน'),
                read(macroForm, 'cPct', 'ร้อยละคาร์โบไฮเดรต')
            );

            showResult(
                output(macroForm),
                'โปรตีน ' + format(result.protein_g) +
                ' กรัม · ไขมัน ' + format(result.fat_g) +
                ' กรัม · คาร์โบไฮเดรต ' + format(result.carb_g) +
                ' กรัมต่อวัน',
                base.steps.concat(result.steps)
            );
            if (result.warnings.length) {
                output(macroForm).insertAdjacentHTML('beforeend', '<p class="field-note p4c-warn" role="status" data-macro-warn>คำเตือน: ' +
                    esc(result.warnings.join(' · ')) + ' อยู่นอกช่วงที่แนะนำตาม DRI ไทย 2563 ของกรมอนามัย ปรึกษานักกำหนดอาหารก่อนใช้สัดส่วนนี้ระยะยาว</p>');
            }
        });

        main.addEventListener('submit', function () {
            var base;

            try {
                base = getTdee();

                if (!targetEdited) {
                    target.value = energyText(base.tdee);
                }

                runMacros();
            } catch (error) {
                showError(output(macroForm), error);
            }
        });

        try {
            convertImperial(false);
        } catch (error) {
            showError(output(imperialForm), error);
        }

        if (initialError) {
            showError(output(macroForm), initialError);
        } else {
            runMacros();
        }
    }

    function storageRead(key) {
        try {
            return root.localStorage.getItem(key);
        } catch (ignore) {
            return null;
        }
    }

    function storageWrite(key, value) {
        try {
            root.localStorage.setItem(key, value);
        } catch (ignore) {
            return;
        }
    }

    function toolbarButton(text) {
        var button = document.createElement('button');

        button.type = 'button';
        button.className = 'button chip';
        button.textContent = text;

        return button;
    }

    function initBasic() {
        var form = document.querySelector('form[data-tool-form]');
        var html = document.documentElement;
        var toolbar, fullscreenButton, fontButton, themeButton;
        var savedFont, savedTheme, fontSize, dark;
        var fullscreenSupported;

        if (!form || document.querySelector('.p4c-toolbar')) {
            return;
        }

        toolbar = document.createElement('div');
        toolbar.className = 'p4c-toolbar';
        toolbar.setAttribute('role', 'toolbar');
        toolbar.setAttribute('aria-label', 'ตั้งค่าการแสดงผล');

        fullscreenButton = toolbarButton('เต็มจอ');
        fontButton = toolbarButton('ตัวอักษร A+');
        themeButton = toolbarButton('ธีมมืด');

        toolbar.appendChild(fullscreenButton);
        toolbar.appendChild(fontButton);
        toolbar.appendChild(themeButton);

        form.parentNode.insertBefore(toolbar, form);

        savedFont = storageRead('kidlek-font');
        savedTheme = storageRead('kidlek-theme');

        fontSize = savedFont === '115' ? 115 :
            (savedFont === '130' ? 130 : 100);

        // 16 Dec 2026: ยังไม่เคยกดเลือกธีม = ตามธีมเครื่องเหมือนหน้าอื่น (เดิมบังคับ data-theme=light ทำให้หน้าแรกสว่างทั้งที่เครื่องเป็นโหมดมืด)
        var followSystem = savedTheme !== 'dark' && savedTheme !== 'light';
        dark = savedTheme === 'dark' ||
            (followSystem && (html.getAttribute('data-theme') === 'dark' ||
                !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)));

        function applyFont() {
            html.classList.remove('p4c-font-115');
            html.classList.remove('p4c-font-130');

            if (fontSize === 115 || fontSize === 130) {
                html.classList.add('p4c-font-' + fontSize);
            }

            fontButton.textContent = 'ตัวอักษร A+ (' + fontSize + '%)';
        }

        function applyTheme() {
            if (followSystem) {
                html.removeAttribute('data-theme');
            } else if (dark) {
                html.setAttribute('data-theme', 'dark');
            } else {
                html.setAttribute('data-theme', 'light');
            }

            themeButton.setAttribute('aria-pressed', dark ? 'true' : 'false');
        }

        function updateFullscreen() {
            var active = !!document.fullscreenElement;

            fullscreenButton.textContent = active ?
                'ออกจากเต็มจอ' : 'เต็มจอ';

            fullscreenButton.setAttribute(
                'aria-pressed',
                active ? 'true' : 'false'
            );
        }

        fontButton.addEventListener('click', function () {
            fontSize = fontSize === 100 ? 115 :
                (fontSize === 115 ? 130 : 100);

            applyFont();
            storageWrite('kidlek-font', String(fontSize));
        });

        themeButton.addEventListener('click', function () {
            dark = !dark;
            followSystem = false;
            applyTheme();
            storageWrite('kidlek-theme', dark ? 'dark' : 'light');
        });

        fullscreenSupported =
            typeof form.requestFullscreen === 'function' &&
            typeof document.exitFullscreen === 'function' &&
            document.fullscreenEnabled !== false;

        fullscreenButton.hidden = !fullscreenSupported;

        if (fullscreenSupported) {
            fullscreenButton.addEventListener('click', function () {
                var request;

                try {
                    request = document.fullscreenElement ?
                        document.exitFullscreen() :
                        form.requestFullscreen();

                    if (request && typeof request.then === 'function') {
                        request.then(updateFullscreen, updateFullscreen);
                    } else {
                        updateFullscreen();
                    }
                } catch (ignore) {
                    updateFullscreen();
                }
            });

            document.addEventListener('fullscreenchange', updateFullscreen);
            document.addEventListener('fullscreenerror', updateFullscreen);
            updateFullscreen();
        }

        applyFont();
        applyTheme();
    }

    function init() {
        var tool;

        if (!document.body) {
            return;
        }

        tool = document.body.getAttribute('data-tool');

        switch (tool) {
        case 'trig':
            initTrig();
            break;
        case 'inch':
            initInch();
            break;
        case 'tdee':
            initTdee();
            break;
        case 'basic':
            initBasic();
            break;
        }
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
        } else {
            init();
        }
    }

    if (typeof module === 'object' && module.exports) module.exports = api;
})();

/* P4 ข้อ 26: เลือกชนิดน้ำมันแล้วใส่ราคาวันนี้ (ราคาจาก API สนพ. ที่ดึงตอน build ใน window.OilData)
 * ไม่มีข้อมูล = ช่องกรอกราคาเองแบบเดิม · แสดงวันที่ของราคาเสมอ ห้ามแสดงราคาโดยไม่บอกวันที่ */
(function () {
  'use strict';
  if (typeof document === 'undefined' || document.body.getAttribute('data-tool') !== 'fuel') return;
  var D = window.OilData, price = document.querySelector('input[data-fuel-price]');
  if (!D || !D.prices || !D.prices.length || !D.date || !price) return;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var TH_MONTH = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  function thDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    return m && TH_MONTH[Number(m[2]) - 1] ? Number(m[3]) + ' ' + TH_MONTH[Number(m[2]) - 1] + ' ' + (Number(m[1]) + 543) : '';
  }
  var dateText = thDate(D.date);
  if (!dateText) return;
  /* checked = วันที่ดึง API สำเร็จครั้งล่าสุด (build อัตโนมัติทุกเช้า) ราคาที่ไม่เปลี่ยนหลายวันยังเป็นราคาปัจจุบันได้
     ถ้าดึงไม่ได้ checked จะไม่ขยับ แล้วคำเตือนข้อมูลเก่าจะขึ้นเองเมื่อเกิน 3 วัน */
  var checked = thDate(D.checked) ? D.checked : D.date;
  var age = Math.floor((Date.now() - new Date(checked + 'T00:00:00+07:00').getTime()) / 86400000);
  var opts = '<option value="">กรอกราคาเอง</option>' + D.prices.map(function (p, i) {
    return '<option value="' + i + '">' + esc(p.name) + ' ' + esc(p.price.toFixed(2)) + ' บาท</option>';
  }).join('');
  var label = document.createElement('label');
  label.className = 'field wide-field p4c-full';
  label.innerHTML = 'ชนิดน้ำมัน (ใส่ราคา ปตท. ให้อัตโนมัติ)<select class="select" data-fuel-grade>' + opts + '</select>' +
    '<span class="field-note" data-fuel-date>ราคาขายปลีก ปตท. ณ วันที่ ' + esc(dateText) +
    (checked !== D.date ? ' (ตรวจกับ สนพ. ล่าสุดวันที่ ' + esc(thDate(checked)) + ')' : '') +
    (age > 3 ? ' (ข้อมูลนี้เก่า ' + age + ' วัน ราคาวันนี้อาจต่างไป กรอกราคาจริงแทนได้)' : '') +
    ' ที่มา <a href="' + esc(D.source && D.source.url || 'https://www.eppo.go.th/') + '" rel="noopener" target="_blank">' + esc(D.source && D.source.name || 'สำนักงานนโยบายและแผนพลังงาน') + '</a> ราคาแต่ละปั๊มและพื้นที่อาจต่างกัน</span>';
  var priceLabel = price.closest('label');
  priceLabel.parentNode.insertBefore(label, priceLabel);
  var sel = label.querySelector('select');
  sel.addEventListener('change', function () {
    if (sel.value === '') return;
    price.value = D.prices[Number(sel.value)].price.toFixed(2);
    var form = price.form;
    if (form) form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  });
  price.addEventListener('input', function () { sel.value = ''; });
})();
