#!/usr/bin/env python3
"""Exercise the shipped sweater wardrobe in a disposable mobile browser."""
import argparse
import functools
import json
import os
import re
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from winter_delivery import LAYERS, THUMBNAILS

ROSTER = [f'SW{n:03d}' for n in range(1, 24)]
CORRECTED_BRANDS = {'SW009': 'Burberry', 'SW010': 'Louis Vuitton'}
SHIRT_COMPATIBLE = ['SW001', 'SW002', 'SW005', 'SW009', 'SW010', 'SW011','SW014','SW015','SW016','SW017','SW019','SW020','SW021','SW023']
STANDALONE = ['SW007', 'SW008','SW012','SW013','SW022']
JEANS = [f'PJ{n:03d}' for n in range(1, 10)]
JACKETS = [f'B{n:02d}' for n in range(1, 16) if n not in (1, 6, 10)]
SUITS = [f'S{n:02d}' for n in range(1, 19)]
CASES = [[s, b, t] for b in [None, *JACKETS] for t in [None, 'DS001'] for s in ROSTER
         if (not t or s in SHIRT_COMPATIBLE) and (not b or s not in STANDALONE)]
SUIT_CASES = [[s, None, t, suit] for suit in SUITS for t in [None, 'DS001'] for s in ROSTER
              if s not in STANDALONE and (not t or s in SHIRT_COMPATIBLE)]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


