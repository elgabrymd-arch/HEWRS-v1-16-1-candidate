'use strict';
/* Local source/identity tests only. No provider call, completed assessment,
 * owner approval, or persistent browser record is created by this test. */
const A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const {load,memoryStorage,root}=require('./ivory-trousers-loader.cjs');
const read=name=>JSON.parse(fs.readFileSync(root+'/'+name,'utf8')),plain=x=>JSON.parse(JSON.stringify(x));
async function main(){
 const storage=memoryStorage(),{g,connection,run}=load({index:false,storage});Object.assign(g,{TextEncoder,atob,btoa});
 const realm=x=>vm.runInContext('('+JSON.stringify(x)+')',g),base=read('feedback-candidate/reviewed/review-data.json'),
  semanticBase=read('feedback-candidate/reviewed/discovery-features.json'),bundle=read('feedback-candidate/reviewed/completed-image-assessments.json'),
  paths=read('feedback-candidate/reviewed/assessment-asset-paths.json'),dna=read('data/ivory-trousers.json');
 const originals=[base,semanticBase,bundle].map(JSON.stringify);
 run('feedback-candidate/reviewed/rebuild-core.js');run('data/issue22-reviewed-overlay.js');run('src/issue22-reviewed-data.js');
 run('feedback-candidate/reviewed/image-assessment.js');
 const old=g.HEWRSIssue22Reviewed,oldData=await old.reviewData(realm(base)),oldSemantic=await old.discoveryFeatures(realm(semanticBase));
 const oldExchange=g.HEWRSImageAssessment.create({catalogue:oldData.catalogue,ownerConstraints:oldData.rules,baseReviews:oldData.reviews,assetPaths:realm(paths)});
 const previouslyChecked=await oldExchange.verify(realm(bundle));
 run('src/ivory-trousers-reviewed.js');
 const next=await g.HEWRSIssue22Reviewed.reviewData(realm(base)),semantic=await g.HEWRSIssue22Reviewed.discoveryFeatures(realm(semanticBase));
 run('feedback-candidate/reviewed/reviewed-selector.js');g.HEWRSIssue22Reviewed.installedModule('feedback-candidate/reviewed/reviewed-selector.js');
 run('feedback-candidate/reviewed/native-reviewed-bridge.js');run('hewrs-stage93-ranking-v2.js');run('hewrs-batch10-discovery-16eeb4d0b24f21a9.js');
 A.notEqual(next.catalogue.fingerprint,oldData.catalogue.fingerprint);
 A.equal(next.catalogue.fingerprint,semantic.catalogue_fingerprint);
 A.equal(next.catalogue.records.length,206);A.equal(semantic.records.length,206);
 A.deepEqual(plain(next.catalogue.records.slice(0,-1)),plain(oldData.catalogue.records),'All205 old effective records remain exact');
 A.deepEqual(plain(semantic.records.slice(0,-1)),plain(oldSemantic.records),'All205 old discovery records remain exact');
 A.deepEqual(plain(next.rules.rules),plain(oldData.rules.rules),'Owner constraints are retained');
 A.deepEqual(plain(next.comparison_r3),plain(oldData.comparison_r3));
 const garment=next.catalogue.records.at(-1),feature=semantic.records.at(-1);
 A.equal(garment.id,'PW003');A.equal(garment.history_id,'pants-PW003');A.equal(feature.id,'PW003');
 A.equal(garment.source_fingerprint,feature.source_fingerprint);
 A.equal(garment.visual_dna.observed.surface.fibre_composition,null);A.equal(garment.visual_dna.observed.construction.physical_fit,null);
 A.equal(garment.visual_dna.owner_approval_added,false);A.equal(next.reviews.entries.length,129);
 A.ok(next.reviews.entries.every(e=>e.outfit.pants!=='PW003'),'No new garment review was manufactured');
 let historical=0,current=0;
 for(const entry of next.reviews.entries){
  const previous=oldData.reviews.entries.find(e=>e.id===entry.id);
  if(old.isHistoricalEntry(entry)){A.deepEqual(plain(entry),plain(previous));historical++;}
  else{const review=plain(entry.review);review.catalogue_fingerprint=previous.review.catalogue_fingerprint;A.deepEqual(review,plain(previous.review));A.equal(entry.ivory_source_rebind.new_review,false);current++;}
 }
 A.equal(historical,21);A.equal(current,108);
 const core=g.HEWRSRebuildCore.create(next.catalogue),bridge=g.HEWRSNativeReviewedBridge.create(connection,next.catalogue,next.reviews,next.rules),
  feedback=g.HEWRSOutfitFeedback.create({storage});
 A.equal(bridge.entries().length,129);
 for(const entry of next.reviews.entries){
  const result=bridge.inspect(entry.outfit);
  if(old.isHistoricalEntry(entry))A.equal(result.recommendable,false);
  else A.deepEqual(plain(result.review.validation_issues),[]);
 }
 const forged=plain(next.reviews);forged.entries.find(e=>e.issue22_history).review.reason='Altered historical result';
 A.throws(()=>g.HEWRSReviewedSelector.create(next.catalogue,realm(forged),next.rules),/Unverified historical review/);
 const discovery=g.HEWRSWardrobeDiscovery.create({catalogue:next.catalogue,semanticIndex:semantic,bridge,feedback,ownerConstraints:next.rules});
 const outfit={topwear:'B03',pants:'PW003',shirt:'DS001',tie:null,shoe:'shoe-11'},
  target={style:'AUTO',occasion:'dinner',mode:'blazer',formality:'any',anchors:outfit};
 const discovered=await discovery.search(realm(target),null,{poolLimit:60});
 A.equal(discovered.all_possibilities.length,1);const row=discovered.all_possibilities[0];
 A.equal(row.kind,'unreviewed_possibility');A.equal(row.whole_outfit_review_status,'pending');A.equal(row.review,null);A.equal(row.owner_approved,false);
 A.equal(row.style_verified,false);A.equal(row.occasion_verified,false);A.equal(row.outfit.pants,'PW003');
 const inspected=discovery.inspect(row,realm(target),null);
 A.equal(inspected.selection.pantId,'PW003');A.equal(inspected.assessment.recommendable,false);A.equal(inspected.assessment.review.status,'awaiting_review');
 A.equal(connection.validateSelection(inspected.selection).pantId,'PW003');
 A.equal(bridge.select(realm(target)).selected.length,0,'Unreviewed PW003 does not enter approved ranking');
 for(const topwear of ['B01','B06','B10']){
  const prohibited={...outfit,topwear,tie:'T022'};
  A.equal(core.assess(realm(prohibited)).hard_constraints.status,'excluded');
  A.equal([...core.enumerateFull(realm({...target,anchors:prohibited}))].length,0);
 }
 for(const prohibited of [{...outfit,topwear:'B11',tie:'T022'},{...outfit,topwear:'B11',shoe:'shoe-1'}]){
  await A.rejects(()=>discovery.search(realm({...target,anchors:prohibited}),null,{poolLimit:60}),/B11|loafers|sneakers/i);
 }
 const exchange=g.HEWRSImageAssessment.create({catalogue:next.catalogue,ownerConstraints:next.rules,baseReviews:next.reviews,assetPaths:realm(paths)});
 const checked=await exchange.verify(realm(bundle));
 A.equal(checked.entries.length,10);A.equal(checked.historical_entries.length,2);A.equal(checked.bundle_sha256,previouslyChecked.bundle_sha256);
 A.deepEqual(plain(checked.historical_entries),plain(previouslyChecked.historical_entries));
 for(const entry of checked.entries){
  const oldEntry=previouslyChecked.entries.find(e=>e.id===entry.id),review=plain(entry.review);review.catalogue_fingerprint=oldEntry.review.catalogue_fingerprint;
  A.deepEqual(review,plain(oldEntry.review));A.equal(entry.outfit.pants==='PW003',false);
  A.deepEqual(plain(core.assess(entry.outfit,{},entry.review).review.validation_issues),[]);
 }
 A.equal(checked.ivory_trousers.new_item_reviews_inherited,0);
 const references=exchange.sourceImages(realm(outfit)),trousers=references.find(ref=>ref.id==='PW003');
 A.equal(trousers.repository_path,dna.binding.layer.url);A.equal(trousers.sha256,dna.binding.layer.sha256);
 A.equal(crypto.createHash('sha256').update(fs.readFileSync(root+'/'+trousers.repository_path)).digest('hex'),trousers.sha256);
 // Request serialization only, using actual registered PNG bytes. This is not
 // a completed board assessment and is never submitted or saved.
 const board={width:996,height:2748,data_url:'data:image/png;base64,'+fs.readFileSync(root+'/'+dna.binding.layer.url).toString('base64')};
 const packet=await exchange.request({outfit:realm(outfit),target:realm(target),watchId:null,source_images:references,board,created_at:'2026-12-07T12:00:00.000Z'});
 A.equal(packet.request.catalogue_fingerprint,next.catalogue.fingerprint);A.equal(packet.request.privacy.live_service_invoked,false);
 A.equal((await exchange.verifyRequest(packet)).outfit.pants,'PW003');
 A.equal(packet.request.items.find(item=>item.id==='PW003').source_fingerprint,garment.source_fingerprint);
 const stale=plain(packet);stale.request.catalogue_fingerprint=oldData.catalogue.fingerprint;
 await A.rejects(()=>exchange.verifyRequest(realm(stale)),/altered|Stale|restriction|mismatch|Changed owner rules/i);
 const oldOutfit={topwear:'S14',pants:null,shirt:'DS001',tie:'T022',shoe:'shoe-11'};
 const oldPacket=await oldExchange.request({outfit:realm(oldOutfit),target:realm({style:'AUTO',occasion:'dinner'}),watchId:null,
  source_images:oldExchange.sourceImages(realm(oldOutfit)),board,created_at:'2026-12-07T12:00:00.000Z'});
 A.equal((await exchange.verifyRequest(oldPacket)).catalogue_fingerprint,oldData.catalogue.fingerprint,'Pre-intake current requests retain their original identity');
 for(const [i,value]of [base,semanticBase,bundle].entries())A.equal(JSON.stringify(value),originals[i]);
 await A.rejects(()=>g.HEWRSIssue22Reviewed.reviewData(realm({...base,source_input_sha256:'tampered'})),/Historical review source changed/);
 A.equal(storage.length,0,'No actual wear, Favorites, rejection or assessment data written');
 console.log('IVORY_TROUSERS_REVIEWED='+JSON.stringify({passed:true,catalogue:next.catalogue.fingerprint,records:206,
  previous_records_preserved:205,new_unreviewed_item:'PW003',historical_reviews:historical,current_reviews:current,
  accepted_old_bundles:checked.entries.length,withheld_old_assessments:checked.historical_entries.length,
  exact_exploration:true,current_request_verified:true,provider_calls:0,new_assessments:0,storage_writes:0}));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
