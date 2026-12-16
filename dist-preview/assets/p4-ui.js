(function () {
    'use strict';

    var chem = window.P4Chem;
    var lin = window.P4Lin;
    var phys = window.P4Phys;
    var sci = window.SciTools;

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function trim(value) {
        return String(value == null ? '' : value)
            .replace(/^\s+|\s+$/g, '');
    }

    function num(text, name) {
        var s = trim(text).replace(/\u2212/g, '-').replace(/,/g, '');
        var n;

        s = trim(s);

        if (!s || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        n = Number(s);

        if (!isFinite(n)) {
            throw new Error('กรอก' + name + ' เป็นตัวเลข');
        }

        return n;
    }

    function requireMethod(lib, method) {
        if (!lib || typeof lib[method] !== 'function') {
            throw new Error('ไม่พบฟังก์ชัน ' + method);
        }

        return lib;
    }

    function constant(lib, name) {
        if (!lib || typeof lib[name] !== 'number' || !isFinite(lib[name])) {
            throw new Error('ไม่พบค่าคงที่ ' + name);
        }

        return lib[name];
    }

    function has(obj, key) {
        return Object.prototype.hasOwnProperty.call(obj, key);
    }

    function available(value) {
        return value !== undefined && value !== null && value !== '';
    }

    function format(value) {
        var parts = [];
        var i;
        var key;

        if (!available(value)) {
            return '—';
        }

        if (Array.isArray(value)) {
            for (i = 0; i < value.length; i += 1) {
                parts.push(format(value[i]));
            }

            return parts.join(' หรือ ');
        }

        if (typeof value === 'object') {
            if (has(value, 'n') && has(value, 'd')) {
                return String(requireMethod(lin, 'fracText').fracText(value));
            }

            for (key in value) {
                if (has(value, key)) {
                    parts.push(key + ' = ' + format(value[key]));
                }
            }

            return parts.join(', ');
        }

        if (typeof value === 'number' && isFinite(value)) {
            return numText(value);
        }

        return String(value);
    }

    // ตัวเลขแสดงผล: เลขนัยสำคัญ 6 ตัว ค่าที่ใหญ่หรือเล็กมากเขียนเป็น a × 10ⁿ
    function numText(v) {
        var SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
        var a = Math.abs(v), m, e;
        if (v === 0) return '0';
        if (a >= 1e9 || a < 1e-4) {
            m = v.toExponential(5).split('e');
            e = String(Number(m[1])).replace(/[-0-9]/g, function (c) { return SUP[c]; });
            return String(Number(m[0])).replace('-', '−') + ' × 10' + e;
        }
        return String(Number(v.toPrecision(6))).replace('-', '−');
    }

    function field(key, title, value, mode, wide) {
        return '<label class="field' + (wide ? ' wide-field' : '') + '">' +
            esc(title) +
            '<input data-x="' + esc(key) + '" inputmode="' +
            esc(mode || 'decimal') + '" value="' +
            esc(value) + '"></label>';
    }

    function select(key, title, options, selected) {
        var html = '<label class="field">' + esc(title) +
            '<select class="select" data-x="' + esc(key) + '">';
        var i;

        for (i = 0; i < options.length; i += 1) {
            html += '<option value="' + esc(options[i][0]) + '"' +
                (String(options[i][0]) === String(selected) ? ' selected' : '') +
                '>' + esc(options[i][1]) + '</option>';
        }

        return html + '</select></label>';
    }

    function chips(key, examples) {
        var html = '<div class="wide-field">';
        var i;

        for (i = 0; i < examples.length; i += 1) {
            html += '<button class="button chip" type="button" data-p4-chip="' +
                esc(key) + '" data-p4-value="' + esc(examples[i]) + '">' +
                esc(examples[i]) + '</button>';
        }

        return html + '</div>';
    }

    function formHTML(name, title, content) {
        return '<form class="tool-card" data-p4-form="' + esc(name) +
            '" novalidate><h2>' + esc(title) +
            '</h2><div class="form-grid two">' + content +
            '</div><button class="button primary" type="submit">คำนวณ</button>' +
            '<div class="result" data-p4-out hidden></div></form>';
    }

    function input(form, key) {
        return form.querySelector('[data-x="' + key + '"]');
    }

    function read(form, key) {
        return input(form, key).value;
    }

    function number(form, key, title) {
        return num(read(form, key), title || key);
    }

    function hidden(element, state) {
        if (state) {
            element.setAttribute('hidden', '');
        } else {
            element.removeAttribute('hidden');
        }
    }

    function show(form, key, visible) {
        hidden(input(form, key).parentNode, !visible);
    }

    function rename(form, key, title) {
        var label = input(form, key).parentNode;

        if (label.firstChild && label.firstChild.nodeType === 3) {
            label.firstChild.nodeValue = title;
        } else {
            label.insertBefore(document.createTextNode(title), label.firstChild);
        }
    }

    function clear(form) {
        var out = form.querySelector('[data-p4-out]');

        out.innerHTML = '';
        hidden(out, true);
    }

    function steps(items) {
        var html = '<ol class="steps">';
        var list = Array.isArray(items) ? items : (available(items) ? [items] : []);
        var i;

        for (i = 0; i < list.length; i += 1) {
            html += '<li>' + esc(format(list[i])) + '</li>';
        }

        return html + '</ol>';
    }

    function result(title, body, items) {
        return '<strong>' + esc(title) + '</strong>' +
            (body || '') + steps(items);
    }

    function table(headers, rows, className) {
        var html = '<div class="table-wrap"><table' +
            (className ? ' class="' + esc(className) + '"' : '') + '>';
        var i;
        var j;

        if (headers && headers.length) {
            html += '<thead><tr>';

            for (i = 0; i < headers.length; i += 1) {
                html += '<th scope="col">' + esc(headers[i]) + '</th>';
            }

            html += '</tr></thead>';
        }

        html += '<tbody>';

        for (i = 0; i < rows.length; i += 1) {
            html += '<tr>';

            for (j = 0; j < rows[i].length; j += 1) {
                html += '<td>' + esc(format(rows[i][j])) + '</td>';
            }

            html += '</tr>';
        }

        return html + '</tbody></table></div>';
    }

    function submit(form) {
        var event = document.createEvent('Event');

        event.initEvent('submit', true, true);
        form.dispatchEvent(event);
    }

    function bind(form, calculate, update) {
        var out = form.querySelector('[data-p4-out]');
        var buttons = form.querySelectorAll('[data-p4-chip]');
        var i;

        function fail(error) {
            var message = error && error.message ? error.message : String(error);

            out.innerHTML = '<strong class="calc-error">คำนวณไม่ได้</strong><p>' +
                esc(message.replace(/\.+\s*$/, '')) + '</p>';
            hidden(out, false);
        }

        function refresh(target) {
            clear(form);

            if (update) {
                try {
                    update(form, target);
                } catch (error) {
                    fail(error);
                }
            }
        }

        form.addEventListener('submit', function (event) {
            event.preventDefault();

            try {
                out.innerHTML = calculate(form);
                hidden(out, false);
            } catch (error) {
                fail(error);
            }
        });

        form.addEventListener('change', function (event) {
            if (event.target.tagName.toLowerCase() === 'select') {
                refresh(event.target);
            } else {
                clear(form);
            }
        });

        form.addEventListener('input', function () {
            clear(form);
        });

        for (i = 0; i < buttons.length; i += 1) {
            buttons[i].addEventListener('click', function () {
                input(form, this.getAttribute('data-p4-chip')).value =
                    this.getAttribute('data-p4-value');
                submit(form);
            });
        }

        refresh(null);
        submit(form);
    }

    function mount(container, name, title, content, calculate, update) {
        var wrapper = document.createElement('div');
        var form;

        wrapper.innerHTML = formHTML(name, title, content);
        form = wrapper.firstChild;
        container.appendChild(form);
        bind(form, calculate, update);

        return form;
    }

    function molar() {
        var anchor = document.querySelector('[data-p2b-emp]') ||
            document.querySelector('form.sci-form');
        var wrapper;
        var form;

        if (!anchor || !anchor.parentNode ||
                document.querySelector('[data-p4-form="oxidation"]')) {
            return;
        }

        wrapper = document.createElement('div');
        wrapper.innerHTML = formHTML(
            'oxidation',
            'หาเลขออกซิเดชัน',
            field('formula', 'สูตรหรือไอออน', 'KMnO4', 'text', true) +
            chips('formula', [
                'KMnO4',
                'SO4^2-',
                'H2O2',
                'NaH',
                'Fe3O4',
                'Cr2O7^2-'
            ])
        );

        form = wrapper.firstChild;
        anchor.parentNode.insertBefore(form, anchor.nextSibling);

        bind(form, function (f) {
            var species = requireMethod(chem, 'parseSpecies')
                .parseSpecies(trim(read(f, 'formula')));
            var data = requireMethod(chem, 'oxidationStates')
                .oxidationStates(
                    species.formula,
                    species.charge,
                    requireMethod(sci, 'countAtoms').countAtoms
                );
            var rows = [];
            var i;
            var state;

            for (i = 0; i < data.states.length; i += 1) {
                state = data.states[i];
                rows.push([state.symbol, state.count, state.text]);
            }

            return result(
                'เลขออกซิเดชัน',
                table(['ธาตุ', 'จำนวนอะตอม', 'เลขออกซิเดชัน'], rows),
                data.steps
            );
        });
    }

    function vector(container) {
        var axes = ['x', 'y', 'z'];
        var a = [1, 2, 3];
        var b = [4, '\u22125', 6];
        var content = select('dim', 'มิติ', [
            ['2', '2D'],
            ['3', '3D']
        ], '3') + select('op', 'การคำนวณ', [
            ['add', 'บวก'],
            ['sub', 'ลบ'],
            ['dot', 'ผลคูณจุด'],
            ['cross', 'ผลคูณไขว้'],
            ['mag', 'ขนาดของ A'],
            ['angle', 'มุมระหว่าง A กับ B']
        ], 'add');
        var i;

        for (i = 0; i < axes.length; i += 1) {
            content += field('a' + axes[i], 'A (' + axes[i] + ')', a[i]) +
                field('b' + axes[i], 'B (' + axes[i] + ')', b[i]);
        }

        mount(container, 'vector', 'คำนวณเวกเตอร์', content, function (f) {
            var dim = Number(read(f, 'dim'));
            var op = read(f, 'op');
            var va = [];
            var vb = [];
            var j;
            var data;
            var answer;

            for (j = 0; j < dim; j += 1) {
                va.push(number(f, 'a' + axes[j], 'A (' + axes[j] + ')'));

                if (op !== 'mag') {
                    vb.push(number(f, 'b' + axes[j], 'B (' + axes[j] + ')'));
                }
            }

            data = requireMethod(lin, 'vecOp').vecOp(op, va, vb);

            if (available(data.text)) {
                answer = data.text;
            } else if (Array.isArray(data.value)) {
                answer = '(' + data.value.join(', ') + ')';
            } else {
                answer = format(data.value);
            }

            return result(answer, '', data.steps);
        }, function (f) {
            var three = read(f, 'dim') === '3';
            var useB = read(f, 'op') !== 'mag';

            show(f, 'az', three);
            show(f, 'bx', useB);
            show(f, 'by', useB);
            show(f, 'bz', useB && three);
        });
    }

    function matrix(container) {
        var sizes = [['1', '1'], ['2', '2'], ['3', '3']];
        var defaults = {
            A: [[1, 2], [3, 4]],
            B: [[5, 6], [7, 8]]
        };
        var content = select('op', 'การคำนวณ', [
            ['add', 'A + B'],
            ['sub', 'A − B'],
            ['mul', 'A × B'],
            ['det', 'det A'],
            ['inv', 'A⁻¹'],
            ['transpose', 'Aᵀ']
        ], 'add') +
            '<div class="wide-field"></div>' +
            select('Ar', 'จำนวนแถว A', sizes, '2') +
            select('Ac', 'จำนวนหลัก A', sizes, '2') +
            '<div class="wide-field" data-p4-matrix="A"></div>' +
            select('Br', 'จำนวนแถว B', sizes, '2') +
            select('Bc', 'จำนวนหลัก B', sizes, '2') +
            '<div class="wide-field" data-p4-matrix="B"></div>';

        function box(f, name) {
            return f.querySelector('[data-p4-matrix="' + name + '"]');
        }

        function cellKey(name, row, col) {
            return name + '_' + row + '_' + col;
        }

        function build(f, name) {
            var target = box(f, name);
            var rows = Number(read(f, name + 'r'));
            var cols = Number(read(f, name + 'c'));
            var html = '<div class="table-wrap"><table class="mat">' +
                '<caption>เมทริกซ์ ' + esc(name) + '</caption><tbody>';
            var i;
            var j;
            var key;
            var old;
            var value;

            for (i = 0; i < rows; i += 1) {
                html += '<tr>';

                for (j = 0; j < cols; j += 1) {
                    key = cellKey(name, i, j);
                    old = input(f, key);

                    if (old) {
                        value = old.value;
                    } else if (defaults[name][i] &&
                            available(defaults[name][i][j])) {
                        value = defaults[name][i][j];
                    } else {
                        value = 0;
                    }

                    html += '<td><input class="sys-in" data-x="' +
                        esc(key) + '" inputmode="text" aria-label="' +
                        esc(name + ' แถว ' + (i + 1) + ' หลัก ' + (j + 1)) +
                        '" value="' + esc(value) + '"></td>';
                }

                html += '</tr>';
            }

            target.innerHTML = html + '</tbody></table></div>';
        }

        function readMatrix(f, name) {
            var rows = Number(read(f, name + 'r'));
            var cols = Number(read(f, name + 'c'));
            var values = [];
            var i;
            var j;
            var row;

            requireMethod(lin, 'parseEntry');

            for (i = 0; i < rows; i += 1) {
                row = [];

                for (j = 0; j < cols; j += 1) {
                    row.push(lin.parseEntry(
                        trim(read(f, cellKey(name, i, j)))
                    ));
                }

                values.push(row);
            }

            return values;
        }

        function needsB(op) {
            return op === 'add' || op === 'sub' || op === 'mul';
        }

        mount(container, 'matrix', 'คำนวณเมทริกซ์', content, function (f) {
            var op = read(f, 'op');
            var a = readMatrix(f, 'A');
            var b = needsB(op) ? readMatrix(f, 'B') : undefined;
            var data = requireMethod(lin, 'matOp').matOp(op, a, b);
            var values = data.value;
            var rows = [];
            var row;
            var i;
            var j;

            if (Array.isArray(values)) {
                for (i = 0; i < values.length; i += 1) {
                    row = [];

                    for (j = 0; j < values[i].length; j += 1) {
                        row.push(format(values[i][j]));
                    }

                    rows.push(row);
                }

                return result(
                    'ผลลัพธ์เมทริกซ์',
                    table([], rows, 'mat'),
                    data.steps
                );
            }

            return result(
                available(data.text) ? data.text : format(values),
                '',
                data.steps
            );
        }, function (f, target) {
            var key = target ? target.getAttribute('data-x') : '';
            var useB = needsB(read(f, 'op'));

            if (!target || key === 'Ar' || key === 'Ac') {
                build(f, 'A');
            }

            if (!target || key === 'Br' || key === 'Bc') {
                build(f, 'B');
            }

            show(f, 'Br', useB);
            show(f, 'Bc', useB);
            hidden(box(f, 'B'), !useB);
        });
    }

    function kinematics(container) {
        var keys = ['u', 'v', 'a', 's', 't'];
        var names = {
            u: 'ความเร็วต้น u (m/s)',
            v: 'ความเร็วปลาย v (m/s)',
            a: 'ความเร่ง a (m/s²)',
            s: 'การกระจัด s (m)',
            t: 'เวลา t (s)'
        };

        mount(
            container,
            'suvat',
            'การเคลื่อนที่แนวตรง',
            '<p class="wide-field">กรอกค่าที่รู้อย่างน้อย 3 ช่อง ถ้ากรอกเกิน เครื่องจะตรวจว่าค่าตรงกันไหม</p>' +
                field('u', names.u, 0) +
                field('v', names.v, '') +
                field('a', names.a, 2) +
                field('s', names.s, '') +
                field('t', names.t, 5),
            function (f) {
                var known = {};
                var count = 0;
                var rows = [];
                var data;
                var i;
                var key;
                var value;

                for (i = 0; i < keys.length; i += 1) {
                    key = keys[i];
                    value = trim(read(f, key));

                    if (value !== '') {
                        known[key] = num(value, names[key]);
                        count += 1;
                    }
                }

                if (count < 3) {
                    throw new Error('กรอกค่าที่รู้อย่างน้อย 3 ช่อง ตอนนี้กรอกไว้ ' + count + ' ช่อง');
                }

                data = requireMethod(phys, 'suvat').suvat(known);

                for (i = 0; i < keys.length; i += 1) {
                    key = keys[i];
                    value = available(data.values[key]) ?
                        data.values[key] : known[key];
                    rows.push([names[key], format(value)]);
                }

                return result(
                    'ผลการเคลื่อนที่',
                    table(['ปริมาณ', 'ค่า'], rows),
                    data.steps
                );
            }
        );

        mount(
            container,
            'freeFall',
            'ตกอิสระ',
            select('g', 'ความเร่งโน้มถ่วง g (m/s²)', [
                ['9.8', '9.8'],
                ['9.81', '9.81']
            ], '9.8') +
                select('mode', 'โหมด', [
                    ['h', 'รู้ความสูง'],
                    ['t', 'รู้เวลา']
                ], 'h') +
                field('value', 'ความสูง h (m)', '44.1'),
            function (f) {
                var mode = read(f, 'mode');
                var args = {g: number(f, 'g', 'ความเร่งโน้มถ่วง')};
                var data;

                args[mode] = number(
                    f,
                    'value',
                    mode === 'h' ? 'ความสูง' : 'เวลา'
                );

                data = requireMethod(phys, 'freeFall').freeFall(args);

                return result(
                    'ผลการตกอิสระ',
                    table(['ปริมาณ', 'ค่า'], [
                        ['ความสูง h (m)', data.h],
                        ['เวลา t (s)', data.t],
                        ['ความเร็ว v (m/s)', data.v]
                    ]),
                    data.steps
                );
            },
            function (f) {
                rename(
                    f,
                    'value',
                    read(f, 'mode') === 'h' ? 'ความสูง h (m)' : 'เวลา t (s)'
                );
            }
        );
    }

    function sequence(container) {
        mount(
            container,
            'sequence',
            'ลำดับและอนุกรม',
            select('type', 'ชนิดลำดับ', [
                ['arith', 'เลขคณิต'],
                ['geom', 'เรขาคณิต']
            ], 'geom') +
                field('a1', 'พจน์แรก a₁', 8) +
                field('dr', 'อัตราส่วนร่วม r', '0.5') +
                field('n', 'จำนวนพจน์ n', 4),
            function (f) {
                var type = read(f, 'type');
                var args = {
                    type: type,
                    a1: number(f, 'a1', 'พจน์แรก'),
                    n: number(f, 'n', 'จำนวนพจน์')
                };
                var data;
                var terms;
                var preview;
                var rows;
                var i;
                var formatted = [];

                if (type === 'arith') {
                    args.d = number(f, 'dr', 'ผลต่างร่วม');
                } else {
                    args.r = number(f, 'dr', 'อัตราส่วนร่วม');
                }

                data = requireMethod(phys, 'sequence').sequence(args);
                terms = Array.isArray(data.terms) ? data.terms.slice(0, 5) : [];

                if (terms.length < 5) {
                    preview = {
                        type: args.type,
                        a1: args.a1,
                        n: 5
                    };

                    if (type === 'arith') {
                        preview.d = args.d;
                    } else {
                        preview.r = args.r;
                    }

                    terms = phys.sequence(preview).terms.slice(0, 5);
                }

                for (i = 0; i < terms.length; i += 1) {
                    formatted.push(format(terms[i]));
                }

                rows = [
                    ['พจน์ที่ n (aₙ)', data.an],
                    ['ผลรวม n พจน์ (Sₙ)', data.sn],
                    ['5 พจน์แรก', formatted.join(', ')]
                ];

                if (available(data.sInf)) {
                    rows.push(['ผลรวมอนันต์ (S∞)', data.sInf]);
                }

                return result(
                    'aₙ = ' + format(data.an) + ' และ Sₙ = ' + format(data.sn),
                    table(['ปริมาณ', 'ค่า'], rows),
                    data.steps
                );
            },
            function (f) {
                rename(
                    f,
                    'dr',
                    read(f, 'type') === 'arith' ?
                        'ผลต่างร่วม d' : 'อัตราส่วนร่วม r'
                );
            }
        );

        mount(
            container,
            'seqFromTerms',
            'ตรวจชนิดลำดับ',
            field(
                'terms',
                'ตัวเลขคั่นด้วยจุลภาค',
                '2, 6, 18',
                'text',
                true
            ),
            function (f) {
                var raw = read(f, 'terms').split(',');
                var values = [];
                var data;
                var title;
                var rows = [];
                var i;

                for (i = 0; i < raw.length; i += 1) {
                    values.push(num(raw[i], 'พจน์ที่ ' + (i + 1)));
                }

                data = requireMethod(phys, 'seqFromTerms').seqFromTerms(values);

                if (data.type === 'arith') {
                    title = 'ลำดับเลขคณิต';
                } else if (data.type === 'geom') {
                    title = 'ลำดับเรขาคณิต';
                } else if (data.type === 'both') {
                    title = 'เป็นทั้งลำดับเลขคณิตและลำดับเรขาคณิต';
                } else if (data.type === 'none') {
                    title = 'ไม่เป็นลำดับเลขคณิตหรือเรขาคณิต';
                } else {
                    title = format(data.type);
                }

                if (available(data.d)) {
                    rows.push(['ผลต่างร่วม d', data.d]);
                }

                if (available(data.r)) {
                    rows.push(['อัตราส่วนร่วม r', data.r]);
                }

                return result(
                    title,
                    rows.length ? table(['ปริมาณ', 'ค่า'], rows) : '',
                    data.steps
                );
            }
        );
    }

    function decibel(container) {
        // ชื่อ mode/kind ตรงกับ P4Phys.decibel: powerRatio voltRatio dbToRatio(kind power|volt) dbmToW wToDbm
        var modes = {
            powerToDb: {
                mode: 'powerRatio',
                label: 'อัตราส่วนกำลัง',
                unit: 'dB'
            },
            voltageToDb: {
                mode: 'voltRatio',
                label: 'อัตราส่วนแรงดัน',
                unit: 'dB'
            },
            dbToPower: {
                mode: 'dbToRatio',
                kind: 'power',
                label: 'ระดับเดซิเบล (dB)',
                unit: 'เท่า'
            },
            dbToVoltage: {
                mode: 'dbToRatio',
                kind: 'volt',
                label: 'ระดับเดซิเบล (dB)',
                unit: 'เท่า'
            },
            dbmToW: {
                mode: 'dbmToW',
                label: 'ระดับกำลัง (dBm)',
                unit: 'W'
            },
            wToDbm: {
                mode: 'wToDbm',
                label: 'กำลัง (W)',
                unit: 'dBm'
            }
        };

        mount(
            container,
            'decibel',
            'คำนวณเดซิเบล',
            select('mode', 'โหมด', [
                ['powerToDb', 'อัตราส่วนกำลัง → dB'],
                ['voltageToDb', 'อัตราส่วนแรงดัน → dB'],
                ['dbToPower', 'dB → อัตราส่วนกำลัง'],
                ['dbToVoltage', 'dB → อัตราส่วนแรงดัน'],
                ['dbmToW', 'dBm → วัตต์'],
                ['wToDbm', 'วัตต์ → dBm']
            ], 'powerToDb') +
                field('value', 'อัตราส่วนกำลัง', 2),
            function (f) {
                var config = modes[read(f, 'mode')];
                var args = {
                    mode: config.mode,
                    value: number(f, 'value', config.label)
                };
                var data;

                if (config.kind) {
                    args.kind = config.kind;
                }

                data = requireMethod(phys, 'decibel').decibel(args);

                return result(
                    available(data.text) ?
                        data.text : format(data.value) + ' ' + config.unit,
                    '',
                    data.steps
                );
            },
            function (f) {
                rename(f, 'value', modes[read(f, 'mode')].label);
            }
        );
    }

    function balance(container) {
        mount(
            container,
            'balance',
            'ดุลสมการเคมี',
            field(
                'equation',
                'สมการเคมี',
                'C3H8 + O2 -> CO2 + H2O',
                'text',
                true
            ) +
                chips('equation', [
                    'H2 + O2 -> H2O',
                    'Fe + O2 -> Fe2O3',
                    'KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O',
                    'Cu + HNO3 -> Cu(NO3)2 + NO + H2O'
                ]),
            function (f) {
                var data = requireMethod(chem, 'balanceEquation')
                    .balanceEquation(
                        trim(read(f, 'equation')),
                        requireMethod(sci, 'countAtoms').countAtoms
                    );
                var rows = [];
                var i;
                var atom;

                for (i = 0; i < data.table.length; i += 1) {
                    atom = data.table[i];
                    rows.push([atom.symbol, atom.left, atom.right]);
                }

                return '<strong style="font-size:1.4em">' +
                    esc(data.text) + '</strong>' +
                    table(['ธาตุ', 'ซ้าย', 'ขวา'], rows) +
                    steps(data.steps);
            }
        );
    }

    function logarithm(container) {
        mount(
            container,
            'log',
            'ลอการิทึมและสมการเลขยกกำลัง',
            select('mode', 'โหมด', [
                ['log', 'log ฐานใดก็ได้'],
                ['ln', 'ln'],
                ['changeBase', 'เปลี่ยนฐาน'],
                ['solveExp', 'แก้สมการ a·bˣ = c']
            ], 'log') +
                field('a', 'สัมประสิทธิ์ a', 1) +
                field('b', 'ฐาน b', 2) +
                field('x', 'จำนวน x', 8) +
                field('c', 'ค่า c', 8),
            function (f) {
                var mode = read(f, 'mode');
                var args = {mode: mode};
                var data;
                var title;

                if (mode !== 'ln') {
                    args.b = number(f, 'b', 'ฐาน b');
                }

                if (mode === 'solveExp') {
                    args.a = number(f, 'a', 'สัมประสิทธิ์ a');
                    args.c = number(f, 'c', 'ค่า c');
                } else {
                    args.x = number(f, 'x', 'จำนวน x');
                }

                data = requireMethod(phys, 'logCalc').logCalc(args);

                if (mode === 'solveExp') {
                    title = 'x = ' + format(data.value);
                } else if (mode === 'ln') {
                    title = 'ln(' + args.x + ') = ' + format(data.value);
                } else {
                    title = 'log ฐาน ' + args.b + ' ของ ' + args.x +
                        ' = ' + format(data.value);
                }

                return result(title, '', data.steps);
            },
            function (f) {
                var mode = read(f, 'mode');
                var solve = mode === 'solveExp';

                show(f, 'a', solve);
                show(f, 'b', mode !== 'ln');
                show(f, 'x', !solve);
                show(f, 'c', solve);
            }
        );
    }

    function mole(container) {
        var labels = {
            mass: 'มวล (g)',
            mol: 'จำนวนโมล (mol)',
            particles: 'จำนวนอนุภาค',
            volume: 'ปริมาตรแก๊สที่ STP (dm³)',
            conc: 'ความเข้มข้น (mol/dm³)'
        };

        mount(
            container,
            'mole',
            'แปลงหน่วยโมล',
            select('known', 'รู้ค่า', [
                ['mass', labels.mass],
                ['mol', labels.mol],
                ['particles', labels.particles],
                ['volume', labels.volume],
                ['conc', labels.conc]
            ], 'mass') +
                field('value', labels.mass, 36) +
                field('formula', 'สูตรสาร', 'H2O', 'text') +
                field('volumeDm3', 'ปริมาตรสารละลาย (dm³)', 1) +
                select('avogadro', 'ค่าอาโวกาโดร', [
                    ['AVOGADRO_TEXTBOOK', '6.02 × 10²³ (หนังสือเรียน)'],
                    ['AVOGADRO', '6.02214076 × 10²³']
                ], 'AVOGADRO_TEXTBOOK'),
            function (f) {
                var known = read(f, 'known');
                var formula = trim(read(f, 'formula'));
                var args = {
                    known: known,
                    value: number(f, 'value', labels[known]),
                    avogadro: constant(sci, read(f, 'avogadro')),
                    stp: constant(sci, 'STP_LITRES')
                };
                var data;
                var rows = [];

                if (formula) {
                    args.molarMass = requireMethod(sci, 'molarMass')
                        .molarMass(formula);
                } else if (known === 'mass') {
                    throw new Error('กรอกสูตรสารเพื่อหามวลโมเลกุล');
                }

                if (known === 'conc') {
                    args.volumeDm3 = number(
                        f,
                        'volumeDm3',
                        'ปริมาตรสารละลาย'
                    );
                }

                data = requireMethod(chem, 'moleConvert2').moleConvert2(args);

                if (formula) {
                    rows.push(['สูตรสาร', formula]);
                    rows.push(['มวลโมลาร์ (g/mol)', args.molarMass]);
                }

                rows.push([labels.mol, data.mol]);
                rows.push([labels.mass, data.mass]);
                rows.push([labels.particles, data.particles]);
                rows.push([labels.volume, data.volume]);
                rows.push([labels.conc, data.conc]);

                if (available(args.volumeDm3)) {
                    rows.push(['ปริมาตรสารละลาย (dm³)', args.volumeDm3]);
                }

                rows.push(['ค่าอาโวกาโดร (mol⁻¹)', args.avogadro]);
                rows.push(['ปริมาตรต่อโมลที่ STP (dm³/mol)', args.stp]);

                return result(
                    'จำนวนโมล = ' + format(data.mol) + ' mol',
                    table(['ปริมาณ', 'ค่า'], rows),
                    data.steps
                );
            },
            function (f) {
                var known = read(f, 'known');

                rename(f, 'value', labels[known]);
                rename(
                    f,
                    'formula',
                    known === 'mass' ? 'สูตรสาร' : 'สูตรสาร (เว้นว่างได้)'
                );
                show(f, 'volumeDm3', known === 'conc');
            }
        );
    }

    function momentum(container) {
        var fields = [
            ['m', 'มวล m (kg)', 2],
            ['v', 'ความเร็ว v (m/s)', 3],
            ['u', 'ความเร็วต้น u (m/s)', 0],
            ['F', 'แรง F (N)', 2],
            ['t', 'ช่วงเวลา Δt (s)', 5],
            ['m1', 'มวลวัตถุที่ 1 m₁ (kg)', 2],
            ['u1', 'ความเร็วต้นวัตถุที่ 1 u₁ (m/s)', 3],
            ['m2', 'มวลวัตถุที่ 2 m₂ (kg)', 1],
            ['u2', 'ความเร็วต้นวัตถุที่ 2 u₂ (m/s)', 0]
        ];
        var required = {
            p: ['m', 'v'],
            force: ['F', 't'],
            velocity: ['m', 'u', 'v'],
            elastic: ['m1', 'u1', 'm2', 'u2'],
            inelastic: ['m1', 'u1', 'm2', 'u2']
        };
        var outputNames = {
            p: 'โมเมนตัม p (kg·m/s)',
            p1: 'โมเมนตัมวัตถุที่ 1 (kg·m/s)',
            p2: 'โมเมนตัมวัตถุที่ 2 (kg·m/s)',
            pBefore: 'โมเมนตัมรวมก่อนชน (kg·m/s)',
            pAfter: 'โมเมนตัมรวมหลังชน (kg·m/s)',
            totalP: 'โมเมนตัมรวม (kg·m/s)',
            J: 'การดล J (N·s)',
            j: 'การดล J (N·s)',
            impulse: 'การดล (N·s)',
            deltaP: 'โมเมนตัมที่เปลี่ยนแปลง (kg·m/s)',
            v: 'ความเร็วหลังชน (m/s)',
            v1: 'ความเร็วหลังชนวัตถุที่ 1 (m/s)',
            v2: 'ความเร็วหลังชนวัตถุที่ 2 (m/s)',
            vFinal: 'ความเร็วหลังชน (m/s)',
            keBefore: 'พลังงานจลน์ก่อนชน (J)',
            keAfter: 'พลังงานจลน์หลังชน (J)',
            keLoss: 'พลังงานจลน์ที่สูญเสีย (J)',
            value: 'ผลลัพธ์'
        };
        var content = '<p class="wide-field">กำหนดให้ทิศขวาเป็นบวก</p>' +
            select('mode', 'โหมด', [
                ['p', 'โมเมนตัม p = mv'],
                ['force', 'การดลจากแรงและเวลา'],
                ['velocity', 'การดลจากความเร็วที่เปลี่ยน'],
                ['elastic', 'การชนแบบยืดหยุ่น'],
                ['inelastic', 'การชนแบบไม่ยืดหยุ่น (ติดกันไป)']
            ], 'inelastic');
        var i;

        for (i = 0; i < fields.length; i += 1) {
            content += field(fields[i][0], fields[i][1], fields[i][2]);
        }

        mount(
            container,
            'momentum',
            'โมเมนตัมและการดล',
            content,
            function (f) {
                var mode = read(f, 'mode');
                var keys = required[mode];
                var args = {};
                var data;
                var rows = [];
                var title;
                var key;
                var j;

                // สเปกไม่ได้ระบุชื่อพารามิเตอร์ย่อยของ momentum
                if (mode === 'p') {
                    args.mode = 'p';
                    title = 'โมเมนตัม';
                } else if (mode === 'force' || mode === 'velocity') {
                    args.mode = 'impulse';
                    args.kind = mode;
                    title = 'การดล';
                } else {
                    args.mode = 'collision';
                    args.type = mode;
                    args.elastic = mode === 'elastic';
                    title = args.elastic ?
                        'การชนแบบยืดหยุ่น' :
                        'การชนแบบไม่ยืดหยุ่น (ติดกันไป)';
                }

                for (j = 0; j < fields.length; j += 1) {
                    key = fields[j][0];

                    if (keys.indexOf(key) !== -1) {
                        args[key] = number(f, key, fields[j][1]);
                    }
                }

                data = requireMethod(phys, 'momentum').momentum(args);

                for (key in data) {
                    if (has(data, key) &&
                            key !== 'steps' &&
                            key !== 'text' &&
                            key !== 'mode' &&
                            key !== 'kind' &&
                            key !== 'type' &&
                            available(data[key])) {
                        rows.push([
                            has(outputNames, key) ? outputNames[key] : key,
                            format(data[key])
                        ]);
                    }
                }

                if (available(data.text)) {
                    title = data.text;
                } else if (rows.length === 1) {
                    title = rows[0][0] + ' = ' + rows[0][1];
                }

                return result(
                    title,
                    rows.length ? table(['ปริมาณ', 'ค่า'], rows) : '',
                    data.steps
                );
            },
            function (f) {
                var keys = required[read(f, 'mode')];
                var j;

                for (j = 0; j < fields.length; j += 1) {
                    show(f, fields[j][0], keys.indexOf(fields[j][0]) !== -1);
                }

                rename(
                    f,
                    'v',
                    read(f, 'mode') === 'velocity' ?
                        'ความเร็วปลาย v (m/s)' : 'ความเร็ว v (m/s)'
                );
            }
        );
    }

    function init() {
        var page;
        var container;
        var pages = {
            vector: vector,
            matrix: matrix,
            kinematics: kinematics,
            sequence: sequence,
            decibel: decibel,
            balance: balance,
            log: logarithm,
            mole: mole,
            momentum: momentum
        };

        if (!document.body) {
            return;
        }

        chem = window.P4Chem;
        lin = window.P4Lin;
        phys = window.P4Phys;
        sci = window.SciTools;

        page = document.body.getAttribute('data-tool');

        if (page === 'molar') {
            molar();
            return;
        }

        if (!has(pages, page)) {
            return;
        }

        container = document.querySelector('[data-p4="' + page + '"]');

        if (!container || container.querySelector('[data-p4-form]')) {
            return;
        }

        container.innerHTML = '';
        pages[page](container);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
