const assert=require('assert'),fs=require('fs'),path=require('path');
const {apps,categories,appLink,neutralColor}=require('./page-apps.json');
const entries=[...categories.flatMap(c=>c.pages),appLink];
const expected=Object.fromEntries(entries.filter(p=>p.app!==null).map(p=>[p.slug,p.app]));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const read=f=>fs.readFileSync(f,'utf8');

function getBanner(live){
  const src=read(path.join(live,'assets','config.js')).trim();
  assert.match(src,/^window\.KIDLEK_CONFIG\s*=/);
  return JSON.parse(src.replace(/^window\.KIDLEK_CONFIG\s*=\s*/,'')
    .replace(/;\s*$/,'')).banner;
}

function playId(url){
  const u=new URL(url.replace(/&amp;/g,'&'));
  assert.strictEqual(u.hostname,'play.google.com',url);
  assert.strictEqual(u.pathname,'/store/apps/details',url);
  const id=u.searchParams.get('id');
  assert.ok(id,url);
  return id;
}

function checkPlay(src,label,onlyApp){
  const allowed=Object.entries(apps)
    .filter(([name,a])=>a.status==='production'&&(!onlyApp||name===onlyApp))
    .map(([,a])=>playId(a.playUrl));
  for(const m of src.matchAll(/https?:\/\/play\.google\.com\/[^\s"'<>`\\]+/gi))
    assert.ok(allowed.includes(playId(m[0])),`${label}: ${m[0]}`);
}

function luminance(hex){
  assert.match(hex,/^#[0-9a-f]{6}$/i);
  const [r,g,b]=hex.slice(1).match(/../g).map(x=>{
    const v=parseInt(x,16)/255;
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  });
  return .2126*r+.7152*g+.0722*b;
}

function contrast(a,b){
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}

// อ่านโครงสร้างแท็กที่ build สร้าง รองรับ div/details ซ้อนกัน
function parse(html){
  const root={children:[]},stack=[root];
  const re=/<!--[\s\S]*?-->|<\/?([a-z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  for(const m of html.matchAll(re)){
    if(!m[1])continue;
    const tag=m[1].toLowerCase();
    if(m[0].startsWith('</')){
      let i=stack.length-1;
      while(i>0&&stack[i].tag!==tag)i--;
      if(i){
        stack[i].html=html.slice(stack[i].start,m.index+m[0].length);
        stack.length=i;
      }
      continue;
    }
    const attr=Object.create(null);
    const attrs=m[0].slice(tag.length+1,-1);
    for(const a of attrs.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))
      attr[a[1].toLowerCase()]=a[2]??a[3]??a[4]??'';
    const node={tag,attr,children:[],start:m.index,html:m[0]};
    stack[stack.length-1].children.push(node);
    if(!/^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/.test(tag)
      &&!m[0].endsWith('/>'))stack.push(node);
  }
  return root;
}

const hasClass=(n,c)=>(n.attr.class||'').split(/\s+/).includes(c);
const all=n=>n.children.flatMap(x=>[x,...all(x)]);
const items=n=>all(n).filter(x=>x.tag==='a'&&hasClass(x,'menu-item'));

function one(list,label){
  assert.strictEqual(list.length,1,label);
  return list[0];
}

function slugOf(a){
  const href=decodeURIComponent(a.attr.href||'');
  assert.match(href,/^\/(?:[^?#]+\/)?$/,href);
  return href.slice(1,-1);
}

function diskPages(dir,prefix=''){
  const out=[];
  for(const d of fs.readdirSync(dir,{withFileTypes:true})){
    if(!d.isDirectory())continue;
    const slug=prefix?`${prefix}/${d.name}`:d.name;
    const sub=path.join(dir,d.name);
    if(slug!=='ร่วมทดสอบ'&&slug!=='เกี่ยวกับ'&&fs.existsSync(path.join(sub,'index.html')))
      out.push(slug);
    out.push(...diskPages(sub,slug));
  }
  return out;
}

module.exports=(ok,live,fileFor)=>{
  const banner=getBanner(live);
  const slugs=entries.map(p=>p.slug);
  const cache=new Map();

  function page(slug){
    if(!cache.has(slug)){
      const h=read(fileFor(live,slug));
      const doc=parse(h.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,''));
      const nodes=all(doc);
      const nav=one(nodes.filter(n=>n.tag==='nav'&&hasClass(n,'nav')),slug+' nav');
      const panel=one(all(nav).filter(n=>hasClass(n,'menu-panel')),slug+' panel');
      const cats=all(panel).filter(n=>n.tag==='details'&&hasClass(n,'menu-cat'));
      const main=one(nodes.filter(n=>n.tag==='main'),slug+' main');
      cache.set(slug,{h,nav,panel,cats,main});
    }
    return cache.get(slug);
  }

  ok('เมนูครบทุกหน้า ไม่ซ้ำ ตรงกับ page-apps และแอปอยู่ท้ายสุด',()=>{
    const {nav,panel}=page('');
    const actual=items(nav).map(slugOf);
    const disk=['',...diskPages(live)];
    assert.strictEqual(new Set(slugs).size,slugs.length,'slug ซ้ำใน JSON');
    assert.strictEqual(new Set(actual).size,actual.length,'menu-item ซ้ำ');
    assert.deepStrictEqual([...actual].sort(),[...disk].sort());
    assert.deepStrictEqual([...actual].sort(),[...slugs].sort());
    assert.deepStrictEqual(items(panel).map(slugOf),actual);
    assert.strictEqual(actual[actual.length-1],appLink.slug);
    const links=all(panel).filter(n=>n.tag==='a');
    assert.strictEqual(slugOf(links[links.length-1]),appLink.slug);
  });

  ok('ทุกหน้ามี aria-current ถูกต้อง และเปิดเฉพาะหมวดปัจจุบัน',()=>{
    for(const slug of slugs){
      const {nav,panel,cats}=page(slug);
      const current=all(nav).filter(n=>n.tag==='a'&&n.attr['aria-current']==='page'
        &&hasClass(n,'menu-item'));
      assert.strictEqual(slugOf(one(current,slug+' current')),slug);
      assert.deepStrictEqual(items(panel).map(slugOf).sort(),[...slugs].sort(),slug);
      assert.deepStrictEqual(cats.map(n=>n.attr['data-cat']).sort(),
        categories.map(c=>c.id).sort(),slug);

      for(const cat of categories){
        const n=one(cats.filter(x=>x.attr['data-cat']===cat.id),cat.id);
        const wanted=cat.pages.map(p=>p.slug);
        assert.deepStrictEqual(items(n).map(slugOf).sort(),[...wanted].sort(),cat.id);
        if(wanted.includes(slug))
          assert.strictEqual(n.attr['data-open-default'],'1',slug+' '+cat.id);
        else
          assert.ok(!own(n.attr,'data-open-default'),slug+' '+cat.id);
      }
      assert.ok(!cats.some(n=>items(n).some(a=>slugOf(a)===appLink.slug)),slug);
    }
  });

  ok('สีหัวหมวดตรงกับแอปและ contrast บนพื้นสว่าง/มืด ≥3',()=>{
    for(const slug of slugs){
      const {cats}=page(slug);
      for(const cat of categories){
        const n=one(cats.filter(x=>x.attr['data-cat']===cat.id),cat.id);
        if(cat.app===null){
          // หมวดของหน้าที่ไม่มีแอปรองรับ: สีกลาง ไม่ใช้สีแอปใด ไม่มี data-app (16 Dec 2026)
          assert.ok(!own(n.attr,'data-app')&&own(n.attr,'data-app-none'),cat.id);
          assert.strictEqual(n.attr.style,`--cat:${neutralColor}`,slug+' '+cat.id);
          assert.ok(!Object.values(apps).some(a=>n.attr.style.includes(a.color)),cat.id);
        }else{
          assert.strictEqual(n.attr['data-app'],cat.app,cat.id);
          assert.strictEqual(n.attr.style,`--cat:${apps[cat.app].color}`,slug+' '+cat.id);
        }
      }
    }
    // หน้าอยู่ในหมวดที่แอปตรงกันเท่านั้น: ห้ามหน้าไม่มีแอปอยู่ในหมวดสีแอป และห้ามหน้ามีแอปอยู่ในหมวดสีกลาง
    for(const cat of categories)for(const p of cat.pages)
      assert.strictEqual(p.app,cat.app,`${p.slug||'/'} app=${p.app} อยู่ในหมวด ${cat.id} app=${cat.app}`);
    for(const [name,a] of Object.entries(apps)){
      for(const bg of ['#ffffff','#221d2b']){
        const ratio=contrast(a.color,bg);
        assert.ok(ratio>=3,`${name} ${bg} contrast=${ratio.toFixed(3)}`);
      }
    }
  });

  ok('สีแอปตรงกับ CraftAccent เมื่อมีไฟล์ Dart',()=>{
    const f=path.join(__dirname,'..','code','craft-calc','packages',
      'craft_core','lib','src','theme','craft_theme.dart');
    if(!fs.existsSync(f))return;
    const src=read(f).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,'');
    const block=src.match(/\b(?:class|enum|mixin)\s+CraftAccent\b[^{]*\{([\s\S]*?)\}/);
    assert.ok(block,'CraftAccent');
    for(const [name,key] of Object.entries({
      MathCraft:'purple',SciCraft:'teal',DailyCraft:'blue',MoneyCraft:'moneyGreen'
    })){
      const re=new RegExp(
        `\\b${key}\\b\\s*(?:=\\s*|\\(\\s*)(?:const\\s+)?Color\\s*\\(\\s*0xFF([0-9a-f]{6})\\s*\\)`,'i'
      );
      const m=block[1].match(re);
      assert.ok(m,'CraftAccent.'+key);
      assert.strictEqual(apps[name].color.toUpperCase(),'#'+m[1].toUpperCase(),name);
    }
  });

  ok('CTA และ banner ตรงกับ page-apps ทุกหน้า รวมหน้า app=null',()=>{
    assert.deepStrictEqual(banner.pages,expected);
    for(const {slug,app,evidence} of entries){
      const {main}=page(slug);
      const boxes=all(main).filter(n=>hasClass(n,'app-cta'));
      if(app===null){
        assert.ok(!own(banner.pages,slug),slug);
        assert.strictEqual(boxes.length,0,slug);
        continue;
      }

      assert.ok(own(apps,app),slug);
      assert.ok(typeof evidence==='string'&&evidence.trim(),slug+' evidence');
      assert.strictEqual(banner.pages[slug],app,slug);
      assert.ok(boxes.length>0,slug+' ไม่มี CTA');

      for(const box of boxes){
        assert.strictEqual(box.tag,'div',slug);
        assert.strictEqual(box.attr['data-app'],app,slug);
        const status=apps[app].status;
        if(status==='testing'){
          assert.ok(!own(box.attr,'data-app-cta'),slug);
          const links=all(box).filter(n=>n.tag==='a'
            &&n.attr.href==='/ร่วมทดสอบ/');
          assert.ok(links.some(a=>a.html.replace(/<[^>]*>/g,'')
            .includes('แอป '+app)),slug);
          assert.ok(!/play\.google\.com/i.test(box.html),slug);
        }else{
          assert.strictEqual(status,'production',app);
          assert.ok(own(box.attr,'data-app-cta'),slug);
          checkPlay(box.html,slug,app);
        }
      }
    }
  });

  ok('CTA ไม่มีชื่อแอปอื่นปะปน',()=>{
    for(const {slug,app} of entries){
      const {main}=page(slug);
      for(const box of all(main).filter(n=>hasClass(n,'app-cta'))){
        for(const name of Object.keys(apps)){
          if(name!==app)assert.ok(!box.html.includes(name),`${slug}: ${name}`);
        }
      }
    }
  });
};

Object.assign(module.exports,{apps,entries,expected,getBanner,checkPlay,playId});
