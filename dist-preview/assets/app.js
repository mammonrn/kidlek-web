(function(){
  'use strict';
  const C=window.KidlekCore, cfg=window.KIDLEK_CONFIG||{};
  const app=cfg.app||{};
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
  function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  // ---- แถบชวนติดตั้งแอปด้านล่างจอ (12 Dec 2026) ร่างโดย gpt ตรวจโดย Claude · แผนที่หน้า→แอปอยู่ที่ site-config.json banner ----
  let onFirstResult=null, appBannerDismissed=false;
  function show(node,html,ok=true){node.hidden=false;node.innerHTML=html;if(ok&&onFirstResult){const t=onFirstResult;onFirstResult=null;try{t();}catch(_){}}}
  function error(node,e){show(node,'<strong>คำนวณไม่ได้</strong><p>'+esc(e&&e.message?e.message:'เกิดข้อผิดพลาด กรุณาตรวจข้อมูลอีกครั้ง')+'</p>',false);}
  function setupAppBanner(){
    try{
      if(!navigator.userAgent.includes('Android'))return;
      const body=document.body, root=document.documentElement, page=body.dataset.page, tool=body.dataset.tool, banner=cfg.banner;
      const owns=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k);
      if(!banner||page===undefined||page==='404'||!owns(banner.pages,page))return;
      const name=banner.pages[page]; if(!owns(banner.apps,name))return;
      const appInfo=banner.apps[name], production=appInfo.status==='production';
      if(production&&!appInfo.playUrl)return;
      const KEY='kidlek-banner-hide-until'; let deferred=null;
      if(production)window.addEventListener('beforeinstallprompt',e=>{try{e.preventDefault();deferred=e;}catch(_){}});
      const hidden=()=>{if(appBannerDismissed)return true;try{return Number(localStorage.getItem(KEY))>Date.now();}catch(_){return false;}};
      const make=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;if(text!==undefined)el.textContent=text;return el;};
      function display(){
        if(hidden()||document.querySelector('.app-banner'))return;
        const aside=make('aside','app-banner'); aside.setAttribute('aria-label','ติดตั้งแอป '+name);
        const inner=make('div','app-banner-inner'), icon=make('img','app-banner-icon');
        icon.width=icon.height=32; icon.alt=''; icon.src=appInfo.icon;
        const text=make('span','app-banner-text',production?'ใช้แบบออฟไลน์บนมือถือ · '+name+' ฟรี':'ลองแอป '+name+' ก่อนใคร ฟรี');
        const link=make('a','app-banner-install',production?'ติดตั้ง':'ร่วมทดสอบ');
        link.href=production?appInfo.playUrl+'&referrer=utm_source%3Dkidlek%26utm_medium%3Dbanner%26utm_campaign%3D'+encodeURIComponent(tool||'home'):banner.joinUrl+'?utm_source=kidlek&utm_medium=banner&utm_campaign='+encodeURIComponent(body.dataset.campaign||page||'home');
        const close=make('button','app-banner-close','✕'); close.type='button'; close.setAttribute('aria-label','ปิด');
        if(production)link.addEventListener('click',e=>{if(!deferred)return;e.preventDefault();const d=deferred;deferred=null;try{Promise.resolve(d.prompt()).catch(()=>{location.href=link.href;});}catch(_){location.href=link.href;}});
        close.addEventListener('click',()=>{appBannerDismissed=true;try{localStorage.setItem(KEY,String(Date.now()+(banner.hideDays||7)*86400000));}catch(_){}root.classList.remove('has-app-banner');aside.remove();});
        [icon,text,link,close].forEach(el=>inner.appendChild(el)); aside.appendChild(inner); body.appendChild(aside); root.classList.add('has-app-banner');
      }
      onFirstResult=()=>{
        if(hidden())return;
        const links=$$('.app-cta a');
        if(!links.length||typeof IntersectionObserver!=='function')return display();
        const seen=new Map();
        const io=new IntersectionObserver(entries=>{try{entries.forEach(en=>seen.set(en.target,en.isIntersecting));if(seen.size<links.length||links.some(l=>seen.get(l)))return;io.disconnect();display();}catch(_){}},{threshold:0});
        links.forEach(l=>io.observe(l));
      };
    }catch(_){onFirstResult=null;}
  }

  function stepsHtml(list){return list&&list.length?'<ol class="steps">'+list.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'';}
  function cta(){
    $$('[data-app-cta]').forEach(n=>{if(!app.playUrl||n.querySelector('a'))return;const a=document.createElement('a');a.className='button primary';const page=document.body.dataset.campaign||'home';a.href=app.playUrl+'&referrer=utm_source%3Dkidlek%26utm_medium%3Dweb%26utm_campaign%3D'+encodeURIComponent(page);a.innerHTML='<span class="nw">ใช้บนมือถือแบบไม่ต้องต่อเน็ต</span> <span class="nw">ติดตั้ง MathCraft ฟรี</span>';n.appendChild(a);});
  }
  // localStorage อาจถูกปิด (โหมดส่วนตัว/นโยบายเบราว์เซอร์) ทุกครั้งที่อ่านเขียนจึงห่อ try/catch แล้วทำงานต่อแบบไม่จำ
  const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v);}catch(_){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}}};
  function setupBasic(scientific){
    const form=$('[data-tool-form]'), display=$('[data-display]'), out=$('[data-result]'); if(!form||!display)return;
    const keys={C:'', '⌫':'back','÷':'/','×':'*','−':'-','=':'equals'};
    const HKEY='kidlek-history', MKEY='kidlek-memory', memEl=$('[data-mem]',form), histBox=$('[data-history]',form), histList=$('[data-history-list]',form);
    let shown=false; // true = ช่องโจทย์ยังเป็นโจทย์ที่เพิ่งกด = (M+ M− ใช้คำตอบที่แสดง ไม่คิดโจทย์ซ้ำด้วย Ans ใหม่)
    let ans=store.get('kidlek-ans',null), mem=store.get(MKEY,null), hist=store.get(HKEY,[]);
    if(!Array.isArray(hist))hist=[];
    const fmt=v=>C.formatGeneral(v,12);
    function paintMem(){if(!memEl)return;const on=typeof mem==='number'&&Number.isFinite(mem);memEl.hidden=!on;memEl.textContent=on?'M = '+fmt(mem):'';}
    function paintHist(){if(!histBox||!histList)return;histBox.hidden=!hist.length;histList.innerHTML=hist.map((h,i)=>'<li><button type="button" class="calc-hist-item" data-hist="'+i+'"><span>'+esc(h.e)+'</span> = <b>'+esc(h.r)+'</b></button></li>').join('');}
    function evaluate(text){const r=C.evaluateWithSteps(C.expandAns(text,ans),scientific);return r;}
    function calculate(){try{const text=display.value.trim();const r=evaluate(text);ans=Number(r.value);shown=true;store.set('kidlek-ans',Number.isFinite(ans)?ans:null);
      if(!scientific){hist.unshift({e:text,r:fmt(r.value)});hist=hist.slice(0,20);store.set(HKEY,hist);paintHist();}
      show(out,'<strong>คำตอบ = '+esc(fmt(r.value))+'</strong>'+stepsHtml(r.steps));}catch(e){error(out,e);}}
    function memAdd(sign){try{const text=display.value.trim();const v=(shown||!text)?ans:Number(evaluate(text).value);if(typeof v!=='number'||!Number.isFinite(v))throw new Error('ยังไม่มีตัวเลขให้เก็บ กรอกโจทย์หรือกด = ก่อน');mem=(typeof mem==='number'?mem:0)+sign*v;store.set(MKEY,mem);paintMem();}catch(e){error(out,e);}}
    function press(k){
      const wasShown=shown;if(!/^M[+−]$/.test(k))shown=false;
      if(k==='C'){display.value='';out.hidden=true;return}
      if(k==='⌫'){display.value=display.value.slice(0,-1);return}
      if(k==='='){calculate();return}
      if(k==='±'){display.value=C.toggleSign(display.value);return}
      if(k==='MC'){mem=null;store.set(MKEY,null);paintMem();return}
      if(k==='MR'){if(typeof mem!=='number')return;const m=C.formatGeneral(mem,15).replace(/,/g,''),t=mem<0?'('+m+')':m;display.value=(wasShown?'':display.value.replace(/(\(-)?(\d+(\.\d*)?|\.\d+|Ans)\)?$/,''))+t;return}
      if(k==='M+'){memAdd(1);return}
      if(k==='M−'){memAdd(-1);return}
      display.value+=(keys[k]||k);
    }
    $$('[data-key]',form).forEach(b=>b.addEventListener('click',()=>{press(b.dataset.key);display.focus();}));
    if(histList)histList.addEventListener('click',e=>{const b=e.target.closest('[data-hist]');if(!b)return;const h=hist[Number(b.dataset.hist)];if(h){display.value=h.e;display.focus();}});
    const clr=$('[data-history-clear]',form);if(clr)clr.addEventListener('click',()=>{hist=[];store.set(HKEY,hist);paintHist();});
    form.addEventListener('submit',e=>{e.preventDefault();calculate();});
    display.addEventListener('input',()=>{shown=false;});
    display.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();calculate();}else if(e.key==='Escape'){e.preventDefault();press('C');}});
    // พิมพ์ได้แม้ไม่ได้คลิกช่องโจทย์ (ยกเว้นตอนพิมพ์ในช่องอื่น)
    document.addEventListener('keydown',e=>{if(e.target===display||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
      if(e.key==='Enter'&&t&&t.tagName==='BUTTON')return;
      if(/^[0-9.+\-*/()%^]$/.test(e.key)){e.preventDefault();shown=false;display.value+=e.key;display.focus();}
      else if(e.key==='Enter'){e.preventDefault();calculate();}else if(e.key==='Escape'){press('C');}else if(e.key==='Backspace'){e.preventDefault();press('⌫');}});
    paintMem();paintHist();
  }
  function numberInput(el){const n=Number(el.value);if(!Number.isFinite(n))throw new Error('กรุณากรอกตัวเลขให้ครบ');return n;}
  function groupNumber(value){const s=C.formatGeneral(value),parts=s.split('.');parts[0]=parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');return parts.join('.');}
  function copyText(t){try{if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(t);}catch(_){}
    return new Promise((ok,no)=>{try{const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const r=document.execCommand('copy');ta.remove();r?ok():no(new Error('copy'));}catch(e){no(e);}});}
  function setupWht(){const form=$('[data-wht-form]');if(!form)return;const out=$('[data-wht-result]',form),copyBtn=$('[data-wht-copy]',form);let text='';
    const M=v=>C.formatMoney(v);
    function run(){try{const role=(form.querySelector('[name=wht-role]:checked')||{}).value||'payer';const rv=$('[data-wht-rate]',form).value,ewht=rv==='e1',rate=ewht?1:Number(rv);const raw=String($('[data-wht-amount]',form).value).replace(/,/g,'').trim();if(!/^\d+(\.\d{1,2})?$/.test(raw))throw new Error(/^\d+\.\d{3,}$/.test(raw)?'กรอกจำนวนเงินไม่เกินทศนิยม 2 ตำแหน่ง (สตางค์)':'กรอกจำนวนเงินเป็นตัวเลข เช่น 10000 หรือ 1234.50');const r=C.withholding(raw,$('[data-wht-vat]',form).value,rate);
      const head=role==='payer'?'ยอดที่ต้องโอนให้ผู้รับ = '+M(r.transfer)+' บาท':'ยอดที่จะได้รับโอน = '+M(r.transfer)+' บาท';
      const rows=[['ยอดก่อน VAT',r.base],['VAT 7%',r.vat],['ยอดรวม VAT',r.gross],['หัก ณ ที่จ่าย '+r.rate+'%'+(ewht?' (e-Withholding Tax)':''),-r.wht],['ยอดโอนจริง',r.transfer]];
      const note=role==='payer'?(ewht?'ภาษี '+M(r.wht)+' บาท ธนาคารนำส่งกรมสรรพากรให้ผ่านระบบ e-Withholding Tax':'นำส่งภาษี '+M(r.wht)+' บาทให้กรมสรรพากร และออกหนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ) ให้ผู้รับ'):'ภาษีที่ถูกหัก '+M(r.wht)+' บาท ใช้เครดิตตอนยื่นแบบภาษีเงินได้ ขอหนังสือรับรอง (50 ทวิ) จากผู้จ่าย'+(ewht?' หรือดูในระบบ e-Withholding Tax':'');
      const warn=(r.below1000&&!ewht)?'<p class="field-note">ยอดก่อน VAT ต่ำกว่า 1,000 บาท โดยทั่วไปยังไม่ต้องหัก ณ ที่จ่าย เว้นแต่สัญญาเดียวกันรวมแล้วตั้งแต่ 1,000 บาทขึ้นไป</p>':'';
      const steps=[];if(r.vatMode==='incl')steps.push(M(r.gross)+' ÷ 1.07 = '+M(r.base)+' (ยอดก่อน VAT)');else if(r.vatMode==='excl')steps.push(M(r.base)+' × 7% = '+M(r.vat)+' (VAT)');
      steps.push(M(r.base)+' × '+r.rate+'% = '+M(r.wht)+' (หัก ณ ที่จ่าย คิดจากยอดก่อน VAT)');steps.push(M(r.gross)+' − '+M(r.wht)+' = '+M(r.transfer)+' (ยอดโอนจริง)');
      show(out,'<strong>'+esc(head)+'</strong>'+warn+'<dl class="sci-rows">'+rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+(v<0?'−'+M(-v):M(v))+' บาท</dd>').join('')+'</dl><p>'+esc(note)+'</p>'+stepsHtml(steps));
      text=[head].concat(rows.map(([k,v])=>k+': '+(v<0?'-'+M(-v):M(v))+' บาท')).join('\n');copyBtn.disabled=false;copyBtn.textContent='คัดลอกผลลัพธ์';}catch(e){text='';copyBtn.disabled=true;error(out,e);}}
    form.addEventListener('submit',e=>{e.preventDefault();run();});
    $$('input,select',form).forEach(el=>el.addEventListener('change',()=>{if(!out.hidden)run();}));
    copyBtn.addEventListener('click',()=>{if(!text)return;copyText(text).then(()=>{copyBtn.textContent='คัดลอกแล้ว';},()=>{copyBtn.textContent='คัดลอกไม่ได้ เลือกข้อความเอง';});});
  }
  function setupVat(){setupWht();const form=$('[data-tool-form]'),out=$('[data-result]'),input=$('[data-vat-input]'),rateEl=$('[data-vat-rate]');if(!form)return;const rateOf=()=>{const r=rateEl?numberInput(rateEl):7;if(r<0||r>100)throw new Error('อัตรา VAT ต้องอยู่ระหว่าง 0 ถึง 100');return r;};const sync=()=>{const t=rateEl?rateEl.value.trim():'7';$$('[data-vat-label]').forEach(x=>x.textContent=t===''?'?':t);};if(rateEl){rateEl.addEventListener('input',sync);sync();}function mark(kind){$$('[data-vat-action]').forEach(b=>b.classList.toggle('primary',b.dataset.vatAction===kind));}function run(kind){try{const n=numberInput(input);if(n<0)throw new Error('จำนวนเงินต้องไม่ติดลบ');const r=rateOf(),rs=C.formatGeneral(r),f=C.formatGeneral(1+r/100);const {net,tax,total}=C.calculateVat(n,kind,r);mark(kind);if(kind==='remove'){show(out,'<strong>ราคาก่อน VAT = '+C.formatMoney(net)+' บาท</strong><p>VAT '+rs+'% = '+C.formatMoney(tax)+' บาท</p>'+stepsHtml([C.formatMoney(n)+' ÷ '+f+' = '+C.formatMoney(net),C.formatMoney(n)+' − '+C.formatMoney(net)+' = '+C.formatMoney(tax)]));}else{show(out,'<strong>ราคารวม VAT = '+C.formatMoney(total)+' บาท</strong><p>VAT '+rs+'% = '+C.formatMoney(tax)+' บาท</p>'+stepsHtml([C.formatMoney(n)+' × '+rs+' ÷ 100 = '+C.formatMoney(tax),C.formatMoney(n)+' + '+C.formatMoney(tax)+' = '+C.formatMoney(total)]));}}catch(e){error(out,e);}}form.addEventListener('submit',e=>{e.preventDefault();run('remove');});$$('[data-vat-action="add"]').forEach(b=>b.addEventListener('click',()=>run('add')));}
  function setupPercent(){const form=$('[data-tool-form]'),out=$('[data-result]');if(!form)return;form.addEventListener('submit',e=>{e.preventDefault();try{const p=numberInput($('[data-percent-p]')),n=numberInput($('[data-percent-n]'));const a=p*n/100;show(out,'<strong>'+C.formatMoney(a)+' คือ '+C.formatGeneral(p)+'% ของ '+C.formatMoney(n)+'</strong>'+stepsHtml([C.formatGeneral(p)+' ÷ 100 = '+C.formatGeneral(p/100),C.formatGeneral(p/100)+' × '+C.formatMoney(n)+' = '+C.formatMoney(a)]));}catch(err){error(out,err);}});}
  const UNIT={
    length:{m:['เมตร',1],km:['กิโลเมตร',1000],cm:['เซนติเมตร',.01],mm:['มิลลิเมตร',.001],in:['นิ้ว',.0254],ft:['ฟุต',.3048],yd:['หลา',.9144],mi:['ไมล์',1609.344],khuep:['คืบ',.25],sok:['ศอก',.5],wa:['วา',2],sen:['เส้น',40]},
    area:{sqm:['ตารางเมตร',1],sqwa:['ตารางวา',4],ngan:['งาน',400],rai:['ไร่',1600],acre:['เอเคอร์',4046.8564224]},
    volume:{l:['ลิตร',1],ml:['มิลลิลิตร',.001]},
    mass:{kg:['กิโลกรัม',1],g:['กรัม',.001],lb:['ปอนด์',.45359237]},
    time:{s:['วินาที',1],min:['นาที',60],h:['ชั่วโมง',3600],day:['วัน',86400]},
    speed:{mps:['เมตร/วินาที',1],kph:['กิโลเมตร/ชั่วโมง',.2777777777777778],mph:['ไมล์/ชั่วโมง',.44704]},
    temp:{c:['องศาเซลเซียส',0],f:['องศาฟาเรนไฮต์',0]},
    data:{bit:['บิต (bit)',.125],B:['ไบต์ (B)',1],KB:['KB กิโลไบต์ (1,000 ไบต์)',1e3],MB:['MB เมกะไบต์ (1,000² ไบต์)',1e6],GB:['GB กิกะไบต์ (1,000³ ไบต์)',1e9],TB:['TB เทราไบต์ (1,000⁴ ไบต์)',1e12],KiB:['KiB (1,024 ไบต์)',1024],MiB:['MiB (1,024² ไบต์)',1048576],GiB:['GiB (1,024³ ไบต์)',1073741824],TiB:['TiB (1,024⁴ ไบต์)',1099511627776]}
  };
  window.KidlekUnits=UNIT;
  function fillUnits(cat){const from=$('[data-unit-from]'),to=$('[data-unit-to]');if(!from)return;const list=Object.entries(UNIT[cat]);const opts=list.map(([k,v])=>'<option value="'+k+'">'+v[0]+'</option>').join('');from.innerHTML=opts;to.innerHTML=opts;if(cat==='length')to.value='in';}
  function setupUnit(){const form=$('[data-tool-form]'),out=$('[data-result]'),cat=$('[data-unit-cat]');if(!form)return;fillUnits(cat.value);cat.addEventListener('change',()=>fillUnits(cat.value));form.addEventListener('submit',e=>{e.preventDefault();try{const n=numberInput($('[data-unit-n]')),from=$('[data-unit-from]').value,to=$('[data-unit-to]').value;const ans=C.convertUnit(n,cat.value,from,to);show(out,'<strong>'+C.formatUnit(n)+' '+UNIT[cat.value][from][0]+' = '+C.formatUnit(ans)+' '+UNIT[cat.value][to][0]+'</strong>'+stepsHtml([C.formatUnit(n)+' × ค่ากลางของหน่วยต้นทาง', 'หารด้วยค่ากลางของหน่วยปลายทาง', 'ได้ '+C.formatUnit(ans)+' '+UNIT[cat.value][to][0]]));}catch(err){error(out,err);}});}
  function setupEquation(){const form=$('[data-tool-form]'),out=$('[data-result]'),mode=$('[data-equation-mode]'),cwrap=$('[data-eq-c-wrap]');if(!form)return;mode.addEventListener('change',()=>{cwrap.hidden=mode.value==='linear';});form.addEventListener('submit',e=>{e.preventDefault();try{const a=numberInput($('[data-eq-a]')),b=numberInput($('[data-eq-b]'));if(a===0)throw new Error('ค่า a ต้องไม่เป็นศูนย์');if(mode.value==='linear'){const x=-b/a;show(out,'<strong>x = '+C.formatGeneral(x)+'</strong>'+stepsHtml([C.formatGeneral(a)+'x + ('+C.formatGeneral(b)+') = 0',C.formatGeneral(a)+'x = '+C.formatGeneral(-b),'x = '+C.formatGeneral(x)]));}else{const c=numberInput($('[data-eq-c]')),d=b*b-4*a*c;if(d<0)throw new Error('สมการนี้ไม่มีคำตอบจริง');const x1=(-b-Math.sqrt(d))/(2*a),x2=(-b+Math.sqrt(d))/(2*a);show(out,'<strong>x = '+C.formatGeneral(x1)+' หรือ '+C.formatGeneral(x2)+'</strong>'+stepsHtml(['Δ = b² − 4ac = '+C.formatGeneral(d),'x = (−b − √Δ) ÷ 2a = '+C.formatGeneral(x1),'x = (−b + √Δ) ÷ 2a = '+C.formatGeneral(x2)]));}}catch(err){error(out,err);}});}
  function setupBase(){const form=$('[data-tool-form]'),out=$('[data-result]');if(!form)return;form.addEventListener('submit',e=>{e.preventDefault();try{const n=$('[data-base-n]').value,from=$('[data-base-from]').value,to=$('[data-base-to]').value,ans=C.convertBase(n,from,to);show(out,'<strong>'+esc(ans)+' (ฐาน '+esc(to)+')</strong>'+stepsHtml(['อ่าน '+esc(n)+' ในฐาน '+from,'แปลงค่าจำนวนเต็มเป็นฐาน '+to,'ได้ '+ans]));}catch(err){error(out,err);}});}
  function setupGcd(){const form=$('[data-tool-form]'),out=$('[data-result]');if(!form)return;form.addEventListener('submit',e=>{e.preventDefault();try{const raw=$('[data-gcd-n]').value.split(',').map(x=>x.trim());if(raw.length<2||raw.some(x=>!/^[0-9]+$/.test(x)))throw new Error('กรุณากรอกจำนวนเต็มไม่ติดลบอย่างน้อย 2 จำนวน คั่นด้วยจุลภาค');const nums=raw.map(BigInt),g=nums.slice(1).reduce((a,b)=>C.gcd(a,b),nums[0]),l=nums.slice(1).reduce((a,b)=>C.lcm(a,b),nums[0]);show(out,'<strong>ห.ร.ม. = '+g+' · ค.ร.น. = '+l+'</strong>'+stepsHtml(['ใช้การหารเอาเศษซ้ำเพื่อหา ห.ร.ม.','ใช้ผลคูณหารด้วย ห.ร.ม. เพื่อหา ค.ร.น.','ได้ ห.ร.ม. '+g+' และ ค.ร.น. '+l]));}catch(err){error(out,err);}});}
  function setupFraction(){const form=$('[data-tool-form]'),out=$('[data-result]');if(!form)return;form.addEventListener('submit',e=>{e.preventDefault();try{const op=$('[data-frac-op]').value.replace('−','-'),[n,d]=C.fraction($('[data-frac-a]').value,$('[data-frac-b]').value,op,$('[data-frac-c]').value,$('[data-frac-d]').value);show(out,'<strong>คำตอบ = '+n+'/'+d+'</strong>'+stepsHtml(['ทำส่วนให้เหมาะกับเครื่องหมาย '+op,'คำนวณเศษและส่วน','ตัดทอนด้วย ห.ร.ม. ได้ '+n+'/'+d]));}catch(err){error(out,err);}});}
  function setupNewConverters(){
    $$('[data-pct-action]').forEach(b=>b.addEventListener('click',()=>{try{const mode=b.dataset.pctAction;let msg;if(mode==='share'){const a=numberInput($('[data-pct-a]')),base=numberInput($('[data-pct-b]'));if(base===0)throw new Error('B ต้องไม่เป็นศูนย์');msg='A เป็น '+C.formatGeneral(a/base*100)+'% ของ B';}else if(mode==='discount'){const price=numberInput($('[data-pct-price]')),pct=numberInput($('[data-pct-discount]'));msg='ลด '+C.formatGeneral(pct)+'% เหลือ '+C.formatMoney(price*(1-pct/100))+' บาท';}else{const old=numberInput($('[data-pct-old]')),next=numberInput($('[data-pct-new]'));if(old===0)throw new Error('ค่าเริ่มต้นต้องไม่เป็นศูนย์');msg=(next>=old?'เพิ่มขึ้น ':'ลดลง ')+C.formatGeneral(Math.abs((next-old)/old*100))+'%';}show($('[data-pct-result]'),'<strong>'+msg+'</strong>');}catch(e){error($('[data-pct-result]'),e);}}));
    $$('[data-inch-way]').forEach(b=>b.addEventListener('click',()=>{try{const n=numberInput($('[data-inch-value]')),cm=b.dataset.inchWay==='inch',ans=cm?n*2.54:n/2.54;show($('[data-inch-result]'),'<strong>'+C.formatGeneral(n)+' '+(cm?'นิ้ว = '+ans.toFixed(2)+' เซนติเมตร': 'เซนติเมตร = '+ans.toFixed(2)+' นิ้ว')+'</strong>');cta();}catch(e){error($('[data-inch-result]'),e);}}));
    $('[data-area-calc]')?.addEventListener('click',()=>{try{const rai=numberInput($('[data-area-rai]')),ngan=numberInput($('[data-area-ngan]')),wa=numberInput($('[data-area-wa]')),total=rai*400+ngan*100+wa;show($('[data-area-result]'),'<strong>'+groupNumber(total)+' ตารางวา · '+groupNumber(total*4)+' ตารางเมตร</strong>');cta();}catch(e){error($('[data-area-result]'),e);}});
    $('[data-area-reverse]')?.addEventListener('click',()=>{try{let left=numberInput($('[data-area-sqm]'))/4;const rai=Math.floor(left/400);left-=rai*400;const ngan=Math.floor(left/100);left-=ngan*100;show($('[data-area-reverse-result]'),'<strong>'+rai+' ไร่ '+ngan+' งาน '+C.formatGeneral(left)+' ตารางวา</strong>');cta();}catch(e){error($('[data-area-reverse-result]'),e);}});
  }
  // ---- เครื่องคำนวณชุดที่ 2 (12 Dec 2026) ร่างโดย gpt ตรวจแก้โดย Claude ----
  function fx(n,d){d=d===undefined?2:d;let s=(Math.round(n*Math.pow(10,d))/Math.pow(10,d)).toFixed(d);if(s.indexOf('.')>=0)s=s.replace(/0+$/,'').replace(/\.$/,'');if(s==='-0')s='0';const p=s.split('.');p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');return p.join('.');}
  function onSubmit(run){const form=$('[data-tool-form]'),out=$('[data-result]');if(!form)return null;form.addEventListener('submit',e=>{e.preventDefault();try{run(out);cta();}catch(err){error(out,err);}});return form;}
  function setupTdee(){onSubmit(out=>{const sex=$('[data-tdee-sex]').value,w=numberInput($('[data-tdee-w]')),h=numberInput($('[data-tdee-h]')),age=numberInput($('[data-tdee-age]')),f=Number($('[data-tdee-act]').value);const r=C.tdee(sex,w,h,age,f);show(out,'<strong>TDEE ≈ '+fx(r.tdee,0)+' kcal ต่อวัน</strong><p>BMR ≈ '+fx(r.bmr,0)+' kcal ต่อวัน (ค่าประมาณจากสูตร)</p>'+stepsHtml(['BMR = 10 × '+fx(w)+' + 6.25 × '+fx(h)+' − 5 × '+fx(age)+(sex==='male'?' + 5':' − 161')+' = '+fx(r.bmr),'TDEE = BMR × ตัวคูณกิจกรรม = '+fx(r.bmr)+' × '+f+' = '+fx(r.tdee),'ปัดเป็นจำนวนเต็ม: BMR ≈ '+fx(r.bmr,0)+', TDEE ≈ '+fx(r.tdee,0)])+tdeeExtra(r,f));});}
  // 15 Dec 2026 (P1): แคลอรีตามเป้าหมาย และ TDEE ทุกระดับกิจกรรม (ตัวคูณอ่านจากตัวเลือกในฟอร์ม จึงตรงกับฟอร์มเสมอ)
  function tdeeExtra(r,f){const goals=C.tdeeGoals(r.tdee,r.bmr);
    const g='<h3 class="sub-h">แคลอรีต่อวันตามเป้าหมาย</h3><div class="table-wrap"><table class="mini-table"><tr><th>เป้าหมาย</th><th>kcal ต่อวัน</th><th>น้ำหนักต่อสัปดาห์ (ประมาณ)</th></tr>'+goals.map(x=>'<tr'+(x.delta===0?' class="hl"':'')+'><td>'+esc(x.label)+'</td>'+(x.belowBmr?'<td colspan="2" class="warn-cell">ต่ำกว่า BMR ไม่แนะนำโดยไม่มีแพทย์หรือนักโภชนาการดูแล</td></tr>':'<td>'+fx(x.kcal,0)+(x.delta?' ('+(x.delta>0?'+':'−')+Math.abs(x.delta)+')':'')+'</td><td>'+(x.delta?(x.delta>0?'+':'−')+fx(Math.abs(x.kgPerWeek),2)+' กก.':'คงที่')+'</td></tr>')).join('')+'</table></div>';
    const low=goals.some(x=>x.belowBmr)?'<p class="field-note">เป้าบางแถวต่ำกว่า BMR ('+fx(r.bmr,0)+' kcal) การกินต่ำกว่านี้นานๆ ควรปรึกษาแพทย์หรือนักโภชนาการ</p>':'';
    const acts=$$('[data-tdee-act] option').map(o=>({f:Number(o.value),t:o.textContent.replace(/\s*\(× [\d.]+\)\s*$/,'')}));
    const t='<h3 class="sub-h">TDEE ทุกระดับกิจกรรม</h3><div class="table-wrap"><table class="mini-table"><tr><th>ระดับกิจกรรม</th><th>ตัวคูณ</th><th>TDEE (kcal)</th></tr>'+acts.map(a=>'<tr'+(a.f===f?' class="hl"':'')+'><td>'+esc(a.t)+(a.f===f?' (ที่เลือก)':'')+'</td><td>'+a.f+'</td><td>'+fx(r.bmr*a.f,0)+'</td></tr>').join('')+'</table></div>';
    return g+low+'<p class="field-note">น้ำหนักต่อสัปดาห์คิดจาก kcal ที่ขาดหรือเกินต่อวัน × 7 ÷ 7,700 (ไขมัน 1 กก. ≈ 7,700 kcal) เป็นค่าประมาณ ร่างกายจริงเปลี่ยนตามเวลา</p>'+t;}
  // พ.ศ./ค.ศ.: เปลี่ยนตัวเลือกแล้วแปลงปีที่กรอกไว้ให้ทันที (±543) และเปลี่ยนตัวอย่างในช่อง
  function eraSwitch(sel,yearInputs,onChange){if(!sel)return;let prev=sel.value;sel.addEventListener('change',()=>{const d=sel.value==='be'?543:-543;if(sel.value!==prev)yearInputs.forEach(i=>{const v=Number(i.value);if(i.value.trim()!==''&&Number.isInteger(v))i.value=v+d;i.placeholder=sel.value==='be'?'เช่น 2540':'เช่น 1997';});prev=sel.value;if(onChange)onChange();});}
  function setupDateDiff(){const form=$('[data-dd-form]');if(!form)return;const q=s=>$(s,form),era=q('[data-dd-era]'),out=q('[data-dd-result]'),addOut=q('[data-dd-add-result]');
    const yr=()=>era.value==='be'?543:0;const read=p=>[C.eraToCE(numberInput(q('[data-'+p+'-y]')),era.value),Number(q('[data-'+p+'-m]').value),numberInput(q('[data-'+p+'-d]'))];
    const t=new Date(),fill=(p,dt)=>{q('[data-'+p+'-d]').value=dt.getDate();q('[data-'+p+'-m]').value=String(dt.getMonth()+1);q('[data-'+p+'-y]').value=dt.getFullYear()+yr();};
    fill('dda',t);fill('ddb',new Date(t.getFullYear(),11,31));
    function count(){try{const a=read('dda'),b=read('ddb'),r=C.dateDiff(...a,...b),e=era.value,F=d=>C.thaiDate(d,e);
      const steps=[F(r.start)+' ถึง '+F(r.end),'ห่างกัน '+groupNumber(r.days)+' วัน = '+r.weeks+' สัปดาห์ '+r.restDays+' วัน','นับรวมวันแรกและวันสุดท้าย = '+groupNumber(r.days)+' + 1 = '+groupNumber(r.inclusive)+' วัน','ไม่นับวันอาทิตย์ เหลือวันทำงาน 6 วันต่อสัปดาห์ '+groupNumber(r.work6)+' วัน','ไม่นับวันเสาร์และอาทิตย์ เหลือวันทำงาน 5 วันต่อสัปดาห์ '+groupNumber(r.work5)+' วัน'];
      show(out,'<strong>ห่างกัน '+groupNumber(r.days)+' วัน</strong>'+(r.swapped?'<p class="field-note">วันสิ้นสุดอยู่ก่อนวันเริ่มต้น จึงนับจากวันที่น้อยกว่าให้</p>':'')+'<dl class="sci-rows"><dt>ทุกวัน (นับรวมวันแรกและวันสุดท้าย)</dt><dd>'+groupNumber(r.inclusive)+' วัน</dd><dt>วันทำงาน 5 วันต่อสัปดาห์ (จันทร์–ศุกร์)</dt><dd>'+groupNumber(r.work5)+' วัน</dd><dt>วันทำงาน 6 วันต่อสัปดาห์ (จันทร์–เสาร์)</dt><dd>'+groupNumber(r.work6)+' วัน</dd></dl>'+stepsHtml(steps));}catch(e){error(out,e);}}
    function shift(sign){try{const a=read('dda'),raw=String(q('[data-dd-n]').value).replace(/,/g,'').trim(),n=Number(raw);if(raw===''||!Number.isInteger(n)||n<0)throw new Error('กรอกจำนวนวันเป็นจำนวนเต็มบวก เช่น 30');const r=C.addDays(...a,sign*n),e=era.value,start=C.addDays(...a,0);
      show(addOut,'<strong>'+esc(C.thaiDate(r,e))+'</strong>'+stepsHtml([C.thaiDate(start,e)+(sign>0?' + ':' − ')+groupNumber(n)+' วัน = '+C.thaiDate(r,e)]));}catch(e){error(addOut,e);}}
    form.addEventListener('submit',e=>{e.preventDefault();count();});q('[data-dd-add]').addEventListener('click',()=>shift(1));q('[data-dd-sub]').addEventListener('click',()=>shift(-1));
    eraSwitch(era,[q('[data-dda-y]'),q('[data-ddb-y]')],()=>{if(!out.hidden)count();if(!addOut.hidden)addOut.hidden=true;});}
  function setupAge(){setupDateDiff();const ageEra=$('[data-age-era]');const form=onSubmit(out=>{const e=ageEra?ageEra.value:'be',byIn=numberInput($('[data-birth-y]')),tyIn=numberInput($('[data-to-y]'));const by=C.eraToCE(byIn,e),ty=C.eraToCE(tyIn,e);const r=C.ageBetween(by,Number($('[data-birth-m]').value),numberInput($('[data-birth-d]')),ty,Number($('[data-to-m]').value),numberInput($('[data-to-d]')));const steps=[];if(e==='be'){steps.push('ปีเกิด พ.ศ. '+byIn+' − 543 = ค.ศ. '+r.birthYear);steps.push('ปีที่คำนวณ พ.ศ. '+tyIn+' − 543 = ค.ศ. '+r.targetYear);}const months=r.years*12+r.months;steps.push('นับเดือนเต็มจากวันเกิดได้ '+months+' เดือน = '+r.years+' ปี '+r.months+' เดือน','นับวันที่เหลือจากวันครบเดือนล่าสุดได้ '+r.days+' วัน','ผลต่างของสองวันที่รวม '+groupNumber(r.totalDays)+' วัน');show(out,'<strong>อายุ '+r.years+' ปี '+r.months+' เดือน '+r.days+' วัน</strong><p>รวม '+groupNumber(r.totalDays)+' วัน</p>'+stepsHtml(steps));});if(!form)return;function today(){const t=new Date();$('[data-to-d]').value=t.getDate();$('[data-to-m]').value=String(t.getMonth()+1);$('[data-to-y]').value=t.getFullYear()+((ageEra&&ageEra.value==='ce')?0:543);}today();$('[data-age-today]').addEventListener('click',today);eraSwitch(ageEra,[$('[data-birth-y]'),$('[data-to-y]')]);}
  function setupOhm(){const keys=['V','I','R','P'],unit={V:'V',I:'A',R:'Ω',P:'W'};const field=k=>$('[data-ohm-'+k.toLowerCase()+']');const form=onSubmit(out=>{const given={};keys.forEach(k=>{const el=field(k);given[k]=el.value.trim()===''?undefined:numberInput(el);});const t=C.ohmText(given);show(out,'<strong>'+t.summary+'</strong><p>'+t.values+'</p>'+stepsHtml(t.steps));});if(!form)return;$('[data-ohm-clear]').addEventListener('click',()=>keys.forEach(k=>{field(k).value='';}));}
  function setupTargetGpa(){const form=$('[data-target-form]');if(!form)return;const out=$('[data-target-result]',form),n=s=>{const v=String($(s,form).value).trim();if(v==='')throw new Error('กรอกให้ครบทุกช่อง');const x=Number(v);if(!Number.isFinite(x))throw new Error('กรอกเป็นตัวเลข');return x;};
    form.addEventListener('submit',e=>{e.preventDefault();try{const g=n('[data-t-gpax]'),c=n('[data-t-credits]'),t=n('[data-t-term]'),tg=n('[data-t-target]');const r=C.requiredGpa(g,c,t,tg);
      const steps=['คะแนนสะสมที่มีแล้ว = '+fx(g)+' × '+fx(c)+' = '+fx(r.prevPoints,4),'คะแนนรวมที่ต้องมีเมื่อจบเทอม = '+fx(tg)+' × ('+fx(c)+' + '+fx(t)+') = '+fx(r.needPoints,4),'เทอมนี้ต้องได้คะแนน = '+fx(r.needPoints,4)+' − '+fx(r.prevPoints,4)+' = '+fx(r.termPoints,4),'เกรดเฉลี่ยเทอมนี้ = '+fx(r.termPoints,4)+' ÷ '+fx(t)+' = '+fx(r.required,4)];
      let head,extra='';if(r.already){head='ถึงเป้าแล้ว แม้เทอมนี้ได้ 0 GPAX ก็ยังเป็น '+fx(r.min,4);steps.splice(2,2,'คะแนนที่มีแล้ว '+fx(r.prevPoints,4)+' มากกว่าหรือเท่ากับคะแนนรวมที่ต้องมี '+fx(r.needPoints,4)+' จึงไม่ต้องได้คะแนนเพิ่มในเทอมนี้','ถ้าเทอมนี้ได้ 0 ทุกวิชา GPAX = '+fx(r.prevPoints,4)+' ÷ ('+fx(c)+' + '+fx(t)+') = '+fx(r.min,4));}else if(!r.possible){head='เทอมนี้ได้ 4.00 ทุกวิชาก็ยังไม่ถึง '+fx(tg);steps[3]+=' ซึ่งเกิน 4.00 จึงเป็นไปไม่ได้ในเทอมเดียว';extra='<p>GPAX สูงสุดที่ทำได้หลังเทอมนี้คือ '+fx(r.max,4)+' ต้องใช้มากกว่า 1 เทอม</p>';}else{const need=Math.ceil(r.required*100-1e-9)/100;head='เทอมนี้ต้องได้เกรดเฉลี่ยอย่างน้อย '+need.toFixed(2);extra='<p>ค่าก่อนปัดขึ้น '+fx(r.required,4)+' · ถ้าเทอมนี้ได้ 4.00 ทุกวิชา GPAX จะเป็น '+fx(r.max,4)+'</p>';}
      show(out,'<strong>'+esc(head)+'</strong>'+extra+stepsHtml(steps));}catch(err){error(out,err);}});}
  function setupGrade(){const rows=$('[data-grade-rows]'),tpl=$('[data-grade-template]');const form=onSubmit(out=>{const list=$$('[data-grade-row]',rows).map(row=>({credits:numberInput($('[data-grade-credit]',row)),grade:Number($('[data-grade-value]',row).value)}));const r=C.gpa(list),cut=Math.floor(r.gpa*100+1e-9)/100;const steps=list.map((x,n)=>'วิชาที่ '+(n+1)+': '+fx(x.credits)+' หน่วยกิต × เกรด '+x.grade+' = '+fx(x.credits*x.grade));steps.push('รวมหน่วยกิต '+fx(r.totalCredits)+' · รวมหน่วยกิต × เกรด '+fx(r.totalPoints),'เกรดเฉลี่ย = '+fx(r.totalPoints)+' ÷ '+fx(r.totalCredits)+' = '+fx(r.gpa,4));const pg=$('[data-prev-gpax]'),pc=$('[data-prev-credits]'),pgs=pg?pg.value.trim():'',pcs=pc?pc.value.trim():'';let cum='';if(pgs!==''||pcs!==''){if(pgs===''||pcs==='')throw new Error('กรอก GPAX เดิมและหน่วยกิตสะสมเดิมให้ครบทั้งสองช่อง หรือเว้นว่างทั้งคู่');const c=C.gpaxCombine(Number(pgs),Number(pcs),r.totalPoints,r.totalCredits),ccut=Math.floor(c.gpax*100+1e-9)/100;steps.push('เกรดสะสมเดิม: '+fx(Number(pgs))+' × '+fx(Number(pcs))+' หน่วยกิต = '+fx(c.prevPoints,4),'GPAX ใหม่ = ('+fx(c.prevPoints,4)+' + '+fx(r.totalPoints)+') ÷ ('+fx(Number(pcs))+' + '+fx(r.totalCredits)+') = '+fx(c.points,4)+' ÷ '+fx(c.credits)+' = '+fx(c.gpax,4));cum='<p><b>GPAX สะสมใหม่ = '+c.gpax.toFixed(2)+'</b> (หน่วยกิตรวม '+fx(c.credits)+' · ค่าเต็ม '+fx(c.gpax,4)+' · ตัดทศนิยม = '+ccut.toFixed(2)+')</p>';}show(out,'<strong>เกรดเฉลี่ยเทอมนี้ = '+r.gpa.toFixed(2)+'</strong><p>ค่าเต็ม '+fx(r.gpa,4)+' · ถ้าสถาบันใช้การตัดทศนิยม = '+cut.toFixed(2)+'</p>'+cum+stepsHtml(steps));});setupTargetGpa();if(!form)return;$('[data-grade-add]').addEventListener('click',()=>{rows.appendChild(tpl.content.cloneNode(true));});rows.addEventListener('click',e=>{const b=e.target.closest('[data-grade-del]');if(b&&$$('[data-grade-row]',rows).length>1)b.closest('[data-grade-row]').remove();});}
  function setupElectric(){onSubmit(out=>{const w=numberInput($('[data-el-w]')),h=numberInput($('[data-el-h]')),d=numberInput($('[data-el-d]')),rate=numberInput($('[data-el-rate]'));const r=C.electricity(w,h,d,rate);show(out,'<strong>ค่าไฟประมาณ '+C.formatMoney(r.cost)+' บาท</strong><p>ใช้ไฟ '+fx(r.kwh)+' หน่วย (kWh)</p>'+stepsHtml(['หน่วย = '+fx(w)+' วัตต์ × '+fx(h)+' ชม. × '+fx(d)+' วัน ÷ 1,000 = '+fx(r.kwh)+' kWh','ค่าไฟ = '+fx(r.kwh)+' × '+fx(rate)+' บาท = '+C.formatMoney(r.cost)+' บาท']));});}
  function setupSd(){onSubmit(out=>{const P=window.P2Tools;const raw=$('[data-sd-input]').value.split(/[\s,]+/).filter(Boolean);const xs=raw.map(t=>{const n=Number(t);if(!Number.isFinite(n))throw new Error('อ่านค่า "'+t+'" เป็นตัวเลขไม่ได้');return n;});const mEl=$('[data-sd-mode]'),mode=mEl?mEl.value:'pop';const r=P.sdTable(xs,mode),f=x=>P.fmt(x,4),sym=mode==='pop'?'σ':'s';show(out,'<strong>'+(mode==='pop'?'SD แบบประชากร σ = ':'SD แบบตัวอย่าง s = ')+f(r.sd)+'</strong><dl class="sci-rows"><dt>จำนวนข้อมูล</dt><dd>'+r.n+'</dd><dt>ผลรวม</dt><dd>'+f(r.sum)+'</dd><dt>ค่าเฉลี่ย x̄</dt><dd>'+f(r.mean)+'</dd><dt>ความแปรปรวน '+sym+'²</dt><dd>'+f(r.variance)+'</dd><dt>ส่วนเบี่ยงเบนมาตรฐาน '+sym+'</dt><dd>'+f(r.sd)+'</dd></dl>'+'<h3 class="sub-h">ตารางวิธีทำ</h3><div class="table-wrap"><table class="mini-table"><tr><th>x</th><th>x − x̄</th><th>(x − x̄)²</th></tr>'+r.rows.map(w=>'<tr><td>'+f(w.x)+'</td><td>'+f(w.d)+'</td><td>'+f(w.d2)+'</td></tr>').join('')+'<tr class="hl"><td>Σx = '+f(r.sum)+'</td><td>0</td><td>'+f(r.ss)+'</td></tr></table></div>'+'<p class="field-note">'+(mode==='pop'?'แบบประชากรหารด้วย N = '+r.n+' เพราะข้อมูลครบทุกหน่วยที่สนใจ':'แบบตัวอย่างหารด้วย n − 1 = '+(r.n-1)+' เพราะค่าเฉลี่ยคำนวณจากตัวอย่างเดียวกัน ทำให้ผลรวมกำลังสองเล็กกว่าความจริงเล็กน้อย การหารด้วย n − 1 จึงชดเชยส่วนนี้')+'</p>'+stepsHtml(r.steps));});}
  function setupFuel(){onSubmit(out=>{const P=window.P2Tools;const km=numberInput($('[data-fuel-km]')),rate=numberInput($('[data-fuel-kml]')),price=numberInput($('[data-fuel-price]')),trip=Number($('[data-fuel-trip]').value),uEl=$('[data-fuel-unit]'),unit=uEl?uEl.value:'kmpl',dist=km*trip;if(km<0||price<0)throw new Error('ระยะทางและราคาน้ำมันต้องไม่ติดลบ');const r=P.fuelTrip(dist,rate,unit,price);const steps=trip===2?['ไป-กลับ: '+fx(km)+' × 2 = '+fx(dist)+' กิโลเมตร']:[];show(out,'<strong>ค่าน้ำมันประมาณ '+C.formatMoney(r.cost)+' บาท</strong><p>ใช้น้ำมัน '+fx(r.litres)+' ลิตร ระยะทางรวม '+fx(dist)+' กิโลเมตร</p>'+stepsHtml(steps.concat(r.steps)));});}
  function setupBtu(){const mode=$('[data-btu-mode]'),sync=()=>{if(!mode)return;const c=mode.value==='carrier';$('[data-btu-carrier]').hidden=!c;$('[data-btu-simple]').hidden=c;};if(mode){mode.addEventListener('change',sync);sync();}
    onSubmit(out=>{const w=numberInput($('[data-btu-w]')),l=numberInput($('[data-btu-l]')),hEl=$('[data-btu-h]'),h=hEl&&hEl.value.trim()!==''?hEl.value.trim():undefined;let r,steps;
    if(mode&&mode.value==='carrier'){const room=Number($('[data-btu-room]').value),attic=$('[data-btu-attic]').checked,sunny=$('[data-btu-csun]').checked;r=C.btuCarrier(w,l,room,attic,sunny,h);
      let txt=fx(r.area)+' × '+fx(r.room,0)+' ('+r.roomName+')';if(attic)txt+=' × 1.15 (ใต้หลังคา)';if(sunny)txt+=' × 1.2 (แดดส่อง)';if(r.hf!==1)txt+=' × '+fx(Number(h))+' ÷ 2.7 (เพดาน)';
      steps=['พื้นที่ = '+fx(w)+' × '+fx(l)+' = '+fx(r.area)+' ตร.ม.','BTU = '+txt+' = '+fx(r.btu,0)+' BTU'];}
    else{const sunny=$('[data-btu-sun]').value==='1';r=C.btu(w,l,sunny,h);steps=['พื้นที่ = '+fx(w)+' × '+fx(l)+' = '+fx(r.area)+' ตร.ม.','BTU = '+fx(r.area)+' × '+r.factor+(sunny?' (ห้องโดนแดด)':' (ห้องไม่โดนแดด)')+(r.hf!==1?' × '+fx(Number(h))+' ÷ 2.7 (เพดาน)':'')+' = '+fx(r.btu,0)+' BTU'];}
    if(h!==undefined&&r.hf===1)steps.push('เพดานไม่เกิน 2.7 เมตร ไม่ต้องคูณเพิ่ม');steps.push(r.size?'ขนาดที่ขายทั่วไปซึ่งใกล้ที่สุดและไม่ต่ำกว่า '+fx(r.btu,0)+' คือ '+fx(r.size,0)+' BTU':'เกิน 36,000 BTU ควรแบ่งเป็นแอร์หลายเครื่องหรือให้ช่างประเมินหน้างาน');show(out,'<strong>ต้องการประมาณ '+fx(r.btu,0)+' BTU'+(r.size?' · แอร์ขนาด '+fx(r.size,0)+' BTU':'')+'</strong>'+stepsHtml(steps));});}
  cta();
  setupAppBanner();
  setupNewConverters();
  const tool=document.body.dataset.tool;
  if(tool==='basic'||tool==='app')setupBasic(false); else if(tool==='scientific')setupBasic(true); else if(tool==='vat')setupVat(); else if(tool==='percent')setupPercent(); else if(tool==='unit')setupUnit(); else if(tool==='equation')setupEquation(); else if(tool==='base')setupBase(); else if(tool==='gcd')setupGcd(); else if(tool==='fraction')setupFraction(); else if(tool==='tdee')setupTdee(); else if(tool==='age')setupAge(); else if(tool==='ohm')setupOhm(); else if(tool==='grade')setupGrade(); else if(tool==='electric')setupElectric(); else if(tool==='sd')setupSd(); else if(tool==='fuel')setupFuel(); else if(tool==='btu')setupBtu();
})();
