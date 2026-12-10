#!/usr/bin/env python3
"""Exercise the shipped sweater wardrobe in a disposable mobile browser."""
import argparse
import functools
import json
import os
import re
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from winter_delivery import LAYERS, THUMBNAILS


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


SEED = """async () => {
  const app = HEWRSApp, item = {blazerId:'B03', pantId:'PW003', shirtId:'DS001',
    state:'NO_TIE', shoeId:'shoe-8', watchId:null};
  const wear = app.connection.createHistoryEvent(item,
    {id:'wear_winter_test', localDate:'2026-01-03', origin:'manual'});
  await app.store.exclusive(() => app.store.addEvent(wear));
  await app.favorites.exclusive(() => app.favorites.add(item,
    {id:'favorite_winter_test', created_at:'2026-01-03T12:00:00.000Z'}));
  await app.ownerFeedback.hide({...item, shirtId:'DS002'}, {scope:'shirt', context:'all'});
  await app.ownerFeedback.sync();
}"""
PROTECTED = """() => ({
  wear:HEWRSApp.store.snapshot(), favorites:HEWRSApp.favorites.snapshot(),
  feedback:HEWRSApp.ownerFeedback.snapshot().events, preferences:HEWRSApp.ui.snapshot(),
  home:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('hewrs:home-preferences:'))
    .map(k=>[k,localStorage.getItem(k)]))
})"""
REGISTRATION = """async ([expected,thumbnails]) => {
  const {layers, supports} = HEWRSWinterRenderer;
  const {items, get} = HEWRSWinterMatching;
  if (!HEWRSApp.connection.avatarV3.production_integrated) throw Error('Missing V3 profile');
  const ids = Object.keys(expected);
  if (Object.keys(layers).length!==ids.length || items.length!==ids.length) throw Error('Inventory count');
  if (get('SW002').revision!==2 || get('SW002').dna.material!=='Wool' ||
      get('SW004').color!=='Black' || get('SW005').fitApproved ||
      !/folded high neck/i.test(get('SW006').neckline)) throw Error('Incorrect DNA or fit record');
  for (const id of ids) {
    const layer = layers[id];
    if (!supports(id) || layer.sha256!==expected[id] || layer.rect.join()!=='0,0,996,2748' ||
        layer.thumbnail.sha256!==thumbnails[id] || get(id).layerSha256!==layer.sha256)
      throw Error(id+' layer registration');
    for (const asset of [layer,layer.thumbnail]) {
      const response = await fetch(asset.url);
      const bytes = await response.arrayBuffer();
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      if (!response.ok || Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('') !== asset.sha256)
        throw Error(id+' asset hash mismatch at '+asset.url);
    }
    if (['SW003','SW004','SW006'].includes(id) && supports(id,null,'DS001'))
      throw Error('High-neck sweater exposed a shirt: '+id);
  }
  if (!supports('SW001','B15')) throw Error('Missing B15 layering');
}"""
MATCHING = """() => {
  const {items, options, generate} = HEWRSWinterMatching;
  const c = HEWRSApp.connection, allowedB11 = HEWRSOutfitFeedback.ownerBatch().B11.allowed_shoe_ids;
  for (const {id:sweaterId} of items) for (const occasion of ['work','dinner','weekend'])
  for (const style of ['AUTO','CLASSIC','HYBRID','MODERN']) {
    const rows = generate({sweaterId, style, occasion, limit:30});
    if (!rows.length || rows.length>20) throw Error([sweaterId,style,occasion,'invalid count',rows.length]);
    const clothing = new Set(), counts = new Map();
    for (const s of rows) {
      const pant = c.blazerConnection.knownPant(s.pantId);
      const shoe = options.shoes.find(x=>x.id===s.shoeId);
      if (!shoe || (style==='CLASSIC' && shoe.subcategory!=='Loafers') ||
          s.sweaterId!==sweaterId || s.style!==style || s.occasion!==occasion || s.state!=='NO_TIE' ||
          !HEWRSWinterRenderer.supports(sweaterId,s.blazerId,s.shirtId) ||
          !HEWRSOutfitFeedback.ownerRuleCheck(s,{context:{occasion}}).allowed)
        throw Error('Ineligible result '+s.key);
      const look = [sweaterId, s.blazerId, pant.colorway, s.shirtId].join('|');
      if (clothing.has(look)) throw Error('Repeated clothing '+look);
      clothing.add(look);
      for (const id of [s.blazerId,s.shirtId,s.pantId,s.shoeId].filter(Boolean)) {
        counts.set(id,(counts.get(id)||0)+1);
        if (counts.get(id)>2) throw Error('Unanchored item cap '+id);
      }
    }
  }
  const b11 = generate({blazerId:'B11'}), ivory = generate({pantId:'PW003'});
  if (!b11.length || b11.some(s=>s.blazerId!=='B11'||!allowedB11.includes(s.shoeId))) throw Error('B11');
  if (!ivory.length || ivory.some(s=>s.pantId!=='PW003')) throw Error('PW003 lock');
  const pair = {sweaterId:'SW001',blazerId:'B15',pantId:'PG002',shoeId:'shoe-8',shirtId:null};
  if (!generate(pair).length || !generate({sweaterId:'SW001',shirtId:'DS001'}).length)
    throw Error('Missing SW001 layering option');
  const recent = {localDate:'2026-12-01',confirmed:true,selection:pair};
  if (generate({...pair,history:[recent],localDate:'2026-12-02'}).length)
    throw Error('Confirmed wear did not protect rotation');
  for (const q of [{requiredFormality:'suit_required'},{requiredFormality:'tie_required'},
                   {blazerId:'B11',shoeId:'shoe-1'},{sweaterId:'SW006',shirtId:'DS001'}])
    if (generate(q).length) throw Error('Relaxed request '+JSON.stringify(q));
}"""
FRAME = """async canvas => {
  if (canvas.width!==996 || canvas.height!==2748) throw Error('Wrong native frame size');
  const ctx = canvas.getContext('2d');
  const pixels = ctx.getImageData(375,415,240,420).data, face = ctx.getImageData(395,100,205,225).data;
  if (new Set(pixels).size < 10) throw Error('Blank torso');
  if (new Set(face).size < 10) throw Error('Missing face');
  const dialog = document.querySelector('#winter-dialog');
  if (dialog.scrollWidth > dialog.clientWidth+1 || document.documentElement.scrollWidth > innerWidth+1)
    throw Error('Horizontal overflow');
  const digest = async data => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).join('.');
  return [await digest(pixels),await digest(face)];
}"""


