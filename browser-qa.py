import json, re, sys
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parent
BASE='http://127.0.0.1:8765'
PAGES=[
 ('หน้าแรก','/','home'),('วิทยาศาสตร์','/เครื่องคิดเลขวิทยาศาสตร์/','scientific'),
 ('ถอด VAT','/ถอด-vat/','vat'),('คิดเปอร์เซ็นต์','/คิดเปอร์เซ็นต์/','percent'),
 ('แปลงหน่วย','/แปลงหน่วย/','unit'),('แก้สมการ','/แก้สมการ/','equation'),
 ('แปลงเลขฐาน','/แปลงเลขฐาน/','base'),('ครน-หรม','/ครน-หรม/','gcd'),
 ('เศษส่วน','/เครื่องคิดเลขเศษส่วน/','fraction'),('แอป','/แอป/','app'),
 ('นิ้วเป็นเซนติเมตร','/นิ้ว-เป็น-เซนติเมตร/','inch'),('ไร่ งาน ตารางวา','/ไร่-งาน-ตารางวา/','area')]
EXPECTED={
 'home':('93',r'93'), 'scientific':('0',r'คำตอบ\s*=\s*0'),
 'vat':('1,153,800.93',r'1,153,800\.93'), 'percent':('30',r'30\.00'),
 'unit':('2.54',r'2\.54'), 'equation':('2 และ 5',r'x\s*=\s*2\s*หรือ\s*5'),
 'base':('255',r'255'), 'gcd':('36',r'ค\.ร\.น\.\s*=\s*36'),
 'fraction':('5/6',r'5/6'), 'app':('7',r'7'),
 'inch':('39.37',r'39\.37'), 'area':('950 ตารางวา · 3,800 ตารางเมตร',r'950\s*ตารางวา\s*·\s*3,800\s*ตารางเมตร')}

def run_tool(page,kind):
    if kind in ('home','app'):
        field=page.locator('[data-display]'); field.click(); page.keyboard.press('Control+A'); page.keyboard.type('100-7%' if kind=='home' else '3+4'); page.keyboard.press('Enter')
        return page.locator('[data-result]').inner_text()
    if kind=='scientific':
        field=page.locator('[data-display]'); field.click(); page.keyboard.press('Control+A'); page.keyboard.type('cos(90)'); page.keyboard.press('Enter'); return page.locator('[data-result]').inner_text()
    if kind=='vat':
        page.locator('[data-vat-input]').fill('1234567'); page.locator('[data-vat-action="remove"]').click(); return page.locator('[data-result]').inner_text()
    if kind=='percent':
        page.locator('[data-percent-p]').fill('15'); page.locator('[data-percent-n]').fill('200'); page.locator('[data-tool-form] button[type="submit"]').click(); return page.locator('[data-result]').inner_text()
    if kind=='unit':
        page.locator('[data-unit-cat]').select_option('length'); page.locator('[data-unit-n]').fill('1'); page.locator('[data-unit-from]').select_option('in'); page.locator('[data-unit-to]').select_option('cm'); page.locator('[data-tool-form] button[type="submit"]').click(); return page.locator('[data-result]').inner_text()
    if kind=='equation': page.locator('[data-tool-form] button[type="submit"]').click(); return page.locator('[data-result]').inner_text()
    if kind=='base': page.locator('[data-tool-form] button[type="submit"]').click(); return page.locator('[data-result]').inner_text()
    if kind=='gcd': page.locator('[data-tool-form] button[type="submit"]').click(); return page.locator('[data-result]').inner_text()
    if kind=='fraction': page.locator('[data-tool-form] button[type="submit"]').click(); return page.locator('[data-result]').inner_text()
    if kind=='inch': page.locator('[data-inch-value]').fill('100'); page.locator('[data-inch-way="cm"]').click(); return page.locator('[data-inch-result]').inner_text()
    page.locator('[data-area-rai]').fill('2'); page.locator('[data-area-ngan]').fill('1'); page.locator('[data-area-wa]').fill('50'); page.locator('[data-area-calc]').click(); return page.locator('[data-area-result]').inner_text()

def field_button(kind):
    return {
      'home':('[data-display]','.calculator-submit'),'app':('[data-display]','.calculator-submit'),
      'scientific':('[data-display]','.calculator-submit'),'vat':('[data-vat-input]','[data-vat-action="remove"]'),
      'percent':('[data-percent-p]','[data-tool-form] button[type="submit"]'),
      'unit':('[data-unit-n]','[data-tool-form] button[type="submit"]'),
      'equation':('[data-eq-a]','[data-tool-form] button[type="submit"]'),
      'base':('[data-base-n]','[data-tool-form] button[type="submit"]'),
      'gcd':('[data-gcd-n]','[data-tool-form] button[type="submit"]'),
      'fraction':('[data-frac-a]','[data-tool-form] button[type="submit"]'),
      'inch':('[data-inch-value]','[data-inch-way="cm"]'),
      'area':('[data-area-rai]','[data-area-calc]')}[kind]

