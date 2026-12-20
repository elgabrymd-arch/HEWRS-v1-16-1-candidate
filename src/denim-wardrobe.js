// Installed inside the current V3 app. An exact shortcut uses the same
// generator, rejection checks, rotation, weather and render path as Home.
function jeansRows() {
 const picks=ui.rows.bottoms.filter(row=>root.HEWRSDenimTrousers.has(row.id));
 return picks.map(row=>({...row,historyId:connection.blazerConnection.knownPant(row.id).historyId,
    category:'bottoms',choiceId:row.id}));
}
function jeansList() {
 const {body,actions}=openSheet('Jeans',{list:true}), items=jeansRows();
 const search=el('input',undefined,'fx-search'), list=el('div',undefined,'denim-grid');
 search.id='wardrobe-search';search.type='search';search.placeholder='Search by colour or ID';
 search.setAttribute('aria-label','Search jeans');list.id='wardrobe-list';
 function draw(){
  list.replaceChildren();
  const query=search.value.trim().toLowerCase();
  for(const row of items){
   const d=root.HEWRSDenimTrousers.record(row.id), t=d.thumbnail;
   if(!(row.id+' '+row.label+' '+d.binding.record.details).toLowerCase().includes(query))continue;
   const card=el('div',undefined,'denim-pair');
   const b=button('',()=>itemDetails(row,'jeans'));b.dataset.recordId=row.id;
   const img=el('img');img.alt='';img.src=t.src;img.width=t.width;img.height=t.height;
   b.setAttribute('aria-label',row.id+' · '+row.label);
   b.append(img,el('small',row.id),el('strong',row.label.replace(/ (jeans|trousers)$/i,'')));
   const selected=ui.label('bottoms').id===row.id;
   if(selected)b.setAttribute('aria-current','true');
   const go=button('Generate',()=>generateJeans(row.id),true);
   go.dataset.generateJeans=row.id;
   go.setAttribute('aria-label','Generate outfits with '+row.id+' · '+row.label);
   card.append(b,go);list.append(card);
  }
  if(!list.children.length)list.append(el('p','No matching pair.','fx-caption'));
 }
 search.oninput=draw;draw();
 body.append(search,list);
 actions.append(button('Close',()=>dismissSheet()));
}
function checkJeansChoice(){
   if(ui.included())throw Error('A suit includes its own trousers. Change the suit selection on Home to use this pair.');
   if(ctx.formality==='suit_required')throw Error('Home requires a suit. Change formality to use separate trousers.');
}
async function generateJeans(id){
   checkJeansChoice();
   if(ui.selectedTop()?.kind==='shirt-only')throw Error('Shirt-only is a manual selection. Choose Use exact item to finish that outfit.');
   if(busy)throw Error('An outfit is already being generated.');
   const home=ui.snapshot(), preferences=copy(home);
   preferences.bottoms={mode:'item',id};
   dismissSheet(false);showPage('home');status('Matching '+id+'…');
   const epoch=modalEpoch,turn=++generation;
   try{
    const weatherResult=await refreshAutomaticWeather('generate');
    if(turn!==generation||epoch!==modalEpoch||weatherResult?.status==='cancelled'||pageName!=='home')return;
    await generate({automatic:true,stylistMode:'research',preferences,localDate:ctx.localDate,
      occasion:ctx.occasion,formality:ctx.formality,style:ctx.style,environment:weather.request(ctx.localDate)},{prefs:home,jeansShortcut:true});
   }catch(error){if(turn===generation)showGenerationFailure(error);}
}
function jeansActions(row,body,actions) {
 const id=row.id;
 body.dataset.denim=id;
 const go=button('Generate Outfits',()=>generateJeans(id),true);
 go.id='jeans-generate';
 const knits=button('With a sweater',async()=>{dismissSheet(false);await root.HEWRSWinter.openJeans(id);});
 knits.id='jeans-sweater';
 const use=actions.firstElementChild;
 if(use){
   use.classList.remove('fx-primary');
   const original=use.onclick;
   use.onclick=e=>{try{checkJeansChoice();return original(e);}catch(error){sheetError(error);}};
 }
 actions.prepend(go,knits);
 // The two direct actions never change the saved Home locks.
 const note=el('p',root.HEWRSStyleOccasions.labels[ctx.occasion]+' · '+styleLabels[ctx.style]+
   ' · Generate with this pair and your other Home filters. Use exact item to save the pair on Home.','fx-caption');
 body.append(note);
}
function updateJeansHome(){
 updateSweaterHome();
 const b=$('jeans-home');
 if(!b)return;
 const pants=ui.label('bottoms'),top=ui.selectedTop();
 const denim=root.HEWRSDenimTrousers;
 const id=denim.has(pants.id)?pants.id:null;
 const mixed=top?.kind==='blazer' && pants.mode==='any';
 if(mixed)$('pref-bottoms-value').textContent='Trousers + jeans';
 if(pants.mode==='family'){b.dataset.choice='family';b.querySelector('.fx-pref-mode').textContent='Category preference';b.querySelector('.fx-pref-id').textContent='';b.querySelector('.fx-pref-value').textContent='Jeans Only';return;}
 b.dataset.choice=id?'item':'any';
 b.querySelector('.fx-pref-mode').textContent=id?'My selection':denim.ids.length+' in wardrobe';
 b.querySelector('.fx-pref-id').textContent=id||'';
 b.querySelector('.fx-pref-value').textContent=id?pants.name:mixed?'Choose for '+top.sourceId:'Choose a pair';
}
function jeansOptionIndexes(){
 const indexes=[];
 for(const [i,o] of visibleList().entries()){
   const s=o._hewrsConnected?.canonical_selection;
   if(root.HEWRSDenimTrousers.has(s?.pantId))indexes.push(i);
 }
 return indexes;
}
function updateJeansResults(){
 const b=$('jeans-next');
 if(!b)return;
 const indexes=jeansOptionIndexes();
 b.hidden=!indexes.length||indexes.length===visibleList().length||optionIndex<0||!current;
 if(b.hidden)return;
 b.textContent='Jeans · '+indexes.length;
 b.setAttribute('aria-label','Next jeans outfit · '+indexes.length+' in this list');
 b.disabled=busy;
}
function installJeansHome(){
 const b=button('',()=>openPicker('bottoms',true));
 b.className='fx-pref';b.id='jeans-home';
 b.setAttribute('aria-haspopup','dialog');
 const arrow=el('span','›','fx-arrow');arrow.setAttribute('aria-hidden','true');
 b.append(el('span','Jeans','fx-kicker'),el('span','','fx-pref-mode'),
   el('span','','fx-pref-id'),el('span','','fx-pref-value'),arrow);
 $('pref-watch').after(b);updateJeansHome();
 const next=button('',async()=>{
   if(busy||$('outfit-output').hidden)return;
   const indexes=jeansOptionIndexes();
   if(!indexes.length)return;
   const i=indexes.find(n=>n>visiblePosition())??indexes[0];
   try{await chooseShown(i);}catch(e){status(e.message,true);}
 });
 next.id='jeans-next';next.hidden=true;
 $('open-results').before(next);updateJeansResults();
 function linked(){
  if(location.hash!=='#jeans')return;
  history.replaceState(null,'',location.pathname+location.search);
  jeansList();
 }
 root.addEventListener('hashchange',linked);
 linked();
}

