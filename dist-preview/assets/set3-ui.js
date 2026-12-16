/* หน้าจอเครื่องมือชุดที่ 3 (ใช้ window.Set3Tools):
 * [data-pt-tool] ตารางธาตุ · [data-trig-tool] ตรีโกณมิติ · [data-cap-tool] ตัวเก็บประจุ · [data-circuit-tool] วงจรอนุกรม-ขนาน
 * ข้อความจากผู้ใช้และผลลัพธ์ทุกชิ้นผ่าน esc() ก่อนใส่ innerHTML */
(function () {
  'use strict';
  var T = window.Set3Tools;
  if (!T) return;
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function stepsHtml(list) {
    return '<h3>วิธีทำ</h3><ol class="steps">' + list.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
  }
  function errHtml(msg) { return '<p class="sci-error" role="alert">' + esc(msg) + '</p>'; }
  function fld(label, name, value, ph) {
    return '<label class="field"><span>' + esc(label) + '</span><input name="' + esc(name) + '" inputmode="decimal" autocomplete="off" value="' + esc(value) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '></label>';
  }
  function sel(label, name, options, current) {
    return '<label class="field"><span>' + esc(label) + '</span><select class="select" name="' + esc(name) + '">' + options.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (o[0] === current ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select></label>';
  }
  function rowsTable(head, rows) {
    return '<div class="table-wrap"><table><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>';
  }
  function dl(pairs) {
    return '<dl class="sci-rows">' + pairs.map(function (p) { return '<dt>' + esc(p[0]) + '</dt><dd>' + esc(p[1]) + '</dd>'; }).join('') + '</dl>';
  }
  /** แท็บ: tabs = [{label, html, mount(paneEl)}] */
  function tabs(host, list) {
    host.innerHTML = '<div class="sci-cats" role="tablist">' + list.map(function (t, i) {
      return '<button class="button" type="button" role="tab" data-tab="' + i + '" aria-selected="' + (i === 0) + '">' + esc(t.label) + '</button>';
    }).join('') + '</div>' + list.map(function (t, i) {
      return '<div role="tabpanel" data-pane="' + i + '"' + (i === 0 ? '' : ' hidden') + '>' + t.html + '</div>';
    }).join('');
    var buttons = host.querySelectorAll('[data-tab]'), panes = host.querySelectorAll('[data-pane]');
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () {
        var k = Number(b.getAttribute('data-tab'));
        Array.prototype.forEach.call(buttons, function (x, i) { x.setAttribute('aria-selected', String(i === k)); });
        Array.prototype.forEach.call(panes, function (p, i) { p.hidden = i !== k; });
      });
    });
    list.forEach(function (t, i) { if (t.mount) t.mount(panes[i]); });
  }
  function val(form, name) { return form.elements[name].value; }
  function optNum(form, name) {
    var t = String(val(form, name)).trim();
    return t === '' ? undefined : T.num(t);
  }
  function reqNum(form, name, label) {
    var v = T.num(val(form, name));
    if (isNaN(v)) throw new Error('กรอก ' + label + ' เป็นตัวเลข');
    return v;
  }

  // ---------------- ตารางธาตุ ----------------
  function mountPtable(host) {
    var cells = T.layout(), cur = 26;
    var html = '<form class="sci-form" data-pt-search novalidate>' + fld('ค้นหาธาตุ (เลขอะตอม สัญลักษณ์ หรือชื่อ)', 'q', '', 'เช่น 26, Fe หรือ เหล็ก') +
      '<div class="tool-actions"><button class="button primary" type="submit">ค้นหา</button></div></form>' +
      '<p class="field-note pt-scroll-note">จอเล็ก เลื่อนตารางซ้ายขวาในกรอบได้ กดที่ธาตุเพื่อดูรายละเอียด</p>' +
      '<div class="table-wrap pt-wrap"><div class="pt-grid" role="group" aria-label="ตารางธาตุ หมู่ 1 ถึง 18 คาบ 1 ถึง 7">' +
      '<span class="pt-corner" style="grid-row:1;grid-column:1">คาบ<br>หมู่</span>';
    for (var g = 1; g <= 18; g++) html += '<span class="pt-head" style="grid-row:1;grid-column:' + (g + 1) + '"><b>' + g + '</b>' + esc(T.GROUP_AB[g]) + '</span>';
    for (var p = 1; p <= 7; p++) html += '<span class="pt-phead" style="grid-row:' + (p + 1) + ';grid-column:1">' + p + '</span>';
    html += '<span class="pt-ph pt-c-l" style="grid-row:7;grid-column:4">57–71</span><span class="pt-ph pt-c-c" style="grid-row:8;grid-column:4">89–103</span>' +
      '<span class="pt-gap" style="grid-row:9;grid-column:1/-1"></span>' +
      '<span class="pt-phead pt-fhead" style="grid-row:10;grid-column:1/4">แลนทาไนด์ คาบ 6</span><span class="pt-phead pt-fhead" style="grid-row:11;grid-column:1/4">แอกทิไนด์ คาบ 7</span>';
    cells.forEach(function (c) {
      var e = T.element(c.z), row = c.f ? c.row + 2 : c.row + 1, col = c.f ? c.col + 3 : c.col + 1;
      html += '<button type="button" class="pt-cell pt-c-' + e.category + '" data-z="' + c.z + '" style="grid-row:' + row + ';grid-column:' + col + '" aria-label="' +
        esc(e.th + ' ' + e.symbol + ' เลขอะตอม ' + c.z + ' มวลอะตอม ' + e.weightText) + '"><small>' + c.z + '</small><b>' + esc(e.symbol) + '</b><span class="pt-nm">' + esc(e.th) +
        '</span><span class="pt-w">' + esc(e.weightText) + '</span></button>';
    });
    html += '</div></div><div class="pt-legend-box" data-pt-legend></div><div class="result pt-detail" data-pt-detail aria-live="polite"></div>';
    var modes = '<div class="pt-modes" role="group" aria-label="ระบายสีตาราง"><span>ระบายสีตาม</span>' +
      [['cat', 'หมวดธาตุ'], ['state', 'สถานะที่อุณหภูมิห้อง'], ['en', 'ค่าอิเล็กโทรเนกาติวิตี']].map(function (m, i) {
        return '<button type="button" class="button" data-pt-mode="' + m[0] + '" aria-pressed="' + (i === 0) + '">' + m[1] + '</button>';
      }).join('') + '<button type="button" class="button pt-print" data-pt-print>พิมพ์หรือบันทึกเป็น PDF</button></div>';
    host.innerHTML = html.replace('<p class="field-note pt-scroll-note">', modes + '<p class="field-note pt-scroll-note">');
    var PD = window.PtData, grid = host.querySelector('.pt-grid'), legend = host.querySelector('[data-pt-legend]');
    var info = {};
    for (var z0 = 1; z0 <= 118; z0++) { try { info[z0] = PD ? T.details(z0, T.pubchemRow(PD, z0)) : null; } catch (err) { info[z0] = null; } }
    var STATES = [['s', 'ของแข็ง'], ['l', 'ของเหลว'], ['g', 'แก๊ส'], ['x', 'ยังไม่ทราบแน่ชัด (คาดการณ์)']];
    function enColor(v) { var t = Math.max(0, Math.min(1, (v - 0.7) / (3.98 - 0.7))); return 'hsl(' + Math.round(220 - 220 * t) + ' 80% ' + Math.round(86 - 14 * t) + '%)'; }
    function paint(mode) {
      grid.setAttribute('data-mode', mode);
      Array.prototype.forEach.call(host.querySelectorAll('[data-pt-mode]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pt-mode') === mode)); });
      Array.prototype.forEach.call(grid.querySelectorAll('.pt-cell'), function (b) {
        var d = info[Number(b.getAttribute('data-z'))];
        b.style.background = mode === 'en' ? (d && d.en !== null ? enColor(d.en) : '#e6e6e6') : '';
        b.className = b.className.replace(/ ?pt-s-\w/g, '') + (mode === 'state' && d && d.state ? ' pt-s-' + d.state : '');
      });
      if (mode === 'cat') legend.innerHTML = '<ul class="pt-legend" aria-label="สีตามหมวดธาตุ">' + T.CATEGORY_ORDER.map(function (k) { return '<li><span class="pt-sw pt-c-' + k + '"></span>' + esc(T.CATEGORIES[k].th) + '</li>'; }).join('') + '</ul>';
      else if (mode === 'state') legend.innerHTML = '<ul class="pt-legend" aria-label="สีตามสถานะ">' + STATES.map(function (s) { return '<li><span class="pt-sw pt-s-' + s[0] + '"></span>' + esc(s[1]) + '</li>'; }).join('') + '</ul>';
      else legend.innerHTML = '<div class="pt-grad"><span>0.79 ดึงอิเล็กตรอนน้อย</span><i style="background:linear-gradient(90deg,' + enColor(0.79) + ',' + enColor(2.4) + ',' + enColor(3.98) + ')"></i><span>3.98 ดึงมาก</span></div><p class="field-note">สีเทาคือ PubChem ไม่มีข้อมูลค่าอิเล็กโทรเนกาติวิตี</p>';
    }
    host.querySelector('.pt-modes').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
      if (b.hasAttribute('data-pt-print')) { window.print(); return; }
      paint(b.getAttribute('data-pt-mode'));
    });
    paint('cat');
    var detail = host.querySelector('[data-pt-detail]'), form = host.querySelector('[data-pt-search]');
    function show(z) {
      cur = z;
      Array.prototype.forEach.call(host.querySelectorAll('.pt-cell'), function (b) {
        var on = Number(b.getAttribute('data-z')) === z;
        b.classList.toggle('pt-sel', on); b.setAttribute('aria-pressed', String(on));
      });
      var r = T.element(z);
      detail.innerHTML = '<div class="pt-card"><div class="pt-card-sym pt-c-' + r.category + '"><small>' + r.z + '</small><b>' + esc(r.symbol) + '</b><span>' + esc(r.weightText) + '</span></div>' +
        '<div class="pt-card-body"><p class="answer"><strong>' + esc(r.th + ' (' + r.en + ')') + '</strong></p>' +
        '<p class="pt-pos">' + esc(r.position) + '</p>' +
        '<p class="pt-cat">หมวด ' + esc(r.categoryTh) + ' · มวลอะตอม ' + esc(r.weightText) + ' g/mol</p></div></div>' +
        (info[z] ? '<dl class="pt-props">' + info[z].items.map(function (it) { return '<div data-pt-prop="' + it.key + '"><dt>' + esc(it.label) + '</dt><dd><b>' + esc(it.value) + '</b><span>' + esc(it.note) + '</span></dd></div>'; }).join('') + '</dl>' +
          '<p class="field-note">ข้อมูลรายธาตุจาก PubChem (สถาบันสุขภาพแห่งชาติสหรัฐอเมริกา) ดึงเมื่อ ' + esc(PD.retrieved) + ' ช่องที่เขียนว่า ไม่มีข้อมูล คือ PubChem ไม่ได้ให้ค่าไว้</p>' : '<p class="field-note">โหลดข้อมูลรายธาตุไม่สำเร็จ</p>') +
        '<div class="tool-actions"><a class="button primary" href="/' + encodeURIComponent('คำนวณมวลโมเลกุล') + '/?f=' + encodeURIComponent(r.symbol) + '">ส่งไปคำนวณมวลโมเลกุล</a></div>' +
        '<details class="pt-how"><summary>วิธีหาหมู่และคาบของ' + esc(r.th) + '</summary><ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></details>';
    }
    host.querySelector('.pt-grid').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.pt-cell') : null;
      if (b) show(Number(b.getAttribute('data-z')));
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var z = T.findElement(val(form, 'q'));
      if (z === null) { detail.innerHTML = errHtml('ไม่พบธาตุที่ค้นหา ลองพิมพ์เลขอะตอม 1 ถึง 118 สัญลักษณ์ เช่น Fe หรือชื่อธาตุ'); return; }
      show(z);
      var b = host.querySelector('.pt-cell[data-z="' + z + '"]');
      if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    show(cur);
  }

  // ---------------- ตรีโกณมิติ ----------------
  var TRI_FIELDS = {
    SSS: [['a', 'ด้าน a'], ['b', 'ด้าน b'], ['c', 'ด้าน c']],
    SAS: [['a', 'ด้าน a'], ['C', 'มุม C (องศา อยู่ระหว่างด้าน a กับ b)'], ['b', 'ด้าน b']],
    ASA: [['A', 'มุม A (องศา)'], ['c', 'ด้าน c (อยู่ระหว่างมุม A กับ B)'], ['B', 'มุม B (องศา)']],
    AAS: [['A', 'มุม A (องศา)'], ['B', 'มุม B (องศา)'], ['a', 'ด้าน a (ตรงข้ามมุม A)']],
    SSA: [['a', 'ด้าน a'], ['b', 'ด้าน b'], ['A', 'มุม A (องศา ตรงข้ามด้าน a)']]
  };
  var TRI_DEFAULT = { SSS: { a: '3', b: '4', c: '5' }, SAS: { a: '5', C: '60', b: '8' }, ASA: { A: '40', c: '10', B: '60' }, AAS: { A: '40', B: '60', a: '10' }, SSA: { a: '5', b: '7', A: '40' } };
  // 15 Dec 2026 (P2): รูปสามเหลี่ยมตามสัดส่วนจริงและพื้นที่ด้วยสูตรเฮรอน (P2Tools)
  function triExtra(s) {
    var P = window.P2Tools;
    if (!P) return '';
    try {
      var h = P.heron(s.a, s.b, s.c);
      return '<figure class="tri-fig">' + P.triangleSvg(s) + '<figcaption>รูปตามสัดส่วนจริงของคำตอบนี้</figcaption></figure>' +
        '<h3 class="sub-h">ตรวจพื้นที่อีกวิธีด้วยสูตรเฮรอน</h3>' + stepsHtml(h.steps);
    } catch (e) { return ''; }
  }
  function mountTrig(host) {
    tabs(host, [
      { label: 'สามเหลี่ยมมุมฉาก', html:
        '<form class="sci-form" data-tr-right novalidate><p class="field-note">มุมฉากอยู่ที่มุม C ด้าน c ยาวที่สุด กรอกค่าที่รู้อย่างน้อย 2 ค่า (มีด้านอย่างน้อย 1 ด้าน) เว้นช่องที่เหลือให้เครื่องหาให้ ถ้ากรอกเกิน เครื่องจะตรวจว่าค่าที่เหลือตรงกันไหม</p><div class="form-grid two">' +
        fld('ด้าน a (ตรงข้ามมุม A)', 'a', '3') + fld('ด้าน b (ตรงข้ามมุม B)', 'b', '4') + fld('ด้าน c (ด้านตรงข้ามมุมฉาก)', 'c', '') + fld('มุม A (องศา)', 'A', '') + fld('มุม B (องศา)', 'B', '') +
        '</div><div class="tool-actions"><button class="button primary" type="submit">คำนวณสามเหลี่ยมมุมฉาก</button><button class="button" type="button" data-clear>ล้างค่า</button></div></form><div class="result" data-result></div>',
        mount: function (pane) {
          var form = pane.querySelector('form'), out = pane.querySelector('[data-result]');
          pane.querySelector('[data-clear]').addEventListener('click', function () {
            ['a', 'b', 'c', 'A', 'B'].forEach(function (k) { form.elements[k].value = ''; });
            out.innerHTML = '';
            form.elements.a.focus();
          });
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            try {
              var r = T.rightTriangle({ a: optNum(form, 'a'), b: optNum(form, 'b'), c: optNum(form, 'c'), A: optNum(form, 'A'), B: optNum(form, 'B') });
              out.innerHTML = '<p class="answer"><strong>' + esc('c = ' + r.text.c + ' · A = ' + r.text.A + ' · B = ' + r.text.B) + '</strong></p>' +
                dl([['ด้าน a', r.text.a], ['ด้าน b', r.text.b], ['ด้าน c', r.text.c], ['มุม A', r.text.A], ['มุม B', r.text.B], ['พื้นที่', r.text.area]]) + stepsHtml(r.steps) + triExtra({ a: r.a, b: r.b, c: r.c, A: r.A, B: r.B, C: 90 });
            } catch (err) { out.innerHTML = errHtml(err.message); }
          });
        } },
      { label: 'สามเหลี่ยมทั่วไป', html:
        '<form class="sci-form" data-tr-gen novalidate>' + sel('โจทย์ที่ให้มา', 'mode', [['SSS', 'รู้ 3 ด้าน (SSS)'], ['SAS', 'รู้ 2 ด้านกับมุมระหว่างด้าน (SAS)'], ['ASA', 'รู้ 2 มุมกับด้านที่อยู่ระหว่างมุม (ASA)'], ['AAS', 'รู้ 2 มุมกับด้านที่ไม่อยู่ระหว่างมุม (AAS)'], ['SSA', 'รู้ 2 ด้านกับมุมที่ไม่อยู่ระหว่างด้าน (SSA)']], 'SSS') +
        '<div class="form-grid" data-tr-fields></div><div class="tool-actions"><button class="button primary" type="submit">คำนวณสามเหลี่ยม</button></div></form><div class="result" data-result></div>',
        mount: function (pane) {
          var form = pane.querySelector('form'), out = pane.querySelector('[data-result]'), box = pane.querySelector('[data-tr-fields]');
          function fields() {
            var m = val(form, 'mode');
            box.innerHTML = TRI_FIELDS[m].map(function (f) { return fld(f[1], f[0], TRI_DEFAULT[m][f[0]]); }).join('');
          }
          form.elements.mode.addEventListener('change', function () { fields(); out.innerHTML = ''; });
          fields();
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            try {
              var m = val(form, 'mode'), v = {};
              TRI_FIELDS[m].forEach(function (f) { v[f[0]] = reqNum(form, f[0], f[1]); });
              var r = T.triangle(m, v);
              if (r.count === 0) { out.innerHTML = errHtml(r.message) + stepsHtml(r.steps); return; }
              out.innerHTML = '<p class="answer"><strong>' + (r.count === 1 ? 'มี 1 คำตอบ' : 'มี 2 คำตอบ') + '</strong></p>' + r.solutions.map(function (s, i) {
                return '<section>' + (r.count > 1 ? '<h3>คำตอบที่ ' + (i + 1) + '</h3>' : '') +
                  dl([['ด้าน a', s.text.a], ['ด้าน b', s.text.b], ['ด้าน c', s.text.c], ['มุม A', s.text.A], ['มุม B', s.text.B], ['มุม C', s.text.C], ['พื้นที่', s.text.area]]) + stepsHtml(s.steps) + triExtra(s) + '</section>';
              }).join('');
            } catch (err) { out.innerHTML = errHtml(err.message); }
          });
        } },
      { label: 'sin cos tan ของมุม', html:
        '<form class="sci-form" data-tr-val novalidate><div class="form-grid two">' + fld('ขนาดมุม', 'x', '150', 'เช่น 150 หรือ pi/6') + sel('หน่วย', 'unit', [['deg', 'องศา'], ['rad', 'เรเดียน']], 'deg') +
        '</div><p class="field-note">หน่วยเรเดียนพิมพ์เป็นตัวเลขหรือรูป π ได้ เช่น 1.5 หรือ pi/6 หรือ 2pi/3</p><div class="tool-actions"><button class="button primary" type="submit">หาค่า sin cos tan</button></div></form><div class="result" data-result></div>',
        mount: function (pane) {
          var form = pane.querySelector('form'), out = pane.querySelector('[data-result]');
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            try {
              var r = T.trigValues(val(form, 'x'), val(form, 'unit'));
              out.innerHTML = '<p class="answer"><strong>' + esc('sin = ' + r.sin.text) + '</strong></p>' +
                dl([['มุม (องศา)', r.degText], ['มุม (เรเดียน)', r.radText], ['sin', r.sin.text], ['cos', r.cos.text], ['tan', r.tan.text]]) + stepsHtml(r.steps);
            } catch (err) { out.innerHTML = errHtml(err.message); }
          });
        } }
    ]);
  }

  // ---------------- ตัวเก็บประจุ ----------------
  var CAP_UNIT_OPTS = [['pF', 'pF'], ['nF', 'nF'], ['µF', 'µF']];
  var CAP_ALL_OPTS = [['pF', 'pF'], ['nF', 'nF'], ['µF', 'µF'], ['mF', 'mF'], ['F', 'F']];
  function capRow(i, v, u) {
    return '<div class="form-grid two" data-row>' + fld('ตัวที่ ' + (i + 1), 'v' + i, v) + sel('หน่วย', 'u' + i, CAP_UNIT_OPTS, u) + '</div>';
  }
  function mountCap(host) {
    tabs(host, [
      { label: 'อ่านรหัสตัวเก็บประจุ', html:
        '<form class="sci-form" data-cap-code novalidate>' + fld('รหัสบนตัวเก็บประจุ', 'code', '104', 'เช่น 104 หรือ 473J') +
        '<p class="field-note">เลข 3 หลัก ตามด้วยตัวอักษรค่าคลาดเคลื่อนหรือไม่มีก็ได้ รองรับตัวอักษร B C D F G J K M Z</p><div class="tool-actions"><button class="button primary" type="submit">อ่านค่า</button></div></form><div class="result" data-result></div>',
        mount: function (pane) {
          var form = pane.querySelector('form'), out = pane.querySelector('[data-result]');
          function run() {
            try {
              var r = T.decodeCap(val(form, 'code'));
              var rows = [['พิโกฟารัด', r.text.pf], ['นาโนฟารัด', r.text.nf], ['ไมโครฟารัด', r.text.uf]];
              if (r.tol) rows.push(['ค่าคลาดเคลื่อน', r.tol.label], ['ค่าจริงอยู่ระหว่าง', r.tol.min + ' ถึง ' + r.tol.max]);
              out.innerHTML = '<p class="answer"><strong>' + esc(r.text.pf + ' = ' + r.text.nf + ' = ' + r.text.uf) + '</strong></p>' + dl(rows) + stepsHtml(r.steps);
            } catch (err) { out.innerHTML = errHtml(err.message); }
          }
          form.addEventListener('submit', function (ev) { ev.preventDefault(); run(); });
          run();
        } },
      { label: 'แปลงหน่วย pF nF µF', html:
        '<form class="sci-form" data-cap-conv novalidate><div class="form-grid two">' + fld('ค่าความจุ', 'v', '0.1') + sel('หน่วย', 'u', CAP_ALL_OPTS, 'µF') +
        '</div><div class="tool-actions"><button class="button primary" type="submit">แปลงหน่วย</button></div></form><div class="result" data-result></div>',
        mount: function (pane) {
          var form = pane.querySelector('form'), out = pane.querySelector('[data-result]');
          function run() {
            try {
              var r = T.convertCap(reqNum(form, 'v', 'ค่าความจุ'), val(form, 'u'));
              out.innerHTML = '<p class="answer"><strong>' + esc(r.text.pF + ' = ' + r.text.nF + ' = ' + r.text['µF']) + '</strong></p>' + stepsHtml(r.steps);
            } catch (err) { out.innerHTML = errHtml(err.message); }
          }
          form.addEventListener('submit', function (ev) { ev.preventDefault(); run(); });
          run();
        } },
      { label: 'ต่ออนุกรม ขนาน', html:
        '<form class="sci-form" data-cap-comb novalidate>' + sel('การต่อ', 'mode', [['series', 'อนุกรม (1/C = Σ 1/Ci)'], ['parallel', 'ขนาน (C = Σ Ci)']], 'series') +
        '<div data-rows></div><div class="tool-actions"><button class="button" type="button" data-add>+ เพิ่มตัวที่</button><button class="button" type="button" data-del>ลบตัวสุดท้าย</button><button class="button primary" type="submit">คำนวณความจุรวม</button></div></form><div class="result" data-result></div>',
        mount: function (pane) {
          var form = pane.querySelector('form'), out = pane.querySelector('[data-result]'), rows = pane.querySelector('[data-rows]');
          var n = 2, init = [['10', 'µF'], ['22', 'nF']];
          function draw(keep) {
            var cur = keep || [];
            rows.innerHTML = '';
            var html = '';
            for (var i = 0; i < n; i++) html += capRow(i, cur[i] ? cur[i][0] : (init[i] ? init[i][0] : '1'), cur[i] ? cur[i][1] : (init[i] ? init[i][1] : 'µF'));
            rows.innerHTML = html;
          }
          function snap() { var s = []; for (var i = 0; i < n; i++) s.push([val(form, 'v' + i), val(form, 'u' + i)]); return s; }
          draw();
          pane.querySelector('[data-add]').addEventListener('click', function () { if (n < 6) { var s = snap(); n++; draw(s); } });
          pane.querySelector('[data-del]').addEventListener('click', function () { if (n > 2) { var s = snap(); n--; draw(s); } });
          function run() {
            try {
              var list = [];
              for (var i = 0; i < n; i++) list.push({ value: reqNum(form, 'v' + i, 'ความจุตัวที่ ' + (i + 1)), unit: val(form, 'u' + i) });
              var r = T.combineCap(val(form, 'mode'), list);
              out.innerHTML = '<p class="answer"><strong>' + esc('ความจุรวม ' + r.text) + '</strong></p>' + stepsHtml(r.steps);
            } catch (err) { out.innerHTML = errHtml(err.message); }
          }
          form.addEventListener('submit', function (ev) { ev.preventDefault(); run(); });
          run();
        } }
    ]);
  }

  // ---------------- วงจรอนุกรม-ขนาน ----------------
  var R_UNIT_OPTS = [['Ω', 'Ω'], ['kΩ', 'kΩ'], ['MΩ', 'MΩ']];
  function mountCircuit(host) {
    host.innerHTML = '<form class="sci-form" data-cir novalidate>' + sel('การต่อตัวต้านทาน', 'mode', [['series', 'อนุกรม'], ['parallel', 'ขนาน']], 'series') +
      fld('แรงดันของแหล่งจ่าย V (โวลต์)', 'volts', '12') + '<div data-rows></div>' +
      '<div class="tool-actions"><button class="button" type="button" data-add>+ เพิ่มตัวต้านทาน</button><button class="button" type="button" data-del>ลบตัวสุดท้าย</button><button class="button primary" type="submit">คำนวณวงจร</button></div></form><div class="result" data-result></div>';
    var form = host.querySelector('form'), out = host.querySelector('[data-result]'), rows = host.querySelector('[data-rows]');
    var n = 3, init = [['1', 'kΩ'], ['2.2', 'kΩ'], ['3.3', 'kΩ']];
    function rowHtml(i, v, u) { return '<div class="form-grid two" data-row>' + fld('R' + (i + 1), 'v' + i, v) + sel('หน่วย', 'u' + i, R_UNIT_OPTS, u) + '</div>'; }
    function draw(keep) {
      var cur = keep || [], html = '';
      for (var i = 0; i < n; i++) html += rowHtml(i, cur[i] ? cur[i][0] : (init[i] ? init[i][0] : '1'), cur[i] ? cur[i][1] : (init[i] ? init[i][1] : 'kΩ'));
      rows.innerHTML = html;
    }
    function snap() { var s = []; for (var i = 0; i < n; i++) s.push([val(form, 'v' + i), val(form, 'u' + i)]); return s; }
    draw();
    host.querySelector('[data-add]').addEventListener('click', function () { if (n < 6) { var s = snap(); n++; draw(s); } });
    host.querySelector('[data-del]').addEventListener('click', function () { if (n > 2) { var s = snap(); n--; draw(s); } });
    function run() {
      try {
        var ohms = [];
        for (var i = 0; i < n; i++) ohms.push(T.toOhms(reqNum(form, 'v' + i, 'ค่า R' + (i + 1)), val(form, 'u' + i)));
        var v = reqNum(form, 'volts', 'แรงดัน V');
        var r = T.circuit(val(form, 'mode'), ohms, v);
        var table = rowsTable(['ตัวที่', 'R', 'แรงดันตกคร่อม', 'กระแส', 'กำลังไฟ'], r.rowText.map(function (t, i) { return ['R' + (i + 1), t.R, t.V, t.I, t.P]; }));
        out.innerHTML = '<p class="answer"><strong>' + esc('R รวม = ' + r.total.text.R + ' · I รวม = ' + r.total.text.I) + '</strong></p>' +
          dl([['ความต้านทานรวม', r.total.text.R], ['กระแสรวม', r.total.text.I], ['กำลังไฟรวม', r.total.text.P], ['แรงดันแหล่งจ่าย', r.total.text.V]]) + table + stepsHtml(r.steps);
      } catch (err) { out.innerHTML = errHtml(err.message); }
    }
    form.addEventListener('submit', function (ev) { ev.preventDefault(); run(); });
    run();
  }

  function mountAll() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-pt-tool]'), mountPtable);
    Array.prototype.forEach.call(document.querySelectorAll('[data-trig-tool]'), mountTrig);
    Array.prototype.forEach.call(document.querySelectorAll('[data-cap-tool]'), mountCap);
    Array.prototype.forEach.call(document.querySelectorAll('[data-circuit-tool]'), mountCircuit);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll); else mountAll();
})();