SEED = """async () => {
  const app = HEWRSApp, item = {blazerId:'B03', pantId:'PW003', shirtId:'DS001',
    state:'NO_TIE', shoeId:'shoe-8', watchId:null};
  const wear = app.connection.createHistoryEvent(item,
    {id:'wear_winter_test', localDate:'2026-01-03', origin:'manual'});
  await app.store.exclusive(() => app.store.addEvent(wear));
  await app.favorites.exclusive(() => app.favorites.add(item,
    {id:'favorite_winter_test', created_at:'2026-01-03T12:00:00.000Z'}));
  await app.ownerFeedback.hide({...item, shirtId:'DS002'}, {scope:'shirt', context:'all'});
  await app.ownerFeedback.sync();
}"""
PROTECTED = """() => ({
  wear:HEWRSApp.store.snapshot(), favorites:HEWRSApp.favorites.snapshot(),
  // In-memory inserts precede IndexedDB's primary-key sorting on reload.
  // Compare every stored field by event ID without mutating the snapshot.
  feedback:[...HEWRSApp.ownerFeedback.snapshot().events].sort((a,b)=>a.id.localeCompare(b.id)),
  preferences:HEWRSApp.ui.snapshot(),
  home:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('hewrs:home-preferences:'))
    .map(k=>[k,localStorage.getItem(k)]))
})"""
REGISTRATION = """async ([expected,thumbnails,shirts,standalone,jackets,suits]) => {
  const {layers, supports} = HEWRSWinterRenderer;
  const {items, get} = HEWRSWinterMatching;
  if (!HEWRSApp.connection.avatarV3.production_integrated) throw Error('Missing V3 profile');
  const ids = Object.keys(expected);
  if (Object.keys(layers).length!==ids.length || items.length!==ids.length) throw Error('Inventory count');
  if (get('SW002').revision!==2 || get('SW002').dna.material!=='Wool' ||
      get('SW004').color!=='Black' || get('SW005').fitApproved ||
      !/folded high neck/i.test(get('SW006').neckline)) throw Error('Incorrect DNA or fit record');
  if (get('SW007').brand!=='Louis Vuitton' || get('SW011').brand!=='Lucky Brand' ||
      !/LV|monogram/i.test(get('SW007').dna.pattern) || !/cable/i.test(get('SW008').dna.surface) ||
      !/raglan/i.test(get('SW011').dna.surface) ||
      !/V/.test(get('SW011').neckline)) throw Error('New sweater identity or knit mismatch');
  const burberry = get('SW009'), lv = get('SW010');
  if (burberry.brand!=='Burberry' || burberry.revision!==2 || !/check/i.test(burberry.dna.pattern) ||
      !/crew/i.test(burberry.neckline) || !/ivory|cream/i.test(burberry.color))
    throw Error('SW009 check-detail crewneck');
  if (lv.brand!=='Louis Vuitton' || lv.revision!==2 || !/ribbed crew/i.test(lv.neckline) ||
      !/ivory|oatmeal/i.test(lv.color) || !/tonal/i.test(lv.dna.pattern) ||
      !/monogram/i.test(lv.dna.pattern) ||
      ![/raised/i,/sleeves/i].every(re=>re.test(lv.dna.pattern+' '+lv.dna.surface)))
    throw Error('SW010 raised monogram crewneck');
  for (const s of [burberry,lv])
    if (s.dna.color!==s.color || s.dna.neckline!==s.neckline ||
        s.dna.calibratedColor || s.dna.compositionPercent!=null)
      throw Error('Photo-based DNA mismatch '+s.id);
  for (const sw of items.filter(s=>s.id>='SW007')) {
    if (sw.fitApproved || sw.material || sw.dna.material) throw Error('Unconfirmed fit or fiber '+sw.id);
    if (!sw.dna.brandNote || !sw.dna.styling) throw Error('Missing identification or styling '+sw.id);
  }
  for (const id of ids) {
    const layer = layers[id];
    if (!supports(id) || layer.sha256!==expected[id] || layer.rect.join()!=='0,0,996,2748' ||
        layer.thumbnail.sha256!==thumbnails[id] || get(id).layerSha256!==layer.sha256)
      throw Error(id+' layer registration');
    for (const asset of [layer,layer.thumbnail]) {
      const response = await fetch(asset.url);
      const bytes = await response.arrayBuffer();
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      if (!response.ok || Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('') !== asset.sha256)
        throw Error(id+' asset hash mismatch at '+asset.url);
    }
    const shirt = shirts.includes(id), blazer = !standalone.includes(id);
    if (get(id).canLayerShirt !== shirt || supports(id,null,'DS001') !== shirt)
      throw Error('Inconsistent shirt eligibility '+id);
    if (get(id).canLayerBlazer !== blazer) throw Error('Inconsistent blazer DNA '+id);
    for (const jacket of jackets) {
      if (supports(id,jacket)!==blazer || supports(id,jacket,'DS001')!==(blazer && shirt))
        throw Error('Inconsistent blazer eligibility '+id+' '+jacket);
    }
    for (const suit of suits) {
      if (supports(id,null,null,suit)!==blazer || supports(id,null,'DS001',suit)!==(blazer && shirt)
          || supports(id,'B03',null,suit)) throw Error('Inconsistent suit eligibility '+id+' '+suit);
    }
    if (['B01','B06','B10'].some(b=>supports(id,b))) throw Error('Linen blazer '+id);
  }
  if (!supports('SW001','B15')) throw Error('Missing B15 layering');
}"""
MATCHING = """([shirts,standalone,suits,blazers,jeans]) => {
  const {items, options, generate, isValid} = HEWRSWinterMatching;
  const c = HEWRSApp.connection, allowedB11 = HEWRSOutfitFeedback.ownerBatch().B11.allowed_shoe_ids;
  const occasions = ['work','dinner','weekend'], styles = ['AUTO','CLASSIC','HYBRID','MODERN'];
  const registeredShoes = c.catalogue.shoes.filter(s=>!s.disabled && Object.hasOwn(c.shoeLayers,s.id));
  if (options.suits.map(x=>x.id).sort().join()!==suits.join()) throw Error('Suit registry mismatch');
  if (options.blazers.map(x=>x.id).sort().join()!==blazers.join()) throw Error('Blazer registry mismatch');
  if (options.pants.map(x=>x.id).sort().join()!==[...c.trouserProfiles.boundIds].sort().join())
    throw Error('Trouser registry mismatch');
  if (options.pants.filter(x=>x.jeans).map(x=>x.id).sort().join()!==jeans.join())
    throw Error('Jeans registry mismatch');
  if (options.shoes.map(x=>x.id).sort().join()!==registeredShoes.map(x=>x.id).sort().join())
    throw Error('Footwear registry mismatch');
  const roles = ['sweaterId','suitId','blazerId','pantId','shirtId','shoeId'];
  function audit(q) {
    const {occasion='work',style='AUTO'} = q;
    const rows = generate({...q,limit:30});
    if (!rows.length || rows.length>20) throw Error('Invalid count '+rows.length+' '+JSON.stringify(q));
    const clothing = new Set(), counts = new Map();
    for (const s of rows) {
      const jacket = s.suitId || s.blazerId;
      if (s.suitId ? !suits.includes(s.suitId) || s.pantId || s.blazerId : !s.pantId)
        throw Error('Mismatched suit and trousers '+s.key);
      const pant = s.suitId ? null : c.blazerConnection.knownPant(s.pantId);
      const shoe = options.shoes.find(x=>x.id===s.shoeId);
      if (!shoe || (style==='CLASSIC' && !['Loafers','Dress Shoes'].includes(shoe.subcategory)) ||
          (shoe.subcategory==='Dress Shoes' && (!jacket || jeans.includes(s.pantId))) ||
          (q.pantType==='jeans' && !jeans.includes(s.pantId)) ||
          (shoe.subcategory==='Drivers' && (jacket || occasion!=='weekend')) ||
          (standalone.includes(s.sweaterId) && (jacket || s.shirtId)) ||
          (s.blazerId==='B11' && !allowedB11.includes(s.shoeId)) ||
          (q.shoeType && q.shoeType!==shoe.subcategory) ||
          (q.jacketType && q.jacketType!==(s.suitId?'suit':s.blazerId?'blazer':'solo')) ||
          (q.requiredFormality==='suit_required' && !s.suitId) ||
          s.style!==style || s.occasion!==occasion || s.state!=='NO_TIE' ||
          s.watchId || s.tieId || !isValid(s) || !s.reason || s.reason.includes('undefined') ||
          !HEWRSWinterRenderer.supports(s.sweaterId,s.blazerId,s.shirtId,s.suitId) ||
          !HEWRSOutfitFeedback.ownerRuleCheck(s,{context:{occasion}}).allowed)
        throw Error('Ineligible result '+s.key);
      if (!q.blazerId && ['SW009','SW010'].includes(s.sweaterId) && ['B02','B04','B13'].includes(s.blazerId))
        throw Error('Competing automatic check pattern '+s.key);
      const look = [s.sweaterId, jacket, pant?.colorway, s.shirtId].join('|');
      if (clothing.has(look)) throw Error('Repeated clothing '+look);
      clothing.add(look);
      for (const role of roles) {
        const id=s[role];
        if (role in q && id!==q[role]) throw Error('Lost '+role+' lock '+JSON.stringify(q));
        if (!id || (id===q[role] && !(role==='shirtId' && q.shirtFamily))) continue;
        counts.set(id,(counts.get(id)||0)+1);
        if (counts.get(id)>2) throw Error('Unanchored item cap '+id);
      }
    }
    return rows;
  }
  const coverage = [];
  for (const occasion of occasions) for (const style of styles) {
    const all = audit({occasion,style});
    if (all.length!==20 || new Set(all.slice(0,items.length).map(s=>s.sweaterId)).size!==Math.min(20,items.length))
      throw Error('Incomplete first rotation or list '+occasion+' '+style+' '+all.length);
    if (!all.some(s=>s.blazerId) || (occasion!=='weekend' && !all.some(s=>s.suitId)))
      throw Error('Missing tailoring '+occasion+' '+style);
    const sneakers = all.filter(s=>options.shoes.find(x=>x.id===s.shoeId).subcategory==='Sneakers').length;
    if ((style==='MODERN' && !sneakers) ||
        (style==='HYBRID' && occasion==='work' && (!sneakers || sneakers===all.length)))
      throw Error('Footwear profile '+occasion+' '+style);
    const tailored = audit({occasion,style,requiredFormality:'suit_required'});
    if (tailored.length!==20) throw Error('Expected a full tailored rotation');
    const casual = audit({occasion,style,pantType:'jeans'});
    if (casual.length!==jeans.length*2 || new Set(casual.map(s=>s.pantId)).size!==jeans.length)
      throw Error('Missing jeans, or category treated as an exact lock '+occasion+' '+style);
    const single = items.map(({id:sweaterId})=>{
      const solo = audit({sweaterId,occasion,style,pantType:'jeans',blazerId:null,shirtId:null});
      if (solo.map(s=>s.pantId).sort().join()!==jeans.join())
        throw Error('Missing solo jeans option '+sweaterId+' '+occasion+' '+style);
      const rows = audit({sweaterId,occasion,style});
      if (standalone.includes(sweaterId)) {
        if (rows.length!==5+jeans.length || rows.filter(s=>!jeans.includes(s.pantId)).length!==5)
          throw Error('Expected the five original trouser colors and all nine new pairs for '+sweaterId);
      } else if (rows.length!==20 || !rows.some(s=>s.suitId) || !rows.some(s=>s.blazerId)) {
        throw Error('Incomplete single-sweater options '+[sweaterId,occasion,style,rows.length]);
      }
      return rows.length;
    });
    coverage.push({occasion,style,all:all.length,suits:tailored.length,jeans:casual.length,single});
  }
  for (const sweaterId of shirts) audit({sweaterId,shirtId:'DS001'});
  for (const sweaterId of standalone) {
    if (generate({sweaterId,shirtId:'DS001'}).length || generate({sweaterId,blazerId:'B02'}).length ||
        generate({sweaterId,requiredFormality:'suit_required'}).length)
      throw Error('Ineligible layer '+sweaterId);
  }
  for (const suitId of suits) audit({suitId});
  for (const blazerId of blazers) audit({blazerId});
  for (const {id:pantId} of options.pants) audit({pantId});
  for (const jacketType of ['suit','blazer']) {
    for (const shoeType of ['Dress Shoes','Loafers','Sneakers']) audit({jacketType,shoeType});
    if (generate({jacketType,shoeType:'Drivers',occasion:'weekend'}).length)
      throw Error('Drivers with tailoring '+jacketType);
  }
  audit({jacketType:'solo',shoeType:'Drivers',occasion:'weekend'});
  if (audit({shirtId:'DS001',shirtFamily:'white'}).length!==2 || audit({shirtId:'DS001'}).length<=2)
    throw Error('White shirt family treated as an exact garment or vice versa');
  for (const {id:shoeId,subcategory} of registeredShoes) {
    const occasion = subcategory==='Drivers' ? 'weekend' : 'work';
    const style = subcategory==='Sneakers' ? 'MODERN' : 'AUTO';
    audit({shoeId,occasion,style});
  }
  const b11 = audit({blazerId:'B11'}), ivory = audit({pantId:'PW003'});
  const [lv] = generate({sweaterId:'SW010',occasion:'work',style:'AUTO'});
  if (!lv || lv.blazerId || lv.shirtId || lv.pantId!=='PB002' || lv.state!=='NO_TIE' ||
      lv.tieId || !/monogram|raised|texture/i.test(lv.reason))
    throw Error('SW010 should lead with the monogram visible over navy trousers');
  if (!b11.length || b11.some(s=>s.blazerId!=='B11'||!allowedB11.includes(s.shoeId))) throw Error('B11');
  if (!ivory.length || ivory.some(s=>s.pantId!=='PW003')) throw Error('PW003 lock');
  const pair = {sweaterId:'SW001',blazerId:'B15',pantId:'PG002',shoeId:'shoe-8',shirtId:null};
  if (!generate(pair).length || !generate({sweaterId:'SW001',shirtId:'DS001'}).length)
    throw Error('Missing SW001 layering option');
  const recent = {localDate:'2026-12-01',confirmed:true,selection:pair};
  if (generate({...pair,history:[recent],localDate:'2026-12-02'}).length)
    throw Error('Confirmed wear did not protect rotation');
  const [suited] = generate({requiredFormality:'suit_required',style:'CLASSIC',shirtId:null});
  const locked = {sweaterId:suited.sweaterId,suitId:suited.suitId,shirtId:null};
  if (generate(locked).length!==1 || generate({...locked,allow:()=>false}).length)
    throw Error('Shoe-only padding or ignored rejection');
  const legacy = c.createHistoryEvent({suitId:suited.suitId,shirtId:'DS001',shoeId:suited.shoeId,
    state:'NO_TIE',watchId:null},{id:'wear_suit_test',localDate:'2026-12-01',origin:'manual'});
  if (generate({...locked,shoeId:suited.shoeId,history:[legacy],localDate:'2026-12-02'}).length)
    throw Error('Recent suit and shoes reused across wardrobes');
  for (const q of [{requiredFormality:'tie_required'},{tieId:'T001'},{state:'T017'},{watchId:'watch-P05'},
                   {pantType:'jeans',suitId:'S13'},{pantType:'jeans',requiredFormality:'suit_required'},
                   {pantType:'jeans',pantId:'PG001'},{pantType:'jeans',shoeType:'Dress Shoes'},
                   {pantId:'PJ009',suitId:'S13'},{pantId:'PJ001',blazerId:'B11',shoeId:'shoe-1'},
                   {suitId:'S05',pantId:'PW003'},{suitId:'S01',blazerId:'B03'},{suitId:'S99'},
                   {requiredFormality:'suit_required',pantId:'PG002'},{requiredFormality:'suit_required',blazerId:'B05'},
                   {style:'CLASSIC',shoeId:'shoe-41'},{shoeId:'shoe-20',occasion:'work'},
                   {shoeId:'shoe-20',occasion:'weekend',blazerId:'B04'},{sweaterId:'SW008',shoeId:'shoe-1'},
                   {blazerId:'B11',shoeId:'shoe-1'},{sweaterId:'SW006',shirtId:'DS001'},
                   {sweaterId:'SW024'},{sweaterId:'SW011',shirtId:'DS049'}])
    if (generate(q).length) throw Error('Relaxed request '+JSON.stringify(q));
  return {coverage,suits:suits.length,blazers:blazers.length,trousers:options.pants.length,footwear:registeredShoes.length};
}"""
FRAME = """async canvas => {
  if (canvas.width!==996 || canvas.height!==2748) throw Error('Wrong native frame size');
  const ctx = canvas.getContext('2d');
  const pixels = ctx.getImageData(375,415,240,420).data, face = ctx.getImageData(395,100,205,225).data;
  if (new Set(pixels).size < 10) throw Error('Blank torso');
  if (new Set(face).size < 10) throw Error('Missing face');
  const dialog = document.querySelector('#winter-dialog');
  if (dialog.scrollWidth > dialog.clientWidth+1 || document.documentElement.scrollWidth > innerWidth+1)
    throw Error('Horizontal overflow');
  const digest = async data => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).join('.');
  return [await digest(pixels),await digest(face)];
}"""


