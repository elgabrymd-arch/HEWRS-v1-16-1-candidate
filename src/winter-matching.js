/* Winter knitwear is an explicit no-tie request. Rank by styling preferences
 * within the registered wardrobe. Never assign legacy shirt, suit or owner
 * scores to a sweater. These functions do not read or write browser storage. */
(function (root) {
  'use strict';

  const freeze = x => {
    if (x && typeof x === 'object' && !Object.isFrozen(x)) {
      Object.values(x).forEach(freeze);
      Object.freeze(x);
    }
    return x;
  };

  // The first six follow the review ledger. The next five are photo-based
  // entries awaiting fit review. No invisible label or fibre is inferred.
  // Only SW002 has owner-confirmed fibre information. Its V1 fit is superseded.
  function knit(id, brand, color, neckline, surface, hash, material = null, details = {}) {
    const pattern = details.pattern || (id === 'SW005' ? 'Heather' : 'Solid');
    return {
      id, brand, color, neckline, material, category: 'sweater',
      name: [brand, color + ' ' + neckline.toLowerCase()].filter(Boolean).join(' · '),
      revision: ['SW002','SW009','SW010'].includes(id) ? 2 : 1, layerSha256: hash,
      fitApproved: ['SW001','SW002','SW003','SW004','SW006'].includes(id),
      canLayerShirt: ['SW001','SW002','SW005','SW009','SW010','SW011'].includes(id),
      canLayerBlazer: !['SW007','SW008'].includes(id),
      dna: {color, neckline, pattern, surface, sleeves: 'Long', material,
        brandNote: details.brandNote || null, styling: details.styling || null,
        compositionPercent: null, calibratedColor: false}
    };
  }
  const items = freeze([
    knit('SW001', 'Louis Vuitton', 'Dark navy / slate blue', 'Crewneck', 'Fine knit with a ribbed neckline',
      'ffbc22076f76e9b8de6bdef77ad825a3d806b783cf25b7ff1df3ebb4e3987a77'),
    knit('SW002', 'Brunello Cucinelli', 'Warm ivory / pale cream', 'Quarter-zip', 'Standing collar with a metal zip',
      '52f3805bd274f554109528e51a9adaa592f5751e471182c3e8b73219dd16f63f', 'Wool'),
    knit('SW003', null, 'Camel / caramel', 'Folded turtleneck', 'Smooth knit with a folded collar',
      'd7a27470f201ba1e83cc774fb710df3838d70e7f8626aa1dd2ba56a941d3ed70'),
    knit('SW004', 'Dior', 'Black', 'High neck', 'Fine knit with tonal shading',
      'cf0be2aa8fd463a9081870744cbd9ae3b121ba8f11034790227811ee6164d65f'),
    knit('SW005', '7 For All Mankind', 'Heather gray', 'Quarter-zip', 'Tonal marl with a metal zip and ribbed cuffs',
      'bcbbe6c8b9fdef3c5ed21d0b8a899274cfc3c884016d15730ca9fcbcf29afe41'),
    knit('SW006', 'Theory', 'Charcoal gray', 'Folded high neck', 'Fine knit with a subtle heather texture',
      '8ba18e157a79cb24580c17bf524ba244b00069ff9b0e109a3f6ef32f3a16aa28'),
    knit('SW007', 'Louis Vuitton', 'Oatmeal / ivory', 'Spread-collar quarter-zip',
      'Fold-over collar, gold-tone zip and a plain lower body', '1e0bb045381dc364238905170862ed4c6e1c1dd48c8b2e2c3e4068fcc703426e', null, {
        pattern:'Ivory LV and floral motifs across the yoke',
        brandNote:'Louis Vuitton · LV monogram and signed zip pull',
        styling:'Wear it alone with navy trousers and cognac loafers to keep the patterned yoke in view.'
      }),
    knit('SW008', 'Loro Piana', 'Ecru', 'Ribbed quarter-zip',
      'Chunky braided cables, a ribbed stand collar and a brown zip pull', '2189fd9f6dbaf39ea8f04151a9463e8682349202ca58504d290544bd38e5cda2', null, {
        pattern:'Wide outer cables and narrow center cables',
        brandNote:'Label appears to read Loro Piana • Made in Italy',
        styling:'Skip the blazer over the bulky cables. Pair charcoal trousers with brown suede loafers.'
      }),
    knit('SW009', 'Burberry', 'Warm ivory / light cream', 'Crewneck',
      'Smooth knit with a small square patch just above the wearer’s left hem', '6a585c73714e8e60f239e167187220774bed7b13083c96cc14f90490983aca4f', null, {
        pattern:'Solid ivory with a tan, black, white and red Burberry check patch',
        brandNote:'Burberry · confirmed by owner',
        styling:'Pair medium gray trousers with the solid chestnut blazer. Leave the sweater untucked to show the check patch.'
      }),
    knit('SW010', 'Louis Vuitton', 'Warm ivory / light oatmeal', 'Ribbed crewneck',
      'Small raised knit dots form the motifs. Dropped shoulders, ribbed neckband, cuffs and hem', 'c2f2cd79681d6e45ba27d7986280e17f214a467aef084feca5a331611fad7877', null, {
        pattern:'All-over raised tonal LV monogram, flowers and diamonds across the body and sleeves',
        brandNote:'Louis Vuitton Paris · neck label',
        styling:'Pair it with navy trousers and brown suede loafers. Skip the jacket to show the full monogram or layer with the solid chestnut blazer.'
      }),
    knit('SW011', 'Lucky Brand', 'Light heather gray / oatmeal', 'Shallow V-neck',
      'Fine heathered knit with ribbed raglan seams', '37b88e9c5f4eedd44166e8705314d4246c95e6457bf70e040664acf8391ded13', null, {
        pattern:'Heather',
        brandNote:'Lucky Brand neck label',
        styling:'Wear the V-neck over a white shirt with navy trousers, or alone with gray sneakers.'
      })
  ]);
  const get = id => items.find(x => x.id === id);
  const key = s => [s.sweaterId, s.blazerId || 'NONE', s.pantId, s.shirtId || 'NONE', s.state, s.shoeId].join('|');

  // Ordered palettes. P codes are current colour profiles. Exact physical IDs
  // remain distinct even when two items share pixels. Linen stays out of this
  // winter edit, and near-matching jacket/trouser shades are avoided below.
  const palettes = {
    SW001: {pants:['P01','P04','P07','P08'], jackets:['B15','B12','B07','B05','B09','B11','B03','B08']},
    SW002: {pants:['P06','P02','P05','P01'], jackets:['B04','B02','B12','B09','B11','B05','B03','B07','B14']},
    SW003: {pants:['P02','P06','P08','P01','P05'], jackets:['B02','B09','B04','B12','B11','B05','B14','B03']},
    SW004: {pants:['P01','P04','P08','P07','P02'], jackets:['B07','B15','B08','B13','B12','B09','B11']},
    SW005: {pants:['P06','P05','P08','P07'], jackets:['B04','B02','B12','B11','B14','B09','B05']},
    SW006: {pants:['P08','P07','P06','P05','P04'], jackets:['B12','B15','B11','B02','B04','B05','B08','B03','B07']},
    // Leave the monogram visible and the thick cable knit uncompressed.
    // Footwear lists break ties within a color family. Never bypass rotation.
    SW007: {pants:['P06','P02','P01','P05','P04'], jackets:[],
      footwear:['shoe-14','shoe-44','shoe-13','shoe-41','shoe-15','shoe-37']},
    SW008: {pants:['P02','P06','P01','P05','P07'], jackets:[],
      footwear:['shoe-15','shoe-37','shoe-8','shoe-41','shoe-11','shoe-28']},
    SW009: {pants:['P01','P02','P06','P05'], jackets:['B12','B14','B11','B09','B03','B04','B02'],
      footwear:['shoe-11','shoe-44','shoe-8','shoe-41','shoe-14','shoe-36']},
    SW010: {pants:['P06','P02','P05','P01','P04'], jackets:['B12','B14','B11','B07','B09','B03','B04','B02','B13'],
      footwear:['shoe-15','shoe-44','shoe-11','shoe-37','shoe-13','shoe-41','shoe-8']},
    SW011: {pants:['P06','P02','P05','P08','P07'], jackets:['B11','B09','B03','B02','B12','B04','B13','B14'],
      footwear:['shoe-9','shoe-42','shoe-8','shoe-41','shoe-15','shoe-32']}
  };
  const similar = {
    B02:['P06'], B04:['P06'], B07:['P01','P04'], B08:['P07','P08'],
    B09:['P02'], B14:['P05'], B15:['P07','P08']
  };
  const brownJackets = new Set(['B05','B11','B12']);
  const trouserNames = {
    P01:'Medium gray', P02:'Dark gray', P04:'Very light gray', P05:'Black',
    P06:'Navy', P07:'Stone', P08:'Ivory'
  };

  // Read the fully connected catalogue lazily, including the append-only
  // trouser and footwear overlays. No mapping for unresolved colour profiles.
  let choices;
  function options() {
    if (choices) return choices;
    const c = root.HEWRSApp.connection, b = c.blazerConnection, r = root.HEWRSWinterRenderer;
    const pants = c.trouserProfiles.boundIds.map(id => {
      const p = b.knownPant(id);
      return {id, name:p.label, historyId:p.historyId, profile:c.trouserProfiles.record(id).profile_id,
        shade:p.record.shade, colorway:p.colorway, chino:/chino/i.test(p.record.shade)};
    });
    const blazers = b.availableIds.filter(id => items.some(sw =>
      palettes[sw.id].jackets.includes(id) && r.supports(sw.id, id, null)
    )).map(id => {
      const blazer = b.knownBlazer(id);
      return {id, name:blazer.label.replace(/; passed$/, ''), historyId:blazer.historyId};
    });
    const shirts = c.catalogue.shirts.filter(s => s.id === 'shirt-DS001' &&
      items.some(sw => sw.canLayerShirt && r.supports(sw.id, null, 'DS001'))
    ).map(s => ({id:'DS001', name:s.name, historyId:s.id}));
    const shoes = c.catalogue.shoes.filter(s => !s.disabled && Object.hasOwn(c.shoeLayers, s.id) &&
      ['Loafers','Sneakers'].includes(s.subcategory)).map(s => ({
        id:s.id, name:s.name, color:s.color, subcategory:s.subcategory,
        family:root.HEWRSLegacyAccessories.shoeFamily(s)
      }));
    choices = freeze({pants, blazers, shirts, shoes});
    return choices;
  }

  // Apply the same recency bands and monthly exception limit to confirmed
  // records. An exact user lock exempts list capacity only. Never log a view.
  function rotation(q) {
    const policy = root.HEWRS_INPUTS.logicData.rotationPolicy;
    const last = new Map(), date = q.localDate, day = Date.parse(date);
    let incidents = 0;
    const month = String(date).slice(0,7);
    for (const h of q.history || []) {
      if (h?.confirmed !== true || !root.HEWRSLocalState.date(h.localDate) || h.localDate > date) continue;
      if (h.controlledRepetition === true && h.localDate.startsWith(month)) incidents++;
      const days = (day - Date.parse(h.localDate)) / 86400000;
      const s = h.selection || h.canonical_selection;
      const ids = s ? [s.sweaterId, s.blazerId, s.pantId, s.shirtId, s.shoeId] :
        Object.values(h.items || {}).map(item => typeof item === 'string' ? item : item?.id);
      for (const id of ids) if (id && (!last.has(id) || last.get(id) > days)) last.set(id, days);
    }
    return (sw, blazer, pant, shirt, shoe) => {
      if (!last.size) return {burden:0, recent:0};
      let burden = 0, recent = 0;
      for (const [role,item] of [['topwear',sw],['topwear',blazer],['pants',pant],['shirt',shirt],['shoes',shoe]]) {
        if (!item) continue;
        const days = last.get(item.id) ?? last.get(item.historyId);
        if (days <= 6) recent++;
        const band = policy.recencyBands.find(x => days <= x.maxDays);
        if (band) burden += band.weight * policy.categorySensitivity[role];
      }
      if (recent >= 2 || (recent && incidents >= policy.maxMonthlyRepeatIncidents)) return null;
      return {burden,recent};
    };
  }

  const any = value => value === undefined || value === '' || value === 'any' || value === 'ANY';
  const select = (list, value) => any(value) ? list : list.filter(o => (o?.id ?? null) === value);
  const occasions = ['work','dinner','weekend'];
  const styles = ['AUTO','CLASSIC','HYBRID','MODERN'];

  function explain(sw, pant, shirt, shoe, jacket) {
    const trousers = trouserNames[pant.profile] + ' trousers';
    const foundation = {
      SW001: 'Lighter trousers give the navy crewneck a clear contrast.',
      SW002: 'The darker trousers set off the warm ivory wool.',
      SW003: ['P08','P01'].includes(pant.profile)
        ? 'Light neutrals keep the focus on the camel collar.'
        : 'The dark trousers balance the warmth of the camel knit.',
      SW004: 'The lighter trouser shade defines the hem of the black knit.',
      SW005: ['P08','P07'].includes(pant.profile)
        ? 'Light trousers bring out the darker flecks in the gray knit.'
        : 'Dark trousers draw attention to the heather texture.',
      SW006: ['P05','P06'].includes(pant.profile)
        ? 'The folded charcoal collar adds texture to a dark palette.'
        : 'The pale trousers contrast with the deep charcoal knit.',
      SW007: trousers + ' keep the focus on the ivory monogram and gold-tone zip.',
      SW008: trousers + ' balance the thick cables. Leaving off the jacket gives the knit room.',
      SW009: trousers + ' set off the ivory knit and its small Burberry check patch.',
      SW010: jacket
        ? trousers + ' balance the raised LV monogram visible between the lapels.'
        : trousers + ' set off the tonal LV monogram across the body and sleeves.',
      SW011: ['P07','P08'].includes(pant.profile)
        ? trousers + ' echo the pale yarn in the heathered knit.'
        : trousers + ' give the pale V-neck a darker base.'
    };
    const finish = shoe.subcategory === 'Sneakers' ? 'Sneakers keep it casual.' : 'Loafers give it a tailored finish.';
    const layering = shirt ? 'The white collar frames the neckline.' :
      brownJackets.has(jacket?.id) ? 'The brown jacket adds warmth.' : finish;
    return foundation[sw.id] + ' ' + layering;
  }

  function generate(q = {}) {
    const occasion = String(q.occasion || 'work').toLowerCase();
    const style = String(q.style || 'AUTO').toUpperCase();
    const requiredFormality = q.requiredFormality ?? q.formality ?? 'any';
    if (!occasions.includes(occasion) || !styles.includes(style) ||
        !['any','open_collar_allowed'].includes(requiredFormality) ||
        q.suitId || q.tieId || q.watchId || (q.state && q.state !== 'NO_TIE')) return [];
    const policy = root.HEWRSOptionSetPolicy;
    const limit = Math.min(q.limit ?? policy.target, policy.target);
    if (!Number.isInteger(limit) || limit <= 0) return [];
    if (q.history?.length && !root.HEWRSLocalState.date(q.localDate)) return [];
    const o = options(), rankRotation = rotation(q), context = {occasion,requiredFormality};
    const now = select(items, q.sweaterId ?? undefined);
    const jackets = select([null,...o.blazers], q.blazerId);
    const shirts = select([null,...o.shirts], q.shirtId);
    const bottoms = select(o.pants, q.pantId ?? undefined);
    const footwear = select(o.shoes, q.shoeId ?? undefined);
    const anchors = new Set([q.sweaterId,q.blazerId,q.shirtId,q.pantId,q.shoeId]);
    const weekend = occasion === 'weekend', dinner = occasion === 'dinner', modern = style === 'MODERN';
    const dressy = new Set(root.HEWRSOutfitFeedback.ownerBatch().B11.allowed_shoe_ids);
    const candidates = [];
    for (const sw of now) {
      const palette = palettes[sw.id];
      for (const jacket of jackets) for (const shirt of shirts) {
        const blazerId = jacket?.id ?? null, shirtId = shirt?.id ?? null;
        if (jacket && (!sw.canLayerBlazer || !palette.jackets.includes(blazerId))) continue;
        if (shirt && !sw.canLayerShirt) continue;
        if (!root.HEWRSWinterRenderer.supports(sw.id, blazerId, shirtId)) continue;
        const jacketFirst = sw.id !== 'SW010' && (dinner || (!weekend && !modern));
        // Leave checked jackets out of automatic pairings with the patch
        // and monogram. Respect earlier favorites and explicit jacket locks.
        const quietPairing = sw.id === 'SW009' || sw.id === 'SW010';
        if (quietPairing && any(q.blazerId) && ['B02','B04','B13'].includes(blazerId)) continue;
        const collarFirst = sw.canLayerShirt && style === 'CLASSIC' && occasion === 'work';
        const layerRank = Number(!!jacket !== jacketFirst) + Number(!!shirt !== collarFirst);
        for (const pant of bottoms) {
          if (!palette.pants.includes(pant.profile) || similar[blazerId]?.includes(pant.profile)) continue;
          const warm = brownJackets.has(blazerId) || pant.chino ||
            ['SW002','SW003','SW007','SW008','SW009','SW010'].includes(sw.id);
          const dark = pant.profile === 'P05' || sw.id === 'SW004' || blazerId === 'B14';
          for (const shoe of footwear) {
            const sneaker = shoe.subcategory === 'Sneakers';
            if (style === 'CLASSIC' && sneaker) continue;
            if (shoe.family === 'brown' && dark || shoe.family === 'navy' && pant.profile === 'P05') continue;
            const s = {sweaterId:sw.id, blazerId, pantId:pant.id, shirtId, state:'NO_TIE',
              shoeId:shoe.id, watchId:null, style, occasion};
            if (!root.HEWRSOutfitFeedback.ownerRuleCheck(s,{context}).allowed) continue;
            if (q.environment && !root.HEWRSWeather.assess({topwear:jacket || sw, shirt, shoes:shoe},q.environment,context).eligible) continue;
            const rotation = rankRotation(sw,jacket,pant,shirt,shoe);
            if (!rotation) continue;
            s.controlledRepetition = rotation.recent > 0;
            s.key = key(s);
            if (q.allow && q.allow(s) !== true) continue;
            // Lexicographic styling priorities are local to this edit. No
            // compatibility score or fitted preference is asserted or saved.
            const sneakerFirst = modern || (style !== 'CLASSIC' && (weekend || (style === 'HYBRID' && !!jacket && !dinner)));
            const targetColor = sneaker ? (dark ? 'black' : sw.id === 'SW011' ? 'grey' : 'light')
              : (warm && !dark ? 'brown' : 'black');
            const finish = palette.footwear?.indexOf(shoe.id) ?? 0;
            // At dinner prefer the clean line of a high neck and a deeper
            // foundation. On workdays, prioritize dressier sneakers.
            const shoePattern = quietPairing && /check|monogram|damier|oblique|GG |CD diamond/i.test(shoe.name);
            const rank = [rotation.burden, Number(shoePattern),
              layerRank, Number(sneaker !== sneakerFirst),
              Number(dinner && sw.canLayerShirt), Number(dinner && !['P02','P05','P06'].includes(pant.profile)),
              Number(!weekend && sneaker && !dressy.has(shoe.id)),
              Number(weekend !== pant.chino), palette.pants.indexOf(pant.profile),
              palette.jackets.indexOf(blazerId), Number(shoe.family !== targetColor),
              finish < 0 ? palette.footwear.length : finish];
            candidates.push({s,rank,pant,shoe,jacket,shirt,sw});
          }
        }
      }
    }
    candidates.sort((a,b) => {
      for (let i=0; i<a.rank.length; i++) if (a.rank[i] !== b.rank[i]) return a.rank[i]-b.rank[i];
      return 0;
    });

    // Give each eligible sweater a turn before repeating. Physical locks only
    // exempt the corresponding garment. Shoe-only swaps are never new looks.
    const used = new Map(), clothing = new Set(), layers = new Set(), out = [];
    const count = id => used.get(id) || 0;
    const unlocked = any(q.sweaterId) || q.sweaterId === null;
    const passes = unlocked ? policy.itemLimit('SW001') : 1;
    for (let pass=0; pass<passes; pass++) {
      // Prefer a different way to wear the same knit before repeating a
      // silhouette. Retain the ranked alternatives if locks prevent variety.
      const round = [...layers];
      const layer = x => [x.sw.id, !!x.jacket, !!x.shirt].join('|');
      if (round.length) candidates.sort((a,b) => Number(round.includes(layer(a))) - Number(round.includes(layer(b))));
      for (const {s,pant,shoe,jacket,shirt,sw} of candidates) {
        if (!anchors.has(sw.id) && count(sw.id) > pass) continue;
        const ids = [sw.id, s.pantId, s.blazerId, s.shirtId, s.shoeId].filter(Boolean);
        if (ids.some(id => !anchors.has(id) && count(id) >= policy.itemLimit(id))) continue;
        const look = [sw.id,s.blazerId,pant.colorway,s.shirtId].join('|');
        if (clothing.has(look)) continue;
        clothing.add(look);
        layers.add(layer({sw,jacket,shirt}));
        for (const id of ids) used.set(id, count(id)+1);
        s.reason = explain(sw,pant,shirt,shoe,jacket);
        out.push(s);
        if (out.length >= limit) return out;
      }
    }
    return out;
  }

  function resolveSelection(s) {
    if (!s || !s.sweaterId || !s.pantId || !s.shoeId || s.state !== 'NO_TIE' ||
        (s.key != null && s.key !== key(s))) return null;
    const [row] = generate({sweaterId:s.sweaterId, blazerId:s.blazerId ?? null,
      pantId:s.pantId, shirtId:s.shirtId ?? null, shoeId:s.shoeId, watchId:s.watchId,
      suitId:s.suitId, tieId:s.tieId, requiredFormality:s.requiredFormality, style:s.style,
      occasion:s.occasion, limit:1});
    return row && row.key === key(s) ? row : null;
  }
  const isValid = s => Boolean(resolveSelection(s));

  root.HEWRSWinterMatching = Object.freeze({revision:'hewrs.winter.v1', items, get,
    get options() { return options(); }, key, generate, resolveSelection, isValid});
})(globalThis);
