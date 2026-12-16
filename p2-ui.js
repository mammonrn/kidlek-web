/* ชุด P2 (15 Dec 2026): หน้าจอของฟังก์ชันใหม่ ใช้ P2Tools (p2-tools.js ร่างโดย gpt ตรวจโดย Claude)
 * [data-p2-area-rect] [data-p2-area-text] ไร่-งาน-ตารางวา · [data-p2-pct-base] [data-p2-pct-pl] เปอร์เซ็นต์
 * [data-p2-fuel-rev] ค่าน้ำมันย้อนกลับ · [data-p2-appl] ค่าไฟหลายเครื่อง · เสริมผลของหน้าแปลงหน่วย และ ครน-หรม */
(function () {
  'use strict';
  var P = window.P2Tools;
  if (!P) return;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function stepsHtml(list) { return list && list.length ? '<ol class="steps">' + list.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' : ''; }
  function show(el, html) { el.hidden = false; el.innerHTML = html; }
  function fail(el, e) { show(el, '<strong class="calc-error">คำนวณไม่ได้</strong><p>' + esc(e && e.message ? e.message : 'ตรวจข้อมูลอีกครั้ง') + '</p>'); }
  function num(el, name, opt) {
    var s = String(el.value).replace(/,/g, '').trim();
    if (s === '' && opt) return null;
    if (s === '' || !isFinite(Number(s))) throw new Error('กรอก' + name + ' เป็นตัวเลข');
    return Number(s);
  }
  function money(x) { return Number(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function form(sel, run) {
    $$(sel).forEach(function (f) {
      var out = $('[data-p2-out]', f);
      f.addEventListener('submit', function (e) { e.preventDefault(); try { show(out, run(f)); } catch (x) { fail(out, x); } });
    });
  }
  function dl(rows) { return '<dl class="sci-rows">' + rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>'; }

  // ---------- ไร่-งาน-ตารางวา ----------
  function areaOut(r, f) {
    var price = num($('[data-p2-price]', f), 'ราคาต่อตารางวา', true), st = r.steps.slice(), extra = [];
    if (price !== null) { var lp = P.landPrice(r.totalWa, price); st = st.concat(lp.steps); extra.push(['ราคาที่ดิน', money(lp.total) + ' บาท']); }
    st.push('เฮกตาร์ = ' + P.fmt(r.sqm) + ' ÷ 10,000 = ' + P.fmt(r.hectare, 4) + ' เฮกตาร์', 'เอเคอร์ = ' + P.fmt(r.sqm) + ' ÷ 4,046.8564224 = ' + P.fmt(r.acre, 4) + ' เอเคอร์');
    return '<strong>' + esc(r.text) + '</strong>' + dl([['รวม', P.fmt(r.totalWa, 2) + ' ตารางวา'], ['ตารางเมตร', P.fmt(r.sqm, 2)], ['เฮกตาร์', P.fmt(r.hectare, 4)], ['เอเคอร์', P.fmt(r.acre, 4)]].concat(extra)) + stepsHtml(st);
  }
  form('[data-p2-area-rect]', function (f) { return areaOut(P.raiFromRect(num($('[data-p2-w]', f), 'ความกว้าง'), num($('[data-p2-l]', f), 'ความยาว')), f); });
  form('[data-p2-area-text]', function (f) { return areaOut(P.raiFromText($('[data-p2-rnw]', f).value), f); });

  // ฟอร์มเดิมของหน้านี้ใช้ปุ่ม type=button กด Enter ในช่องแล้วหน้าโหลดใหม่ จึงให้ Enter = รวมพื้นที่
  $$('[data-area-form]').forEach(function (f) {
    f.addEventListener('submit', function (e) { e.preventDefault(); var b = $('[data-area-calc]', f); if (b) b.click(); });
  });

  // ---------- เปอร์เซ็นต์ ----------
  form('[data-p2-pct-base]', function (f) {
    var part = num($('[data-p2-part]', f), 'จำนวนที่รู้'), pct = num($('[data-p2-pct]', f), 'เปอร์เซ็นต์');
    if (pct <= 0) throw new Error('เปอร์เซ็นต์ต้องมากกว่า 0');
    if (part < 0) throw new Error('จำนวนที่รู้ต้องไม่ติดลบ');
    var r = P.baseFromPercent(part, pct);
    return '<strong>เลขเต็ม = ' + esc(P.fmt(r.base, 4)) + '</strong>' + stepsHtml(r.steps);
  });
  form('[data-p2-pct-pl]', function (f) {
    var r = P.profitLoss(num($('[data-p2-cost]', f), 'ราคาทุน'), num($('[data-p2-sell]', f), 'ราคาขาย'));
    var head = r.kind === 'even' ? 'เท่าทุน ไม่กำไรไม่ขาดทุน' : (r.kind === 'profit' ? 'กำไร ' : 'ขาดทุน ') + P.fmt(Math.abs(r.diff), 2) + ' บาท คิดเป็น ' + P.fmt(Math.abs(r.pct), 2) + '%';
    return '<strong>' + esc(head) + '</strong><p class="field-note">เปอร์เซ็นต์กำไรขาดทุนคิดจากราคาทุน</p>' + stepsHtml(r.steps);
  });

  // ---------- ค่าน้ำมันย้อนกลับ ----------
  $$('[data-p2-fuel-rev]').forEach(function (f) {
    var mode = $('[data-p2-fmode]', f), sync = function () {
      $$('[data-p2-fneed]', f).forEach(function (el) { el.hidden = mode.value !== 'need'; });
      $$('[data-p2-feco]', f).forEach(function (el) { el.hidden = mode.value !== 'eco'; });
      $('[data-p2-out]', f).hidden = true;
    };
    mode.addEventListener('change', sync); sync();
  });
  form('[data-p2-fuel-rev]', function (f) {
    var d = num($('[data-p2-fkm]', f), 'ระยะทาง');
    if ($('[data-p2-fmode]', f).value === 'eco') {
      var e = P.fuelEconomy(d, num($('[data-p2-flit]', f), 'จำนวนลิตร'));
      return '<strong>' + esc(P.fmt(e.kmpl, 2)) + ' กิโลเมตรต่อลิตร · ' + esc(P.fmt(e.l100, 2)) + ' ลิตรต่อ 100 กิโลเมตร</strong>' + stepsHtml(e.steps);
    }
    var t = P.fuelTrip(d, num($('[data-p2-frate]', f), 'อัตราสิ้นเปลือง'), $('[data-p2-funit]', f).value);
    return '<strong>ต้องใช้น้ำมันประมาณ ' + esc(P.fmt(t.litres, 2)) + ' ลิตร</strong>' + stepsHtml(t.steps);
  });

  // ---------- ค่าไฟหลายเครื่อง ----------
  $$('[data-p2-appl]').forEach(function (f) {
    var rows = $('[data-p2-rows]', f), tpl = $('[data-p2-row-tpl]', f), out = $('[data-p2-out]', f);
    function add() { rows.insertAdjacentHTML('beforeend', tpl.innerHTML); }
    $('[data-p2-add]', f).addEventListener('click', add);
    rows.addEventListener('click', function (e) {
      var b = e.target.closest('[data-p2-del]'); if (!b) return;
      if ($$('[data-p2-row]', rows).length > 1) b.closest('[data-p2-row]').remove();
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      try {
        var days = num($('[data-p2-days]', f), 'จำนวนวัน');
        if (days <= 0 || days > 31) throw new Error('จำนวนวันต่อเดือนต้องอยู่ระหว่าง 1 ถึง 31');
        var total = 0, lines = [], tbl = [];
        $$('[data-p2-row]', rows).forEach(function (row, i) {
          var name = $('[data-p2-an]', row).value.trim() || 'เครื่องที่ ' + (i + 1);
          var w = num($('[data-p2-aw]', row), 'กำลังไฟของ' + name), h = num($('[data-p2-ah]', row), 'ชั่วโมงของ' + name), q = num($('[data-p2-aq]', row), 'จำนวนเครื่องของ' + name);
          if (w < 0 || h < 0 || q < 0) throw new Error('ตัวเลขของ' + name + ' ต้องไม่ติดลบ');
          if (h > 24) throw new Error('ชั่วโมงต่อวันของ' + name + 'ต้องไม่เกิน 24');
          var u = w * q * h * days / 1000; total += u;
          lines.push(name + ': ' + P.fmt(w) + ' วัตต์ × ' + P.fmt(q) + ' เครื่อง × ' + P.fmt(h) + ' ชั่วโมง × ' + P.fmt(days) + ' วัน ÷ 1,000 = ' + P.fmt(u, 2) + ' หน่วย');
          tbl.push('<tr><td>' + esc(name) + '</td><td>' + esc(P.fmt(u, 2)) + '</td></tr>');
        });
        if (!window.BillTools || !window.TariffData) throw new Error('โหลดอัตราค่าไฟไม่สำเร็จ ลองรีเฟรชหน้า');
        var units = Math.round(total * 100) / 100;
        lines.push('รวมทุกเครื่อง = ' + P.fmt(units, 2) + ' หน่วยต่อเดือน');
        var b = window.BillTools.bill(units, $('[data-p2-type]', f).value);
        show(out, '<strong>ใช้ไฟ ' + esc(P.fmt(units, 2)) + ' หน่วยต่อเดือน · ค่าไฟประมาณ ' + money(b.total) + ' บาท</strong>' +
          '<div class="table-wrap"><table class="mini-table"><tr><th>เครื่องใช้ไฟฟ้า</th><th>หน่วยต่อเดือน</th></tr>' + tbl.join('') + '</table></div>' +
          dl([['ค่าพลังงานไฟฟ้า + ค่าบริการ', money(b.base) + ' บาท'], ['ค่า Ft', money(b.ft) + ' บาท'], ['VAT 7%', money(b.vat) + ' บาท'], ['รวม', money(b.total) + ' บาท']]) +
          (b.warning ? '<p class="field-note">' + esc(b.warning) + '</p>' : '') + stepsHtml(lines.concat(b.steps)));
      } catch (x) { fail(out, x); }
    });
  });

  // ---------- แปลงหน่วย: แสดงผลเป็นทุกหน่วยในหมวด ----------
  var unitForm = $('[data-unit-cat]') && $('[data-unit-cat]').form;
  if (unitForm && window.KidlekCore && window.KidlekUnits) {
    unitForm.addEventListener('submit', function () {
      var out = $('[data-result]', unitForm);
      try {
        var C = window.KidlekCore, cat = $('[data-unit-cat]').value, from = $('[data-unit-from]').value, n = Number($('[data-unit-n]').value);
        if (!isFinite(n) || out.hidden || /คำนวณไม่ได้/.test(out.textContent)) return;
        var U = window.KidlekUnits[cat], rows = Object.keys(U).map(function (k) {
          return '<tr' + (k === from ? ' class="hl"' : '') + '><td>' + esc(U[k][0]) + '</td><td>' + esc(C.groupUnit(C.convertUnit(n, cat, from, k))) + '</td></tr>';
        }).join('');
        out.insertAdjacentHTML('beforeend', '<h3 class="sub-h">' + esc(C.groupUnit(n) + ' ' + U[from][0]) + ' เป็นทุกหน่วยในหมวด</h3><div class="table-wrap"><table class="mini-table"><tr><th>หน่วย</th><th>ค่า</th></tr>' + rows + '</table></div>');
      } catch (x) { /* ผลหลักแสดงข้อความผิดพลาดไว้แล้ว */ }
    });
  }

  // ---------- ครน-หรม: หารสั้นแบบที่ครูสอน + แยกตัวประกอบ ----------
  var gcdIn = $('[data-gcd-n]');
  if (gcdIn) {
    var gform = gcdIn.form;
    var divTable = function (rows, last) {
      var body = rows.map(function (r) { return '<tr><td class="dv">' + r.divisor + '</td><td>' + r.before.join('</td><td>') + '</td></tr>'; }).join('');
      return '<div class="table-wrap"><table class="short-div">' + body + '<tr><td class="dv"></td><td>' + last.join('</td><td>') + '</td></tr></table></div>';
    };
    gform.addEventListener('submit', function () {
      var out = $('[data-result]', gform);
      if (out.hidden || /คำนวณไม่ได้/.test(out.textContent)) return;
      var raw = gcdIn.value.split(',').map(function (x) { return x.trim(); });
      var nums = raw.map(Number);
      if (nums.length < 2 || nums.length > 10 || nums.some(function (x) { return !Number.isInteger(x) || x < 1 || x > 1e9; })) {
        out.insertAdjacentHTML('beforeend', '<p class="field-note">วิธีหารสั้นแสดงได้เมื่อกรอกจำนวนเต็มบวก 2 ถึง 10 จำนวน แต่ละจำนวนไม่เกิน 1,000,000,000</p>');
        return;
      }
      var g = P.shortDivGcd(nums), l = P.shortDivLcm(nums), fz = P.factorGcdLcm(nums);
      var gLast = g.rows.length ? g.rows[g.rows.length - 1].after : nums, lLast = l.rows.length ? l.rows[l.rows.length - 1].after : nums;
      out.insertAdjacentHTML('beforeend',
        '<h3 class="sub-h">หา ห.ร.ม. ด้วยวิธีหารสั้น</h3>' + divTable(g.rows, gLast) + stepsHtml(g.steps) +
        '<h3 class="sub-h">หา ค.ร.น. ด้วยวิธีหารสั้น</h3>' + divTable(l.rows, lLast) + stepsHtml(l.steps) +
        '<h3 class="sub-h">วิธีแยกตัวประกอบ</h3>' + stepsHtml(fz.lines.concat(fz.steps)));
    });
    $$('[data-p2-fill]').forEach(function (b) {
      b.addEventListener('click', function () {
        gcdIn.value = b.getAttribute('data-p2-fill');
        if (gform.requestSubmit) gform.requestSubmit(); else gform.dispatchEvent(new Event('submit', { cancelable: true }));
        gcdIn.scrollIntoView({ block: 'center' });
      });
    });
  }
})();
