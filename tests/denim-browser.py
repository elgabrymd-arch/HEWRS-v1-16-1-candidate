"""Exercise the shipped #jeans screen and exact locks in disposable profiles."""
import argparse
import functools
import json
import os
from pathlib import Path
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAIRS = json.loads((ROOT/'data/denim-trousers.json').read_text())['records']
STATE = """()=>JSON.stringify([HEWRSApp.ui.snapshot(), HEWRSApp.store.snapshot().events,
HEWRSApp.favorites.snapshot().items,HEWRSApp.ownerFeedback.snapshot().events,
localStorage.getItem('hewrs:winter:v1:'+HEWRS_INPUT_SHA256)])"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(engine, url, screenshots):
    with sync_playwright() as pw:
        opts = {}
        if engine == 'chromium' and os.getenv('PW003_BROWSER_EXECUTABLE'):
            opts = dict(executable_path=os.environ['PW003_BROWSER_EXECUTABLE'], args=['--no-sandbox','--disable-gpu'])
        browser = getattr(pw,engine).launch(**opts)
        p = browser.new_page(viewport={'width':390,'height':844})
        errors = []
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.route('https://hewrs-ai-service.onrender.com/**',lambda r:r.abort())
        p.set_default_timeout(90000)
        p.goto(url.rstrip('/')+'/#jeans',wait_until='domcontentloaded')
        p.wait_for_function('()=>globalThis.HEWRS_READY && HEWRSApp.rejection && globalThis.HEWRSWinter')
        p.evaluate('async()=>{await HEWRSApp.rejection.ready;await HEWRSApp.ownerFeedback.sync()}')
        assert p.evaluate('HEWRSApp.connection.catalogue.jeans.length') == 0
        ids = [row['physical_id'] for row in PAIRS]
        old = p.evaluate(STATE)
        def grid():
            p.locator('#wardrobe-list.denim-grid').wait_for()
            assert p.locator('#wardrobe-list [data-record-id]').evaluate_all('(rows)=>rows.map(el=>el.dataset.recordId)') == ids
            assert p.locator('#wardrobe-list [data-generate-jeans]').evaluate_all('(rows)=>rows.map(el=>el.dataset.generateJeans)') == ids
            assert p.locator('#wardrobe-list img').evaluate_all('async imgs=>{await Promise.all(imgs.map(i=>i.decode()));return imgs.every(i=>i.naturalWidth===192)}')
        def shot(name):
            if screenshots:
                screenshots.mkdir(exist_ok=True,parents=True)
                p.screenshot(path=str(screenshots/(name+'.png')))
        grid()
        shot('jeans')
        for row in PAIRS:
            id = row['physical_id']
            p.locator('[data-record-id="'+id+'"]').click()
            assert row['binding']['record']['shade'] in p.locator('[data-garment-dna="'+id+'"]').inner_text()
            assert p.locator('img[data-source-id="'+id+'"]').get_attribute('src') == row['thumbnail']['src']
            p.get_by_role('button',name='Back to Jeans',exact=True).click()
            grid()
        p.locator('[data-record-id=PJ009]').click()
        p.locator('#jeans-sweater').click()
        p.locator('#winter-avatar[data-pant-id="PJ009"][data-sweater-id]').wait_for()
        p.locator('#winter-dialog img[src*="'+PAIRS[8]['thumbnail']['sha256']+'"]').first.wait_for()
        shot('knit')
        p.locator('#winter-close').click()
        assert p.evaluate(STATE) == old
        # Start on Home, keep Bottoms automatic, and use the ordinary button.
        p.locator('#jeans-home').wait_for()
        assert p.evaluate("""()=>{
            const grid=document.querySelector('#page-home .fx-pref-grid');
            return grid.nextElementSibling.id==='generate-options' &&
              !!grid.querySelector('#pref-watch + #winter-home.fx-pref + #jeans-home.fx-pref:last-child') &&
              grid.querySelectorAll('[data-picker]').length===6;
        }""")
        for width, height in [(320, 640), (466, 678), (390, 844)]:
            p.set_viewport_size({'width':width,'height':height})
            assert p.evaluate("""()=>{
                const box=id=>document.getElementById(id).getBoundingClientRect();
                const [a,b,c,d,g]=['pref-bottoms','pref-watch','winter-home','jeans-home','generate-options'].map(box);
                return c.top===d.top && c.bottom===d.bottom && c.left===a.left && d.left===b.left &&
                  c.width===a.width && d.width===b.width && c.top>a.bottom && c.bottom<g.top &&
                  document.getElementById('page-home').scrollWidth<=document.getElementById('page-home').clientWidth;
            }""")
        p.locator('#winter-home').click()
        p.locator('#picker-list [data-item-id=SW001]').wait_for()
        assert p.locator('#picker-list button').first.get_attribute('data-item-id')=='SWEATER_ONLY'
        p.locator('#fx-sheet-actions').get_by_role('button',name='Cancel').click()
        p.locator('#pref-shoes').click()
        images=p.locator('#picker-list img')
        assert images.count()==len(p.evaluate("HEWRSApp.ui.rows.shoes"))
        assert images.evaluate_all('(xs)=>Promise.all(xs.map(async x=>{await x.decode();return x.naturalWidth>0})).then(xs=>xs.every(Boolean))')
        p.locator('#fx-sheet-actions').get_by_role('button',name='Cancel').click()
        for control,first in [('pref-topwear','NO_JACKET'),('winter-home','SWEATER_ONLY'),('jeans-home','JEANS_ONLY')]:
            p.locator('#'+control).click()
            row=p.locator('#picker-list button').first
            assert row.get_attribute('data-item-id')==first
            row.click()
            p.locator('#picker-apply').click()
        p.locator('#generate-options').click()
        p.locator('#outfit-output[data-knit]').wait_for()
        p.wait_for_function('()=>!HEWRSApp.state().busy')
        looks=p.evaluate('HEWRSApp.state().report.options.map(x=>x._hewrsConnected.canonical_selection)')
        assert len(looks)==18 and set(x['pantId'] for x in looks)==set(ids)
        assert all(x['sweaterId'] and not x['suitId'] and not x['blazerId'] for x in looks)
        for direction,target in [('prev',17),('next',0)]:
            p.locator('#'+direction+'-option').click()
            p.wait_for_function('i=>!HEWRSApp.state().busy&&HEWRSApp.state().optionIndex===i',arg=target)
        p.locator('[data-page=home]').click()
        p.locator('#reset-preferences').click()
        p.get_by_role('button',name='Confirm reset').click()
        assert p.evaluate(STATE) == old
        shot('home')
        p.locator('#pref-topwear').click()
        p.locator('[data-item-id="B03"]').click()
        p.locator('#picker-apply').click()
        assert p.locator('#pref-bottoms-value').inner_text()=='Trousers + jeans'
        shot('blazer-choice')
        locked=p.evaluate(STATE)
        p.locator('#generate-options').click()
        p.locator('#jeans-next').wait_for()
        p.wait_for_function("()=>!HEWRSApp.state().busy")
        mixed=p.evaluate("HEWRSApp.state().report.options.map(o=>o._hewrsConnected.canonical_selection)")
        assert len(mixed)==20 and all(o['blazerId']=='B03' for o in mixed)
        jeans=[i for i,o in enumerate(mixed) if o['pantId'] in ids]
        assert 0<len(jeans)<20 and jeans[0]<3, jeans
        assert p.locator('#jeans-next').inner_text()=='Jeans · '+str(len(jeans))
        shot('mixed')
        for _ in range(2):
            before=p.evaluate('HEWRSApp.state().optionIndex')
            target=next((i for i in jeans if i>before),jeans[0])
            p.locator('#jeans-next').click()
            p.wait_for_function("i=>!HEWRSApp.state().busy && HEWRSApp.state().optionIndex===i",arg=target)
            assert p.evaluate('HEWRSApp.state().selection.pantId')==mixed[target]['pantId']
        shot('mixed-jeans')
        assert p.evaluate(STATE)==locked
        p.locator('[data-page=home]').click()
        p.evaluate("location.hash='jeans'")
        p.locator('[data-generate-jeans=PJ008]').click()
        p.wait_for_function("()=>HEWRSApp.state().page==='outfits' && !HEWRSApp.state().busy")
        assert p.evaluate("HEWRSApp.state().report.options.every(o=>o._hewrsConnected.canonical_selection.pantId==='PJ008' && o._hewrsConnected.canonical_selection.blazerId==='B03')")
        assert p.evaluate('HEWRSApp.state().optionCount')==20
        assert p.locator('#jeans-next').is_hidden()
        assert p.evaluate(STATE)==locked
        p.locator('[data-page=home]').click()
        p.locator('#reset-preferences').click()
        p.get_by_role('button',name='Confirm reset').click()
        assert p.evaluate(STATE)==old
        p.evaluate("HEWRSApp.showPage('wardrobe')")
        p.locator('[data-category=jeans]').click()
        grid()
        p.locator('[data-record-id=PJ006]').click()
        shot('details')
        p.locator('#jeans-generate').click()
        p.wait_for_function("()=>HEWRSApp.state().page==='outfits' && !HEWRSApp.state().busy")
        assert p.evaluate('HEWRSApp.state().optionCount') == 20
        assert p.evaluate('HEWRSApp.state().selection.pantId') == 'PJ006'
        assert p.evaluate('HEWRSApp.cardSnapshot().items.find(x=>x.role==="Trousers").image.src') == PAIRS[5]['thumbnail']['src']
        shot('blazer')
        p.locator('#regenerate').click()
        p.wait_for_function("()=>!HEWRSApp.state().busy && HEWRSApp.state().selection?.pantId==='PJ006'")
        assert p.evaluate(STATE) == old
        p.evaluate("HEWRSApp.showPage('home')")
        p.locator('#jeans-home').click()
        p.locator('[data-item-id=PJ002]').click()
        p.locator('#picker-apply').click()
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function('()=>globalThis.HEWRS_READY && HEWRSApp.rejection')
        assert p.evaluate('HEWRSApp.ui.snapshot().bottoms') == {'mode':'item','id':'PJ002'}
        assert 'PJ002' in p.locator('#jeans-home').inner_text()
        shot('pinned')
        p.locator('#generate-options').click()
        p.wait_for_function("()=>HEWRSApp.state().page==='outfits' && !HEWRSApp.state().busy")
        assert p.evaluate("HEWRSApp.state().optionCount===20 && HEWRSApp.state().report.options.every(o=>o._hewrsConnected.canonical_selection.pantId==='PJ002')")
        assert 'Apricot tan jeans' in p.locator('#option-card-items').inner_text()
        assert p.evaluate('HEWRSApp.renderer.last().pantId')=='PJ002'
        shot('apricot-outfit')
        p.locator('[data-page=home]').click()
        p.evaluate("location.hash='jeans'")
        p.locator('[data-record-id=PJ002]').click()
        p.locator('#jeans-sweater').click()
        p.locator('#winter-avatar[data-pant-id="PJ002"][data-sweater-id]').wait_for()
        assert p.evaluate("HEWRSWinterMatching.options.pants.find(p=>p.id==='PJ002').apricot")
        shot('apricot-knit')
        p.locator('#winter-close').click()
        # Render every pair on both registered paths without recording wear.
        for row in PAIRS:
            data = p.evaluate("""async id=>{
              const app = HEWRSApp, result = [];
              for(const mode of [{blazerId:'B03'},{shirtOnly:true}]){
                const s={...mode,pantId:id,shirtId:'DS001',state:'NO_TIE',shoeId:'shoe-8',watchId:null};
                const frame=await app.apply(s,{origin:'manual',save:false,keepPreferences:true});
                if(frame?.cancelled || app.state().selection.pantId!==id)throw Error('Mismatched selection '+id);
                const card=app.cardSnapshot().items.find(i=>i.role==='Trousers');
                result.push([card.id,card.image.sha256,app.renderer.last().pantId===id && performance.getEntriesByType('resource').some(r=>r.name.includes(HEWRSDenimTrousers.registered(id).url))]);
              } return result;
            }""", row['physical_id'])
            assert data == [[row['physical_id'],row['thumbnail']['sha256'],True]]*2, data
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert not errors, errors
        print(json.dumps({'browser':engine,'jeans':len(ids),'legacy_listings':0,'render_paths':2*len(ids),
                          'exact_blazer_options':20,'mixed_jeans':len(jeans),'mixed_trousers':20-len(jeans),
                          'next_jeans':True,'quick_generate':True,'sweater_shortcut':True,'saved_lock':True,'errors':errors}))
        browser.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--browser',choices=['chromium','webkit'],required=True)
    parser.add_argument('--url')
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.url:
        run(args.browser,args.url,args.screenshots)
    else:
        with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT))) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            try:
                run(args.browser,'http://127.0.0.1:'+str(server.server_port),args.screenshots)
            finally:
                server.shutdown()