# Exercise layer geometry independently of palette ranking. Each suit must
# use its own jacket and trousers, including the corrected display materials.
MATRIX = """async states=>{
   const c=HEWRSApp.connection,W=996,H=2748,loader=HEWRSRenderImageLoader.create({width:W,height:H,limit:8,resolveUrl:d=>c.assetPaths[d.sha256]});
   const create=()=>{let a=document.createElement('canvas');a.width=W;a.height=H;return a.getContext('2d',{willReadFrequently:true});};
   const frame=create(),compare=create(),renderer=HEWRSWinterRenderer.create(frame.canvas,c,{resolveUrl:HEWRSApp.resolveUrl});
   const check=(x,m)=>{if (!x)throw Error(m);}, at=(x,y)=>(y*W+x);
   const [av,left,right,pants,shoes]=await Promise.all([c.manifest.static.avatar,...c.blazerConnection.data.assembly.hands,c.blazerConnection.knownPant('PG002').layer,c.shoeLayers['shoe-8']].map(x=>loader.load(x)));
   compare.drawImage(left,0,0);compare.drawImage(right,0,0);
   const hands=compare.getImageData(0,0,W,H);HEWRSAvatarV3ArmPose.apply(hands);
   const source=new Uint32Array(hands.data.buffer),opaqueHands=[];
   for(let y=1360;y<1590;y++)for(let x=60;x<930;x++)if(hands.data[at(x,y)*4+3]===255) opaqueHands.push(at(x,y));
   compare.clearRect(0,0,W,H);compare.drawImage(av,0,0);compare.drawImage(shoes,0,0);compare.drawImage(pants,0,0);
   const avatar=new Uint32Array(compare.getImageData(0,0,W,H).data.buffer), face=[];
   for(let y=20;y<370;y++)for(let x=255;x<738;x++)if(avatar[at(x,y)]>>>24===255) face.push(at(x,y));
   const baseline={sweaterId:'SW001',blazerId:null,pantId:'PG002',shoeId:'shoe-8',shirtId:null,state:'NO_TIE',watchId:null};
   const jackets=[...new Set(states.map(row=>row[1]||row[3]).filter(Boolean))];
   const cases=[], collars=new Map(), bare=new Set(), underSuit=new Map();
   let lower=avatar, cloth, sample, previousSuit;
   for(const [sweaterId,blazerId,shirtId,suitId] of states){
     const selection={...baseline,sweaterId,blazerId,shirtId};
     if(suitId) {
       const shoeId=['shoe-1','shoe-8','shoe-41'][(Number(suitId.slice(1))-1)%3];
       Object.assign(selection,{suitId,pantId:null,shoeId});
       const pair=c.suitSources.resolveCanonical(suitId), plan=renderer.plan(selection);
       for (const [key,part] of [['jacket',pair.jacket],['pants',pair.trousers]]) {
         const material=c.issue22Materials.bindings[part.sha256];
         check(plan[key].sha256===(material?.display_sha256 || part.sha256),'Wrong '+key+' for '+suitId);
         if(material)check(plan[key].material_origin_sha256===part.sha256,'Wrong material origin '+suitId);
       }
       check(plan.shoes.sha256===c.shoeLayers[shoeId].sha256,'Wrong footwear '+suitId);
       if(previousSuit!==suitId) {
         previousSuit=suitId;
         const [coat,legs,feet]=await Promise.all([plan.jacket,plan.pants,c.shoeLayers[shoeId]].map(x=>loader.load(x)));
         compare.clearRect(0,0,W,H);compare.drawImage(feet,0,0);compare.drawImage(legs,0,0);
         lower=new Uint32Array(compare.getImageData(0,0,W,H).data.buffer);
         compare.clearRect(0,0,W,H);compare.drawImage(coat,0,0);
         cloth=new Uint32Array(compare.getImageData(0,0,W,H).data.buffer);
         // Interior fabric is stationary under V3's arm pose and clear of the neckline mask.
         sample=[];
         for(let y=670;y<1130;y+=5)for(let x=350;x<645;x+=5)if((cloth[at(x,y)]>>>24)===255)sample.push(at(x,y));
         check(sample.length>1000,'Missing jacket interior '+suitId);
         underSuit.set(suitId,new Set());
       }
     }
     const result=await renderer.render(selection);
     const label=JSON.stringify(selection);
     check(result.status==='ready'&&JSON.stringify(renderer.last())===label,'Last mismatch '+label);
     const out=new Uint32Array(frame.getImageData(0,0,W,H).data.buffer);
     for (let p of opaqueHands)check(source[p]===out[p],'Hand '+p+' '+label);
     for (let p of face)check(avatar[p]===out[p],'Face '+p+' '+label);
     for(let p=at(0,1660);p<W*H;p+=7)if(lower[p]!==out[p])throw Error('Lower body '+p+' '+label);
     if(suitId){
       check(frame.canvas.dataset.suitId===suitId && !frame.canvas.dataset.pantId,'Suit state '+label);
       for (let p of sample)if(cloth[p]!==out[p])throw Error('Wrong jacket pixel '+p+' '+label);
     }
     let neckGap=0,chestGap=0;
     for(let y=412;y<600;y++)for(let x=394;x<609;x++)if(!(out[at(x,y)]>>>24))neckGap++;
     for(let y=600;y<1350;y+=3)for(let x=310;x<685;x+=3)if(!(out[at(x,y)]>>>24))chestGap++;
     const collar=new Uint8Array(await crypto.subtle.digest('SHA-256',frame.getImageData(386,392,230,228).data));
     const key=[sweaterId,blazerId||suitId].join('|');
     if(!shirtId)collars.set(key,collar);
     else {
       const original=collars.get(key);
       check(original && collar.some((v,i)=>v!==original[i]),'Invisible DS001 '+label);
       collars.delete(key);
     }
     if(!shirtId && suitId)underSuit.get(suitId).add(collar.join('.'));
     if(!shirtId && !blazerId && !suitId){
       if (['SW009','SW010'].includes(sweaterId)) {
         // At row 950 the maximum V3 elbow shift is exactly 24 pixels.
         // Both motifs and the outer silhouette must cross the pose boundary.
         const knit=new Image();
         knit.src=HEWRSWinterRenderer.layers[sweaterId].url;
         await knit.decode();
         compare.clearRect(0,0,W,H);
         compare.drawImage(knit,0,0);
         const row=new Uint32Array(compare.getImageData(0,950,W,1).data.buffer);
         for (let x=0;x<95;x++) {
           for (const [from,to] of [[x+24,x],[W-25-x,W-1-x]]) {
             if ((row[from]>>>24)===255) check(row[from]===out[at(to,950)],'Elbow seam '+sweaterId+' '+to);
           }
         }
       }
       const hash=await crypto.subtle.digest('SHA-256',frame.getImageData(335,412,330,600).data);
       bare.add(Array.from(new Uint8Array(hash)).join('.'));
     }
     cases.push([sweaterId,blazerId||suitId,shirtId,neckGap,chestGap]);
   }
   check(bare.size===23,'Repeated standalone sweater render');
   for (const [suit,knits] of underSuit) check(knits.size===18,'Repeated sweater render '+suit);
   const seq=await Promise.all([renderer.render({...baseline,sweaterId:'SW005'}),renderer.render({...baseline,sweaterId:'SW011'})]);
   check(seq[0].cancelled&&seq[1].status==='ready'&&renderer.last().sweaterId==='SW011','Race lost');
   for(const invalid of [{shirtId:'DS014'},{shirtId:'DS001',sweaterId:'SW003'},{blazerId:'B06'},{blazerId:'B11',shoeId:'shoe-1'},
       {sweaterId:'SW007',shirtId:'DS001'},{sweaterId:'SW008',blazerId:'B02'},
       {suitId:'S01'},{suitId:'S01',blazerId:'B02',pantId:null},{suitId:'S19',pantId:null},
       {sweaterId:'SW007',suitId:'S05',pantId:null},{sweaterId:'SW008',suitId:'S10',pantId:null},
       {sweaterId:'SW024'},{state:'T001'},{pantId:'P00'}, {shoeId:'shoe-404'}]){
     let rejected=false;try{await renderer.render({...baseline,...invalid});}catch(error){rejected=true;}
     check(rejected && renderer.last().sweaterId==='SW011'&&frame.canvas.dataset.status==='error-retained','Failed invalid '+JSON.stringify(invalid));
   }
   return {total:cases.length,hands:opaqueHands.length,face:face.length,jackets,problems:cases.filter(x=>x[3]||x[4]),stats:renderer.stats()};
  }"""