# Exercise layer geometry independently of palette ranking. All supported
# sweater/underlayer/jacket states share the same trousers and shoes here.
MATRIX = """async()=>{
   const c=HEWRSApp.connection,W=996,H=2748,loader=HEWRSRenderImageLoader.create({width:W,height:H,limit:8,resolveUrl:d=>c.assetPaths[d.sha256]});
   const create=()=>{let a=document.createElement('canvas');a.width=W;a.height=H;return a.getContext('2d',{willReadFrequently:true});};
   const frame=create(),compare=create(),renderer=HEWRSWinterRenderer.create(frame.canvas,c,{resolveUrl:HEWRSApp.resolveUrl});
   const check=(x,m)=>{if (!x)throw Error(m);}, at=(x,y)=>(y*W+x);
   const [av,left,right,pants,shoes]=await Promise.all([c.manifest.static.avatar,...c.blazerConnection.data.assembly.hands,c.blazerConnection.knownPant('PG002').layer,c.shoeLayers['shoe-8']].map(x=>loader.load(x)));
   compare.drawImage(left,0,0);compare.drawImage(right,0,0);
   const hands=compare.getImageData(0,0,W,H);HEWRSAvatarV3ArmPose.apply(hands);
   const source=new Uint32Array(hands.data.buffer),opaqueHands=[];
   for(let y=1360;y<1590;y++)for(let x=60;x<930;x++)if(hands.data[at(x,y)*4+3]===255) opaqueHands.push(at(x,y));
   compare.clearRect(0,0,W,H);compare.drawImage(av,0,0);compare.drawImage(shoes,0,0);compare.drawImage(pants,0,0);
   const avatar=new Uint32Array(compare.getImageData(0,0,W,H).data.buffer), face=[];
   for(let y=20;y<370;y++)for(let x=255;x<738;x++)if(avatar[at(x,y)]>>>24===255) face.push(at(x,y));
   const baseline={sweaterId:'SW001',blazerId:null,pantId:'PG002',shoeId:'shoe-8',shirtId:null,state:'NO_TIE',watchId:null};
   const jackets=[null,...c.blazerConnection.availableIds.filter(id=>HEWRSWinterRenderer.supports('SW001',id))];
   const cases=[];
   for(const blazerId of jackets){
     for(const shirtId of [null,'DS001']){
       for(let i=1;i<=6;i++){
         const sweaterId='SW00'+i;
         if (shirtId && ![1,2,5].includes(i))continue;
         const selection={...baseline,sweaterId,blazerId,shirtId}, result=await renderer.render(selection);
         const label=JSON.stringify(selection);
         check(result.status==='ready'&&JSON.stringify(renderer.last())===label,'Last mismatch '+label);
         const out=new Uint32Array(frame.getImageData(0,0,W,H).data.buffer);
         for (let p of opaqueHands)check(source[p]===out[p],'Hand '+p+' '+label);
         for (let p of face)check(avatar[p]===out[p],'Face '+p+' '+label);
         for(let p=at(0,1660);p<W*H;p+=7)if(avatar[p]!==out[p])throw Error('Lower body '+p+' '+label);
         let neckGap=0,chestGap=0;
         for(let y=412;y<600;y++)for(let x=394;x<609;x++)if(!(out[at(x,y)]>>>24))neckGap++;
         for(let y=600;y<1350;y+=3)for(let x=310;x<685;x+=3)if(!(out[at(x,y)]>>>24))chestGap++;
         cases.push([sweaterId,blazerId,shirtId,neckGap,chestGap]);
       }
     }
   }
   const seq=await Promise.all([renderer.render({...baseline,sweaterId:'SW005'}),renderer.render({...baseline,sweaterId:'SW006'})]);
   check(seq[0].cancelled&&seq[1].status==='ready'&&renderer.last().sweaterId==='SW006','Race lost');
   for(const invalid of [{shirtId:'DS014'},{shirtId:'DS001',sweaterId:'SW003'},{blazerId:'B06'},{blazerId:'B11',shoeId:'shoe-1'},{sweaterId:'SW007'},{state:'T001'},{pantId:'P00'}, {shoeId:'shoe-404'}]){
     let rejected=false;try{await renderer.render({...baseline,...invalid});}catch(error){rejected=true;}
     check(rejected && renderer.last().sweaterId==='SW006'&&frame.canvas.dataset.status==='error-retained','Failed invalid '+JSON.stringify(invalid));
   }
   return {total:cases.length,hands:opaqueHands.length,face:face.length,jackets,problems:cases.filter(x=>x[3]||x[4]),stats:renderer.stats()};
  }"""


