# NAMEORA — testing and QA

## Scope and history

The browser and accessibility results below are historical snapshots from the earlier 420-name version (some baseline checks were run at 336 names). The exact dates of those manual runs were not retained. The later expansion to 800 names was checked with the structural validator across every generated detail page, but the full browser matrix was not repeated for all 800 names.

## Structural validation

Run from the project root:

```bash
python3 tools/validate.py
```

The dependency-free validator checks:

- Exactly 800 names; unique IDs and accent-normalized names.
- At least 58% name-specific source coverage.
- Gender, origin, category and meaning-category values.
- Six-language completeness for meanings and origin labels; descriptions are fully localized when verified or omitted, and etymologies are localized when available. Entirely unavailable meanings and pronunciations may be empty and must be hidden in generated detail pages.
- Valid individual source URLs, unique IDs and normalized names, generated pages for every record, and no visible empty meaning, pronunciation, description, etymology or popularity fields.
- Matching, non-empty UI translation keys across all six languages.
- Six self-contained catalogue collections, unique IDs per collection,
  independent boy/girl values, six localized fields and HTTPS references.
- Exactly 14 main pages, 800 neutral legacy detail pages and a detail page
  for every catalogue entry.
- One H1, title, meta description and canonical per page; `og:url` must match each canonical.
- Unique page titles and descriptions.
- Relative links/assets and generated detail files.
- The sitemap includes main pages except the legacy unisex URL, plus
  confirmed tradition detail pages; legacy detail shells are noindex.

Recorded result:

```text
OK: 800 original names, 14 main pages, 800 legacy and 813 tradition detail pages, 280 translation keys; links, sitemap and metadata valid.
```

## Full automated audit

From the project root, install the one test-only browser dependency and its Chromium runtime:

```bash
python -m pip install -r requirements-test.txt
python -m playwright install chromium
```

Run the complete audit:

```bash
python tools/audit.py
```

The command runs structural validation, a temporary clean rebuild comparison for all six generated locale files, all main/detail HTML pages, `robots.txt` and `sitemap.xml`, live reachability checks for unique external source URLs, and Playwright smoke tests. The rebuild is isolated in a temporary directory and normalizes the sitemap's date-only `lastmod` values before comparison; it does not rewrite project files. External checks use Python's standard library. HTTP 401/403/405/429/501 responses are reported as restricted/indeterminate rather than broken; other unresolved HTTP or network errors fail the check.

The structural validator requires exactly 800 unique names, 14 main pages, 800 generated detail pages and matching, non-empty translation keys in all six languages. It verifies generated page links, canonical/`og:url` agreement, exact sitemap membership and the `robots.txt` sitemap URL. Name-specific source coverage must remain at or above **58%** (currently 472 of 800 names, or 59.00%); this floor is a regression guard and does not imply that cited entries have been verified or that uncited legacy entries are inaccurate.

The browser suite serves the workspace on an ephemeral local port and checks
search, wheel and detail membership for each tradition and gender, missing
or invalid data, favorites persistence, language switches, desktop/mobile
overflow and seasonal settings. These pool checks do not verify linguistic
evidence. The validator checks generated detail shells. The smoke tests also
check localized detail fields for a new entry in each tradition in all six
interface languages.

The homepage smoke checks also cover the 1280×800 wheel layout, mobile menu
backdrop and toggle, hidden popularity section, and wheel text after theme changes.

For offline development, `python tools/audit.py --skip-external` skips only live URL checks. `--skip-browser` and `--skip-reproducibility` are also available for focused runs; the default command enables every check.

## Stages completed

| Stage | Work | Verification |
| --- | --- | --- |
| 1 | Structure, navigation, responsive homepage, shared assets and styles | Desktop/mobile screenshots; navigation; no overflow or JS errors |
| 2 | Six-language UI, theme, LocalStorage and shared components | All six language switches; persistence; no flash on theme restoration |
| 3 | 336-name dataset and genuine random wheel | Uniform selection; pointer alignment; filters, exclusions, reset and reduced motion |
| 4 | Search, catalogue filters, sorting, pagination and favorites | Accented search, combined filters, persistence/removal and clipboard |
| 5 | Static detail pages, related names and SEO | 350 H1s and relative navigation targets audited; detail favorites and localized content |
| 6 | Seasonal effects, social sharing, ad reservations and accessibility | Calendar dates, toggle persistence, Pinterest URL/popup, contrast fixes and axe scans |
| 7 | Final polish, responsive edge cases, documentation and archive | 320–1440px checks across six languages; final validation and packaging |
| 8 | Historical sourced expansion (370 → 420) | 50 new entries individually referenced; 150 girl, 149 boy, 121 unisex; JSON, generated pages, localization and empty-field checks pass |
| 9 | Phase 4 sourced expansion (420 → 800) | 380 new unique names added in batches, each with an individual source reference; exact count, uniqueness, all generated pages, localization and metadata validated |
| 10 | Phase 6 stronger audit automation | Structural/source coverage, external reference, browser smoke and isolated generated-file reproducibility checks documented and runnable |

## Browser results

