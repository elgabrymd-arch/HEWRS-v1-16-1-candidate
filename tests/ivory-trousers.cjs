'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const {load,config,root,memoryStorage}=require('./ivory-trousers-loader.cjs');
const old=require('./issue22-loader.cjs');
const plain=x=>JSON.parse(JSON.stringify(x)),hash=file=>crypto.createHash('sha256').update(fs.readFileSync(root+'/'+file)).digest('hex');
const storage=memoryStorage(),baseline=old.load({index:false,storage}),oldc=baseline.connection;
const historical={blazerId:'B03',pantId:'PG002',shirtId:'DS001',state:'T001',shoeId:'shoe-11',watchId:null};
const oldRealm=x=>vm.runInContext('('+JSON.stringify(x)+')',baseline.g);
const historicalFavorites=baseline.g.HEWRSFavorites.create(oldc,baseline.g.HEWRS_INPUT_SHA256,storage);
historicalFavorites.add(oldRealm(historical),oldRealm({id:'favorite_historical_trouser',created_at:'2026-12-06T12:00:00.000Z'}));
const historicalFeedback=baseline.g.HEWRSOutfitFeedback.create({storage});historicalFeedback.hide(oldRealm(historical),{scope:'clothing',context:'all'});
const snapshot=()=>Object.fromEntries(Array.from({length:storage.length},(_,i)=>storage.key(i)).map(k=>[k,storage.getItem(k)]));
const beforeStorage=snapshot(),{g,connection:c}=load({storage}),realm=x=>vm.runInContext('('+JSON.stringify(x)+')',g);
const data=JSON.parse(fs.readFileSync(root+'/data/ivory-trousers.json','utf8'));
A.deepEqual(plain(g.HEWRS_IVORY_TROUSERS_DATA),data,'Data JSON/JS identity');
A.deepEqual(snapshot(),beforeStorage,'Additive intake does not migrate, clear or rewrite storage');
A.equal(hash('data/inputs.json'),'3e60ce18a0295c6801983ce91dda296efec458b275f523523dee1e3915db7516');
A.equal(c.blazerConnection.pantIds.length,25);A.equal(new Set(c.blazerConnection.pantIds).size,25);
A.equal(c.trouserProfiles.boundIds.length,16);A.deepEqual(plain(c.trouserProfiles.unboundIds),plain(oldc.trouserProfiles.unboundIds));
A.deepEqual(plain(c.trouserProfiles.report),plain(oldc.trouserProfiles.report),'Recovered 24-record source remains exact');
for(const id of oldc.blazerConnection.pantIds){
 A.deepEqual(plain(c.blazerConnection.knownPant(id)),plain(oldc.blazerConnection.knownPant(id)),'Historical physical record '+id);
 A.deepEqual(plain(c.trouserProfiles.record(id)),plain(oldc.trouserProfiles.record(id)),'Historical record crosswalk '+id);
 A.deepEqual(plain(c.trouserProfiles.binding(id)),plain(oldc.trouserProfiles.binding(id)),'Historical scoring crosswalk '+id);
}
for(const [id,feature]of oldc.features)A.deepEqual(plain(c.features.get(id)),plain(feature),'Preserved feature '+id);
A.equal(c.features.size,oldc.features.size+1);
for(const group of Object.keys(oldc.catalogue)){
 if(group==='pants'){A.deepEqual(plain(c.catalogue.pants.slice(0,-1)),plain(oldc.catalogue.pants));continue;}
 A.deepEqual(plain(c.catalogue[group]),plain(oldc.catalogue[group]),'Preserved catalogue '+group);
}
A.equal(c.catalogue.pants.at(-1).id,'pants-PW003');
A.equal(c.trouserProfiles.binding('PW003').profileId,'P08');
A.equal(c.trouserProfiles.binding('PW003').evidence.owner_approved_score,false);
A.equal(c.engine.get('P08').primary.family,'cream');A.equal(c.engine.get('P08').pattern.family,'solid');
A.equal(c.engine.get('P08').fibre_composition,null);A.deepEqual(data.feature.seasonal_restrictions,[]);
for(const field of ['brand','size','fit','front_construction','fibre_composition'])A.equal(data.binding.record[field],null,field+' stays unknown');
const selected=realm({...historical,pantId:'PW003'}),wear=c.createHistoryEvent(selected,realm({id:'wear_new_ivory',localDate:'2026-12-07'}));
A.equal(wear.items.pants.id,'pants-PW003');A.equal(wear.canonical_selection.pantId,'PW003');
A.equal(c.historyIds(realm(historical)).pants,'pants-PG002');
A.deepEqual(plain(c.validateSelection(realm({shirtOnly:true,pantId:'PW003',shirtId:'DS001',state:'NO_TIE',shoeId:'shoe-11',watchId:null}))),{shirtOnly:true,pantId:'PW003',shirtId:'DS001',state:'NO_TIE',shoeId:'shoe-11',watchId:null});
A.throws(()=>c.validateSelection(realm({...historical,pantId:'P08'})),/physical ID/,'Colour profile is never a physical garment');
const card=g.HEWRSOptionCards.create(c).model(selected),thumb=card.items.find(i=>i.role==='Trousers').image;
A.equal(thumb.sha256,data.thumbnail.sha256);A.equal(hash(thumb.src),thumb.sha256);A.equal(hash(data.binding.layer.url),data.binding.layer.sha256);
A.equal(c.hybrid.researchPreference.profile('pants-PW003').pattern.family,'solid');
A.equal(c.hybrid.researchPreference.profile('pants-PW003').primary.family,'cream');
const retainedFavorites=g.HEWRSFavorites.create(c,g.HEWRS_INPUT_SHA256,storage);
A.equal(retainedFavorites.exportText(),historicalFavorites.exportText());
retainedFavorites.add(selected,realm({id:'favorite_new_ivory',created_at:'2026-12-07T12:00:00.000Z'}));
A.equal(retainedFavorites.snapshot().items.length,2);A.equal(retainedFavorites.snapshot().items[0].selection.pantId,'PG002');
const feedback=g.HEWRSOutfitFeedback.create({storage});feedback.refresh();
A.equal(feedback.allowed(realm(historical),{occasion:'work'}),false);A.equal(feedback.allowed(selected,{occasion:'work'}),true,'Old physical trousers do not reject new PW003');
c.ownerFeedback.set(feedback);
const originalIndex=JSON.parse(fs.readFileSync(root+'/data/issue22-option-index.json','utf8')),
 index=JSON.parse(fs.readFileSync(root+'/data/ivory-trousers-index.json','utf8'));
