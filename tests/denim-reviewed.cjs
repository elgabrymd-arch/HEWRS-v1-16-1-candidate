'use strict';
// Local-only review identity, discovery and packet checks. All storage is synthetic.
const A = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const {createHash} = require('node:crypto');
const {load,memoryStorage,root} = require('./denim-loader.cjs');
const dir = 'feedback-candidate/reviewed/';
const read = p => JSON.parse(fs.readFileSync(root+'/'+p,'utf8'));
const plain = value => JSON.parse(JSON.stringify(value));
async function main() {
  const storage = memoryStorage(), {g,connection,run} = load({index:false,storage});
  Object.assign(g,{TextEncoder,atob,btoa});
  const realm = x => vm.runInContext('('+JSON.stringify(x)+')',g);
  const original = realm(read(dir+'review-data.json'));
  const source = realm(read(dir+'discovery-features.json'));
  const bundle = realm(read(dir+'completed-image-assessments.json'));
  const paths = realm(read(dir+'assessment-asset-paths.json'));
  const before = JSON.stringify([original,source,bundle,paths]);
  const dna = read('data/denim-trousers.json').records;
  run(dir+'rebuild-core.js');
  run('data/issue22-reviewed-overlay.js');
  run('src/issue22-reviewed-data.js');
  run('src/ivory-trousers-reviewed.js');
  run(dir+'image-assessment.js');
  g.HEWRSIssue22Reviewed.installedModule(dir+'image-assessment.js');
  const old = g.HEWRSIssue22Reviewed;
  const [previous,semantics] = await Promise.all([old.reviewData(original),old.discoveryFeatures(source)]);
  const exchange = data => g.HEWRSImageAssessment.create({catalogue:data.catalogue,
    ownerConstraints:data.rules,baseReviews:data.reviews,assetPaths:paths});
  const previousExchange = exchange(previous);
  const oldBundle = await previousExchange.verify(bundle);
  run('src/denim-reviewed.js');
  const active = g.HEWRSIssue22Reviewed;
  const [data,index] = await Promise.all([active.reviewData(original),active.discoveryFeatures(source)]);
  const {catalogue,rules,reviews} = data;
  A.notEqual(catalogue.fingerprint,previous.catalogue.fingerprint);
  A.equal(catalogue.parent_fingerprint,previous.catalogue.fingerprint);
  A.equal(catalogue.fingerprint,index.catalogue_fingerprint);
  A.equal(catalogue.records.length,215);
  A.equal(index.records.length,215);
  A.deepEqual(plain(catalogue.records.slice(0,-9)),plain(previous.catalogue.records));
  A.deepEqual(plain(index.records.slice(0,-9)),plain(semantics.records));
  A.deepEqual(plain(rules.rules),plain(previous.rules.rules));
  A.deepEqual(plain(data.comparison_r3),plain(previous.comparison_r3));
  A.equal(catalogue.additive_intake.whole_outfit_reviews_added,0);
  A.equal(reviews.entries.length,129);
  const beforeById = new Map(previous.reviews.entries.map(e=>[e.id,e]));
  let historical = 0;
  for (const entry of reviews.entries) {
    const prev = beforeById.get(entry.id);
    A.ok(prev);
    A.deepEqual(plain(entry.outfit),plain(prev.outfit));
    A.ok(!g.HEWRSDenimTrousers.has(entry.outfit.pants));
    if (old.isHistoricalEntry(entry)) {
      A.deepEqual(plain(entry),plain(prev));
      historical++;
    } else {
      const r = plain(entry.review);
      r.catalogue_fingerprint = previous.catalogue.fingerprint;
      A.deepEqual(r,plain(prev.review));
      A.equal(entry.denim_source_rebind.new_review,false);
    }
  }
  A.equal(historical,21);
  run(dir+'reviewed-selector.js'); active.installedModule(dir+'reviewed-selector.js');
  run(dir+'native-reviewed-bridge.js');
  run('hewrs-stage93-ranking-v2.js');
  const retainedRanking = g.HEWRSPersonalizedRanking;
  active.installedModule('hewrs-stage93-ranking-v2.js?v=f9192bb1e036');
  run('hewrs-batch10-discovery-16eeb4d0b24f21a9.js');
  const core = g.HEWRSRebuildCore.create(catalogue);
  const bridge = g.HEWRSNativeReviewedBridge.create(connection,catalogue,reviews,rules);
  A.equal(bridge.entries().length,129);
  for (const entry of reviews.entries) {
    const checked = bridge.inspect(entry.outfit);
    if (old.isHistoricalEntry(entry)) A.equal(checked.recommendable,false);
    else A.deepEqual(plain(checked.review.validation_issues),[]);
  }
  const forged = plain(reviews);
  forged.entries.find(e=>e.issue22_history).review.reason = 'modified';
  A.throws(()=>g.HEWRSReviewedSelector.create(catalogue,realm(forged),rules),/Unverified historical review/);
  const feedback = g.HEWRSOutfitFeedback.create({storage});
  // Removing this non-sneaker look frees PG003 for a fifth sneaker outfit.
  // Keep all qualifying reviews and reapply the cap only to recommendations.
  const local = g.HEWRSOutfitFeedback.create({storage:memoryStorage()});
  local.refresh();
  local.hide(bridge.nativeSelection('O91'),{scope:'clothing',context:'all'});
  const opts = {catalogue,bridge,feedback:local};
  const priorRank = retainedRanking.create(opts), ranker = g.HEWRSPersonalizedRanking.create(opts);
  const work = realm({style:'AUTO',occasion:'work',anchors:{tie:null}});
  const sneakers = new Set(connection.catalogue.shoes.filter(s=>s.subcategory==='Sneakers').map(s=>s.id));
  const count = r => r.selected.filter(e=>sneakers.has(e.outfit.shoe)).length;
  const previousList = priorRank.rank(work), currentList = ranker.rank(work);
  A.equal(count(previousList),5);
  A.equal(count(currentList),4);
  A.ok(currentList.omitted_from_list.some(e=>e.reason==='WORK_SNEAKER_CAP' && e.still_qualified));
  A.equal(currentList.selected.length+currentList.omitted_from_list.length,currentList.all_qualified.length);
  A.ok(currentList.selected.every(e=>e.id!=='O91'));
  for (const key of ['visual','numeric','all_qualified','personal','excluded'])
    A.deepEqual(currentList[key],previousList[key]);
  A.deepEqual(ranker.rank(work,null,{allOutcomes:true}),priorRank.rank(work,null,{allOutcomes:true}));
  for (const [occasion,style] of [['work','HYBRID'],['work','CLASSIC'],['work','MODERN'],['dinner','AUTO'],['weekend','HYBRID']]) {
    const q=realm({...work,occasion,style});
    A.deepEqual(ranker.rank(q),priorRank.rank(q));
  }
  const discovery = g.HEWRSWardrobeDiscovery.create({catalogue,semanticIndex:index,bridge,feedback,ownerConstraints:rules});
  const currentExchange = exchange(data);
  const checked = await currentExchange.verify(bundle);
  A.equal(checked.entries.length,10);
  A.equal(checked.historical_entries.length,2);
  A.equal(checked.bundle_sha256,oldBundle.bundle_sha256);
  A.deepEqual(plain(checked.historical_entries),plain(oldBundle.historical_entries));
  A.equal(checked.denim_trousers.new_item_reviews_inherited,0);
  for (const e of checked.entries) {
    A.ok(!g.HEWRSDenimTrousers.has(e.outfit.pants));
    A.deepEqual(plain(core.assess(e.outfit,{},e.review).review.validation_issues),[]);
  }
  const outfits = id => realm({topwear:'B03',pants:id,shirt:'DS001',tie:null,shoe:'shoe-11'});
  const target = o => realm({style:'AUTO',occasion:'dinner',mode:'blazer',formality:'any',anchors:o});
  const packet = (e,o,layer) => e.request({
    outfit:o,target:target(o),watchId:null,source_images:e.sourceImages(o),
    // A real registered layer exercises serialization, never a submitted review.
    board:{width:996,height:2748,data_url:'data:image/png;base64,'+fs.readFileSync(root+'/'+layer.url).toString('base64')},
    created_at:'2026-12-11T20:00:00.000Z'
  });
  const ivory = read('data/ivory-trousers.json');
  const priorRequest = await packet(previousExchange,outfits('PW003'),ivory.binding.layer);
  A.equal((await currentExchange.verifyRequest(priorRequest)).catalogue_fingerprint,previous.catalogue.fingerprint);
  A.equal(currentExchange.sourceImages(outfits('PW003')).find(r=>r.id==='PW003').sha256,ivory.binding.layer.sha256);
  for (const d of dna) {
    const id=d.physical_id, record=catalogue.records.find(r=>r.id===id), f=index.records.find(r=>r.id===id);
    A.equal(record.history_id,'pants-'+id);
    A.equal(record.source_fingerprint,f.source_fingerprint);
    A.equal(record.visual_dna.observed.surface.fibre_composition,null);
    A.equal(record.visual_dna.observed.construction.physical_fit,null);
    A.equal(record.visual_dna.owner_approval_added,false);
    A.equal(record.visual_dna.evidence.source_photo_sha256,d.source_photo.sha256);
    A.equal(f.value_ordinal,d.binding.record.dna.value_ordinal);
    const outfit=outfits(id), q=target(outfit);
    const discovered=await discovery.search(q,null,{poolLimit:60});
    A.equal(discovered.all_possibilities.length,1);
    const row=discovered.all_possibilities[0];
    A.equal(row.kind,'unreviewed_possibility');
    A.equal(row.whole_outfit_review_status,'pending');
    A.equal(row.review,null);
    A.equal(row.owner_approved,false);
    const inspected=discovery.inspect(row,q,null);
    A.equal(inspected.assessment.recommendable,false);
    A.equal(connection.validateSelection(inspected.selection).pantId,id);
    A.equal(bridge.select(q).selected.length,0);
    const ref=currentExchange.sourceImages(outfit).find(r=>r.id===id);
    A.equal(ref.repository_path,d.binding.layer.url);
    A.equal(ref.sha256,createHash('sha256').update(fs.readFileSync(root+'/'+ref.repository_path)).digest('hex'));
    const p=await packet(currentExchange,outfit,d.binding.layer);
    A.equal(p.request.catalogue_fingerprint,catalogue.fingerprint);
    A.equal(p.request.privacy.live_service_invoked,false);
    A.equal((await currentExchange.verifyRequest(p)).outfit.pants,id);
    if (id==='PJ001') {
      await A.rejects(()=>currentExchange.verify({cases:[bundle.cases[0],{packet:p}]}),/Mixed historical/);
      p.request.catalogue_fingerprint=previous.catalogue.fingerprint;
      await A.rejects(()=>currentExchange.verifyRequest(p),/altered|Stale|Changed owner rules/);
    }
    for (const topwear of ['B01','B06','B10','B11']) {
      const blocked=realm({...outfit,topwear,tie:'T022'});
      A.equal(core.assess(blocked).hard_constraints.status,'excluded');
      A.equal([...core.enumerateFull(target(blocked))].length,0);
    }
    const blocked=realm({...outfit,topwear:'B11',shoe:'shoe-1'});
    await A.rejects(()=>discovery.search(target(blocked),null,{poolLimit:60}),/B11|loafers|sneakers/i);
  }
  await A.rejects(()=>active.reviewData(realm({...original,source_input_sha256:'tampered'})),/Historical review source changed/);
  A.equal(JSON.stringify([original,source,bundle,paths]),before);
  A.equal(storage.length,0);
  console.log('DENIM_REVIEWED='+JSON.stringify({passed:true,catalogue:catalogue.fingerprint,
    retained_records:previous.catalogue.records.length,records:catalogue.records.length,historical_reviews:historical,
    current_reviews:reviews.entries.length-historical,accepted_old_entries:checked.entries.length,
    withheld_old_entries:checked.historical_entries.length,exact_exploration:dna.length,
    verified_new_requests:dna.length,verified_pw003_request:true,new_reviews:0,provider_calls:0,storage_writes:0}));
}
main().catch(e=>{ console.error(e);process.exitCode=1; });
