"""Pin the photographed collection to the V3 build without remapping older garments."""
import base64
import hashlib
import json
from pathlib import Path
from ivory_trousers_delivery import read, script_json, png, after, source_block

ROOT = Path(__file__).resolve().parents[1]
DATA = 'data/denim-trousers.json'
MODULES = ('data/denim-trousers.js', 'src/denim-trousers.js', 'data/denim-trousers-index.js')
WARDROBE = 'src/denim-wardrobe.js'
STYLE = 'src/denim.css'
IDS = ['PJ00'+str(i) for i in range(1,10)]
# Preserve the two files referenced by older cached versions. Neither can
# stand in for the approved apricot pair in a new build.
PREVIOUS_PJ002 = {
    'assets/denim/PJ002-render-70230233f5ffd975.png': (
        '70230233f5ffd975fa26106cddf69627bdc7b1805fc3ec0b1917bee5eaff87ca', (996,2748)),
    'ui/option-cards/e5182c5f519a997a1dd3989d4869fc8a2f980df4e47ad4b7314863131277f05d.png': (
        'e5182c5f519a997a1dd3989d4869fc8a2f980df4e47ad4b7314863131277f05d', (192,224)),
}


def replace_once(code, text, change):
    if code.count(text) != 1:
        raise ValueError('Jeans installation point changed: ' + text[:70])
    return code.replace(text, change)


def install(code):
    block = source_block('src/ivory-trousers.js')
    code = replace_once(code, block, block + ''.join(
        '/* V3 JEANS SOURCE: ' + name + ' */\n' + read(ROOT,name).decode() + '\n;\n' for name in MODULES))
    code = after(code, 'src/researched-preference.js', 'HEWRSDenimTrousers.installStyling();\n')
    changes = [
        ("prefs:copy(extra.prefs||ui.snapshot()),mode,context:copy(ctx)", "prefs:copy(extra.prefs||ui.snapshot()),...(extra.jeansShortcut?{jeansShortcut:true}:{}),mode,context:copy(ctx)"),
        ("const op=ui.operation(p.mode,{...ctx,environment:weather.request(ctx.localDate)});",
         "if(p.jeansShortcut)return await generate({...p.config,environment:weather.request(ctx.localDate)},{prefs:p.prefs,jeansShortcut:true});const op=ui.operation(p.mode,{...ctx,environment:weather.request(ctx.localDate)});"),

        ('HEWRSIvoryTrousers.installThumbnails();','HEWRSIvoryTrousers.installThumbnails();\nHEWRSDenimTrousers.installThumbnails();'),
        ('if(globalThis.HEWRSIvoryTrousers.decorateDetails(body,r,group))',
         'if(globalThis.HEWRSDenimTrousers.decorateDetails(body,r,group)){}else if(globalThis.HEWRSIvoryTrousers.decorateDetails(body,r,group))'),
        ('function wardrobeRows(group){',read(ROOT,WARDROBE).decode()+"\nfunction wardrobeRows(group){\n if(group==='jeans')return jeansRows();"),
        ("return connection.catalogue.pants.map(r=>active.has(r.id)?","return connection.catalogue.pants.filter(r=>!root.HEWRSDenimTrousers.has(active.get(r.id)?.id)).map(r=>active.has(r.id)?"),
        ("function browseCategory(group){","function browseCategory(group){if(group==='jeans')return jeansList();"),
        ("actions.append(button('Back to category',()=>browseCategory(group)));",
         "if(root.HEWRSDenimTrousers.has(r.id)){jeansActions(r,body,actions);actions.append(button('Back to Jeans',jeansList));return;}\n actions.append(button('Back to category',()=>browseCategory(group)));"),
        ("$('fx-sheet-body').replaceChildren();","delete $('fx-sheet-body').dataset.denim;$('fx-sheet-body').replaceChildren();"),
        ("root.HEWRSRuntimeLoader?.ready();","root.HEWRSRuntimeLoader?.ready();\ninstallJeansHome();"),
        ("$('lock-count').textContent=ui.lockCount()", "updateJeansHome();\n $('lock-count').textContent=ui.lockCount()"),
        ('function displayCurrent(){','function displayCurrent(){updateJeansResults();'),
        ('!B01_CHINOS.has(pants)','!B01_CHINOS.has(pants)&&!globalThis.HEWRSDenimTrousers?.isJeans(pants)'),
        ('B01 requires chinos or jeans, not dress trousers. This connected trouser ID is not documented as a chino; no jeans were invented or reactivated.',
         'B01 requires chinos or jeans. Choose a registered pair.'),
        ('Jeans are permitted for weekends, but this patch does not add new jeans rendering or generation.',
         'The Jeans collection uses the nine photographed pairs.'),
        ('Dinner and Weekend use the connected suit/blazer wardrobe; jeans, T-shirts and automatic shirt-only outfits are not connected.',
         'Choose Jeans for casual separates across Work, Dinner and Weekend. Suits include matching trousers.'),
        ('const p=normalizePrefs(config.preferences),context=',
         'const p=HEWRSDenimTrousers.preferences(config,normalizePrefs(config.preferences)),context='),
        ('for(const row of group.rows){if(!clothingFits(group,row,q))',
         'if(!ps.length)continue;for(const row of group.rows){if(!clothingFits(group,row,q))'),
        ('while(selected.length<refillLimit){',
         'const mixBottoms=HEWRSDenimTrousers.blazerMix(q,rawCandidates,replacing);\n  while(selected.length<refillLimit){'),
        ('let strongest=-Infinity,pool=[];\n   for(let i=0;i<candidates.length;i++){const e=candidates[i];',
         'let strongest=-Infinity,pool=[];\n   for(const rows of mixBottoms?mixBottoms(selected,allCandidates,candidates):[candidates]){\n    for(let i=0;i<rows.length;i++){const e=rows[i];'),
        ('pool=pool.filter(x=>x.preference.score>=strongest-personal.curationBand-1e-9);',
         ' if(pool.length)break;\n   }\n   pool=pool.filter(x=>x.preference.score>=strongest-personal.curationBand-1e-9);'),
    ]
    for old, new in changes:
        code = replace_once(code,old,new)
    return code


