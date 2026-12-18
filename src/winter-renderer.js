/* Native winter wardrobe. The garment PNGs contain no model or backdrop.
 * Each source is loaded only when selected. Keep the previous frame until
 * all its replacements have loaded and passed their registration checks.
 */
(function(root) {
  'use strict';
  const W = 996, H = 2748;
  const need = (value, message) => { if (!value) throw Error('Winter wardrobe • ' + message); };
  const asset = (file, sha256, width, height) => Object.freeze({
    url: 'assets/winter/' + file + '.png', sha256, width, height,
    rect: Object.freeze([0, 0, width, height])
  });
  const sweater = (id, full, small) => Object.freeze({
    id, ...asset(id, full, W, H), thumbnail: asset(id + '-thumb', small, 204, 252)
  });
  const layers = Object.freeze({
    SW001: sweater('SW001', 'ffbc22076f76e9b8de6bdef77ad825a3d806b783cf25b7ff1df3ebb4e3987a77',
      '0b51294b2eed87c57d37629edfb673841c409942bc2e818f9e2b1d6b365e65fe'),
    SW002: sweater('SW002', '52f3805bd274f554109528e51a9adaa592f5751e471182c3e8b73219dd16f63f',
      'aea88cd6f714d5d45954f32913d0ac830f19bb9c7575adec1b6d13b67b66f076'),
    SW003: sweater('SW003', 'd7a27470f201ba1e83cc774fb710df3838d70e7f8626aa1dd2ba56a941d3ed70',
      'e9595c3c8450a6b966f34c524e9508e48af70b5162d8ffe9946e1a04b9b9df5c'),
    SW004: sweater('SW004', 'cf0be2aa8fd463a9081870744cbd9ae3b121ba8f11034790227811ee6164d65f',
      'bfff1249e9bc05e81c8fa3ac61856aa1b977c53c66bf76fa76c7581268bcc2ed'),
    SW005: sweater('SW005', 'bcbbe6c8b9fdef3c5ed21d0b8a899274cfc3c884016d15730ca9fcbcf29afe41',
      '6353c2423ebcc318bf0783421195288b9529e0f30c757e0d97d3f0be4c829dfc'),
    SW006: sweater('SW006', '8ba18e157a79cb24580c17bf524ba244b00069ff9b0e109a3f6ef32f3a16aa28',
      '5bda613bbb4fcd346bf7ddf8217207339df816048172a3c0ec69b574ae23d102'),
    SW007: sweater('SW007', '1e0bb045381dc364238905170862ed4c6e1c1dd48c8b2e2c3e4068fcc703426e',
      'e8f85d1dfd972fae5e1327363d2220900ed1ff023c0d681ec67b63005d236556'),
    SW008: sweater('SW008', '2189fd9f6dbaf39ea8f04151a9463e8682349202ca58504d290544bd38e5cda2',
      '9de2fa17fbe59fe500b541fb45cbead85994f98932c5796c13d2263f088443eb'),
    SW009: sweater('SW009', '6a585c73714e8e60f239e167187220774bed7b13083c96cc14f90490983aca4f',
      '90ac6fd625db845fb434c4d508b6f4de9267d8b2bb15d47be88c32e7be117fc9'),
    SW010: sweater('SW010', 'c2f2cd79681d6e45ba27d7986280e17f214a467aef084feca5a331611fad7877',
      'b976890e8f5423610dd728709a5de50ff57dfe708961b62fa240ea77ce0ed603'),
    SW011: sweater('SW011', '37b88e9c5f4eedd44166e8705314d4246c95e6457bf70e040664acf8391ded13',
      '568239771057c1c4937cd33f5bcef42e5c0a0ccacff05a85a2027de12236c37e'),
    SW012: sweater('SW012', '1e995287da0117248a630ffdd3962860511852b800222b4a3b790422e921752a',
      '057d784f16459baeb6706f62890002caa0b0ca3a14af76894671af07baf21df9'),
    SW013: sweater('SW013', '41c9b50146da7c04aae154484e4c8bdd29e825fa731b440f5553d854776e788a',
      '5386f15fcfba6045b869421966317c0cb2d65b521f1f9493ab17396a67d20aab'),
    SW014: sweater('SW014', '54847b7d592b637591ecd0f9fb55ca5939c44d167b66a6aef7f202651f1ccc5b',
      'd635e329c23404e78b5cf97460d0cba2f5c78f61c858b6d70381e45cf8ed64c1'),
    SW015: sweater('SW015', '38bf8694a65ad71ee403779a15370e0e09d17464a894f980a8e64ef81593056d',
      'ed3420d82846bf0b6d320bb05f3971d0577c7fcf0a11b25d8dcf1336937f416d'),
    SW016: sweater('SW016', '5090896e4c6f66a27ef2e0d8d9101f29bc830a8d9abb3cd059debf263ed90c17',
      'e538d88496860868bb61113e97ab30dd689d5b55806d5ed569da9a4a81d72216'),
    SW017: sweater('SW017', '5a21fb0cbbbbfc28aa653ed99c431d982320fbd8cce08bf105bf689047e8eb0c',
      'f210343d60e76e0b5709c24b261f52f2b7f96ba8367a02a384df00f0a9727e71'),
    SW018: sweater('SW018', 'eb7d0f9c3112f4cd3bccd444a123eabd66353eb9996f0e2e5d5132d48796e609',
      '2cd561f6ecae3da835580012d30e71ef72cd691f8c3026b5b8290996656a9e4b'),
    SW019: sweater('SW019', '15b88c5bb2747552b45ff274bb3b8ee5dd65543b62faa31e06c64a624b26f9a1',
      'bcce943ca161371533017f069c343c6d6958140a4a6a2008eca884ed1dcaecbb'),
    SW020: sweater('SW020', '50431a3d319496bb1fe151d0691915589d59b7b17efde46c3a1ecc3eff9b6e17',
      'd677301dbcd27e52557a65e1d6d63800077ac1441675d16c5a7a554e46352783'),
    SW021: sweater('SW021', '707cc0592d38e3337cf7dbb39059cd09bec470f8e7c73c0b390b2e01d6452082',
      '3cb4fe9e5417f81f773ecc50a0366ef56417e0239159f5e40f66858270cfee1f'),
    SW022: sweater('SW022', 'f7605a7acc6f62a146bad2295f17b56f5cbe72215b78a528757b3fb6b1012cfd',
      'baa4e584e94eb0c9ed11def5a123d520ad7bfb8c2dda3b8f6abe5f4a88126773'),
    SW023: sweater('SW023', '95b4846b608e00193ffbbb1291cdb1de694551aa003bccd5446bb73533c6ce53',
      '80f207276f88a4ed993d535465ded751698c7b4648ef2754f2a9f184a9efee0a'),
  });

  // Only the open white DS001 collar is visible. Its vertical fit is
  // adjusted under the knit to keep the open placket inside the zip.
  // The garment pixels in [358,376,280,260] were isolated from the current
  // no-tie render by excluding the unchanged V3 body and warm skin pixels.
  const shirt = Object.freeze({
    id: 'DS001', ...asset('DS001-neck', '20247822e080bc092ae84cc970f19caa3026df3c96e8c9ea22a49c82cd5f1e62', 280, 260),
    source: '6f7ed7390b70f23ee170cde2e0fa8b14d8889bab45b1edf9538a11cbd9050015'
  });

  // Cache just the garment part of the production V3 fitted() result at
  // src/avatar-v3-cuff-fit.js, before the hand and trouser passes. The two
  // 240 x 246 regions are stored side by side in final posed coordinates.
  // This avoids setting up the shirt/tie renderer on a second mobile canvas.
  const cuffs = (id, source, hash) => Object.freeze({
    ...asset(id + '-cuffs', hash, 480, 246), source
  });
  const wrist = Object.freeze({
    B02: cuffs('B02', 'a28e524a79fe8c0699e6cf19a819b29ce7be99d7616706669259b469db467095',
      'cbe6216e0f6b47ad383b44b0d9cd9d7b3123fa8acfa3732a9542aa07f5e2c1da'),
    B03: cuffs('B03', '52984a67033b4c1d348eabfb71e1f5954d1a22457d8d1cc51498bb29118cfe99',
      'ab1c770110bb05685945a38c5561ccd49670eed56754b191a3d96a20be5d0c34'),
    B04: cuffs('B04', '28a9d37ad224275b1f9210e003ac2377a8e607ce4a2011696373b939eedbfb92',
      '74a09f4023c6b624d380e04af404d1819d7869226423ab346ac9bf1b6c45bf93'),
    B05: cuffs('B05', '40e10f567600af72e9f4df8431e2e34dba5983faf58929036d842997a7ac34d4',
      '292b0152599b0ff6341bfb5fbe55e81c543a25e985a2e7afc4aea7d56f68bf2e'),
    B07: cuffs('B07', '173f09f986b00d56b06062ae91d6388445245980d9bde907a1655c61f7870e05',
      'e32052c9235e4d0cfd4bad5f7469c9ba049ed5374bfcdc7912c4eae33d8a4f4c'),
    B08: cuffs('B08', '583f5629a6afb4be9543a107029bdca8d38defde3a6af907ca714209d41652ad',
      '299b4212308396f4c1f57089e6d1ef0553fb604d951bf01038855bba34e0831d'),
    B09: cuffs('B09', '9d02e00bfb127bac799c04bbcd2d105ffc5559a1d7369af855e8d0720fe469d4',
      '5b73cf49871d32db1726437490657a847af6378267643ee9a45dd19f65f9dfa3'),
    B11: cuffs('B11', '869889a3911d9e49d9dc98a7b60c82a27249c23d57828029cb2296e4fea5e14a',
      'f58c62ffbaaffdff99714fb66c9d1cd42cf637b679e83b2f83c471e4179cefdf'),
    B12: cuffs('B12', '57e457d9c999514da50d4197633f48e57cb02d189cf8fbe66c921316e5a43766',
      'b088d81ebe8c1e7c47920719cae4590880bb47047cb647b523f0b674b0a11185'),
    B13: cuffs('B13', 'fae2f2c297c7c88c234bc3f0a1946827dd135aa7b75a21976a3b536890abd659',
      '04fc600bd113df707fa764520c62481fab88ea3a2835cd68826ef696becfb6bf'),
    B14: cuffs('B14', '1066bc14207a64eb007e5354356aca34c36f02332509d57bdf2cf3647bc97f58',
      '001f03daada0d1ac58b3e7170b48c5acd1fcf661acd2dab382a3f1e470bbeab0'),
    B15: cuffs('B15', 'e34e249bf344b0130e1f0b805285444758801a80a7c07b1c787687de7e36569a',
      'a0b97fc8bae3b1d16ae85e14a7989e60822fac6a072c0cb835371c232e1202a9'),
  });
  function supports(id, blazerId = null, shirtId = null, suitId = null) {
    return typeof id === 'string' && Object.hasOwn(layers, id) &&
      (suitId === null || (blazerId === null && typeof suitId === 'string' && /^S(?:0[1-9]|1[0-8])$/.test(suitId)
        && !['SW007','SW008','SW012','SW013','SW022'].includes(id))) &&
      (blazerId === null || (typeof blazerId === 'string' && !['SW007','SW008','SW012','SW013','SW022'].includes(id) && Object.hasOwn(wrist, blazerId))) &&
      (shirtId === null || (shirtId === shirt.id && ['SW001','SW002','SW005','SW009','SW010','SW011','SW014','SW015','SW016','SW017','SW019','SW020','SW021','SW023'].includes(id)));
  }

  // Use the same registered pair, display materials and neckline mask as
  // the native suit renderer, including both corrected layers of S06/13/14.
  function suitLayers(connection, s) {
    const pair = connection.suitSources.resolveCanonical(s.suitId);
    const parts = connection.assemblies.forSelection(s.suitId, s.shoeId).static;
    const material = layer => {
      const src = parts[layer], binding = connection.issue22Materials.bindings[src.sha256];
      need(src.sha256 === pair[layer].sha256, 'Suit assembly and selected pair differ.');
      if (!binding) {
        need(!['S06','S13','S14'].includes(s.suitId), 'Missing corrected suit material.');
        return src;
      }
      need(binding.garment_id === s.suitId && binding.layer === layer &&
        binding.source_sha256 === src.sha256 && binding.source_url === src.url &&
        connection.assetPaths[binding.display_sha256] === binding.display_url,
        'Suit display material differs from its registered source.');
      return {...src, sha256:binding.display_sha256, url:binding.display_url, material_origin_sha256:src.sha256};
    };
    need(parts.jacket.display_alpha_mask && root.HEWRSWinterCuffFit?.fitted &&
      root.HEWRSAvatarV3CuffFit.spec.revision === 'AVATAR_V3_CONCEALED_CUFFS_3',
      'Missing suit neckline or wrist registration.');
    return {jacket:material('jacket'), pants:material('trousers'), template:pair.template};
  }

  function plan(connection, input) {
    const s = structuredClone(input);
    need(s && supports(s.sweaterId, s.blazerId, s.shirtId, s.suitId), 'Unsupported sweater, shirt or jacket.');
    need(s.state === 'NO_TIE' && !s.tieId && !s.tie && !s.watchId, 'Choose a no-tie knit.');
    const b = connection.blazerConnection;
    if (s.suitId) need(s.pantId == null, 'A suit always uses its matching trousers.');
    else need(b.pantIds.includes(s.pantId), 'Unknown trousers.');
    need(connection.catalogue.shoes.some(x => x.id === s.shoeId && !x.disabled) &&
      Object.hasOwn(connection.shoeLayers, s.shoeId), 'Unknown footwear.');
    const rule = root.HEWRSOutfitFeedback.ownerRuleCheck(s);
    need(rule.allowed, rule.reasons.map(r => r.message).join(' '));

    const avatar = connection.manifest.static.avatar, hands = b.data.assembly.hands;
    const profile = root.HEWRSAvatarV3.candidate;
    need(avatar.sha256 === profile.avatar && hands[0].sha256 === profile.left_hand &&
      hands[1].sha256 === profile.right_hand, 'Current V3 avatar and hands required.');
    const blazer = s.blazerId ? b.knownBlazer(s.blazerId) : null;
    const suit = s.suitId ? suitLayers(connection, s) : null;
    const jacket = blazer ? blazer.assembly?.jacket || blazer.checkpoint_layer : suit?.jacket || null;
    const patch = blazer ? wrist[blazer.id] : null;
    if (blazer) {
      need(blazer.availability === 'CONNECTED' && jacket?.sha256 === patch.source &&
        root.HEWRSAvatarV3CuffFit.spec.revision === 'AVATAR_V3_CONCEALED_CUFFS_3',
        'Selected blazer or wrist registration changed.');
    }
    const mask = blazer?.id === 'B02' ? connection.continuousShirts.jacket_masks.B02 : null;
    if (blazer?.id === 'B02') need(mask?.source_sha256 === jacket.sha256 && mask.erase_contours,
      'Missing B02 neckline correction.');
    if (s.shirtId) need(connection.continuousShirts.shirts.DS001.modes.no_tie.body.source.sha256 === shirt.source &&
      root.HEWRSAvatarV3ShirtCollarFit.spec.revision === 'AVATAR_V3_ALL_SHIRT_COLLAR_FIT_6',
      'Current open collar registration required.');
    const pants = suit ? suit.pants : b.knownPant(s.pantId).layer, shoes = connection.shoeLayers[s.shoeId];
    const alpha = suit?.jacket.display_alpha_mask || null;
    for (const source of [avatar, ...hands, pants, shoes, jacket, alpha].filter(Boolean)) {
      need(source.rect.join() === '0,0,996,2748' && Object.hasOwn(connection.assetPaths, source.sha256) &&
        (!source.display_alpha_mask || (source === jacket && alpha)), 'Unbound native layer.');
    }
    return {selection:s, avatar, hands, pants, shoes, sweater:layers[s.sweaterId],
      shirt:s.shirtId ? shirt : null, jacket, cuffs:patch, mask, alpha,
      widenShoulder:suit?.template === 'S11' && !alpha.s06_contour_mask};
  }

  function surface() {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    return c.getContext('2d', {willReadFrequently:true});
  }
  function pose(ctx, wideKnit = false, s06 = false) {
    const pixels = ctx.getImageData(0,0,W,H);
    const model = root.HEWRSAvatarV3ArmPose;
    model.apply(pixels);
    // V3 stops at columns 80 and 915. The wide sleeves extend past these
    // limits. Continue the same elbow motion using the still unposed canvas
    // as the source. Only the exposed outer edges of the knit are affected.
    if (wideKnit) {
      const start = 600, height = 1392 - start, edge = 80;
      const width = edge + Math.abs(model.spec.left_elbow_shift);
      const left = ctx.getImageData(0,start,width,height).data;
      const right = ctx.getImageData(W-width,start,width,height).data;
      const out = pixels.data, points = model.controls;
      let i = 1;
      for (let y = start; y < start + height; y++) {
        while (y > points[i][0]) i++;
        const [a,u] = points[i-1], [b,v] = points[i];
        const t = (y-a)/(b-a), shift = u+(v-u)*t*t*(3-2*t);
        for (const side of [-1,1]) {
          const src = side < 0 ? left : right;
          for (let x = 0; x < edge; x++) {
            const sx = x + (side < 0 ? -shift : width-edge+shift);
            const j = 4*(y*W + x + (side < 0 ? 0 : W-edge));
            if (sx < 0 || sx >= width) continue;
            const p = 4*((y-start)*width+Math.floor(sx));
            const f = sx-Math.floor(sx), q = Math.min(p+4,4*(y-start+1)*width-4);
            const l = (1-f)*src[p+3], r = f*src[q+3], alpha = l+r;
            out[j+3] = alpha;
            for (let k=0;k<3;k++) out[j+k] = alpha ? (l*src[p+k]+r*src[q+k])/alpha : 0;
          }
        }
      }
    }
    if (s06) root.HEWRSS06Contours.antialias(pixels);
    ctx.putImageData(pixels,0,0);
  }
  // Both jacket templates meet the neck slightly above the lapels.
  // Taper the knit and its backing into that seam on each side.
  function suitNeck(ctx) {
    ctx.moveTo(356,442);
    ctx.bezierCurveTo(378,422,380,401,410,401);
    ctx.lineTo(585,401);
    ctx.bezierCurveTo(614,401,616,422,640,444);
  }
  function backNeck(ctx, knit, s) {
    // V3 narrowed the neck after registration. The narrow lateral joins
    // receive same-knit backing behind the original unaltered neck.
    ctx.save(); ctx.beginPath();
    if (s.suitId) {
      suitNeck(ctx);
      ctx.lineTo(640,478); ctx.lineTo(575,478);
      ctx.lineTo(575,402); ctx.lineTo(412,402);
      ctx.lineTo(412,478); ctx.lineTo(356,478);
    } else if (s.blazerId && s.blazerId !== 'B15') {
      ctx.moveTo(398,381); ctx.lineTo(364,420);
      ctx.lineTo(364,478); ctx.lineTo(412,478);
      ctx.moveTo(604,380); ctx.lineTo(641,400);
      ctx.lineTo(641,478); ctx.lineTo(575,478);
    } else {
      const high = ['SW004', 'SW006'].includes(s.sweaterId);
      ctx.moveTo(397, high ? 414 : 408);
      ctx.quadraticCurveTo(379, high ? 416 : 404, high ? 383 : 384, 430);
      ctx.lineTo(390,463); ctx.lineTo(415,463);
      ctx.moveTo(608, high ? 421 : 430);
      ctx.quadraticCurveTo(618, high ? 424 : 436, high ? 617 : 611, 450);
      ctx.lineTo(611,464); ctx.lineTo(575,465);
      if (s.blazerId === 'B15') {
        ctx.moveTo(605,404); ctx.lineTo(618,410);
        ctx.lineTo(629,420); ctx.lineTo(629,455); ctx.lineTo(570,455);
      }
    }
    ctx.clip();
    ctx.drawImage(knit,351,s.suitId ? 680 : 510,300,108,351,380,300,108);
    ctx.restore();
  }
  function knitLayer(ctx, knit, shirtImage, s) {
    ctx.save();
    if (s.blazerId || s.suitId) {
      // Keep the neck, central V and natural hem behind the actual lapels.
      // The jacket owns both shoulders, sleeves and wrists.
      ctx.beginPath();
      if (s.suitId) {
        suitNeck(ctx);
      } else if (s.blazerId === 'B15') {
        ctx.moveTo(356,435); ctx.lineTo(391,412); ctx.lineTo(609,406); ctx.lineTo(640,421);
      } else {
        ctx.moveTo(356,395); ctx.lineTo(640,395);
      }
      ctx.lineTo(640,465); ctx.lineTo(736,540);
      ctx.lineTo(736,1410); ctx.lineTo(260,1410);
      ctx.lineTo(260,540); ctx.lineTo(356,465);
      ctx.closePath();
      ctx.clip();
    }
    if (shirtImage) {
      ctx.save(); ctx.beginPath();
      ctx.moveTo(386,392); ctx.lineTo(612,392); ctx.lineTo(623,488);
      ctx.lineTo(543,630); ctx.lineTo(452,630); ctx.lineTo(373,488);
      ctx.closePath(); ctx.clip();
      // Tuck the open shirt into the knit, keeping its shoulders and cuffs concealed.
      if (['SW009','SW010','SW011','SW014','SW015','SW019','SW021','SW023'].includes(s.sweaterId)) {
        // The shallow neckline needs a narrower spread so both collar
        // edges are visible and the tips stay tucked inside the band.
        ctx.drawImage(shirtImage,387,376,225,['SW011','SW015','SW019','SW021'].includes(s.sweaterId)?151:141);
      } else {
        ctx.drawImage(shirtImage,358,380,280,207);
        ctx.drawImage(shirtImage,0,247,280,13,358,587,280,46);
      }
      ctx.restore();
    }
    if (s.sweaterId === 'SW001') {
      // Smooth the small square cut at the original right neck seam.
      // The same crewneck supplies its own narrow backing strip.
      ctx.save(); ctx.beginPath(); ctx.moveTo(607,424);
      ctx.bezierCurveTo(601,439,594,442,581,468);
      ctx.lineTo(614,468); ctx.lineTo(614,425);
      ctx.closePath(); ctx.clip();
      ctx.drawImage(knit,616,424,34,44,580,424,34,44);
      ctx.restore();
    }
    ctx.drawImage(knit,0,0);
    ctx.restore();
  }
  function drawJacket(ctx, image, mask, blazerId, alpha, widenShoulder) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,W,1180);
    ctx.rect(260,1180,476,246);
    ctx.rect(0,1426,W,H-1426);
    ctx.clip();
    if (mask) {
      ctx.beginPath(); ctx.rect(0,0,W,H);
      for (const line of mask.erase_contours) {
        ctx.moveTo(...line[0]);
        for (const point of line.slice(1)) ctx.lineTo(...point);
        ctx.closePath();
      }
      ctx.clip('evenodd');
    }
    if (blazerId === 'B15') {
      // Cover only the square matte notch at the right inner lapel with
      // cloth from the adjacent part of the same lapel before drawing it.
      ctx.save(); ctx.beginPath(); ctx.moveTo(613,405);
      ctx.lineTo(620,409); ctx.lineTo(620,430); ctx.lineTo(611,430);
      ctx.closePath(); ctx.clip();
      ctx.drawImage(image,622,421,10,25,611,405,10,25);
      ctx.restore();
    }
    if (alpha) {
      // Apply only to the jacket. A masked lapel reveals the knit beneath.
      const outer = surface();
      try {
        if (widenShoulder) {
          // The shared S05 neckline mask stops at x687. On S11 cuts
          // the uncovered shoulder starts five rows higher. Taper back
          // to its own edge. S06 already has its dedicated mask.
          ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(686,0); ctx.lineTo(686,460);
          ctx.bezierCurveTo(695,463,710,465,720,469);
          ctx.lineTo(720,0); ctx.lineTo(W,0); ctx.lineTo(W,H); ctx.lineTo(0,H);
          ctx.closePath(); ctx.clip();
        }
        outer.drawImage(image,0,0);
        outer.globalCompositeOperation = 'destination-in';
        outer.drawImage(alpha,0,0);
        ctx.drawImage(outer.canvas,0,0);
      } finally { outer.canvas.width = outer.canvas.height = 1; }
    } else ctx.drawImage(image,0,0);
    ctx.restore();
  }

  function create(canvas, connection = root.HEWRSApp.connection, options = {}) {
    canvas.width = W; canvas.height = H;
    const visible = canvas.getContext('2d',{willReadFrequently:true});
    need(visible && connection.avatarV3 && root.HEWRSAvatarV3ArmPose.spec.revision ===
      'AVATAR_V3_ARM_POSE_CANDIDATE_1', 'Native V3 canvas required.');
    const loaders = new Map();
    const resolveUrl = d => d.url.startsWith('assets/winter/') ? d.url + '?v=' + d.sha256.slice(0,16) :
      options.resolveUrl ? options.resolveUrl(d) : connection.assetPaths[d.sha256];
    function load(d) {
      if (!d) return null;
      const [, , width, height] = d.rect;
      const key = width + 'x' + height;
      if (!loaders.has(key)) loaders.set(key, root.HEWRSRenderImageLoader.create({
        limit: width === W ? 8 : 2, width, height, resolveUrl,
        missing: descriptor => 'Could not load ' + (descriptor.id || descriptor.url)
      }));
      return loaders.get(key).load(d);
    }
    let epoch = 0, last = null, posedHands;
    const wrists = new Map();
    function suitWrists(ctx, p, jacket, hands, pants) {
      // This fit already includes the posed hands and the exact trousers
      // beneath the sleeve. Replace the two finished regions once, last.
      const key = [p.jacket, ...p.hands, p.pants].map(d => d.sha256).join('|');
      if (!wrists.has(key)) {
        const source = p.jacket.material_origin_sha256 || p.jacket.sha256;
        const patch = root.HEWRSWinterCuffFit.fitted(jacket, hands, source, pants);
        wrists.set(key, patch.regions);
        if (wrists.size > 3) wrists.delete(wrists.keys().next().value);
      }
      const bounds = root.HEWRSAvatarV3CuffFit.spec.bounds;
      wrists.get(key).forEach((region,i) => ctx.putImageData(region, bounds[i][0], bounds[i][1]));
    }
    function stop() { for (const loader of loaders.values()) loader.cancel(); }
    function cancel() {
      epoch++; stop();
      Object.assign(canvas.dataset, {loading:'false', status:last ? 'ready' : 'empty'});
    }
    async function render(input) {
      const token = ++epoch;
      stop(); canvas.dataset.loading = 'true';
      try {
        const p = plan(connection, input), s = p.selection;
        const [avatar, shoes, pants, knit, shirtImage, jacket, patch, left, right, alpha] =
          await Promise.all([p.avatar, p.shoes, p.pants, p.sweater, p.shirt, p.jacket, p.cuffs, ...p.hands, p.alpha].map(load));
        if (token !== epoch) return {cancelled:true};
        const ctx = surface();
        try {
          if (!posedHands) {
            ctx.drawImage(left,0,0); ctx.drawImage(right,0,0);
            pose(ctx);
            posedHands = document.createElement('canvas');
            posedHands.width = W; posedHands.height = 400;
            // Snapshot the actual pixels before clearing the scratch canvas.
            // WebKit can defer a drawImage copy and sample its later garment frame.
            const handPixels = ctx.getImageData(0,1300,W,400);
            posedHands.getContext('2d',{willReadFrequently:true}).putImageData(handPixels,0,0);
            ctx.clearRect(0,0,W,H);
          }
          backNeck(ctx, knit, s);
          if (jacket) ctx.drawImage(avatar,0,0,W,1180,0,0,W,1180);
          else ctx.drawImage(avatar,0,0);
          ctx.drawImage(shoes,0,0);
          ctx.drawImage(pants,0,0);
          knitLayer(ctx, knit, shirtImage, s);
          if (jacket) drawJacket(ctx, jacket, p.mask, s.blazerId, alpha, p.widenShoulder);
          pose(ctx, !jacket && ['SW009','SW010','SW014','SW018','SW022','SW023'].includes(s.sweaterId), s.suitId === 'S06');
          if (patch) {
            ctx.drawImage(patch,0,0,240,246,20,1180,240,246);
            ctx.drawImage(patch,240,0,240,246,736,1180,240,246);
          }
          ctx.drawImage(posedHands,0,1300);
          if (s.suitId) suitWrists(ctx, p, jacket, [left,right], pants);
          if (token !== epoch) return {cancelled:true};
          visible.globalCompositeOperation = 'copy';
          visible.drawImage(ctx.canvas,0,0);
          visible.globalCompositeOperation = 'source-over';
          Object.assign(canvas.dataset, {status:'ready', loading:'false', kind:'sweater',
            sweaterId:s.sweaterId, shirtId:s.shirtId || '', blazerId:s.blazerId || '',
            suitId:s.suitId || '', pantId:s.pantId || '', shoeId:s.shoeId, state:s.state, avatarV3Pose:'active'});
          last = s;
          return {status:'ready', selection:structuredClone(s)};
        } finally {
          ctx.canvas.width = ctx.canvas.height = 1;
        }
      } catch (error) {
        if (token !== epoch) return {cancelled:true};
        Object.assign(canvas.dataset, {loading:'false', status:last ? 'error-retained' : 'error-empty'});
        throw error;
      }
    }
    return Object.freeze({render, cancel, plan:s => plan(connection,s),
      last:() => structuredClone(last), stats:() => ({epoch,
        imageCache:Array.from(loaders.values()).reduce((n,l) => n + l.size, 0)})});
  }
  root.HEWRSWinterRenderer = Object.freeze({create, layers, supports});
})(globalThis);
