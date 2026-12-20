#!/usr/bin/env python3
"""Exercise PW003 through the actual primary app in disposable browser profiles."""
import argparse
import base64
import functools
import hashlib
import json
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / 'data/ivory-trousers.json').read_text())
SELECTED = {'blazerId': 'B03', 'pantId': 'PW003', 'shirtId': 'DS001',
            'state': 'NO_TIE', 'shoeId': 'shoe-8', 'watchId': None}


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


GENERATE = r'''async ({style,occasion,topwear=null})=>{
 await HEWRSRuntimeLoader.ensureIndex();
 await HEWRSApp.ownerFeedback.sync();
 const c=HEWRSApp.connection;
 const preferences={...Object.fromEntries(['topwear','shirt','tie','shoes','bottoms','watch'].map(k=>[k,{mode:'any'}])),
  bottoms:{mode:'item',id:'PW003'},watch:{mode:'none'}};
 if(topwear)preferences.topwear={mode:'item',id:c.blazerConnection.knownBlazer(topwear).historyId};
 const q=c.makeRequest({automatic:true,stylistMode:'research',preferences,localDate:'2026-12-07',occasion,style,
  formality:'any',environment:{source:'not_assessed',date:'2026-12-07'}});
 const result=await c.controller.generateAsync(q,c.catalogue,[]);
 if(!c.controller.verifyOptionSet(result.options,q))throw Error('Actual option-set verification failed');
 const options=result.options.map(o=>{
  const s=c.selectionFromOption(o,q).selection;
  if(s.pantId!=='PW003'||o.items.pants.id!=='pants-PW003')throw Error('Exact trouser lock was not respected');
  if(o._hewrsConnected.compatibility.ids.pant_profile!=='P08')throw Error('Wrong pant profile');
  if(!HEWRSApp.ownerFeedback.match(s,q.context).allowed)throw Error('Rejected or owner-prohibited outfit generated');
  if(style!=='AUTO'&&o._hewrsConnected.compatibility.style.classification!==style)throw Error('Wrong style');
  return {selection:s,score:o._hewrsConnected.compatibility.display_score,
   foundation:o._hewrsConnected.compatibility.foundation.status};
 });
 return {style,occasion,topwear,status:result.status,returned:options.length,options};
}'''

PROTECTED = r'''()=>({wear:HEWRSApp.store.snapshot(),favorites:HEWRSApp.favorites.snapshot(),
 feedback:HEWRSApp.ownerFeedback.snapshot().events,
 preferences:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('hewrs:home-preferences:')).map(k=>[k,localStorage.getItem(k)]))})'''


