"""Run the three Work paths from the phone UI in a new, isolated profile."""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(url, browser, screenshots):
    with sync_playwright() as pw:
        opts = {}
        if browser == 'chromium' and os.getenv('PW003_BROWSER_EXECUTABLE'):
            opts.update(executable_path=os.environ['PW003_BROWSER_EXECUTABLE'],
                        args=['--no-sandbox', '--disable-gpu'])
        client = getattr(pw, browser).launch(**opts)
        page = client.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(180000)
        page.route('https://hewrs-ai-service.onrender.com/**', lambda route: route.abort())
        page.goto(url, wait_until='domcontentloaded')
        page.wait_for_function('()=>globalThis.HEWRS_READY && globalThis.HEWRSWinter && HEWRSApp.rejection')
        page.evaluate('async()=>{await HEWRSApp.rejection.ready; await HEWRSApp.ownerFeedback.sync()}')
        types = page.evaluate('Object.fromEntries(HEWRSWinterMatching.options.shoes.map(x=>[x.id,x.subcategory]))')
        click = page.click

        def shot(name):
            if screenshots:
                screenshots.mkdir(exist_ok=True, parents=True)
                page.screenshot(path=str(screenshots / (name + '.png')))

        def context(style=None, occasion='work', formality='any'):
            if style:
                click('#style-button')
                page.select_option('#style-select', style)
            else:
                click('#work-button')
                page.select_option('#occasion-select', occasion)
                page.select_option('#formality-select', formality)
            click('#fx-sheet-actions .fx-primary')

        def pick(category, item=None):
            click('#pref-' + category)
            click('#fx-sheet [data-item-id="' + item + '"]' if item else '#picker-engine')
            click('#picker-apply')

        def current():
            return page.evaluate('''()=>HEWRSApp.state().report.options.map(o=>
                o._hewrsConnected.canonical_selection)''')

        def summary(style, expected, exact=None):
            rows = current()
            assert len(rows) == expected, (style, len(rows), page.inner_text('#outfit-empty'))
            count = sum(types[s['shoeId']] == 'Sneakers' for s in rows)
            if exact:
                assert all(s['shoeId'] == exact for s in rows)
            if style == 'CLASSIC':
                assert all(s['state'] == 'NO_TIE' for s in rows)
                assert not count and page.inner_text('#style-explanation').startswith('Classic')
                assert page.evaluate('''HEWRSApp.state().report.options.every(o=>o.knit ||
                    o._hewrsConnected.compatibility.style.classification==='CLASSIC')''')
            else:
                assert count <= 4, (style, count)
                assert page.evaluate('HEWRSApp.state().report.option_policy.sneaker_options') == count
            print(json.dumps(dict(style=style, total=len(rows), sneakers=count,
                                  sweaters=sum(bool(s.get('sweaterId')) for s in rows))), flush=True)
            return rows

        def generate(style, expected=20, exact=None):
            context(style)
            click('#generate-options')
            page.wait_for_function("""()=>{const s=HEWRSApp.state();return !s.busy && s.page==='outfits'}""")
            shot(style + ('-locked' if exact else ''))
            return summary(style, expected, exact)

        # Exercise every rendered sweater, including both ends of the swipe loop.
        shot('home')
        click('#winter-work')
        avatar = page.locator('#winter-avatar[data-sweater-id]')
        avatar.wait_for()
        shot('work')
        count = page.locator('#winter-dialog .wn-result strong[aria-live]')
        seen = set()
        for i in range(20):
            page.wait_for_function('text=>document.querySelector(".wn-result strong[aria-live]")?.textContent===text',
                                   arg=f'{i+1} of 20')
            ids = page.locator('.wn-item').evaluate_all('els=>els.map(x=>x.dataset.itemId)')
            assert ids[0].startswith('SW') and not any(x.startswith(('DS', 'T')) for x in ids), ids
            assert types[ids[-1]] in ('Dress Shoes', 'Loafers'), ids
            assert tuple(ids[:-1]) not in seen
            seen.add(tuple(ids[:-1]))
            click('#winter-next')
        avatar.wait_for()
        assert count.inner_text() == '1 of 20'
        assert len({row[0] for row in seen}) == 20
        click('#winter-filters summary')
        assert page.is_disabled('#winter-occasion') and page.is_disabled('#winter-shirtId')
        assert page.input_value('#winter-shirtId') == 'none'
        assert not page.locator('#winter-shoeId option[value="Sneakers"]').count()
        page.select_option('#winter-style', 'MODERN')
        click('#winter-apply')
        avatar.wait_for()
        click('#winter-hide')
        avatar.wait_for()
        assert set(page.locator('.wn-item').evaluate_all('els=>els.map(x=>x.dataset.itemId)')).isdisjoint(
            i for i, t in types.items() if t == 'Sneakers')
        click('#winter-back')
        click('button[data-sweater-id=SW001]')
        avatar.wait_for()
        assert avatar.get_attribute('data-sweater-id') == 'SW001'
        assert not page.locator('.wn-item[data-item-id^="DS"]').count()
        click('#winter-close')
        context(occasion='dinner')
        assert page.is_hidden('#winter-work')
        context(formality='tie_required')
        click('#winter-work')
        page.locator('#winter-formality').wait_for()
        assert not avatar.count()
        click('#winter-close')
        context()
        pick('shirt', 'DS001')
        pick('tie', 'T022')
        pick('shoes', 'shoe-41')
        pick('watch', 'watch-AP09')
        saved = page.evaluate('HEWRSApp.ui.snapshot()')
        page.evaluate("location.hash='sweaters'")
        click('#winter-work-grid')
        avatar.wait_for()
        assert not page.locator('.wn-item[data-item-id^="DS"],.wn-item[data-item-id="shoe-41"]').count()
        click('#winter-back')
        click('#winter-exit-work')
        click('#winter-all')
        page.locator('#winter-status[data-error="true"]').wait_for()
        assert 'a tie' in page.inner_text('#winter-status') and 'a watch' in page.inner_text('#winter-status')
        click('#winter-close')
        assert saved == page.evaluate('HEWRSApp.ui.snapshot()')
        pick('shirt')
        pick('shoes')
        pick('watch')
        pick('tie', 'NO_TIE')
        generate('CLASSIC')
        click('[data-page=home]')
        pick('tie')
        rows = generate('HYBRID')
        assert any(s.get('sweaterId') for s in rows)
        click('#reject-outfit')
        page.select_option('#rejection-scope', 'clothing')
        click('#rejection-permanent')
        page.wait_for_function("""()=>!HEWRSApp.state().busy &&
            !document.getElementById('outfit-rejection-dialog').open &&
            !document.getElementById('reject-outfit').disabled""")
        refilled = summary('HYBRID', 20)
        assert rows[0] not in refilled
        click('[data-page=home]')
        generate('AUTO')
        click('[data-page=home]')
        pick('shoes', 'shoe-29')
        generate('AUTO', 4, 'shoe-29')
        assert not errors, errors
        client.close()
        print('PASS', browser, flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--browser', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--url')
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.url:
        run(args.url, args.browser, args.screenshots)
    else:
        with ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                run(f'http://127.0.0.1:{server.server_port}/', args.browser, args.screenshots)
            finally:
                server.shutdown()