def exercise(page, url, matrix):
    def load(name):
        page.goto(url.rstrip('/') + '/' + name, wait_until='domcontentloaded', timeout=120000)
        page.wait_for_function('() => globalThis.HEWRS_READY && HEWRSApp.rejection')
        page.evaluate('async () => {await HEWRSApp.rejection.ready; await HEWRSApp.ownerFeedback.sync()}')

    def choose_white_shirt():
        dialog.locator('button[data-sweater-id="SW001"]').click()
        avatar = dialog.locator('canvas#winter-avatar[data-sweater-id="SW001"]')
        avatar.wait_for(state='visible')
        filters = page.locator('#winter-filters')
        if not filters.evaluate('el => el.open'):
            filters.locator('summary').click()
        page.locator('#winter-shirtId').select_option('DS001')
        page.locator('#winter-blazerId').select_option('none')
        page.locator('#winter-pantId').select_option('PW003')
        page.locator('#winter-shoeId').select_option('shoe-8')
        page.locator('#winter-apply').click()
        return avatar

    load('index.html#sweaters')
    page.locator('#winter-dialog[open]').wait_for(state='visible')
    page.locator('#winter-close').click()
    page.evaluate(REGISTRATION, [LAYERS, THUMBNAILS])
    page.evaluate(MATCHING)
    if matrix:
        report = page.evaluate(MATRIX)
        assert report['total'] == 117 and not report['problems'], report
        assert report['hands'] > 29000 and report['face'] > 73000, report
        print(json.dumps(report), flush=True)
    page.evaluate(SEED)
    saved = page.evaluate(PROTECTED)
    page.evaluate("HEWRSApp.showPage('wardrobe')")
    dialog = page.locator('#winter-dialog')
    page.locator('[data-category="sweaters"]').click()
    dialog.wait_for(state='visible')
    ids = dialog.locator('button[data-sweater-id]').evaluate_all('rows => rows.map(r=>r.dataset.sweaterId)')
    assert sorted(ids) == sorted(LAYERS), ids
    page.locator('#winter-close').click()
    page.evaluate("HEWRSApp.showPage('home')")
    page.locator('#winter-home').click()
    dialog.wait_for(state='visible')
    torsos, faces = set(), set()
    for sweater in LAYERS:
        dialog.locator(f'button[data-sweater-id="{sweater}"]').click()
        canvas = dialog.locator(f'canvas#winter-avatar[data-sweater-id="{sweater}"]')
        canvas.wait_for(state='visible', timeout=60000)
        torso, face = canvas.evaluate(FRAME)
        torsos.add(torso)
        faces.add(face)
        page.locator('#winter-back').click()
    page.locator('#winter-all').click()
    dialog.locator('canvas#winter-avatar[data-sweater-id]').wait_for(state='visible')
    first = dialog.locator('#winter-avatar').get_attribute('data-sweater-id')
    page.locator('#winter-previous').click()
    expect(dialog.locator('.wn-result strong').first).to_have_text(re.compile(r'^(\d+) of \1$'))
    page.locator('#winter-next').click()
    expect(dialog.locator('#winter-avatar')).to_have_attribute('data-sweater-id', first)
    page.locator('#winter-back').click()
    assert len(torsos) == len(LAYERS), 'Repeated sweater frames'
    assert len(faces) == 1, 'Avatar face changed between sweaters'
    layered = choose_white_shirt()
    for item in ('DS001', 'PW003'):
        dialog.locator(f'.wn-item[data-item-id="{item}"] img').evaluate('image => image.decode()')
    layered.evaluate(FRAME)
    page.locator('#winter-favorite').click()
    expect(page.locator('#winter-favorite')).to_have_text('Unsave')
    page.locator('#winter-hide').click()
    expect(page.locator('#winter-status')).to_contain_text('No matching outfit')
    expect(layered).not_to_be_visible()
    page.locator('#winter-close').click()
    assert page.evaluate(PROTECTED) == saved, 'Browsing or rendering changed existing records'
    load('app.html')
    page.locator('#winter-home').wait_for(state='visible')
    assert page.evaluate(PROTECTED) == saved, 'Saved records changed between app entrypoints'
    page.locator('#winter-home').click()
    page.locator('#winter-saved').click()
    dialog.get_by_role('button', name='Restore', exact=True).click()
    dialog.get_by_role('button', name='View', exact=True).click()
    layered.wait_for(state='visible')
    page.locator('#winter-wear').click()
    page.locator('#winter-confirm-wear').click()
    expect(dialog).to_contain_text('Confirmed wear · 1')
    page.locator('#winter-close').click()
    assert page.evaluate(PROTECTED) == saved, 'Sweater actions modified legacy records'
    page.evaluate("""async () => {
      const app = HEWRSApp, shirt = app.favorites.snapshot().items[0].selection;
      await app.ownerFeedback.hide(shirt, {scope:'shirt',context:'all'});
      await app.ownerFeedback.sync();
    }""")
    page.locator('#winter-home').click()
    page.locator('#winter-saved').click()
    dialog.get_by_role('button', name='View', exact=True).click()
    expect(page.locator('#winter-status')).to_have_text(re.compile('unavailable|reject', re.I))
    expect(layered).not_to_be_visible()


def run(browser, url, matrix):
    server = None
    if not url:
        server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
    try:
        with sync_playwright() as play:
            launch = {}
            if os.getenv('PW003_BROWSER_EXECUTABLE'):
                launch['executable_path'] = os.environ['PW003_BROWSER_EXECUTABLE']
                if browser == 'chromium':
                    launch['args'] = ['--no-sandbox', '--disable-gpu']
            client = getattr(play, browser).launch(**launch)
            errors = []
            page = client.new_page(viewport={'width': 390, 'height': 844})
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.route('https://hewrs-ai-service.onrender.com/**', lambda route: route.abort())
            exercise(page, url, matrix)
            assert not errors, errors
            client.close()
            print(json.dumps({'status': 'PASS', 'browser': browser, 'sweaters': list(LAYERS)}))
    finally:
        if server:
            server.shutdown()
            server.server_close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--browser', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--url')
    parser.add_argument('--matrix', action='store_true')
    run(**vars(parser.parse_args()))
