const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('runtime/avatar-v3-candidate-'+fs.readFileSync('index.html','utf8').split('runtime/avatar-v3-candidate-')[1].split('?')[0],'utf8');
for(const m of fs.readFileSync('index.html','utf8').matchAll(/src="([^"?]+)\?v=/g)){
 if(m[1].startsWith('runtime/')){vm.runInThisContext(code.split('/* PREVIEW SOURCE: src/outfit-refill-application.js')[0]);break}
 if(!/runtime-loader|outfit-rejection-core/.test(m[1]))require('../'+m[1]);
}
const connection=HEWRSCleanConnection.create(HEWRS_INPUTS),ui=HEWRSFaceliftModel.create(connection);
global.HEWRSApp={connection,ui};
for(const n of ['data/blazer-picker-images','data/suit-picker-images','data/issue22-picker-images','src/winter-cuffs','src/winter-matching','src/winter-renderer'])require('../'+n+'.js');
const rows=ui.rows.shoes.filter(r=>r.available);
const paths=rows.map(r=>(global.HEWRS_FINAL_SHOE_BINDINGS?.entries.find(x=>x.id===r.id)?.thumbnail||HEWRS_OPTION_CARD_THUMBNAILS.shoes[r.id])?.src)
console.log(rows.length,rows.filter(x=>x.kind==='Sneakers').length,paths.filter(Boolean).length,new Set(paths).size);
assert.equal(new Set(paths).size,rows.length);for(const path of paths)assert(path.includes(require('node:crypto').createHash('sha256').update(fs.readFileSync(path)).digest('hex')));
for(let [c,v] of [['topwear',{mode:'item',id:'ui:shirt-only'}],['bottoms',{mode:'family',id:'jeans'}]]){ui.begin(c);ui.choose(v);ui.commit();console.log(ui.label(c))}
const renderer=HEWRSWinterRenderer.create({dataset:{},getContext:()=>({})},connection);
for(const occasion of ['work','weekend','dinner'])for(const style of ['AUTO','CLASSIC','MODERN','HYBRID']){
 const list=HEWRSWinterMatching.generate({occasion,style,jacketType:'solo',pantType:'jeans'});
 for(const s of list){assert(HEWRSWinterMatching.isValid(s));renderer.plan(s)}
 const pairs=new Set(list.map(s=>s.pantId));console.log(occasion,style,list.length,pairs.size);
 assert(list.length&&pairs.size>1&&list.every(s=>s.sweaterId&&HEWRSDenimTrousers.has(s.pantId)&&!s.suitId&&!s.blazerId));
}
ui.set('topwear',{mode:'any'});
const config={automatic:true,preferences:ui.snapshot(),localDate:'2026-12-19',occasion:'work',style:'AUTO',formality:'any',environment:{date:'2026-12-19',source:'not_assessed'}};
assert.equal(connection.makeRequest(config).prefs.bottoms.id,'jeans');
console.log('Jeans request passed')
// Exercise navigation, visibility and picker bindings with inert DOM and canvas doubles.
const extract=(a,b)=>{const start=code.indexOf(a),end=code.indexOf(b,start);assert(start>=0&&end>start,a);return code.slice(start,end)};
const run=new Function('ui','assert','renderer','connection',`return (async()=>{
const root=globalThis,ctx={occasion:'work',style:'AUTO',formality:'any',localDate:'2026-12-19'};
const nodes={},el=()=>({style:{},dataset:{},children:[],append(x){this.children.push(x)},setAttribute(){},getContext(){return {clearRect(){},drawImage(){}}}});
const $=id=>nodes[id]??=el(), noop=()=>{}, need=assert, copy=structuredClone;
let generation=0,options=[],optionIndex=-1,current=null,currentOption=null,producing=null,report,lastRequest,optionHistoryToken,optionPreferenceToken,busy=false,feedbackReadError=null;
const store={readForGeneration:()=>({token:0}),assertCurrent:noop},learning={assertCurrent:noop},weather={request:()=>({source:'not_assessed'})},syncLearningFor=()=>({token:0}),currentContext=()=>ctx;
const setBusy=x=>busy=x,autoWeather={cancel:noop},checkRejectionFeedbackAsync=async()=>({}),rejectionGate=()=>store,status=noop,showPage=noop,displayCurrent=noop,clearKnit=noop;
root.HEWRSWinter={blazerMatches:f=>({pick:limit=>HEWRSWinterMatching.generate({...f,limit}),allowed:HEWRSWinterMatching.isValid})};
${extract('let blazerList = null','function reserveJeans')}
${extract('function currentKnitAllowed','// Refill the visible list')}
${extract('function presentFrame(){','function diagnosticSnapshot')}
${extract('async function presentKnit(s)','function knitResultRow')}
${extract('async function stepOption(delta)','function installSwipeNavigation')}
${extract("let sweaterChoice='';","function wardrobeRows(group)")}
for(const row of ui.rows.shoes.filter(s=>s.available)){
 const n=el();addPickerPhoto(n,'shoes',row.id);assert(n.children[0].src);
}
ui.set('topwear',{mode:'item',id:'ui:shirt-only'});sweaterChoice='only';
knitCanvas=el();knitRenderer={render:async s=>renderer.plan(s)};
$('outfit-output').hidden=true;
await generateHomeSweaters();assert.equal(visibleList().length,18);assert.equal($('outfit-output').hidden,false);
for(let i=1;i<=18;i++){await stepOption(1);assert.equal(visiblePosition(),i%18)}
await stepOption(-1);assert.equal(visiblePosition(),17);
console.log('Footwear bindings, visibility, forward and backward navigation passed');
})()`);
run(ui,assert,renderer,connection).catch(e=>{console.error(e);process.exitCode=1});
