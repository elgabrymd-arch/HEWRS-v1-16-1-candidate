/* The nine photographed trousers join local exploration under separate
 * garment fingerprints. Existing image evidence must pass the entire prior
 * verification chain before it can be used with this larger catalogue. */
(function(root){
'use strict';
const prior = root.HEWRSIssue22Reviewed, ivory = root.HEWRSIvoryTrousersReviewed;
const denim = root.HEWRSDenimTrousers, patch = root.HEWRS_ISSUE22_REVIEWED_OVERLAY;
const REV = 'hewrs.denim-trousers.reviewed.v1', copy = x => structuredClone(x);
const need = (ok,message) => { if (!ok) throw Error(message); };
need(prior && ivory && denim?.ids.length === 9 && patch, 'Missing jeans review sources.');
const canonical = x => x === null || typeof x !== 'object' ? JSON.stringify(x) :
  Array.isArray(x) ? '['+x.map(canonical).join(',')+']' :
  '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
async function hash(value) {
  need(root.crypto?.subtle, 'Secure hashing is required for jeans review sources.');
  const bytes = new TextEncoder().encode(canonical(value));
  const digest = await root.crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
}

async function item(id) {
  const d = denim.record(id), b = d.binding, dna = b.record.dna;
  const f = d.feature, layer = b.layer, photo = d.source_photo;
  const pattern = /diamond/i.test(dna.pattern) ? 'geometric' : 'solid';
  const record = {
    id, category:'pants', history_id:b.historyId, label:b.label, active:true,
    photo_status:'owner_photo_observed', evidence_status:'owner_photo_with_registered_interpretation',
    source_conflict:false, source:{binding:b,feature:f,owner_photo:photo},
    rendering:{registered:true}, legacy_profile_id:null,
    visual_dna:{
      schema:'hewrs.rebuild.visual-dna.v1', id, category:'pants', revision:d.revision,
      label:b.label, status:'new_owner_garment_unreviewed_outfits',
      evidence:{
        kind:'owner_photo_and_photo_referenced_registered_front',direct_image_inspection:true,
        source_photo_sha256:photo.sha256,original_photo_retained_in_repository:false,
        source_images:[{role:'photo_referenced_registered_front',repository_path:layer.url,
          sha256:layer.sha256,dimensions:[996,2748]}],
        physical_colour_calibrated:false,all_images_are_original_owner_photos:false,
        inspection_scope:f.authority_notes.slice(0,2).join(' ')
      },
      observed:{
        colour:{dominant:b.record.shade,temperature:dna.temperature,relative_value:dna.value,
          scope:'photo_interpretation_under_indoor_lighting_not_colorimetry'},
        pattern:{family:pattern,distance_reading:dna.pattern,measured_repeat_mm:null},
        surface:{visible_texture:dna.surface,fibre_composition:null,weight_gsm:null},
        construction:{visible:b.record.details,physical_fit:null,front_construction:dna.front_construction}
      },
      item_specific_record:{identity:b.record,record_status:'new_owner_photo_observation_not_outfit_approval'},
      uncertainty:f.authority_notes,automatic_season_exclusions:[],
      new_pair_scores:[],new_outfit_scores:[],owner_approval_added:false
    }
  };
  record.source_fingerprint = await hash(record);
  const feature = {
    id,category:'pants',source_fingerprint:record.source_fingerprint,label:record.label,
    provenance_paths:['visual_dna.observed.colour','visual_dna.observed.pattern',
      'visual_dna.observed.surface','visual_dna.observed.construction'],
    dominant_text:b.record.shade,dominant_families:dna.families.map(c=>c==='olive'?'green':c),
    accent_families:[],value_ordinal:dna.value_ordinal,value_basis:'photo_interpretation_not_measurement',
    pattern_family:pattern,pattern_contrast:f.recorded_contrast/5,pattern_scale:f.recorded_scale/5,
    pattern_coverage:pattern==='solid'?0:null,
    surface_sheen:null,surface_texture:null,utility_construction:null,structured_construction:null,
    footwear_type:null,sole_bulk:null,sole_contrast:null,no_tie_only:false,
    uncertainty:f.authority_notes,unknowns_remain_unknown:true,encoding_revision:REV,
    encoding_basis:'Photographic estimates for exploration. Whole-outfit assessment remains pending.'
  };
  return {record,feature};
}

let state, prepared, historicalData;
async function prepare() {
  if (!prepared) prepared = (async()=>{
    const [parent,items] = await Promise.all([ivory.prepare(),Promise.all(denim.ids.map(item))]);
    const fingerprint = await hash({schema:'hewrs.additive-reviewed-catalogue.v1',revision:REV,
      parent_catalogue_fingerprint:parent.fingerprint,source_lock:root.HEWRS_INPUT_SHA256,items});
    const paths = Object.fromEntries(items.map(({record})=>{
      const {sha256,url} = record.source.binding.layer;
      return [sha256,url];
    }));
    const pw = parent.record.source.binding.layer;
    state = {parent:parent.fingerprint,fingerprint,items,paths:{...patch.assetPaths,[pw.sha256]:pw.url,...paths}};
    return state;
  })().catch(error=>{prepared=null;throw error;});
  return prepared;
}
const current = catalogue => !!state && catalogue?.fingerprint === state.fingerprint;
function unchanged(outfit) {
  need(historicalData, 'Retained PW003 catalogue unavailable.');
  for (const id of Object.values(outfit).filter(Boolean)) {
    need(!denim.has(id) && historicalData.catalogue.records.some(r=>r.id===id),
      'New trousers cannot inherit a historical review.');
  }
}
function rebind(entry) {
  unchanged(entry.outfit);
  need(entry.review?.catalogue_fingerprint===state.parent, 'Unverified historical source.');
  const value = copy(entry);
  value.review.catalogue_fingerprint = state.fingerprint;
  value.denim_source_rebind = {revision:REV,parent_catalogue_fingerprint:state.parent,
    unchanged_garment_sources:true,new_review:false,new_owner_approval:false};
  return value;
}
async function reviewData(input) {
  const [base,s] = await Promise.all([prior.reviewData(input),prepare()]);
  need(base.catalogue.fingerprint===s.parent && !base.catalogue.records.some(r=>denim.has(r.id)),
    'Unexpected jeans baseline or duplicate garment.');
  historicalData = base;
  const data = copy(base);
  data.catalogue = {...data.catalogue,revision:REV,parent_fingerprint:s.parent,fingerprint:s.fingerprint,
    records:[...data.catalogue.records,...s.items.map(i=>copy(i.record))],
    visual_dna_records:data.catalogue.records.filter(r=>r.visual_dna).length+s.items.length,
    additive_intake:{revision:denim.revision,ids:[...denim.ids],whole_outfit_reviews_added:0}};
  data.rules.catalogue_fingerprint = s.fingerprint;
  data.reviews.catalogue_fingerprint = s.fingerprint;
  data.reviews.entries = data.reviews.entries.map(e=>prior.isHistoricalEntry(e)?e:rebind(e));
  data.denim_trousers = {revision:REV,ids:[...denim.ids],parent_catalogue_fingerprint:s.parent,
    existing_records_unchanged:true,whole_outfit_reviews_added:0,new_owner_approvals:0};
  installAssessment();
  return data;
}
async function discoveryFeatures(input) {
  const [base,s] = await Promise.all([prior.discoveryFeatures(input),prepare()]);
  need(base.catalogue_fingerprint===s.parent && !base.records.some(r=>denim.has(r.id)),
    'Unexpected jeans discovery baseline or duplicate feature.');
  return {...base,catalogue_fingerprint:s.fingerprint,parent_catalogue_fingerprint:s.parent,
    revision:REV,records:[...base.records,...s.items.map(i=>copy(i.feature))]};
}

// The PW003 adapters are scoped to their own fingerprint. Apply the same
// guards to this catalogue while passing all older identities through.
function tieGuard(outfit,request={}) {
  if (denim.has(outfit?.pants) && outfit.topwear==='B11') {
    return root.HEWRSOutfitFeedback.ownerRuleCheck(outfit,{partial:!Object.hasOwn(outfit,'shoe'),context:request});
  }
  return root.HEWRSIssue22Matching.tieRuleCheck(outfit,{context:request});
}
function excluded(outfit,rule){return {outfit:copy(outfit),hard_constraints:{status:'excluded',reasons:rule.reasons.map(r=>r.id)},reviewable:false,recommendable:false,selection_score:null};}
// The reviewed lists have a separate, fixed ranking. When a fifth sneaker
// slips through, replay only list selection so later eligible rows can fill
// the gap without disturbing the review history or owner preference order.
function limitReviewed(out) {
  if (!out.list_policy || out.all_outcomes_diagnostic) return out;
  const q = out.request, policy = out.list_policy;
  const budget = () => root.HEWRSOptionSetPolicy.sneakerBudget(q.occasion,q.style);
  const initial = budget();
  if (initial.limit === null) return out;
  for (const e of out.selected) initial.count(e.outfit.shoe);
  if (initial.used <= initial.limit) return out;
  const shoes = budget(), selected = [], omitted = [], seen = new Set(), counts = new Map();
  const exempt = new Set(policy.exact_anchor_exemptions);
  const solo = q.mode === 'shirt_only' || q.anchors.topwear === null;
  let noTie = 0, shirtOnly = 0;
  for (const row of out.all_qualified) {
    const o = row.outfit, clothing = root.HEWRSRebuildCore.clothingKey(o);
    const ids = Object.values(o).filter(Boolean);
    let reason;
    if (selected.length >= policy.target) reason = 'OPTION_LIST_LIMIT';
    else if (seen.has(clothing)) reason = 'DUPLICATE_CLOTHING_CONFIGURATION';
    else if (!shoes.canUse(o.shoe)) reason = 'WORK_SNEAKER_CAP';
    else if (!o.tie && policy.no_tie_cap !== null && noTie >= policy.no_tie_cap) reason = 'NO_TIE_OPTION_CAP';
    else if (!o.topwear && !solo && shirtOnly >= 2) reason = 'SHIRT_ONLY_OPTION_CAP';
    else for (const id of ids) {
      const max = id === o.tie ? policy.max_unanchored_tie : policy.max_other_unanchored;
      if (!exempt.has(id) && (counts.get(id) || 0) >= max) { reason = 'ITEM_CAP:'+id; break; }
    }
    if (reason) {
      omitted.push({...(row.id ? {id:row.id} : {}),key:root.HEWRSRebuildCore.outfitKey(o),reason,still_qualified:true});
      continue;
    }
    selected.push(row);
    shoes.count(o.shoe);
    seen.add(clothing);
    if (!o.tie) noTie++;
    if (!o.topwear) shirtOnly++;
    for (const id of ids) counts.set(id,(counts.get(id) || 0)+1);
  }
  return {...out,selected:copy(selected),omitted_from_list:omitted};
}
function installRanking() {
  const before = root.HEWRSPersonalizedRanking;
  if (before.denim_trousers_revision === REV) return;
  function create(options) {
    const ranker = before.create(options);
    if (!current(options.catalogue)) return ranker;
    return Object.freeze({...ranker,rank:(...args)=>limitReviewed(ranker.rank(...args))});
  }
  root.HEWRSPersonalizedRanking = Object.freeze({...before,create,denim_trousers_revision:REV});
}
function installCore(){
 prior.installCore();const before=root.HEWRSRebuildCore;
 if(before.denim_trousers_revision===REV)return;
 function create(catalogue){
  const base=before.create(catalogue);if(!current(catalogue))return base;
  function assess(o,q={},review,owner){const rule=tieGuard(o,q);return rule.allowed?base.assess(o,q,review,owner):excluded(o,rule);}
  function* enumerateClothing(q={}){for(const o of base.enumerateClothing(q))if(tieGuard(o,q).allowed)yield o;}
  function* enumerateFull(q={}){for(const o of base.enumerateFull(q))if(tieGuard(o,q).allowed)yield o;}
  function selectReviewed(entries,q={},owner={}){
   const allowed=entries.filter(e=>tieGuard(e.outfit,q).allowed),out=base.selectReviewed(allowed,q,owner);
   out.not_qualified.push(...entries.filter(e=>!tieGuard(e.outfit,q).allowed).map(e=>assess(e.outfit,q,e.review,owner)));return limitReviewed(out);
  }
  return Object.freeze({...base,assess,enumerateClothing,enumerateFull,selectReviewed});
 }
 root.HEWRSRebuildCore=Object.freeze({...before,create,denim_trousers_revision:REV});
}
function installSelector(){
 if(!root.HEWRSReviewedSelector)return;
 prior.installSelector();const before=root.HEWRSReviewedSelector;if(before.denim_trousers_revision===REV)return;
 function create(catalogue,reviews,rules){
  if(!current(catalogue))return before.create(catalogue,reviews,rules);
  const entries=copy(reviews.entries),keys=new Map(),ids=new Set();
  for(const entry of entries){
   const key=root.HEWRSRebuildCore.outfitKey(entry.outfit);need(!ids.has(entry.id)&&!keys.has(key),'Duplicate reviewed identity.');ids.add(entry.id);keys.set(key,entry);
   if(entry.issue22_history)need(prior.isHistoricalEntry(entry),'Unverified historical review cannot bypass source validation.');
  }
  const eligible=entries.filter(e=>!prior.isHistoricalEntry(e)),base=before.create(catalogue,{...reviews,entries:eligible},rules),core=root.HEWRSRebuildCore.create(catalogue);
  function inspect(outfit,q={},additional={}){
   const normal=base.inspect(outfit,q,additional);if(normal.hard_constraints.status!=='pass')return normal;
   const entry=keys.get(root.HEWRSRebuildCore.outfitKey(outfit));return prior.isHistoricalEntry(entry)?core.assess(outfit,q,entry.review):normal;
  }
  function select(q={},additional={}){const out=base.select(q,additional);out.not_qualified.push(...entries.filter(prior.isHistoricalEntry).map(e=>inspect(e.outfit,q,additional)));return out;}
  return Object.freeze({...base,select,inspect,entries:()=>copy(entries),getReview:id=>copy(entries.find(e=>e.id===id)||null),
   scope:base.scope+' Jeans and casual trousers are available for exploration. No new whole-outfit reviews were added.'});
 }
 root.HEWRSReviewedSelector=Object.freeze({...before,create,denim_trousers_revision:REV});
}
function installAssessment(){
 prior.installAssessment();const before=root.HEWRSImageAssessment;
 if(!before||before.denim_trousers_revision===REV)return;
 function create(options){
  if(!current(options.catalogue))return before.create(options);
  need(historicalData,'The retained PW003 catalogue is required to verify previous bundles.');
  const assetPaths={...options.assetPaths,...state.paths};
  const fresh=before.create({...options,assetPaths}),legacy=before.create({catalogue:historicalData.catalogue,
   ownerConstraints:historicalData.rules,baseReviews:historicalData.reviews,assetPaths:options.assetPaths});
  const guard=(outfit,target)=>need(tieGuard(outfit,target).allowed,'An owner restriction blocks this image assessment.');
  async function request(input){guard(input.outfit,input.target);return fresh.request(input);}
  async function verifyRequest(packet){
   guard(packet?.request?.outfit,packet?.request?.target);
   if(packet?.request?.catalogue_fingerprint===state.fingerprint)return fresh.verifyRequest(packet);
   const verified=await legacy.verifyRequest(packet);unchanged(verified.outfit);return verified;
  }
  async function verify(bundle,options={}){
   need(Array.isArray(bundle?.cases)&&bundle.cases.length,'An assessment bundle is required.');
   const fingerprints=new Set(bundle.cases.map(c=>c?.packet?.request?.catalogue_fingerprint));
   need(fingerprints.size===1,'Mixed historical/current source bundles are not supported.');
   if(fingerprints.has(state.fingerprint)){
    for(const c of bundle.cases)guard(c.packet.request.outfit,c.packet.request.target);
    return fresh.verify(bundle,options);
   }
   const checked=await legacy.verify(bundle,options),entries=checked.entries.map(rebind);
   return {...checked,entries,denim_trousers:{retained_source_verified:true,unchanged_outfits_rebound:entries.length,
    new_item_reviews_inherited:0,stored_bundle_modified:false}};
  }
  return Object.freeze({...fresh,request,verifyRequest,verify});
 }
 root.HEWRSImageAssessment=Object.freeze({...before,create,denim_trousers_revision:REV});
}
function installedModule(url){
 prior.installedModule(url);const path=url.split('?',1)[0];
 if(path==='hewrs-stage93-ranking-v2.js')installRanking();
 if(path.endsWith('/rebuild-core.js'))installCore();
 if(path.endsWith('/reviewed-selector.js'))installSelector();
 if(path.endsWith('/image-assessment.js'))installAssessment();
}
root.HEWRSIssue22Reviewed=Object.freeze({...prior,reviewData,discoveryFeatures,installCore,installSelector,installAssessment,installedModule,denim_trousers_revision:REV});
installCore();installSelector();
})(globalThis);
