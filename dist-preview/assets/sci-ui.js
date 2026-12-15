/* SciCraft formula tools: the page widgets (browser only, uses window.SciTools).
 *   [data-sci-tools]  the 24-tool calculator with category tabs and the physics constants table
 *   [data-sci-molar]  the molar mass calculator with the element breakdown table
 */
(function () {
  'use strict';

  var Sci = window.SciTools;
  if (!Sci) return;

  var SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

  var CATEGORIES = [
    { id: 'physics', label: 'ฟิสิกส์' },
    { id: 'chemistry', label: 'เคมี' },
    { id: 'complex', label: 'จำนวนเชิงซ้อน' }
  ];

  // ---------------------------------------------------------------------------
  // Text helpers
  // ---------------------------------------------------------------------------

  /** Escape text for HTML (& < > " '). */
  function esc(value) {
    return String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /** Show a written exponent as superscript digits: 1.5×10^−7 becomes 1.5×10⁻⁷. */
  function display(value) {
    return String(value === undefined || value === null ? '' : value).replace(
      /×10\^([−-]?)(\d+)/g,
      function (match, sign, digits) {
        var superscript = digits.replace(/[0-9]/g, function (d) { return SUPERSCRIPT_DIGITS.charAt(Number(d)); });
        return '×10' + (sign ? '⁻' : '') + superscript;
      }
    );
  }

  /** Display text, escaped, ready to put into HTML. */
  function show(value) {
    return esc(display(value));
  }

  // ---------------------------------------------------------------------------
  // Result rendering shared by both widgets
  // ---------------------------------------------------------------------------

  function stepsHtml(steps) {
    if (!steps || steps.length === 0) return '';
    var items = steps.map(function (text) { return '<li>' + show(text) + '</li>'; }).join('');
    return '<h3>วิธีทำ</h3><ol class="steps">' + items + '</ol>';
  }

  function rowsHtml(rows) {
    var items = rows.map(function (r) {
      var text = show(r.value) + (r.unit ? ' ' + esc(r.unit) : '');
      var sub = r.sub ? '<small>' + show(r.sub) + '</small>' : '';
      return '<dt>' + esc(r.th) + '</dt><dd>' + text + sub + '</dd>';
    }).join('');
    return '<dl class="sci-rows">' + items + '</dl>';
  }

  function resultHtml(result) {
    if (result.errTh) return '<p class="sci-error" role="alert">' + esc(result.errTh) + '</p>';
    return rowsHtml(result.rows) + stepsHtml(result.steps);
  }

  // ---------------------------------------------------------------------------
  // Tool calculator
  // ---------------------------------------------------------------------------

  function toolsOfCategory(category) {
    return Sci.TOOLS.filter(function (t) { return t.category === category; });
  }

  function fieldHtml(f) {
    var label = f.th + (f.unit ? ' (' + f.unit + ')' : '');
    var attributes = f.text
      ? 'type="text" inputmode="text" autocapitalize="off" spellcheck="false"'
      : 'type="text" inputmode="decimal" autocapitalize="off" spellcheck="false"';
    return '<label class="field"><span>' + esc(label) + '</span>' +
      '<input ' + attributes + ' autocomplete="off" name="' + esc(f.key) + '" value="' + esc(f.initial) + '"></label>';
  }

  function constantsHtml() {
    var rows = Sci.CONSTANTS.map(function (c) {
      var value = display(c.value.replace('E', '×10^')) + (c.exact ? ' (ค่าแม่นตรง)' : '');
      return '<tr><td>' + esc(c.symbol) + '</td><td>' + esc(c.th) + '</td><td>' + esc(value) +
        '</td><td>' + esc(c.unit) + '</td></tr>';
    }).join('');
    return '<details class="sci-consts"><summary>ค่าคงที่ทางฟิสิกส์ CODATA 2022</summary>' +
      '<div class="table-wrap"><table><thead><tr><th>สัญลักษณ์</th><th>ชื่อ</th><th>ค่า</th><th>หน่วย</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div></details>';
  }

  function mountTools(host) {
    var state = { category: CATEGORIES[0].id, tool: null };

    host.innerHTML =
      '<div class="sci-cats" role="tablist">' +
      CATEGORIES.map(function (c) {
        return '<button class="button" type="button" role="tab" data-sci-cat="' + c.id + '" aria-selected="false">' +
          esc(c.label) + '</button>';
      }).join('') +
      '</div>' +
      '<label class="field">เครื่องมือ<select class="select" data-sci-tool></select></label>' +
      '<div data-sci-body></div>' +
      constantsHtml();

    var tabs = host.querySelectorAll('[data-sci-cat]');
    var select = host.querySelector('[data-sci-tool]');
    var body = host.querySelector('[data-sci-body]');

    function renderBody() {
      var tool = state.tool;
      body.innerHTML =
        '<p class="sci-formulas">' + esc(tool.formulas.join(' · ')) + '</p>' +
        (tool.noteTh ? '<p class="field-note">' + esc(tool.noteTh) + '</p>' : '') +
        '<form class="sci-form" novalidate>' +
        '<div class="form-grid two">' + tool.fields.map(fieldHtml).join('') + '</div>' +
        '<div class="tool-actions">' +
        '<button class="button primary" type="submit">คำนวณ</button>' +
        '<button class="button" type="button" data-sci-clear>ล้างค่า</button>' +
        '</div></form>' +
        '<div class="result" data-sci-result hidden></div>';

      var form = body.querySelector('.sci-form');
      var result = body.querySelector('[data-sci-result]');

      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var raw = {};
        tool.fields.forEach(function (f) { raw[f.key] = form.elements[f.key].value; });
        result.innerHTML = resultHtml(Sci.solveInput(tool, raw));
        result.hidden = false;
      });

      body.querySelector('[data-sci-clear]').addEventListener('click', function () {
        tool.fields.forEach(function (f) { form.elements[f.key].value = ''; });
        result.hidden = true;
        result.innerHTML = '';
      });
    }

    function renderToolList() {
      var tools = toolsOfCategory(state.category);
      select.innerHTML = tools.map(function (t, i) {
        return '<option value="' + i + '">' + esc(t.th) + '</option>';
      }).join('');
      state.tool = tools[0];
      renderBody();
    }

    function selectCategory(category) {
      state.category = category;
      Array.prototype.forEach.call(tabs, function (tab) {
        tab.setAttribute('aria-selected', tab.getAttribute('data-sci-cat') === category ? 'true' : 'false');
      });
      renderToolList();
    }

    Array.prototype.forEach.call(tabs, function (tab) {
      tab.addEventListener('click', function () { selectCategory(tab.getAttribute('data-sci-cat')); });
    });

    select.addEventListener('change', function () {
      state.tool = toolsOfCategory(state.category)[Number(select.value)];
      renderBody();
    });

    selectCategory(state.category);
  }

  // ---------------------------------------------------------------------------
  // Molar mass calculator
  // ---------------------------------------------------------------------------

  // มวลอะตอมโหมด A-Level แสดงทศนิยม 1 ตำแหน่งตามตาราง ทปอ. ธาตุที่เป็นเลขมวล (เช่น Tc 98) แสดงเป็น (98)
  function wShow(w, mode) {
    if (mode !== 'alevel') return Sci.fmt(w);
    return Number.isInteger(w) && w > 94 && w !== 96 && w !== 232 && w !== 238 ? '(' + w + ')' : w.toFixed(1);
  }
  function molarTable(formula, mass, mode) {
    var atoms = Sci.countAtoms(formula);
    if (!atoms) return '';
    var body = Object.keys(atoms).map(function (symbol) {
      var count = atoms[symbol];
      var weight = Sci.atomicWeight(symbol, mode);
      var total = count * weight;
      return '<tr><td>' + esc(symbol) + '</td><td>' + esc(Sci.fmt(count)) + '</td><td>' + esc(wShow(weight, mode)) +
        '</td><td>' + esc(Sci.fmt(total)) + '</td><td>' + esc(Sci.fmtPct(total / mass * 100)) + '%</td></tr>';
    }).join('');
    return '<div class="table-wrap"><table><thead><tr><th>ธาตุ</th><th>จำนวนอะตอม</th><th>มวลอะตอม (g/mol)</th>' +
      '<th>มวลรวม (g/mol)</th><th>ร้อยละโดยมวล</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<p class="field-note">ร้อยละแต่ละธาตุปัดเป็นทศนิยม 2 ตำแหน่ง ผลรวมจึงอาจเป็น 99.99 หรือ 100.01 ได้</p>';
  }

  function mountMolar(host) {
    var molarTool = Sci.TOOLS.filter(function (t) { return t.id === 'chem-molar'; })[0];

    host.innerHTML =
      '<form class="sci-form" novalidate>' +
      '<label class="field"><span>สูตรเคมี</span>' +
      '<input type="text" inputmode="text" autocapitalize="off" spellcheck="false" autocomplete="off" name="formula" ' +
      'value="H2SO4" placeholder="เช่น H2SO4, Ca(OH)2, CuSO4·5H2O"></label>' +
      '<p class="field-note">สารที่มีน้ำผลึกใช้ · หรือ * หรือ . คั่น เช่น CuSO4·5H2O ใช้วงเล็บเหลี่ยมได้ เช่น K3[Fe(CN)6]</p>' +
      '<label class="field wide-field"><span>มวลอะตอมที่ใช้</span><select class="select" name="mode">' +
      '<option value="iupac" selected>ค่ามาตรฐาน IUPAC (ทศนิยมตามตารางธาตุ)</option>' +
      '<option value="alevel">ตามตารางธาตุข้อสอบ A-Level (ทปอ.)</option>' +
      '<option value="textbook">ค่าปัดแบบโจทย์ในห้องเรียน (Cl = 35.5, Cu = 63.5)</option></select></label>' +
      '<p class="field-note">โหมด A-Level ใช้มวลอะตอมทศนิยม 1 ตำแหน่งและ N<sub>A</sub> = 6.02 × 10²³ ตามตารางธาตุหน้า 4 ของ <a href="https://assets.mytcas.com/69/answer/tcas69-chem-a-level.pdf" rel="noopener">ข้อสอบ A-Level เคมี TCAS69 ของ ทปอ.</a> เช่น H 1.0 O 16.0 S 32.1 Cl 35.5 Cu 63.5 Tc (98)</p>' +
      '<div class="tool-actions"><button class="button primary" type="submit">คำนวณมวลโมเลกุล</button></div>' +
      '</form>' +
      '<div class="result" data-sci-result></div>' +
      '<form class="sci-form mole-form" novalidate><h3>แปลง กรัม ↔ โมล ↔ จำนวนอนุภาค ↔ ลิตรของแก๊สที่ STP</h3>' +
      '<div class="form-grid two"><label class="field"><span>ปริมาณ</span><input type="text" inputmode="decimal" name="amount" value="49" autocomplete="off"></label>' +
      '<label class="field"><span>หน่วย</span><select class="select" name="unit"><option value="g" selected>กรัม</option><option value="mol">โมล</option>' +
      '<option value="particles">อนุภาค (โมเลกุลหรือหน่วยสูตร)</option><option value="L">ลิตรของแก๊สที่ STP</option></select></label></div>' +
      '<p class="field-note">ใช้มวลโมเลกุลของสูตรด้านบน ลิตรที่ STP ใช้ได้กับสารที่เป็นแก๊สเท่านั้น (0 °C 1 atm 1 โมล = 22.4 ลิตร) จำนวนอนุภาคเขียนแบบ 3.01e23 ได้</p>' +
      '<div class="tool-actions"><button class="button primary" type="submit">แปลงปริมาณ</button></div></form>' +
      '<div class="result" data-mole-result hidden></div>';

    var form = host.querySelector('.sci-form');
    var result = host.querySelector('[data-sci-result]');

    // ?f=Fe จากหน้าตารางธาตุ: ใส่ช่องสูตรแล้วคำนวณทันที (ตั้งค่าผ่าน .value ข้อความที่แสดงผ่าน esc ทั้งหมด)
    try {
      var fromUrl = new URLSearchParams(window.location.search).get('f');
      if (fromUrl && fromUrl.length <= 60) form.elements.formula.value = fromUrl;
    } catch (e) { /* เบราว์เซอร์เก่าไม่มี URLSearchParams: ใช้สูตรตั้งต้น */ }

    var moleForm = host.querySelector('.mole-form');
    var moleOut = host.querySelector('[data-mole-result]');
    var current = null; // มวลโมเลกุลล่าสุดที่คำนวณได้ (null = สูตรผิด)

    function calculate() {
      var formula = form.elements.formula.value;
      var mode = form.elements.mode.value;
      var outcome = Sci.solveInput(molarTool, { formula: formula });
      if (outcome.errTh) {
        current = null;
        result.innerHTML = '<p class="sci-error" role="alert">' + esc(outcome.errTh) + '</p>';
        if (!moleOut.hidden) convert();
        return;
      }
      var mass = mode === 'iupac' ? outcome.rows[0].value : Sci.molarMassWith(formula, mode);
      var steps = outcome.steps;
      if (mode !== 'iupac') {
        var atoms = Sci.countAtoms(formula);
        steps = Object.keys(atoms).map(function (s) {
          var w = Sci.atomicWeight(s, mode); return s + ': ' + Sci.fmt(atoms[s]) + ' × ' + wShow(w, mode) + ' = ' + Sci.fmt(atoms[s] * w);
        });
        steps.push('รวม = ' + Sci.fmt(mass) + ' g/mol ' + (mode === 'alevel' ? '(มวลอะตอมตามตารางธาตุของ ทปอ. ในข้อสอบ A-Level)' : '(มวลอะตอมปัดเป็นจำนวนเต็ม ยกเว้น Cl = 35.5 และ Cu = 63.5 ถ้าโจทย์กำหนดค่าเองให้ใช้ค่าของโจทย์)'));
      }
      current = { formula: formula, mass: mass, mode: mode };
      result.innerHTML =
        '<p class="answer"><strong>มวลโมเลกุล = ' + show(mass) + ' g/mol</strong></p>' +
        molarTable(formula, mass, mode) +
        stepsHtml(steps);
      if (!moleOut.hidden) convert();
    }

    function convert() {
      moleOut.hidden = false;
      if (!current) { moleOut.innerHTML = '<p class="sci-error" role="alert">แก้สูตรเคมีด้านบนให้ถูกก่อน</p>'; return; }
      var raw = String(moleForm.elements.amount.value).trim();
      if (raw.indexOf(',') >= 0) {
        if (!/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw)) { moleOut.innerHTML = '<p class="sci-error" role="alert">ใช้จุดเป็นจุดทศนิยม เช่น 1.5 ส่วนจุลภาคใช้คั่นหลักพันเท่านั้น เช่น 1,500</p>'; return; }
        raw = raw.replace(/,/g, '');
      }
      var unit = moleForm.elements.unit.value;
      var r = raw === '' ? { errTh: 'กรอกปริมาณ' } : Sci.moleConvert(current.mass, Number(raw), unit, current.mode);
      if (r.errTh) { moleOut.innerHTML = '<p class="sci-error" role="alert">' + esc(r.errTh) + '</p>'; return; }
      var M = Sci.fmt(r.M), NA = Sci.fmt(r.NA), first = {
        g: Sci.fmt(r.value) + ' g ÷ ' + M + ' g/mol = ' + Sci.fmt(r.mol) + ' mol',
        mol: 'ปริมาณ = ' + Sci.fmt(r.mol) + ' mol',
        particles: Sci.fmt(r.value) + ' ÷ ' + NA + ' = ' + Sci.fmt(r.mol) + ' mol',
        L: Sci.fmt(r.value) + ' L ÷ 22.4 L/mol = ' + Sci.fmt(r.mol) + ' mol'
      }[unit];
      var steps = [first, 'มวล = ' + Sci.fmt(r.mol) + ' × ' + M + ' = ' + Sci.fmt(r.grams) + ' g',
        'จำนวนอนุภาค = ' + Sci.fmt(r.mol) + ' × ' + NA + ' = ' + Sci.fmt(r.particles),
        'ปริมาตรแก๊สที่ STP = ' + Sci.fmt(r.mol) + ' × 22.4 = ' + Sci.fmt(r.litres) + ' L'];
      moleOut.innerHTML = '<p class="answer"><strong>' + esc(current.formula) + ' ' + show(Sci.fmt(r.mol)) + ' mol</strong></p>' +
        '<dl class="sci-rows"><dt>มวล</dt><dd>' + show(Sci.fmt(r.grams)) + ' g</dd><dt>จำนวนโมล</dt><dd>' + show(Sci.fmt(r.mol)) + ' mol</dd>' +
        '<dt>จำนวนอนุภาค (โมเลกุล หรือหน่วยสูตรถ้าเป็นสารไอออนิก)</dt><dd>' + show(Sci.fmt(r.particles)) + '</dd><dt>ปริมาตรถ้าเป็นแก๊สที่ STP</dt><dd>' + show(Sci.fmt(r.litres)) + ' L</dd></dl>' +
        stepsHtml(steps) + '<p class="field-note">ใช้ค่าอาโวกาโดร ' + show(NA) + (current.mode === 'alevel' ? ' ตามตารางธาตุของ ทปอ. ในข้อสอบ A-Level' : current.mode === 'textbook' ? ' ตามโจทย์ในห้องเรียน' : ' (ค่าที่กำหนดตายตัวในหน่วย SI)') + '</p>';
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      calculate();
    });
    form.elements.mode.addEventListener('change', calculate);
    moleForm.addEventListener('submit', function (event) {
      event.preventDefault();
      convert();
    });

    calculate();
  }

  // ---------------------------------------------------------------------------
  // Mount on the page
  // ---------------------------------------------------------------------------

  function mountAll() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-sci-tools]'), mountTools);
    Array.prototype.forEach.call(document.querySelectorAll('[data-sci-molar]'), mountMolar);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll);
  else mountAll();

  window.SciUI = { mountTools: mountTools, mountMolar: mountMolar, display: display, esc: esc };
})();
