# HEWRS

[Open the current application](https://elgabrymd-arch.github.io/HEWRS-v1-16-1-candidate/).

`index.html` and `app.html` are identical primary entrypoints. [AVATAR_V3_RELEASE.json](AVATAR_V3_RELEASE.json) binds their exact runtime, content hashes, source modules, approved avatar and hands, and preserved V2 reference. The [Issue 19 handoff](release/issue19/HANDOFF.md) describes the all-shirt collar, concealed-cuff and continuous-tie replacement in [PR 20](https://github.com/elgabrymd-arch/HEWRS-v1-16-1-candidate/pull/20).

[The original V3 release handoff](release/avatar-v3/HANDOFF.md) records its November 21, 2026 publication and verification. [PR 17](https://github.com/elgabrymd-arch/HEWRS-v1-16-1-candidate/pull/17) integrated the approved V3 head, neck and arm/hand pose, the B15 collar fit and the saved-rejection readiness message. Those approved sources and the eight-shirt corrections from PR 16 remain included.

## Winter sweaters

[Open Sweaters](https://elgabrymd-arch.github.io/HEWRS-v1-16-1-candidate/#sweaters) from Home or Wardrobe. Choose SW001–SW011 individually or select **Style all 11**. [Latest five](https://elgabrymd-arch.github.io/HEWRS-v1-16-1-candidate/#sweaters-new) shows SW007–SW011 and limits **Style these five** to this batch. Open **Layers & filters** to select the occasion, style, blazer, white shirt, trousers and shoes. Select **No blazer** and **No visible shirt** to see an individual knit. Tap the avatar to enlarge it or swipe for the next outfit.

The garment layers use V3 geometry. SW002 uses the corrected warm ivory wool quarter-zip. DS001 can show under SW001, SW002, SW005 and SW009–SW011. SW007 is styled alone to show the monogram. SW008 is styled alone to accommodate the heavy cables. The winter options use separate trousers, loafers or sneakers, with no tie or watch. Suit and tie requirements stay binding. The matching rules preserve B11 footwear restrictions and exclude linen blazers.

SW007–SW011 are photographic interpretations. The cable-knit label appears to read Loro Piana. The owner confirmed SW009 as Burberry. Its warm ivory crewneck has a small check patch at the left hem. The clearer SW010 photograph shows a Louis Vuitton Paris label and a raised, tonal monogram across the body and sleeves. Its warm ivory and light oatmeal tones are estimates from the photo. SW010 now favors a clear view of the monogram with navy trousers. Saved looks keep their original garment IDs. None of the five has a verified fiber composition. Their fit is pending owner review, as are the previous SW005 fit and SW001 with B15. The [render prompts and output paths](provenance/winter/batch-02.json) record garment order and input hashes. The owner photographs are excluded. The registered layers and thumbnails are ready to use. For registration checks with the external transparent source renders, run `node tools/register_winter_knits.cjs <directory>` with sharp 0.35.5 for the original renders. For the corrected SW010, use `node tools/register_winter_knits.cjs <directory> --id=SW010` with sharp 0.35.6.

**My looks** keeps sweater favorites, hides and confirmed wear on the device. Rotation also links to these records. The winter matcher reads the existing wear log and honors applicable shirt rejections. The original generator and backup format do not read winter records. This maintains compatibility with saved outfits that require a dress shirt. Browsing never records wear.

After rebuilding the V3 release, run the checks below with Playwright installed. The matrix verifies all 197 render configurations independently of styling eligibility.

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
