# NAMEORA

**Find a Name. Discover Its Meaning.**

A complete, responsive, multilingual baby-name discovery website. The site is static: HTML5, CSS3, vanilla JavaScript modules, JSON and browser LocalStorage. There is no React, Vue, Angular, Node.js application, database, account system, API key or paid service.

## Open the site

- Start a local HTTP server as described under [Local testing](#local-testing), then open the site in your browser.
- Start here: [`index.html`](index.html).
- The complete project archive is [`nameora.zip`](nameora.zip).
- Complete project inventory: [`FILES.md`](FILES.md).
- Test results and manual checklist: [`TESTING.md`](TESTING.md).

## What is included

- **Preserved legacy data:** 800 original records remain available for review;
  they are not all published as catalogue entries.
- **Detail pages:** 800 neutral legacy shells remain available but are not
  indexed. Each confirmed membership has a separate, shareable,
  tradition-specific detail page included in the sitemap.
- **Six UI languages:** English (default), German, Spanish, French, Italian and Ukrainian. Meanings, descriptions and brief origin summaries are localized; English etymologies currently contain more detail.
- **Independent catalogues:** choose French, English, German, Italian,
  Spanish or Ukrainian, independently of interface language. The wheel,
  search, listings, favourites, details and related names use the same
  source-checked memberships and the selected girl/boy setting. Remaining
  memberships are kept for review and are not displayed.
- **Name details:** selected tradition, gender, sourced meaning when known,
  etymology and references. Unreviewed legacy facts are not displayed.
- **Catalogue:** accent-insensitive name/meaning search, gender selection,
  A–Z and Z–A sorting, and pagination. Unverified origin and meaning
  categories are hidden.
- **Favorites:** save/remove across cards, wheel results and detail pages; persistent shortlist; copy and share list; clipboard fallback and native sharing where supported.
- **Sharing:** share individual names and open Pinterest’s real share flow. No account or posting is automated.
- **Preferences:** persisted language, light/dark theme and seasonal setting. Light is the default; the saved theme is restored before paint.
- **Seasonal touches:** optional homepage decorations follow the local date and
  selected naming tradition. Common themes cover Christmas, New Year,
  Valentine's Day, Western Easter and Halloween; the Ukrainian selection also
  covers Julian-calendar Christmas and Orthodox Easter. Tradition-specific
  dates are Bastille Day (14 July), St George's Day (23 April), German Unity
  Day (3 October), Italian Republic Day (2 June), Spain's National Day
  (12 October) and Ukrainian Independence Day (24 August). National-day
  decorations take precedence when dates overlap; otherwise holiday themes take
  precedence over seasonal themes. The footer switch saves the preference.
  Dates follow the civil day, not transferred church or public-holiday
  observances. See [national days](https://um.fi/national-days), the
  [Church of England's St George's Day information](https://www.churchofengland.org/resources/promoting-unity-our-nation/celebrating-st-george-martyr-and-patron-saint-england),
  and the [Ukrainian Greek Catholic Church's calendar decision](https://ugcc.ua/en/data/historical-decision-the-ugcc-in-ukraine-switches-to-a-new-calendar-232/).
- **SEO:** unique English titles/descriptions, canonical and Open Graph/Twitter metadata, JSON-LD, `sitemap.xml` and `robots.txt`.
- **Accessibility:** semantic landmarks, one H1 per page, keyboard navigation, visible focus, Escape handling, live feedback, reduced-motion support and contrast-tested light/dark themes.
- **Assets:** self-hosted fonts and SVG/PNG images; no runtime CDN dependency. Ad positions are reserved but hidden; no fake ads or affiliate links are rendered.

## Local testing

Use an HTTP server. Do not double-click `index.html`: browser ES modules and JSON `fetch()` require HTTP, and `file://` will not work reliably.

```bash
# From the project root, using Python 3
python3 -m http.server 3000 --bind 0.0.0.0
```

Open `http://localhost:3000/`. On Windows, the command may be `py -m http.server 3000`. Stop the server with `Ctrl+C`.

Run the dependency-free structural validator:

```bash
python3 tools/validate.py
```

The preserved legacy source file contains 472 name-specific reference mappings;
these do not establish the accuracy of the current catalogue entries.

Expected result:

```text
OK: 800 original names, 16 main pages, 800 legacy and 813 tradition detail pages, 288 translation keys; links, sitemap and metadata valid.
```

This structural check verifies every generated detail page and local link. The browser results in [`TESTING.md`](TESTING.md) are historical snapshots from before the expansion and do not claim that every name was individually browser-tested. Python is only a local-server and maintenance tool; the deployed website has no Python or Node.js runtime requirement.

For the complete automated audit—including live source-URL checks, reproducible generated-file checks and browser smoke tests—see the setup instructions in [`TESTING.md`](TESTING.md).

## Deployment status

The generator is configured with `https://serjdod-lgtm.github.io/nameora/` as its canonical base URL. The published site still uses the legacy database; the catalogue migration is local and has not been published. Before publication, confirm the final public URL, set `NAMEORA_SITE_URL` if needed, then rebuild and validate.

## Edit and expand the data

### Name data

The preserved [`data/names/names.json`](data/names/names.json) is a backup,
not a runtime data source. Browseable entries are self-contained in
[`data/names/catalogues.json`](data/names/catalogues.json). Each catalogue
entry has its own spelling, gender, localized meaning, origin and description,
plus sources. Add an entry only with evidence for use in its particular
tradition; a link alone does not establish verification. After a change, run:

```bash
python3 tools/build_site.py
python3 tools/validate.py
```

The validator requires exactly 800 original names. The generator retains the
legacy shells already present and adds a page for every catalogue entry.
It does not delete stale pages; the validator reports unexpected pages for
review. Do not hand-edit files under `names/`; they are generated.

Each entry uses this shape (localized fields abbreviated):

```json
{
  "id": "alice",
  "name": "Alice",
  "gender": "girl",
  "meaning": {"en": "Noble", "de": "...", "es": "...", "fr": "...", "it": "...", "uk": "..."},
  "etymology": {"en": "...", "de": "...", "es": "...", "fr": "...", "it": "...", "uk": "..."},
  "description": {"en": "...", "de": "...", "es": "...", "fr": "...", "it": "...", "uk": "..."},
  "sources": ["https://www.behindthename.com/name/alice"],
  "categories": []
}
```

- `gender` is `girl` or `boy` on each entry, independently of other catalogues.
- `id` is a lowercase slug unique within its catalogue; an entry is identified
  by its tradition and ID together. Do not link translated-name families.
- `categories` are historical editorial labels, not sourced popularity
  rankings; the interface does not use them to classify names by popularity.
- All three localized fields require `en`, `de`, `es`, `fr`, `it` and `uk`.
  State uncertainty explicitly instead of inventing a meaning or origin.
- `legacyOwner` identifies the original entry when migrating old favorites
  and wheel exclusions; omit it on new entries.

### UI translations

Edit the editable table in [`tools/build_translations.py`](tools/build_translations.py), then run:

```bash
python3 tools/build_translations.py
python3 tools/validate.py
```

This rewrites `data/translations/{en,de,es,fr,it,uk}.json`. Do not edit generated translation JSON separately unless you also update the table. The interface language is independent of a name’s origin.

When releasing changed interface assets or translations, update the affected
version queries in the page template, JavaScript imports and translation fetches
so visitors receive fresh files. All imports of `core.js` must use the same
version to share application state.

### Sources and accuracy

[`data/names/sources.json`](data/names/sources.json) preserves legacy references.
The catalogue file supplies the references used by the current detail pages.
Legacy descriptions, pronunciations and popularity snapshots are not shown
as verified catalogue facts.

## Browser storage

- `nameora.favorites`: JSON array of saved `tradition--id` keys.
- `nameora.excluded`: JSON array of wheel-exclusion `tradition--id` keys.
- `nameora.seasonal`: JSON boolean.
- `nameora.lang`: raw language code (`en`, `de`, `es`, `fr`, `it`, `uk`).
- `nameora.theme`: raw `light` or `dark`.
- `nameora.wheelTradition`: JSON string naming the selected wheel tradition.
- `nameora.gender`: JSON string naming the selected gender.

The local catalogue contains 813 entries. Search, recommendations, details,
favorites and the wheel use these entries, not the legacy backup. The old
membership review file and audit documents remain historical working material.

Data stays in the visitor’s browser and is not sent to a server. It is scoped to the current origin (scheme, host and port); different domains or ports have separate favorites. Clearing site data resets preferences. If LocalStorage is unavailable, favorites use an in-memory fallback for the current session.

## Limitations and launch notes

- Static detail HTML is a neutral shell. Interface translations load at
  runtime. Non-English etymologies are shorter origin summaries, not yet
  full translations of the English explanations.
- Reliable popularity data is not available for the current catalogues.
  Popular, moderately popular and rare filters remain unavailable until
  sourced data and a classification methodology are established.
- The site does not provide accounts, cross-device sync, analytics, advertising or affiliate monetization. Ad slots remain hidden and inactive.
- Native sharing depends on browser/device support; otherwise the site copies text/links. Pinterest opens its real share URL; no posting is automated or tested with an account.
- Automated accessibility scans are not a certification or a substitute for a manual screen-reader audit. Browser testing was performed in Chromium; Safari/Firefox were not tested here.
- The published site does not yet include these local changes; see [Deployment status](#deployment-status).

## Font licenses

DM Sans and Lora are self-hosted. Their SIL Open Font License files are included in `assets/fonts/DM-Sans-OFL.txt` and `assets/fonts/Lora-OFL.txt`.
