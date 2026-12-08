/* PW003 joins local exploration under a new source identity. Existing review
 * judgments and saved bundles remain unchanged; no new review is created.
 * The retained Issue 22 exchange verifies historical evidence before an
 * unchanged outfit can be rebound to this additive catalogue.
 */
(function(root){'use strict';
const prior=root.HEWRSIssue22Reviewed,patch=root.HEWRS_ISSUE22_REVIEWED_OVERLAY,
 copy=x=>structuredClone(x),need=(ok,message)=>{if(!ok)throw Error(message);},
 REV='hewrs.ivory-trousers.reviewed.v1';
need(prior&&root.HEWRSIvoryTrousers&&patch,'PW003 reviewed source dependencies are missing.');
const intake=root.HEWRSIvoryTrousers.record(),id=intake.physical_id;
need(id==='PW003'&&intake.asset_status==='REGISTERED','PW003 reviewed source is not registered.');
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
async function hash(x){need(root.crypto?.subtle,'Secure hashing is required for PW003 review sources.');return [...new Uint8Array(await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(x))))].map(v=>v.toString(16).padStart(2,'0')).join('');}
let prepared=null,state=null,historicalData=null;
async function prepare(){
 if(prepared)return prepared;
 prepared=(async()=>{
  const layer=intake.binding.layer,photo=intake.source_photo;
  const record={id,category:'pants',history_id:intake.binding.historyId,label:intake.binding.label,active:true,
   photo_status:'owner_photo_observed_front_inferred',evidence_status:'owner_photo_with_registered_inferred_front',source_conflict:false,
   source:{binding:copy(intake.binding),feature:copy(intake.feature),owner_photo:copy(photo)},
   rendering:{registered:true},legacy_profile_id:null,
   visual_dna:{schema:'hewrs.rebuild.visual-dna.v1',id,category:'pants',revision:intake.revision,label:intake.binding.label,
    status:'new_owner_garment_unreviewed_outfits',
    evidence:{kind:'owner_photo_and_photo_referenced_registered_front',direct_image_inspection:true,
     source_photo_sha256:photo.sha256,original_photo_retained_in_repository:false,
     source_images:[{role:'photo_referenced_registered_front',repository_path:layer.url,sha256:layer.sha256,dimensions:[996,2748]}],
     physical_colour_calibrated:false,all_images_are_original_owner_photos:false,
     inspection_scope:'The owner photograph shows folded rear-facing trousers. The registered front depiction and avatar fit are inferred.'},
    observed:{colour:{dominant:'ivory / off-white',temperature:'warm-neutral',relative_value:'very light',scope:'photo_interpretation_under_indoor_lighting_not_colorimetry'},
     pattern:{family:'solid',distance_reading:'solid',measured_repeat_mm:null},
     surface:{visible_texture:'smooth; low sheen',fibre_composition:null,weight_gsm:null},
     construction:{visible:intake.binding.record.details,physical_fit:null,front_construction:null}},
    item_specific_record:{identity:copy(intake.binding.record),record_status:'new_owner_photo_observation_not_outfit_approval'},
    uncertainty:copy(intake.feature.authority_notes),automatic_season_exclusions:[],new_pair_scores:[],new_outfit_scores:[],owner_approval_added:false}};
  record.source_fingerprint=await hash(record);
  const feature={id,category:'pants',source_fingerprint:record.source_fingerprint,label:record.label,
   provenance_paths:['visual_dna.observed.colour','visual_dna.observed.pattern','visual_dna.observed.surface','visual_dna.observed.construction'],
   dominant_text:'Ivory / off-white',dominant_families:['white','beige'],accent_families:[],value_ordinal:4,
   value_basis:'very_light_photo_interpretation_not_measurement',pattern_family:'solid',pattern_contrast:0,pattern_scale:0,
   surface_sheen:null,surface_texture:null,utility_construction:null,structured_construction:null,
   footwear_type:null,sole_bulk:null,sole_contrast:null,no_tie_only:false,
   uncertainty:['Exact shade is not calibrated; fabric, fit and hidden front construction are unverified.'],
   unknowns_remain_unknown:true,pattern_coverage:0,encoding_revision:REV,
   encoding_basis:'Photo-derived descriptors guide exploration only; they are not an outfit review or approval.'};
  const fingerprint=await hash({schema:'hewrs.additive-reviewed-catalogue.v1',revision:REV,
   parent_catalogue_fingerprint:patch.catalogue_fingerprint,source_lock:intake.source_lock,record,feature});
  state=freeze({record,feature,fingerprint});return state;
 })().catch(error=>{prepared=null;throw error;});
 return prepared;
}
function current(catalogue){return !!state&&catalogue?.fingerprint===state.fingerprint;}
function unchanged(outfit){
 need(historicalData,'Retained reviewed catalogue is unavailable.');
 for(const garment of Object.values(outfit||{}).filter(Boolean)){
  need(garment!==id&&historicalData.catalogue.records.some(r=>r.id===garment),'New PW003 cannot inherit a historical assessment.');
 }
}
function rebind(entry){
 unchanged(entry.outfit);
 need(entry.review?.catalogue_fingerprint===patch.catalogue_fingerprint,'Historical assessment was not verified against the retained current catalogue.');
 const value=copy(entry);value.review.catalogue_fingerprint=state.fingerprint;
 value.ivory_source_rebind={revision:REV,parent_catalogue_fingerprint:patch.catalogue_fingerprint,
  unchanged_garment_sources:true,new_review:false,new_owner_approval:false};return value;
}
async function reviewData(input){
 const base=await prior.reviewData(input);await prepare();
 need(base.catalogue.fingerprint===patch.catalogue_fingerprint&&!base.catalogue.records.some(r=>r.id===id),'Unexpected PW003 reviewed baseline or duplicate garment.');
 historicalData=freeze(copy(base));
 const data=copy(base);
 data.catalogue={...data.catalogue,revision:REV,parent_fingerprint:base.catalogue.fingerprint,fingerprint:state.fingerprint,
  records:[...data.catalogue.records,copy(state.record)],visual_dna_records:data.catalogue.records.filter(r=>r.visual_dna).length+1,
  additive_intake:{revision:intake.revision,ids:[id],whole_outfit_reviews_added:0}};
 data.rules={...data.rules,catalogue_fingerprint:state.fingerprint};
 data.reviews={...data.reviews,catalogue_fingerprint:state.fingerprint,
  entries:data.reviews.entries.map(e=>prior.isHistoricalEntry(e)?e:rebind(e))};
 data.ivory_trousers={revision:REV,physical_id:id,parent_catalogue_fingerprint:base.catalogue.fingerprint,
  existing_records_unchanged:true,whole_outfit_reviews_added:0,new_owner_approvals:0};
 installAssessment();return data;
}
async function discoveryFeatures(input){
 const base=await prior.discoveryFeatures(input);await prepare();
 need(base.catalogue_fingerprint===patch.catalogue_fingerprint&&!base.records.some(r=>r.id===id),'Unexpected PW003 discovery baseline or duplicate feature.');
 return {...copy(base),catalogue_fingerprint:state.fingerprint,parent_catalogue_fingerprint:base.catalogue_fingerprint,
  revision:REV,records:[...copy(base.records),copy(state.feature)]};
}
function tieGuard(outfit,request={}){return root.HEWRSIssue22Matching.tieRuleCheck(outfit,{context:request});}
function excluded(outfit,rule){return {outfit:copy(outfit),hard_constraints:{status:'excluded',reasons:rule.reasons.map(r=>r.id)},reviewable:false,recommendable:false,selection_score:null};}
function installCore(){
 prior.installCore();const before=root.HEWRSRebuildCore;
 if(before.ivory_trousers_revision===REV)return;
 function create(catalogue){
  const base=before.create(catalogue);if(!current(catalogue))return base;
  function assess(o,q={},review,owner){const rule=tieGuard(o,q);return rule.allowed?base.assess(o,q,review,owner):excluded(o,rule);}
  function* enumerateClothing(q={}){for(const o of base.enumerateClothing(q))if(tieGuard(o,q).allowed)yield o;}
  function* enumerateFull(q={}){for(const o of base.enumerateFull(q))if(tieGuard(o,q).allowed)yield o;}
  function selectReviewed(entries,q={},owner={}){
   const allowed=entries.filter(e=>tieGuard(e.outfit,q).allowed),out=base.selectReviewed(allowed,q,owner);
   out.not_qualified.push(...entries.filter(e=>!tieGuard(e.outfit,q).allowed).map(e=>assess(e.outfit,q,e.review,owner)));return out;
  }
  return Object.freeze({...base,assess,enumerateClothing,enumerateFull,selectReviewed});
 }
 root.HEWRSRebuildCore=Object.freeze({...before,create,ivory_trousers_revision:REV});
}
function installSelector(){
 if(!root.HEWRSReviewedSelector)return;
 prior.installSelector();const before=root.HEWRSReviewedSelector;if(before.ivory_trousers_revision===REV)return;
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
   scope:base.scope+' PW003 is available for exploration; no new whole-outfit assessment was supplied.'});
 }
 root.HEWRSReviewedSelector=Object.freeze({...before,create,ivory_trousers_revision:REV});
}
function installAssessment(){
 prior.installAssessment();const before=root.HEWRSImageAssessment;
 if(!before||before.ivory_trousers_revision===REV)return;
 function create(options){
  if(!current(options.catalogue))return before.create(options);
  need(historicalData,'PW003 requires the retained reviewed catalogue for old-bundle verification.');
  const assetPaths={...options.assetPaths,...patch.assetPaths,[intake.binding.layer.sha256]:intake.binding.layer.url};
  const fresh=before.create({...options,assetPaths}),legacy=before.create({catalogue:historicalData.catalogue,
   ownerConstraints:historicalData.rules,baseReviews:historicalData.reviews,assetPaths:options.assetPaths});
  const guard=(outfit,target)=>need(tieGuard(outfit,target).allowed,'Owner no-tie restriction blocks this image assessment.');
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
   return {...checked,entries,ivory_trousers:{retained_source_verified:true,unchanged_outfits_rebound:entries.length,
    new_item_reviews_inherited:0,stored_bundle_modified:false}};
  }
  return Object.freeze({...fresh,request,verifyRequest,verify});
 }
 root.HEWRSImageAssessment=Object.freeze({...before,create,ivory_trousers_revision:REV});
}
function installedModule(url){
 prior.installedModule(url);const path=url.split('?',1)[0];
 if(path.endsWith('/rebuild-core.js'))installCore();
 if(path.endsWith('/reviewed-selector.js'))installSelector();
 if(path.endsWith('/image-assessment.js'))installAssessment();
}
root.HEWRSIssue22Reviewed=Object.freeze({...prior,reviewData,discoveryFeatures,installCore,installSelector,installAssessment,installedModule,ivory_trousers_revision:REV});
root.HEWRSIvoryTrousersReviewed=Object.freeze({revision:REV,prepare,
 state:()=>state?copy({catalogue_fingerprint:state.fingerprint,record:state.record,feature:state.feature}):null});
installCore();installSelector();
})(globalThis);
