'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {root,memoryStorage}=require('./issue22-loader.cjs');
function load({index=true,storage=memoryStorage()}={}){
 const g=vm.createContext({console,setTimeout,clearTimeout,URL,URLSearchParams,AbortController,performance,localStorage:storage,crypto:crypto.webcrypto});
 vm.runInContext('globalThis.structuredClone=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));',g);
 const scripts=JSON.parse(fs.readFileSync(root+'/tools/build.py','utf8').match(/SCRIPTS=(\[[^\n]+\])/)[1].replaceAll("'",'"'));
 function run(name){
  let source=fs.readFileSync(path.join(root,name),'utf8');
  if(name==='vendor/ensemble-completion.js'){
   const anchor='map.set(r.id,normalize(r));';if(source.split(anchor).length!==2)throw Error('Issue 22 normalization anchor changed.');
   source=source.replace(anchor,'map.set(r.id,globalThis.HEWRSIssue22Matching.normalizeProfile(r,normalize(r)));');
  }
  vm.runInContext(source,g,{filename:name});
 }
 for(const name of ['src/tie-exposure.js','src/tie-feedback.js','src/render-image-loader.js',...scripts.filter(p=>p!=='src/application.js')]){
  if(name==='data/option-index.js'&&!index)continue;
  run(name==='src/automatic-engine.js'?'src/outfit-refill-engine.js':name==='data/option-index.js'?'data/ivory-trousers-index.js':name);
  if(name==='src/source-corrections.js'){run('data/issue22-garment-dna.js');run('src/issue22-matching.js');}
  if(name==='vendor/ensemble-completion.js')vm.runInContext('HEWRSIssue22Matching.installEngine();',g);
  if(name==='src/trouser-profiles.js'){run('data/ivory-trousers.js');run('src/ivory-trousers.js');}
  if(name==='data/option-card-thumbnails.js')vm.runInContext('HEWRSIvoryTrousers.installThumbnails();',g);
 }
 const connection=g.HEWRSCleanConnection.create(g.HEWRS_INPUTS);
 return {g,connection,storage,run};
}
function config(style='AUTO',preferences={},occasion='work'){
 return {automatic:true,stylistMode:'research',preferences:{...Object.fromEntries(['topwear','shirt','tie','shoes','bottoms','watch'].map(k=>[k,{mode:'any'}])),...preferences},
 localDate:'2026-12-07',occasion,style,formality:'any',environment:{source:'not_assessed',date:'2026-12-07'}};
}
module.exports={load,config,root,memoryStorage};
