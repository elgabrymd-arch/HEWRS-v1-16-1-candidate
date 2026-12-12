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
 const b=$('jeans-home');
 if(!b)return;
 const pants=ui.label('bottoms'),top=ui.selectedTop();
 const denim=root.HEWRSDenimTrousers;
 const id=denim.has(pants.id)?pants.id:null;
 const mixed=top?.kind==='blazer' && pants.mode==='any';
 if(mixed)$('pref-bottoms-value').textContent='Trousers + jeans';
 const note=id?id+' · '+pants.name:mixed?'Choose a pair for '+top.sourceId:'Choose from 9 pairs';
 b.querySelector('small').textContent=note;
 b.dataset.choice=id?'item':'any';
 const strip=b.querySelector('.denim-preview');
 if(strip.dataset.pair===(id||'all'))return;
 strip.dataset.pair=id||'all';
 strip.replaceChildren(...(id?[id]:['PJ002','PJ008','PJ009']).map(pair=>{
   const img=el('img');img.src=denim.record(pair).thumbnail.src;img.alt='';return img;
 }));
}
function jeansOptionIndexes(){
 const indexes=[];
 for(const [i,o] of visibleList().entries()){
   const s=o._hewrsConnected?.canonical_selection;
   if(s?.blazerId && root.HEWRSDenimTrousers.has(s.pantId))indexes.push(i);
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
 const b=button('',jeansList);
 b.className='wn-entry';b.id='jeans-home';
 const label=el('span');label.append(el('strong','Jeans'),el('small'));
 b.append(label,el('div',undefined,'denim-preview'),el('span','›'));
 $('generate-options').before(b);updateJeansHome();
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
