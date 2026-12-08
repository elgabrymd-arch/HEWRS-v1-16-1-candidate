#!/usr/bin/env node
'use strict';
// Register the generated PW003 garment to the unchanged approved trouser alpha.
// This is deterministic asset registration, not fabric/color synthesis.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {createCanvas,loadImage,ImageData}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'..');
const GENERATED='provenance/ivory-trousers/PW003-generated-source.png';
const GEOMETRY='assets/b70676b6b10186285d653b0d8e03e24247a9004afba9bdcae2550558fafb24d2.png';
const OWNER_SHA='a303368dbe021217c555ba197fff7bad97ce37afc7c07f91cf9b1316e51b7e08';
const GENERATED_SHA='b9cd694a97c8cf0947c5ea44c9d09a8bad1d92367d29ab7cb268fa7b2f3b6874';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function need(v,m){if(!v)throw Error(m);}
async function pixels(name){const image=await loadImage(path.join(ROOT,name)),canvas=createCanvas(image.width,image.height),ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);return {width:image.width,height:image.height,data:ctx.getImageData(0,0,image.width,image.height).data};}
function runs(im,y,threshold=1){
 const out=[];let start=null;
 for(let x=0;x<=im.width;x++){
  const active=x<im.width&&im.data[(y*im.width+x)*4+3]>=threshold;
  if(active&&start===null)start=x;
  if(!active&&start!==null){if(x-start>16)out.push([start,x-1]);start=null;}
 }
 return out.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0])).slice(0,2).sort((a,b)=>a[0]-b[0]);
}
function split(im,top,bottom,threshold){for(let y=top+50;y<bottom;y++)if(runs(im,y,threshold).length===2&&runs(im,y+1,threshold).length===2)return y;throw Error('No trouser crotch separation');}
function writeOrCheck(name,bytes,write){const p=path.join(ROOT,name);if(write){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,bytes);}else need(fs.existsSync(p)&&fs.readFileSync(p).equals(bytes),'Non-reproducible asset '+name);}
async function main(){
 const write=process.argv.includes('--write');
 need(sha(fs.readFileSync(path.join(ROOT,GENERATED)))===GENERATED_SHA,'Generated source identity changed');
 need(sha(fs.readFileSync(path.join(ROOT,GEOMETRY)))===path.basename(GEOMETRY,'.png'),'Approved geometry changed');
 const source=await pixels(GENERATED),reference=await pixels(GEOMETRY);
 need(source.width===766&&source.height===2054,'Unexpected generated canvas');
 need(reference.width===996&&reference.height===2748,'Unexpected approved canvas');
 // Main garment excludes sparse generation artifacts in otherwise empty space.
 const sourceTop=898,sourceBottom=1910,targetTop=1210,targetBottom=2514;
 const sourceSplit=split(source,sourceTop,sourceBottom,220),targetSplit=split(reference,targetTop,targetBottom,1);
 const rgba=new Uint8ClampedArray(reference.data.length);
 for(let y=targetTop;y<=targetBottom;y++){
  const lower=y>=targetSplit;
  const sy=Math.round(lower?sourceSplit+(y-targetSplit)/(targetBottom-targetSplit)*(sourceBottom-sourceSplit):sourceTop+(y-targetTop)/(targetSplit-targetTop)*(sourceSplit-sourceTop-1));
  const targetRuns=runs(reference,y,1),sourceRuns=runs(source,sy,220);
  need(targetRuns.length&&sourceRuns.length,'Missing registered row '+y);
  for(let leg=0;leg<targetRuns.length;leg++){
   const target=targetRuns[leg];
   let segment=sourceRuns[Math.min(leg,sourceRuns.length-1)];
   if(targetRuns.length===1&&sourceRuns.length===2)segment=[sourceRuns[0][0],sourceRuns[1][1]];
   if(targetRuns.length===2&&sourceRuns.length===1){const mid=Math.floor((segment[0]+segment[1])/2);segment=leg===0?[segment[0],mid]:[mid+1,segment[1]];}
   for(let x=target[0];x<=target[1];x++){
    const dest=(y*reference.width+x)*4,alpha=reference.data[dest+3];if(!alpha)continue;
    const sx=segment[0]+(x-target[0])/Math.max(1,target[1]-target[0])*(segment[1]-segment[0]);
    const lo=Math.floor(sx),hi=Math.min(segment[1],lo+1),fraction=sx-lo;
    for(let c=0;c<3;c++)rgba[dest+c]=Math.round(source.data[(sy*source.width+lo)*4+c]*(1-fraction)+source.data[(sy*source.width+hi)*4+c]*fraction);
    rgba[dest+3]=alpha;
   }
  }
 }
 let alphaEqual=true;for(let i=3;i<rgba.length;i+=4)if(rgba[i]!==reference.data[i])alphaEqual=false;
 need(alphaEqual,'Registered alpha must exactly preserve approved silhouette');
 const canvas=createCanvas(996,2748);canvas.getContext('2d').putImageData(new ImageData(rgba,996,2748),0,0);
 const layer=canvas.toBuffer('image/png'),layerSha=sha(layer),layerPath='assets/ivory-trousers/PW003-render-'+layerSha.slice(0,16)+'.png';
 const thumbCanvas=createCanvas(192,224),ctx=thumbCanvas.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const height=208,width=615*height/1305;ctx.drawImage(canvas,191,1210,615,1305,(192-width)/2,8,width,height);
 const thumbnail=thumbCanvas.toBuffer('image/png'),thumbSha=sha(thumbnail),thumbPath='ui/option-cards/'+thumbSha+'.png';
 writeOrCheck(layerPath,layer,write);writeOrCheck(thumbPath,thumbnail,write);
 const record={schema:'hewrs.ivory-trousers.render-registration.v1',physical_id:'PW003',date:'2026-12-07',
  owner_photo:{uploaded_filename:'IMG_B035D845-7610-4C5E-9EF9-0668F8266EA6.jpeg',sha256:OWNER_SHA,retained_in_conversation:true,retained_in_repository:false},
  generated_source:{path:GENERATED,sha256:GENERATED_SHA,width:766,height:2054,tool:'built-in image_gen',prompt_file:'provenance/ivory-trousers/render-prompt.txt'},
  geometry_reference:{path:GEOMETRY,sha256:path.basename(GEOMETRY,'.png'),width:996,height:2748,alpha_bounds:[191,1210,806,2515]},
  method:'Map the generated cloth rows and left/right leg spans to the approved trouser silhouette. Copy the approved alpha exactly. No color synthesis or original garment modification.',
  registration:{source_top:sourceTop,source_split:sourceSplit,source_bottom:sourceBottom,target_top:targetTop,target_split:targetSplit,target_bottom:targetBottom,source_alpha_threshold:220,approved_alpha_equal:true},
  output:{path:layerPath,sha256:layerSha,width:996,height:2748},thumbnail:{path:thumbPath,sha256:thumbSha,width:192,height:224},
  appearance_limits:['Photo color is interpreted under warm indoor lighting.','Front construction and avatar fit are inferred; original photo shows rear folded trousers.','Brand, fabric composition, size and actual fit are unknown.'],
  dependency:{package:'@napi-rs/canvas',version:'0.1.100'}};
 writeOrCheck('provenance/ivory-trousers/render-registration.json',Buffer.from(JSON.stringify(record,null,2)+'\n'),write);
 if(write){
  const p=path.join(ROOT,'data/ivory-trousers.json'),d=JSON.parse(fs.readFileSync(p));
  d.binding.layer={url:layerPath,sha256:layerSha,rect:[0,0,996,2748],role:'PW003_PHOTO_REFERENCED_REGISTERED_TROUSER_LAYER'};
  d.thumbnail={src:thumbPath,sha256:thumbSha,width:192,height:224,source_key:'pants/PW003/generated_front',source_kind:'photo_referenced_generated_trouser'};
  d.feature.asset_binding={source_photo_sha256:OWNER_SHA,registered_layer_sha256:layerSha};d.asset_status='REGISTERED';
  fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n');
  fs.writeFileSync(path.join(ROOT,'data/ivory-trousers.js'),'/* PW003 owner-photo DNA and registered source; additive intake only. */\nglobalThis.HEWRS_IVORY_TROUSERS_DATA='+JSON.stringify(d)+';\n');
 }
 console.log(JSON.stringify(record));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
