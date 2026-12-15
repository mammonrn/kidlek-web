/* หน้าจอเครื่องมือไฟฟ้า (ใช้ window.ElecTools): [data-ac-tool] แอร์กินไฟ · [data-resistor-tool] ค่าสีตัวต้านทาน · [data-wire-tool] ขนาดสายไฟ */
(function () {
  'use strict';
  var E = window.ElecTools;
  if (!E) return;
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function stepsHtml(list) {
    return '<h3>วิธีทำ</h3><ol class="steps">' + list.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
  }
  function showError(out, msg) { out.innerHTML = '<p class="sci-error" role="alert">' + esc(msg) + '</p>'; out.hidden = false; }

  // ---------------- แอร์กินไฟ ----------------
  function mountAc(form) {
    var out = form.querySelector('[data-result]');
    var $ = function (name) { return form.querySelector('[data-ac-' + name + ']'); };
    function syncSeer() {
      var type = $('type').value, btu = E.num($('btu').value);
      if (type === 'custom') return;
      var seer = E.label5Seer(type, btu > 0 ? btu : 12000);
      $('seer').value = seer === null ? '' : E.trim(seer, 2);
    }
    $('type').addEventListener('change', syncSeer);
    $('btu').addEventListener('input', syncSeer);
    $('seer').addEventListener('input', function () { $('type').value = 'custom'; });
    function syncMode() {
      var bill = $('mode') && $('mode').value === 'bill';
      Array.prototype.forEach.call(form.querySelectorAll('[data-ac-billfield]'), function (el) { el.hidden = !bill; });
      if ($('flat')) $('flat').hidden = bill;
    }
    if ($('mode')) { $('mode').addEventListener('change', syncMode); syncMode(); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      try {
        var billMode = $('mode') && $('mode').value === 'bill';
        var r = E.acPower(E.num($('btu').value), E.num($('seer').value), E.num($('hours').value), E.num($('days').value), billMode ? 0 : E.num($('rate').value));
        if (billMode) {
          var B = window.BillTools, U = window.BillUI;
          if (!B || !U) throw new Error('โหลดอัตราค่าไฟไม่สำเร็จ ลองรีเฟรชหน้า');
          var x = B.extra(r.kwh, E.num($('other').value), $('billtype').value);
          out.innerHTML = '<p class="answer"><strong>กินไฟประมาณ ' + esc(r.text.watt) + ' วัตต์ ค่าไฟส่วนของแอร์ประมาณ ' + B.money(x.extra) + ' บาทต่อเดือน</strong></p>' +
            '<dl class="sci-rows"><dt>หน่วยไฟของแอร์ต่อเดือน</dt><dd>' + esc(r.text.kwh) + ' หน่วย (kWh)</dd>' +
            '<dt>บิลเมื่อไม่มีแอร์</dt><dd>' + B.money(x.without.total) + ' บาท</dd>' +
            '<dt>บิลเมื่อมีแอร์</dt><dd>' + B.money(x.withAppliance.total) + ' บาท</dd></dl>' +
            (x.withAppliance.warning ? '<p class="field-note" role="status">' + esc(x.withAppliance.warning) + '</p>' : '') +
            '<h3>บิลเมื่อมีแอร์ แยกรายการ</h3>' + U.rows(x.withAppliance) +
            stepsHtml(r.steps.slice(0, -1).concat(['บิลเมื่อไม่มีแอร์ (' + esc(x.without.units.toLocaleString('en-US')) + ' หน่วย) = ' + B.money(x.without.total) + ' บาท'],
              x.withAppliance.steps.map(function (s) { return 'บิลเมื่อมีแอร์: ' + s; }),
              ['ค่าไฟส่วนของแอร์ = ' + B.money(x.withAppliance.total) + ' − ' + B.money(x.without.total) + ' = ' + B.money(x.extra) + ' บาท'])) +
            '<p class="field-note">คิดค่าไฟจากหน่วยของแอร์ที่แสดง (ปัดทศนิยม 1 ตำแหน่ง) เพื่อให้คิดตามวิธีทำได้ วัตต์จาก SEER เป็นค่าเฉลี่ยตลอดฤดูกาล ตอนเริ่มเปิดหรือวันที่ร้อนจัดแอร์ดึงไฟมากกว่านี้ได้</p>';
          out.hidden = false;
          return;
        }
        out.innerHTML = '<p class="answer"><strong>กินไฟประมาณ ' + esc(r.text.watt) + ' วัตต์</strong></p>' +
          '<dl class="sci-rows"><dt>หน่วยไฟต่อเดือน</dt><dd>' + esc(r.text.kwh) + ' หน่วย (kWh)</dd>' +
          '<dt>ค่าไฟต่อเดือน</dt><dd>' + esc(r.text.cost) + ' บาท</dd></dl>' + stepsHtml(r.steps) +
          '<p class="field-note">วัตต์จาก SEER เป็นค่าเฉลี่ยตลอดฤดูกาล ตอนเริ่มเปิดหรือวันที่ร้อนจัดแอร์ดึงไฟมากกว่านี้ได้</p>';
        out.hidden = false;
      } catch (err) { showError(out, err.message); }
    });
    syncSeer();
  }

  // ---------------- ขนาดสายไฟ ----------------
  function mountWire(form) {
    var out = form.querySelector('[data-result]');
    var $ = function (name) { return form.querySelector('[data-wire-' + name + ']'); };
    $('phase').addEventListener('change', function () { $('volts').value = String(E.DEFAULT_VOLTS[$('phase').value]); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      try {
        var r = E.wireSize({ watts: E.num($('watts').value), phase: Number($('phase').value), volts: E.num($('volts').value),
          pf: E.num($('pf').value), group: Number($('group').value), core: $('core').value });
        out.innerHTML = r.over
          ? '<p class="sci-error" role="alert">' + esc(r.message) + '</p>' + stepsHtml(r.steps)
          : '<p class="answer"><strong>สาย ' + esc(r.sizeText) + ' · เบรกเกอร์ ' + esc(r.breaker) + ' A</strong></p>' +
            '<dl class="sci-rows"><dt>กระแสใช้งาน</dt><dd>' + esc(r.ampsText) + '</dd><dt>สายรับกระแสได้</dt><dd>' + esc(r.iz) + ' A</dd></dl>' + stepsHtml(r.steps) +
            '<p class="field-note">เป็นค่าเบื้องต้นจากตาราง ให้ช่างไฟตรวจหน้างานก่อนติดตั้งทุกครั้ง</p>';
        out.hidden = false;
      } catch (err) { showError(out, err.message); }
    });
  }

  // ---------------- ค่าสีตัวต้านทาน ----------------
  function resistorSvg(bands) {
    var n = bands.length, xs = [];
    var start = 92, gap = n === 4 ? 26 : 20;
    for (var i = 0; i < n; i++) xs.push(start + i * gap + (i === n - 1 ? 18 : 0)); // แถบสุดท้ายเว้นห่าง
    var rects = bands.map(function (id, i) {
      var c = E.BY_ID[id];
      if (!c.hex) return '';
      return '<rect x="' + xs[i] + '" y="18" width="12" height="44" fill="' + c.hex + '" stroke="#00000033"/>';
    }).join('');
    return '<svg class="resistor-svg" viewBox="0 0 320 80" role="img" aria-label="ภาพตัวต้านทานตามสีที่เลือก">' +
      '<line x1="0" y1="40" x2="320" y2="40" stroke="#9e9e9e" stroke-width="4"/>' +
      '<rect x="70" y="14" width="180" height="52" rx="22" fill="#e8d3a9" stroke="#b39b6e"/>' + rects + '</svg>';
  }
  var ROLE_TH = { digit: 'ตัวเลข', mult: 'ตัวคูณ', tol: 'ค่าคลาดเคลื่อน', tcr: 'สัมประสิทธิ์อุณหภูมิ' };
  var DEFAULTS = {
    4: ['yellow', 'violet', 'red', 'gold'],
    5: ['brown', 'black', 'black', 'brown', 'brown'],
    6: ['red', 'red', 'black', 'black', 'brown', 'brown']
  };
  // 15 Dec 2026 (P2-ข): วิธีทำค่าต่ำสุด สูงสุด และผลของอุณหภูมิ (ppm/°C = ppm/K)
  function ohmPlain(x, like) { return E.ohmText(x, like); }
  function minMaxSteps(r) {
    var d = r.ohms * r.tol / 100;
    return ['ค่าคลาดเคลื่อน ' + r.tolText + ' ของ ' + r.text + ' = ' + ohmPlain(r.ohms) + ' × ' + r.tol + ' ÷ 100 = ' + ohmPlain(d, r.ohms),
      'ค่าต่ำสุด = ' + r.text + ' − ' + ohmPlain(d, r.ohms) + ' = ' + r.min + ' · ค่าสูงสุด = ' + r.text + ' + ' + ohmPlain(d, r.ohms) + ' = ' + r.max];
  }
  function tcrSteps(r) {
    var dR = r.ohms * r.tcr * 10 / 1e6;
    return ['แถบที่ 6 บอกว่าค่าความต้านทานเปลี่ยน ' + r.tcr + ' ppm (ส่วนในล้านส่วน) ต่ออุณหภูมิที่เปลี่ยน 1 °C หน่วยนี้เท่ากับ ppm/K',
      'ตัวอย่าง อุณหภูมิสูงขึ้น 10 °C ค่าเปลี่ยนได้ถึง ' + r.text + ' × ' + r.tcr + ' × 10 ÷ 1,000,000 = ' + E.ohmText(dR, r.ohms)];
  }
  function mountResistor(host) {
    var state = { n: 4, bands: DEFAULTS[4].slice() };
    host.innerHTML = '<div class="sci-cats" role="tablist">' + [4, 5, 6].map(function (n) {
      return '<button class="button" type="button" role="tab" data-band-count="' + n + '" aria-selected="false">' + n + ' แถบ</button>';
    }).join('') + '</div><div data-res-picture></div><div class="form-grid two" data-res-selects></div><div class="result" data-result></div>';
    var pic = host.querySelector('[data-res-picture]'), sel = host.querySelector('[data-res-selects]'), out = host.querySelector('[data-result]');
    function render() {
      var roles = E.layout(state.n), digitNo = 0;
      sel.innerHTML = roles.map(function (role, i) {
        var label = 'แถบที่ ' + (i + 1) + ' ' + ROLE_TH[role] + (role === 'digit' ? ' ' + (++digitNo) : '');
        var opts = E.choices(role, i, state.n).map(function (c) {
          var v = role === 'digit' ? c.digit : role === 'mult' ? '× 10' + String(c.mult).replace('-', '⁻').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'.charAt(Number(d)); }) : role === 'tol' ? '±' + c.tol + '%' : c.tcr + ' ppm/K';
          return '<option value="' + c.id + '"' + (c.id === state.bands[i] ? ' selected' : '') + '>' + esc(c.th + ' (' + v + ')') + '</option>';
        }).join('');
        return '<label class="field">' + esc(label) + '<select class="select" data-band="' + i + '">' + opts + '</select></label>';
      }).join('');
      Array.prototype.forEach.call(sel.querySelectorAll('select'), function (s) {
        s.addEventListener('change', function () { state.bands[Number(s.getAttribute('data-band'))] = s.value; update(); });
      });
      Array.prototype.forEach.call(host.querySelectorAll('[data-band-count]'), function (b) {
        b.setAttribute('aria-selected', String(Number(b.getAttribute('data-band-count')) === state.n));
      });
      update();
    }
    function update() {
      pic.innerHTML = resistorSvg(state.bands);
      try {
        var r = E.resistor(state.bands);
        out.innerHTML = '<p class="answer"><strong>' + esc(r.text) + ' ' + esc(r.tolText) + '</strong></p>' +
          '<dl class="sci-rows"><dt>ค่าต่ำสุด</dt><dd>' + esc(r.min) + '</dd><dt>ค่าสูงสุด</dt><dd>' + esc(r.max) + '</dd>' +
          (r.tcr !== null ? '<dt>สัมประสิทธิ์อุณหภูมิ</dt><dd>' + esc(r.tcr) + ' ppm/°C</dd>' : '') + '</dl>' +
          stepsHtml(r.steps.concat(minMaxSteps(r), r.tcr !== null ? tcrSteps(r) : []));
      } catch (err) { showError(out, err.message); }
    }
    Array.prototype.forEach.call(host.querySelectorAll('[data-band-count]'), function (b) {
      b.addEventListener('click', function () { state.n = Number(b.getAttribute('data-band-count')); state.bands = DEFAULTS[state.n].slice(); render(); });
    });
    render();
  }

  window.ElecUI = { resistorSvg: resistorSvg };
  function mountAll() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-ac-tool]'), mountAc);
    Array.prototype.forEach.call(document.querySelectorAll('[data-resistor-tool]'), mountResistor);
    Array.prototype.forEach.call(document.querySelectorAll('[data-wire-tool]'), mountWire);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll); else mountAll();
})();
