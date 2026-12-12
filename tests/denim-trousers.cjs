'use strict';
const A = require('node:assert/strict'),fs = require('node:fs'),vm = require('node:vm'),crypto = require('node:crypto');
const {load,config,root,memoryStorage} = require('./denim-loader.cjs');
const storage=memoryStorage(), old=require('./ivory-trousers-loader.cjs').load({index:false,storage});
const snapshot=()=>Array.from({length:storage.length},(_,i)=>[storage.key(i),storage.getItem(storage.key(i))]);
const plain=x=>JSON.parse(JSON.stringify(x)), item=id=>({mode:'item',id});
const realm=(g,x)=>vm.runInContext('('+JSON.stringify(x)+')',g);
const sha=name=>crypto.createHash('sha256').update(fs.readFileSync(root+'/'+name)).digest('hex');
const previous={blazerId:'B03',pantId:'PW003',shirtId:'DS001',state:'NO_TIE',shoeId:'shoe-11',watchId:null};
const fav=old.g.HEWRSFavorites.create(old.connection,old.g.HEWRS_INPUT_SHA256,storage);
fav.add(realm(old.g,previous),{id:'favorite_previous',created_at:'2026-12-10T10:00:00.000Z'});
const hidden=old.g.HEWRSOutfitFeedback.create({storage});
hidden.hide(realm(old.g,previous),{scope:'clothing',context:'all'});
const before = snapshot(), {g,connection:c}=load({storage}), j=g.HEWRSDenimTrousers;
const inApp=x=>realm(g,x);
A.deepEqual(snapshot(),before);
A.equal(sha('data/inputs.json'),g.HEWRS_INPUT_SHA256);
A.deepEqual(plain(g.HEWRS_DENIM_TROUSERS_DATA),require('../data/denim-trousers.json'));
A.equal(j.ids.length,9);
// The two independent colour parsers group orange hues under "rust".
// The lightness and low chroma distinguish this pair from dark rust.
const apricot=j.record('PJ002'), orange=c.engine.get('P10').primary;
A.equal(apricot.source_photo.sha256,'42a0b80e9a8487766ef38005db245d28519128042c9a74ceffad8150c675137b');
A.equal(apricot.binding.record.dna.color_family,'orange');
A.equal(apricot.binding.record.shade,apricot.feature.primary_text);
A.equal(orange.family,'rust');
A.equal(orange.value,4);
A.equal(orange.temperature,'warm');
const shade=c.hybrid.researchPreference.profile('pants-PJ002').primary;
A.equal(shade.hue,orange.hue);
A.ok(shade.value>=4 && shade.saturation<0.35);
A.equal(j.record('PJ006').binding.label,'Stone taupe panel jeans');
A.equal(c.blazerConnection.pantIds.length,34);
A.equal(c.trouserProfiles.boundIds.length,25);
A.deepEqual(plain(c.trouserProfiles.unboundIds),plain(old.connection.trouserProfiles.unboundIds));
for(const id of old.connection.blazerConnection.pantIds) {
  A.deepEqual(plain(c.blazerConnection.knownPant(id)),plain(old.connection.blazerConnection.knownPant(id)));
  A.deepEqual(plain(c.trouserProfiles.binding(id)),plain(old.connection.trouserProfiles.binding(id)));
}
const ui=g.HEWRSFaceliftModel.create(c);
const accessible=new Set(ui.rows.bottoms.map(row=>row.id));
const obsolete = g.HEWRS_INPUTS.originalCatalogue.jeans;
A.equal(obsolete.length,21);
A.deepEqual(plain(c.catalogue.jeans),[],'Archived jeans cannot appear in the live catalogue');
for(const {id} of obsolete) {
  A.ok(!j.has(id)&&!accessible.has(id)&&!c.trouserProfiles.boundIds.includes(id));
  A.throws(()=>c.makeRequest(inApp(config('AUTO',{bottoms:item(id)}))),/unsupported exact bottoms/);
  A.throws(()=>c.validateSelection(inApp({...previous,pantId:id})),/physical ID/);
}
const cards=g.HEWRSOptionCards.create(c),favorites=g.HEWRSFavorites.create(c,g.HEWRS_INPUT_SHA256,storage);
A.equal(favorites.exportText(),fav.exportText());
const feedback=g.HEWRSOutfitFeedback.create({storage});
feedback.refresh(); c.ownerFeedback.set(feedback);
A.equal(feedback.allowed(inApp(previous),{occasion:'work'}),false);
const ctx={occasion:'dinner',owner_use_case:'summer_weekend_dinner'};
const verified={historical:25,ignoredLegacy:obsolete.length,jeans:0,checkedCacheRows:0};
for(const id of j.ids) {
  const source=j.record(id), profile=j.profileId(id), s=inApp({...previous,pantId:id});
  A.equal(source.binding.historyId,'pants-'+id);
  A.ok(accessible.has(id) && c.trouserProfiles.boundIds.includes(id));
  A.equal(c.trouserProfiles.binding(id).profileId,profile);
  A.equal(c.trouserProfiles.binding(id).evidence.owner_approved_score,false);
  A.equal(c.historyIds(s).pants,'pants-'+id);
  A.equal(c.createHistoryEvent(s,{id:'wear_'+id,localDate:'2026-12-11'}).items.pants.id,'pants-'+id);
  A.equal(c.engine.get(profile).primary.measurement,false);
  A.notEqual(c.hybrid.researchPreference.profile('pants-'+id).primary.family,'unknown');
  A.equal(c.hybrid.researchPreference.profile('pants-'+id).source.sha256,source.source_photo.sha256);
  A.equal(c.validateSelection(inApp({shirtOnly:true,pantId:id,shirtId:'DS001',state:'NO_TIE',shoeId:'shoe-11',watchId:null})).pantId,id);
  A.throws(()=>c.validateSelection(inApp({...previous,pantId:profile})),/physical ID/);
  A.equal(c.trouserProfiles.checkQuery({pantBindings:[c.trouserProfiles.binding(id)]},id),null);
  A.ok(c.trouserProfiles.checkQuery({pantBindings:[c.trouserProfiles.binding('PW003')]},id));
  const thumbnail=cards.model(s).items.find(x=>x.role==='Trousers').image;
  A.equal(sha(thumbnail.src),source.thumbnail.sha256);
  A.equal(sha(j.registered(id).url),source.binding.layer.sha256);
  A.ok(feedback.allowed(s,{occasion:'work'}));
  favorites.add(s,{id:'favorite_'+id,created_at:'2026-12-11T10:00:00.000Z'});
  const rule=(extra,context=ctx)=>g.HEWRSOutfitFeedback.ownerRuleCheck({...s,...extra},{context}).allowed;
  A.equal(rule({blazerId:'B01'}),!['PJ003','PJ005'].includes(id));
  A.equal(rule({blazerId:'B01'},{occasion:'work'}),false);
  A.equal(rule({blazerId:'B01'},{occasion:'dinner'}),false);
  A.equal(rule({blazerId:'B01',shoeId:'shoe-1'}),false);
  for(const blazerId of ['B01','B06','B10','B11']) A.equal(rule({blazerId,state:'T021'}),false);
  A.equal(rule({blazerId:'B11',shoeId:'shoe-1'}),false);
  const q=(style,p={},formality='any')=>c.makeRequest(inApp({...config(style,{bottoms:item(id),...p}),formality}));
  A.equal(q('AUTO').prefs.tie.mode,'none');
  A.equal(q('CLASSIC').prefs.tie.mode,'any');
  A.equal(q('MODERN',{tie:item('T003')}).prefs.tie.id,'T003');
  A.equal(q('CLASSIC',{tie:{mode:'none'}}).prefs.tie.mode,'none');
  A.equal(q('HYBRID',{tie:{mode:'family',id:'navy'}}).prefs.tie.id,'navy');
  A.equal(q('AUTO',{},'tie_required').prefs.tie.mode,'any');
  verified.jeans++;
}
A.equal(favorites.snapshot().items.length,10);
A.equal(favorites.snapshot().items[0].selection.pantId,'PW003');
const index=g.HEWRSShirtSourceRecovery.extendIndex(g.HEWRSAdditionalBlazers.extendIndex(g.HEWRS_OPTION_INDEX,c),c);
A.equal(index.denim.groups,135);
A.equal(index.denim.rows,298620);
for(const group of index.groups.filter(x=>x.source_revision===j.revision)) {
  const rows=group.rows;
  for(let i=0;i<rows.length;i+=183) {
    const [shirtId,state]=rows[i];
    const r=c.engine.evaluate({topwearId:group.topwearId,shirtId,tieId:state==='NO_TIE'?null:state,
      pantProfileId:group.pantProfileId,context:{occasion:'work',requiredFormality:'any'},versionPolicy:'strict'});
    A.deepEqual(plain(rows[i]),[shirtId,state,r.score??null,r.display_score??null,r.candidate_eligible?1:0,r.status]);
    verified.checkedCacheRows++;
  }
}
const request=c.makeRequest(inApp(config('AUTO',{bottoms:item('PJ004'),watch:{mode:'none'}})));
const generated=c.controller.generate(request,c.catalogue,[]);
const rejected=generated.options[0]._hewrsConnected.canonical_selection;
feedback.hide(rejected,{scope:'clothing',context:'all'});
const retry=c.controller.generate(request,c.catalogue,[]);
A.equal(retry.options.length,20);
A.ok(c.controller.verifyOptionSet(retry.options,request));
A.ok(retry.options.every(o=>g.HEWRSOutfitFeedback.key(o._hewrsConnected.canonical_selection,'clothing')!==
  g.HEWRSOutfitFeedback.key(rejected,'clothing')));
console.log('DENIM_REGRESSION='+JSON.stringify({...verified,passed:true,rejectedClothingExcluded:true}));
