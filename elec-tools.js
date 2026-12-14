/* เครื่องมือไฟฟ้า (14 Dec 2026): แอร์กินไฟกี่วัตต์ และค่าสีตัวต้านทาน · ใช้ได้ทั้งเบราว์เซอร์ (window.ElecTools) และ Node (qa-elec.js)
 * แหล่งข้อมูล
 *  - SEER ขั้นต่ำฉลากเบอร์ 5: เอกสาร "เครื่องปรับอากาศเบอร์ 5" ของ กฟผ. (labelno5.egat.co.th, 02_brief_ac.pdf, ฉลากเบอร์ 5 ห้าดาว เริ่ม 1 ม.ค. 2567)
 *    กำลังไฟฟ้า (kW) = BTU/ชม. ÷ (SEER × 1,000)
 *  - รหัสสีตัวต้านทาน: IEC 60062:2016
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ElecTools = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MINUS = '−';

  function group(intText) { return intText.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  /** ทศนิยมตายตัว มีจุลภาคคั่นหลักพัน ปัด .5 ขึ้น (เหมือน Math.round) */
  function fixed(x, places) {
    var f = Math.pow(10, places), r = Math.round(Math.abs(x) * f + 1e-9) / f;
    var parts = r.toFixed(places).split('.');
    return (x < 0 && r !== 0 ? MINUS : '') + group(parts[0]) + (parts[1] ? '.' + parts[1] : '');
  }
  /** ทศนิยมไม่เกิน places ตัดศูนย์ท้าย */
  function trim(x, places) {
    var s = fixed(x, places);
    return s.indexOf('.') < 0 ? s : s.replace(/0+$/, '').replace(/\.$/, '');
  }
  function num(text) {
    var s = String(text == null ? '' : text).trim().replace(/−/g, '-');
    // จุลภาครับเฉพาะคั่นหลักพัน (1,200) ส่วน 4,7 ที่ตั้งใจเป็นทศนิยมถือว่าไม่ใช่ตัวเลข ไม่อ่านเป็น 47
    if (s.indexOf(',') >= 0) { if (!/^[-+]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) return NaN; s = s.replace(/,/g, ''); }
    if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }

  // ---------------- แอร์กินไฟ ----------------
  // เกณฑ์ SEER ต่ำสุดของฉลากเบอร์ 5 (ไม่มีดาว) ตามขนาดเครื่อง (บีทียู/ชั่วโมง/วัตต์)
  var SEER_LABEL5 = {
    inverter: [{ max: 27296, seer: 17.06 }, { max: 40944, seer: 16.04 }, { max: 61416, seer: 14.00 }],
    fixed: [{ max: 27296, seer: 13.17 }, { max: 40944, seer: 12.56 }, { max: 61416, seer: 10.00 }]
  };
  var AC_SIZES = [9000, 12000, 15000, 18000, 24000, 30000, 36000];
  var DEFAULT_RATE = 4; // บาท/หน่วย ค่าตั้งต้นเดียวกับหน้าคำนวณค่าไฟ

  function label5Seer(type, btu) {
    var list = SEER_LABEL5[type];
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (btu <= list[i].max) return list[i].seer;
    return null;
  }

  /** btu, seer, hoursPerDay, days, rate → ตัวเลขและข้อความที่แสดง */
  function acPower(btu, seer, hoursPerDay, days, rate) {
    if (!(btu > 0) || !(seer > 0)) throw new Error('กรุณากรอก BTU และค่า SEER ที่มากกว่า 0');
    if (!(hoursPerDay >= 0) || hoursPerDay > 24) throw new Error('ชั่วโมงที่เปิดต่อวันต้องอยู่ระหว่าง 0 ถึง 24');
    if (isNaN(days) || isNaN(rate) || isNaN(hoursPerDay)) throw new Error('กรุณากรอกชั่วโมง จำนวนวัน และค่าไฟต่อหน่วยเป็นตัวเลข');
    if (days < 0 || rate < 0) throw new Error('จำนวนวันและค่าไฟต่อหน่วยต้องไม่ติดลบ');
    var watt = btu / seer;
    var shownW = Math.round(watt);
    var kwh = shownW * hoursPerDay * days / 1000;      // คิดต่อจากวัตต์ที่แสดง วิธีทำจึงคิดตามได้
    var shownKwh = Math.round(kwh * 10) / 10;
    var cost = shownKwh * rate;
    var t = {
      watt: fixed(shownW, 0), kwh: trim(shownKwh, 1), cost: fixed(cost, 2),
      btu: fixed(btu, 0), seer: trim(seer, 2), hours: trim(hoursPerDay, 2), days: trim(days, 2), rate: trim(rate, 2)
    };
    var steps = [
      'กำลังไฟ = BTU ÷ SEER = ' + t.btu + ' ÷ ' + t.seer + ' ' + (shownW === watt ? '=' : '≈') + ' ' + t.watt + ' วัตต์',
      'หน่วยต่อเดือน = วัตต์ × ชั่วโมงต่อวัน × จำนวนวัน ÷ 1,000 = ' + t.watt + ' × ' + t.hours + ' × ' + t.days + ' ÷ 1,000 ' + (shownKwh === kwh ? '=' : '≈') + ' ' + t.kwh + ' หน่วย',
      'ค่าไฟ = หน่วย × ค่าไฟต่อหน่วย = ' + t.kwh + ' × ' + t.rate + ' = ' + t.cost + ' บาท'
    ];
    return { watt: watt, shownWatt: shownW, kwh: shownKwh, cost: cost, text: t, steps: steps };
  }

  // ---------------- ค่าสีตัวต้านทาน (IEC 60062:2016) ----------------
  var COLORS = [
    { id: 'black', th: 'ดำ', hex: '#111111', digit: 0, mult: 0, tcr: 250 },
    { id: 'brown', th: 'น้ำตาล', hex: '#7b4a1e', digit: 1, mult: 1, tol: 1, tcr: 100 },
    { id: 'red', th: 'แดง', hex: '#d32f2f', digit: 2, mult: 2, tol: 2, tcr: 50 },
    { id: 'orange', th: 'ส้ม', hex: '#f57c00', digit: 3, mult: 3, tol: 0.05, tcr: 15 },
    { id: 'yellow', th: 'เหลือง', hex: '#fbc02d', digit: 4, mult: 4, tol: 0.02, tcr: 25 },
    { id: 'green', th: 'เขียว', hex: '#2e7d32', digit: 5, mult: 5, tol: 0.5, tcr: 20 },
    { id: 'blue', th: 'น้ำเงิน', hex: '#1565c0', digit: 6, mult: 6, tol: 0.25, tcr: 10 },
    { id: 'violet', th: 'ม่วง', hex: '#7b1fa2', digit: 7, mult: 7, tol: 0.1, tcr: 5 },
    { id: 'grey', th: 'เทา', hex: '#8a8a8a', digit: 8, mult: 8, tol: 0.01, tcr: 1 },
    { id: 'white', th: 'ขาว', hex: '#f5f5f5', digit: 9, mult: 9 },
    { id: 'gold', th: 'ทอง', hex: '#c9a227', mult: -1, tol: 5 },
    { id: 'silver', th: 'เงิน', hex: '#b8bcc2', mult: -2, tol: 10 },
    { id: 'pink', th: 'ชมพู', hex: '#f48fb1', mult: -3 },
    { id: 'none', th: 'ไม่มีแถบ', hex: '', tol: 20 }
  ];
  var BY_ID = {};
  COLORS.forEach(function (c) { BY_ID[c.id] = c; });

  /** สีที่ใช้ได้ในแต่ละตำแหน่งของตัวต้านทาน n แถบ: ['digit','digit',('digit'),'mult','tol',('tcr')] */
  function layout(n) {
    if (n === 4) return ['digit', 'digit', 'mult', 'tol'];
    if (n === 5) return ['digit', 'digit', 'digit', 'mult', 'tol'];
    if (n === 6) return ['digit', 'digit', 'digit', 'mult', 'tol', 'tcr'];
    throw new Error('รองรับ 4, 5 หรือ 6 แถบ');
  }
  function choices(role, index, n) {
    return COLORS.filter(function (c) {
      if (role === 'digit') return c.digit !== undefined && !(index === 0 && c.digit === 0);
      if (role === 'mult') return c.mult !== undefined;
      if (role === 'tol') return c.tol !== undefined && (c.id !== 'none' || n === 4);
      if (role === 'tcr') return c.tcr !== undefined;
      return false;
    });
  }

  /** ค่าโอห์มเป็นข้อความ เช่น 4.7 kΩ, 220 Ω, 1 MΩ (ตัวเลขนัยสำคัญไม่เกิน 5 หลัก) */
  var UNITS = [[1e9, 'GΩ'], [1e6, 'MΩ'], [1e3, 'kΩ'], [1, 'Ω']];
  /** like: เลือกหน่วยตามค่านี้แทน เพื่อให้ช่วงค่าจริงใช้หน่วยเดียวกับค่าระบุ */
  function ohmText(ohms, like) {
    var units = UNITS, ref = like === undefined ? ohms : like;
    for (var i = 0; i < units.length; i++) {
      if (ref >= units[i][0] || i === units.length - 1) {
        var v = ohms / units[i][0];
        return trim(Number(v.toPrecision(5)), 4) + ' ' + units[i][1]; // 5 หลักพอให้เห็น ±0.01% ของค่าเลขกลม
      }
    }
  }
  function pctText(p) { return '±' + trim(p, 2) + '%'; }

  /** bands: รายการ id สีจากซ้าย (แถบห่างจากขาซ้ายที่สุดก่อน) */
  function resistor(bands) {
    var roles = layout(bands.length);
    var digits = '', exp = null, tol = null, tcr = null;
    roles.forEach(function (role, i) {
      var c = BY_ID[bands[i]];
      var ok = c && choices(role, i, bands.length).indexOf(c) >= 0;
      if (!ok) throw new Error('สีแถบที่ ' + (i + 1) + ' ใช้ในตำแหน่งนี้ไม่ได้');
      if (role === 'digit') digits += c.digit;
      if (role === 'mult') exp = c.mult;
      if (role === 'tol') tol = c.tol;
      if (role === 'tcr') tcr = c.tcr;
    });
    var base = Number(digits);
    var ohms = Number((base * Math.pow(10, exp)).toPrecision(12));
    var lo = Number((ohms * (1 - tol / 100)).toPrecision(12)), hi = Number((ohms * (1 + tol / 100)).toPrecision(12));
    var names = bands.map(function (id) { return BY_ID[id].th; });
    var multText = exp >= 0 ? '10' + sup(exp) : '10' + '⁻' + sup(-exp);
    var steps = [
      'ตัวเลข ' + roles.filter(function (r) { return r === 'digit'; }).map(function (r, i) { return names[i] + ' = ' + BY_ID[bands[i]].digit; }).join(', ') + ' จึงได้ ' + digits,
      'ตัวคูณ ' + names[roles.indexOf('mult')] + ' = × ' + multText,
      'ค่าความต้านทาน = ' + digits + ' × ' + multText + ' = ' + trim(ohms, 6) + ' Ω' + (trim(ohms, 6) + ' Ω' === ohmText(ohms) ? '' : ' = ' + ohmText(ohms)),
      'ค่าคลาดเคลื่อน ' + names[roles.indexOf('tol')] + ' = ' + pctText(tol) + ' ค่าจริงอยู่ระหว่าง ' + ohmText(lo, ohms) + ' ถึง ' + ohmText(hi, ohms)
    ];
    if (tcr !== null) steps.push('สัมประสิทธิ์อุณหภูมิ ' + names[roles.indexOf('tcr')] + ' = ' + tcr + ' ppm/K');
    return { ohms: ohms, text: ohmText(ohms), tol: tol, tolText: pctText(tol), min: ohmText(lo, ohms), max: ohmText(hi, ohms), tcr: tcr, steps: steps };
  }
  function sup(n) { return String(n).replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'.charAt(Number(d)); }); }

  return {
    num: num, fixed: fixed, trim: trim,
    SEER_LABEL5: SEER_LABEL5, AC_SIZES: AC_SIZES, DEFAULT_RATE: DEFAULT_RATE, label5Seer: label5Seer, acPower: acPower,
    COLORS: COLORS, BY_ID: BY_ID, layout: layout, choices: choices, resistor: resistor, ohmText: ohmText
  };
});