def exercise(page, url, matrix):
    def load(name):
        page.goto(url.rstrip('/') + '/' + name, wait_until='domcontentloaded', timeout=120000)
        page.wait_for_function('() => globalThis.HEWRS_READY && HEWRSApp.rejection')
        page.evaluate('async () => {await HEWRSApp.rejection.ready; await HEWRSApp.ownerFeedback.sync()}')

    def choose_white_shirt():
        dialog.locator('button[data-sweater-id="SW001"]').click()
        avatar = dialog.locator('canvas#winter-avatar[data-sweater-id="SW001"]')
        avatar.wait_for(state='visible')
        filters = page.locator('#winter-filters')
        if not filters.evaluate('el => el.open'):
            filters.locator('summary').click()
        page.locator('#winter-shirtId').select_option('DS001')
        page.locator('#winter-blazerId').select_option('none')
        page.locator('#winter-pantId').select_option('PW003')
        page.locator('#winter-shoeId').select_option('shoe-8')
        page.locator('#winter-apply').click()
        return avatar

    def grid(expected):
        cards = dialog.locator('button[data-sweater-id]:visible')
        expect(cards).to_have_count(len(expected))
        expect(cards.locator('.wn-generate-label')).to_have_text(['Generate Outfits'] * len(expected))
        expect(dialog.locator('#winter-apply')).to_have_count(0)
        ids = cards.evaluate_all('rows => rows.map(r=>r.dataset.sweaterId)')
        assert sorted(ids) == sorted(expected), ids
        for sw, brand in CORRECTED_BRANDS.items():
            caption = dialog.locator(f'button[data-sweater-id="{sw}"] .wn-caption')
            expect(caption.locator('strong')).to_have_text(brand)
            expect(caption).to_contain_text('check' if sw == 'SW009' else 'monogram')
        cards.evaluate_all("""async rows => Promise.all(rows.map(async row => {
          const sw = row.dataset.sweaterId, img = row.querySelector('img');
          await img.decode();
          if (img.hidden || img.naturalWidth!==204 || img.naturalHeight!==252 ||
              !img.src.includes('/'+sw+'-thumb.png') || (sw!=='SW003' && /camel turtleneck/i.test(row.innerText)))
            throw Error('Incorrect sweater tile '+sw);
        }))""")

    def open_favorite(sweater):
        dialog.locator('.wn-saved').filter(has_text=sweater).get_by_role('button', name='View', exact=True).click()
        expect(dialog.locator('#winter-apply')).to_have_count(0)

    def check_generate_control():
        page.evaluate("location.hash='sweaters'")
        dialog.locator('button[data-sweater-id="SW001"] .wn-generate-label').click()
        avatar = dialog.locator('canvas#winter-avatar[data-sweater-id="SW001"]')
        expect(avatar).to_be_visible(timeout=60000)
        generate = dialog.get_by_role('button', name='Generate Outfits', exact=True)
        expect(generate).to_be_in_viewport(ratio=1)
        filters = dialog.locator('#winter-filters')
        assert not filters.evaluate('el => el.open')
        filters.locator('summary').click()
        dialog.locator('#winter-shirtId').select_option('DS001')
        dialog.locator('#winter-blazerId').select_option('none')
        dialog.locator('#winter-pantId').select_option('PW003')
        dialog.locator('#winter-shoeId').select_option('shoe-8')
        dialog.locator('section').evaluate('el => el.scrollTop = el.scrollHeight')
        expect(generate).to_be_in_viewport(ratio=1)
        filters.locator('summary').click()
        generate.click()
        expect(dialog.locator('#winter-status')).to_have_text('Generated 1 outfit for SW001.', timeout=60000)
        expect(avatar).to_have_attribute('data-shirt-id', 'DS001')
        expect(avatar).to_have_attribute('data-pant-id', 'PW003')
        expect(avatar).to_have_attribute('data-shoe-id', 'shoe-8')
        expect(avatar).to_have_attribute('data-blazer-id', '')
        dialog.locator('#winter-back').click()
        expect(generate).to_have_count(0)
        # A queued dialog close must not erase an immediately opened link.
        page.evaluate("""() => {
          document.getElementById('winter-close').click();
          location.hash = '#sweaters-new';
        }""")
        expect(dialog.locator('#winter-latest')).to_have_attribute('aria-pressed', 'true')
        dialog.locator('#winter-close').click()
        page.wait_for_function("() => !location.hash")

    def check_home_conflict():
        home = page.evaluate("""() => {
          const {ui} = HEWRSApp;
          ui.set('tie',{mode:'item',id:'T022'});
          ui.set('shoes',{mode:'item',id:'shoe-8'});
          ui.set('bottoms',{mode:'item',id:'PW003'});
          ui.set('shirt',{mode:'item',id:'DS001'});
          return ui.snapshot();
        }""")
        page.evaluate("location.hash='sweaters'")
        dialog.locator('button[data-sweater-id="SW001"]').click()
        expect(dialog.locator('#winter-avatar')).to_have_count(0)
        expect(dialog.locator('#winter-status')).to_contain_text('a tie')
        dialog.locator('#winter-blazerId').select_option('none')
        dialog.get_by_role('button', name='Clear conflicts & generate').click()
        avatar = dialog.locator('canvas#winter-avatar[data-sweater-id="SW001"]')
        expect(avatar).to_have_attribute('data-state', 'NO_TIE', timeout=60000)
        expect(avatar).to_have_attribute('data-pant-id', 'PW003')
        expect(avatar).to_have_attribute('data-shoe-id', 'shoe-8')
        expect(avatar).to_have_attribute('data-shirt-id', 'DS001')
        dialog.locator('#winter-close').click()
        assert page.evaluate('HEWRSApp.ui.snapshot()') == home
        page.evaluate('HEWRSApp.ui.reset()')

    def check_jeans():
        home = page.evaluate("""() => {
          HEWRSApp.ui.set('bottoms',{mode:'item',id:'PJ009'});
          return HEWRSApp.ui.snapshot();
        }""")
        page.evaluate("location.hash='sweaters'")
        dialog.locator('button[data-sweater-id="SW008"]').click()
        avatar = dialog.locator('canvas#winter-avatar[data-sweater-id="SW008"]')
        expect(avatar).to_have_attribute('data-pant-id', 'PJ009')
        frames = set()
        for choice in ['jeans', *JEANS]:
            dialog.locator('#winter-filters summary').click()
            dialog.locator('#winter-pantId').select_option(choice)
            dialog.locator('#winter-style').select_option('MODERN')
            dialog.locator('#winter-shoeId').select_option('shoe-41')
            dialog.locator('#winter-apply').click()
            if choice == 'jeans':
                expect(dialog.locator('.wn-result strong').first).to_have_text('1 of 9')
                expect(dialog.locator('#winter-pantId')).to_have_value('jeans')
                continue
            expect(avatar).to_have_attribute('data-pant-id', choice)
            expect(avatar).to_have_attribute('data-shoe-id', 'shoe-41')
            expect(dialog.locator('.wn-result strong').first).to_have_text('1 of 1')
            dialog.locator(f'.wn-item[data-item-id="{choice}"] img').evaluate("""async img => {
              await img.decode();
              if (img.hidden || !img.naturalWidth) throw Error('Missing jeans thumbnail');
            }""")
            frames.add(avatar.evaluate("""async canvas => {
              const legs=canvas.getContext('2d').getImageData(180,1660,650,680).data;
              return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',legs))).join('.');
            }"""))
        assert len(frames) == len(JEANS), 'Repeated jeans layers'
        page.locator('#winter-close').click()
        assert page.evaluate('HEWRSApp.ui.snapshot()') == home
        page.evaluate('HEWRSApp.ui.reset()')

    def check_jeans_shortcut():
        assert page.evaluate("""async () => {
          try { await HEWRSWinter.openJeans('PW003'); }
          catch (e) { return e instanceof RangeError; }
          return false;
        }""")
        expect(dialog).not_to_be_visible()
        protected = page.evaluate(PROTECTED)
        for pair in JEANS:
            page.evaluate('id => HEWRSWinter.openJeans(id)', pair)
            expect(dialog.locator('#winter-avatar')).to_have_attribute('data-pant-id',pair)
            expect(dialog.locator('#winter-pantId')).to_have_value(pair)
            dialog.locator('#winter-close').click()
        assert page.evaluate(PROTECTED) == protected
        page.evaluate("""() => {
          const {ui,connection}=HEWRSApp;
          ui.set('bottoms',{mode:'item',id:'PW003'});
          ui.set('topwear',{mode:'item',id:connection.aliases.get('S13')});
          ui.set('tie',{mode:'item',id:'T022'});
          ui.set('shoes',{mode:'item',id:'shoe-1'});
        }""")
        protected = page.evaluate(PROTECTED)
        page.evaluate("() => HEWRSWinter.openJeans('PJ001')")
        expect(dialog.locator('#winter-avatar')).to_have_count(0)
        for conflict in ('S13','tie','shoe-1'):
            expect(dialog.locator('#winter-status')).to_contain_text(conflict)
        expect(dialog.locator('#winter-pantId')).to_have_value('PJ001')
        dialog.get_by_role('button', name='Clear conflicts & generate').click()
        expect(dialog.locator('#winter-avatar')).to_have_attribute('data-pant-id','PJ001')
        expect(dialog.locator('#winter-avatar')).to_have_attribute('data-suit-id','')
        dialog.locator('#winter-close').click()
        assert page.evaluate(PROTECTED) == protected
        page.evaluate('HEWRSApp.ui.reset()')

    def check_formality_recovery():
        page.locator('#work-button').click()
        for requirement, sweater in [('tie_required', 'SW001'), ('suit_required', 'SW007')]:
            page.locator('#formality-select').select_option(requirement)
            page.locator('#fx-sheet-actions').get_by_role('button', name='Apply', exact=True).click()
            page.evaluate("location.hash='sweaters'")
            dialog.locator(f'button[data-sweater-id="{sweater}"]').click()
            expect(dialog.locator('#winter-avatar')).to_have_count(0)
            dialog.locator('#winter-formality').click()
            expect(page.locator('#formality-select')).to_have_value(requirement)
        page.locator('#formality-select').select_option('any')
        page.locator('#fx-sheet-actions').get_by_role('button', name='Apply', exact=True).click()

    def check_suit_favorite():
        # Pick an actual eligible combination and exercise the same controls
        # used on the phone. A full suit must never acquire separate trousers.
        look = page.evaluate("""() => HEWRSWinterMatching.generate({style:'CLASSIC',occasion:'work',sweaterId:'SW001',
          requiredFormality:'suit_required',shoeId:'shoe-1',shirtId:null})[0]""")
        assert look and look['suitId'] and not look.get('pantId'), look
        sweater, suit = look['sweaterId'], look['suitId']
        page.evaluate("location.hash='sweaters'")
        dialog.locator(f'button[data-sweater-id="{sweater}"]').click()
        canvas = dialog.locator('canvas#winter-avatar[data-sweater-id]')
        canvas.wait_for(state='visible')
        page.locator('#winter-filters summary').click()
        page.locator('#winter-occasion').select_option('work')
        page.locator('#winter-style').select_option('CLASSIC')
        page.locator('#winter-blazerId').select_option(suit)
        expect(page.locator('#winter-pantId')).to_be_disabled()
        page.locator('#winter-shirtId').select_option('none')
        page.locator('#winter-shoeId').select_option('shoe-1')
        page.locator('#winter-apply').click()
        expect(canvas).to_have_attribute('data-suit-id', suit)
        expect(canvas).to_have_attribute('data-pant-id', '')
        expect(canvas).to_have_attribute('data-blazer-id', '')
        expect(canvas).to_have_attribute('data-shoe-id', 'shoe-1')
        expect(dialog.locator('.wn-result strong').first).to_have_text('1 of 1')
        for item in (sweater, suit, 'shoe-1'):
            dialog.locator(f'.wn-item[data-item-id="{item}"] img').evaluate('img => img.decode()')
        saved_frame = canvas.evaluate(FRAME)
        page.locator('#winter-favorite').click()
        expect(page.locator('#winter-favorite')).to_have_text('Unsave')
        load('app.html#sweaters')
        page.locator('#winter-saved').click()
        open_favorite(sweater)
        expect(canvas).to_have_attribute('data-suit-id', suit)
        assert canvas.evaluate(FRAME) == saved_frame, 'Changed suit favorite'
        page.locator('#winter-favorite').click()
        expect(page.locator('#winter-favorite')).to_have_text('Save look')
        page.locator('#winter-close').click()
        page.wait_for_function("() => !location.hash")

    def check_home_suit():
        # Home retains an inactive trouser preference when a suit includes
        # its own pair. Opening the sweater panel must leave Home unmodified.
        home = page.evaluate("""() => {
          const {ui,connection} = HEWRSApp;
          ui.set('bottoms',{mode:'item',id:'PW003'});
          ui.set('topwear',{mode:'item',id:connection.aliases.get('S13')});
          ui.set('shirt',{mode:'item',id:'DS001'});
          return ui.snapshot();
        }""")
        page.evaluate("location.hash='sweaters'")
        dialog.locator('button[data-sweater-id="SW009"]').click()
        avatar = dialog.locator('canvas#winter-avatar[data-sweater-id="SW009"]')
        expect(avatar).to_have_attribute('data-suit-id', 'S13')
        expect(avatar).to_have_attribute('data-shirt-id', 'DS001')
        expect(avatar).to_have_attribute('data-pant-id', '')
        page.locator('#winter-close').click()
        assert page.evaluate('HEWRSApp.ui.snapshot()') == home
        page.evaluate("""async () => {
          const {ownerFeedback} = HEWRSApp;
          await ownerFeedback.hide({suitId:'S13',shirtId:'DS001',state:'NO_TIE',shoeId:'shoe-8',watchId:null},
            {scope:'topwear_shirt',context:'all'});
          await ownerFeedback.sync();
        }""")
        page.evaluate("location.hash='sweaters'")
        dialog.locator('button[data-sweater-id="SW009"]').click()
        expect(page.locator('#winter-status')).to_contain_text('No matching outfit')
        expect(avatar).not_to_be_visible()
        page.locator('#winter-close').click()
        # A different suit with the same shirt must remain available.
        page.evaluate("HEWRSApp.ui.set('topwear',{mode:'item',id:HEWRSApp.connection.aliases.get('S14')})")
        page.evaluate("location.hash='sweaters'")
        dialog.locator('button[data-sweater-id="SW009"]').click()
        expect(avatar).to_have_attribute('data-suit-id', 'S14')
        expect(avatar).to_have_attribute('data-shirt-id', 'DS001')
        page.locator('#winter-close').click()
        page.evaluate('HEWRSApp.ui.reset()')

    dialog = page.locator('#winter-dialog')
    load('index.html#sweaters')
    page.locator('#winter-dialog[open]').wait_for(state='visible')
    grid(ROSTER)
    page.locator('#winter-close').click()
    assert sorted(LAYERS) == sorted(THUMBNAILS) == ROSTER
    assert len(set(LAYERS.values())) == len(set(THUMBNAILS.values())) == len(ROSTER)
    page.evaluate(REGISTRATION, [LAYERS, THUMBNAILS, SHIRT_COMPATIBLE, STANDALONE, JACKETS, SUITS])
    print(json.dumps(page.evaluate(MATCHING, [SHIRT_COMPATIBLE, STANDALONE, SUITS, JACKETS, JEANS])), flush=True)
    if matrix:
        report = page.evaluate(MATRIX, CASES + SUIT_CASES)
        assert len(CASES) == 421 and len(SUIT_CASES) == 576
        assert report['total'] == len(CASES) + len(SUIT_CASES) and not report['problems'], report
        assert report['hands'] > 29000 and report['face'] > 73000, report
        print(json.dumps(report), flush=True)
    check_formality_recovery()
    check_generate_control()
    check_home_conflict()
    check_jeans()
    check_jeans_shortcut()
    check_suit_favorite()
    check_home_suit()
    page.evaluate(SEED)
    saved = page.evaluate(PROTECTED)
    page.evaluate("HEWRSApp.showPage('wardrobe')")
    page.locator('[data-category="sweaters"]').click()
    dialog.wait_for(state='visible')
    grid(ROSTER)
    page.locator('#winter-close').click()
    page.evaluate("HEWRSApp.showPage('home')")
    page.evaluate("location.hash='sweaters'")
    dialog.wait_for(state='visible')
    expect(page.locator('#winter-all')).to_contain_text('23')
    torsos, faces = set(), set()
    for sweater in LAYERS:
        dialog.locator(f'button[data-sweater-id="{sweater}"]').click()
        canvas = dialog.locator(f'canvas#winter-avatar[data-sweater-id="{sweater}"]')
        canvas.wait_for(state='visible', timeout=60000)
        expect(dialog.locator('#winter-apply')).to_have_text('Generate Outfits')
        expect(dialog.locator('#winter-apply')).to_be_in_viewport(ratio=1)
        torso, face = canvas.evaluate(FRAME)
        torsos.add(torso)
        faces.add(face)
        dialog.locator(f'[data-garment-dna="{sweater}"] summary').click()
        expect(dialog.locator('#winter-dna')).to_contain_text(sweater)
        if sweater in CORRECTED_BRANDS:
            facts = dialog.locator('#winter-dna dt').evaluate_all(
                'rows => Object.fromEntries(rows.map(r=>[r.innerText,r.nextElementSibling.innerText]))')
            brand = CORRECTED_BRANDS[sweater]
            assert brand in facts['Brand'] and facts['Material'] == 'Unconfirmed', facts
            expect(dialog.locator(f'.wn-item[data-item-id="{sweater}"]')).to_contain_text(brand)
            if sweater == 'SW009':
                assert 'check' in facts['Pattern'].lower() and 'confirmed by owner' in facts['Brand'].lower(), facts
            else:
                assert 'Louis Vuitton Paris' in facts['Brand'], facts
                assert 'monogram' in facts['Pattern'].lower() and 'ribbed crew' in facts['Neckline'].lower(), facts
                assert re.search(r'ivory|oatmeal', facts['Color'], re.I), facts
                expect(canvas).to_have_attribute('data-state', 'NO_TIE')
                expect(canvas).to_have_attribute('data-shirt-id', '')
                expect(canvas).to_have_attribute('data-blazer-id', '')
                expect(dialog.locator('.wn-item[data-item-id="PB002"]')).to_be_visible()
        if sweater in ROSTER[6:]:
            expect(dialog.locator('.wn-result .wn-note')).to_contain_text(sweater)
        dialog.locator('.wn-item').evaluate_all("""async rows => Promise.all(rows.map(async row => {
           const img = row.querySelector('img');
           await img.decode();
           if (img.hidden || !img.naturalWidth) throw Error('Outfit thumbnail '+row.dataset.itemId);
        }))""")
        page.locator('#winter-back').click()
    page.locator('#winter-all').click()
    dialog.locator('canvas#winter-avatar[data-sweater-id]').wait_for(state='visible')
    expect(dialog.locator('.wn-result strong').first).to_have_text('1 of 20')
    first = dialog.locator('#winter-avatar').get_attribute('data-sweater-id')
    page.locator('#winter-previous').click()
    expect(dialog.locator('.wn-result strong').first).to_have_text(re.compile(r'^(\d+) of \1$'))
    page.locator('#winter-next').click()
    expect(dialog.locator('#winter-avatar')).to_have_attribute('data-sweater-id', first)
    page.locator('#winter-back').click()
    assert len(torsos) == len(LAYERS), 'Repeated sweater frames'
    assert len(faces) == 1, 'Avatar face changed between sweaters'
    layered = choose_white_shirt()
    for item in ('DS001', 'PW003'):
        dialog.locator(f'.wn-item[data-item-id="{item}"] img').evaluate('image => image.decode()')
    layered.evaluate(FRAME)
    page.locator('#winter-favorite').click()
    expect(page.locator('#winter-favorite')).to_have_text('Unsave')
    page.locator('#winter-hide').click()
    expect(page.locator('#winter-status')).to_contain_text('No matching outfit')
    expect(layered).not_to_be_visible()
    page.locator('#winter-close').click()
    assert page.evaluate(PROTECTED) == saved, 'Browsing or rendering changed existing records'

    # Preserve a saved and hidden historical look while adding a second-batch
    # favorite. Its no-shirt state must survive a later DS001 rejection.
    load('app.html#sweaters-new')
    dialog.wait_for(state='visible')
    grid(ROSTER[11:])
    page.locator('#winter-catalogue').click()
    grid(ROSTER)
    page.locator('#winter-latest').click()
    grid(ROSTER[11:])
    page.locator('#winter-all').click()
    group = dialog.locator('canvas#winter-avatar[data-sweater-id]')
    visible = set()
    for pos in range(1, 13):
        if pos > 1:
            page.locator('#winter-next').click()
        group.wait_for(state='visible')
        expect(dialog.locator('.wn-result strong').first).to_have_text(re.compile(f'^{pos} of '))
        visible.add(group.get_attribute('data-sweater-id'))
    assert visible == set(ROSTER[11:]), visible
    page.locator('#winter-back').click()
    grid(ROSTER[11:])
    page.locator('#winter-catalogue').click()
    dialog.locator('button[data-sweater-id="SW011"]').click()
    new_look = dialog.locator('canvas#winter-avatar[data-sweater-id="SW011"]')
    new_look.wait_for(state='visible')
    filters = page.locator('#winter-filters')
    if not filters.evaluate('el => el.open'):
        filters.locator('summary').click()
    page.locator('#winter-shirtId').select_option('none')
    page.locator('#winter-blazerId').select_option('none')
    page.locator('#winter-apply').click()
    new_look.wait_for(state='visible')
    expect(new_look).to_have_attribute('data-shirt-id', '')
    expect(new_look).to_have_attribute('data-blazer-id', '')
    saved_new = new_look.get_attribute('aria-label'), new_look.evaluate(FRAME)
    page.locator('#winter-favorite').click()
    expect(page.locator('#winter-favorite')).to_have_text('Unsave')
    page.locator('#winter-close').click()
    page.wait_for_function("() => !location.hash")
    load('app.html')
    page.locator('#winter-home').wait_for(state='visible')
    assert page.evaluate(PROTECTED) == saved, 'Saved records changed between app entrypoints'
    page.evaluate("location.hash='sweaters'")
    page.locator('#winter-saved').click()
    dialog.get_by_role('button', name='Restore', exact=True).click()
    expect(dialog).to_contain_text('Favorites · 2')
    open_favorite('SW001')
    layered.wait_for(state='visible')
    page.locator('#winter-wear').click()
    page.locator('#winter-confirm-wear').click()
    expect(dialog).to_contain_text('Confirmed wear · 1')
    page.locator('#winter-close').click()
    assert page.evaluate(PROTECTED) == saved, 'Sweater actions modified legacy records'
    page.evaluate("""async () => {
      const app = HEWRSApp, shirt = app.favorites.snapshot().items[0].selection;
      await app.ownerFeedback.hide(shirt, {scope:'shirt',context:'all'});
      await app.ownerFeedback.sync();
    }""")
    page.evaluate("location.hash='sweaters'")
    page.locator('#winter-saved').click()
    open_favorite('SW001')
    expect(page.locator('#winter-status')).to_have_text(re.compile('unavailable|reject', re.I))
    expect(layered).not_to_be_visible()
    page.locator('#winter-back').click()
    page.locator('#winter-saved').click()
    open_favorite('SW011')
    new_look.wait_for(state='visible')
    assert (new_look.get_attribute('aria-label'), new_look.evaluate(FRAME)) == saved_new, 'SW011 favorite changed'

    # These were the first Work/AUTO looks in the previous release. Retain
    # every locked garment and refresh stale copy only in the displayed look.
    page.locator('#winter-close').click()
    prior = page.evaluate("""() => {
      const id = 'hewrs:winter:v1:'+HEWRS_INPUT_SHA256, data = JSON.parse(localStorage.getItem(id));
      const base = {state:'NO_TIE',shirtId:null,watchId:null,style:'AUTO',occasion:'work',controlledRepetition:false};
      data.favorites.push(
        {...base,sweaterId:'SW009',blazerId:'B04',pantId:'PG002',shoeId:'shoe-11',
          key:'SW009|B04|PG002|NONE|NO_TIE|shoe-11',reason:'Medium gray trousers frame the cream knit below the lapels.'},
        {...base,sweaterId:'SW010',blazerId:'B13',pantId:'PT001',shoeId:'shoe-13',
          key:'SW010|B13|PT001|NONE|NO_TIE|shoe-13',reason:'The solid beige crewneck softens the plum check.'}
      );
      localStorage.setItem(id,JSON.stringify(data));
      return localStorage.getItem(id);
    }""")
    for sweater, outfit in [('SW009', 'B04 · PG002 · shoe-11'), ('SW010', 'B13 · PT001 · shoe-13')]:
        page.evaluate("location.hash='sweaters'")
        page.locator('#winter-saved').click()
        open_favorite(sweater)
        expect(dialog.locator('#winter-avatar')).to_have_attribute('aria-label', f'{sweater} · {outfit}')
        expect(page.locator('#winter-favorite')).to_have_text('Unsave')
        expect(dialog.locator('.wn-reason')).to_contain_text('monogram' if sweater == 'SW010' else 'check')
        page.locator('#winter-close').click()
    assert page.evaluate("localStorage.getItem('hewrs:winter:v1:'+HEWRS_INPUT_SHA256)") == prior


def run(browser, url, matrix):
    server = None
    if not url:
        server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
    try:
        with sync_playwright() as play:
            launch = {}
            if os.getenv('PW003_BROWSER_EXECUTABLE'):
                launch['executable_path'] = os.environ['PW003_BROWSER_EXECUTABLE']
                if browser == 'chromium':
                    launch['args'] = ['--no-sandbox', '--disable-gpu']
            client = getattr(play, browser).launch(**launch)
            errors = []
            page = client.new_page(viewport={'width': 390, 'height': 844})
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.route('https://hewrs-ai-service.onrender.com/**', lambda route: route.abort())
            exercise(page, url, matrix)
            assert not errors, errors
            client.close()
            print(json.dumps({'status': 'PASS', 'browser': browser, 'sweaters': list(LAYERS)}))
    finally:
        if server:
            server.shutdown()
            server.server_close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--browser', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--url')
    parser.add_argument('--matrix', action='store_true')
    run(**vars(parser.parse_args()))
