/* ชุด P2-ข (15 Dec 2026): หน้าจอของฟังก์ชันใหม่ ใช้ P2bTools (p2b-tools.js ร่างโดย gpt ตรวจโดย Claude)
 * แทรกการ์ดเพิ่มต่อจากเครื่องคำนวณเดิมของแต่ละหน้า: แก้สมการ เศษส่วน ค่าสีตัวต้านทาน มวลโมเลกุล */
(function () {
  'use strict';
  var P = window.P2bTools;
  if (!P) return;
  var EL_TH = {"H":"ไฮโดรเจน","He":"ฮีเลียม","Li":"ลิเทียม","Be":"เบริลเลียม","B":"โบรอน","C":"คาร์บอน","N":"ไนโตรเจน","O":"ออกซิเจน","F":"ฟลูออรีน","Ne":"นีออน","Na":"โซเดียม","Mg":"แมกนีเซียม","Al":"อะลูมิเนียม","Si":"ซิลิคอน","P":"ฟอสฟอรัส","S":"กำมะถัน","Cl":"คลอรีน","Ar":"อาร์กอน","K":"โพแทสเซียม","Ca":"แคลเซียม","Sc":"สแกนเดียม","Ti":"ไทเทเนียม","V":"วาเนเดียม","Cr":"โครเมียม","Mn":"แมงกานีส","Fe":"เหล็ก","Co":"โคบอลต์","Ni":"นิกเกิล","Cu":"ทองแดง","Zn":"สังกะสี","Ga":"แกลเลียม","Ge":"เจอร์เมเนียม","As":"สารหนู","Se":"ซีลีเนียม","Br":"โบรมีน","Kr":"คริปทอน","Rb":"รูบิเดียม","Sr":"สตรอนเชียม","Y":"อิตเทรียม","Zr":"เซอร์โคเนียม","Nb":"ไนโอเบียม","Mo":"โมลิบดีนัม","Tc":"เทคนีเชียม","Ru":"รูทีเนียม","Rh":"โรเดียม","Pd":"แพลเลเดียม","Ag":"เงิน","Cd":"แคดเมียม","In":"อินเดียม","Sn":"ดีบุก","Sb":"พลวง","Te":"เทลลูเรียม","I":"ไอโอดีน","Xe":"ซีนอน","Cs":"ซีเซียม","Ba":"แบเรียม","La":"แลนทานัม","Ce":"ซีเรียม","Pr":"เพรซีโอดิเมียม","Nd":"นีโอดิเมียม","Pm":"โพรมีเทียม","Sm":"ซาแมเรียม","Eu":"ยูโรเพียม","Gd":"แกโดลิเนียม","Tb":"เทอร์เบียม","Dy":"ดิสโพรเซียม","Ho":"โฮลเมียม","Er":"เออร์เบียม","Tm":"ทูเลียม","Yb":"อิตเทอร์เบียม","Lu":"ลูทีเชียม","Hf":"แฮฟเนียม","Ta":"แทนทาลัม","W":"ทังสเตน","Re":"รีเนียม","Os":"ออสเมียม","Ir":"อิริเดียม","Pt":"แพลทินัม","Au":"ทองคำ","Hg":"ปรอท","Tl":"แทลเลียม","Pb":"ตะกั่ว","Bi":"บิสมัท","Po":"พอโลเนียม","At":"แอสทาทีน","Rn":"เรดอน","Fr":"แฟรนเซียม","Ra":"เรเดียม","Ac":"แอกทิเนียม","Th":"ทอเรียม","Pa":"โพรแทกทิเนียม","U":"ยูเรเนียม","Np":"เนปทูเนียม","Pu":"พลูโทเนียม","Am":"อเมริเซียม","Cm":"คูเรียม","Bk":"เบอร์คีเลียม","Cf":"แคลิฟอร์เนียม","Es":"ไอน์สไตเนียม","Fm":"เฟอร์เมียม","Md":"เมนเดลีเวียม","No":"โนเบเลียม","Lr":"ลอว์เรนเซียม","Rf":"รัทเทอร์ฟอร์เดียม","Db":"ดุบเนียม","Sg":"ซีบอร์เกียม","Bh":"โบห์เรียม","Hs":"ฮาสเซียม","Mt":"ไมต์เนเรียม","Ds":"ดาร์มสตัดเทียม","Rg":"เรินต์เกเนียม","Cn":"โคเปอร์นิเซียม","Nh":"นิโฮเนียม","Fl":"เฟลโรเวียม","Mc":"มอสโกเวียม","Lv":"ลิเวอร์มอเรียม","Ts":"เทนเนสซีน","Og":"โอกาเนสซอน"};
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function stepsHtml(list) { return list && list.length ? '<ol class="steps">' + list.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' : ''; }
  function show(el, html) { el.hidden = false; el.innerHTML = html; }
  function fail(el, e) { show(el, '<strong class="calc-error">คำนวณไม่ได้</strong><p>' + esc(e && e.message ? e.message : 'ตรวจข้อมูลอีกครั้ง') + '</p>'); }
  function card(anchor, html) {
    if (!anchor) return null;
    var tmp = document.createElement('div'); tmp.innerHTML = html;
    var node = tmp.firstElementChild; anchor.parentNode.insertBefore(node, anchor.nextSibling); return node;
  }
  function onForm(f, run) {
    if (!f) return;
    var out = $('[data-p2b-out]', f);
    f.addEventListener('submit', function (e) { e.preventDefault(); try { show(out, run(f)); } catch (x) { fail(out, x); } });
  }
  function num(text, name) {
    var s = String(text).replace(/−/g, '-').replace(/,/g, '').trim();
    if (s === '' || !isFinite(Number(s))) throw new Error('กรอก' + name + ' เป็นตัวเลข');
    return Number(s);
  }
  function submit(f) { if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true })); }
  var tool = document.body.getAttribute('data-tool') || '';
  var E96 = ' 100 102 105 107 110 113 115 118 121 124 127 130 133 137 140 143 147 150 154 158 162 165 169 174 178 182 187 191 196 200 205 210 215 221 226 232 237 243 249 255 261 267 274 280 287 294 301 309 316 324 332 340 348 357 365 374 383 392 402 412 422 432 442 453 464 475 487 499 511 523 536 549 562 576 590 604 619 634 649 665 681 698 715 732 750 768 787 806 825 845 866 887 909 931 953 976 ';
  var mainForm = $('main [data-tool-form]') || $('main .tool-card');

  // ---------- แก้สมการ: พิมพ์สมการเอง + ระบบสมการ ----------
  if (tool === 'equation' && mainForm) {
    var eqEx = ['2x+3=7', 'x^2-5x+6=0', 'x^2+2x+5=0', 'x^3-6x^2+11x-6=0'];
    var fe = card(mainForm, '<form class="tool-card" data-p2b-eq novalidate><h2>พิมพ์สมการเอง (กำลังไม่เกิน 3)</h2>' +
      '<label class="field">สมการ<input data-p2b-eqtext value="x^2-5x+6=0" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text"></label>' +
      '<p class="field-note">ใช้ตัวแปร x พิมพ์กำลังด้วย ^ หรือ ² ³ เช่น 2x+3=7 หรือ x^3-6x^2+11x-6=0 ยังไม่รองรับวงเล็บ</p>' +
      '<div class="chip-row">' + eqEx.map(function (t) { return '<button type="button" class="button chip" data-p2b-eqex="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>' +
      '<div class="tool-actions"><button class="button primary" type="submit">แก้สมการ</button></div><div class="result" data-p2b-out hidden></div></form>');
    onForm(fe, function (f) {
      var txt = $('[data-p2b-eqtext]', f).value, parsed = P.parseEquation(txt);
      var sol = P.solvePoly(parsed.coef);
      var pre = txt.indexOf('=') < 0 ? ['ไม่มีเครื่องหมาย = จึงถือว่า ' + txt.trim() + ' = 0'] : [];
      return '<strong>' + esc(sol.text) + '</strong>' + stepsHtml(pre.concat(parsed.steps, sol.steps));
    });
    $$('[data-p2b-eqex]', fe).forEach(function (b) { b.addEventListener('click', function () { $('[data-p2b-eqtext]', fe).value = b.getAttribute('data-p2b-eqex'); submit(fe); }); });

    var fs = card(fe, '<form class="tool-card" data-p2b-sys novalidate><h2>ระบบสมการเชิงเส้น 2 และ 3 ตัวแปร</h2>' +
      '<label class="field">จำนวนตัวแปร<select class="select" data-p2b-n><option value="2" selected>2 ตัวแปร (x, y)</option><option value="3">3 ตัวแปร (x, y, z)</option></select></label>' +
      '<div data-p2b-grid></div><p class="field-note">กรอกสัมประสิทธิ์ของแต่ละสมการ ตัวแปรที่ไม่มีให้ใส่ 0 ติดลบใส่เครื่องหมาย − หรือ - ได้</p>' +
      '<div class="tool-actions"><button class="button primary" type="submit">แก้ระบบสมการ</button></div><div class="result" data-p2b-out hidden></div></form>');
    var DEF = { 2: [[2, 3, 13], [1, -1, -1]], 3: [[1, 1, 1, 6], [2, -1, 1, 3], [1, 2, -1, 2]] };
    var grid = $('[data-p2b-grid]', fs), nSel = $('[data-p2b-n]', fs);
    var paint = function () {
      var n = Number(nSel.value), V = ['x', 'y', 'z'];
      grid.innerHTML = DEF[n].map(function (row, r) {
        return '<div class="sys-row"><span class="sys-no">(' + (r + 1) + ')</span>' + row.map(function (v, c) {
          var isRhs = c === n;
          return (c > 0 && !isRhs ? '<span class="sys-op">+</span>' : '') + (isRhs ? '<span class="sys-op">=</span>' : '') +
            '<input class="sys-in" data-r="' + r + '" data-c="' + c + '" value="' + v + '" inputmode="text" aria-label="' + (isRhs ? 'ค่าคงที่ฝั่งขวาของสมการ ' + (r + 1) : 'สัมประสิทธิ์ของ ' + V[c] + ' ในสมการ ' + (r + 1)) + '">' +
            (isRhs ? '' : '<span class="sys-var">' + V[c] + '</span>');
        }).join('') + '</div>';
      }).join('');
      $('[data-p2b-out]', fs).hidden = true;
    };
    nSel.addEventListener('change', paint); paint();
    onForm(fs, function (f) {
      var n = Number(nSel.value), rows = [];
      for (var r = 0; r < n; r++) {
        var row = [];
        for (var c = 0; c <= n; c++) row.push(num($('[data-r="' + r + '"][data-c="' + c + '"]', f).value, 'ช่องในสมการ (' + (r + 1) + ')'));
        rows.push(row);
      }
      var s = P.solveLinearSystem(rows);
      return '<strong>' + esc(s.text) + '</strong>' + stepsHtml(s.steps) + (s.check && s.check.length ? '<h3 class="sub-h">ตรวจคำตอบ</h3>' + stepsHtml(s.check) : '');
    });
  }

  // ---------- เศษส่วนหลายจำนวนและจำนวนคละ ----------
  if (tool === 'fraction' && mainForm) {
    var OPS = ['+', '−', '×', '÷'];
    var ff = card(mainForm, '<form class="tool-card" data-p2b-frac novalidate><h2>เศษส่วนสูงสุด 4 จำนวน และจำนวนคละ</h2>' +
      '<div data-p2b-terms></div><p class="field-note">พิมพ์ได้ทั้ง 3/4 จำนวนคละ 1 1/2 (เว้นวรรคระหว่างจำนวนเต็มกับเศษส่วน) จำนวนเต็ม หรือทศนิยม ระบบคิดคูณหารก่อนบวกลบ</p>' +
      '<div class="tool-actions"><button type="button" class="button" data-p2b-addterm>เพิ่มจำนวน</button><button type="button" class="button" data-p2b-delterm>ลบจำนวนท้าย</button></div>' +
      '<div class="tool-actions"><button class="button primary" type="submit">คำนวณ</button></div><div class="result" data-p2b-out hidden></div></form>');
    var termsBox = $('[data-p2b-terms]', ff);
    var termHtml = function (i, v, op) {
      return (i > 0 ? '<label class="field frac-op">เครื่องหมาย<select class="select" data-p2b-op>' + OPS.map(function (o) { return '<option' + (o === op ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></label>' : '') +
        '<label class="field">จำนวนที่ ' + (i + 1) + '<input data-p2b-term value="' + esc(v) + '" autocomplete="off" inputmode="text"></label>';
    };
    var terms = [['1 1/2', ''], ['2/3', '+'], ['3/4', '×']];
    var paintTerms = function () { termsBox.innerHTML = '<div class="form-grid frac-grid">' + terms.map(function (t, i) { return termHtml(i, t[0], t[1]); }).join('') + '</div>'; };
    var readTerms = function () {
      var vals = $$('[data-p2b-term]', ff).map(function (x) { return x.value; }), ops = $$('[data-p2b-op]', ff).map(function (x) { return x.value; });
      terms = vals.map(function (v, i) { return [v, i ? ops[i - 1] : '']; });
    };
    paintTerms();
    $('[data-p2b-addterm]', ff).addEventListener('click', function () { readTerms(); if (terms.length < 4) { terms.push(['1/2', '+']); paintTerms(); } });
    $('[data-p2b-delterm]', ff).addEventListener('click', function () { readTerms(); if (terms.length > 2) { terms.pop(); paintTerms(); } });
    onForm(ff, function () {
      readTerms();
      var r = P.fractionExpr(terms.map(function (t) { return t[0]; }), terms.slice(1).map(function (t) { return t[1]; }));
      return '<strong>คำตอบ = ' + esc(r.text) + (r.mixed ? ' = ' + esc(r.mixed) : '') + '</strong><p>ทศนิยม ≈ ' + esc(r.decimal) + '</p>' + stepsHtml(r.steps);
    });
  }

  // ---------- ค่าสีตัวต้านทาน: โหมดย้อนกลับ ----------
  if (tool === 'resistor') {
    var resHost = $('main [data-elec-tool]') || mainForm;
    var resCard = resHost && (resHost.closest('.tool-card') || resHost);
    var TOL = { 4: [['gold', '±5% (ทอง)'], ['silver', '±10% (เงิน)'], ['brown', '±1% (น้ำตาล)'], ['red', '±2% (แดง)']], 5: [['brown', '±1% (น้ำตาล)'], ['red', '±2% (แดง)'], ['green', '±0.5% (เขียว)'], ['blue', '±0.25% (น้ำเงิน)'], ['violet', '±0.1% (ม่วง)'], ['gold', '±5% (ทอง)']] };
    var fr = card(resCard, '<form class="tool-card" data-p2b-res novalidate><h2>ใส่ค่าโอห์มแล้วหาแถบสี</h2>' +
      '<div class="form-grid two"><label class="field">ค่าความต้านทาน<span class="unit-pair"><input data-p2b-ohm value="4.7" inputmode="decimal"><select class="select" data-p2b-ohmu aria-label="หน่วยค่าความต้านทาน"><option value="1">Ω</option><option value="1000" selected>kΩ</option><option value="1000000">MΩ</option></select></span></label>' +
      '<label class="field">จำนวนแถบ<select class="select" data-p2b-bands><option value="4" selected>4 แถบ</option><option value="5">5 แถบ</option></select></label>' +
      '<label class="field">ค่าคลาดเคลื่อน<select class="select" data-p2b-tol></select></label></div>' +
      '<div class="tool-actions"><button class="button primary" type="submit">หาแถบสี</button></div><div class="result" data-p2b-out hidden></div></form>');
    var bandSel = $('[data-p2b-bands]', fr), tolSel = $('[data-p2b-tol]', fr);
    var fillTol = function () { tolSel.innerHTML = TOL[bandSel.value].map(function (t) { return '<option value="' + t[0] + '">' + t[1] + '</option>'; }).join(''); };
    bandSel.addEventListener('change', fillTol); fillTol();
    onForm(fr, function (f) {
      var ohms = num($('[data-p2b-ohm]', f).value, 'ค่าความต้านทาน') * Number($('[data-p2b-ohmu]', f).value);
      var n = Number(bandSel.value);
      if (n === 5 && ohms < 1) throw new Error('ตัวต้านทาน 5 แถบมีตัวคูณต่ำสุด × 0.01 และใช้เลข 3 หลัก จึงเขียนค่าต่ำกว่า 1 Ω ไม่ได้ เลือกแบบ 4 แถบ');
      var r = P.resistorColors(Number(ohms.toPrecision(12)), n), bands = r.colors.concat([tolSel.value]);
      var E = window.ElecTools, names = bands.map(function (id) { return E && E.BY_ID[id] ? E.BY_ID[id].th : id; });
      var pic = window.ElecUI && window.ElecUI.resistorSvg ? window.ElecUI.resistorSvg(bands) : '';
      var chk = P.eSeriesCheck(Number(ohms.toPrecision(12)));
      // ตัวต้านทาน 5 แถบ ±1% มักใช้ค่าอนุกรม E96 (IEC 60063) จึงไม่เตือนถ้าเป็นค่า E96
      var m3 = Number((ohms / Math.pow(10, Math.floor(Math.log10(ohms)) - 2)).toPrecision(6));
      if (n === 5 && !chk.e24 && E96.indexOf(' ' + m3 + ' ') >= 0) chk = { e12: false, e24: false, e96: true, text: chk.text.split(' ไม่ใช่')[0] + ' ไม่อยู่ใน E12/E24 แต่เป็นค่ามาตรฐาน E96 ที่ใช้กับตัวต้านทาน ±1%' };
      var tolText = tolSel.options[tolSel.selectedIndex].text;
      return '<strong>' + esc(names.join(' · ')) + '</strong>' + pic +
        '<p' + (chk.e24 || chk.e12 || chk.e96 ? '' : ' class="warn-note"') + '>' + esc(chk.text) + '</p>' +
        stepsHtml(r.steps.concat(['แถบสุดท้ายบอกค่าคลาดเคลื่อน ' + tolText]));
    });
  }

  // ---------- มวลโมเลกุล: แนะนำตัวพิมพ์ + สูตรเอมพิริคัล ----------
  var molarHost = $('[data-sci-molar]');
  if (molarHost) {
    var symbols = Object.keys(EL_TH);
    var fm = $('.sci-form', molarHost), res = $('[data-sci-result]', molarHost);
    var hint = document.createElement('div'); hint.className = 'case-hint'; hint.hidden = true;
    if (fm) fm.parentNode.insertBefore(hint, res);
    var check = function () {
      var t = fm.elements.formula.value.trim();
      if (!t) { hint.hidden = true; return; }
      var s;
      try { s = P.suggestCase(t, symbols, EL_TH); } catch (e) { hint.hidden = true; return; }
      if (!s.fixed && !s.notes.length) { hint.hidden = true; return; }
      hint.hidden = false;
      hint.innerHTML = s.notes.map(function (n) { return '<p class="field-note">' + esc(n) + '</p>'; }).join('') +
        (s.fixed ? '<button type="button" class="button" data-p2b-fix="' + esc(s.fixed) + '">ใช้ ' + esc(s.fixed) + '</button>' : '');
      var b = $('[data-p2b-fix]', hint);
      if (b) b.addEventListener('click', function () { fm.elements.formula.value = b.getAttribute('data-p2b-fix'); submit(fm); });
    };
    if (fm) { fm.addEventListener('submit', function () { setTimeout(check, 0); }); check(); }

    var section = molarHost.closest('.tool-card') || molarHost;
    var rowHtml = function (sym, pct) { return '<div class="emp-row"><label class="field">ธาตุ<input data-p2b-sym value="' + sym + '" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label class="field">ร้อยละโดยมวล<input data-p2b-pct value="' + pct + '" inputmode="decimal"></label></div>'; };
    var fe2 = card(section, '<form class="tool-card" data-p2b-emp novalidate><h2>หาสูตรเอมพิริคัลและสูตรโมเลกุลจากร้อยละโดยมวล</h2>' +
      '<div data-p2b-rows>' + rowHtml('C', '40') + rowHtml('H', '6.7') + rowHtml('O', '53.3') + '</div>' +
      '<div class="tool-actions"><button type="button" class="button" data-p2b-addrow>เพิ่มธาตุ</button></div>' +
      '<div class="form-grid two"><label class="field">มวลโมเลกุล (g/mol ไม่กรอกก็ได้)<input data-p2b-mm value="180" inputmode="decimal"></label>' +
      '<label class="field">มวลอะตอมที่ใช้<select class="select" data-p2b-mode><option value="iupac" selected>ค่ามาตรฐาน IUPAC</option><option value="alevel">ตารางธาตุข้อสอบ A-Level (ทปอ.)</option><option value="textbook">ค่าปัดแบบโจทย์ในห้องเรียน</option></select></label></div>' +
      '<p class="field-note">ถ้ารู้มวลโมเลกุลจะหาสูตรโมเลกุลให้ด้วย เช่น C 40% H 6.7% O 53.3% มวลโมเลกุล 180 ได้ C6H12O6</p>' +
      '<div class="tool-actions"><button class="button primary" type="submit">หาสูตร</button></div><div class="result" data-p2b-out hidden></div></form>');
    if (fe2) {
      $('[data-p2b-addrow]', fe2).addEventListener('click', function () { var box = $('[data-p2b-rows]', fe2); if ($$('.emp-row', box).length < 6) box.insertAdjacentHTML('beforeend', rowHtml('', '')); });
      onForm(fe2, function (f) {
        var mode = $('[data-p2b-mode]', f).value, items = [], weights = {};
        $$('.emp-row', f).forEach(function (row) {
          var sym = $('[data-p2b-sym]', row).value.trim(), pctTxt = $('[data-p2b-pct]', row).value.trim();
          if (!sym && !pctTxt) return;
          if (symbols.indexOf(sym) < 0) {
            var sg = P.suggestCase(sym, symbols, EL_TH);
            throw new Error('ไม่รู้จักธาตุ "' + sym + '"' + (sg.fixed ? ' หมายถึง ' + sg.fixed + ' ใช่ไหม' : ''));
          }
          if (items.some(function (it) { return it.symbol === sym; })) throw new Error('ธาตุ ' + sym + ' ซ้ำกัน 2 แถว รวมร้อยละไว้ในแถวเดียว');
          items.push({ symbol: sym, pct: num(pctTxt, 'ร้อยละของ ' + sym) });
          var w = window.SciTools && window.SciTools.atomicWeight ? window.SciTools.atomicWeight(sym, mode) : null;
          if (!(w > 0)) throw new Error('ไม่มีมวลอะตอมของ ' + sym + ' ในโหมดนี้');
          weights[sym] = w;
        });
        if (items.length < 2) throw new Error('กรอกอย่างน้อย 2 ธาตุ');
        var mmTxt = $('[data-p2b-mm]', f).value.trim(), mm = mmTxt === '' ? undefined : num(mmTxt, 'มวลโมเลกุล');
        if (mm !== undefined && mm <= 0) throw new Error('มวลโมเลกุลต้องมากกว่า 0');
        var r = P.empiricalFormula(items, weights, mm);
        return '<strong>สูตรเอมพิริคัล ' + esc(r.formulaSub) + (r.molecularSub ? ' · สูตรโมเลกุล ' + esc(r.molecularSub) : '') + '</strong>' +
          (r.warning ? '<p class="warn-note">' + esc(r.warning) + '</p>' : '') + stepsHtml(r.steps);
      });
    }
  }
})();
