"""Extend only the current V3 runtime. Keep historical generators reproducible."""
from pathlib import Path
import blazer_weather_delivery
from ivory_trousers_delivery import read

ROOT = Path(__file__).resolve().parents[1]
MODULE = 'src/blazer-results.js'
STYLE = 'src/blazer-style.js'
SNEAKERS = 'src/work-sneakers.js'
SOURCES = (MODULE, blazer_weather_delivery.MODULE, STYLE, SNEAKERS)


def install(code):
    code = blazer_weather_delivery.install(code)
    jeans = read(ROOT, 'src/denim-wardrobe.js').decode()
    changes = (
        # Keep the frozen vendor file and V2 intact. Share the same evidence
        # for feasibility, complete selections, verification and display.
        ('function classifyStyle(top,shirt,tie,compatibility,accessories){',
         read(ROOT, STYLE).decode()+'\nfunction classifyBaseStyle(top,shirt,tie,compatibility,accessories){'),
        ('conflicts,classifyStyle,contextCheck,weights}', 'conflicts,footwearStyle,classifyStyle,contextCheck,weights}'),
        *((shoe+".subcategory==='Sneakers'?'sneaker':'other'",
           'globalThis.HEWRSEnsembleCompletion.footwearStyle('+shoe+')')
          for shoe in ('items.shoes','shoes','shoe','x')),
        # Carry the explicit No Tie choice through feasibility, scoring,
        # approvals, verification, and reference-library assessment. Keep
        # defaults and No Tie separate even on the same cached shirt row.
        ('q.executiveStyle,q.dressMode,q.context.requiredFormality,q.sneakerStance',
         'q.executiveStyle,q.dressMode,q.context.requiredFormality,q.prefs.tie.mode,q.sneakerStance'),
        ('r,{shoeStyle,controlled:true,evidence:', 'r,{styleRequest:q,shoeStyle,controlled:true,evidence:'),
        ('const evidence=(shoe,watch)=>({shoeStyle:', 'const evidence=(shoe,q)=>({styleRequest:q,shoeStyle:'),
        ('evidence(shoe,watch)', 'evidence(shoe,q)'),
        ('evidence(sh.item,null)', 'evidence(sh.item,q)'),
        ('evidence(shoe,null)', 'evidence(shoe,q)'),
        ('effective,{shoeStyle:', 'effective,{styleRequest:q,shoeStyle:'),
        ('compatibility:copy(raw),environment:env,style,',
         "compatibility:copy(style.classification_revision==='hewrs.work.classic-open-collar.v1'?{...raw,style}:raw),environment:env,style,"),
        ("connection.catalogue.shoes.find(x=>x.id===current.shoeId)?.subcategory==='Sneakers'?'sneaker':'other'",
         'globalThis.HEWRSEnsembleCompletion.footwearStyle(connection.catalogue.shoes.find(x=>x.id===current.shoeId))'),
        (jeans, read(ROOT, MODULE).decode()+'\n'+jeans),
        ('installJeansHome();','installJeansHome();installBlazerResults();'),
        ('root.HEWRSApp=Object.freeze({version:APP_VERSION,', 'root.HEWRSApp=Object.freeze({exposeKnitState,refreshBlazerRecords,version:APP_VERSION,'),
        # Only mix after ordinary selection has passed the application's checks.
        ("optionIndex=index;presentFrame();displayCurrent();showPage('outfits');recordTieSuggestions(q,options,exposureId,'generation');return r;",
         """optionIndex=index;tryBlazerList(q);presentFrame();displayCurrent();showPage('outfits');
          const shown=visibleList(), regular=shown.filter(o=>!knitOf(o));
          recordTieSuggestions(q,regular,exposureId,'generation');
          if(regular.length===shown.length)return r;
          $('outfit-summary').textContent=shown.length+' options · '+(shown.length-regular.length)+' sweater looks · '+weatherSummary(q.environment);
          return visibleBlazerReport(r,shown,q);"""),
        # A rejected conventional look frees one slot. Retained sweaters
        # reserve shared physical items without creating fake shirt outfits.
        ('function create(q){const p=prefs(q),exempt=new Set(exactLocks(q)),counts=new Map(),seen=new Set(),clothing=new Set();',
         read(ROOT, SNEAKERS).decode()+'''
function createItemPolicy(q,reserved=[]){const p=prefs(q),exempt=new Set(exactLocks(q)),counts=new Map(),seen=new Set(),clothing=new Set();
 for(const ids of reserved)for(const id of ids)counts.set(id,(counts.get(id)||0)+1);'''),
        ('{create,inspect,exactLocks,clothingKey,fullKey,limitLegacy,target:TARGET,itemLimit}',
         '{create,inspect,exactLocks,clothingKey,fullKey,limitLegacy,target:TARGET,itemLimit,sneakerBudget,hybridOpenCollars}'),
        ('function noTieCap(q){return ', 'function noTieCap(q){return root.HEWRSOptionSetPolicy?.hybridOpenCollars(q)||'),
        ('diagnostics.source_capacity_bounds={...sourceCapacity,',
         'if(capacity.upperBound)sourceCapacity.footwear=capacity.upperBound(rawCandidates,features);\n  diagnostics.source_capacity_bounds={...sourceCapacity,'),
        ('function canConsider(e){const ti=',
         'function canConsider(e){if(capacity.possible&&!capacity.possible(e,features))return false;const ti='),
        ('for(const rows of mixBottoms?mixBottoms(selected,allCandidates,candidates):[candidates]){',
         '''const groups=mixBottoms?mixBottoms(selected,allCandidates,candidates):[candidates];
   for(const rows of capacity.pools?capacity.pools(groups,selected,features):groups){'''),
        ('function* steps(q,catalogue,history,retainedOptions=null,replaceFor=null,replaceParts=null){',
         'function* steps(q,catalogue,history,retainedOptions=null,replaceFor=null,replaceParts=null,reserved=[]){'),
        ('retained=[],capacity=root.HEWRSOptionSetPolicy.create(q);',
         'retained=[],capacity=root.HEWRSOptionSetPolicy.create(q,reserved);'),
        ('const refillLimit=replacing?Math.min(q.limit,retainedRows.length+1):q.limit;',
         'const slots=Math.min(q.limit-reserved.length,capacity.lockedSlots??q.limit),refillLimit=replacing?Math.min(slots,retainedRows.length+1):slots;'),
        ("options.length<q.limit?'Found '+options.length+' distinct outfits within source eligibility,",
         "capacity.lockedSlots!=null&&options.length===capacity.lockedSlots?'Work limits Automatic and Hybrid to four outfits with sneakers.':options.length<q.limit?'Found '+options.length+' distinct outfits within source eligibility,"),
        ('it=steps(v.q,cat,v.h,v.retainedOptions,v.replaceFor,v.replaceParts);',
         'it=steps(v.q,cat,v.h,v.retainedOptions,v.replaceFor,v.replaceParts,copy(opts.reservedKnits||[]));'),
        ('const previous=options,priorIndex=optionIndex;',
         'const previous=visibleList().filter(o=>!knitOf(o)),priorIndex=previous.indexOf(currentOption);'),
        ('options=previous.filter(o=>gate.allowed(connection.selectionFromOption(o,lastRequest).selection,lastRequest.context));',
         'options=retainShown(options,previous.filter(o=>gate.allowed(connection.selectionFromOption(o,lastRequest).selection,lastRequest.context)));'),
        ('const target=root.HEWRSOptionSetPolicy.target,count=options.length;',
         'const target=root.HEWRSOptionSetPolicy.target,count=visibleList().length;'),
        ('const retained=options.slice(),retainedValues=retained.map(stable),',
         'const reservedKnits=knitReservations(),regularTarget=target-reservedKnits.length;\n const retained=options.slice(),retainedValues=retained.map(stable),'),
        ('if(kept<target){','if(kept<regularTarget){'),
        ("'Keeping '+kept+' choices and finding '+(target-kept)+' replacement'+(target-kept===1",
         "'Keeping '+(kept+reservedKnits.length)+' choices and finding '+(regularTarget-kept)+' replacement'+(regularTarget-kept===1"),
        ('if(generated.options.length>=target)break;', 'if(generated.options.length>=regularTarget)break;'),
        ('retainedOptions:priorRows,replaceFor:source,', 'reservedKnits,retainedOptions:priorRows,replaceFor:source,'),
        ('next.length>=kept&&next.length<=target,', 'next.length>=kept&&next.length<=regularTarget,'),
        ("+next.length+' of '+target+' outfits are available.')", "+(next.length+reservedKnits.length)+' of '+target+' outfits are available.')"),
        ("next.length<target?'Only '+next.length+' eligible,", "next.length<regularTarget?'Only '+(next.length+reservedKnits.length)+' eligible,"),
        ('options=next;optionIndex=index;currentOption=index>=0?options[index]:null;',
         'commitRefill(next,kept);optionIndex=index;currentOption=index>=0?options[index]:null;'),
        ('refill:{target,count:options.length,retained:kept,added,pending:false,',
         'refill:{target,count:visibleList().length,retained:kept+reservedKnits.length,added,pending:false,'),
        ('return {added,retained:kept,count:options.length,target,reason};',
         'return {added,retained:kept+reservedKnits.length,count:visibleList().length,target,reason};'),
        ("current=copy(s);pendingInitialOutfit=null;", "clearKnit();current=copy(s);pendingInitialOutfit=null;"),
        ("function displayCurrent(){updateJeansResults();", """function displayCurrent(){
          if(blazerList && blazerList.base!==options){clearKnit();blazerList=null;}
          refreshKnitNav();updateJeansResults();
          if(activeKnit && displayKnit())return;"""),
        ("if(options.length<2||busy)return null;return selectOption(optionIndex+delta);",
         "if(visibleList().length<2||busy)return null;return chooseShown(visiblePosition()+delta);"),
        ("const canStart=e=>!!options.length&&options.length>1", "const canStart=e=>visibleList().length>1"),
        ("$('option-count').textContent=options.length&&optionIndex>=0?'Option '+(optionIndex+1)+' of '+options.length:'Current selection';$('prev-option').disabled=busy||options.length<2;$('next-option').disabled=busy||options.length<2;",
         """const pos=visiblePosition(),total=visibleList().length;
         $('option-count').textContent=total&&pos>=0?'Option '+(pos+1)+' of '+total:'Current selection';
         $('prev-option').disabled=busy||total<2;$('next-option').disabled=busy||total<2;"""),
        ('const i=currentOption?options.findIndex(o=>JSON.stringify(', 'const i=currentOption?visibleList().findIndex(o=>JSON.stringify('),
        ('cardModel(current,currentOption,i>=0?i+1:null,i>=0?options.length:null)', 'cardModel(current,currentOption,i>=0?i+1:null,i>=0?visibleList().length:null)'),
        ('for(const [i,o]of options.entries()){const s=connection.selectionFromOption(o,lastRequest).selection;',
         'for(const [i,o]of visibleList().entries()){if(knitOf(o)){body.append(knitResultRow(knitOf(o),i));continue;}const s=connection.selectionFromOption(o,lastRequest).selection;'),
        ('const pending=selectOption(i),actionGeneration', 'const pending=chooseShown(i),actionGeneration'),
        ('function startLog(){if(!canLog()', 'function startLog(){if(activeKnit)return logBlazerKnit();if(!canLog()'),
        ('function canFavoriteCurrent(){return !!current', 'function canFavoriteCurrent(){return !activeKnit&&!!current'),
        ("if(current)body.append(el('p','Current: '+ids(current)", "if(current&&!activeKnit)body.append(el('p','Current: '+ids(current)"),
        ("body.append(el('p',ids(current)+' · Display zoom", "body.append(el('p',(activeKnit?[activeKnit.blazerId,activeKnit.sweaterId,activeKnit.pantId,activeKnit.shoeId].filter(Boolean).join(' · '):ids(current))+' · Display zoom"),
        ("canvas.getContext('2d').drawImage($('avatar'),0,0);wrap.dataset.fit=", "canvas.getContext('2d').drawImage($(activeKnit?'blazer-knit-display':'avatar'),0,0);wrap.dataset.fit="),
        ("source.getContext('2d').drawImage($('avatar'),0,0);", "source.getContext('2d').drawImage($(activeKnit?'blazer-knit-display':'avatar'),0,0);"),
        ("const models=options.length?options.map((o,i)=>cardModel(connection.selectionFromOption(o,lastRequest).selection,o,i+1,options.length)):",
         "const models=options.length?visibleList().map((o,i,rows)=>knitOf(o)?knitCard(knitOf(o),i,rows.length):cardModel(connection.selectionFromOption(o,lastRequest).selection,o,i+1,rows.length)):"),
        ("model.selection.state==='REFERENCE'||gate.allowed(model.selection,context)",
         "model.selection.sweaterId?currentKnitAllowed(model.selection):model.selection.state==='REFERENCE'||gate.allowed(model.selection,context)"),
        # A knit is drawn from its own verified native layers in book exports.
        ("if(!off||i%4===0){if(off)off.cancel();",
         "const knit=!!records[i].selection.sweaterId;if(!off||i%4===0||knit!==!!records[i-1]?.selection.sweaterId){if(off)off.cancel();"),
        ("off=root.HEWRSAtomicRenderer.create(native,connection,{resolveUrl});",
         "off=(knit?root.HEWRSWinterRenderer:root.HEWRSAtomicRenderer).create(native,connection,{resolveUrl});"),
        ("const m=records[i];need(JSON.stringify(connection.validateSelection(m.selection))", "const m=records[i];need(knit?root.HEWRSWinterMatching.isValid(m.selection):JSON.stringify(connection.validateSelection(m.selection))"),
    )
    for old, new in changes:
        if code.count(old) != 1:
            raise ValueError('Expected one blazer installation point for ' + old[:80])
        code = code.replace(old, new)
    # Extend the assembled V3 pickers after the combined results module is present.
    home_changes = (
        ("if(choice.mode==='family')assert(FAMILIES", "if(choice.mode==='family')assert(cat==='bottoms'&&choice.id==='jeans'||FAMILIES"),
        ("need(['shirt','tie'].includes(k)&&typeof v.id", "need((k==='bottoms'&&v.id==='jeans'||['shirt','tie'].includes(k))&&typeof v.id"),
        ("if(s.pantId&&q.prefs.bottoms.mode==='item')", "if(q.prefs.bottoms.mode==='family')need(root.HEWRSDenimTrousers.has(s.pantId),'Jeans required');if(s.pantId&&q.prefs.bottoms.mode==='item')"),
        ("if(p.bottoms.mode==='item')need(s.pantId===p.bottoms.id", "if(p.bottoms.mode==='family')need(root.HEWRSDenimTrousers.has(s.pantId),'Jeans required');if(p.bottoms.mode==='item')need(s.pantId===p.bottoms.id"),
        ('if(!ps.length)continue;for(const row of group.rows)', "if(q.prefs.bottoms.mode==='family')ps=ps.filter(id=>root.HEWRSDenimTrousers.has(id));if(!ps.length)continue;for(const row of group.rows)"),
        ('function openPicker(cat){', 'function openPicker(cat,denimOnly=false){'),
        ('openSheet(names[cat],{cancel:()=>ui.cancel()', "openSheet(denimOnly?'Jeans':names[cat],{cancel:()=>ui.cancel()"),
        ("if(cat==='tie')addChoice", "if(cat==='topwear')addChoice({mode:'item',id:'ui:shirt-only'},'No Suit or Blazer','NO_JACKET','Shirt or sweater with separate trousers');\n  if(cat==='bottoms')addChoice({mode:'family',id:'jeans'},'Jeans Only','JEANS_ONLY','Vary eligible pairs');\n  if(cat==='tie')addChoice"),
        ('const found=ui.filter(cat,filter);', "const found=ui.filter(cat,filter).filter(r=>r.kind!=='shirt-only'&&(!denimOnly||root.HEWRSDenimTrousers.has(r.id)));"),
        ("if(id){n.dataset.itemId=id;n.append(el('span',id,'fx-choice-id'));}", "if(id){n.dataset.itemId=id;addPickerPhoto(n,cat,id);n.append(el('span',id,'fx-choice-id'));}"),
        ("if(chosen?.mode==='item'&&!ui.filter", "if(chosen?.mode==='item'&&chosen.id!=='ui:shirt-only'&&!ui.filter"),
        ("chosen?.mode==='family'&&filter.color", "chosen?.mode==='family'&&cat!=='bottoms'&&filter.color"),
        ("label:'Shirt + separate trousers'", "label:'No Suit or Blazer'"),
        ("if(choice.mode==='family')return {name:choice.id.charAt", "if(cat==='bottoms'&&choice.mode==='family')return {name:'Jeans Only',id:null,mode:'family'};if(choice.mode==='family')return {name:choice.id.charAt"),
        ('ui.reset();persistHomePreferences();', "sweaterChoice='';ui.reset();persistHomePreferences();"),
        ('Clear all six Home preferences?', 'Clear all Home preferences?'),
        ('All six preferences are unlocked.', 'All preferences are unlocked.'),
        ("ui.lockCount()+' selected'", "(ui.lockCount()+Number(!!sweaterChoice))+' selected'"),
        ('const tentative=ui.operation(mode,', "const home=ui.snapshot(),jacket=ui.selectedTop();\n if(home.bottoms.mode==='family'&&(ui.included()||ctx.formality==='suit_required'))throw Error('Jeans Only needs separate trousers. Clear the suit requirement.');\n if(sweaterChoice || (jacket?.kind==='shirt-only'&&!(mode==='anchor'&&home.shirt.mode==='item'&&home.bottoms.mode==='item'&&home.shoes.mode==='item'&&home.watch.mode!=='any'&&['item','none'].includes(home.tie.mode))))return await generateHomeSweaters();\n const tentative=ui.operation(mode,"),
        ('const match=winter().blazerMatches(filter);', "if(p.bottoms.mode==='family')filter.pantType='jeans';const match=winter().blazerMatches(filter);"),
        ('clearKnit();tryBlazerList(lastRequest);displayCurrent();', 'clearKnit();if(blazerList?.only)return generateHomeSweaters();tryBlazerList(lastRequest);displayCurrent();'),
        ("item('Trousers',s.pantId,name('pants',s.pantId),pair?.thumbnail||thumbs.pants[s.pantId]),", "s.suitId?item('Suit',s.suitId,name('suits',s.suitId),{src:api.options.suits.find(x=>x.id===s.suitId)?.photo}):item('Trousers',s.pantId,name('pants',s.pantId),pair?.thumbnail||thumbs.pants[s.pantId]),"),
        ('Object.freeze({exposeKnitState,refreshBlazerRecords,', 'Object.freeze({openSweaterPicker,exposeKnitState,refreshBlazerRecords,'),
        ("if(feedbackReadError||!current){$('outfit-output')", "if(!feedbackReadError&&blazerList?.only&&activeKnit&&currentKnitAllowed(activeKnit)){\n  $('outfit-empty').hidden=true;$('outfit-empty-actions').hidden=true;$('outfit-output').hidden=false;return true;\n }\n if(feedbackReadError||!current){$('outfit-output')"),
        ("if(!options.length)body.append(el('p',report?.reason", "if(!visibleList().length)body.append(el('p',report?.reason"),
        ('ui.replace(record.preferences);', "ui.replace(record.preferences);sweaterChoice=record.sweater==='only'||/^SW0(0[1-9]|1[0-9]|2[0-3])$/.test(record.sweater)?record.sweater:'';"),
        ('source_lock:root.HEWRS_INPUT_SHA256,preferences:ui.snapshot()};', 'source_lock:root.HEWRS_INPUT_SHA256,preferences:ui.snapshot(),...(sweaterChoice?{sweater:sweaterChoice}:{})};'),
        ("const before=JSON.stringify(ui.snapshot());sweaterChoice='';", "const before=sweaterChoice||JSON.stringify(ui.snapshot());sweaterChoice='';"),
        ("if(cat==='bottoms'&&ui.included())return;", "if(cat==='bottoms'&&ui.included()){status('Choose No Suit or Blazer, a blazer or Engine before selecting jeans.',true);return;}"),
    )
    for old, new in home_changes:
        if code.count(old) != 1:
            raise ValueError('Expected one Home installation point for ' + old[:80])
        code = code.replace(old, new)
    return code
