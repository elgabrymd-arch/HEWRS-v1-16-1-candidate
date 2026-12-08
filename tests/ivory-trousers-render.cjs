#!/usr/bin/env node
'use strict';
/* Execute the exact compiled application renderer with synthetic in-memory
 * state. This verifies source use and bounded pixel changes; browser behavior
 * and independent visual acceptance are separate checks. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const {load,selection,crop,digest,ROOT,WIDTH,HEIGHT}=require('./avatar-v3-fit-runtime.cjs');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const BASE='d77d7c89cba3d154b30c8f19d06beced7a069fbb';
const LAYER_SHA='622b2fdb6a44ce716a67d677449d66f161a2fb7ccb884a2795d9f655cbfd16b7';
const GEOMETRY_SHA='b70676b6b10186285d653b0d8e03e24247a9004afba9bdcae2550558fafb24d2';
const TOP=1210,BOTTOM=2515;
const AVATAR={avatar:'4959b08a7ae11a28da972e92caa9c1d74c4bfe9f89fd2721a64938f6b2aaff93',
 left_hand:'26af452854f6f89c86617d83e9848ae71922d2ff4701877e7903f59c55ebb2b8',
 right_hand:'cfca4394b3d208184fef4f267671af834432ac2f6bd89acea83242a9e118863b'};
const plain=value=>JSON.parse(JSON.stringify(value));
const region=(pixels,top,bottom)=>pixels.subarray(top*WIDTH*4,bottom*WIDTH*4);
function alpha(pixels){const result=Buffer.alloc(pixels.length/4);for(let i=3,j=0;i<pixels.length;i+=4,j++)result[j]=pixels[i];return result;}
function differences(before,after){
 let count=0,left=WIDTH,top=HEIGHT,right=-1,bottom=-1;
 for(let i=0;i<before.length;i+=4)if(before[i]!==after[i]||before[i+1]!==after[i+1]||before[i+2]!==after[i+2]||before[i+3]!==after[i+3]){
  count++;const x=(i/4)%WIDTH,y=Math.floor(i/(WIDTH*4));left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 return {changed_pixels:count,bounds:count?[left,top,right+1,bottom+1]:null};
}
async function decoded(name){
 const bytes=fs.readFileSync(path.join(ROOT,name)),image=await loadImage(bytes),canvas=createCanvas(image.width,image.height);
 canvas.getContext('2d').drawImage(image,0,0);
 const rgba=Buffer.from(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data);
 const result={rgba,width:canvas.width,height:canvas.height,sha256:digest(bytes)};
 canvas.width=canvas.height=1;return result;
}
function ivory(shirt,state,top,shoe='shoe-8'){return {...selection(shirt,state,top),pantId:'PW003',shoeId:shoe};}
const CASES=[
 {name:'B03-DS001-NO_TIE',selection:ivory('DS001','NO_TIE','B03'),route:'continuous'},
 {name:'B03-DS013-T001',selection:ivory('DS013','T001','B03'),route:'legacy'},
 {name:'B02-DS001-NO_TIE',selection:ivory('DS001','NO_TIE','B02'),route:'continuous'},
 {name:'AUTO-B02-DS035-T032-shoe4',selection:ivory('DS035','T032','B02','shoe-4'),route:'continuous',example:'AUTO'},
 {name:'B15-DS013-T001',selection:ivory('DS013','T001','B15'),route:'legacy'},
 {name:'HYBRID-B15-DS019-NO_TIE-shoe15',selection:ivory('DS019','NO_TIE','B15','shoe-15'),route:'legacy',example:'HYBRID'},
 {name:'B06-DS035-NO_TIE',selection:ivory('DS035','NO_TIE','B06'),route:'continuous'},
 {name:'MODERN-B10-DS019-NO_TIE-shoe15',selection:ivory('DS019','NO_TIE','B10','shoe-15'),route:'legacy',example:'MODERN'},
 {name:'B11-DS013-NO_TIE-shoe8',selection:ivory('DS013','NO_TIE','B11'),route:'legacy'},
 {name:'SHIRT_ONLY-DS001-NO_TIE',selection:ivory('DS001','NO_TIE','shirt-only'),route:'continuous'},
 {name:'SHIRT_ONLY-DS013-T001',selection:ivory('DS013','T001','shirt-only'),route:'legacy'},
 {name:'B03-DS035-T032',selection:ivory('DS035','T032','B03'),route:'continuous'},
];
async function main(){
 const args=process.argv.slice(2);assert.ok(args.length===0||(args.length===2&&args[0]==='--output'),'Usage: node --expose-gc tests/ivory-trousers-render.cjs [--output DIRECTORY]');
 const output=path.resolve(args[1]||path.join(ROOT,'evidence/ivory-trousers/native'));fs.mkdirSync(output,{recursive:true});
 const data=JSON.parse(fs.readFileSync(path.join(ROOT,'data/ivory-trousers.json'),'utf8'));
 assert.equal(data.binding.layer.sha256,LAYER_SHA,'Independent registered trouser identity');
 const newLayer=await decoded(data.binding.layer.url),original=await decoded('assets/'+GEOMETRY_SHA+'.png');
 assert.deepEqual([newLayer.width,newLayer.height],[WIDTH,HEIGHT]);
 assert.equal(original.sha256,GEOMETRY_SHA);assert.equal(newLayer.sha256,LAYER_SHA);
 const newAlpha=alpha(newLayer.rgba),originalAlpha=alpha(original.rgba);
 assert.ok(newAlpha.equals(originalAlpha),'New source keeps every approved trouser alpha pixel');
 assert.ok(differences(newLayer.rgba,original.rgba).changed_pixels>10000,'New ivory material is visible and differs from the geometry control');
 const directAlphaSha=digest(newAlpha);
 const now=load();assert.equal(now.metadata.kind,'EXACT_SHIPPED_RUNTIME_PREFIX');assert.deepEqual(now.metadata.overlays,[]);
 for(const [key,expected]of Object.entries(AVATAR))assert.equal(now.connection.manifest.static[key].sha256,expected,'Approved '+key+' source');
 assert.ok(now.g.HEWRSOutfitFeedback.ownerRuleCheck(CASES.find(row=>row.name.startsWith('B11')).selection).allowed,'B11 shoe-8 and No Tie satisfy its owner rule');
 const records=[],examples=[];
 for(const item of CASES){
  const oldSelection={...item.selection,pantId:'PG003'},before=await now.capture(oldSelection),after=await now.capture(item.selection);
  assert.deepEqual(after.selection,item.selection);
  assert.ok(after.source_bindings.some(row=>row.sha256===LAYER_SHA),'Selected new layer is in the actual render plan: '+item.name);
  assert.ok(!after.source_bindings.some(row=>row.sha256===GEOMETRY_SHA),'Old PG003 image is not substituted for PW003: '+item.name);
  if(after.plan.pants)assert.equal(after.plan.pants.sha256,LAYER_SHA,'Direct trouser descriptor: '+item.name);
  const continuous=after.plan.operation==='CONTINUOUS_SOURCE_SHIRT';
  assert.equal(continuous,item.route==='continuous','Expected independent rendering route: '+item.name);
  assert.ok(region(before.rgba,0,TOP).equals(region(after.rgba,0,TOP)),'Head, torso, shirt and tie above trousers are unchanged: '+item.name);
  assert.ok(region(before.rgba,BOTTOM,HEIGHT).equals(region(after.rgba,BOTTOM,HEIGHT)),'Feet and shoes below trousers are unchanged: '+item.name);
  assert.ok(alpha(before.rgba).equals(alpha(after.rgba)),'Complete composed avatar alpha is unchanged: '+item.name);
  const diff=differences(before.rgba,after.rgba);
  assert.ok(diff.changed_pixels>10000,'Actual visible trouser pixels changed: '+item.name);
  assert.ok(diff.bounds[1]>=TOP&&diff.bounds[3]<=BOTTOM,'Every changed pixel lies within the original trouser height: '+item.name);
  const result={name:item.name,selection:plain(item.selection),route:item.route,operation:after.plan.operation||after.plan.kind,
   rgba_sha256:after.rgba_sha256,control_rgba_sha256:before.rgba_sha256,selected_source_sha256:LAYER_SHA,
   ...diff,upper_unchanged:true,feet_unchanged:true,full_alpha_unchanged:true,elapsed_ms:after.elapsed_ms};
  records.push(result);
  if(item.example){
   const filename=item.name+'.png',phone=item.name+'-phone.png';
   fs.writeFileSync(path.join(output,filename),after.png);
   fs.writeFileSync(path.join(output,phone),crop(now.canvas,[0,0,WIDTH,HEIGHT],390));
   examples.push({style:item.example,selection:plain(item.selection),native:filename,phone,rgba_sha256:after.rgba_sha256});
  }
  if(item.name===CASES[0].name){
   fs.writeFileSync(path.join(output,'control-PG003.png'),before.png);
   fs.writeFileSync(path.join(output,'new-PW003.png'),after.png);
  }
  console.log('PW003_RENDER '+records.length+'/'+CASES.length+' '+item.name+' '+diff.changed_pixels+' changed pixels');
  if(global.gc)global.gc();
 }
 const denials=[];
 for(const top of ['B01','B06','B10'])for(const tie of ['T001','T032']){
  const requested=ivory('DS001',tie,top),before=Buffer.from(now.canvas.getContext('2d').getImageData(0,0,WIDTH,HEIGHT).data),last=plain(now.renderer.last());
  assert.throws(()=>now.plan(requested),error=>error.code==='HEWRS_LINEN_NO_TIE','No tied linen plan: '+top+'/'+tie);
  await assert.rejects(now.renderer.render(requested),error=>error.code==='HEWRS_LINEN_NO_TIE','No tied linen rendering: '+top+'/'+tie);
  const after=Buffer.from(now.canvas.getContext('2d').getImageData(0,0,WIDTH,HEIGHT).data);
  assert.ok(before.equals(after),'Denied tied linen request paints no pixels');
  assert.deepEqual(plain(now.renderer.last()),last,'Denied tied linen request keeps the committed selection');
  denials.push({selection:requested,error:'HEWRS_LINEN_NO_TIE',painted:false});
 }
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'hewrs-pw003-baseline-'));
 const controls=[];let baselineMetadata;
 try{
  const html=execFileSync('git',['show',BASE+':index.html'],{cwd:ROOT}),file=path.join(temp,'index.html');fs.writeFileSync(file,html);
  const baseline=load({entrypoint:path.relative(ROOT,file)});
  baselineMetadata={commit:BASE,entrypoint_sha256:digest(html),runtime:baseline.metadata.runtime,runtime_sha256:baseline.metadata.runtime_sha256};
  const selections=[
   {...selection('DS017','T030','S13'),shoeId:'shoe-11'},
   selection('DS035','NO_TIE','S14'),
   selection('DS013','T001','B08'),
  ];
  for(const selected of selections){
   const before=await baseline.capture(selected),after=await now.capture(selected);
   assert.equal(after.rgba_sha256,before.rgba_sha256,'Complete old-garment frame unchanged since pre-intake release: '+JSON.stringify(selected));
   assert.deepEqual(plain(after.source_bindings),plain(before.source_bindings),'Every old garment source is unchanged');
   controls.push({selection:selected,rgba_sha256:after.rgba_sha256,baseline_rgba_sha256:before.rgba_sha256,full_frame_unchanged:true});
   console.log('PW003_PRESERVED '+(selected.suitId||selected.blazerId)+' '+selected.shirtId);
   if(global.gc)global.gc();
  }
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
 const report={schema:'hewrs.ivory-trousers.native-render.v1',status:'PASS',runtime:now.metadata,baseline:baselineMetadata,
  native_dimensions:[WIDTH,HEIGHT],source_alpha:{geometry_sha256:GEOMETRY_SHA,new_layer_sha256:LAYER_SHA,
   alpha_sha256:directAlphaSha,exact_approved_source_alpha:true},
  allowed_changed_rows:[TOP,BOTTOM],new_trouser_cases:records.length,preserved_baseline_cases:controls.length,
  tied_linen_denials:denials.length,records,controls,denials,examples,
  scope:'Actual compiled native renderer; no owner storage, paid provider calls or browser UI claims.',
  visual_acceptance:'Requires separate inspection of the captured full-avatar examples.'};
 fs.writeFileSync(path.join(output,'REPORT.json'),JSON.stringify(report,null,2)+'\n');
 console.log('IVORY_NATIVE_RENDER='+JSON.stringify({status:report.status,new_trouser_cases:records.length,preserved_baseline_cases:controls.length,tied_linen_denials:denials.length,examples:examples.map(x=>x.native),output}));
}
main().catch(error=>{console.error(error.stack||error);process.exitCode=1;});
