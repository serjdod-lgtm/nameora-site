#!/usr/bin/env python3
"""Run local browser smoke tests with the test-only Playwright dependency."""
from __future__ import annotations

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading
from typing import TYPE_CHECKING, BinaryIO

ROOT = Path(__file__).resolve().parent.parent
LANGUAGES = ('en', 'de', 'es', 'fr', 'it', 'uk')

if TYPE_CHECKING:
    from playwright.sync_api import Page


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_: object) -> None:
        return

    def copyfile(self, source: BinaryIO, outputfile: BinaryIO) -> None:
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionAbortedError):
            return


def wait_for_ready(page: Page) -> None:
    page.wait_for_function(
        "document.documentElement.dataset.ready === 'true'",
        timeout=15000,
    )
    page.evaluate("() => document.fonts.ready.then(() => true)")


def assert_no_horizontal_overflow(page: Page, label: str) -> None:
    page.evaluate(
        '() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))'
    )
    metrics = page.evaluate(
        "() => ({width: innerWidth, clientWidth: document.documentElement.clientWidth, "
        "scrollWidth: document.documentElement.scrollWidth})"
    )
    if metrics['scrollWidth'] > metrics['clientWidth']:
        raise AssertionError(
            f'{label} overflows horizontally at {metrics["width"]}px '
            f'(scrollWidth {metrics["scrollWidth"]}, clientWidth {metrics["clientWidth"]})'
        )


def assert_font_sizes(page: Page, selectors: tuple[str, ...], expected: str = '18px') -> None:
    for selector in selectors:
        sizes = page.locator(selector).evaluate_all(
            '(elements) => elements.filter(element => element.getClientRects().length)'
            '.map(element => getComputedStyle(element).fontSize)'
        )
        if not sizes or any(size != expected for size in sizes):
            raise AssertionError(f'{selector} should compute to {expected}, got {sizes}')


