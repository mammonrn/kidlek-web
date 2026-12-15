(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.P2Tools = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var NUMBER_ERROR = 'กรอกตัวเลขให้ครบ';
  var INTEGER_ERROR = 'กรอกจำนวนเต็มบวก 2 ถึง 10 จำนวน แต่ละจำนวนไม่เกิน 1,000,000,000';
  var RAI_ERROR = 'กรอกแบบ ไร่-งาน-ตารางวา เช่น 2-1-50';
  var SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

  function checkFinite() {
    for (var i = 0; i < arguments.length; i++) {
      if (!Number.isFinite(arguments[i])) {
        throw new Error(NUMBER_ERROR);
      }
    }
  }

  function roundDecimal(x, d) {
    var scale = Math.pow(10, d);
    var adjusted = x + Math.sign(x) * 1e-12;
    var scaled = adjusted * scale;
    if (!Number.isFinite(scaled)) return x;
    var result = Math.round(scaled) / scale;
    return result === 0 ? 0 : result;
  }

  function plainDecimal(x) {
    var str = String(x);
    if (!/[eE]/.test(str)) return str;

    var parts = str.toLowerCase().split('e');
    var exponent = Number(parts[1]);
    var mantissa = parts[0].split('.');
    var digits = mantissa.join('');
    var point = mantissa[0].length + exponent;

    if (point <= 0) {
      return '0.' + '0'.repeat(-point) + digits;
    }
    if (point >= digits.length) {
      return digits + '0'.repeat(point - digits.length);
    }
    return digits.slice(0, point) + '.' + digits.slice(point);
  }

  function fmt(x, maxDec) {
    if (maxDec === undefined) maxDec = 4;
    checkFinite(x, maxDec);

    if (!Number.isInteger(maxDec) || maxDec < 0) {
      throw new Error('จำนวนตำแหน่งทศนิยมต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป');
    }

    var rounded = roundDecimal(x, maxDec);
    if (rounded === 0) return '0';

    var parts = plainDecimal(Math.abs(rounded)).split('.');
    var integer = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var fraction = (parts[1] || '').replace(/0+$/, '');

    return (rounded < 0 ? '−' : '') +
      integer + (fraction ? '.' + fraction : '');
  }

  function formatList(nums) {
    return nums.map(function (n) {
      return fmt(n);
    }).join(', ');
  }

  function formatProduct(nums) {
    if (!nums.length) return '1';
    return nums.map(function (n) {
      return fmt(n);
    }).join(' × ');
  }

  function heron(a, b, c) {
    checkFinite(a, b, c);

    if (a <= 0 || b <= 0 || c <= 0) {
      throw new Error('ความยาวด้านต้องมากกว่า 0');
    }

    if (a + b - c <= 1e-12 ||
        a + c - b <= 1e-12 ||
        b + c - a <= 1e-12) {
      throw new Error('ด้านทั้งสามประกอบเป็นสามเหลี่ยมไม่ได้ ด้านที่ยาวที่สุดต้องสั้นกว่าผลรวมของอีกสองด้าน');
    }

    var s = (a + b + c) / 2;
    var radicand = s * (s - a) * (s - b) * (s - c);
    var area = Math.sqrt(radicand);
    checkFinite(s, radicand, area);

    var relation = roundDecimal(area, 4) === area ? '=' : '≈';

    return {
      s: s,
      area: area,
      steps: [
        's = (a + b + c) ÷ 2 = (' +
          fmt(a) + ' + ' + fmt(b) + ' + ' + fmt(c) +
          ') ÷ 2 = ' + fmt(s),
        'พื้นที่ = √(s(s − a)(s − b)(s − c)) = √(' +
          fmt(s) + ' × ' + fmt(s - a) + ' × ' +
          fmt(s - b) + ' × ' + fmt(s - c) +
          ') = √' + fmt(radicand) + ' ' + relation + ' ' + fmt(area)
      ]
    };
  }

  function triangleSvg(t) {
    if (!t || typeof t !== 'object') {
      throw new Error(NUMBER_ERROR);
    }

    var a = t.a;
    var b = t.b;
    var c = t.c;

    checkFinite(a, b, c);
    if (a <= 0 || b <= 0 || c <= 0) return '';

    checkFinite(t.A, t.B, t.C);

    var width = 320;
    var height = 220;
    var padding = 28;
    var angle = (t.A % 360) * Math.PI / 180;
    var unit = Math.max(b, c);

    var raw = [
      { x: 0, y: 0 },
      { x: c / unit, y: 0 },
      {
        x: (b / unit) * Math.cos(angle),
        y: (b / unit) * Math.sin(angle)
      }
    ];

    var minX = Math.min(raw[0].x, raw[1].x, raw[2].x);
    var maxX = Math.max(raw[0].x, raw[1].x, raw[2].x);
    var minY = Math.min(raw[0].y, raw[1].y, raw[2].y);
    var maxY = Math.max(raw[0].y, raw[1].y, raw[2].y);
    var spanX = maxX - minX;
    var spanY = maxY - minY;

    var scale = Math.min(
      spanX > 0 ? (width - 2 * padding) / spanX : Infinity,
      spanY > 0 ? (height - 2 * padding) / spanY : Infinity
    );

    if (!Number.isFinite(scale) || scale <= 0) return '';

    var offsetX = (width - spanX * scale) / 2;
    var offsetY = (height - spanY * scale) / 2;

    var points = raw.map(function (p) {
      return {
        x: offsetX + (p.x - minX) * scale,
        y: offsetY + (maxY - p.y) * scale
      };
    });

    var centroid = {
      x: (points[0].x + points[1].x + points[2].x) / 3,
      y: (points[0].y + points[1].y + points[2].y) / 3
    };

    function coord(value) {
      return String(Math.round(value * 1000) / 1000);
    }

    function outward(point, distance) {
      var dx = point.x - centroid.x;
      var dy = point.y - centroid.y;
      var length = Math.hypot(dx, dy);

      if (length === 0) {
        return { x: point.x, y: point.y - distance };
      }

      return {
        x: point.x + distance * dx / length,
        y: point.y + distance * dy / length
      };
    }

    function label(cls, point, value) {
      return '<text class="' + cls +
        '" x="' + coord(point.x) +
        '" y="' + coord(point.y) +
        '" text-anchor="middle" dominant-baseline="middle">' +
        value + '</text>';
    }

    function sideLabel(i, j, name, value) {
      var midpoint = {
        x: (points[i].x + points[j].x) / 2,
        y: (points[i].y + points[j].y) / 2
      };

      return label('tri-s', outward(midpoint, 15), name + ' = ' + fmt(value));
    }

    var polygon = points.map(function (p) {
      return coord(p.x) + ',' + coord(p.y);
    }).join(' ');

    return '<svg viewBox="0 0 320 220" width="100%" role="img" aria-label="รูปสามเหลี่ยมตามสัดส่วนจริง a = ' +
      fmt(a) + ' b = ' + fmt(b) + ' c = ' + fmt(c) + '">' +
      '<polygon class="tri-shape" points="' + polygon + '"/>' +
      label('tri-v', outward(points[0], 15), 'A') +
      label('tri-v', outward(points[1], 15), 'B') +
      label('tri-v', outward(points[2], 15), 'C') +
      sideLabel(1, 2, 'a', a) +
      sideLabel(0, 2, 'b', b) +
      sideLabel(0, 1, 'c', c) +
      '</svg>';
  }

  function parseRaiParts(text) {
    if (typeof text === 'number') {
      checkFinite(text);
      text = String(text);
    }

    if (typeof text !== 'string') {
      throw new Error(RAI_ERROR);
    }

    var input = text.trim();
    var rai = 0;
    var ngan = 0;
    var wa = 0;
    var match;

    if (/^\d+(?:\.\d+)?$/.test(input)) {
      wa = Number(input);
    } else {
      match = /^(\d+)\s*-\s*(\d+)(?:\s*-\s*(\d+(?:\.\d+)?))?$/.exec(input);

      if (!match) throw new Error(RAI_ERROR);

      rai = Number(match[1]);
      ngan = Number(match[2]);
      wa = match[3] === undefined ? 0 : Number(match[3]);
    }

    var totalWa = rai * 400 + ngan * 100 + wa;
    checkFinite(rai, ngan, wa, totalWa);

    return {
      rai: rai,
      ngan: ngan,
      wa: wa,
      totalWa: totalWa
    };
  }

  function parseRaiText(text) {
    return parseRaiParts(text).totalWa;
  }

  function normalizeRai(totalWa) {
    checkFinite(totalWa);

    if (totalWa < 0) {
      throw new Error('พื้นที่ต้องไม่ติดลบ');
    }

    var roundedWa = roundDecimal(totalWa, 2);
    var rai = Math.floor(roundedWa / 400);
    var remainder = roundDecimal(roundedWa - rai * 400, 2);
    var ngan = Math.floor(remainder / 100);
    var wa = roundDecimal(remainder - ngan * 100, 2);
    var sqm = totalWa * 4;

    checkFinite(sqm);

    var text = fmt(rai) + ' ไร่ ' +
      fmt(ngan) + ' งาน ' + fmt(wa, 2) + ' ตารางวา';

    var steps = [
      fmt(roundedWa, 2) + ' ÷ 400 = ' + fmt(rai) +
        ' ไร่ เหลือ ' + fmt(remainder, 2) + ' ตารางวา',
      fmt(remainder, 2) + ' ÷ 100 = ' + fmt(ngan) +
        ' งาน เหลือ ' + fmt(wa, 2) + ' ตารางวา',
      'ได้ ' + text
    ];

    return {
      rai: rai,
      ngan: ngan,
      wa: wa,
      totalWa: totalWa,
      sqm: sqm,
      hectare: sqm / 10000,
      acre: sqm / 4046.8564224,
      text: text,
      steps: steps
    };
  }

  function raiFromText(text) {
    var parts = parseRaiParts(text);
    var result = normalizeRai(parts.totalWa);

    result.steps.unshift(
      'รวมเป็นตารางวา = ' + fmt(parts.rai) + ' × 400 + ' +
      fmt(parts.ngan) + ' × 100 + ' + fmt(parts.wa) +
      ' = ' + fmt(parts.totalWa) + ' ตารางวา'
    );

    return result;
  }

  function raiFromRect(widthM, lengthM) {
    checkFinite(widthM, lengthM);

    if (widthM <= 0 || lengthM <= 0) {
      throw new Error('ความกว้างและความยาวต้องมากกว่า 0');
    }

    var sqm = widthM * lengthM;
    var totalWa = sqm / 4;
    var result = normalizeRai(totalWa);

    result.steps.unshift(
      'พื้นที่ = ' + fmt(widthM) + ' × ' + fmt(lengthM) +
        ' = ' + fmt(sqm) + ' ตารางเมตร',
      fmt(sqm) + ' ÷ 4 = ' + fmt(totalWa) + ' ตารางวา'
    );

    return result;
  }

  function landPrice(totalWa, pricePerWa) {
    checkFinite(totalWa, pricePerWa);

    if (totalWa < 0) {
      throw new Error('พื้นที่ต้องไม่ติดลบ');
    }
    if (pricePerWa < 0) {
      throw new Error('ราคาต่อตารางวาต้องไม่ติดลบ');
    }

    var total = totalWa * pricePerWa;

    return {
      total: total,
      steps: [
        'ราคา = ' + fmt(totalWa) + ' ตารางวา × ' +
          fmt(pricePerWa) + ' บาท = ' + fmt(total) + ' บาท'
      ]
    };
  }

  function sdTable(values, mode) {
    if (!Array.isArray(values)) {
      throw new Error(NUMBER_ERROR);
    }

    if (mode !== 'pop' && mode !== 'sample') {
      throw new Error('เลือกแบบประชากรหรือแบบตัวอย่าง');
    }

    var n = values.length;

    if (mode === 'sample' && n < 2) {
      throw new Error('แบบตัวอย่างต้องมีข้อมูลอย่างน้อย 2 ค่า');
    }
    if (n < 1) {
      throw new Error('กรอกข้อมูลอย่างน้อย 1 ค่า');
    }

    var sum = 0;
    var i;

    for (i = 0; i < n; i++) {
      checkFinite(values[i]);
      sum += values[i];
    }

    var mean = sum / n;
    var rows = [];
    var ss = 0;

    for (i = 0; i < n; i++) {
      var x = values[i];
      var d = x - mean;
      var d2 = d * d;

      rows.push({ x: x, d: d, d2: d2 });
      ss += d2;
    }

    var divisor = mode === 'sample' ? n - 1 : n;
    var variance = ss / divisor;
    var sd = Math.sqrt(variance);
    var divisorText = mode === 'sample' ?
      '(' + fmt(n) + ' − 1)' : fmt(n);

    return {
      n: n,
      sum: sum,
      mean: mean,
      rows: rows,
      ss: ss,
      divisor: divisor,
      variance: variance,
      sd: sd,
      steps: [
        'x̄ = ผลรวม ÷ n = ' + fmt(sum) + ' ÷ ' +
          fmt(n) + ' = ' + fmt(mean),
        'รวม (x − x̄)² = ' + fmt(ss),
        'ความแปรปรวน = ' + fmt(ss) + ' ÷ ' +
          divisorText + ' = ' + fmt(variance),
        'SD = √' + fmt(variance) + ' = ' + fmt(sd)
      ]
    };
  }

  function validateInteger(n) {
    checkFinite(n);

    if (!Number.isInteger(n) || n < 1 || n > 1000000000) {
      throw new Error(INTEGER_ERROR);
    }
  }

  function validateNums(nums) {
    if (!Array.isArray(nums) || nums.length < 2 || nums.length > 10) {
      throw new Error(INTEGER_ERROR);
    }

    for (var i = 0; i < nums.length; i++) {
      validateInteger(nums[i]);
    }
  }

  function primeFactors(n) {
    validateInteger(n);

    var factors = [];
    var remaining = n;

    for (var p = 2; p * p <= remaining; p += p === 2 ? 1 : 2) {
      if (remaining % p !== 0) continue;

      var k = 0;

      while (remaining % p === 0) {
        remaining /= p;
        k++;
      }

      factors.push([p, k]);
    }

    if (remaining > 1) {
      factors.push([remaining, 1]);
    }

    return factors;
  }

  function superscript(n) {
    return String(n).replace(/\d/g, function (digit) {
      return SUPERSCRIPTS.charAt(Number(digit));
    });
  }

  function factorsToText(factors) {
    if (factors.length === 0) return '1';

    return factors.map(function (factor) {
      return fmt(factor[0]) +
        (factor[1] > 1 ? superscript(factor[1]) : '');
    }).join(' × ');
  }

  function factorText(n) {
    return factorsToText(primeFactors(n));
  }

  function collectPrimes(factorLists) {
    var seen = Object.create(null);
    var primes = [];

    factorLists.forEach(function (factors) {
      factors.forEach(function (factor) {
        var p = factor[0];

        if (!seen[p]) {
          seen[p] = true;
          primes.push(p);
        }
      });
    });

    return primes.sort(function (a, b) {
      return a - b;
    });
  }

  function shortDivision(nums, isGcd) {
    validateNums(nums);

    var current = nums.slice();
    var primes = collectPrimes(nums.map(primeFactors));
    var rows = [];
    var steps = [];
    var divisors = [];
    var required = isGcd ? nums.length : 2;
    var product = 1;

    for (var i = 0; i < primes.length; i++) {
      var p = primes[i];

      while (true) {
        var divided = [];
        var carried = [];
        var after = [];

        for (var j = 0; j < current.length; j++) {
          var value = current[j];

          if (value % p === 0) {
            divided.push(value);
            after.push(value / p);
          } else {
            carried.push(value);
            after.push(value);
          }
        }

        if (divided.length < required) break;

        rows.push({
          divisor: p,
          before: current.slice(),
          after: after.slice()
        });

        divisors.push(p);
        product *= p;

        if (isGcd) {
          steps.push(
            fmt(p) + ' หาร ' + formatList(current) +
            ' ลงตัวทุกจำนวน ได้ ' + formatList(after)
          );
        } else {
          var step = fmt(p) + ' หาร ' + formatList(divided) + ' ลงตัว';

          if (carried.length) {
            step += ' จำนวนที่หารไม่ลงตัวยกลงมา ได้แก่ ' +
              formatList(carried);
          } else {
            step += 'ทุกจำนวน';
          }

          steps.push(step + ' ได้ ' + formatList(after));
        }

        current = after;
      }
    }

    if (isGcd) {
      steps.push(
        'ไม่มีจำนวนเฉพาะที่หารทุกจำนวนลงตัวแล้ว ห.ร.ม. = ' +
        formatProduct(divisors) +
        (divisors.length ? ' = ' + fmt(product) : '')
      );

      return {
        gcd: product,
        rows: rows,
        steps: steps
      };
    }

    var lcm = current.reduce(function (acc, value) {
      return acc * value;
    }, product);

    steps.push(
      'ค.ร.น. = ' + formatProduct(divisors.concat(current)) +
      ' = ' + fmt(lcm)
    );

    return {
      lcm: lcm,
      rows: rows,
      steps: steps
    };
  }

  function shortDivGcd(nums) {
    return shortDivision(nums, true);
  }

  function shortDivLcm(nums) {
    return shortDivision(nums, false);
  }

  function factorGcdLcm(nums) {
    validateNums(nums);

    var factorLists = nums.map(primeFactors);
    var primes = collectPrimes(factorLists);
    var lines = nums.map(function (n, i) {
      return fmt(n) + ' = ' + factorsToText(factorLists[i]);
    });

    var exponentMaps = factorLists.map(function (factors) {
      var map = Object.create(null);

      factors.forEach(function (factor) {
        map[factor[0]] = factor[1];
      });

      return map;
    });

    var gcdFactors = [];
    var lcmFactors = [];
    var gcd = 1;
    var lcm = 1;

    primes.forEach(function (p) {
      var min = Infinity;
      var max = 0;

      exponentMaps.forEach(function (map) {
        var k = map[p] || 0;
        min = Math.min(min, k);
        max = Math.max(max, k);
      });

      if (min > 0) {
        gcdFactors.push([p, min]);
        gcd *= Math.pow(p, min);
      }

      if (max > 0) {
        lcmFactors.push([p, max]);
        lcm *= Math.pow(p, max);
      }
    });

    return {
      gcd: gcd,
      lcm: lcm,
      lines: lines,
      steps: [
        'ห.ร.ม. ใช้ตัวประกอบเฉพาะที่มีครบทุกจำนวน ยกกำลังน้อยที่สุด = ' +
          factorsToText(gcdFactors) + ' = ' + fmt(gcd),
        'ค.ร.น. ใช้ตัวประกอบเฉพาะทุกตัว ยกกำลังมากที่สุด = ' +
          factorsToText(lcmFactors) + ' = ' + fmt(lcm)
      ]
    };
  }

  function baseFromPercent(part, pct) {
    checkFinite(part, pct);

    if (pct === 0) {
      throw new Error('เปอร์เซ็นต์ต้องไม่เป็น 0');
    }

    var base = part * 100 / pct;

    return {
      base: base,
      steps: [
        'ถ้า ' + fmt(pct) + '% คือ ' + fmt(part) +
          ' เลขเต็ม = ' + fmt(part) + ' × 100 ÷ ' +
          fmt(pct) + ' = ' + fmt(base)
      ]
    };
  }

  function profitLoss(cost, sell) {
    checkFinite(cost, sell);

    if (cost <= 0) {
      throw new Error('ต้นทุนต้องมากกว่า 0');
    }
    if (sell < 0) {
      throw new Error('ราคาขายต้องไม่ติดลบ');
    }

    var diff = sell - cost;
    var pct = diff / cost * 100;
    var kind = diff > 0 ? 'profit' : diff < 0 ? 'loss' : 'even';
    var name = kind === 'profit' ? 'กำไร' :
      kind === 'loss' ? 'ขาดทุน' : 'เท่าทุน';

    var first = kind === 'loss' ? cost : sell;
    var second = kind === 'loss' ? sell : cost;
    var amount = Math.abs(diff);

    return {
      diff: diff,
      pct: pct,
      kind: kind,
      steps: [
        name + ' = ' + fmt(first) + ' − ' + fmt(second) +
          ' = ' + fmt(amount),
        name + ' = ' + fmt(amount) + ' ÷ ' + fmt(cost) +
          ' × 100 = ' + fmt(Math.abs(pct)) + '%'
      ]
    };
  }

  function reciprocalFuelRate(rate) {
    checkFinite(rate);

    if (rate <= 0) {
      throw new Error('อัตราสิ้นเปลืองต้องมากกว่า 0');
    }

    var result = 100 / rate;
    checkFinite(result);
    return result;
  }

  function l100FromKmpl(kmpl) {
    return reciprocalFuelRate(kmpl);
  }

  function kmplFromL100(l) {
    return reciprocalFuelRate(l);
  }

  function fuelTrip(distanceKm, rate, rateUnit, pricePerLitre) {
    checkFinite(distanceKm, rate);

    if (pricePerLitre !== undefined) {
      checkFinite(pricePerLitre);
    }

    if (distanceKm < 0) {
      throw new Error('ระยะทางต้องไม่ติดลบ');
    }
    if (rate <= 0) {
      throw new Error('อัตราสิ้นเปลืองต้องมากกว่า 0');
    }
    if (rateUnit !== 'kmpl' && rateUnit !== 'l100') {
      throw new Error('เลือกหน่วยอัตราสิ้นเปลืองให้ถูกต้อง');
    }
    if (pricePerLitre !== undefined && pricePerLitre < 0) {
      throw new Error('ราคาน้ำมันต่อลิตรต้องไม่ติดลบ');
    }

    var litres;
    var steps = [];

    if (rateUnit === 'kmpl') {
      litres = distanceKm / rate;

      steps.push(
        'ปริมาณน้ำมัน = ' + fmt(distanceKm) + ' ÷ ' +
        fmt(rate) + ' = ' + fmt(litres) + ' ลิตร'
      );
    } else {
      litres = distanceKm * rate / 100;

      steps.push(
        'ปริมาณน้ำมัน = ' + fmt(distanceKm) + ' × ' +
        fmt(rate) + ' ÷ 100 = ' + fmt(litres) + ' ลิตร'
      );
    }

    var cost = null;

    if (pricePerLitre !== undefined && pricePerLitre > 0) {
      cost = litres * pricePerLitre;

      steps.push(
        'ค่าน้ำมัน = ' + fmt(litres) + ' × ' +
        fmt(pricePerLitre) + ' = ' + fmt(cost) + ' บาท'
      );
    }

    return {
      litres: litres,
      cost: cost,
      steps: steps
    };
  }

  function fuelEconomy(distanceKm, litres) {
    checkFinite(distanceKm, litres);

    if (distanceKm <= 0 || litres <= 0) {
      throw new Error('ระยะทางและปริมาณน้ำมันต้องมากกว่า 0');
    }

    var kmpl = distanceKm / litres;
    var l100 = litres / distanceKm * 100;

    return {
      kmpl: kmpl,
      l100: l100,
      steps: [
        'อัตราสิ้นเปลือง = ' + fmt(distanceKm) + ' ÷ ' +
          fmt(litres) + ' = ' + fmt(kmpl, 2) + ' กิโลเมตรต่อลิตร',
        'คิดเป็น ' + fmt(litres) + ' ÷ ' + fmt(distanceKm) +
          ' × 100 = ' + fmt(l100, 2) + ' ลิตรต่อ 100 กิโลเมตร'
      ]
    };
  }

  return {
    fmt: fmt,
    heron: heron,
    triangleSvg: triangleSvg,
    parseRaiText: parseRaiText,
    normalizeRai: normalizeRai,
    raiFromText: raiFromText,
    raiFromRect: raiFromRect,
    landPrice: landPrice,
    sdTable: sdTable,
    shortDivGcd: shortDivGcd,
    shortDivLcm: shortDivLcm,
    primeFactors: primeFactors,
    factorText: factorText,
    factorGcdLcm: factorGcdLcm,
    baseFromPercent: baseFromPercent,
    profitLoss: profitLoss,
    l100FromKmpl: l100FromKmpl,
    kmplFromL100: kmplFromL100,
    fuelTrip: fuelTrip,
    fuelEconomy: fuelEconomy
  };
});
