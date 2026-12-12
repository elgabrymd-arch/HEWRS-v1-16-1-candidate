"""Extend only the current V3 runtime. Keep historical generators reproducible."""
from pathlib import Path
import blazer_weather_delivery
from ivory_trousers_delivery import read

ROOT = Path(__file__).resolve().parents[1]
MODULE = 'src/blazer-results.js'
SOURCES = (MODULE, blazer_weather_delivery.MODULE)


def install(code):
    code = blazer_weather_delivery.install(code)
    jeans = read(ROOT, 'src/denim-wardrobe.js').decode()
    changes = (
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
          return {...r,options:shown,returned_options:shown.length};"""),
        ('rejectionRemoved=null;\n  rejectionSummary(reason);refreshHistory();',
         'rejectionRemoved=null;\n  tryBlazerList(q);rejectionSummary(reason);refreshHistory();'),
        ("recordTieSuggestions(q,next.slice(kept),exposureId,'refill');",
         "recordTieSuggestions(q,next.slice(kept).filter(o=>visibleList().includes(o)),exposureId,'refill');"),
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
        ("body.append(el('p',ids(current)+' · Display zoom", "body.append(el('p',(activeKnit?[activeKnit.blazerId,activeKnit.sweaterId,activeKnit.pantId,activeKnit.shoeId].join(' · '):ids(current))+' · Display zoom"),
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
    return code