def main() -> int:
    try:
        from playwright.sync_api import Error as PlaywrightError
        from playwright.sync_api import sync_playwright
    except ImportError:
        print('Playwright is missing. Install it with: python -m pip install -r requirements-test.txt')
        return 1

    translations = {
        language: json.loads(
            (ROOT / 'data/translations' / f'{language}.json').read_text(encoding='utf-8')
        )
        for language in LANGUAGES
    }
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0),
        partial(QuietHandler, directory=str(ROOT)),
    )
    server_thread = threading.Thread(target=server.serve_forever, daemon=True)
    server_thread.start()
    base_url = f'http://127.0.0.1:{server.server_port}'
    browser = None
    try:
        with sync_playwright() as playwright:
            try:
                browser = playwright.chromium.launch()
            except PlaywrightError as error:
                print(
                    'Chromium is unavailable. Install it with: '
                    'python -m playwright install chromium'
                )
                print(error)
                return 1
            context = browser.new_context(
                viewport={'width': 1440, 'height': 1000},
                reduced_motion='reduce',
            )
            page = context.new_page()
            browser_errors: list[str] = []
            legacy_requests: list[str] = []
            page.on('request', lambda request: legacy_requests.append(request.url)
                    if request.url.endswith(('/data/names/names.json', '/data/names/catalogue-memberships.json'))
                    else None)
            page.on('pageerror', lambda error: browser_errors.append(str(error)))
            page.on(
                'console',
                lambda message: browser_errors.append(message.text)
                if message.type == 'error' else None,
            )
            page.on(
                'response',
                lambda response: browser_errors.append(
                    f'HTTP {response.status}: {response.url}'
                )
                if response.status >= 400 and response.url.startswith(base_url)
                else None,
            )
            page.on(
                'requestfailed',
                lambda request: browser_errors.append(
                    f'Failed request: {request.url} ({request.failure})'
                )
                if request.url.startswith(base_url) and request.failure != 'net::ERR_ABORTED'
                else None,
            )

            page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
            page.evaluate('localStorage.clear()')
            page.reload(wait_until='domcontentloaded')
            wait_for_ready(page)
            for width in (1440, 390):
                page.set_viewport_size({'width': width, 'height': 900})
                assert_font_sizes(page, (
                    'body', '.hero-description', '#wheel-status',
                    '.section-subtitle', '.name-card .meaning',
                    '.origins-copy p:not(.eyebrow)', '.how-step p', '.cta-panel p',
                ))
            catalogues = json.loads(
                (ROOT / 'data/names/catalogues.json').read_text(encoding='utf-8')
            )['catalogues']
            if page.locator('.trust-item strong').first.inner_text().strip() != str(sum(entry['gender']=='girl' for entry in catalogues['english'])):
                raise AssertionError('Homepage did not report the selected catalogue size')
            page.locator('#home-names .name-card').first.wait_for()
            if page.locator('#home-names .name-card').count() < 1:
                raise AssertionError('Homepage featured-name cards did not load')
            traditions = ('german', 'french', 'spanish', 'italian', 'english', 'ukrainian')
            for tradition in traditions:
                for selector in ('#explore-menu', '.footer-column'):
                    if page.locator(f'{selector} a[href="{tradition}-names.html"]').count() != 1:
                        raise AssertionError(f'{tradition} is missing from {selector}')
            page.set_viewport_size({'width': 1280, 'height': 800})
            for selector in ('#spin-wheel', '#wheel-status'):
                if page.locator(selector).evaluate('(el) => el.getBoundingClientRect().bottom') > 800:
                    raise AssertionError(f'{selector} does not fit above the fold at 1280x800')
            page.set_viewport_size({'width': 390, 'height': 844})
            page.locator('#mobile-toggle').click()
            if (page.locator('#mobile-toggle').get_attribute('aria-expanded') != 'true'
                    or page.locator('#mobile-toggle use').get_attribute('href') != '#i-x'):
                raise AssertionError('Mobile menu toggle did not switch to its open state')
            backdrop = page.evaluate(
                "() => ({color: getComputedStyle(document.querySelector('.site-header'), '::before').backgroundColor,"
                "target: document.elementFromPoint(10, innerHeight - 10).className})"
            )
            if backdrop['color'] in ('transparent', 'rgba(0, 0, 0, 0)') or 'site-header' not in backdrop['target']:
                raise AssertionError('Mobile menu backdrop is missing or does not cover the page')
            page.mouse.click(10, 800)
            if (page.locator('#mobile-toggle').get_attribute('aria-expanded') != 'false'
                    or page.locator('#mobile-toggle use').get_attribute('href') != '#i-menu'):
                raise AssertionError('Clicking the backdrop did not close the mobile menu')
            if page.locator('.country-grid .country-card').count() != len(traditions):
                raise AssertionError('Homepage does not show all six tradition cards')
            for tradition in traditions:
                page.locator(f'.country-card[href="{tradition}-names.html"]').click()
                wait_for_ready(page)
                if page.locator('#wheel-tradition').input_value() != tradition:
                    raise AssertionError(f'{tradition} card opened the wrong catalogue')
                expected = {entry['id'] for entry in catalogues[tradition] if entry['gender'] == 'girl'}
                shown = set(page.locator('#catalogue-names [data-favorite]').evaluate_all(
                    '(nodes) => nodes.map(node => node.dataset.favorite)'
                ))
                if not shown or not shown <= expected:
                    raise AssertionError(f'{tradition} catalogue showed incorrect names')
                page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
                wait_for_ready(page)
            page.locator('#wheel-tradition').select_option('english')
            page.locator('[data-gender="boy"]').click()
            if page.locator('.trust-item strong').first.inner_text().strip() != str(sum(entry['gender']=='boy' for entry in catalogues['english'])):
                raise AssertionError('Trust count did not follow the selected gender')
            page.locator('[data-gender="girl"]').click()
            for width in (1440, 1024, 768, 390, 360, 320):
                page.set_viewport_size({'width': width, 'height': 900})
                assert_no_horizontal_overflow(page, 'homepage')
            if page.locator('.wheel-filters').count():
                raise AssertionError('Unsupported wheel filters are still present')
            if page.locator('#wheel-area [data-i18n="wheel.provisional"]').count():
                raise AssertionError('Homepage wheel still shows the provisional description')
            categories = page.locator('.popularity-categories button')
            if page.locator('#popularity-availability').is_visible() or categories.count() != 3 or not all(categories.nth(i).is_disabled() for i in range(3)):
                raise AssertionError('Unsupported popularity categories should be unavailable')
            for legacy_page in ('popular-names.html', 'unique-names.html'):
                page.goto(f'{base_url}/{legacy_page}', wait_until='domcontentloaded')
                wait_for_ready(page)
                if page.locator('#catalogue-names .name-card').count():
                    raise AssertionError(f'{legacy_page} presented unsupported popularity classifications')
                if translations['en']['popularity.unavailable'] not in page.locator('#catalogue-names').inner_text():
                    raise AssertionError(f'{legacy_page} did not explain unavailable popularity data')
            page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
            wait_for_ready(page)
            for language in LANGUAGES:
                page.locator('#language-button').click()
                page.locator(f'#language-menu [data-language="{language}"]').click()
                page.wait_for_function(
                    "(language) => document.querySelector('#language-code').textContent === language",
                    arg=language.upper(),
                )
                for key in ('browse.title', 'country.english', 'country.ukrainian', 'how.threeTitle', 'cta.description', 'footer.tagline', 'trust.names', 'popularity.heading', 'popularity.unavailable', 'popularity.popular', 'popularity.moderate', 'popularity.rare'):
                    if page.locator(f'[data-i18n="{key}"]').text_content() != translations[language][key]:
                        raise AssertionError(f'{language} {key} was not translated')
                if language == 'uk' and page.locator('[data-i18n="hero.proofStrong"]').inner_text() != 'Зібрано з турботою.':
                    raise AssertionError('Ukrainian homepage wording was not corrected')
            page.locator('#language-button').click()
            page.locator('#language-menu [data-language="en"]').click()
            page.wait_for_function("document.querySelector('#language-code').textContent === 'EN'")
            page.set_viewport_size({'width': 1280, 'height': 800})
            wheel_text = page.locator('#spin-wheel span, #wheel-status').all_text_contents()
            page.locator('#theme-toggle').click()
            if page.locator('#spin-wheel span, #wheel-status').all_text_contents() != wheel_text:
                raise AssertionError('Changing theme reset the ready wheel text')
            page.emulate_media(reduced_motion='no-preference')
            page.locator('#spin-wheel').click()
            wheel_text = page.locator('#spin-wheel span, #wheel-status').all_text_contents()
            page.locator('#theme-toggle').click()
            if page.locator('#spin-wheel span, #wheel-status').all_text_contents() != wheel_text:
                raise AssertionError('Changing theme reset the spinning wheel text')
            page.locator('#wheel-result').wait_for(state='visible', timeout=10000)
            wheel_text = page.locator('#spin-wheel span, #wheel-status').all_text_contents()
            page.locator('#theme-toggle').click()
            if page.locator('#spin-wheel span, #wheel-status').all_text_contents() != wheel_text:
                raise AssertionError('Changing theme reset the wheel result text')
            page.locator('#theme-toggle').click()
            page.emulate_media(reduced_motion='reduce')
            page.reload(wait_until='domcontentloaded')
            wait_for_ready(page)
            print('PASS: homepage fits desktop, tablet and mobile; unavailable popularity categories fail closed.')

            page.set_viewport_size({'width': 1440, 'height': 1000})
            page.locator('#home-names [data-favorite="emma"]').click()
            if page.evaluate("JSON.parse(localStorage.getItem('nameora.favorites') || '[]')") != ['english--emma']:
                raise AssertionError('Favorite was not persisted in LocalStorage')
            for tradition, memberships in catalogues.items():
                page.locator('#wheel-tradition').select_option(tradition)
                for gender in ('girl', 'boy'):
                    expected = {
                        entry['id'] for entry in memberships if entry['gender'] == gender
                    }
                    if not expected:
                        raise AssertionError(f'No test data for {tradition}/{gender}')
                    page.locator(f'[data-gender="{gender}"]').click()
                    segment_ids = set(page.locator('#name-wheel [data-name-id]').evaluate_all(
                        '(nodes) => nodes.map(node => node.dataset.nameId)'
                    ))
                    if not segment_ids or not segment_ids <= expected:
                        raise AssertionError(f'Wheel segments mix pools for {tradition}/{gender}: {segment_ids}')
                    page.locator('#spin-wheel').click()
                    page.locator('#wheel-result').wait_for(state='visible', timeout=10000)
                    if tradition == 'french' and gender == 'girl':
                        for width in (1440, 390):
                            page.set_viewport_size({'width': width, 'height': 900})
                            assert_font_sizes(page, (
                                '.result-intro p:not(.eyebrow)', '.result-details p',
                                '.result-details p .text-link',
                            ))
                            assert_no_horizontal_overflow(page, 'wheel result')
                        page.set_viewport_size({'width': 1440, 'height': 1000})
                    selected = page.locator('#name-wheel').get_attribute('data-selected-id')
                    if selected not in expected:
                        raise AssertionError(f'Wheel selected {selected} for {tradition}/{gender}')
                    if page.locator('#wheel-result a[target="_blank"]').count() < 1:
                        raise AssertionError('Wheel did not show a membership reference')
                    page.goto(f'{base_url}/name-meanings.html', wait_until='domcontentloaded')
                    wait_for_ready(page)
                    if page.locator('#wheel-tradition').input_value() != tradition:
                        raise AssertionError('Tradition was not retained while navigating')
                    cards = set()
                    while True:
                        cards.update(page.locator('#catalogue-names [data-favorite]').evaluate_all(
                            '(nodes) => nodes.map(node => node.dataset.favorite)'
                        ))
                        pagination = page.locator('#pagination')
                        if pagination.is_hidden() or pagination.locator('button').last.is_disabled():
                            break
                        pagination.locator('button').last.click()
                    if cards != expected:
                        raise AssertionError(f'Catalogue pool mismatch for {tradition}/{gender}: {cards}')
                    page.locator('#name-search').fill(selected)
                    if page.locator(f'#catalogue-names [data-favorite="{selected}"]').count() != 1:
                        raise AssertionError(f'Catalogue search could not find {selected}')
                    page.goto(f'{base_url}/names/{tradition}--{selected}.html', wait_until='domcontentloaded')
                    wait_for_ready(page)
                    if not page.locator('#detail-available').is_visible():
                        raise AssertionError(f'Detail unavailable for {tradition}/{gender}/{selected}')
                    if page.locator('#detail-sources a').count() < 1:
                        raise AssertionError(f'Detail sources missing for {selected}')
                    if not page.locator('#detail-etymology').inner_text().strip():
                        raise AssertionError(f'Detail etymology missing for {selected}')
                    if tradition.title() not in page.title():
                        raise AssertionError(f'Detail title lost the {tradition} tradition after loading')
                    page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
                    wait_for_ready(page)
            page.reload(wait_until='domcontentloaded')
            wait_for_ready(page)
            if page.locator('#wheel-tradition').input_value() != 'ukrainian':
                raise AssertionError('Wheel tradition did not persist')
            page.locator('#language-button').click()
            page.locator('#language-menu [data-language="fr"]').click()
            page.wait_for_function("document.querySelector('#language-code').textContent === 'FR'")
            if page.locator('#wheel-tradition').input_value() != 'ukrainian':
                raise AssertionError('Changing interface language changed wheel tradition')
            print('PASS: all six wheel traditions and both genders stay within their selected pools.')
            page.goto(f'{base_url}/names/english--emma.html', wait_until='domcontentloaded')
            wait_for_ready(page)
            if page.locator('#wheel-tradition').input_value() != 'english' or not page.locator('#detail-available').is_visible():
                raise AssertionError('Tradition-specific link did not select its own catalogue and gender')
            if page.evaluate("JSON.parse(localStorage.getItem('nameora.gender'))") != 'girl':
                raise AssertionError('Tradition-specific link did not select its name gender')
            page.locator('#wheel-tradition').select_option('french')
            page.wait_for_url('**/names/french--emma.html')
            wait_for_ready(page)
            if not page.locator('#detail-available').is_visible():
                raise AssertionError('A shared spelling did not open its selected catalogue entry')
            missing_tradition = next(
                (tradition for tradition, memberships in catalogues.items()
                 if not any(entry['id'] == 'emma' and entry['gender'] == 'girl' for entry in memberships)),
                None,
            )
            if missing_tradition is None:
                raise AssertionError('Need a tradition without Emma to test unavailable memberships')
            page.locator('#wheel-tradition').select_option(missing_tradition)
            page.wait_for_url('**/name-meanings.html')
            wait_for_ready(page)
            if page.locator('#wheel-tradition').input_value() != missing_tradition:
                raise AssertionError('Switching tradition did not open the selected catalogue')
            page.goto(f'{base_url}/name-meanings.html', wait_until='domcontentloaded')
            wait_for_ready(page)
            page.locator('#name-search').fill('nadia')
            if page.locator('#catalogue-names .name-card').count():
                raise AssertionError('A membership marked in review appeared in search')
            print('PASS: shared detail links select the correct pool and changing tradition fails closed.')
            failure_page = context.new_page()
            membership_url = '**/data/names/catalogues.json'
            failure_page.route(membership_url, lambda route: route.fulfill(status=503, body='Unavailable'))
            failure_page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
            failure_page.locator('#data-load-error').wait_for(state='visible')
            if not failure_page.locator('#spin-wheel').is_disabled():
                raise AssertionError('Wheel remained enabled when membership data failed to load')
            if failure_page.locator('#home-names .name-card').count():
                raise AssertionError('Missing membership data exposed legacy homepage names')
            if failure_page.locator('.trust-item').first.is_visible() or any(
                node.is_visible() for node in failure_page.locator('[data-name-count]').all()
            ):
                raise AssertionError('Unavailable catalogue data displayed misleading name counts')
            failure_page.unroute(membership_url)
            failure_page.locator('#data-load-error button').click()
            failure_page.locator('#wheel-tradition').wait_for(state='visible')
            if failure_page.locator('#spin-wheel').is_disabled():
                raise AssertionError('Wheel did not recover after membership data loaded')
            if not failure_page.locator('.trust-item').first.is_visible() or any(
                node.is_hidden() for node in failure_page.locator('[data-name-count]').all()
            ):
                raise AssertionError('Name counts did not return after catalogue data loaded')
            failure_page.close()
            print('PASS: catalogue loading errors disable the wheel and can be retried.')
            invalid_page = context.new_page()
            invalid_data = json.loads(
                (ROOT / 'data/names/catalogues.json').read_text(encoding='utf-8')
            )
            invalid_data['catalogues']['english'][0]['id'] = '../invalid'
            invalid_page.route(
                membership_url,
                lambda route: route.fulfill(status=200, json=invalid_data),
            )
            invalid_page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
            invalid_page.locator('#data-load-error').wait_for(state='visible')
            if not invalid_page.locator('#spin-wheel').is_disabled():
                raise AssertionError('Wheel accepted an unknown membership ID')
            invalid_page.close()
            print('PASS: invalid membership IDs fail closed.')
            invalid_facts_page = context.new_page()
            invalid_data['catalogues']['english'][0]['id'] = catalogues['english'][0]['id']
            invalid_data['catalogues']['english'][0]['etymology'] = ''
            invalid_facts_page.route(membership_url, lambda route: route.fulfill(status=200, json=invalid_data))
            invalid_facts_page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
            invalid_facts_page.locator('#data-load-error').wait_for(state='visible')
            if not invalid_facts_page.locator('#spin-wheel').is_disabled():
                raise AssertionError('Wheel accepted a membership without etymology')
            invalid_facts_page.close()
            print('PASS: invalid membership facts fail closed.')
            page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
            wait_for_ready(page)
            page.locator('#wheel-tradition').select_option('english')
            page.locator('[data-gender="girl"]').click()
            page.locator('#spin-wheel').click()
            page.locator('#wheel-result').wait_for(state='visible', timeout=10000)
            selected_id = page.locator('#name-wheel').get_attribute('data-selected-id')
            if not selected_id:
                raise AssertionError('Wheel did not record its selected name')
            if page.locator(f'#wheel-result a[href="names/english--{selected_id}.html"]').count() != 1:
                raise AssertionError('Wheel result does not link to the selected detail page')
            print('PASS: favorites persist and the wheel produces a matching detail link.')

            page.goto(f'{base_url}/name-meanings.html', wait_until='domcontentloaded')
            wait_for_ready(page)
            page.locator('#wheel-tradition').select_option('spanish')
            page.locator('#name-search').fill('lucia')
            if page.locator('#catalogue-names .name-card').count() != 1:
                raise AssertionError('Catalogue accent-insensitive search did not return one match')
            if 'Lucía' not in page.locator('#catalogue-names').inner_text():
                raise AssertionError('Catalogue search returned the wrong name')
            page.locator('#wheel-tradition').select_option('english')
            page.locator('#name-search').fill('emma')
            for language in LANGUAGES:
                page.locator('#language-button').click()
                page.locator(f'#language-menu [data-language="{language}"]').click()
                page.wait_for_function(
                    "(language) => document.querySelector('#language-code').textContent === language",
                    arg=language.upper(),
                )
                actual = page.locator('[data-i18n="nav.discover"]').first.inner_text().strip()
                expected = translations[language]['nav.discover']
                if actual != expected:
                    raise AssertionError(
                        f'{language} navigation translation mismatch: {actual!r} != {expected!r}'
                    )
            print('PASS: catalogue search works and all six interface languages render.')

            for tradition, name_id in (
                ('english', 'audrey'), ('french', 'remi'),
                ('german', 'hildegard'), ('italian', 'beatrice'),
                ('spanish', 'ines'), ('ukrainian', 'yaroslav'),
                ('french', 'madeleine'), ('english', 'martha'),
                ('german', 'friederike'), ('italian', 'gemma'),
                ('spanish', 'concepcion'), ('ukrainian', 'paraska'),
                ('french', 'margot'), ('english', 'matilda'),
                ('german', 'margarete'), ('italian', 'alessandra'),
                ('spanish', 'rosario'), ('ukrainian', 'bohdana'),
                ('english', 'emma'),
            ):
                page.goto(f'{base_url}/names/{tradition}--{name_id}.html', wait_until='domcontentloaded')
                wait_for_ready(page)
                name = next(entry for entry in catalogues[tradition] if entry['id'] == name_id)
                for language in LANGUAGES:
                    page.locator('#language-button').click()
                    page.locator(f'#language-menu [data-language="{language}"]').click()
                    page.wait_for_function(
                        "(language) => document.querySelector('#language-code').textContent === language",
                        arg=language.upper(),
                    )
                    for field in ('meaning', 'etymology', 'description'):
                        if name[field][language] not in page.locator(f'#detail-{field}').inner_text():
                            raise AssertionError(f'{tradition}/{name_id}: {language} {field} did not match catalogue data')
                    for key in ('detail.meaning', 'detail.sources'):
                        if page.locator(f'[data-i18n="{key}"]').inner_text() != translations[language][key]:
                            raise AssertionError(f'{language} {key} heading was not translated')
            print('PASS: localized name facts render from the catalogue in all six languages.')

            identity_context = browser.new_context(reduced_motion='reduce')
            identity_page = identity_context.new_page()
            identity_page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
            wait_for_ready(identity_page)
            identity_page.evaluate("""() => {
                localStorage.setItem('nameora.favorites', JSON.stringify(['simone']));
                localStorage.setItem('nameora.excluded', JSON.stringify(['simone']));
            }""")
            identity_page.goto(f'{base_url}/names/italian--simone.html', wait_until='domcontentloaded')
            wait_for_ready(identity_page)
            if identity_page.locator('#detail-gender').inner_text() != translations['en']['gender.boy']:
                raise AssertionError('Italian Simone did not retain the boy gender')
            if identity_page.locator('#detail-available [data-favorite="simone"]').get_attribute('aria-pressed') != 'true':
                raise AssertionError('Legacy Simone favorite did not migrate to the original Italian entry')
            if identity_page.evaluate("JSON.parse(localStorage.getItem('nameora.excluded'))") != ['italian--simone']:
                raise AssertionError('Legacy Simone exclusion did not migrate to the original Italian entry')
            identity_page.goto(f'{base_url}/names/french--simone.html', wait_until='domcontentloaded')
            wait_for_ready(identity_page)
            if identity_page.locator('#detail-gender').inner_text() != translations['en']['gender.girl']:
                raise AssertionError('French Simone did not retain the girl gender')
            if identity_page.locator('#detail-available [data-favorite="simone"]').get_attribute('aria-pressed') != 'false':
                raise AssertionError('Favorite leaked between independent Simone entries')
            identity_page.locator('#detail-available [data-favorite="simone"]').click()
            saved = identity_page.evaluate("JSON.parse(localStorage.getItem('nameora.favorites'))")
            if set(saved) != {'french--simone', 'italian--simone'}:
                raise AssertionError('Same-spelling entries did not save independently')
            identity_context.close()
            print('PASS: independent Simone genders, favorites and legacy exclusions.')

            page.goto(f'{base_url}/favorites.html', wait_until='domcontentloaded')
            wait_for_ready(page)
            if page.locator('#catalogue-names .name-card').count() != 1:
                raise AssertionError('Favorites page did not restore the saved name')
            if 'Emma' not in page.locator('#catalogue-names').inner_text():
                raise AssertionError('Favorites page restored an unexpected name')
            print('PASS: favorites page restores the saved name after navigation.')

            page.goto(f'{base_url}/names/english--emma.html', wait_until='domcontentloaded')
            wait_for_ready(page)
            if page.locator('#main[data-name-id="emma"] h1').inner_text().strip() != 'Emma':
                raise AssertionError('Name detail page did not render Emma')
            for width in (1440, 1024, 768, 390, 360, 320):
                page.set_viewport_size({'width': width, 'height': 900})
                assert_no_horizontal_overflow(page, 'detail page')
                assert_font_sizes(page, (
                    'body', '.wheel-tradition p', '#detail-description', '#detail-etymology',
                    '.facts dd', '#detail-sources a', '.name-card .meaning',
                ))
                assert_font_sizes(page, ('#detail-meaning',), '21px')
            print('PASS: detail page loads and has no overflow at desktop/tablet/mobile widths.')

            for content_page in ('about.html', 'privacy.html'):
                page.goto(f'{base_url}/{content_page}', wait_until='domcontentloaded')
                wait_for_ready(page)
                for width in (1440, 390):
                    page.set_viewport_size({'width': width, 'height': 900})
                    assert_font_sizes(page, ('body', '.page-hero p', '.about-content p'))
                    assert_no_horizontal_overflow(page, content_page)
            print('PASS: main content computes to 18px on desktop and mobile.')

            if browser_errors:
                details = '\n'.join(browser_errors[:20])
                raise AssertionError(f'Browser errors or failed local resources:\n{details}')
            if legacy_requests:
                raise AssertionError(f'Live pages requested legacy data: {legacy_requests}')
            print('PASS: no browser console errors, page errors, or failed local resources.')

            seasonal_context = browser.new_context(viewport={'width': 390, 'height': 900})
            for tradition, date, expected in (
                ('french', '2026-07-14', 'bastille'),
                ('english', '2026-04-23', 'st-george'),
                ('german', '2026-10-03', 'german-unity'),
                ('italian', '2026-06-02', 'italian-republic'),
                ('spanish', '2026-10-12', 'spanish-national'),
                ('ukrainian', '2026-08-24', 'ukrainian-independence'),
                ('german', '2026-07-14', 'summer'),
                ('french', '2026-10-03', 'autumn'),
                ('english', '2026-03-10', 'spring'),
                ('english', '2026-06-10', 'summer'),
                ('english', '2026-09-10', 'autumn'),
                ('english', '2026-01-20', 'winter'),
                ('english', '2026-12-24', 'christmas'),
                ('english', '2026-12-31', 'newyear'),
                ('english', '2026-04-05', 'easter'),
                ('english', '2027-03-28', 'easter'),
                ('english', '2026-02-14', 'valentine'),
                ('english', '2026-10-31', 'halloween'),
                ('ukrainian', '2026-01-07', 'christmas'),
                ('english', '2026-01-07', 'winter'),
                ('ukrainian', '2026-04-12', 'easter'),
                ('english', '2026-04-12', 'spring'),
                ('ukrainian', '2027-05-02', 'easter'),
                ('ukrainian', '2101-01-08', 'christmas'),
            ):
                seasonal_page = seasonal_context.new_page()
                seasonal_page.add_init_script(
                    f"localStorage.setItem('nameora.wheelTradition', {json.dumps(json.dumps(tradition))})"
                )
                seasonal_page.clock.install(time=f'{date}T12:00:00')
                seasonal_page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
                wait_for_ready(seasonal_page)
                decorations = seasonal_page.locator('#seasonal-decorations')
                if decorations.get_attribute('data-season') != expected:
                    raise AssertionError(f'Incorrect seasonal theme for {tradition} {date}: expected {expected}')
                seasonal_page.close()
            seasonal_page = seasonal_context.new_page()
            seasonal_page.add_init_script(
                "localStorage.setItem('nameora.wheelTradition', JSON.stringify('english'))"
            )
            seasonal_page.clock.install(time='2026-08-24T23:59:58')
            seasonal_page.goto(f'{base_url}/index.html', wait_until='domcontentloaded')
            wait_for_ready(seasonal_page)
            decorations = seasonal_page.locator('#seasonal-decorations')
            seasonal_page.locator('#wheel-tradition').select_option('ukrainian')
            if decorations.get_attribute('data-season') != 'ukrainian-independence':
                raise AssertionError('Season did not update when the naming tradition changed')
            seasonal_page.clock.fast_forward(3000)
            if decorations.get_attribute('data-season') != 'summer':
                raise AssertionError('Season did not update at midnight')
            seasonal_page.locator('#seasonal-toggle').click()
            seasonal_page.locator('#wheel-tradition').select_option('french')
            seasonal_page.clock.fast_forward(24 * 60 * 60 * 1000)
            if decorations.get_attribute('data-season') is not None:
                raise AssertionError('Disabled decorations returned after an automatic update')
            seasonal_page.reload(wait_until='domcontentloaded')
            wait_for_ready(seasonal_page)
            if decorations.get_attribute('data-season') is not None:
                raise AssertionError('Seasonal preference was not preserved after reload')
            seasonal_page.locator('#seasonal-toggle').click()
            if decorations.get_attribute('data-season') != 'summer':
                raise AssertionError('Seasonal decorations did not reappear after enabling')
            seasonal_page.close()
            seasonal_context.close()
            print('PASS: tradition-specific holidays, Easter calendars, seasonal fallback and live updates.')
            context.close()
            browser.close()
            browser = None
    finally:
        if browser is not None:
            browser.close()
        server.shutdown()
        server.server_close()
        server_thread.join(timeout=5)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
