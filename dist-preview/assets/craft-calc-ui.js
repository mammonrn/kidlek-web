/* เครื่องคิดเลข 3 หน้า (หน้าแรก · วิทยาศาสตร์ · /แอป/) ให้กดเหมือนแอป: จอ แป้น ประวัติ คีย์บอร์ด วิธีทำ เศษส่วน (ขั้น p2 · 25 Dec 2026)
 * ตรรกะการกดอยู่ใน craft-engine.js (พอร์ตจากแอป) ไฟล์นี้ทำเฉพาะ DOM · ทุกทางเข้า (คลิกปุ่ม คีย์บอร์ด) ผ่าน press() ทางเดียว */
(function () {
  'use strict';
  const E = window.CraftEngine;
  if (!E) return;
  const Hk = window.KidlekHooks || {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const MINUS = '−';
  const esc = Hk.esc || ((s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const store = Hk.store || { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} } };
  const HKEY = { daily: 'kidlek-history', sci: 'kidlek-sci-history', math: 'kidlek-math-history' };

  // ป้ายของปุ่มฟังก์ชัน SciCraft ตามสถานะ 2nd / hyp (sci_screen.dart _portraitFunctions)
  const SCI_BASE = { sin: 'sin', cos: 'cos', tan: 'tan' };
  function sciLabel(phys, shift, hyp) {
    if (SCI_BASE[phys]) {
      const b = SCI_BASE[phys];
      if (shift && hyp) return 'a' + b + 'h';
      if (shift) return b + '⁻¹';
      if (hyp) return b + 'h';
      return b;
    }
    const sh = { log: '10ˣ', ln: 'eˣ', sq: 'x³', pow: 'ʸ√x', sqrt: '∛', fact: 'nPr', inv: 'nCr' };
    const no = { log: 'log', ln: 'ln', sq: 'x²', pow: 'xʸ', sqrt: '√', fact: 'n!', inv: '1/x' };
    return shift ? sh[phys] : no[phys];
  }
  const SCI_ARIA = {
    sin: 'ไซน์', asin: 'อินเวอร์สไซน์', sinh: 'ไฮเพอร์โบลิกไซน์', asinh: 'อินเวอร์สไฮเพอร์โบลิกไซน์',
    cos: 'โคไซน์', acos: 'อินเวอร์สโคไซน์', cosh: 'ไฮเพอร์โบลิกโคไซน์', acosh: 'อินเวอร์สไฮเพอร์โบลิกโคไซน์',
    tan: 'แทนเจนต์', atan: 'อินเวอร์สแทนเจนต์', tanh: 'ไฮเพอร์โบลิกแทนเจนต์', atanh: 'อินเวอร์สไฮเพอร์โบลิกแทนเจนต์',
    log: 'ลอการิทึมฐานสิบ', p10: 'สิบยกกำลัง', ln: 'ลอการิทึมธรรมชาติ', pe: 'e ยกกำลัง',
    sq: 'ยกกำลังสอง', cube: 'ยกกำลังสาม', pow: 'ยกกำลัง', root: 'รากที่ y ของ x', sqrt: 'รากที่สอง', cbrt: 'รากที่สาม',
    fact: 'แฟกทอเรียล', npr: 'เรียงสับเปลี่ยน nPr', inv: 'หนึ่งส่วน x', ncr: 'จัดหมู่ nCr',
  };
  const DRG_ARIA = { DEG: 'องศา', RAD: 'เรเดียน', GRAD: 'เกรเดียน' };
  const FMT_ARIA = { NORM: 'ปกติ', SCI: 'วิทยาศาสตร์', ENG: 'วิศวกรรม' };

  // ตัวช่วยวิธีทำ: ใช้ตัวคิดเดิมของเว็บ (calc-core.js) เมื่อรูปโจทย์ตรงกับที่มันอ่านได้และได้ค่าเท่ากับเครื่องใหม่
  function oldSyntax(expr) {
    let e = expr.split('×').join('*').split('÷').join('/').split(MINUS).join('-').split('π').join('pi')
      .split('√(').join('sqrt(').split('²').join('^2');
    if (/Ans|[mACPE|ʸ∛ˣ,]/.test(e)) return null;
    if (!/^(?:[0-9.+\-*/()%^! ]|sin|cos|tan|log|ln|sqrt|pi|e)+$/.test(e)) return null;
    const open = (e.match(/\(/g) || []).length - (e.match(/\)/g) || []).length;
    if (open > 0) e += ')'.repeat(open);
    return e;
  }
  function stepsFor(page) {
    const C = window.KidlekCore;
    if (!C || !C.evaluateWithSteps) return null;
    try {
      let raw, want, deg = false;
      if (page.kind === 'sci') {
        if (page.engine.angle === 'grad') return null;
        deg = page.engine.angle === 'deg';
        raw = page.lastExpr; want = page.result.toDouble();
      } else { raw = page.input.lastExpression; want = page.input.ans; }
      const e = oldSyntax(raw || '');
      if (!e) return null;
      const r = C.evaluateWithSteps(e, deg);
      const v = Number(r.value);
      if (!Number.isFinite(v) || Math.abs(v - want) > 1e-9 * Math.max(1, Math.abs(want))) return null;
      return r.steps || [];
    } catch (_) { return null; }
  }

  function init(form) {
    const kind = form.dataset.craft;
    const page = E.newPage(kind);
    const cc = $('.cc', form), screenEl = $('[data-cc-screen]', form), exprEl = $('[data-cc-expr]', form), resEl = $('[data-cc-res]', form);
    const exprSpan = exprEl.firstElementChild, resSpan = resEl.firstElementChild;
    const modeEl = $('[data-cc-mode]', form), memFlag = $('[data-cc-memflag]', form), toastEl = $('[data-cc-toast]', form);
    const out = $('[data-result]', form), fracBtn = $('[data-frac-toggle]', form);
    const hist = $('[data-history]', form), histList = $('[data-history-list]', form), openHist = $$('[data-cc-open-history]', form);
    const KEYS = new Map($$('[data-key]', form).map((b) => [b.dataset.key, b]));
    let history = store.get(HKEY[kind], []);
    if (!Array.isArray(history)) history = [];
    let stepKey = null, fracState = null, toastTimer = 0;

    function paintHist() {
      histList.innerHTML = history.map((h, i) => '<li><button type="button" class="calc-hist-item" data-hist="' + i + '"><span>' + esc(h.e) + '</span> = <b>' + esc(h.r) + '</b>' + (h.m ? ' <small>' + esc(h.m) + '</small>' : '') + '</button></li>').join('');
    }
    function setHist(open) {
      hist.hidden = !open;
      openHist.forEach((b) => b.setAttribute('aria-expanded', open ? 'true' : 'false'));
      if (open) { paintHist(); const f = $('.calc-hist-item', hist) || $('[data-cc-close-history]', hist); if (f) f.focus(); }
      else if (openHist[0]) openHist[0].focus();
    }
    function toast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg; toastEl.hidden = false;
      clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2000);
    }

    function fit() {
      const err = resEl.classList.contains('is-err');
      screenEl.classList.toggle('is-compact', screenEl.clientHeight < 135);
      resSpan.style.fontSize = '';
      if (err) return;
      const cs = getComputedStyle(screenEl);
      const innerH = screenEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const room = innerH - exprEl.offsetHeight - 4;
      let size = 56;
      if (room > 0 && size * 1.2 > room) size = Math.max(16, Math.floor(room / 1.2));
      resSpan.style.fontSize = size + 'px';
      const avail = resEl.clientWidth, w = resSpan.scrollWidth;
      if (avail > 0 && w > avail) resSpan.style.fontSize = Math.max(10, size * avail / w) + 'px';
    }

    function paintSci() {
      const sh = page.shift, hy = page.hyp;
      ['sin', 'cos', 'tan', 'log', 'ln', 'sq', 'pow', 'sqrt', 'fact', 'inv'].forEach((phys) => {
        const b = KEYS.get(phys), t = sciLabel(phys, sh, hy), id = page.resolve(phys);
        if (b.textContent !== t) b.textContent = t;
        const a = SCI_ARIA[id] || t;
        if (b.getAttribute('aria-label') !== a) b.setAttribute('aria-label', a);
      });
      [['shift', sh], ['hyp', hy]].forEach(([k, on]) => { const b = KEYS.get(k); b.classList.toggle('cc-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      const d = KEYS.get('drg'), f = KEYS.get('fmt');
      d.textContent = page.angleLabel; d.setAttribute('aria-label', 'หน่วยมุม ' + page.angleLabel + ' (' + DRG_ARIA[page.angleLabel] + ') กดเพื่อเปลี่ยน');
      f.textContent = page.formatLabel; f.setAttribute('aria-label', 'รูปแบบตัวเลข ' + page.formatLabel + ' (' + FMT_ARIA[page.formatLabel] + ') กดเพื่อเปลี่ยน');
      if (modeEl) { modeEl.textContent = page.angleLabel; modeEl.setAttribute('aria-label', 'หน่วยมุม ' + page.angleLabel + ' (' + DRG_ARIA[page.angleLabel] + ')'); }
      if (memFlag) memFlag.hidden = !page.memoryOn;
    }

    function paintOut() {
      if (!page.justEvaluated || page.error) { out.hidden = true; if (fracBtn) fracBtn.hidden = true; stepKey = null; fracState = null; return; }
      const res = page.resultText;
      const key = (kind === 'sci' ? page.lastExpr : page.input.lastExpression) + '|' + res + '|' + (kind === 'sci' ? page.engine.angle : '');
      if (key === stepKey) return;
      stepKey = key;
      const steps = stepsFor(page);
      const html = '<strong>คำตอบ = ' + esc(res) + '</strong>' + (steps && steps.length && Hk.stepsHtml ? Hk.stepsHtml(steps) : '');
      if (Hk.show) Hk.show(out, html); else { out.hidden = false; out.innerHTML = html; }
      if (fracBtn) {
        const ft = window.P2bTools && window.P2bTools.toFractionText(page.result.toDouble());
        fracState = ft ? { f: ft.text + (ft.mixed ? ' = ' + ft.mixed : ''), d: res, frac: false } : null;
        fracBtn.hidden = !ft; fracBtn.textContent = 'แสดงเป็นเศษส่วน';
      }
    }

    function render() {
      const s = page.snap();
      const err = s.error !== '';
      exprSpan.textContent = s.expression;
      resEl.classList.toggle('is-err', err);
      resSpan.textContent = err ? s.error : s.result;
      resEl.setAttribute('aria-label', err ? s.error : 'ผลลัพธ์ ' + (s.result || 'ยังไม่มี') + ' แตะเพื่อคัดลอก');
      if (kind === 'sci') paintSci();
      paintOut();
      fit();
    }

    function press(id) {
      try { page.press(id); } catch (e) { return; }
      if (page.history) {
        history.unshift(page.history); history = history.slice(0, 20); store.set(HKEY[kind], history);
        if (!hist.hidden) paintHist();
      }
      render();
    }

    form.addEventListener('click', (e) => {
      const b = e.target.closest('[data-key]');
      if (b && form.contains(b)) { press(b.dataset.key); return; }
      if (e.target.closest('[data-cc-open-history]')) { setHist(hist.hidden); return; }
      if (e.target.closest('[data-cc-close-history]')) { setHist(false); return; }
      const h = e.target.closest('[data-hist]');
      if (h) { const it = history[Number(h.dataset.hist)]; if (it) { page.useValue(it.r); setHist(false); render(); } return; }
      if (e.target.closest('[data-history-clear]')) { history = []; store.set(HKEY[kind], history); paintHist(); }
    });

    function copy() {
      if (resEl.classList.contains('is-err')) return;
      const t = page.copyText;
      if (!t) return;
      const done = () => toast('คัดลอกผลลัพธ์แล้ว'), bad = () => toast('คัดลอกไม่ได้ เลือกข้อความเอง');
      try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).then(done, bad); return; } } catch (_) {}
      try { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); ok ? done() : bad(); } catch (_) { bad(); }
    }
    resEl.addEventListener('click', copy);
    resEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); copy(); } });

    if (fracBtn) fracBtn.addEventListener('click', () => {
      if (!fracState) return;
      fracState.frac = !fracState.frac;
      const s = $('strong', out);
      if (s) s.textContent = 'คำตอบ = ' + (fracState.frac ? fracState.f : fracState.d);
      fracBtn.textContent = fracState.frac ? 'แสดงเป็นทศนิยม' : 'แสดงเป็นเศษส่วน';
    });

    // ---- คีย์บอร์ดคอม: แปลงเป็น id ปุ่มแล้วเข้าทาง press() เดียวกับการกดปุ่ม ----
    function keyId(e) {
      const k = e.key, sci = kind === 'sci';
      if (/^[0-9]$/.test(k)) return sci ? k : 'd' + k;
      switch (k) {
        case '.': case ',': return sci ? '.' : 'dot';
        case '+': return sci ? 'add' : 'add';
        case '-': case MINUS: return sci ? 'sub' : 'sub';
        case '*': case '×': case 'x': case 'X': return sci ? 'mul' : 'mul';
        case '/': case '÷': return sci ? 'div' : 'div';
        case '%': return sci ? 'pct' : 'percent';
        case 'Enter': case '=': return sci ? 'eq' : 'equals';
        case 'Backspace': return sci ? 'del' : 'back';
        case 'Escape': case 'Delete': case 'c': case 'C': return sci ? 'ac' : 'clear';
        case '(': return sci ? 'lp' : (page.input.parenCloses ? null : 'paren');
        case ')': return sci ? 'rp' : (page.input.parenCloses ? 'paren' : null);
        case '^': return sci ? 'pow' : (kind === 'math' ? 'power' : null);
        case '!': return sci ? 'fact' : (kind === 'math' ? 'factorial' : null);
        case 'p': case 'P': return sci ? 'pi' : (kind === 'math' ? 'pi' : null);
        case 'e': return sci ? 'ee' : null;
        case 'E': return sci ? 'exp' : null;
      }
      return null;
    }
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (!hist.hidden) { if (e.key === 'Escape') { e.preventDefault(); setHist(false); } return; }
      if (t && t.tagName === 'BUTTON' && e.key === 'Enter' && form.contains(t) && t.closest('[data-key]')) {
        const eq = KEYS.has('equals') ? 'equals' : (KEYS.has('eq') ? 'eq' : null);
        if (eq) { e.preventDefault(); press(eq); return; }
      }
      if (t && t.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
      if (t && t.tagName === 'A' && e.key === 'Enter') return;
      if (t && t.getAttribute && t.getAttribute('role') === 'button' && (e.key === 'Enter' || e.key === ' ')) return;
      if (e.key === ' ') return;
      const id = keyId(e);
      if (!id || !KEYS.has(id)) return;
      e.preventDefault();
      press(id);
    });

    // มือถือ: ความสูงตัวเครื่อง = จอ − ส่วนที่อยู่เหนือตัวเครื่อง − แบนเนอร์ (วัดจริง ไม่เดา) เพื่อให้เห็นถึงปุ่มล่างสุดโดยไม่ต้องเลื่อนจอ
    const mq = window.matchMedia ? window.matchMedia('(max-width:719px)') : null;
    function measure() {
      if (!mq || !mq.matches) { form.style.removeProperty('--rsv'); return; }
      const bn = parseFloat(getComputedStyle(form).getPropertyValue('--bn')) || 0;
      const top = form.getBoundingClientRect().top + (window.pageYOffset || 0);
      form.style.setProperty('--rsv', Math.ceil(top + bn + 6) + 'px');
    }
    measure();
    window.addEventListener('resize', () => { measure(); fit(); });
    window.addEventListener('load', () => { measure(); fit(); });
    if (window.ResizeObserver) { new ResizeObserver(() => { measure(); }).observe(document.body); new ResizeObserver(() => fit()).observe(screenEl); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    form.addEventListener('submit', (e) => e.preventDefault());
    paintHist();
    render();
    form.dataset.ready = '1';
  }
  $$('form[data-craft]').forEach(init);
})();
