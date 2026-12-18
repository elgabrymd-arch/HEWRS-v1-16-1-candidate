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
      canLayerShirt: ['SW001','SW002','SW005','SW009','SW010','SW011','SW014','SW015','SW016','SW017','SW019','SW020','SW021','SW023'].includes(id),
      canLayerBlazer: !['SW007','SW008','SW012','SW013','SW022'].includes(id),
      canLayerSuit: !['SW007','SW008','SW012','SW013','SW022'].includes(id),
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
      }),
    knit('SW012', "Lacoste", "Black", "Quarter-zip", "Green crocodile, dark zip and twin welt pockets", "1e995287da0117248a630ffdd3962860511852b800222b4a3b790422e921752a", null, {"pattern": "Solid", "brandNote": "Identified from the visible label or logo. Color estimated from photograph.", "styling": "Wear the sporty pocket knit on its own over lighter trousers or denim."}),
    knit('SW013', "Louis Vuitton", "Black", "Quarter-zip", "Raised Damier squares and LV zip pull", "41c9b50146da7c04aae154484e4c8bdd29e825fa731b440f5553d854776e788a", null, {"pattern": "Tonal checkerboard", "brandNote": "Identified from the visible label or logo. Color estimated from photograph.", "styling": "Leave the heavy check visible with plain trousers and simple shoes."}),
    knit('SW014', "BOSS", "Charcoal", "Crewneck", "Fine knit, tonal chest embroidery", "54847b7d592b637591ecd0f9fb55ca5939c44d167b66a6aef7f202651f1ccc5b", null, {"pattern": "Solid", "brandNote": "Identified from the visible label or logo. Color estimated from photograph.", "styling": "Light stone or pale gray gives the charcoal a clean contrast."}),
    knit('SW015', "BOSS", "Medium gray", "Shallow V-neck", "Light embroidered BOSS chest mark", "38bf8694a65ad71ee403779a15370e0e09d17464a894f980a8e64ef81593056d", null, {"pattern": "Heather", "brandNote": "Identified from the visible label or logo. Color estimated from photograph.", "styling": "Deep navy or black grounds the gray V-neck."}),
    knit('SW016', "Massimo Dutti", "Deep navy", "Quarter-zip", "Smooth knit with rectangular metal pull", "5090896e4c6f66a27ef2e0d8d9101f29bc830a8d9abb3cd059debf263ed90c17", null, {"pattern": "Solid", "brandNote": "Identified from the visible label or logo. Color estimated from photograph.", "styling": "Keep separation between navy and the trousers with gray or stone."}),
    knit('SW017', "Brunello Cucinelli", "Light baby blue", "Quarter-zip", "Ribbed stand collar and silver-tone pull", "5a21fb0cbbbbfc28aa653ed99c431d982320fbd8cce08bf105bf689047e8eb0c", null, {"pattern": "Fine knit", "brandNote": "Brand and light baby blue confirmed by owner.", "styling": "Dark, plain tailoring frames the pale blue collar."}),
    knit('SW018', "Gucci", "Black", "Crewneck", "Small raised checks and white GUCCI at the right hem in front view", "eb7d0f9c3112f4cd3bccd444a123eabd66353eb9996f0e2e5d5132d48796e609", null, {"pattern": "Tonal basket check", "brandNote": "Identified from the visible label or logo. Color estimated from photograph.", "styling": "Keep the surrounding cloth quiet so the small checks stand out."}),
    knit('SW019', null, "Burgundy", "Shallow V-neck", "Fine knit with a narrow ribbed V", "15b88c5bb2747552b45ff274bb3b8ee5dd65543b62faa31e06c64a624b26f9a1", null, {"pattern": "Solid", "brandNote": "Brand unclear. Label appears to indicate cashmere.", "styling": "Pair the wine tone with neutral gray or dark navy."}),
    knit('SW020', "Massimo Dutti", "Chocolate brown", "Quarter-zip", "Fine knit with metal tab zip", "50431a3d319496bb1fe151d0691915589d59b7b17efde46c3a1ecc3eff9b6e17", null, {"pattern": "Solid", "brandNote": "Identified from the visible label or logo. Color estimated from photograph.", "styling": "Stone and ivory lift the chocolate knit."}),
    knit('SW021', "BOSS", "Taupe brown", "Shallow V-neck", "Dark chest embroidery and woven side tab", "707cc0592d38e3337cf7dbb39059cd09bec470f8e7c73c0b390b2e01d6452082", null, {"pattern": "Heather", "brandNote": "Identified from the visible label or logo. Color estimated from photograph.", "styling": "Navy or charcoal sharpens the soft brown tone."}),
    knit('SW022', "Moncler", "Gray marl", "Crewneck", "Marl knit with black flap pocket and sleeve badge", "f7605a7acc6f62a146bad2295f17b56f5cbe72215b78a528757b3fb6b1012cfd", null, {"pattern": "Marl", "brandNote": "Identified from the visible label or logo. Color estimated from photograph.", "styling": "Keep the sleeve pocket exposed and the trousers plain."}),
    knit('SW023', "Louis Vuitton", "Charcoal gray", "Crewneck", "Light LV and flower motifs at both cuffs", "95b4846b608e00193ffbbb1291cdb1de694551aa003bccd5446bb73533c6ce53", null, {"pattern": "Monogram cuffs", "brandNote": "Identified from the visible label or logo. Color estimated from photograph.", "styling": "Plain trousers leave the pale cuff motifs as the only accent."})
  ]);
  const get = id => items.find(x => x.id === id);
  // Keep every historical separates key byte-identical. A suit is one physical
  // anchor and its trousers cannot be replaced by a separate pair.
  const key = s => [s.sweaterId, s.suitId || s.blazerId || 'NONE',
    s.suitId ? 'SUIT_TROUSERS' : s.pantId, s.shirtId || 'NONE', s.state, s.shoeId].join('|');
  const completeBase = s => s.suitId ? /^S\d{2}$/.test(s.suitId) && !s.blazerId && !s.pantId :
    !!s.pantId && (!s.blazerId || /^B\d{2}$/.test(s.blazerId));

  // Ordered palettes. P codes are current colour profiles. Exact physical IDs
  // remain distinct even when two items share pixels. Linen stays out of this
  // winter edit, and near-matching jacket/trouser shades are avoided below.
  const palettes = {
    SW012: {pants:['P01', 'P04', 'P07', 'P08', 'P02'], jackets:[]},
    SW013: {pants:['P04', 'P01', 'P08', 'P07', 'P02'], jackets:[]},
    SW014: {pants:['P04', 'P08', 'P07', 'P06', 'P01'], jackets:['B15', 'B12', 'B11', 'B02', 'B04', 'B05', 'B07']},
    SW015: {pants:['P06', 'P02', 'P05', 'P08', 'P07'], jackets:['B02', 'B04', 'B11', 'B12', 'B14', 'B09', 'B03']},
    SW016: {pants:['P01', 'P04', 'P07', 'P08', 'P02'], jackets:['B07', 'B15', 'B12', 'B11', 'B05', 'B09', 'B03']},
    SW017: {pants:['P06', 'P02', 'P05', 'P01', 'P07'], jackets:['B04', 'B02', 'B09', 'B11', 'B12', 'B05', 'B14']},
    SW018: {pants:['P01', 'P04', 'P08', 'P07', 'P02'], jackets:['B07', 'B15', 'B12', 'B11', 'B09']},
    SW019: {pants:['P02', 'P06', 'P01', 'P08', 'P07'], jackets:['B02', 'B04', 'B09', 'B07', 'B14', 'B11', 'B03']},
    SW020: {pants:['P08', 'P07', 'P06', 'P04', 'P01'], jackets:['B02', 'B04', 'B07', 'B15', 'B09', 'B03']},
    SW021: {pants:['P06', 'P02', 'P08', 'P04', 'P07'], jackets:['B02', 'B04', 'B09', 'B07', 'B14', 'B03']},
    SW022: {pants:['P06', 'P05', 'P08', 'P07', 'P02'], jackets:[]},
    SW023: {pants:['P08', 'P04', 'P07', 'P06', 'P01'], jackets:['B15', 'B12', 'B11', 'B02', 'B04', 'B05', 'B07']},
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
  // Styling order by the corrected V3 suit identities. Deep knits pair first
  // with lighter cloth. High necks can balance stronger checks and stripes.
  // Keep the zipped collars and raised motifs on quiet tailoring.
  const suitOrder = freeze({
    SW012: [],
    SW013: [],
    SW014: ['S10','S07','S11','S03','S14','S02','S04','S01','S05','S09','S12','S16','S17','S15'],
    SW015: ['S13','S01','S06','S14','S17','S04','S02','S07','S15','S08','S09','S18'],
    SW016: ['S10','S11','S03','S04','S07','S06','S02','S14','S05','S01','S08','S16'],
    SW017: ['S13','S06','S01','S14','S04','S07','S02','S10','S11'],
    SW018: ['S01','S14','S04','S13','S07','S06'],
    SW019: ['S13','S01','S06','S14','S17','S04','S02','S07','S15','S08','S09','S18'],
    SW020: ['S13','S06','S01','S14','S04','S07','S02','S10','S11'],
    SW021: ['S13','S17','S06','S14','S01','S04','S12','S09','S15','S05','S08','S02','S16','S18'],
    SW022: [],
    SW023: ['S10','S07','S11','S03','S14','S02','S04','S01','S05','S09','S12','S16','S17','S15'],
    SW001: ['S10','S11','S03','S04','S07','S06','S02','S14','S05','S01','S08','S16'],
    SW002: ['S13','S06','S01','S14','S04','S07','S02','S10','S11'],
    SW003: ['S13','S17','S06','S14','S01','S04','S12','S09','S15','S05','S08','S02','S16','S18'],
    SW004: ['S06','S11','S04','S14','S10','S13','S05','S03','S07','S08','S09','S16','S18','S12'],
    SW005: ['S13','S01','S14','S03','S07','S02','S06','S04'],
    SW006: ['S10','S07','S11','S03','S14','S02','S04','S01','S05','S09','S12','S16','S17','S15'],
    SW007: [], SW008: [],
    SW009: ['S13','S01','S06','S14','S04','S02','S07','S11','S10'],
    SW010: ['S01','S14','S04','S13','S07','S06'],
    SW011: ['S13','S01','S06','S14','S17','S04','S02','S07','S15','S08','S09','S18']
  });
  const similar = {
    B02:['P06'], B04:['P06'], B07:['P01','P04'], B08:['P07','P08'],
    B09:['P02'], B14:['P05'], B15:['P07','P08']
  };
  const brownJackets = new Set(['B05','B11','B12']);
  const trouserNames = {
    P01:'Medium gray', P02:'Dark gray', P04:'Very light gray', P05:'Black',
    P06:'Navy', P07:'Stone', P08:'Ivory'
  };
  // The jeans collection also contains drawstring and utility pants. Rank
  // each pair by its own shade and details without assuming a fabric blend.
  // The more casual finishes move down the list at work and at dinner.
  const jeans = {
    PJ001:{warm:true, note:'The dark olive jeans add an earthy tone beneath the knit.'},
    PJ002:{warm:true, note:'The apricot tan jeans add a soft orange tone.'},
    PJ003:{relaxed:true, note:'Wear the knit untucked over the drawstring waist.'},
    PJ004:{note:'The ivory jeans keep the lower half light.'},
    PJ005:{warm:true, relaxed:true, note:'The khaki utility pockets give the knit a relaxed finish.'},
    PJ006:{warm:true, relaxed:true, note:'The diamond stitching adds texture below the knit.'},
    PJ007:{relaxed:true, note:'The washed gray jeans add texture without a strong pattern.'},
    PJ008:{relaxed:true, note:'Warm stitching stands out against the faded blue-gray wash.'},
    PJ009:{note:'The charcoal jeans keep the lower half dark and understated.'}
  };
  // Preferred contrasts first. All nine can be selected explicitly with
  // each knit. A blazer still has to clear its own foundation minimum.
  const jeansOrder = {
    SW012: ['PJ007','PJ004','PJ009','PJ006','PJ008','PJ003','PJ002','PJ001','PJ005'],
    SW013: ['PJ004','PJ002','PJ008','PJ005','PJ006','PJ007','PJ001','PJ003','PJ009'],
    SW014: ['PJ004','PJ002','PJ008','PJ005','PJ006','PJ007','PJ001','PJ003','PJ009'],
    SW015: ['PJ001','PJ009','PJ008','PJ005','PJ003','PJ002','PJ007','PJ004','PJ006'],
    SW016: ['PJ004','PJ002','PJ007','PJ005','PJ006','PJ003','PJ001','PJ008','PJ009'],
    SW017: ['PJ009','PJ001','PJ008','PJ007','PJ003','PJ005','PJ006','PJ002','PJ004'],
    SW018: ['PJ009','PJ001','PJ007','PJ008','PJ003','PJ005','PJ002','PJ004','PJ006'],
    SW019: ['PJ001','PJ009','PJ008','PJ005','PJ003','PJ002','PJ007','PJ004','PJ006'],
    SW020: ['PJ009','PJ001','PJ008','PJ007','PJ003','PJ005','PJ006','PJ002','PJ004'],
    SW021: ['PJ009','PJ008','PJ004','PJ007','PJ001','PJ003','PJ006','PJ005','PJ002'],
    SW022: ['PJ009','PJ001','PJ008','PJ004','PJ002','PJ005','PJ003','PJ006','PJ007'],
    SW023: ['PJ004','PJ002','PJ008','PJ005','PJ006','PJ007','PJ001','PJ003','PJ009'],
    SW001:['PJ004','PJ002','PJ007','PJ005','PJ006','PJ003','PJ001','PJ008','PJ009'],
    SW002:['PJ009','PJ001','PJ008','PJ007','PJ003','PJ005','PJ006','PJ002','PJ004'],
    SW003:['PJ009','PJ008','PJ004','PJ007','PJ001','PJ003','PJ006','PJ005','PJ002'],
    SW004:['PJ007','PJ004','PJ009','PJ006','PJ008','PJ003','PJ002','PJ001','PJ005'],
    SW005:['PJ009','PJ001','PJ008','PJ004','PJ002','PJ005','PJ003','PJ006','PJ007'],
    SW006:['PJ004','PJ002','PJ008','PJ005','PJ006','PJ007','PJ001','PJ003','PJ009'],
    SW007:['PJ001','PJ009','PJ008','PJ007','PJ003','PJ005','PJ002','PJ004','PJ006'],
    SW008:['PJ009','PJ001','PJ007','PJ008','PJ003','PJ005','PJ002','PJ004','PJ006'],
    SW009:['PJ009','PJ008','PJ001','PJ007','PJ005','PJ003','PJ002','PJ004','PJ006'],
    SW010:['PJ009','PJ001','PJ007','PJ008','PJ003','PJ005','PJ002','PJ004','PJ006'],
    SW011:['PJ001','PJ009','PJ008','PJ005','PJ003','PJ002','PJ007','PJ004','PJ006']
  };

  // Insert light, muted orange denim according to the knit colour. Preserve
  // the relative order of the other pairs and every exact selection.
  function jeansRank(sw,pant) {
    const order = jeansOrder[sw.id];
    if (!pant.apricot) return order.indexOf(pant.id);
    const colour = sw.dna.color;
    if (/navy|slate blue/i.test(colour)) return 0;
    if (/charcoal|black/i.test(colour)) return 1;
    if (/heather gray/i.test(colour)) return 2;
    if (/camel|caramel/i.test(colour)) return order.length-1;
    return 4;
  }

  // Read the fully connected catalogue lazily, including the append-only
  // trouser and footwear overlays. No mapping for unresolved colour profiles.
  let choices;
  // Read the registered blazer/pant matrix, including the B15 and PW003
  // extensions. The existing foundation minimum is a gate, never a knit score.
  function foundation(c, id, profiles) {
    const matrix = root.HEWRS_INPUTS.logicData.blazerPant;
    const top = c.engine.get(id), spec = c.engine.spec;
    return Array.from(profiles).filter(profile => {
      if (similar[id]?.includes(profile)) return false;
      const row = matrix.find(x => x.blazer_id === id && x.pant_profile_id === profile) ||
        root.HEWRSAdditionalBlazers.foundation(top,c.engine.get(profile),spec);
      return Number.isFinite(row?.score) && row.score >= spec.new_choices.blazer_foundation_minimum;
    });
  }
  function jacketOptions(id) {
    const {blazers,suits} = options();
    return id ? [...blazers.filter(b => palettes[id].jackets.includes(b.id)),
      ...suits.filter(s => suitOrder[id].includes(s.id))] : [...blazers,...suits];
  }
  function options() {
    if (choices) return choices;
    const c = root.HEWRSApp.connection, b = c.blazerConnection, r = root.HEWRSWinterRenderer;
    const pants = c.trouserProfiles.boundIds.map(id => {
      const p = b.knownPant(id), dna = p.record.dna;
      return {id, name:p.label, historyId:p.historyId, profile:c.trouserProfiles.record(id).profile_id,
        shade:p.record.shade, colorway:p.colorway, chino:/chino/i.test(p.record.shade),
        apricot:!!(Object.hasOwn(jeans,id) && dna?.color_family==='orange' &&
          dna.temperature==='warm' && dna.value==='light' && dna.saturation==='muted'),
        jeans:Object.hasOwn(jeans,id)};
    });
    const profiles = new Set(pants.map(p => p.profile));
    const suits = c.suitSources.ids.filter(id => c.assemblies.supported(id) &&
      items.some(sw => suitOrder[sw.id].includes(id) && r.supports(sw.id,null,null,id))
    ).map(id => {
      const historyId = c.aliases.get(id), item = c.catalogue.suits.find(x => x.id === historyId);
      const photo = root.HEWRS_ISSUE22_PICKER_IMAGES?.items[id] || root.HEWRS_SUIT_PICKER_IMAGES.items[id];
      const feature = c.engine.get(id);
      if (!item || photo?.history_id !== historyId || !feature) throw Error('Unverified suit ' + id);
      return {id, historyId, kind:'suit', name:[item.brand,photo.label].filter(Boolean).join(' · '),
        photo:photo.src, family:feature.primary.family, quiet:feature.pattern.quiet,
        _weatherText:feature.source_wording?.texture};
    });
    const blazers = b.availableIds.filter(id => items.some(sw =>
      palettes[sw.id].jackets.includes(id) && r.supports(sw.id, id, null)
    )).map(id => {
      const blazer = b.knownBlazer(id);
      return {id, name:blazer.label.replace(/; passed$/, ''), historyId:blazer.historyId,
        kind:'blazer', profiles:foundation(c,id,profiles)};
    });
    const shirts = c.catalogue.shirts.filter(s => s.id === 'shirt-DS001' &&
      items.some(sw => sw.canLayerShirt && r.supports(sw.id, null, 'DS001'))
    ).map(s => ({id:'DS001', name:s.name, historyId:s.id}));
    const shoes = c.catalogue.shoes.filter(s => !s.disabled && Object.hasOwn(c.shoeLayers, s.id) &&
      ['Dress Shoes','Loafers','Sneakers','Drivers'].includes(s.subcategory)).map(s => ({
        id:s.id, name:s.name, color:s.color, subcategory:s.subcategory,
        family:root.HEWRSLegacyAccessories.shoeFamily(s)
      }));
    choices = freeze({pants, blazers, suits, shirts, shoes});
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
      const ids = s ? [s.sweaterId, s.suitId, s.blazerId, s.pantId, s.shirtId, s.shoeId] :
        Object.values(h.items || {}).map(item => typeof item === 'string' ? item : item?.id);
      for (const id of ids) if (id && (!last.has(id) || last.get(id) > days)) last.set(id, days);
    }
    return (sw, blazer, pant, shirt, shoe) => {
      if (!last.size) return {burden:0, recent:0};
      let burden = 0, recent = 0;
      for (const [role,item] of [['topwear',sw],['topwear',blazer],['pants',pant],['shirt',shirt],['shoes',shoe]]) {
        if (!item) continue;
        const days = Math.min(last.get(item.id) ?? Infinity, last.get(item.historyId) ?? Infinity);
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
    const finish = {
      'Dress Shoes': 'Dress shoes echo the tailoring.',
      Loafers: 'Loafers give the knit a polished finish.',
      Drivers: 'Drivers keep the weekend look relaxed.',
      Sneakers: jacket ? 'Sneakers soften the tailoring.' : 'Sneakers keep it casual.'
    }[shoe.subcategory];
    if (jacket?.kind === 'suit') {
      const contrast = {
        SW001:'The navy crewneck gives the lapels a dark, plain backdrop.',
        SW002:'The ivory zip collar stands out against the quiet weave.',
        SW003:'The warm camel collar draws the eye up to the face.',
        SW004:'The black high neck creates a clean line between the lapels.',
        SW005:'The quiet suit lets the heathered knit and zipper stand out.',
        SW006:'The folded charcoal collar adds depth at the neckline.',
        SW009:'The ivory crewneck keeps the front of the suit simple.',
        SW010:'Subtle tailoring keeps the tonal monogram visible between the lapels.',
        SW011:'The shallow V follows the line of the lapels.'
      };
      return (contrast[sw.id] || sw.dna.styling) + (shirt ? ' The white collar frames the knit. ' : ' ') + finish;
    }
    if (pant.apricot && /navy|slate blue|charcoal|black/i.test(sw.color)) {
      return 'The dark knit contrasts with the light orange undertone of the apricot tan jeans. ' + finish;
    }
    if (pant.jeans) return jeans[pant.id].note + ' ' + finish;
    const trousers = trouserNames[pant.profile] + ' trousers';
    const foundation = {
      SW001: 'Lighter trousers give the navy crewneck a clear contrast.',
      SW002: 'The darker trousers set off the warm ivory wool.',
      SW003: ['P08','P01'].includes(pant.profile)
        ? 'Light neutrals keep the focus on the camel collar.'
        : 'The dark trousers balance the warmth of the camel knit.',
      SW004: 'The neutral trousers frame the black high neck.',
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
    const layering = shirt ? 'The white collar frames the neckline.' :
      brownJackets.has(jacket?.id) ? 'The brown jacket adds warmth.' : finish;
    return (foundation[sw.id] || sw.dna.styling) + ' ' + layering;
  }

  // The knit itself is a deliberate no-tie choice. A crewneck is not a
  // dress shirt, so do not ask the legacy shirt/tie scorer to classify it.
  function layerOrder(sw, occasion, style) {
    const neck = !sw.canLayerShirt;
    if (!sw.canLayerBlazer || sw.id === 'SW010' || occasion === 'weekend')
      return ['solo','blazer','suit'];
    if (style === 'CLASSIC' || (neck && style !== 'HYBRID') ||
        (occasion === 'dinner' && !['SW002','SW005'].includes(sw.id)))
      return ['suit','blazer','solo'];
    if (style === 'MODERN' && occasion === 'work') return ['blazer','solo','suit'];
    return ['blazer','suit','solo'];
  }

  // Low-profile pairs for a full suit. This is a knit styling choice, separate
  // from B11's explicit owner list. Other sneakers remain available on separates.
  const suitSneakers = new Set(['shoe-32','shoe-34','shoe-36','shoe-37','shoe-41','shoe-42','shoe-43','shoe-44','shoe-50']);
  const motif = /check|monogram|damier|oblique|GG |CD diamond/i;
  function footwearOrder(style, occasion, kind, sw) {
    const sneaker = 'Sneakers', dress = 'Dress Shoes', loafer = 'Loafers';
    if (style === 'CLASSIC') {
      const polished = kind === 'suit' || (occasion === 'dinner' && kind === 'blazer' && !sw.canLayerShirt);
      return polished ? [dress,loafer] : [loafer,dress];
    }
    if (style === 'MODERN') return [sneaker,loafer,'Drivers',dress];
    if (kind === 'solo' && occasion === 'weekend') {
      if (style === 'HYBRID') return [loafer,'Drivers',sneaker];
      if (['SW002','SW005','SW011'].includes(sw.id)) return [sneaker,loafer,'Drivers'];
      if (['SW003','SW007','SW008','SW010'].includes(sw.id)) return [loafer,'Drivers',sneaker];
      return ['Drivers',sneaker,loafer];
    }
    if (style === 'HYBRID') {
      return kind === 'blazer' && occasion !== 'dinner' ?
        [sneaker,loafer,dress] : [loafer,sneaker,dress];
    }
    if (kind === 'suit') return [dress,loafer,sneaker];
    if (occasion === 'weekend' || (occasion === 'work' && ['SW001','SW005','SW011'].includes(sw.id)))
      return [sneaker,loafer,dress];
    return [loafer,dress,sneaker];
  }
  function compare(a,b) {
    for (let i=0; i<a.rank.length; i++) if (a.rank[i] !== b.rank[i]) return a.rank[i]-b.rank[i];
    return 0;
  }
  // Home can choose a standalone knit or an eligible blazer when topwear
  // is unlocked. The dedicated Sweaters picker keeps its full layer menu.
  const excludedBlazers = new Set(['B01','B06','B08','B10']);
  function generateForBlazer(q = {}) {
    return q.blazerId === undefined ? [] : generateForHome(q);
  }
  function generateForHome(q = {}) {
    if (q.blazerId !== undefined && !/^B\d{2}$/.test(q.blazerId)) return [];
    const cold = q.below50 === true;
    if (!cold && !any(q.pantType) && q.pantType !== 'jeans') return [];
    return build({...q, pantType:cold ? q.pantType : 'jeans',
      limit:q.limit ?? (cold ? 6 : 4)}, true);
  }
  function generate(q = {}) { return build(q, false); }
  function build(q, home) {
    const occasion = String(q.occasion || 'work').toLowerCase();
    const style = String(q.style || 'AUTO').toUpperCase();
    const requiredFormality = q.requiredFormality ?? q.formality ?? 'any';
    // The explicit Work shortcut must stay shirtless and sneaker-free even
    // after a filter change, a hidden outfit or a fresh pass through ranking.
    const workSweaters = q.workSweaters === true;
    if (workSweaters && (occasion !== 'work' || q.shirtFamily || (q.shirtId && !any(q.shirtId)))) return [];
    if (q.shirtFamily && (q.shirtFamily !== 'white' || q.shirtId !== 'DS001')) return [];
    if (!occasions.includes(occasion) || !styles.includes(style) ||
        !['any','open_collar_allowed','suit_required'].includes(requiredFormality) ||
        q.tieId || q.watchId || (q.state && q.state !== 'NO_TIE')) return [];
    const policy = root.HEWRSOptionSetPolicy;
    const limit = Math.min(q.limit ?? policy.target, policy.target);
    if (!Number.isInteger(limit) || limit <= 0) return [];
    if (q.history?.length && !root.HEWRSLocalState.date(q.localDate)) return [];
    const o = options(), rankRotation = rotation(q), context = {occasion,requiredFormality};
    const now = select(items, q.sweaterId ?? undefined);
    const lock = id => id != null && !any(id);
    const suitLock = lock(q.suitId), blazerLock = lock(q.blazerId);
    const shirts = workSweaters ? [null] : select([null,...o.shirts], q.shirtId);
    const trousersOnly = home && q.pantType === 'trousers';
    if (!any(q.pantType) && q.pantType !== 'jeans' && !trousersOnly) return [];
    const jeansOnly = q.pantType === 'jeans';
    const bottoms = select(o.pants, q.pantId ?? undefined).filter(p =>
      (!jeansOnly || p.jeans) && (!trousersOnly || !p.jeans));
    const footwear = select(o.shoes, q.shoeId ?? undefined).filter(x =>
      (!workSweaters || x.subcategory !== 'Sneakers') && (any(q.shoeType) || x.subcategory === q.shoeType));
    const anchors = new Set([q.sweaterId,q.suitId,q.blazerId,q.pantId,q.shoeId]);
    if (!q.shirtFamily) anchors.add(q.shirtId);
    const weekend = occasion === 'weekend', dinner = occasion === 'dinner';
    const dressy = new Set(root.HEWRSOutfitFeedback.ownerBatch().B11.allowed_shoe_ids);
    const candidates = [], weather = new Map();
    const jackets = [null,...o.blazers,...o.suits].filter(j => {
      const kind = j?.kind || 'solo';
      if (home && (kind === 'suit' || excludedBlazers.has(j?.id))) return false;
      if (!any(q.jacketType) && q.jacketType !== kind) return false;
      if (requiredFormality === 'suit_required' && kind !== 'suit') return false;
      if (suitLock && j?.id !== q.suitId || blazerLock && j?.id !== q.blazerId) return false;
      if (!suitLock && q.blazerId === null && j) return false;
      return kind !== 'suit' || (!lock(q.pantId) && !jeansOnly);
    });
    if (!jackets.length || !footwear.length || !shirts.length) return [];
    for (const sw of now) {
      const palette = palettes[sw.id], layers = layerOrder(sw,occasion,style);
      const quietPairing = ['SW009','SW010','SW018','SW023'].includes(sw.id);
      const collarFirst = sw.canLayerShirt && style === 'CLASSIC' && occasion === 'work';
      for (const jacket of jackets) for (const shirt of shirts) {
        const kind = jacket?.kind || 'solo', suit = kind === 'suit';
        const blazerId = kind === 'blazer' ? jacket.id : null;
        const suitId = suit ? jacket.id : null, shirtId = shirt?.id ?? null;
        const order = suit ? suitOrder[sw.id] : palette.jackets;
        if (jacket && !order.includes(jacket.id)) continue;
        if (shirt && !sw.canLayerShirt) continue;
        if (!root.HEWRSWinterRenderer.supports(sw.id, blazerId, shirtId, suitId)) continue;
        if (quietPairing && !blazerLock && ['B02','B04','B13'].includes(blazerId)) continue;
        if (suit && quietPairing && !jacket.quiet) continue;
        const footwearPreference = footwearOrder(style,occasion,kind,sw);
        for (const pant of suit ? [null] : bottoms) {
          const profile = pant?.profile;
          const pair = pant?.jeans ? jeans[pant.id] : null;
          const pantRank = suit ? 0 : pair ? jeansRank(sw,pant) : palette.pants.indexOf(profile);
          if (pantRank < 0 || (blazerId && !jacket.profiles.includes(profile))) continue;
          const casual = pant?.chino || !!(pair && (weekend || pair.relaxed));
          const evening = ['P02','P05','P06'].includes(profile) || pant?.id === 'PJ009' || pant?.id === 'PJ001';
          const warm = brownJackets.has(blazerId) || pant?.chino || pair?.warm || jacket?.family === 'brown' ||
            ['SW002','SW003','SW007','SW008','SW009','SW010','SW019','SW020','SW021'].includes(sw.id);
          const dark = profile === 'P05' || sw.id === 'SW004' || blazerId === 'B14' || jacket?.family === 'black';
          for (const shoe of footwear) {
            const sneaker = shoe.subcategory === 'Sneakers';
            const shoeRank = footwearPreference.indexOf(shoe.subcategory);
            if (shoeRank < 0) continue;
            if (shoe.subcategory === 'Dress Shoes' && (!jacket || pant?.chino || pair)) continue;
            if (shoe.subcategory === 'Drivers' && (!weekend || jacket)) continue;
            if (suit && sneaker && !suitSneakers.has(shoe.id)) continue;
            if (shoe.family === 'brown' && dark || shoe.family === 'navy' &&
                (profile === 'P05' || jacket?.family === 'black')) continue;
            const s = {sweaterId:sw.id, suitId, blazerId, pantId:pant?.id ?? null, shirtId,
              state:'NO_TIE', shoeId:shoe.id, watchId:null, style, occasion};
            if (!root.HEWRSOutfitFeedback.ownerRuleCheck(s,{context}).allowed) continue;
            if (q.environment) {
              const k = [jacket?.id || sw.id,shirtId,shoe.id].join('|');
              if (!weather.has(k)) weather.set(k,root.HEWRSWeather.assess(
                {topwear:jacket || sw, shirt, shoes:shoe},q.environment,context).eligible);
              if (!weather.get(k)) continue;
            }
            const rotation = rankRotation(sw,jacket,pant,shirt,shoe);
            if (!rotation) continue;
            s.controlledRepetition = rotation.recent > 0;
            s.key = key(s);
            if (q.allow && q.allow(s) !== true) continue;
            const targetColor = sneaker ? (dark ? 'black' : sw.id === 'SW011' ? 'grey' : 'light')
              : (warm && !dark ? 'brown' : 'black');
            const finish = palette.footwear?.indexOf(shoe.id) ?? 0;
            const shoePattern = (quietPairing || sw.id === 'SW007' || suit && !jacket.quiet) && motif.test(shoe.name);
            const rank = [rotation.burden, layers.indexOf(kind), Number(!!shirt !== collarFirst),
              Number(!weekend && !!pair?.relaxed),
              Number(shoePattern), shoeRank, Number(dinner && sw.canLayerShirt),
              Number(dinner && !suit && !evening),
              Number(!weekend && sneaker && !suit && !dressy.has(shoe.id)),
              Number(!!pant && weekend !== casual), pantRank,
              jacket ? order.indexOf(jacket.id) : 0, Number(shoe.family !== targetColor),
              finish < 0 ? palette.footwear.length : finish];
            candidates.push({s,rank,pant,shoe,jacket,shirt,sw,kind});
          }
        }
      }
    }
    candidates.sort(compare);

    // One turn for each eligible knit before a second. With a locked knit,
    // interleave its ranked suit, blazer and solo looks. Category filters do
    // not remove item caps. Identical trousers cannot pad the list either.
    const used = new Map(), clothing = new Set(), layers = new Map(), out = [];
    const count = id => used.get(id) || 0;
    const single = lock(q.sweaterId);
    // The same Work cap applies across the conventional and sweater rows.
    const sneakers = policy.sneakerBudget(occasion,style,home ? q.usedIds : []);
    function add({s,pant,shoe,jacket,shirt,sw,kind}) {
      if (!sneakers.canUse(shoe.id)) return false;
      const ids = [sw.id, s.suitId, s.pantId, s.blazerId, s.shirtId, s.shoeId].filter(Boolean);
      if (ids.some(id => !anchors.has(id) && count(id) >= policy.itemLimit(id))) return false;
      const look = [sw.id,s.suitId || s.blazerId,pant?.colorway,s.shirtId].join('|');
      if (clothing.has(look)) return false;
      clothing.add(look);
      sneakers.count(shoe.id);
      layers.set(sw.id,kind);
      for (const id of ids) used.set(id, count(id)+1);
      s.reason = explain(sw,pant,shirt,shoe,jacket);
      out.push(s);
      return true;
    }
    if (home) {
      // Count the other displayed options against the same physical item
      // caps. Exact selections are exempt, whereas colour families are not.
      for (const id of q.usedIds || []) used.set(id,count(id)+1);
      // Alternate denim and regular trousers in the cold. Within each pool,
      // prefer a new knit before repeating one. An empty pool (including an
      // exact trouser lock) leaves all remaining slots for the other pool.
      const denim = candidates.filter(x => x.pant.jeans);
      const trousers = candidates.filter(x => !x.pant.jeans);
      // Vary the layer independently for each kind of bottom. A locked
      // blazer or a depleted pool still uses every remaining valid match.
      const lastLayer = new Map();
      function take(rows) {
        for (let pass=0; pass<(single ? 1 : policy.itemLimit('SW001')); pass++) {
          const previous = lastLayer.get(rows);
          for (const vary of previous && !blazerLock ? [true,false] : [false]) {
            for (const x of rows) {
              if (vary && x.kind === previous || !single && count(x.sw.id) !== pass) continue;
              if (add(x)) { lastLayer.set(rows,x.kind); return true; }
            }
          }
        }
        return false;
      }
      while (out.length < limit) {
        const [first,second] = out.length % 2 ? [trousers,denim] : [denim,trousers];
        if (!take(first) && !take(second)) break;
      }
    } else if (single) {
      const groups = new Map();
      for (const x of candidates) {
        if (!groups.has(x.kind)) groups.set(x.kind,[]);
        groups.get(x.kind).push(x);
      }
      const streams = [...groups.values()].map(rows => rows.values());
      while (streams.length && out.length < limit) {
        for (const stream of [...streams]) {
          let next;
          do { next = stream.next(); } while (!next.done && !add(next.value));
          if (next.done) streams.splice(streams.indexOf(stream),1);
          if (out.length === limit) break;
        }
      }
    } else {
      // A full first rotation now exceeds a page. Keep a range of layers
      // even when the first-ranked choice for most knits is a suit.
      if (limit >= 3 && now.length > policy.target) {
        for (const kind of new Set(candidates.map(x=>x.kind))) {
          candidates.some(x=>x.kind===kind && !count(x.sw.id) && add(x));
        }
      }
      for (let pass=0; pass<policy.itemLimit('SW001'); pass++) {
        for (const repeat of pass ? [false,true] : [false]) {
          for (const x of candidates) {
            if (count(x.sw.id) > pass || !repeat && layers.get(x.sw.id) === x.kind) continue;
            if (add(x) && out.length === limit) return out;
          }
        }
      }
    }
    return out;
  }

  function resolveSelection(s) {
    if (!s || !s.sweaterId || !completeBase(s) || !s.shoeId || s.state !== 'NO_TIE' ||
        (s.key != null && s.key !== key(s))) return null;
    const [row] = generate({sweaterId:s.sweaterId, blazerId:s.blazerId ?? null,
      pantId:s.pantId, shirtId:s.shirtId ?? null, shoeId:s.shoeId, watchId:s.watchId,
      suitId:s.suitId, tieId:s.tieId, requiredFormality:s.requiredFormality, style:s.style,
      occasion:s.occasion, limit:1});
    return row && row.key === key(s) ? row : null;
  }
  const isValid = s => Boolean(resolveSelection(s));

  root.HEWRSWinterMatching = Object.freeze({revision:'hewrs.winter.v2', items, get,
    get options() { return options(); }, key, jacketOptions, completeBase, generate, generateForBlazer, generateForHome,
    resolveSelection, isValid});
})(globalThis);