- **Engine:** Chromium 1243 via Playwright; headless, with `--no-sandbox` in the workspace.
- **Earlier 336-name baseline:** all 350 pages were visited at 390×844; one visible H1 each; no horizontal overflow; four related cards on every detail page; no page errors or console errors.
- **Responsive matrix:** homepage checked in English, German, Spanish, French, Italian and Ukrainian at 320, 360, 390, 700, 701, 768, 850, 851, 950, 980, 1000, 1001, 1024 and 1440 pixels. Girl catalogue checked at those widths in Ukrainian; no overflow or JS errors.
- **Accessibility:** axe-core 4.10.3, WCAG 2 A/AA and 2.1 A/AA tags. Homepage, girl catalogue, favorites and Amelia detail passed at desktop and mobile, in both light and dark themes (16 scans; zero violations). This is not a full WCAG certification.
- **Repository subdirectory:** served under `/nameora/` on a separate local port. Home, catalogue search, detail navigation, fonts/assets, Spanish translation and copied share URLs all worked with the `/nameora/` prefix; no JS or console errors.
- **Wheel:** selected `Makana` in a real test; pointer alignment was `0.0` degrees. The formula checked was `(selectedIndex × segmentAngle + rotation) % 360`.
- **Search:** `chloe` found `Chloé`; `lucia` found `Lucía`; girl + German + light found Clara and Helene; German catalogue contained 61 names.
- **Pagination/sorting:** at the time of this browser run, the catalogue contained 420 names, 12 per page; Z–A started with the alphabetically last name; next-page navigation updated `page=2` in the URL.
- **Preferences:** all six languages switched; German UI remained selected when navigating to French names, and the French origin remained French. Theme persisted after reload.
- **Favorites:** Amelia saved, persisted after reload and was removed; copy list placed Amelia in the clipboard; share fallback copied the list.
- **Sharing:** detail share copied `/names/amelia.html`; Pinterest opened a popup with `https://www.pinterest.com/pin/create/button/` and the Amelia URL. The external response was intercepted in the test; no Pinterest account or posting was used.
- **Keyboard:** Escape closed Explore, language and mobile menus and restored focus; ArrowUp in the language menu focused Ukrainian.
- **Seasonal:** simulated dates verified Valentine (Feb 14), Easter (Apr 5, 2026), Halloween (Oct 31), Christmas (Dec 12), New Year (Dec 31) and no season (Jun 1). Toggle removed/restored decorations immediately and persisted after reload.
- **Detail-card runtime checks at the 420-name baseline:** missing etymology and popularity were hidden on Ellis; verified etymology and sourced popularity remained visible on Amelia. Unknown meanings and missing pronunciations were omitted rather than shown blank. The detail title computed to 32px.
- **Browser smoke test at the 420-name baseline:** all six interface languages switched; the dark theme toggled; Chloé was found by accent-insensitive search; a favorite persisted; the wheel selected a name matching the JSON record and exclusion reduced the pool; the 390px homepage had no horizontal overflow.

## Manual checklist

1. Start `python3 -m http.server 3000 --bind 0.0.0.0` and open `http://localhost:3000/`.
2. Use the header and footer to open each main page. Check that detail cards link to real name pages.
3. On the homepage, choose a wheel tradition and Girl or Boy, then toggle wheel filters. The wheel and search use the same confirmed memberships.
4. Spin the wheel, wait for the result, and confirm the pointer aligns with the displayed winner. Try Spin again, Exclude and Reset excluded names.
5. Save a name from a card, a wheel result and a detail page. Open Favorites, reload, copy/share the list and remove a name.
6. Search for a name in the selected pool; switch tradition and gender and verify that results change. Sort A–Z/Z–A and clear filters.
7. Switch all six UI languages. Navigate to a country page and verify that the interface language and naming origin remain independent.
8. Toggle dark mode and reload. Check contrast, focus outlines and reduced-motion behavior.
9. At 320–390px, open the mobile menu and Explore submenu; close with Escape and verify focus returns.
10. Open a detail page and use Share name and Pin on Pinterest. Native sharing depends on your browser/device; fallback copies the link.
11. If the current date is seasonal, toggle Seasonal touches in the footer; reload to verify persistence.
12. In browser developer tools, check the Console and Network panels. There should be no application errors or failed local assets under normal operation.
13. Open a name outside the selected catalogue and confirm that it is unavailable. Open a tradition-specific link and check the selected tradition, gender and sources.

Seasonal accents use the visitor's local date. The four seasons provide the
default; Christmas, New Year, Easter, Valentine's Day, Halloween, Bastille Day
and German Unity Day take precedence on their selected dates. Easter follows
the existing Western Easter calculation.

## Known boundaries

- Automated axe checks cover sampled pages and states, not every page, language, state and assistive technology combination.
- Safari and Firefox were not tested in this workspace.
- No external social post was created and no ad/affiliate network was connected.
- Name data is curated, not a live linguistic or popularity API. Ambiguous meanings are qualified; popularity is dated and sourced.
- The generator currently uses `https://serjdod-lgtm.github.io/nameora/` as its canonical base. A previous availability check returned 404; the URL was not retested during Phase 5, and hosting/custom-domain work remains deferred.

## Screenshots

- [`docs/screenshots/desktop.png`](docs/screenshots/desktop.png)
- [`docs/screenshots/mobile.png`](docs/screenshots/mobile.png)
