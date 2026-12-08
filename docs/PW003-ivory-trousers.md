# PW003 — ivory / off-white trousers

Intake revision: **2026-12-07**. The primary app adds one separate garment, **PW003**, with history identity **`pants-PW003`** and matching profile **P08**. It appears in the closet with its own thumbnail, DNA details and exact-item selection, and participates in native outfit generation and rendering. The authoritative intake is [data/ivory-trousers.json](../data/ivory-trousers.json).

## Garment DNA and uncertainty

| Evidence class | Recorded information |
|---|---|
| Visible in the supplied folded, rear-facing photograph | Solid, smooth, low-sheen appearance; belt loops; gathered waistband section; rear flap pocket with a tonal central button; plain uncuffed hem. |
| Photographic interpretation | Ivory / off-white, warm-neutral, very light and low saturation. Indoor lighting prevents calibrated shade measurement. The gathered section does not establish its elastic mechanism. |
| Inferred for display | The front depiction and avatar fit follow the existing registered trouser silhouette. The photograph does not show the complete front. |
| Unknown | Brand, size, actual fit, fibre composition, fabric weight, stretch, front closure, front pockets and pleats. These remain unverified; no fabric-based seasonal exclusion is assigned. |

The owner attachment is identified by filename and SHA-256 in the intake. The original bedroom photograph is not included in the repository. Its SHA-256 is `a303368dbe021217c555ba197fff7bad97ce37afc7c07f91cf9b1316e51b7e08`.

## Registered rendering

The image generation source and prompt are retained under [provenance/ivory-trousers](../provenance/ivory-trousers/). [Registration evidence](../provenance/ivory-trousers/render-registration.json) records a **766 × 2054** generated source mapped into the existing approved **996 × 2748** trouser geometry. Registration samples generated cloth rows and leg spans, then copies every approved alpha value exactly. It does not modify an existing garment asset.

The final layer has alpha bounds **`[191, 1210, 806, 2515]`**, with right and bottom exclusive. The alpha channel SHA-256 is `4f8e3871f9d8f9a14cf1abaccd4723055bf4234f421180d0e22930ea43cd7d55`.

| Artifact | Dimensions | SHA-256 |
|---|---|---|
| [Registered PW003 layer](../assets/ivory-trousers/PW003-render-622b2fdb6a44ce71.png) | 996 × 2748 | `622b2fdb6a44ce716a67d677449d66f161a2fb7ccb884a2795d9f655cbfd16b7` |
| [Closet thumbnail](../ui/option-cards/c0e8ad8caa585cef188fa5629f4587a1a583500fd388fa8b862515aa17b22dec.png) | 192 × 224 | `c0e8ad8caa585cef188fa5629f4587a1a583500fd388fa8b862515aa17b22dec` |

The [native render report](../evidence/ivory-trousers/native/REPORT.json) tests the compiled runtime: 12 new-trouser cases, three unchanged historical full-frame controls, and six prohibited tied-linen cases. In the tested substitutions, the upper body, feet and full-frame alpha remain unchanged. Rendering covers blazer and shirt-only routes. These checks establish source registration and regression behavior; they do not establish the trousers' physical fit.

## Native matching

P08 uses the existing pair-scoring model with the new descriptors. Its foundation is explicitly **`new_foundation_estimate`**. No P07 scores or owner approvals are copied. The combined index preserves all **102 historical groups / 112,392 rows**, adds **14 cached P08 groups / 30,968 evaluated rows** for B01–B14, and lets the existing B15 extension compute its P08 group. Evaluated rows are not a count of eligible unique outfits.

These are actual outputs recorded by the [native matching gate](../evidence/ivory-trousers/matching-validation.json). Every row uses PW003 and no watch. Scores are model estimates on the existing ten-point scale.

| Mode | Blazer | Shirt | Tie | Shoes | Estimate |
|---|---|---|---|---|---|
| AUTO | B02 — midnight navy micro-check | DS035 — solid ivory / off-white | T032 — deep purple with navy, blue and ivory diagonal stripes | shoe-4 — dark-brown Derby | 9.5 |
| CLASSIC | B02 — midnight navy micro-check | DS011 — cream / light-grey geometric check | T028 — midnight-navy tonal paisley | shoe-4 — dark-brown Derby | 9.2 |
| HYBRID | B15 — light stone / warm-greige herringbone | DS019 — solid chestnut brown | No tie | shoe-15 — warm-brown suede penny loafer | 8.7 |
| MODERN | B10 — light camel / warm taupe-beige matte linen | DS019 — solid chestnut brown | No tie | shoe-15 — warm-brown suede penny loafer | 8.7 |

Three phone-size previews show actual native avatar compositions using the registered PW003 layer:

| AUTO | HYBRID | MODERN |
|---|---|---|
| ![AUTO native preview](../evidence/ivory-trousers/native/AUTO-B02-DS035-T032-shoe4-phone.png) | ![HYBRID native preview](../evidence/ivory-trousers/native/HYBRID-B15-DS019-NO_TIE-shoe15-phone.png) | ![MODERN native preview](../evidence/ivory-trousers/native/MODERN-B10-DS019-NO_TIE-shoe15-phone.png) |

## Identity, preservation and verification

PW003 is the **25th active separate trouser**. The original 24 source records, including PW002, remain unchanged. Its own history ID keeps new Favorites, wear events and rejections distinct from older trousers. The additive modules retain native B11 no-tie/shoe restrictions, the B01/B06/B10 no-tie rules, and existing work restrictions.

The [Chromium result](../evidence/ivory-trousers/browser/chromium/result.json) records **37 passing checks**, including all four styles across work, dinner and weekend, with 20 exact-PW003 results in each context. It also checks actual closet/card rendering, phone viewport layout, saved preference persistence, Favorites/wear/rejection persistence, and rejection after regeneration. The test uses a disposable synthetic profile and records zero provider calls. It is not physical-device or WebKit evidence.

## Local exploration and remote AI boundary

The [local reviewed-catalogue extension](../src/ivory-trousers-reviewed.js) adds PW003 under a new fingerprint while preserving the 205 prior catalogue and discovery records. Existing assessment bundles are verified against their retained source before unchanged outfits can be rebound. No historical assessment is inherited by PW003.

PW003 can be rendered in Explore and exported into a manual image-review request. Its status remains **unreviewed possibility / pending**, with zero new whole-outfit assessments or owner approvals. It does not enter approved reviewed ranking solely because native matching produces a score. The browser evidence verifies that the exported request references the exact PW003 asset.

This intake does not update or invoke the separate remote AI Five service/catalogue. Native matching, local exploration and preparing an assessment request do not demonstrate remote assessment support. No remote PW003 review or deployment is asserted by this record.
