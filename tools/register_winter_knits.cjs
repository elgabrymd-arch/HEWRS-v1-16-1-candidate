#!/usr/bin/env node
// Register the five transparent image-generation results to the V3 canvas.
// node tools/register_winter_knits.cjs <directory of SW007.png through SW011.png>
// For one revised garment, pass --id=SW010. Only that input is required.
// The full inputs stay external. Their identities are in provenance/winter/batch-02.json.
'use strict';
const sharp=require('sharp'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');
const record=require('../provenance/winter/batch-02.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const W=996,H=2748,C=498,base=path.join(root,'assets/winter');
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
function ramp(v,lo,hi){const t=clamp((v-lo)/(hi-lo),0,1);return t*t*(3-2*t);}
function interp(x,x0,x1,a,b){return a+(b-a)*clamp((x-x0)/(x1-x0),0,1);}
// Neck centers, inner neck half-width, upper-body scale, vertical landmarks,
// left sleeve, waist and right sleeve source edges at bicep, elbow and wrist.
const maps={
 SW007:[563,133,.816,[[396,74],[529,276],[895,705],[1298,1244],[1389,1354]],
   [[14,216,222,898,904,1109],[13,192,217,890,922,1110],[76,192,205,908,929,1041]],1334],
 SW008:[563,132,.838,[[395,65],[573,330],[895,696],[1298,1201],[1389,1333]],
   [[42,236,246,878,888,1084],[32,202,225,883,917,1090],[80,195,221,899,926,1041]],1317],
 SW009:[637,127,.904,[[406,43],[482,130],[895,561],[1298,1085],[1389,1186]],
   [[139,326,339,922,939,1126],[132,289,319,941,977,1126],[178,281,311,945,982,1080]],1163],
 SW010:[564,136,.823,[[406,71],[486,181],[895,670],[1298,1247],[1389,1348]],
   [[29,220,237,875,894,1097],[22,189,211,899,924,1102],[64,178,212,894,930,1047]],1317],
 SW011:[557,162,.828,[[405,82],[510,207],[895,666],[1298,1210],[1389,1322]],
   [[26,214,222,884,894,1099],[22,183,219,882,920,1098],[57,170,205,894,941,1063]],1284],
};
function atY(anchors,y){
 for(let i=1;i<anchors.length;i++){
  const [y0,s0]=anchors[i-1],[y1,s1]=anchors[i];
  if(y<=y1)return interp(y,y0,y1,s0,s1);
 }
 return anchors.at(-1)[1];
}
function spans(data,w,y,cut){
 const out=[];let start=-1;
 for(let x=0;x<=w;x++){
  if(x<w&&data[4*(y*w+x)+3]>cut){if(start<0)start=x;}
  else if(start>=0){if(x-start>=7)out.push([start,x-1]);start=-1;}
 }
 return out;
}
function pixel(data,w,x,y,k){
 const X=Math.floor(x),Y=Math.floor(y),p=(Y*w+X)*4+k,t=x-X,u=y-Y;
 return (data[p]*(1-t)+data[p+4]*t)*(1-u)+(data[p+w*4]*(1-t)+data[p+w*4+4]*t)*u;
}
async function fit(entry,ref){
 const {id}=entry,file=fs.readFileSync(path.resolve(process.argv[2],id+'.png'));
 if(sha(file)!==entry.generated_sha256)throw Error(id+' input mismatch');
 const {data:d,info:{width:w,height:h}}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const [cx,neck,scale,vertical,edges,hem]=maps[id];
 const rgba=Buffer.alloc(4*W*H);
 const spanRef=Array.from({length:H},(_,i)=>spans(ref,W,i,140));
 const srcRows=Array.from({length:h},(_,i)=>spans(d,w,i,229));
 // Curved hem and cuff alignment. Below the underarms the left sleeve,
 // torso and right sleeve have independent coordinates on the same mask.
 for(let y=vertical[0][0];y<1392;y++){
  let sy=atY(vertical,y);
  const src=srcRows[Math.round(sy)],dst=spanRef[y];
  if(!src.length)continue;
  const sx0=src[0][0],sx1=src.at(-1)[1];
  const side=dst.length?[dst[0][0],dst.at(-1)[1]]:[0,W-1];
  const high=1-ramp(y,470,670),outer=ramp(y,492,710);
  // The V3 collar base narrows on the wearer's left where the avatar changes
  // from its neck to chest. Seat each knit inside the seam at this junction.
  const zip=id==='SW007'||id==='SW008', cable=id==='SW008';
  const leftFit=(cable?12:zip?10:8)*(1-ramp(y,437,zip?504:484));
  const rightFit=(cable?16:zip?12:9)+(cable?9:5)*ramp(y,411,452);
  const edge=edges[0].map((v,i)=>y<1145?interp(y,896,1145,v,edges[1][i]):interp(y,1145,1330,edges[1][i],edges[2][i]));
  const shape=spanRef[clamp(y,942,1336)];
  if(shape.length!==3)throw Error('Reference seams missing '+y);
  for(let x=0;x<W;x++){
   const p=(y*W+x)*4;
   let alpha=ref[p+3],tx,ty=sy;
   if(y>=710&&!alpha)continue;
   const dx=x-C;
   let sx=cx+dx/scale;
   const neckScale=110/neck;
   const inward=dx<0?leftFit:-rightFit*(1-ramp(y,455,zip?526:495));
   const delta=inward*ramp(Math.abs(dx),5,80)*(1-ramp(Math.abs(dx),120,214));
   sx-=delta/neckScale;
   sx+=dx*(1/neckScale-1/scale)*high*(1-ramp(Math.abs(dx),102,310));
   if(outer>0){
    const inset=3*ramp(y,710,820);
    const bx=dx<0?cx+dx*(cx-sx0-inset)/(C-side[0]):cx+dx*(sx1-cx-inset)/(side[1]-C);
    sx+=outer*(bx-sx);
   }
   if(y>760){
    const region=(x<(shape[0][1]+shape[1][0])/2)?0:x>(shape[1][1]+shape[2][0])/2?2:1;
    const [a,b]=shape[region];
    const mix=ramp(y,760,907);
    tx=interp(x,a,b,edge[region*2],edge[region*2+1]);
    sx+=mix*(tx-sx);
    if(region===1&&y>1175){
      const z=Math.abs((x-C)/288);
      const offset=interp(z,0,1,0,2)+Math.pow(Math.min(z,1),6)*17;
      const end=1369-offset;
      const hemY=hem-(id==='SW010'||id==='SW011'?1.7:1)*offset;
      const torso=interp(y,1175,end,atY(vertical,1175),hemY);
      ty=torso;
    }
   }
   sx=clamp(sx,0,w-2);ty=clamp(ty,0,h-2);
   if(y<710){
    const a=pixel(d,w,sx,ty,3);
    const topAlpha=clamp((a-111)*2.75,0,255);
    alpha=y<629 ? topAlpha : interp(y,629,710,topAlpha,alpha);
   }
   if(!alpha)continue;
   // Keep the registered silhouette free of residual matte in narrow folds.
   if(pixel(d,w,sx,ty,3)<229){
    const runs=srcRows[Math.round(ty)];
    let nearest=1e5;
    for(const [l,r] of runs){
      const q=clamp(sx,l+2,r-2);
      if(Math.abs(q-sx)<nearest){nearest=Math.abs(q-sx);tx=q;}
    }
    if(nearest<40)sx=tx;
    else if(y<620)continue;
    else throw Error([id,x,y,sx,ty,'unfilled margin'].join(' '));
   }
   for(let k=0;k<3;k++)rgba[p+k]=Math.round(pixel(d,w,sx,ty,k));
   rgba[p+3]=Math.round(alpha);
  }
 }
 const cloth=sharp(rgba,{raw:{width:W,height:H,channels:4}});
 const png=await cloth.clone().png({compressionLevel:9}).toBuffer();
 const thumb=await cloth.clone().extract({top:345,left:32,width:932,height:1152}).resize(204,252).png({compressionLevel:9}).toBuffer();
 for(const [name,bytes] of [[id+'.png',png],[id+'-thumb.png',thumb]]){
  const out=path.join(base,name);
  if(process.argv.includes('--write'))fs.writeFileSync(out,bytes);
  else if(!fs.readFileSync(out).equals(bytes))throw Error('Registration mismatch '+name);
  console.log(name,sha(bytes));
 }
}
(async()=>{
 const id=process.argv.slice(3).find(arg=>arg.startsWith('--id='))?.slice(5);
 const selected=id===undefined?record.items:record.items.filter(e=>e.id===id);
 if(!selected.length)throw Error('Unknown winter garment '+id);
 const ref=await sharp(path.join(base,'SW001.png')).ensureAlpha().raw().toBuffer();
 await Promise.all(selected.map(e=>fit(e,ref)));
})().catch(e=>{console.error(e);process.exitCode=1;});