def main():
    shots=ROOT/'screenshots'; shots.mkdir(exist_ok=True)
    results=[]; errors=[]; used=''
    with sync_playwright() as p:
        browser=None
        for name,kwargs in [('Edge',{'channel':'msedge'}),('Chrome',{'channel':'chrome'})]:
            try: browser=p.chromium.launch(headless=True,**kwargs); used=name; break
            except Exception as exc: errors.append(f'{name}: {str(exc).splitlines()[0]}')
        if browser is None: raise RuntimeError('Playwright ไม่เปิด Edge/Chrome ได้: '+' | '.join(errors))
        for width,height in [(360,640),(1280,900)]:
            for title,url,kind in PAGES:
                context=browser.new_context(viewport={'width':width,'height':height},color_scheme='light',device_scale_factor=1)
                page=context.new_page(); console=[]; page.on('console',lambda m: console.append(m.text) if m.type=='error' else None); page.on('pageerror',lambda e:console.append(str(e)))
                response=page.goto(BASE+url,wait_until='networkidle'); assert response and response.status==200,(url,response.status if response else None)
                inp,button=field_button(kind)
                rects=[page.locator(inp).bounding_box(),page.locator(button).bounding_box()]
                first_screen=all(r and r['y']>=0 and r['y']+r['height']<=height for r in rects)
                assert first_screen,f'{width}x{height} input/button below fold: {kind} {rects}'
                result=run_tool(page,kind)
                assert re.search(EXPECTED[kind][1],result),f'{kind}: expected {EXPECTED[kind][0]}, screen read {result!r}'
                play=page.locator('a[href*="com.mammonrn.mathcraft"]').first
                href=play.get_attribute('href'); assert href and 'referrer=' in href,(kind,href)
                campaign=parse_qs(urlparse(href).query).get('referrer',[''])[0]
                expected_campaign='home' if kind=='home' else ('แอป' if kind=='app' else url.strip('/').split('/')[-1])
                assert f'utm_campaign={expected_campaign}' in campaign,(kind,campaign)
                widths=page.evaluate('({doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,client:document.documentElement.clientWidth,table:[...document.querySelectorAll(".table-wrap")].map(e=>({client:e.clientWidth,scroll:e.scrollWidth}))})')
                no_horizontal=widths['doc']<=width and widths['body']<=width
                assert no_horizontal,f'{kind} horizontal overflow at {width}: {widths}'
                if width==360:
                    wide_tables=[t for t in widths['table'] if t['scroll']>t['client']]
                    if kind in ('inch','area','vat','scientific'): assert wide_tables,(kind,'table does not scroll in own wrapper',widths)
                assert not console,(kind,console)
                results.append({'page':title,'kind':kind,'viewport':f'{width}x{height}','result':result.replace('\n',' · '),'play':'PASS','no_horizontal':'PASS','input_and_button_first_viewport':'PASS','console':'PASS'})
                if kind in ('home','vat','percent','inch','area','scientific'):
                    page.evaluate('window.scrollTo(0,0)'); page.screenshot(path=str(shots/f'{kind}-{width}.png'),full_page=True)
                context.close()
        context=browser.new_context(viewport={'width':360,'height':640},color_scheme='dark',device_scale_factor=1)
        page=context.new_page(); page.goto(BASE+'/',wait_until='networkidle'); run_tool(page,'home'); page.evaluate('window.scrollTo(0,0)'); page.screenshot(path=str(shots/'home-dark-360.png'),full_page=True)
        dark=page.evaluate('({bg:getComputedStyle(document.body).backgroundColor,fg:getComputedStyle(document.body).color,surface:getComputedStyle(document.querySelector(".tool-card")).backgroundColor,result:getComputedStyle(document.querySelector(".result")).backgroundColor})')
        assert dark['bg']!='rgb(247, 244, 251)' and dark['fg']!='rgb(32, 26, 46)',dark
        context.close(); browser.close()
    # Contact sheets show the first screen of every requested page at each viewport.
    from PIL import Image, ImageOps, ImageDraw
    for width in (360,1280):
        thumbs=[]
        for kind in ('home','vat','percent','inch','area','scientific'):
            im=Image.open(shots/f'{kind}-{width}.png').convert('RGB')
            crop=im.crop((0,0,min(im.width,im.width),min(im.height,850 if width==360 else 900)))
            target_w=340 if width==360 else 410; target_h=750 if width==360 else 310
            crop.thumbnail((target_w,target_h))
            tile=Image.new('RGB',(target_w,target_h+38),'white'); tile.paste(crop,((target_w-crop.width)//2,34))
            ImageDraw.Draw(tile).text((10,10),kind,fill='black'); thumbs.append(tile)
        cols=2 if width==360 else 3; rows=(len(thumbs)+cols-1)//cols
        sheet=Image.new('RGB',(cols*thumbs[0].width,rows*thumbs[0].height),'#d8d4df')
        for i,im in enumerate(thumbs): sheet.paste(im,((i%cols)*im.width,(i//cols)*im.height))
        sheet.save(shots/f'contact-{width}.png')
    (ROOT/'browser-results.json').write_text(json.dumps({'browser':used,'results':results,'dark_colors':dark},ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'browser':used,'rows':len(results),'dark_colors':dark,'shots':sorted(p.name for p in shots.glob('*.png'))},ensure_ascii=False))

if __name__=='__main__': main()