let sweaterChoice='';
function addPickerPhoto(n,cat,id){
 const d=cat==='shoes'?(root.HEWRS_FINAL_SHOE_BINDINGS?.entries.find(x=>x.id===id)?.thumbnail||root.HEWRS_OPTION_CARD_THUMBNAILS.shoes[id]):
  cat==='bottoms'&&root.HEWRSDenimTrousers.has(id)?root.HEWRSDenimTrousers.record(id).thumbnail:
  cat==='sweater'?root.HEWRSWinterRenderer.layers[id]?.thumbnail:null;
 if(!d)return;
 const img=el('img');img.alt='';img.dataset.sourceId=id;
 img.width=72;img.height=76;img.style.objectFit='contain';
 img.onerror=()=>img.replaceWith(el('small','Image unavailable'));
 img.src=d.src||d.url;n.append(img);
}
function updateSweaterHome(){
 const b=$('winter-home');if(!b)return;
 const sw=sweaterChoice&&sweaterChoice!=='only'?root.HEWRSWinterMatching.get(sweaterChoice):null;
 b.dataset.choice=sw?'item':sweaterChoice?'family':'any';
 b.querySelector('.fx-pref-mode').textContent=sw?'My selection':sweaterChoice?'Category preference':'Engine';
 b.querySelector('.fx-pref-id').textContent=sw?.id||'';
 b.querySelector('.fx-pref-value').textContent=sw?.name||(sweaterChoice?'Sweater Only':'HEWRS chooses');
}
function openSweaterPicker(){
 const {body,actions}=openSheet('Sweaters',{list:true});
 let draft=sweaterChoice;
 const seg=el('div',undefined,'fx-segment'),engine=button('Engine Choice',()=>choose('')),mine=button('My Selection',()=>choose(draft||null));
 engine.id='picker-engine';mine.id='picker-mine';seg.append(engine,mine);
 const search=el('input',undefined,'fx-search'),list=el('div',undefined,'fx-picker-list');
 search.id='picker-search';search.type='search';search.placeholder='Search name or ID';list.id='picker-list';
 const apply=button('Apply',()=>{
  dismissSheet(false);
  if(sweaterChoice!==draft){sweaterChoice=draft;persistHomePreferences();invalidateRecommendations('Sweater selection changed. Generate again.');}
  updateHome();
 },true);
 apply.id='picker-apply';actions.append(button('Cancel',()=>dismissSheet()),apply);
 function choose(id){
  draft=id;apply.disabled=draft===null;
  engine.setAttribute('aria-pressed',String(id===''));mine.setAttribute('aria-pressed',String(id!==''));
  for(const b of list.children)b.setAttribute('aria-pressed',String(b.dataset.itemId===(id==='only'?'SWEATER_ONLY':id)));
 }
 function draw(){
  list.replaceChildren();
  const q=search.value.trim().toLowerCase();
  for(const sw of [{id:'only',name:'Sweater Only'},...root.HEWRSWinterMatching.items]){
   if(sw.id!=='only'&&!(sw.id+' '+sw.name).toLowerCase().includes(q))continue;
   const b=button('',()=>choose(sw.id));b.className='fx-choice';
   b.dataset.itemId=sw.id==='only'?'SWEATER_ONLY':sw.id;
   if(sw.id!=='only'){addPickerPhoto(b,'sweater',sw.id);b.append(el('span',sw.id,'fx-choice-id'));}
   b.append(el('span',sw.name,'fx-choice-name'));list.append(b);
  }
  choose(draft);
 }
 search.oninput=draw;body.append(seg,search,list);draw();root.HEWRSSheetLayout.focusSearch(search);
}
async function generateHomeSweaters(){
 const p=ui.snapshot(),top=ui.selectedTop();
 need(!['item','family'].includes(p.tie.mode)&&ctx.formality!=='tie_required','Choose No Tie or Engine for sweater outfits.');
 need(p.watch.mode!=='item','Sweaters require Engine or No Watch.');
 const filter={explicitKnit:true,occasion:ctx.occasion,style:ctx.style,localDate:ctx.localDate,requiredFormality:ctx.formality};
 if(sweaterChoice&&sweaterChoice!=='only')filter.sweaterId=sweaterChoice;
 if(top?.kind==='shirt-only')filter.jacketType='solo';
 if(top?.kind==='blazer')filter.blazerId=top.sourceId;
 if(top?.kind==='suit')filter.suitId=top.sourceId;
 if(p.bottoms.mode==='family')filter.pantType='jeans';
 if(p.bottoms.mode==='item'&&!filter.suitId)filter.pantId=p.bottoms.id;
 if(p.shirt.mode==='item')filter.shirtId=p.shirt.id;
 if(p.shirt.mode==='family'){
  need(ui.filter('shirt',{color:p.shirt.id}).some(r=>r.id==='DS001'),'No compatible sweater shirt in that family.');
  filter.shirtId='DS001';filter.shirtFamily='white';
 }
 if(p.shoes.mode==='item')filter.shoeId=p.shoes.id;
 const env=weather.request(ctx.localDate);
 if(env.source!=='not_assessed')filter.environment=env;
 clearKnit();current=null;currentOption=null;producing=null;options=[];optionIndex=-1;blazerList=null;
 optionHistoryToken=store.readForGeneration().token;optionPreferenceToken=syncLearningFor(currentContext()).token;
 const match=winter().blazerMatches(filter),picks=match.pick(root.HEWRSOptionSetPolicy.target,[]);
 report={status:picks.length?'ok':'no_match',options:[]};lastRequest=null;
 if(!picks.length){presentEmpty('No compatible sweater outfits. Check the selected layers, formality and rotation.');showPage('outfits');return;}
 const rows=picks.map(s=>({knit:true,_hewrsConnected:{canonical_selection:s}}));
 blazerList={base:options,rows,match,only:true};
 $('outfit-summary').textContent=rows.length+' sweater outfits';
 const frame=await presentKnit(picks[0]);
 if(!frame?.cancelled)showPage('outfits');
}