A.deepEqual(index.groups.slice(0,originalIndex.groups.length),originalIndex.groups,'All existing index groups preserved');
const added=index.groups.slice(originalIndex.groups.length);A.equal(added.length,14);A.ok(added.every(x=>x.pantProfileId==='P08'));
for(const group of added)for(const row of group.rows.filter((_,n)=>n%113===0)){
 const result=c.engine.evaluate({topwearId:group.topwearId,shirtId:row[0],tieId:row[1]==='NO_TIE'?null:row[1],pantProfileId:'P08',context:{occasion:'work',requiredFormality:'any'},versionPolicy:'strict'});
 A.deepEqual(row,[row[0],row[1],result.score??null,result.display_score??null,result.candidate_eligible?1:0,result.status]);
}
const generation=[],examples=[];let rejectionVerified=false;
for(const style of ['AUTO','CLASSIC','HYBRID','MODERN']){
 const q=c.makeRequest(realm(config(style,{bottoms:{mode:'item',id:'PW003'},watch:{mode:'none'}})));
 const result=c.controller.generate(q,c.catalogue,[]);
 A.ok(result.options.length>0,style+' returns eligible PW003 outfits');A.equal(c.controller.verifyOptionSet(result.options,q),true);
 for(const option of result.options){
  const s=c.selectionFromOption(option,q).selection;A.equal(s.pantId,'PW003');A.equal(option.items.pants.id,'pants-PW003');
  A.equal(option._hewrsConnected.compatibility.ids.pant_profile,'P08');
  A.equal(option._hewrsConnected.compatibility.foundation.status,'new_foundation_estimate');
  A.equal(g.HEWRSOutfitFeedback.ownerRuleCheck(s,{context:q.context}).allowed,true);
  if(style!=='AUTO')A.equal(option._hewrsConnected.compatibility.style.classification,style);
 }
 generation.push({style,returned:result.options.length});
 examples.push({style,selection:plain(c.selectionFromOption(result.options[0],q).selection),score:result.options[0]._hewrsConnected.compatibility.display_score});
 if(!rejectionVerified){
  const rejected=c.selectionFromOption(result.options[0],q).selection;feedback.hide(rejected,{scope:'clothing',context:'all'});
  const retry=c.controller.generate(q,c.catalogue,[]),key=g.HEWRSOutfitFeedback.key(rejected,'clothing');
  A.ok(retry.options.every(o=>g.HEWRSOutfitFeedback.key(c.selectionFromOption(o,q).selection,'clothing')!==key),'New trouser outfits obey persistent clothing rejection');
  A.equal(c.controller.verifyOptionSet(retry.options,q),true);rejectionVerified=true;
 }
}
let policyCases=0;
for(const id of ['B01','B06','B10','B11'])for(const style of ['AUTO','CLASSIC','HYBRID','MODERN']){
 const s={blazerId:id,pantId:'PW003',shirtId:'DS001',state:'T022',shoeId:'shoe-11',watchId:null};
 const rule=g.HEWRSOutfitFeedback.ownerRuleCheck(s,{context:{occasion:'work',executiveStyle:style}});
 A.equal(rule.allowed,false);A.ok(rule.reasons.some(r=>r.id==='OWNER-'+id+'-NO-TIE'));policyCases++;
}
A.ok(g.HEWRSOutfitFeedback.ownerRuleCheck({...plain(selected),blazerId:'B11',state:'NO_TIE',shoeId:'shoe-1'}).reasons.some(r=>r.id==='OWNER-B11-FOOTWEAR'));
const historicalScore={topwearId:'B03',shirtId:'DS001',tieId:null,pantProfileId:'P01',context:{occasion:'work',requiredFormality:'any'},versionPolicy:'strict'};
A.deepEqual(plain(c.engine.evaluate(historicalScore)),plain(oldc.engine.evaluate(historicalScore)),'Existing numerical compatibility unchanged');
console.log('IVORY_TROUSERS='+JSON.stringify({passed:true,physical_trousers:25,new_id:'PW003',new_profile:'P08',historical_physical_records_preserved:24,
 historical_index_groups_preserved:originalIndex.groups.length,new_cached_groups:added.length,new_cached_rows:index.ivory_trousers.additional_rows,
 source_asset_verified:true,distinct_history_and_favorites:true,rejection_verified:rejectionVerified,owner_policy_cases:policyCases,generation,examples}));
