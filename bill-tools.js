/* คิดค่าไฟแบบบิลจริง ประเภทที่ 1 บ้านอยู่อาศัย: ค่าพลังงานไฟฟ้าแบบอัตราก้าวหน้า + ค่าบริการรายเดือน = ค่าไฟฐาน, Ft = หน่วย × Ft, VAT 7% ของ (ฐาน + Ft)
   อัตรามาจาก data/elec-tariff.json (build ดึงจากหน้าประกาศ กฟน./กฟภ.) ส่งเข้ามาเป็น tariff หรืออ่าน window.TariffData */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BillTools = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function r2(x) { return Math.round((x + (x >= 0 ? 1e-9 : -1e-9)) * 100) / 100; }
  function money(x) { return r2(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function num(x) { return Number(x).toLocaleString('en-US', { maximumFractionDigits: 4 }); }
  var TYPE_NAME = { t11: 'ประเภท 1.1 ใช้ไฟไม่เกิน 150 หน่วยต่อเดือน', t12: 'ประเภท 1.2 ใช้ไฟเกิน 150 หน่วยต่อเดือน' };

  function energy(units, block) {
    var left = units, prev = 0, total = 0, parts = [];
    for (var i = 0; i < block.steps.length && left > 0; i++) {
      var end = block.steps[i][0], rate = block.steps[i][1];
      var take = end === null ? left : Math.min(left, end - prev);
      if (take > 0) {
        var amt = take * rate;
        parts.push({ from: prev + 1, to: end, units: take, rate: rate, amount: amt });
        total += amt; left -= take;
      }
      if (end !== null) prev = end;
    }
    return { total: total, parts: parts };
  }

  // ftBaht: ค่า Ft ต่อหน่วยที่ผู้ใช้กรอกเอง (บาท) ถ้าไม่ส่งใช้ค่าจากประกาศ
  function bill(units, type, tariff, ftBaht) {
    if (typeof units !== 'number' || !isFinite(units)) throw new Error('กรอกจำนวนหน่วยไฟเป็นตัวเลข');
    if (units < 0) throw new Error('จำนวนหน่วยต้องไม่ติดลบ');
    if (units > 1e6) throw new Error('จำนวนหน่วยมากเกินไปสำหรับบ้านอยู่อาศัย');
    var T = tariff || (typeof window !== 'undefined' && window.TariffData);
    if (!T || !T[type]) throw new Error('ไม่รู้จักประเภทผู้ใช้ไฟ');
    var ftRate = ftBaht === undefined ? T.ft : ftBaht;
    if (typeof ftRate !== 'number' || !isFinite(ftRate)) throw new Error('กรอกค่า Ft เป็นตัวเลข หน่วยสตางค์ต่อหน่วย เช่น 16.23');
    if (Math.abs(ftRate) > 5) throw new Error('ค่า Ft ต้องอยู่ระหว่าง −500 ถึง 500 สตางค์ต่อหน่วย ตรวจว่ากรอกเป็นสตางค์ เช่น 16.23');
    var e = energy(units, T[type]);
    var energyAmt = r2(e.total), service = T[type].service;
    var base = r2(energyAmt + service), ft = r2(units * ftRate), vat = r2((base + ft) * T.vat), total = r2(base + ft + vat);
    var steps = e.parts.map(function (p) {
      return 'หน่วยที่ ' + num(p.from) + (p.to === null ? ' ขึ้นไป' : ' ถึง ' + num(p.to)) + ': ' + num(p.units) + ' × ' + p.rate.toFixed(4) + ' = ' + money(p.amount) + ' บาท';
    });
    if (!e.parts.length) steps.push('ไม่มีการใช้ไฟ ค่าพลังงานไฟฟ้า 0 บาท');
    steps.push('ค่าไฟฐาน = ค่าพลังงานไฟฟ้า ' + money(energyAmt) + ' + ค่าบริการรายเดือน ' + money(service) + ' = ' + money(base) + ' บาท');
    steps.push('ค่า Ft = ' + num(units) + ' หน่วย × ' + ftRate.toFixed(4) + ' บาท = ' + money(ft) + ' บาท');
    steps.push('VAT 7% = (' + money(base) + ' + ' + money(ft) + ') × 0.07 = ' + money(vat) + ' บาท');
    steps.push('รวมจ่าย = ' + money(base) + ' + ' + money(ft) + ' + ' + money(vat) + ' = ' + money(total) + ' บาท');
    var warning = type === 't11' && units > 150 ? 'ใช้เกิน 150 หน่วย ถ้าเป็นแบบนี้ติดกัน 3 เดือน การไฟฟ้าจะย้ายบ้านไปคิดอัตรา 1.2 ซึ่งค่าไฟต่างจากนี้'
      : type === 't12' && units <= 150 ? 'ใช้ไม่เกิน 150 หน่วย ถ้ามิเตอร์ของบ้านเป็น 5 แอมป์อาจอยู่ประเภท 1.1 ซึ่งถูกกว่า ดูประเภทในบิลค่าไฟ' : '';
    return { warning: warning, ftRate: ftRate, units: units, type: type, typeName: TYPE_NAME[type], energy: energyAmt, service: service, base: base, ft: ft, vat: vat, total: total, steps: steps };
  }

  // ค่าไฟส่วนที่เพิ่มขึ้นเพราะเครื่องใช้ไฟฟ้าหนึ่งเครื่อง เมื่อบ้านใช้ไฟอย่างอื่นอยู่แล้ว otherUnits หน่วย
  function extra(applianceUnits, otherUnits, type, tariff) {
    if (typeof otherUnits !== 'number' || !isFinite(otherUnits) || otherUnits < 0) throw new Error('หน่วยไฟอื่นในบ้านต้องเป็นตัวเลขไม่ติดลบ');
    var withA = bill(otherUnits + applianceUnits, type, tariff), without = bill(otherUnits, type, tariff);
    var crossed = type === 't11' && otherUnits <= 150 && otherUnits + applianceUnits > 150;
    if (crossed) withA.warning = 'เมื่อรวมแอร์แล้วใช้เกิน 150 หน่วย ถ้าเป็นแบบนี้ติดกัน 3 เดือน การไฟฟ้าจะย้ายบ้านไปคิดอัตรา 1.2';
    return { withAppliance: withA, without: without, extra: r2(withA.total - without.total) };
  }

  return { bill: bill, extra: extra, energy: energy, money: money, r2: r2, TYPE_NAME: TYPE_NAME };
});
