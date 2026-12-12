"""Exercise unanchored and blazer Home results in a disposable phone browser."""
import argparse
import functools
import json
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
JEANS = {r['physical_id'] for r in json.loads((ROOT / 'data/denim-trousers.json').read_text())['records']}
RECORDS = """()=>JSON.stringify([HEWRSApp.store.snapshot().events,
    HEWRSApp.favorites.snapshot().items, HEWRSApp.ownerFeedback.snapshot().events,
    localStorage.getItem('hewrs:winter:v1:'+HEWRS_INPUT_SHA256)])"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(engine, url, screenshots):
    with sync_playwright() as pw:
        opts = {}
        if engine == 'chromium' and os.getenv('PW003_BROWSER_EXECUTABLE'):
            opts.update(executable_path=os.environ['PW003_BROWSER_EXECUTABLE'],
                        args=['--no-sandbox', '--disable-gpu'])
        browser = getattr(pw, engine).launch(**opts)
        page = browser.new_page(viewport={'width': 390, 'height': 844})
        errors, cases = [], {}
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('https://hewrs-ai-service.onrender.com/**', lambda route: route.abort())
        page.set_default_timeout(120000)
        page.goto(url, wait_until='domcontentloaded')
        page.wait_for_function('()=>globalThis.HEWRS_READY && HEWRSApp.rejection && globalThis.HEWRSWinter')
        page.evaluate('async()=>{await HEWRSApp.rejection.ready; await HEWRSApp.ownerFeedback.sync()}')
        initial = page.evaluate(RECORDS)

        def shot(name):
            if screenshots:
                screenshots.mkdir(exist_ok=True, parents=True)
                page.screenshot(path=str(screenshots / (name+'.png')))

        def home():
            page.locator('[data-page=home]').click()
            page.locator('#generate-options').wait_for()

        def choose(category, item):
            page.locator('#pref-'+category).click()
            if item:
                page.locator('#fx-sheet [data-item-id="'+item+'"]').click()
            else:
                page.locator('#picker-engine').click()
            page.locator('#picker-apply').click()

        def manual(temperature):
            page.locator('#weather-button').click()
            page.locator('#weather-temperature').select_option(temperature)
            page.locator('#weather-precipitation').select_option('dry')
            page.locator('#weather-season').select_option('Winter')
            page.locator('#weather-apply').click()
            saved = page.evaluate('HEWRSApp.weather.snapshot()')
            assert saved['source'] == 'manual' and saved['temperatureBand'] == 'cold', saved
            assert saved['below50'] is (temperature == 'coldBelow50'), saved

        def visible(rows, index):
            page.wait_for_function("""i=>{
                const s=HEWRSApp.state();
                return !s.busy && s.optionIndex===i && s.page==='outfits';
            }""", arg=index)
            shown = page.evaluate('HEWRSApp.state().selection')
            row = rows[index]
            for key in ('blazerId', 'sweaterId', 'pantId', 'shoeId', 'shirtId', 'state'):
                assert shown.get(key) == row.get(key), (key, index, shown, row)
            card = page.locator('#option-card-items')
            assert card.is_visible() and not page.locator('#winter-dialog').is_visible()
            text = card.inner_text()
            for key in ('blazerId', 'pantId', 'sweaterId'):
                if row.get(key):
                    assert row[key] in text, (index, key, text)
            canvas = page.locator('#blazer-knit-display')
            if row.get('sweaterId'):
                assert canvas.is_visible() and page.locator('#blazer-knit-actions').is_visible()
                assert canvas.get_attribute('data-sweater-id') == row['sweaterId']
                assert canvas.get_attribute('data-blazer-id') == row['blazerId']
                assert canvas.get_attribute('data-pant-id') == row['pantId']
                assert canvas.evaluate("""c=>c.width===996 && c.height===2748 &&
                    c.getContext('2d').getImageData(498,790,1,1).data[3] > 0""")
            else:
                assert canvas.is_hidden() and page.locator('#avatar').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            assert page.evaluate(RECORDS) == initial

        def check(name, blazer, expected, pants=None):
            prefs = page.evaluate('HEWRSApp.ui.snapshot()')
            page.locator('#generate-options').click()
            page.wait_for_function("""()=>{
                const s=HEWRSApp.state();
                return s.page==='outfits' && !s.busy && s.report?.status!=='not_generated';
            }""")
            rows = page.evaluate('HEWRSApp.state().report?.options?.map(o=>o._hewrsConnected.canonical_selection)')
            assert rows and len(rows) == 20, (name, page.locator('#outfit-empty').inner_text(), len(rows or []))
            assert page.evaluate('HEWRSApp.state().optionCount') == len(rows)
            if blazer:
                assert all(s['blazerId'] == blazer for s in rows), (name, rows)
            else:
                assert all(p['mode'] == 'any' for p in prefs.values()), prefs
            if pants:
                assert prefs['bottoms'] == {'mode':'item', 'id':pants}
                assert all(s['pantId'] == pants for s in rows), (name, rows)
            else:
                assert {s.get('pantId') in JEANS for s in rows} == {True, False}, name
            knit = [i for i, s in enumerate(rows) if s.get('sweaterId')]
            assert len(knit) < len(rows), name
            assert all(rows[i]['state'] == 'NO_TIE' for i in knit)
            kinds = {('jeans' if rows[i]['pantId'] in JEANS else 'trousers') for i in knit}
            assert kinds == expected, (name, kinds, rows)
            if not blazer or blazer == 'B11':
                assert len(knit) == (6 if 'trousers' in expected else 4), (name, knit)
                assert 0 not in knit
                assert all(rows[i].get('blazerId') not in ('B01','B06','B08','B10') for i in knit)
                for role in ('sweaterId','blazerId','shirtId','pantId','shoeId','watchId'):
                    if role == 'blazerId' and blazer:
                        continue
                    ids = [s[role] for s in rows if s.get(role)]
                    assert all(ids.count(item) <= 2 for item in set(ids)), (name, role, ids)
                if blazer == 'B11':
                    allowed = page.evaluate('HEWRSOutfitFeedback.ownerBatch().B11.allowed_shoe_ids')
                    assert all(s['state'] == 'NO_TIE' and s['shoeId'] in allowed for s in rows)
                    assert page.evaluate("""HEWRSApp.state().report.options.every(o =>
                        o.knit ? o._hewrsConnected.canonical_selection.style === 'HYBRID' :
                        o._hewrsConnected.compatibility.style.classification === 'HYBRID' &&
                        o.items.shoes.subcategory === 'Loafers')""")
                    shot(name+'-shirt')
                else:
                    assert {bool(rows[i].get('blazerId')) for i in knit} == {True, False}
                    jeans = [i for i,s in enumerate(rows) if s.get('pantId') in JEANS]
                    assert page.locator('#jeans-next').inner_text() == 'Jeans · '+str(len(jeans))
            shortcut = page.locator('#blazer-knit-next')
            assert shortcut.is_visible() == bool(knit), name
            index = page.evaluate('HEWRSApp.state().optionIndex')
            visible(rows, index)
            # Use the same card, ordinary arrows and Home route for both kinds of outfit.
            if knit:
                seen = set()
                for _ in knit:
                    index = next((i for i in knit if i > index), knit[0])
                    shortcut.click()
                    visible(rows, index)
                    if not rows[index].get('blazerId'):
                        assert 'Blazer' not in page.locator('#option-card-items').inner_text()
                        shot(name+'-solo')
                    kind = 'jeans' if rows[index]['pantId'] in JEANS else 'trousers'
                    if kind not in seen:
                        shot(name+'-'+kind)
                        seen.add(kind)
                    if seen == expected and blazer:
                        break
                assert seen == expected
                page.locator('#next-option').click()
                visible(rows, (index+1) % len(rows))
                page.locator('#prev-option').click()
                visible(rows, index)
                if not blazer:
                    # Visit every jeans card, including knits with no jacket.
                    for _ in jeans:
                        index = next((i for i in jeans if i > index), jeans[0])
                        page.locator('#jeans-next').click()
                        visible(rows, index)
            else:
                shot(name)
            assert page.evaluate('HEWRSApp.ui.snapshot()') == prefs
            cases[name] = {'total':len(rows), 'knit_jeans':sum(rows[i]['pantId'] in JEANS for i in knit),
                           'knit_trousers':sum(rows[i]['pantId'] not in JEANS for i in knit)}
            home()

        check('random', None, {'jeans'})
        choose('topwear', 'B03')
        assert page.evaluate("HEWRSApp.weather.request(HEWRSApp.state().context.localDate).source") == 'not_assessed'
        check('unassessed', 'B03', {'jeans'})
        manual('cold50Plus')
        check('50-54F', 'B03', {'jeans'})
        choose('bottoms', 'PG002')
        check('50-54F-pinned', 'B03', set(), 'PG002')
        choose('bottoms', None)
        manual('coldBelow50')
        check('40-49F', 'B03', {'jeans','trousers'})
        choose('bottoms', 'PG002')
        check('cold-pinned', 'B03', {'trousers'}, 'PG002')
        choose('bottoms', None)
        choose('topwear', 'B08')
        check('cold-exempt', 'B08', set())
        choose('topwear', None)
        check('random-cold', None, {'jeans','trousers'})
        page.locator('#style-button').click()
        page.locator('#style-select').select_option('HYBRID')
        page.locator('#fx-sheet-actions').get_by_text('Apply',exact=True).click()
        choose('topwear', 'B11')
        check('B11-hybrid', 'B11', {'jeans','trousers'})
        # Modern Weekend can rank all 18 eligible jeans uses first.
        # Leave capacity for the four sweater looks and verify the cap.
        choose('topwear', None)
        manual('cold50Plus')
        page.locator('#work-button').click()
        page.locator('#occasion-select').select_option('weekend')
        page.locator('#fx-sheet-actions').get_by_text('Apply',exact=True).click()
        page.locator('#style-button').click()
        page.locator('#style-select').select_option('MODERN')
        page.locator('#fx-sheet-actions').get_by_text('Apply',exact=True).click()
        check('weekend-modern', None, {'jeans'})
        assert page.evaluate(RECORDS) == initial
        assert not errors, errors
        print(json.dumps({'browser':engine, 'cases':cases, 'records_unchanged':True, 'errors':errors}))
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--browser', choices=['chromium','webkit'], required=True)
    parser.add_argument('--url')
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.url:
        run(args.browser, args.url, args.screenshots)
    else:
        with ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                run(args.browser, 'http://127.0.0.1:'+str(server.server_port)+'/', args.screenshots)
            finally:
                server.shutdown()
