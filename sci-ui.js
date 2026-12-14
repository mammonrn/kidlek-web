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

  function molarTable(formula, mass) {
    var atoms = Sci.countAtoms(formula);
    if (!atoms) return '';
    var body = Object.keys(atoms).map(function (symbol) {
      var count = atoms[symbol];
      var weight = Sci.ATOMIC_WEIGHTS[symbol];
      var total = count * weight;
      return '<tr><td>' + esc(symbol) + '</td><td>' + esc(Sci.fmt(count)) + '</td><td>' + esc(Sci.fmt(weight)) +
        '</td><td>' + esc(Sci.fmt(total)) + '</td><td>' + esc(Sci.fmtPct(total / mass * 100)) + '%</td></tr>';
    }).join('');
    return '<div class="table-wrap"><table><thead><tr><th>ธาตุ</th><th>จำนวนอะตอม</th><th>มวลอะตอม (g/mol)</th>' +
      '<th>มวลรวม (g/mol)</th><th>ร้อยละโดยมวล</th></tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  function mountMolar(host) {
    var molarTool = Sci.TOOLS.filter(function (t) { return t.id === 'chem-molar'; })[0];

    host.innerHTML =
      '<form class="sci-form" novalidate>' +
      '<label class="field"><span>สูตรเคมี</span>' +
      '<input type="text" inputmode="text" autocapitalize="off" spellcheck="false" autocomplete="off" name="formula" ' +
      'value="H2SO4" placeholder="เช่น H2SO4 หรือ Ca(OH)2"></label>' +
      '<div class="tool-actions"><button class="button primary" type="submit">คำนวณมวลโมเลกุล</button></div>' +
      '</form>' +
      '<div class="result" data-sci-result></div>';

    var form = host.querySelector('.sci-form');
    var result = host.querySelector('[data-sci-result]');

    // ?f=Fe จากหน้าตารางธาตุ: ใส่ช่องสูตรแล้วคำนวณทันที (ตั้งค่าผ่าน .value ข้อความที่แสดงผ่าน esc ทั้งหมด)
    try {
      var fromUrl = new URLSearchParams(window.location.search).get('f');
      if (fromUrl && fromUrl.length <= 60) form.elements.formula.value = fromUrl;
    } catch (e) { /* เบราว์เซอร์เก่าไม่มี URLSearchParams: ใช้สูตรตั้งต้น */ }

    function calculate() {
      var formula = form.elements.formula.value;
      var outcome = Sci.solveInput(molarTool, { formula: formula });
      if (outcome.errTh) {
        result.innerHTML = '<p class="sci-error" role="alert">' + esc(outcome.errTh) + '</p>';
        return;
      }
      var mass = outcome.rows[0].value;
      result.innerHTML =
        '<p class="answer"><strong>มวลโมเลกุล = ' + show(mass) + ' g/mol</strong></p>' +
        molarTable(formula, Sci.molarMass(formula)) +
        stepsHtml(outcome.steps);
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      calculate();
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
