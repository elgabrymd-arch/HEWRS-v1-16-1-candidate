# HEWRS

[Open the current application](https://elgabrymd-arch.github.io/HEWRS-v1-16-1-candidate/).

`index.html` and `app.html` are identical primary entrypoints. [AVATAR_V3_RELEASE.json](AVATAR_V3_RELEASE.json) binds their exact runtime, content hashes, source modules, approved avatar and hands, and preserved V2 reference. The [Issue 19 handoff](release/issue19/HANDOFF.md) describes the all-shirt collar, concealed-cuff and continuous-tie replacement in [PR 20](https://github.com/elgabrymd-arch/HEWRS-v1-16-1-candidate/pull/20).

[The original V3 release handoff](release/avatar-v3/HANDOFF.md) records its November 21, 2026 publication and verification. [PR 17](https://github.com/elgabrymd-arch/HEWRS-v1-16-1-candidate/pull/17) integrated the approved V3 head, neck and arm/hand pose, the B15 collar fit and the saved-rejection readiness message. Those approved sources and the eight-shirt corrections from PR 16 remain included.

The last row of Home preferences has **Sweaters** on the left and **Jeans** on the right, directly above **Generate Options**. Both open their existing pickers. Selecting an exact pair still uses the Bottoms preference.

## Work outfits

- **Classic with No Tie** accepts an open collar with classic tailoring and dress shoes or loafers. Select **Work → Classic** and set **Tie → No Tie**. The normal Classic tie setting is unchanged.
- **Hybrid and Automatic** allow at most four outfits with sneakers per Work list, including sweater looks and replacements. If you choose an exact pair of sneakers, the list stops at four. With the tie on Engine, Hybrid favors tied looks after two open collars and can use more open collars to fill the list. An exact tie, a tie family or a tie requirement remains binding.
- **Work sweaters** below **Generate Options** immediately generates sweater outfits with no shirt, tie or sneakers. Compatible jackets, bottoms, loafers and dress shoes remain selected. This shortcut overrides a shirt, tie or sneaker selection only for the sweater session. **Tie required** still blocks sweater outfits. Use **‹ Sweaters** to pick a particular knit with the same rules, or close to return to your unchanged Home preferences.

The Work constraints are applied locally. The four-sneaker limit counts outfits even if the same pair appears more than once. Modern, Dinner and Weekend keep their existing footwear rules.

```bash
node tests/work-classic.cjs
node tests/work-sneakers.cjs
node tests/work-sweaters.cjs
python3 tests/work-options-browser.py --browser chromium
python3 tests/work-options-browser.py --browser webkit
```

## Sweaters in Random and selected blazer outfits

Leave **Suit / Blazer** on **Engine** and tap **Generate Options**. Random results now include sweaters worn alone and under eligible blazers. Selecting a blazer keeps that jacket in every look. The first recommendation stays in place. Swipe through up to 20 outfits or tap **Sweaters** or **Jeans** to jump to the next match. The jeans count includes sweaters with and without a blazer.

| Feels-like temperature | Eligible automatic sweater combinations |
|---|---|
| Below 50°F | Jeans or separate trousers, up to six looks with both types represented where available |
| 50°F and above or unknown | Jeans only, up to four looks |

B01, B06, B08 and B10 keep their normal blazer results without automatic sweater additions. The dedicated Sweaters picker retains its own layering rules. The app uses the current feels-like reading, the forecast feels-like high for a future date, or the manual weather choice. Older manual 40–54°F entries remain unchanged and count as unknown for this cutoff.

Exact selections, exclusions, compatibility and history can reduce the number of matches. Shared blazers, shoes, shirts and bottoms count toward their existing unlocked limits across the whole list, including when replacing a rejected outfit. Knits remain tie-free and watch-free. Save, hide and confirm sweater wear through **Sweaters → My looks**.

**B11 in Hybrid.** The safari jacket works with an understated, non-lustrous open-collar shirt and approved loafers. For shirt outfits, approved dressy sneakers still count as Modern. Sweater outfits follow the knitwear rules. All B11 options exclude ties and formal dress shoes. An exact pair of trousers keeps the same B11 no-tie rule. The app leaves saved preferences unchanged.

```bash
node tests/blazer-weather.cjs
node tests/blazer-knits.cjs
node tests/b11-hybrid.cjs
python3 tests/blazer-sweaters-browser.py --browser chromium
python3 tests/blazer-sweaters-browser.py --browser webkit
```

## Jeans

[Open Jeans](https://elgabrymd-arch.github.io/HEWRS-v1-16-1-candidate/#jeans) above **Generate Options** on Home or in Wardrobe. Only the nine pairs in the December 11 photographs are active in Jeans. Tap **Generate** under a pair to create outfits with that pair and your current Home filters. Tap the photo for details, **With a sweater** or **Use exact item**. Generating directly uses a temporary selection. **Use exact item** saves the pair in Home → Bottoms.

To start with a blazer, choose **Suit / Blazer** on Home and leave **Bottoms** on **Engine**. Tap **Generate Options**. When both jeans and regular trousers qualify, the local matcher mixes them in the same list. Tap the **Jeans** count to jump to the next jeans outfit. The mix follows the share of eligible physical pairs and leaves the top recommendation and exact approvals in place. Exact bottoms and targeted replacements keep their own constraints. For B06, B10 or B11 with automatic bottoms and tie, the blazer rule supplies No Tie when style and formality allow it. This leaves the saved tie preference unchanged.

| ID | Pair | Visible detail |
|---|---|---|
| PJ001 | Dark olive brown | Tonal stitching and eagle patch |
| PJ002 | Apricot tan | Light muted orange undertone, dark waist tabs and riveted pockets |
| PJ003 | Olive grey | Drawstring waist and welt pockets |
| PJ004 | Ivory white | Medallion patch |
| PJ005 | Khaki olive | Utility pocket |
| PJ006 | Stone taupe | Diamond-stitched panels |
| PJ007 | Washed grey | Intersecting pocket stitching |
| PJ008 | Faded blue grey | Contrasting ochre thread |
| PJ009 | Charcoal | Subtle edge fading |

Work, Dinner and Weekend each support Automatic, Classic, Hybrid and Modern. For a specific pair, the blazer matcher defaults to an open collar when the tie is unrestricted, except in Classic or when formality requires a tie. An explicit tie choice stays binding. Existing jacket rules apply. B01 is reserved for summer weekend dinners with eligible jeans or chinos. PJ003 and PJ005 are classified as drawstring and utility trousers. A full suit always requires its matching trousers.

Each pair uses a separate history identity, a photo-based profile and a registered front rendering. Colours are estimates from indoor photos. Unseen construction, actual fit and fabric composition remain unverified. The [intake](data/denim-trousers.json) records photo hashes. Original photos are excluded. The original 21 unconnected listings are excluded from the active catalogue, with their historical source preserved. Matching uses new estimates. Explore keeps these options unreviewed. The separate remote AI Five service and the rotation proposal are outside this release.

Run the following checks in addition to the delivery and sweater tests. The asset check uses sharp 0.35.6 and the browser tests use disposable Playwright profiles.

```bash
node tools/register_denim.cjs --check
node tools/build_denim_index.cjs --check
node tests/denim-trousers.cjs
node tests/denim-matrix.cjs
node tests/denim-blazer-matrix.cjs
node tests/denim-reviewed.cjs
python3 tests/denim-browser.py --browser chromium
python3 tests/denim-browser.py --browser webkit
```

## Winter sweaters

[Open Sweaters](https://elgabrymd-arch.github.io/HEWRS-v1-16-1-candidate/#sweaters) from Home or Wardrobe. Tap **Generate Outfits** on a sweater to see looks with that knit. Open **Layers & filters** to choose the occasion, style, jacket, shirt, trousers or footwear. Tap the gold **Generate Outfits** button at the bottom to apply your choices. The button stays visible while you scroll. A suit includes its matching trousers. Choose **No jacket** and **No visible shirt** to wear the sweater alone. Swipe to browse or tap the avatar to enlarge it.

The **Generate Outfits** button above the grid uses the whole collection. **All 23** gives each eligible sweater a turn before repeating one. [Latest 12](https://elgabrymd-arch.github.io/HEWRS-v1-16-1-candidate/#sweaters-new) limits the selection to SW012–SW023. If the setting requires a tie, or requires a suit with a standalone sweater, **Change Home formality** opens the setting for review.

**Matching.** SW001–SW006, SW009–SW011, SW014–SW021 and SW023 have individual suit and blazer palettes. Across the collection, 18 suits, 12 non-linen blazers, 25 separately registered trousers with color profiles (including the nine pairs in Jeans) and all 51 connected shoe pairs participate. The winter matcher checks blazer/trouser compatibility against the existing foundation minimum, including B15 and PW003. Suit choices use the registered V3 pair and current S06, S13 and S14 corrections. The V3 build derives the winter cuff helper from the approved fitter. The original fitted runtime and clothing scores stay unchanged.

**Layers.** SW002 uses the corrected warm ivory wool quarter-zip. DS001 can show under SW001, SW002, SW005, SW009–SW011, SW014–SW017, SW019–SW021 and SW023. High necks conceal shirt collars. SW007 is worn alone to keep the monogram visible. SW008 is worn alone to accommodate the heavy cables. Sweaters have no tie or watch. A suit requirement restricts the results to full suits. A tie requirement precludes sweater outfits.

**Style.** Work, Dinner and Weekend support Automatic, Classic, Hybrid and Modern. Classic uses dress shoes and loafers. Hybrid pairs tailoring with relaxed footwear. Modern favors sneakers. Automatic varies the choice by sweater and occasion. Dress shoes require tailoring, drivers are reserved for jacket-free weekends, and suits use a low-profile sneaker selection. B11 keeps its exact owner footwear list. These are local knitwear styling decisions. They never create shirt/tie scores or new owner ratings.

**Up to 20.** Exact garment selections exempt only that item from the two-use limit. Category or color filters grant no exemption. Changing only shoes or swapping separate trousers of the same colorway cannot fill another slot. With no locks or exclusions, the full collection returns 20, the nine layerable knits yield 18 in suit-only mode, and the latest five yield 10. Each of SW007 and SW008 has 14 distinct solo trouser choices. The jeans category supports up to 18 looks because each of its nine pairs can appear twice. Selecting an exact pair allows up to 20 looks with that pair. Weather, rotation, saved exclusions or exact selections can shorten the list.

SW012–SW023 use the registered V3 quarter-zip, crew and V-neck silhouettes with individual materials and details. The Lacoste pocket knit, heavy Damier zip and Moncler sleeve pocket are styled solo. SW017 is owner-confirmed light baby blue. No second charcoal turtleneck was added. Fit review remains pending.

SW007–SW011 are photographic interpretations. The cable-knit label appears to read Loro Piana. The owner confirmed SW009 as Burberry. Its warm ivory crewneck has a small check patch at the left hem. The clearer SW010 photograph shows a Louis Vuitton Paris label and a raised, tonal monogram across the body and sleeves. Its warm ivory and light oatmeal tones are estimates from the photo. SW010 now favors a clear view of the monogram with navy trousers. Saved looks keep their original garment IDs. None of the five has a verified fiber composition. Their fit is pending owner review, as are the previous SW005 fit and SW001 with B15. The [render prompts and output paths](provenance/winter/batch-02.json) record garment order and input hashes. The owner photographs are excluded. The registered layers and thumbnails are ready to use. For registration checks with the external transparent source renders, run `node tools/register_winter_knits.cjs <directory>` with sharp 0.35.5 for the original renders. For the corrected SW010, use `node tools/register_winter_knits.cjs <directory> --id=SW010` with sharp 0.35.6.

**My looks** keeps sweater favorites, hides and confirmed wear on the device. Rotation also links to these records. The winter matcher reads the existing wear log and honors applicable shirt and jacket-with-shirt rejections. The original generator and backup format do not read winter records. This maintains compatibility with saved outfits that require a dress shirt. Browsing never records wear.

After rebuilding the V3 release, run the checks below with Playwright installed. The matrix verifies 421 solo and blazer configurations and 576 suit configurations independently of styling eligibility. The browser checks also exercise the 12 style and occasion combinations, exact locks, category filters, rejections and existing favorites.

```bash
python3 tests/winter-sweaters-browser.py --browser chromium --matrix
python3 tests/winter-sweaters-browser.py --browser webkit --matrix
```

## Current audit

The completed November 19, 2026 five-round audit established the application baseline: generation, all rejection scopes, shirt photographs and collars, image transport, comparison/learning, Favorites, confirmed wear, imports/exports, cross-tab state, and delivery integrity. The later V3 release extends that evidence with source-preservation checks, 456 supported outfit selections in each browser, and verification of the published V3 application.

[PLAN.json](evidence/five_round_20261119/PLAN.json) and [FIVE_ROUND_AUDIT_20261119.md](FIVE_ROUND_AUDIT_20261119.md) retain the original five-pass status, findings and limits. The [original V3 handoff](release/avatar-v3/HANDOFF.md#verification-evidence) links that checkpoint's candidate and production workflows. The [Issue 19 validation workflow](.github/workflows/issue19-validation.yml) exercises all 3,172 supported shirt/state/jacket combinations and 1,610 additional tie combinations in each browser: 4,782 rendered cases per engine. A separate 162-selection contract per engine verifies exact tie and knot preservation and the three independently identified partial tie-edge repairs across both suit-opening geometries. Automated evidence remains separate from independent visual acceptance. Historical counts describe their own checkpoints.

A tie-only replacement preserves the accepted shirt, jacket, trousers, shoes and watch. Exact scopes and occasions remain binding. An exhausted finite search returns fewer eligible options; it does not relax a rejection to fill twenty slots. Unreadable rejection storage pauses generation and display.

## Source authority

The registered catalogue, approved garment/avatar images and original numerical score data remain authoritative. Issue 19 adds bounded display registration for all 50 active shirt collars, jacket-only cuff concealment using the selected jacket's own cloth, and same-ID full tie sources. Original jacket openness is preserved. Original garment files, physical IDs, scoring sources, the immutable V2 master and the frozen Standard baseline remain preserved. The unchanged approved V3 pose resamples composed sleeve/arm regions; preserving original source files does not mean every displayed garment pixel position is unchanged.

The active shirt roster is DS001–DS048, DS050 and DS051. DS049 remains retired. DS040–DS043 are No Tie only. DS026 intentionally keeps its earlier suit insert and the separately approved small-gingham source outside suits. No Tie describes tie absence, not a promise that every source photograph has an unbuttoned collar.

Tests use disposable synthetic profiles. Updating the application does not require clearing browser data.

## Reproduce current delivery

```bash
python3 tools/verify_active_delivery.py --check --syntax
```

This verifies the active V3 profile, the preserved continuous-shirt/V2 baseline, primary entrypoints, content hashes, SRI and reproducible integrated build without rewriting artifacts. A shallow checkout also needs the pinned base commit; see the [complete procedure](release/avatar-v3/HANDOFF.md#verify-or-rebuild-the-current-release).

After an intentional reviewed source change, the integrated builder is `python3 tools/integrate_avatar_v3.py --write`; follow it with the verification command above and the relevant regression gates. `tools/build_tie_candidate.py` and `tools/build.py` reproduce earlier layers of the release history and are not standalone builders for the current primary pages.

The workflow installs isolated fake-indexeddb, Playwright and Pillow dependencies and runs behavioral checks in Chromium and WebKit. WebKit is not a physical iPhone test. Optional paid-service checks use controlled responses and make no provider call.

## Retained history

The original [V1.23.2 update instructions](docs/history/README-option-cards-v1_23_2.md), `RELEASE_STATUS.json`, `RELEASE_SCOPE.json`, `STANDARD_RELEASE.json`, the [accepted Stage 11 handoff](release/standard/HANDOFF.md), frozen runtimes, rollback trees and older audits describe their own checkpoints. Their historical deployment flags refer to those checkpoints. Source/preview approval markers in `CONTINUOUS_CANDIDATE.json`, `AVATAR_V3_REVIEW_BUILD.json` and `data/avatar-v3-candidate.json` remain immutable provenance; the integrated release is identified by `AVATAR_V3_RELEASE.json` and its merged production evidence.

The [code inventory](evidence/five_round_20261119/INVENTORY.json) and [lineage review](evidence/five_round_20261119/ui-round4-reachability.json) distinguish reachable code, tests/tools, historical copies and alternate entrypoints. Historical direct URLs remain separate applications; the current interface does not navigate into them.
