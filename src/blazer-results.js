// Home presents one ordered list with or without a blazer anchor. The conventional engine
// retains its own validated rows for rejection/refill. Sweater identities stay
// in the knit ledger, never in the historical dress-shirt schema.
let blazerList = null, activeKnit = null, knitCanvas = null, knitRenderer = null;
const winter = () => root.HEWRSWinter;
const knitOf = row => row?.knit ? row._hewrsConnected.canonical_selection : null;
const visibleList = () => blazerList?.base === options ? blazerList.rows : options;
function visiblePosition() {
 if(activeKnit)return visibleList().findIndex(o=>knitOf(o)?.key===activeKnit.key);
 if(visibleList()===options)return optionIndex;
 return visibleList().indexOf(currentOption);
}
function reserveJeans(base,capacity,avoid){
 // A denim-heavy list can use both turns of every pair before the
 // sweaters are considered. Keep the winner, the displayed selection
 // and exact approvals. Trade only the last excess jeans rows for
 // already validated alternatives, preserving their original order.
 const denim=root.HEWRSDenimTrousers;
 const jeans=o=>denim.has(o._hewrsConnected.canonical_selection.pantId);
 const slots=denim.ids.reduce((n,id)=>n+root.HEWRSOptionSetPolicy.itemLimit(id),0);
 let excess=base.filter(jeans).length+capacity-slots;
 if(excess<=0)return base;
 const keep=new Set(base);
 const alternatives=options.filter(o=>!keep.has(o)&&!jeans(o));
 for(let i=base.length-1;i>0 && excess>0 && alternatives.length;i--){
   const row=base[i];
   if(!jeans(row)||row===avoid||row._hewrsConnected.owner_approval)continue;
   keep.delete(row);
   keep.add(alternatives.shift());
   excess--;
 }
 return options.filter(o=>keep.has(o));
}
function buildBlazerList(q,avoid=currentOption) {
 blazerList=null;
 const p=q?.prefs, top=p && ui.selectedTop(p);
 if(!q?.automatic || !options.length || (p?.topwear.mode!=='any' && top?.kind!=='blazer') ||
     (q.stylist && !['research','heuristic'].includes(q.stylist.mode)) ||
     !winter()?.blazerMatches || ['item','family'].includes(p.tie.mode) || p.watch.mode==='item')return;
 const cold=root.HEWRSWeather.below50(q.environment);
 const filter={blazerId:top?.sourceId,occasion:q.context.occasion,style:q.executiveStyle,localDate:q.localDate,
  requiredFormality:q.context.requiredFormality,below50:cold,
  environment:q.environment?.source==='not_assessed'?null:q.environment};
 for(const [role,key] of [['shirt','shirtId'],['shoes','shoeId'],['bottoms','pantId']]){
   if(p[role].mode==='item')filter[key]=p[role].id;
 }
 if(p.shirt.mode==='family'){
   if(!ui.filter('shirt',{color:p.shirt.id}).some(r=>r.id==='DS001'))return;
   filter.shirtId='DS001';filter.shirtFamily='white';
 }
 const total=Math.min(root.HEWRSOptionSetPolicy.target,q.limit||20);
 let capacity=Math.min(total-1,cold?6:4);
 if(capacity<1)return;
 if(p.bottoms.mode==='family')filter.pantType='jeans';const match=winter().blazerMatches(filter);
 // Count physical garments in every retained conventional outfit. If fewer
 // sweaters fit, recompute against the extra conventional rows that return.
 while(capacity>0){
   let base=options.slice(0,total-capacity);
   if(avoid && options.includes(avoid) && !base.includes(avoid))base[base.length-1]=avoid;
   if(!top && !cold && p.bottoms.mode==='any')base=reserveJeans(base,capacity,avoid);
   const usedIds=base.flatMap(o=>{
     const s=o._hewrsConnected.canonical_selection;
     return [s.blazerId,s.shirtId,s.shoeId,s.pantId].filter(Boolean);
   });
   const knits=match.pick(capacity,usedIds);
   if(knits.length<capacity){capacity=knits.length;continue;}
   const rows=base.slice();
   for(let i=0;i<knits.length;i++){
     const at=Math.max(1,Math.floor((i+.5)*(knits.length+base.length)/knits.length));
     rows.splice(at,0,{knit:true,_hewrsConnected:{canonical_selection:knits[i]}});
   }
   blazerList={base:options,rows,match,cold};
   return;
 }
}
function tryBlazerList(q,avoid) {
 try{buildBlazerList(q,avoid);}
 catch(e){blazerList=null; status('Sweater matches unavailable. '+errorText(e),true);}
}
function currentKnitAllowed(s){
 return !!(s && blazerList?.base===options && blazerList.match.allowed(s));
}
// Refill the visible list. Conventional candidates displaced by knits were
// never shown. They neither occupy replacement slots nor count as approvals.
function retainShown(previous,regular){
 if(!blazerList || blazerList.base!==previous)return regular;
 const retained=new Set(regular);
 const rows=blazerList.rows.filter(row=>row.knit?currentKnitAllowed(knitOf(row)):retained.has(row));
 const base=rows.filter(row=>!row.knit);
 blazerList=rows.length>base.length?{...blazerList,base,rows}:null;
 return base;
}
function knitReservations(){
 const b=connection.blazerConnection;
 return visibleList().filter(knitOf).map(row=>{
   const s=knitOf(row);
   return [s.blazerId && b.knownBlazer(s.blazerId).historyId,
     b.knownPant(s.pantId).historyId,s.shirtId && 'shirt-'+s.shirtId,s.shoeId].filter(Boolean);
 });
}
function commitRefill(next,kept){
 if(blazerList?.base===options){
   // The engine returns validated copies of the retained rows in order.
   let i=0;
   const rows=blazerList.rows.map(row=>row.knit?row:next[i++]);
   need(i===kept,'The displayed list changed during replacement.');
   blazerList={...blazerList,base:next,rows:rows.concat(next.slice(kept))};
 }
 options=next;
}
// Only the visible rows count toward the shared sneaker cap. A knit may
// displace an ordinary sneaker outfit or use a free slot of its own.
function visibleBlazerReport(report,rows,q) {
 const result={...report,options:rows,returned_options:rows.length};
 if(report.option_policy?.sneaker_max!=null){
   const ids=rows.map(row=>row._hewrsConnected.canonical_selection.shoeId);
   const budget=root.HEWRSOptionSetPolicy.sneakerBudget(q.context.occasion,q.executiveStyle,ids);
   result.option_policy={...report.option_policy,sneaker_options:budget.used};
 }
 return result;
}
function publicBlazerState(state){
 const rows=visibleList();
 if(rows===options || !state.report)return state;
 const position=visiblePosition();
 const shown={...state,optionIndex:position,optionCount:rows.length,
  report:visibleBlazerReport(state.report,copy(rows),lastRequest)};
 if(activeKnit && position>=0)Object.assign(shown,{selection:copy(activeKnit),origin:'engine',score:null});
 return shown;
}
function knitCard(s,index,total){
 const api=root.HEWRSWinterMatching, sw=api.get(s.sweaterId);
 const thumb=root.HEWRSWinterRenderer.layers[sw.id].thumbnail, thumbs=root.HEWRS_OPTION_CARD_THUMBNAILS;
 const name=(group,id)=>api.options[group].find(r=>r.id===id)?.name||id;
 const photo=root.HEWRSAdditionalBlazers.photo(s.blazerId)||root.HEWRS_ISSUE22_PICKER_IMAGES?.items?.[s.blazerId]||root.HEWRS_BLAZER_PICKER_IMAGES?.items?.[s.blazerId];
 const pair=root.HEWRSDenimTrousers.has(s.pantId)?root.HEWRSDenimTrousers.record(s.pantId):
  s.pantId==='PW003'?root.HEWRSIvoryTrousers.record():null;
 const shoe=root.HEWRS_FINAL_SHOE_BINDINGS?.entries.find(r=>r.id===s.shoeId);
 const item=(role,id,label,image)=>({role,id,name:label,image:image?.src?{...image,source_key:image.source_key||id,sha256:image.sha256||id}:null});
 const items=[
  ...(s.blazerId?[item('Blazer',s.blazerId,name('blazers',s.blazerId),photo)]:[]),
  item('Sweater',sw.id,sw.name,{src:thumb.url+'?v='+thumb.sha256.slice(0,16),sha256:thumb.sha256}),
  ...(s.shirtId?[item('Shirt',s.shirtId,name('shirts',s.shirtId),(root.HEWRS_NON_SUIT_CARD_THUMBNAILS?.[s.shirtId]||thumbs.shirts[s.shirtId])?.no_tie)]:[]),
  s.suitId?item('Suit',s.suitId,name('suits',s.suitId),{src:api.options.suits.find(x=>x.id===s.suitId)?.photo}):item('Trousers',s.pantId,name('pants',s.pantId),pair?.thumbnail||thumbs.pants[s.pantId]),
  item('Shoes',s.shoeId,name('shoes',s.shoeId),shoe?.thumbnail||thumbs.shoes[s.shoeId])
 ];
 return {schema:'hewrs.blazer-knit.v1',selection:copy(s),key:s.key,title:'Option '+String(index+1).padStart(2,'0'),
  position:index+1,total,date:ctx.localDate,origin:s.blazerId?'Blazer with sweater':'Sweater',scoreLabel:'Sweater · No tie',scoreValue:'',items};
}
function clearKnit(){
 if(!activeKnit)return;
 activeKnit=null;
 $('outfit-output').removeAttribute('data-knit');
 $('blazer-knit-actions').hidden=true;
 $('blazer-knit-note').hidden=true;
 cardPresentationKey=null;
}
function refreshKnitNav(){
 const next=$('blazer-knit-next');
 if(!next)return;
 const count=visibleList().filter(knitOf).length;
 next.hidden=!count||!current||optionIndex<0;
 if(!next.hidden){
   next.textContent='Sweaters · '+count;next.disabled=busy;
   next.setAttribute('aria-label','Next sweater outfit · '+count+' in this list');
 }
}
function displayKnit(){
 const s=activeKnit, i=visiblePosition();
 if(!s || i<0 || !currentKnitAllowed(s)){clearKnit();return false;}
 const n=visibleList().length, m=knitCard(s,i,n);
 const changed=cardPresentationKey!==m.key;
 cardPresentation=m;
 if(changed){optionCards.mount($('option-card-items'),m,{onItem:showCardItem});cardPresentationKey=m.key;}
 $('outfit-output').dataset.knit=s.sweaterId;
 $('option-card').dataset.option=String(i+1);
 $('lb-card-title').textContent=m.title;
 $('lb-card-count').textContent='of '+n+' · '+m.date;
 $('option-count').textContent='Option '+(i+1)+' of '+n;
 $('style-explanation').textContent='Sweater + '+(root.HEWRSDenimTrousers.has(s.pantId)?'jeans':'trousers')+' · No tie';
 $('prev-option').disabled=$('next-option').disabled=busy||n<2;
 $('open-results').disabled=busy;
 $('selection-ids').textContent=[s.blazerId,s.sweaterId,s.shirtId,s.pantId,s.shoeId].filter(Boolean).join(' · ');
 $('selection-origin').textContent='Sweater outfit';
 $('new-garment-note').hidden=!root.HEWRSAdditionalBlazers.has(s.blazerId);
 const sw=root.HEWRSWinterMatching.get(s.sweaterId);
 const pending=!sw.fitApproved?' Fit review pending.':sw.id==='SW001'&&s.blazerId==='B15'?' Layering review pending.':'';
 $('blazer-knit-note').textContent=s.reason+pending;
 $('blazer-knit-note').hidden=false;
 $('blazer-knit-actions').hidden=false;
 $('blazer-knit-save').textContent=winter().saved(s)?'Unsave':'Save look';
 for(const b of $('blazer-knit-actions').children)b.disabled=busy;
 updateLogButtons();
 if(changed)$('page-outfits').scrollTop=0;
 return true;
}
async function presentKnit(s){
 const token=++generation, list=blazerList;
 const stillHere=()=>token===generation && list===blazerList && options===list.base;
 setBusy(true);renderer.cancel();autoWeather.cancel();
 try{
   const snap=await checkRejectionFeedbackAsync();
   if(!stillHere())return {cancelled:true};
   need(currentKnitAllowed(s),'Sweater choices changed. Generate again.');
   if(!knitRenderer){
     knitCanvas=el('canvas');knitCanvas.id='blazer-knit-avatar';
     knitRenderer=root.HEWRSWinterRenderer.create(knitCanvas,connection,{resolveUrl});
   }
   // Keep the visible canvas untouched until image and history checks finish.
   const frame=await knitRenderer.render(s);
   if(!stillHere()||frame.cancelled)return {cancelled:true};
   const publish=()=>{
     if(!stillHere())return {cancelled:true};
     rejectionGate().assertCurrent(snap.token);
     store.assertCurrent(optionHistoryToken);learning.assertCurrent(optionPreferenceToken);
     need(currentKnitAllowed(s),'The sweater or outfit history changed. Generate again.');
     const canv=$('blazer-knit-display');
     canv.getContext('2d').clearRect(0,0,996,2748);canv.getContext('2d').drawImage(knitCanvas,0,0);
     canv.dataset.sweaterId=s.sweaterId;canv.dataset.pantId=s.pantId;
     if(s.blazerId)canv.dataset.blazerId=s.blazerId;else delete canv.dataset.blazerId;
     canv.setAttribute('aria-label',[s.blazerId,s.sweaterId,s.pantId,s.shoeId].filter(Boolean).join(' · '));
     activeKnit=s;presentFrame();displayCurrent();status('Sweater outfit ready.');return frame;
   };
   const gate=rejectionGate();
   return gate.withCurrent?await gate.withCurrent(snap.token,publish):publish();
 }finally{if(token===generation){setBusy(false);displayCurrent();}}
}
function chooseShown(i){
 const rows=visibleList();
 if(rows===options)return selectOption(i);
 const row=rows[((i%rows.length)+rows.length)%rows.length];
 return knitOf(row)?presentKnit(knitOf(row)):selectOption(options.indexOf(row));
}
function knitResultRow(s,i){
 const b=button('',async()=>{dismissSheet();const frame=await chooseShown(i);if(!frame?.cancelled)showPage('outfits');});
 b.className='fx-choice';b.dataset.sweaterId=s.sweaterId;
 b.append(el('span',(i+1)+' · '+[s.blazerId,s.sweaterId,s.pantId,s.shoeId].filter(Boolean).join(' · '),'fx-choice-id'),
  el('span',root.HEWRSWinterMatching.get(s.sweaterId).name,'fx-choice-name'),
  el('span','Sweater + '+(root.HEWRSDenimTrousers.has(s.pantId)?'jeans':'trousers'),'fx-option-score'));
 return b;
}
// Knit actions always use the dedicated sweater records. A visible shirt
// does not turn a knitted look into a conventional shirt-only selection.
async function changeKnit(kind,s){
 if(busy||!s||s!==activeKnit)return;
 const snap=await checkRejectionFeedbackAsync();
 need(s===activeKnit && currentKnitAllowed(s),'This look is no longer available.');
 store.assertCurrent(optionHistoryToken);
 const date=ctx.localDate;
 if(kind==='wear')need(date<=localToday(),'Wear can only be confirmed for today or an earlier date.');
 await winter().changeBlazerKnit(kind,s,date,()=>{
   rejectionGate().assertCurrent(snap.token);
   store.assertCurrent(optionHistoryToken);
   need(s===activeKnit && currentKnitAllowed(s),'This selection changed.');
 });
 if(s!==activeKnit)return;
 if(kind==='save'){
   displayCurrent();status(winter().saved(s)?'Saved in My looks.':'Removed from My looks.');
 }else if(kind==='wear'){
   clearKnit();invalidateRecommendations('Sweater wear recorded for '+date+'. Generate again for updated rotation.');
   status('Sweater wear recorded for '+date+'.');
 }else{
   const pos=visiblePosition();
   clearKnit();if(blazerList?.only)return generateHomeSweaters();tryBlazerList(lastRequest);displayCurrent();
   await chooseShown(Math.max(0,Math.min(pos,visibleList().length-1)));
   status('Look hidden. Restore it in Sweaters › My looks.');
 }
}
function logBlazerKnit(){
 const s=activeKnit;
 if(!s||busy)return;
 const {body,actions}=openSheet('Log sweater outfit');
 body.append(el('p',ctx.localDate+' · '+[s.blazerId,s.sweaterId,s.shirtId,s.pantId,s.shoeId].filter(Boolean).join(' · '),'fx-caption'));
 const confirm=button('Confirm wear',async()=>{confirm.disabled=true;try{await changeKnit('wear',s);dismissSheet(false);}finally{confirm.disabled=false;}},true);
 confirm.id='blazer-knit-confirm';
 actions.append(button('Cancel',()=>dismissSheet()),confirm);
}
function installBlazerResults(){
 const canvas=el('canvas');canvas.id='blazer-knit-display';canvas.width=996;canvas.height=2748;
 $('avatar').after(canvas);
 const next=button('',async()=>{
   if(busy||$('outfit-output').hidden)return;
   const rows=visibleList(),start=visiblePosition();
   const i=rows.findIndex((o,k)=>k>start && knitOf(o));
   try{await chooseShown(i<0?rows.findIndex(knitOf):i);}catch(e){status(e.message,true);}
 });
 next.id='blazer-knit-next';next.hidden=true;
 $('open-results').before(next);
 const note=el('p','','fx-caption');note.id='blazer-knit-note';note.hidden=true;
 const actions=el('div');actions.id='blazer-knit-actions';actions.hidden=true;
 for(const [id,label,fn] of [['save','Save look',()=>changeKnit('save',activeKnit)],['log','Log wear',logBlazerKnit],['hide','Hide look',()=>changeKnit('hide',activeKnit)]]){
   const b=button(label,async()=>{try{await fn();}catch(e){status(e.message,true);}},id==='log');
   b.id='blazer-knit-'+id;actions.append(b);
 }
 $('option-card').after(actions,note);
}
function exposeKnitState(api){
 // Older feedback clients read the conventional schema. Only the displayed
 // selection and public list include the new sweater records.
 const props=Object.getOwnPropertyDescriptors(api);
 props.state={value:()=>publicBlazerState(api.state()),enumerable:true};
 root.HEWRSApp=Object.freeze(Object.defineProperties({},props));
}
function refreshBlazerRecords(){
 if(!blazerList || blazerList.base!==options)return;
 if(['outfit_export','outfit_large','outfit_results'].includes(modal?.kind))dismissSheet();
 clearKnit();
 invalidateRecommendations('Sweater records changed. Generate again for current matches.');
}