def record(root=ROOT):
    data = json.loads(read(root,DATA))
    if script_json(read(root,MODULES[0]),'HEWRS_DENIM_TROUSERS_DATA') != data:
        raise ValueError('Jeans source JSON mismatch')
    index = script_json(read(root,MODULES[2]),'HEWRS_DENIM_INDEX')
    pairs = data['records']
    photos = [d['source_photo']['sha256'] for d in pairs]
    if ([d['physical_id'] for d in pairs] != IDS or len(set(photos)) != 9 or
            photos != index['photos'] or data['revision'] != index['revision'] or
            data['source_lock'] != hashlib.sha256(read(root,'data/inputs.json')).hexdigest() or
            index['source_lock'] != data['source_lock'] or index['rows'] != 298620):
        raise ValueError('Jeans matching index is stale or missing registered pairs')
    names = [DATA,*MODULES,WARDROBE,STYLE,'src/denim-reviewed.js','tools/register_denim.cjs','tools/build_denim_index.cjs']
    for n, item in enumerate(pairs):
        b, f, thumb = item['binding'], item['feature'], item['thumbnail']
        layer = b['layer']
        if (b['id'] != IDS[n] or b['historyId'] != 'pants-'+IDS[n] or
                f['id'] != 'P%02d' % (9+n) or f['id'] != item['pant_profile_id'] or
                f['asset_binding']['registered_layer_sha256'] != layer['sha256'] or
                f['asset_binding']['source_photo_sha256'] != photos[n] or
                item['source_photo']['retained_in_repository'] is not False or
                b['record']['fibre_composition'] is not None or
                item['matching']['owner_approved_scores'] is not False or
                layer['url'] != 'assets/denim/'+IDS[n]+'-render-'+layer['sha256'][:16]+'.png' or
                thumb['src'] != 'ui/option-cards/'+thumb['sha256']+'.png'):
            raise ValueError('Jeans source differs for '+IDS[n])
        png(root,layer['url'],layer['sha256'],(996,2748))
        png(root,thumb['src'],thumb['sha256'],(192,224))
        names.extend([layer['url'],thumb['src']])
    for path, (digest, dimensions) in PREVIOUS_PJ002.items():
        png(root,path,digest,dimensions)
        names.append(path)
    if len(set(names)) != len(names):
        raise ValueError('Duplicate jeans source')
    return {'ids':IDS, 'revision':data['revision'], 'storage_migration':'none',
            'original_photos_included':False,'matching_rows':index['rows'],
            'files':{name:hashlib.sha256(read(root,name)).hexdigest() for name in names}}


def pin_html(html):
    digest = hashlib.sha256(read(ROOT,STYLE)).digest()
    tag = '<link rel="stylesheet" href="'+STYLE+'?v='+digest.hex()[:16]+'" integrity="sha256-'+base64.b64encode(digest).decode()+'">'
    return replace_once(html,'</head>',tag+'\n</head>')


def verify(root, release, preview):
    required = record(root)
    if required != release.get('denim') or required != preview.get('denim'):
        raise ValueError('Active jeans delivery differs from registered source')
    raw = read(root, release['runtime'])
    for name in (*MODULES,WARDROBE):
        if raw.count(read(root,name)) != 1:
            raise ValueError('Missing or duplicated jeans module '+name)
    return required
