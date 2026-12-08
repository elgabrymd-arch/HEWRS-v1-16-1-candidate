/* Append-only PW003 intake. All 24 historical physical trousers, source
 * bindings, frozen scores, wardrobe IDs and storage contracts remain exact.
 * P08 is a new photo-derived colour profile with explicitly modeled scores.
 */
(function(root){'use strict';
const copy=x=>structuredClone(x),need=(ok,message)=>{if(!ok)throw Error(message);};
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const d=freeze(copy(root.HEWRS_IVORY_TROUSERS_DATA)),additional=root.HEWRSAdditionalBlazers,
 profiles=root.HEWRSTrouserProfiles,corrections=root.HEWRSSourceCorrections;
need(d?.schema==='hewrs.ivory-trousers.v1'&&d.source_lock===root.HEWRS_INPUT_SHA256,'Wrong ivory-trouser intake source.');
need(d.physical_id==='PW003'&&d.pant_profile_id==='P08'&&d.binding.id==='PW003'&&d.binding.historyId==='pants-PW003'&&d.feature.id==='P08','Wrong new physical trouser identity.');
need(additional&&profiles&&corrections,'Ivory-trouser source dependencies are missing.');
const id=d.physical_id,profileId=d.pant_profile_id,historyId=d.binding.historyId,indexCache=new WeakMap();
function registered(){
 const a=d.binding.layer;
 need(d.asset_status==='REGISTERED'&&a&&/^[a-f0-9]{64}$/.test(a.sha256)&&a.rect?.join(',')==='0,0,996,2748'&&
  a.url==='assets/ivory-trousers/PW003-render-'+a.sha256.slice(0,16)+'.png','PW003 needs its own registered 996 by 2748 render.');
 need(d.feature.asset_binding?.registered_layer_sha256===a.sha256&&d.feature.asset_binding?.source_photo_sha256===d.source_photo.sha256,'PW003 render provenance differs from its DNA.');
 return a;
}
function extendInputs(input){
 const out=additional.extendInputs(input);
 need(!out.features.records.some(r=>r.id===profileId)&&!out.originalCatalogue.pants.some(r=>r.id===historyId),'Ivory-trouser ID already exists; no existing garment may be replaced.');
 out.features.records.push(copy(d.feature));return out;
}
function extendContract(input){
 const out=additional.extendContract(input),layer=registered();
 need(!Object.hasOwn(out.pants,id),'PW003 cannot replace an existing physical trouser.');
 out.pants[id]=copy(d.binding);out.assetPaths[layer.sha256]=layer.url;
 out.ivory_trousers_revision=d.revision;return out;
}
function foundation(top,pants,spec){
 if(pants.id!==profileId)return additional.foundation(top,pants,spec);
 const result=root.HEWRSEnsembleCompletion.pairScore(top,pants,spec);
 if(!Number.isFinite(result.score))return {status:'unknown',score:null,reason:'Insufficient source facts for the new ivory foundation.'};
 return {...result,status:'new_foundation_estimate',blazer_id:top.id,pant_profile_id:profileId,scale_max:10,
  frozen:false,owner_approved:false,source_revision:d.revision,source_photo_sha256:d.source_photo.sha256,
  method:'Existing generic pairScore applied to new photo-derived ivory P08; unverified material and fit remain unknown.',not_a_frozen_judgment:true};
}
function createProfiles(blazers,inputs,source){
 registered();need(blazers.pants[id]&&JSON.stringify(blazers.pants[id])===JSON.stringify(d.binding),'PW003 physical record changed.');
 const historical=copy(blazers);delete historical.pants[id];
 const base=profiles.create(historical,inputs,source),layer=d.binding.layer;
 need(base.records[id]===undefined&&!Object.hasOwn(base.records,profileId),'New trouser collides with historical source identity.');
 const row=freeze({physical_id:id,app_id:historyId,brand:null,source_description:d.binding.record.shade,
  details:d.binding.record.details,source_colorway:d.binding.colorway,asset_sha256:layer.sha256,active:true,
  profile_id:profileId,profile_label:d.feature.description,state:'NEW_OWNER_PHOTO_PROFILE',
  mapping_kind:'EXACT_NEW_PHYSICAL_GARMENT_TO_DISTINCT_IVORY_PROFILE',candidate_profile_for_review:null,
  reason:'New PW003 is registered to distinct ivory P08; no old shade or physical ID is reused.',dna:copy(d.binding.record.dna)});
 const binding=freeze({physicalId:historyId,profileId,reviewedForLocalTest:true,evidence:{source_id:'data/ivory-trousers.json',
  source_photo_sha256:d.source_photo.sha256,source_revision:d.revision,locator:'binding',source_state:row.state,
  mapping_kind:row.mapping_kind,reason:row.reason,owner_approved_score:false,calculation_authority:d.matching.authority}});
 function record(physicalId){return physicalId===id?row:base.record(physicalId);}
 function getBinding(physicalId){return physicalId===id?copy(binding):base.binding(physicalId);}
 function checkQuery(q,physicalId){
  if(physicalId!==id)return base.checkQuery(q,physicalId);
  const supplied=q.pantBindings||[];
  return Array.isArray(supplied)&&supplied.length===1&&root.HEWRSConnectedContract.stable(supplied[0])===root.HEWRSConnectedContract.stable(binding)?null:'PW003 binding or source evidence changed.';
 }
 return Object.freeze({...base,record,binding:getBinding,checkQuery,records:freeze({...base.records,[id]:row}),
  boundIds:Object.freeze([...base.boundIds,id]),unboundIds:base.unboundIds,
  additionalReport:freeze({revision:d.revision,physical_records:1,distinct_profiles:1,historical_source_report_unchanged:true})});
}
function rowsFor(connection,topwearId){
 const rows=[];
 for(const shirtId of connection.blazerConnection.data.available_shirts){
  for(const state of connection.manifest.shirts[shirtId].available_modes){
   if(state==='REFERENCE')continue;
   const result=connection.engine.evaluate({topwearId,shirtId,tieId:state==='NO_TIE'?null:state,pantProfileId:profileId,
    context:{occasion:'work',requiredFormality:'any'},versionPolicy:'strict'});
   rows.push([shirtId,state,result.score??null,result.display_score??null,result.candidate_eligible?1:0,result.status]);
  }
 }
 return rows;
}
function indexGroup(connection,topwearId){return {topwearId,pantProfileId:profileId,rows:rowsFor(connection,topwearId),
 source_revision:d.revision,foundation:'new_photo_derived_model_estimate_not_frozen'};}
function extendIndex(index,connection){
 let per=indexCache.get(index);if(!per){per=new WeakMap();indexCache.set(index,per);}if(per.has(connection))return per.get(connection);
 const preexisting=index.groups.filter(group=>group.pantProfileId===profileId);
 if(preexisting.length)need(index.ivory_trousers?.revision===d.revision&&index.ivory_trousers.source_photo_sha256===d.source_photo.sha256,'New ivory index and photograph differ.');
 const inherited=additional.extendIndex(index,connection),groups=[...inherited.groups],added=[];
 for(const topwearId of connection.blazerConnection.availableIds){
  const matches=groups.filter(group=>group.topwearId===topwearId&&group.pantProfileId===profileId);
  need(matches.length<=1,'Duplicate ivory matching group: '+topwearId);
  if(!matches.length){const group=indexGroup(connection,topwearId);groups.push(group);added.push(group);}
 }
 const result={...inherited,groups,ivory_trousers:{revision:d.revision,physical_id:id,pant_profile_id:profileId,
  source_photo_sha256:d.source_photo.sha256,authority:d.matching.authority,additional_dynamic_groups:added.length,
  added_dynamic_rows:added.reduce((n,group)=>n+group.rows.length,0),historical_source_groups_unchanged:true}};
 per.set(connection,result);return result;
}
function profile(row,p){
 const out=corrections.profile(row,p);if(row.id!==historyId)return out;
 return {...out,pattern:{family:'solid',scale:0,contrast:0,quiet:true,compound:false,layers:['solid'],wording:'Solid',measurement:false},
  surface:d.feature.texture_text,construction:d.feature.construction_text,source:copy(d.feature.source),
  interpretation:'Photo-observed ivory trousers; material, fit and unseen front construction remain unverified.',ivory_trousers_revision:d.revision};
}
function installThumbnails(){
 const manifest=root.HEWRS_OPTION_CARD_THUMBNAILS,t=d.thumbnail;
 need(manifest?.source_lock===d.source_lock&&manifest.pants,'Wrong source for PW003 thumbnail.');
 need(t&&/^[a-f0-9]{64}$/.test(t.sha256)&&t.src==='ui/option-cards/'+t.sha256+'.png','PW003 has no source-bound thumbnail.');
 need(!Object.hasOwn(manifest.pants,id),'PW003 thumbnail already installed.');
 root.HEWRS_OPTION_CARD_THUMBNAILS={...manifest,pants:{...manifest.pants,[id]:copy(t)},ivory_trousers_revision:d.revision};
}
function decorateDetails(body,row,group){
 if(group!=='pants'||row?.id!==id)return false;
 const doc=body.ownerDocument,t=d.thumbnail,dna=d.binding.record.dna;
 const image=doc.createElement('img');image.className='lb-detail-picture';image.src=t.src;
 image.alt='PW003 — photo-based ivory trouser front rendering';image.width=t.width;image.height=t.height;
 image.dataset.sourceId=id;image.dataset.sourceSha256=t.sha256;
 image.onerror=()=>{image.hidden=true;};
 const heading=doc.createElement('h4');heading.textContent='Garment DNA';
 const table=doc.createElement('dl');table.dataset.garmentDna=id;
 for(const [label,value]of [['Colour','Ivory / off-white'],['Pattern','Solid'],['Surface','Smooth; low sheen'],
  ['Waist','Belt loops; gathered waistband section'],['Rear pocket','Flap with tonal button'],['Hem','Plain; no cuff']]){
  const term=doc.createElement('dt'),description=doc.createElement('dd');term.textContent=label;description.textContent=value;table.append(term,description);
 }
 const note=doc.createElement('p');note.className='fx-caption';
 note.textContent='Shade assessed from your photograph under indoor lighting. Fabric composition, brand, size, fit and hidden front details are unconfirmed. The front rendering uses the registered avatar shape.';
 body.append(image,heading,table,note);return true;
}
root.HEWRSAdditionalBlazers=Object.freeze({...additional,extendInputs,extendContract,foundation,extendIndex});
root.HEWRSTrouserProfiles=Object.freeze({...profiles,create:createProfiles});
root.HEWRSSourceCorrections=Object.freeze({...corrections,profile});
root.HEWRSIvoryTrousers=Object.freeze({revision:d.revision,id,profileId,registered,indexGroup,installThumbnails,decorateDetails,
 record:()=>copy(d),indexAuthority:d.matching.authority});
})(globalThis);
