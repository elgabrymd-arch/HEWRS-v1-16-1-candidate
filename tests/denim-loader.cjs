'use strict';
// Exercise the same historical build order and V3-only source adapters as
// the phone application. The original contracts and browser storage fixtures
// in the PW003 and Issue 22 suites remain unchanged.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {root, config, memoryStorage} = require('./ivory-trousers-loader.cjs');
function load({index=true,storage=memoryStorage()}={}) {
  const g = vm.createContext({console,setTimeout,clearTimeout,URL,URLSearchParams,
    AbortController,performance,localStorage:storage,crypto:require('node:crypto').webcrypto});
  vm.runInContext('globalThis.structuredClone=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));',g);
  const scripts = JSON.parse(fs.readFileSync(root+'/tools/build.py','utf8')
    .match(/SCRIPTS=(\[[^\n]+\])/)[1].replaceAll("'",'"'));
  function run(name) {
    let source = fs.readFileSync(path.join(root,name),'utf8');
    if (name==='vendor/ensemble-completion.js') {
      const style = fs.readFileSync(path.join(root,'src/blazer-style.js'),'utf8');
      source = source.replace('map.set(r.id,normalize(r));',
          'map.set(r.id,globalThis.HEWRSIssue22Matching.normalizeProfile(r,normalize(r)));')
        .replace('function classifyStyle(',style+'\nfunction classifyBaseStyle(')
        .replace('conflicts,classifyStyle,contextCheck,weights}', 'conflicts,footwearStyle,classifyStyle,contextCheck,weights}');
    }
    if (['src/connection.js','src/outfit-refill-engine.js','src/hybrid-stylist.js'].includes(name)) {
      source = source.replace(/(items\.shoes|shoes|shoe|x)\.subcategory==='Sneakers'\?'sneaker':'other'/g,
        'globalThis.HEWRSEnsembleCompletion.footwearStyle($1)');
    }
    if (name==='src/outfit-refill-engine.js') {
      source = source.replace('q.context.requiredFormality,q.sneakerStance','q.context.requiredFormality,q.prefs.tie.mode,q.sneakerStance')
        .replace('r,{shoeStyle,controlled:true,evidence:','r,{styleRequest:q,shoeStyle,controlled:true,evidence:')
        .replace('const evidence=(shoe,watch)=>({shoeStyle:', 'const evidence=(shoe,q)=>({styleRequest:q,shoeStyle:')
        .replace('evidence(shoe,watch)','evidence(shoe,q)')
        .replace('evidence(sh.item,null)','evidence(sh.item,q)')
        .replace('evidence(shoe,null)','evidence(shoe,q)');
    }
    if (name==='src/hybrid-stylist.js') {
      source = source.replace('effective,{shoeStyle:', 'effective,{styleRequest:q,shoeStyle:')
        .replace('compatibility:copy(raw),environment:env,style,',
          "compatibility:copy(style.classification_revision==='hewrs.work.classic-open-collar.v1'?{...raw,style}:raw),environment:env,style,");
    }
    if (name==='src/style-occasion-policy.js') {
      source = source.replace('function noTieCap(q){return ', 'function noTieCap(q){return root.HEWRSOptionSetPolicy?.hybridOpenCollars(q)||');
    }
    if (name==='src/option-set-policy.js') {
      const work = fs.readFileSync(path.join(root,'src/work-sneakers.js'),'utf8');
      source = source.replace('function create(q){',work+'\nfunction createItemPolicy(q,reserved=[]){')
        .replace('let noTie=0,', 'for(const ids of reserved)for(const id of ids)counts.set(id,(counts.get(id)||0)+1);let noTie=0,')
        .replace('target:TARGET,itemLimit}', 'target:TARGET,itemLimit,sneakerBudget,hybridOpenCollars}');
    }
    if (name==='src/owner-feedback.js') source = source.replace('!B01_CHINOS.has(pants)',
      '!B01_CHINOS.has(pants)&&!globalThis.HEWRSDenimTrousers?.isJeans(pants)');
    if (name==='src/outfit-refill-engine.js') {
      source = source.replace('const p=normalizePrefs(config.preferences),context=',
        'const p=HEWRSDenimTrousers.preferences(config,normalizePrefs(config.preferences)),context=')
        .replace('for(const row of group.rows){if(!clothingFits(group,row,q))',
          'if(!ps.length)continue;for(const row of group.rows){if(!clothingFits(group,row,q))')
        .replace('retainedOptions=null,replaceFor=null,replaceParts=null){',
          'retainedOptions=null,replaceFor=null,replaceParts=null,reserved=[]){')
        .replace('retained=[],capacity=root.HEWRSOptionSetPolicy.create(q);',
          'retained=[],capacity=root.HEWRSOptionSetPolicy.create(q,reserved);')
        .replace('const refillLimit=replacing?Math.min(q.limit,retainedRows.length+1):q.limit;',
          'const slots=Math.min(q.limit-reserved.length,capacity.lockedSlots??q.limit),refillLimit=replacing?Math.min(slots,retainedRows.length+1):slots;')
        .replace('it=steps(v.q,cat,v.h,v.retainedOptions,v.replaceFor,v.replaceParts);',
          'it=steps(v.q,cat,v.h,v.retainedOptions,v.replaceFor,v.replaceParts,copy(opts.reservedKnits||[]));')
        .replace('diagnostics.source_capacity_bounds={...sourceCapacity,',
          'if(capacity.upperBound)sourceCapacity.footwear=capacity.upperBound(rawCandidates,features);\n  diagnostics.source_capacity_bounds={...sourceCapacity,')
        .replace('function canConsider(e){const ti=',
          'function canConsider(e){if(capacity.possible&&!capacity.possible(e,features))return false;const ti=')
        .replace('while(selected.length<refillLimit){',
          'const mixBottoms=HEWRSDenimTrousers.blazerMix(q,rawCandidates,replacing);\n  while(selected.length<refillLimit){')
        .replace('let strongest=-Infinity,pool=[];\n   for(let i=0;i<candidates.length;i++){const e=candidates[i];',
          'let strongest=-Infinity,pool=[];\n   const groups=mixBottoms?mixBottoms(selected,allCandidates,candidates):[candidates];for(const rows of capacity.pools?capacity.pools(groups,selected,features):groups){\n    for(let i=0;i<rows.length;i++){const e=rows[i];')
        .replace('pool=pool.filter(x=>x.preference.score>=strongest-personal.curationBand-1e-9);',
          ' if(pool.length)break;\n   }\n   pool=pool.filter(x=>x.preference.score>=strongest-personal.curationBand-1e-9);');
    }
    vm.runInContext(source,g,{filename:name});
  }
  for (const name of ['src/tie-exposure.js','src/tie-feedback.js','src/render-image-loader.js',...scripts]) {
    if (name==='src/application.js' || (name==='data/option-index.js' && !index)) continue;
    run(name==='src/automatic-engine.js'?'src/outfit-refill-engine.js':
      name==='data/option-index.js'?'data/ivory-trousers-index.js':name);
    if (name==='src/source-corrections.js') {run('data/issue22-garment-dna.js');run('src/issue22-matching.js');}
    if (name==='vendor/ensemble-completion.js') g.HEWRSIssue22Matching.installEngine();
    if (name==='src/trouser-profiles.js') {
      run('data/ivory-trousers.js');run('src/ivory-trousers.js');
      run('data/denim-trousers.js');run('src/denim-trousers.js');
      if (index) run('data/denim-trousers-index.js');
    }
    if (name==='src/researched-preference.js') g.HEWRSDenimTrousers.installStyling();
    if (name==='data/option-card-thumbnails.js') {
      g.HEWRSIvoryTrousers.installThumbnails();g.HEWRSDenimTrousers.installThumbnails();
    }
  }
  const connection = g.HEWRSCleanConnection.create(g.HEWRS_INPUTS);
  return {g,connection,storage,run};
}
module.exports = {load,config,root,memoryStorage};
