/* Add the nine photographed pairs without changing historical inventory,
 * source bindings, frozen compatibility or stored events. The new numeric
 * pair and style estimates have no owner-review or measurement authority.
 */
(function(root) {
'use strict';
const copy = value => structuredClone(value);
const need = (ok, message) => {if (!ok) throw Error(message);};
function freeze(x) {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    Object.values(x).forEach(freeze);
    Object.freeze(x);
  }
  return x;
}
const intake = freeze(copy(root.HEWRS_DENIM_TROUSERS_DATA));
const prior = root.HEWRSAdditionalBlazers, profiles = root.HEWRSTrouserProfiles;
const correction = root.HEWRSSourceCorrections, recovery = root.HEWRSShirtSourceRecovery;
const hash = value => /^[a-f0-9]{64}$/.test(value || '');
need(root.HEWRSIvoryTrousers && prior && profiles && correction && recovery, 'Incomplete trouser source.');
need(intake?.schema === 'hewrs.denim-trousers.v1' && intake.source_lock === root.HEWRS_INPUT_SHA256 &&
  intake.revision && intake.records?.length === 9, 'Wrong jeans intake source.');
const records = new Map(), byProfile = new Map(), byHistory = new Map();
for (const item of intake.records) {
  const {physical_id:id, pant_profile_id:pid, binding:b, feature:f, source_photo:photo} = item;
  need(/^PJ00[1-9]$/.test(id) && !records.has(id) && b.id === id && b.historyId === 'pants-'+id &&
    pid === 'P'+String(8+Number(id.slice(-1))).padStart(2,'0') && f.id === pid &&
    f.category === 'pant_color_profile' && f.eligibility.active === true, 'Wrong jeans identity '+id);
  need(hash(photo.sha256) && f.source.sha256 === photo.sha256 &&
    f.asset_binding.source_photo_sha256 === photo.sha256 && !photo.retained_in_repository,
    'Missing source photograph binding for '+id);
  const layer = b.layer;
  need(item.asset_status === 'REGISTERED' && hash(layer.sha256) &&
    layer.rect.join(',') === '0,0,996,2748' && layer.url.startsWith('assets/') &&
    layer.url.includes(id) && layer.url.includes(layer.sha256.slice(0,16)) &&
    f.asset_binding.registered_layer_sha256 === layer.sha256, 'Invalid jeans rendering for '+id);
  records.set(id,item);
  byProfile.set(pid,item);
  byHistory.set(b.historyId,item);
}
for (const read of [x=>x.source_photo.sha256, x=>x.binding.layer.sha256, x=>x.thumbnail.sha256, x=>x.binding.colorway]) {
  need(new Set(intake.records.map(read)).size === records.size, 'Duplicated jeans source or rendering.');
}
const ids = Object.freeze([...records.keys()]);
const get = id => { need(records.has(id),'Unknown jeans ID '+id); return records.get(id); };
function extendInputs(input) {
  const out = prior.extendInputs(input);
  // The earlier unconnected list is archival. Only these photo-bound pairs
  // participate through separate trousers, with exactly one history ID each.
  out.originalCatalogue = {...out.originalCatalogue,jeans:[]};
  for (const item of records.values()) {
    need(!out.features.records.some(x=>x.id===item.feature.id) &&
      !out.originalCatalogue.pants.some(x=>x.id===item.binding.historyId), 'Jeans ID already exists.');
    out.features.records.push(copy(item.feature));
  }
  return out;
}
function extendContract(input) {
  const out = prior.extendContract(input);
  for (const {binding:b} of records.values()) {
    need(!Object.hasOwn(out.pants,b.id) && !Object.hasOwn(out.assetPaths,b.layer.sha256),
      'A pair of jeans cannot replace an existing garment.');
    out.pants[b.id] = copy(b);
    out.assetPaths[b.layer.sha256] = b.layer.url;
  }
  out.denim_revision = intake.revision;
  return out;
}
function foundation(top, pants, spec) {
  const item = byProfile.get(pants.id);
  if (!item) return prior.foundation(top,pants,spec);
  const score = root.HEWRSEnsembleCompletion.pairScore(top,pants,spec);
  if (!Number.isFinite(score.score)) return {status:'unknown',score:null,reason:'Insufficient jeans source data.'};
  return {...score, status:'new_foundation_estimate', blazer_id:top.id, pant_profile_id:pants.id,
    scale_max:10, frozen:false, owner_approved:false, source_revision:intake.revision,
    source_photo_sha256:item.source_photo.sha256, not_a_frozen_judgment:true,
    method:'Existing blazer pair score using the individual photo-derived jeans profile.'};
}
function createProfiles(blazers, inputs, source) {
  const historical = {...blazers, pants:{...blazers.pants}}, rows = {}, bindings = {};
  for (const [id, item] of records) {
    const {binding:b, feature:f, source_photo:photo} = item;
    need(JSON.stringify(historical.pants[id])===JSON.stringify(b), 'Changed physical record for '+id);
    delete historical.pants[id];
    rows[id] = freeze({physical_id:id, app_id:b.historyId, brand:b.record.brand ?? null,
      source_description:b.record.shade, details:b.record.details, source_colorway:b.colorway,
      asset_sha256:b.layer.sha256, active:true, profile_id:f.id, profile_label:f.description,
      state:'NEW_OWNER_PHOTO_PROFILE', mapping_kind:'DISTINCT_PHYSICAL_JEANS_PROFILE',
      candidate_profile_for_review:null, reason:id+' has its own photograph and profile '+f.id+'.',
      dna:copy(b.record.dna)});
    bindings[id] = freeze({physicalId:b.historyId, profileId:f.id, reviewedForLocalTest:true,
      evidence:{source_id:'data/denim-trousers.json', source_photo_sha256:photo.sha256,
        source_revision:intake.revision, locator:'records.'+id, source_state:rows[id].state,
        mapping_kind:rows[id].mapping_kind, reason:rows[id].reason, owner_approved_score:false,
        calculation_authority:'new_calculated_estimate_not_frozen_or_owner_rated'}});
  }
  const base = profiles.create(historical,inputs,source);
  function checkQuery(q,id) {
    if (!records.has(id)) return base.checkQuery(q,id);
    const supplied = q.pantBindings, stable = root.HEWRSConnectedContract.stable;
    return Array.isArray(supplied) && supplied.length===1 && stable(supplied[0])===stable(bindings[id])
      ? null : 'The jeans identity or binding differs from the source.';
  }
  return Object.freeze({...base, checkQuery,
    record:id=>records.has(id)?rows[id]:base.record(id),
    binding:id=>records.has(id)?copy(bindings[id]):base.binding(id),
    records:freeze({...base.records,...rows}), boundIds:Object.freeze([...base.boundIds,...ids]),
    denimReport:freeze({revision:intake.revision,physical_records:ids.length,distinct_profiles:byProfile.size})});
}
// Preserve B15 and PW003 exactly. The prior B15 extension dynamically scores
// every bound profile. Keep the new profiles out of that pass so each B15
// jeans group is indexed only once, after the historical shirt recovery.
const indexCache = new WeakMap(), historicalCache = new WeakMap();
function historicalIndex(index,connection) {
  let legacy = historicalCache.get(connection);
  if (!legacy) {
    const t = connection.trouserProfiles;
    legacy = {...connection,trouserProfiles:{...t,boundIds:t.boundIds.filter(id=>!records.has(id))}};
    historicalCache.set(connection,legacy);
  }
  return prior.extendIndex(index,legacy);
}
function configurations(c) {
  const result = [];
  for (const id of c.blazerConnection.data.available_shirts) {
    for (const state of c.manifest.shirts[id].available_modes) {
      if (state !== 'REFERENCE') result.push([id,state]);
    }
  }
  return result;
}
// Compact cache of independently evaluated results. A group references its
// own jacket's first score column for lossless integer delta coding only.
// Source scores are recalculated by the normal engine for every final option.
function extendIndex(index,connection) {
  const inherited = recovery.extendIndex(index,connection);
  if (indexCache.has(inherited)) return indexCache.get(inherited);
  const cache = root.HEWRS_DENIM_INDEX, configs = configurations(connection);
  need(cache?.revision === intake.revision && cache.source_lock === intake.source_lock &&
    JSON.stringify(cache.photos) === JSON.stringify(intake.records.map(x=>x.source_photo.sha256)) &&
    JSON.stringify(cache.configurations) === JSON.stringify(configs) &&
    !inherited.groups.some(g=>byProfile.has(g.pantProfileId)), 'The jeans cache and garment sources differ.');
  const groups = [...inherited.groups], active = new Map();
  for (const topwearId of connection.blazerConnection.availableIds) {
    const jacket = cache.jackets[topwearId];
    need(jacket?.reference.length === configs.length, 'Missing blazer scores for '+topwearId);
    for (const pantProfileId of byProfile.keys()) {
      const column = jacket.profiles[pantProfileId];
      need(column?.codes.length === configs.length, 'Missing jeans scores for '+topwearId+' / '+pantProfileId);
      const group = {topwearId,pantProfileId,source_revision:intake.revision,
        foundation:'new_photo_derived_model_estimate_not_frozen',
        get rows() {
          if (active.has(group)) return active.get(group);
          const rows = configs.map(([shirt,state],i)=>{
            const [delta,eligible,status] = column.values[column.codes.charCodeAt(i)-35];
            const value = jacket.reference[i]+delta, score = value<0?null:value/1e6;
            return [shirt,state,score,score===null?null:Number(score.toFixed(1)),eligible,status];
          });
          // Keep at most two complete trouser profiles decoded on a phone.
          if (active.size >= 2*connection.blazerConnection.availableIds.length) active.delete(active.keys().next().value);
          active.set(group,rows);
          return rows;
        }};
      groups.push(group);
    }
  }
  const total = inherited.groups.reduce((n,g)=>n+g.rows.length,0)+configs.length*(groups.length-inherited.groups.length);
  const result = {...inherited, groups, counts:{...inherited.counts, rows:total, groups:groups.length},
    denim:{revision:intake.revision,groups:groups.length-inherited.groups.length,rows:cache.rows,status:cache.status}};
  indexCache.set(inherited,result);
  return result;
}
function profile(row,p) {
  const out = correction.profile(row,p), item = byHistory.get(row.id);
  if (!item) return out;
  const f = item.feature;
  const pattern = root.HEWRSOutfitPreference.pattern(f);
  if (/near.solid/i.test(f.pattern_text)) Object.assign(pattern,{family:'texture',quiet:true});
  return {...out, pattern,
    accents:(f.secondary_text||[]).map(root.HEWRSOutfitPreference.colour),
    surface:f.texture_text, construction:f.construction_text, source:copy(f.source),
    interpretation:'Photographed colour, wash and visible construction. Fit and fibre content unverified.',
    denim_revision:intake.revision};
}
function installThumbnails() {
  const manifest = root.HEWRS_OPTION_CARD_THUMBNAILS, pants = {...manifest.pants};
  need(manifest.source_lock === intake.source_lock, 'Wrong jeans thumbnail source.');
  for (const [id, {thumbnail:t}] of records) {
    need(!Object.hasOwn(pants,id) && hash(t.sha256) && t.src==='ui/option-cards/'+t.sha256+'.png',
      'Jeans thumbnail missing or duplicated for '+id);
    pants[id] = copy(t);
  }
  root.HEWRS_OPTION_CARD_THUMBNAILS = {...manifest,pants,denim_revision:intake.revision};
}
function decorateDetails(body,row,group) {
  if (!['pants','jeans'].includes(group) || !records.has(row?.id)) return false;
  const {thumbnail:t, feature:f, binding:b} = get(row.id);
  const doc = body.ownerDocument, image = doc.createElement('img');
  image.className = 'lb-detail-picture';
  image.src = t.src;
  image.alt = b.id+' — '+b.label;
  image.width = t.width; image.height = t.height;
  image.dataset.sourceId = b.id; image.dataset.sourceSha256 = t.sha256;
  const heading = doc.createElement('h4'); heading.textContent = 'Garment DNA';
  const table = doc.createElement('dl'); table.dataset.garmentDna = b.id;
  for (const [label,value] of [['Colour',b.record.shade],['Pattern',f.pattern_text],
    ['Surface',f.texture_text],['Construction',b.record.details],['Pair with',b.record.dna.styling]]) {
    const term = doc.createElement('dt'), detail = doc.createElement('dd');
    term.textContent = label; detail.textContent = value; table.append(term,detail);
  }
  const note = doc.createElement('p'); note.className = 'fx-caption';
  note.textContent = 'Colour is estimated from the photograph. The avatar shows an approximate front view. Fit and fibre content are unverified.';
  body.append(image,heading,table,note);
  return true;
}
// An explicitly selected no-tie blazer leaves no tie decision to make.
// Treat it like the No Tie selection for a mixed list. Keep the stored
// preference, Classic classification and explicit tie requirements intact.
function preferences(config,p) {
  const fixedPair = p.bottoms.mode==='item' && records.has(p.bottoms.id);
  const noTieBlazer = p.topwear.mode==='item' && (p.topwear.id==='blazer-source-B11' ||
    (p.bottoms.mode==='any' && ['blazer-source-B06','blazer-source-B10'].includes(p.topwear.id)));
  if ((fixedPair || noTieBlazer) && p.tie.mode==='any' &&
      config.style!=='CLASSIC' && !['tie_required','suit_required'].includes(config.formality)) {
    return {...p,tie:{mode:'none'}};
  }
  return p;
}
// Mix separate trousers in proportion to physical pairs in the eligible
// source, not the number of shirt/tie variants. The first recommendation,
// approvals and retained rows are already in place. This only orders the
// pools for the existing selection loop. Every row is still checked against
// its real style, weather, accessories, exclusions and remaining capacity.
function blazerMix(q,source,replacing) {
  if (replacing || q.prefs.topwear.mode!=='item' || q.prefs.bottoms.mode!=='any' ||
      !source.length || !source[0].group.topwearId.startsWith('B')) return null;
  const pants = new Set(source.map(e=>e.pantId));
  const count = [...pants].filter(id=>records.has(id)).length;
  if (!count || count===pants.size) return null;
  return function pools(chosen,all,normal) {
    const used = new Set(chosen.map(o=>o.selection.pantId));
    const seen = chosen.filter(o=>records.has(o.selection.pantId)).length;
    const n = chosen.length + 1;
    const target = Math.max(1,Math.min(n-1,Math.round(n*count/pants.size)));
    const wantJeans = seen < target;
    if (!wantJeans && seen!==chosen.length) return [normal];
    const group = all.filter(e=>records.has(e.pantId)===wantJeans);
    const fresh = group.filter(e=>!used.has(e.pantId));
    return fresh.length && fresh.length!==group.length ? [fresh,group,normal] : [group,normal];
  };
}
// Ordinal compatibility with the requested setting and form of tailoring,
// kept separate from the ensemble score. Lower values demote utility details
// for work and bring cleaner open collars and quiet footwear to the front.
// No style, brand, watch or outfit is promoted as an owner approval.
const round = value=>Math.round(Math.min(10,Math.max(0,value))*1e6)/1e6;
const finish = {
  PJ001:'clean', PJ002:'clean', PJ003:'drawstring', PJ004:'clean', PJ005:'utility',
  PJ006:'panel', PJ007:'washed', PJ008:'washed', PJ009:'clean'
};
function stylePreference(original, research) {
  function create(c) {
    const base = original.create(c);
    function clothing(top,shirt,tie,id,score,q) {
      const p = base.clothing(top,shirt,tie,id,score,q);
      if (!records.has(id)) return p;
      const occasion = root.HEWRSStyleOccasions.occasion(q?.context?.occasion||'work');
      const casual = finish[id] !== 'clean', tied = tie !== 'NO_TIE';
      const detail = ['drawstring','utility','panel'].includes(finish[id]);
      const relaxed = /linen|unstructured|relaxed|safari/i.test(p.profiles.topwear.construction||'');
      const softTie = tied && (p.profiles.tie.pattern.quiet ||
        /knit|wool|grenadine/i.test(p.profiles.tie.surface || ''));
      const formalSetting = occasion !== 'weekend';
      const setting = formalSetting ? (detail ? -.42 : casual ? -.28 : -.04) : .09;
      const style = tied ? (detail ? -.72 : -.32) + (softTie ? .10 : 0) :
        (relaxed ? .12 : .04);
      const note = tied ? 'A quiet tie pairs best with the casual trousers.' :
        (detail ? 'An open collar keeps the shirt in step with the casual details.' :
        'An open collar balances the blazer and jeans.');
      const next = {...p,score:round(p.score+setting+style),reason:p.reason+' '+note,
        components:{...p.components,jeans_setting_adjustment:setting,jeans_tailoring_adjustment:style}};
      if (research) {
        next.reasons = [...p.reasons,note];
        next.occasion_profile = {...p.occasion_profile,jeans_finish:finish[id],
          jeans_adjustment:Number((setting+style).toFixed(3))};
        if (casual && formalSetting) next.cautions = [...p.cautions,'The casual finish makes this pair less formal.'];
      }
      return next;
    }
    function shoe(item,o,q) {
      const prior = base.shoe(item,o,q);
      if (!records.has(o.ids?.pants)) return prior;
      const modern = q?.executiveStyle==='MODERN';
      const weekend = root.HEWRSStyleOccasions.occasion(q?.context?.occasion||'work')==='weekend';
      const type = item.subcategory, text = item.color||'';
      const athletic = /runner|knit trainer|fastlane|bouncing/i.test(text);
      const low = /low.top|triple stitch|slip.on|white sneaker|beige sneaker/i.test(text);
      const formality = type==='Loafers' ? (modern ? 9.1 : 9.65) :
        type==='Sneakers' ? (athletic ? (weekend ? 8.4 : 6.9) : (modern || weekend ? 9.55 : 9.05)+(low ? .2 : 0)) :
        type==='Drivers' ? (weekend ? 9.0 : 7.2) : (/monk|derby/i.test(text)?7.1:6.2);
      return {...prior,formality,score:round(prior.score+(formality-prior.formality)*(research ? .38 : .4)),
        jeans_style_estimate:true};
    }
    return Object.freeze({...base,clothing,shoe});
  }
  return Object.freeze({...original,create});
}
let installed = false;
function installStyling() {
  need(!installed && root.HEWRSResearchPreference && root.HEWRSOutfitPreference, 'Missing or repeated jeans styling source.');
  root.HEWRSResearchPreference = stylePreference(root.HEWRSResearchPreference,true);
  root.HEWRSOutfitPreference = stylePreference(root.HEWRSOutfitPreference,false);
  installed = true;
}
root.HEWRSSourceCorrections = Object.freeze({...correction,profile});
root.HEWRSAdditionalBlazers = Object.freeze({...prior,extendInputs,extendContract,foundation,extendIndex:historicalIndex});
root.HEWRSShirtSourceRecovery = Object.freeze({...recovery,extendIndex});
root.HEWRSTrouserProfiles = Object.freeze({...profiles,create:createProfiles});
root.HEWRSDenimTrousers = Object.freeze({ids,has:id=>records.has(id),revision:intake.revision,
  isJeans:id=>/jeans/i.test(records.get(id)?.binding.record.dna.type || ''),
  record:id=>copy(get(id)),profileId:id=>get(id).pant_profile_id,registered:id=>copy(get(id).binding.layer),
  installThumbnails,decorateDetails,installStyling,configurations,preferences,blazerMix});
})(globalThis);