def run(browser_name='chromium', url=None, section='all'):
    output = ROOT / 'evidence/ivory-trousers/browser' / (browser_name + ('-live' if url else '') + ('-' + section if section != 'all' else ''))
    output.mkdir(parents=True, exist_ok=True)
    server = None
    if not url:
        server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = 'http://127.0.0.1:%s/' % server.server_address[1]
    checks, generations, errors = [], [], []

    def check(name, value):
        assert value, name
        checks.append(name)
        print('PASS ' + name, flush=True)

    try:
        with sync_playwright() as play:
            launch = {'headless': True}
            executable = os.environ.get('PW003_BROWSER_EXECUTABLE')
            if executable:
                launch['executable_path'] = executable
            args_file = os.environ.get('PW003_BROWSER_ARGS_FILE')
            if args_file:
                launch['args'] = json.loads(Path(args_file).read_text())
            browser = getattr(play, browser_name).launch(**launch)
            context = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
            # Browser gates do not consume the user's remote image/API budget.
            context.route('https://hewrs-ai-service.onrender.com/**', lambda route: route.fulfill(
                status=503, content_type='application/json', body='{"error":"isolated_local_verification"}'))
            page = context.new_page()
            page.on('pageerror', lambda error: errors.append(str(error)))

            def ready():
                page.wait_for_function('()=>globalThis.HEWRS_READY&&HEWRSApp.rejection', timeout=120000)
                page.evaluate('async()=>{await HEWRSApp.rejection.ready;await HEWRSApp.ownerFeedback.sync();}')

            page.goto(url.rstrip('/') + '/index.html', wait_until='domcontentloaded', timeout=120000)
            ready()
            observed_runtime = page.evaluate("()=>[...document.scripts].map(s=>s.getAttribute('src')).find(s=>s?.startsWith('runtime/')).split('?')[0]")
            current = page.evaluate('''()=>({ids:HEWRSApp.connection.blazerConnection.pantIds,
             history:HEWRSApp.connection.blazerConnection.knownPant('PW003').historyId,
             profile:HEWRSApp.connection.trouserProfiles.binding('PW003').profileId,
             unknown:HEWRSIvoryTrousers.record().binding.record,
             avatar:HEWRSApp.connection.manifest.static.avatar.sha256})''')
            expected_ids = list(json.loads((ROOT / 'data/blazer-connection.json').read_text())['pants']) + ['PW003'] + ['PJ00'+str(i) for i in range(1,10)]
            check('Original 24 IDs and PW003 preserved with nine new pairs', current['ids'] == expected_ids)
            check('Distinct physical history and P08 profile', current['history'] == 'pants-PW003' and current['profile'] == 'P08')
            check('Unverified physical properties remain unknown', all(current['unknown'][key] is None
                  for key in ['brand', 'size', 'fit', 'front_construction', 'fibre_composition']))
            check('Approved avatar preserved', current['avatar'] == '4959b08a7ae11a28da972e92caa9c1d74c4bfe9f89fd2721a64938f6b2aaff93')

            saved = page.evaluate(PROTECTED)
            page.evaluate("()=>HEWRSApp.showPage('wardrobe')")
            page.locator('[data-category="pants"]').click()
            page.locator('#wardrobe-search').fill('PW003')
            page.locator('#wardrobe-list [data-record-id="PW003"]').click()
            picture = page.locator('img[data-source-id="PW003"]')
            picture.wait_for(state='visible')
            picture.evaluate('(image)=>image.decode()')
            check('Closet detail displays bound trouser thumbnail', picture.get_attribute('data-source-sha256') == DATA['thumbnail']['sha256'])
            dna_text = page.locator('[data-garment-dna="PW003"]').inner_text()
            check('Closet displays observed garment DNA', all(word in dna_text for word in ['Ivory', 'Solid', 'Smooth', 'Flap', 'Plain']))
            page.screenshot(path=str(output / 'PW003-closet.png'), full_page=True)
            check('Reading closet DNA does not write saved state', page.evaluate(PROTECTED) == saved)
            page.get_by_role('button', name='Use exact item', exact=True).click()
            check('Use exact item sets PW003 bottoms preference', page.evaluate("()=>HEWRSApp.ui.snapshot().bottoms") == {'mode': 'item', 'id': 'PW003'})
            page.reload(wait_until='domcontentloaded')
            ready()
            check('Exact trouser preference persists after reload', page.evaluate("()=>HEWRSApp.ui.snapshot().bottoms") == {'mode': 'item', 'id': 'PW003'})

            before = page.evaluate(PROTECTED)
            for style in (['AUTO', 'CLASSIC', 'HYBRID', 'MODERN'] if section == 'all' else []):
                for occasion in ['work', 'dinner', 'weekend']:
                    result = page.evaluate(GENERATE, {'style': style, 'occasion': occasion})
                    check(style + '/' + occasion + ' generates valid exact-PW003 outfits', result['returned'] > 0)
                    generations.append(result)
            check('Generation leaves saved history, Favorites and rejections unchanged', page.evaluate(PROTECTED) == before)
            prohibited = page.evaluate(GENERATE, {'style': 'AUTO', 'occasion': 'work', 'topwear': 'B01'})
            check('Existing B01 work/trouser restriction is preserved', prohibited['returned'] == 0)

            frame = page.evaluate(r'''async s=>{
             const app=HEWRSApp,result=await app.apply(s,{origin:'manual',save:false,keepPreferences:true});
             if(result?.cancelled)throw Error('Render cancelled');
             app.showPage('outfits');const canvas=document.getElementById('avatar');
             const card=app.cardSnapshot(),item=card.items.find(i=>i.role==='Trousers');
             return {status:canvas.dataset.status,selection:app.state().selection,card:item,
              image:canvas.toDataURL('image/png'),overflow:document.documentElement.scrollWidth>innerWidth+1};
            }''', SELECTED)
            check('Actual primary app renders new trousers', frame['status'] == 'ready' and frame['selection'] == SELECTED)
            check('Actual outfit card uses exact PW003 image and ID', frame['card']['id'] == 'PW003' and
                  frame['card']['image']['sha256'] == DATA['thumbnail']['sha256'])
            check('Phone layout stays within viewport', not frame['overflow'])
            (output / 'PW003-avatar.png').write_bytes(base64.b64decode(frame.pop('image').split(',', 1)[1]))
            page.screenshot(path=str(output / 'PW003-outfit.png'), full_page=True)
            check('Preview render preserves saved records', page.evaluate(PROTECTED) == before)

            reviewed = page.evaluate(r'''async()=>{
             await HEWRSReviewedIntegration.load({initialUpdate:false});
             await HEWRSImageAssessmentUI.load();
             const data=HEWRSReviewedIntegration.baseData(),entries=HEWRSReviewedIntegration.bridge().entries();
             return {base:data.reviews.entries.length,historical:data.reviews.entries.filter(HEWRSIssue22Reviewed.isHistoricalEntry).length,
              total:entries.length,extra:HEWRSImageAssessmentUI.state().extra,fingerprint:data.catalogue.fingerprint,
              newItem:data.catalogue.records.filter(x=>x.id==='PW003').length,
              newReviews:entries.filter(x=>x.outfit.pants==='PW003').length,
              selectable:[...document.getElementById('rd-pants').options].some(x=>x.value==='PW003')};
            }''')
            check('Reviewed catalogue exposes PW003 without inventing a review', reviewed['newItem'] == 1
                  and reviewed['newReviews'] == 0 and reviewed['selectable'])
            check('All prior reviews retain their existing status', reviewed['base'] == 129
                  and reviewed['historical'] == 21 and reviewed['total'] == 139 and reviewed['extra'] == 10)
            manual = page.evaluate(r'''async()=>{
             const controls={'rd-view':'explore','rd-style':'MODERN','rd-occasion':'dinner','rd-mode':'blazer',
              'rd-topwear':'B03','rd-pants':'PW003','rd-shirt':'DS001','rd-tie':'__NONE__','rd-shoe':'shoe-8'};
             for(const [id,value]of Object.entries(controls))document.getElementById(id).value=value;
             const result=await HEWRSReviewedIntegration.update();
             if(!result?.selected?.length)throw Error('No exact PW003 exploration possibility');
             const selected=result.selected[0];
             await HEWRSReviewedIntegration.render(selected.id);
             const packet=await HEWRSImageAssessmentUI.prepareCurrent();
             return {kind:selected.kind,reviewStatus:selected.whole_outfit_review_status,
              fingerprint:packet.request.catalogue_fingerprint,outfit:packet.request.outfit,
              trousers:packet.request.source_images.find(x=>x.id==='PW003'),
              width:packet.request.board.width,height:packet.request.board.height,bytes:packet.board_data_url.length,
              liveService:packet.request.privacy.live_service_invoked};
            }''')
            check('Explore renders PW003 as an unreviewed possibility', manual['kind'] == 'unreviewed_possibility'
                  and manual['reviewStatus'] == 'pending' and manual['outfit']['pants'] == 'PW003')
            check('Manual image-review preparation uses exact new trouser source',
                  manual['fingerprint'] == reviewed['fingerprint']
                  and manual['trousers']['repository_path'] == DATA['binding']['layer']['url']
                  and manual['trousers']['sha256'] == DATA['binding']['layer']['sha256']
                  and manual['width'] == 1600 and manual['height'] == 940 and manual['bytes'] > 10000
                  and manual['liveService'] is False)
            page.evaluate('()=>HEWRSReviewedIntegration.close()')
            check('Exploration and manual preparation preserve saved wearer data', page.evaluate(PROTECTED) == before)

            # New records are synthetic and remain confined to this context.
            lifecycle = page.evaluate(r'''async s=>{
             const app=HEWRSApp,c=app.connection;
             await app.favorites.exclusive(()=>app.favorites.add(s,{id:'favorite_pw003_browser',created_at:'2026-12-07T12:00:00.000Z'}));
             const wear=c.createHistoryEvent(s,{id:'wear_pw003_browser',localDate:'2026-12-07',origin:'manual'});
             await app.store.exclusive(()=>app.store.addEvent(wear));
             const event=await app.ownerFeedback.hide(s,{scope:'clothing',context:'all'});
             await app.ownerFeedback.sync();
             return {event:event.id,pants:wear.items.pants.id,
              oldAllowed:app.ownerFeedback.match({...s,pantId:'PG003'},{occasion:'work'}).allowed,
              newAllowed:app.ownerFeedback.match(s,{occasion:'work'}).allowed};
            }''', SELECTED)
            check('New Favorites/wear identity uses pants-PW003', lifecycle['pants'] == 'pants-PW003')
            check('Rejecting PW003 combination does not reject old trouser variant', lifecycle['oldAllowed'] and not lifecycle['newAllowed'])
            page.reload(wait_until='domcontentloaded')
            ready()
            retained = page.evaluate(r'''s=>({favorite:HEWRSApp.favorites.snapshot().items.find(x=>x.id==='favorite_pw003_browser'),
             wear:HEWRSApp.store.snapshot().events.find(x=>x.id==='wear_pw003_browser'),
             allowed:HEWRSApp.ownerFeedback.match(s,{occasion:'work'}).allowed})''', SELECTED)
            check('New Favorites, wear and rejection survive reload', retained['favorite']['selection']['pantId'] == 'PW003'
                  and retained['wear']['items']['pants']['id'] == 'pants-PW003' and retained['allowed'] is False)
            result = page.evaluate(GENERATE, {'style': 'AUTO', 'occasion': 'work'})
            key = lambda s: tuple(s.get(k) for k in ['blazerId', 'pantId', 'shirtId', 'state'])
            check('Persistent rejected combination stays out of regenerated outfits', all(key(o['selection']) != key(SELECTED) for o in result['options']))
            # Check the separate-trouser exclusion in an independent profile.
            p = browser.new_page(viewport={'width':390,'height':844})
            p.on('pageerror', lambda error: errors.append(str(error)))
            p.route('https://hewrs-ai-service.onrender.com/**',lambda route:route.abort())
            p.goto(url.rstrip('/')+'/index.html',wait_until='domcontentloaded',timeout=120000)
            p.evaluate('async()=>{await HEWRSApp.rejection.ready;await HEWRSApp.ownerFeedback.sync()}')
            ids = expected_ids[-9:]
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
            check('Home combined filters exclude PW003 and jackets, show all nine jeans, decode footwear and wrap in both directions', True)
            p.locator('[data-page=home]').click()
            for control in ('pref-topwear','winter-home'):
                p.locator('#'+control).click()
                p.locator('#picker-engine').click()
                p.locator('#picker-apply').click()
            p.locator('#generate-options').click()
            p.wait_for_function("()=>HEWRSApp.state().page==='outfits'&&!HEWRSApp.state().busy",timeout=120000)
            pairs=p.evaluate('HEWRSApp.state().report.options.map(x=>x._hewrsConnected.canonical_selection.pantId)')
            check('Jeans Only independently excludes all ordinary trousers and varies pairs', len(set(pairs))>1 and set(pairs)<=set(ids))
            p.close()
            check('No application JavaScript errors', not errors)
            context.close()
            browser.close()
    finally:
        if server:
            server.shutdown()
            server.server_close()
    report = {'schema': 'hewrs.ivory-trousers.browser.v1', 'status': 'PASS', 'browser': browser_name,
              'url': url, 'checks': checks, 'generation_contexts': generations, 'errors': errors,
              'runtime': observed_runtime, 'section': section,
              'reviewed_catalogue': reviewed, 'manual_request': manual,
              'remote_provider_calls': 0, 'storage': 'disposable_synthetic_profile'}
    (output / 'result.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'status': 'PASS', 'browser': browser_name, 'checks': len(checks), 'contexts': len(generations)}))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--browser', dest='browser_name', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--url')
    parser.add_argument('--section', choices=['all', 'lifecycle'], default='all')
    run(**vars(parser.parse_args()))
