/* หน้าจอคิดค่าไฟแบบบิลจริง [data-bill-tool] (ใช้ window.BillTools + window.TariffData) */
(function () {
  'use strict';
  var B = window.BillTools;
  if (!B || !window.TariffData) return;
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v) { var s = String(v == null ? '' : v).replace(/[,\s]/g, ''); return s === '' ? NaN : Number(s); }
  function rows(r) {
    return '<dl class="sci-rows">' +
      '<dt>ค่าพลังงานไฟฟ้า</dt><dd>' + B.money(r.energy) + ' บาท</dd>' +
      '<dt>ค่าบริการรายเดือน</dt><dd>' + B.money(r.service) + ' บาท</dd>' +
      '<dt>ค่าไฟฐาน</dt><dd>' + B.money(r.base) + ' บาท</dd>' +
      '<dt>ค่า Ft</dt><dd>' + B.money(r.ft) + ' บาท</dd>' +
      '<dt>VAT 7%</dt><dd>' + B.money(r.vat) + ' บาท</dd>' +
      '<dt>รวมจ่าย</dt><dd><b>' + B.money(r.total) + ' บาท</b></dd></dl>';
  }
  function steps(list) {
    return '<h3>วิธีทำ</h3><ol class="steps">' + list.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
  }
  window.BillUI = { rows: rows, steps: steps, num: num, esc: esc };
  Array.prototype.forEach.call(document.querySelectorAll('[data-bill-tool]'), function (form) {
    var out = form.querySelector('[data-result]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      try {
        var ftIn = form.querySelector('[data-bill-ft]'), ftSt = ftIn ? num(ftIn.value) : NaN;
        if (ftIn && isNaN(ftSt)) throw new Error('กรอกค่า Ft เป็นตัวเลข หน่วยสตางค์ต่อหน่วย เช่น 16.23');
        var r = B.bill(num(form.querySelector('[data-bill-units]').value), form.querySelector('[data-bill-type]').value, undefined, ftIn ? ftSt / 100 : undefined);
        out.innerHTML = '<p class="answer"><strong>ค่าไฟรวม ' + B.money(r.total) + ' บาท</strong></p><p>' + esc(r.typeName) + ' ใช้ไฟ ' + esc(r.units.toLocaleString('en-US')) + ' หน่วย</p>' + (r.warning ? '<p class="field-note" role="status">' + esc(r.warning) + '</p>' : '') + rows(r) + steps(r.steps);
      } catch (err) { out.innerHTML = '<p class="sci-error" role="alert">' + esc(err.message) + '</p>'; }
      out.hidden = false;
    });
  });
})();
