"""Bind one owner-requested trouser intake to the current V3 application.

The historical input, 24 physical trouser records, profile assignments and
compatibility groups remain exact. Only PW003 and its new P08 model profile
are installed in V3; no browser storage migration is involved.
"""
import base64
import hashlib
import json
import re
import struct
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]
BASELINE_COMMIT = 'd77d7c89cba3d154b30c8f19d06beced7a069fbb'
DATA = 'data/ivory-trousers.json'
MODULES = ('data/ivory-trousers.js', 'src/ivory-trousers.js')
INDEX = 'data/ivory-trousers-index.js'
INDEX_JSON = 'data/ivory-trousers-index.json'
INDEX_BUILDER = 'tools/build_ivory_trousers_index.cjs'
REVIEWED_MODULE = 'src/ivory-trousers-reviewed.js'
GENERATED = 'provenance/ivory-trousers/PW003-generated-source.png'
REGISTRATION = 'provenance/ivory-trousers/render-registration.json'
REGISTRATION_BUILDER = 'tools/register_ivory_trousers.cjs'
PROMPT = 'provenance/ivory-trousers/render-prompt.txt'
PROMPT_SHA256 = '60cb38ba3e2a38a56a0c1e6dc44c2ada464fbf296d798c1b2e079ff3b2eacb00'
GEOMETRY_SOURCE = 'assets/b70676b6b10186285d653b0d8e03e24247a9004afba9bdcae2550558fafb24d2.png'
PHOTO_SHA256 = 'a303368dbe021217c555ba197fff7bad97ce37afc7c07f91cf9b1316e51b7e08'
PHOTO_NAME = 'IMG_B035D845-7610-4C5E-9EF9-0668F8266EA6.jpeg'
ORIGINAL_PINS = {
    'data/inputs.json': '3e60ce18a0295c6801983ce91dda296efec458b275f523523dee1e3915db7516',
    'data/trouser-profiles.js': 'b180ba7d5b247a9d9686ca1e26254ac82df1166953ade0fc29a7ec04808ccbcf',
    'src/trouser-profiles.js': 'a0b95df0df7ad33677af3faf1512203c3d9323b1509fac8c0f5f3c4665110f0a',
    'data/issue22-option-index.json': 'e60ed8c7ff6646e9a6576138595f0589846a72bebba4dd6d407739cac78f488d',
    GEOMETRY_SOURCE: 'b70676b6b10186285d653b0d8e03e24247a9004afba9bdcae2550558fafb24d2',
}
# These literal pins keep a self-edited manifest from authorizing other images.
IMAGE_PINS = {
    GENERATED: 'b9cd694a97c8cf0947c5ea44c9d09a8bad1d92367d29ab7cb268fa7b2f3b6874',
    'assets/ivory-trousers/PW003-render-622b2fdb6a44ce71.png':
        '622b2fdb6a44ce716a67d677449d66f161a2fb7ccb884a2795d9f655cbfd16b7',
    'ui/option-cards/c0e8ad8caa585cef188fa5629f4587a1a583500fd388fa8b862515aa17b22dec.png':
        'c0e8ad8caa585cef188fa5629f4587a1a583500fd388fa8b862515aa17b22dec',
}
REGISTRATION_SHA256 = 'f87ec0553fc686145036a85ba44ef4cae12182dbc61630e4094a6560ad709c61'


def require(condition, message):
    if not condition:
        raise ValueError('PW003: ' + message)


def read(root, name):
    root = Path(root)
    require(isinstance(name, str) and not Path(name).is_absolute() and '..' not in Path(name).parts,
            'repository-local source path required')
    path = root / name
    require(path.is_file() and not path.is_symlink(), 'missing regular source: ' + name)
    return path.read_bytes()


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def script_json(raw, variable):
    match = re.fullmatch(r'(?:/\*[^*]*\*/\s*)?globalThis\.' + re.escape(variable) + r'=(.*);\s*',
                         raw.decode(), re.S)
    require(bool(match), 'unexpected executable data wrapper: ' + variable)
    return json.loads(match[1])


def png(root, name, expected, dimensions=None):
    raw = read(root, name)
    require(re.fullmatch(r'[a-f0-9]{64}', expected or '') is not None and sha(raw) == expected,
            'image source hash differs: ' + name)
    require(raw[:8] == b'\x89PNG\r\n\x1a\n' and raw[12:16] == b'IHDR', 'PNG required: ' + name)
    size = struct.unpack('>II', raw[16:24])
    if dimensions is not None:
        require(size == tuple(dimensions), 'native dimensions differ: ' + name)
    return size


def source_block(name):
    return '/* V3 PW003 SOURCE: ' + name + ' */\n' + read(ROOT, name).decode() + '\n;\n'


def after(code, name, addition):
    block = '/* SOURCE: ' + name + ' */\n' + read(ROOT, name).decode() + '\n;\n'
    require(code.count(block) == 1, 'one exact source installation block required: ' + name)
    return code.replace(block, block + addition)


def install(code):
    code = after(code, 'src/trouser-profiles.js', ''.join(map(source_block, MODULES)))
    code = after(code, 'data/option-card-thumbnails.js',
                 '/* V3 PW003 THUMBNAIL INSTALL */\nHEWRSIvoryTrousers.installThumbnails();\n')
    start_marker, end_marker = 'function itemDetails(r,group){', '\nfunction historyRow('
    require(code.count(start_marker) == 1 and code.count(end_marker) == 1,
            'one exact Wardrobe detail function boundary required')
    start, end = code.index(start_marker), code.index(end_marker)
    require(start < end, 'Wardrobe detail source order differs')
    detail = code[start:end]
    require(detail.count('if(r.view){') == 1, 'one Wardrobe detail image branch required')
    detail = detail.replace('if(r.view){',
                            'if(globalThis.HEWRSIvoryTrousers.decorateDetails(body,r,group)){}else if(r.view){')
    return code[:start] + detail + code[end:]


def reviewed_panel(root=ROOT):
    """Extend the current reviewed panel without editing its historical sources."""
    import issue22_reviewed
    root = Path(root)
    code = issue22_reviewed.panel(read(root, issue22_reviewed.SOURCE).decode())
    marker = '/* V3 ISSUE 22 REVIEWED PANEL: ' + issue22_reviewed.SOURCE + ' */\n'
    require(code.count(marker) == 1, 'one reviewed-panel initialization boundary required')
    # panel() transforms the supplied body; reconstruct its unchanged prefix
    # from this same root so alternate-root verification remains source-exact.
    prefix = ''.join('/* V3 ISSUE 22 REVIEWED SOURCE: ' + name + ' */\n' +
                     read(root, name).decode() + '\n;\n' for name in issue22_reviewed.MODULES)
    addition = '/* V3 PW003 REVIEWED SOURCE: ' + REVIEWED_MODULE + ' */\n' + read(root, REVIEWED_MODULE).decode() + '\n;\n'
    addition += '/* V3 JEANS SOURCE: src/denim-reviewed.js */\n' + read(root,'src/denim-reviewed.js').decode() + '\n;\n'
    raw = (prefix + addition + code[code.index(marker):]).encode()
    return {'path': 'src/ivory-trousers-reviewed-panel-' + sha(raw)[:20] + '.js', 'sha256': sha(raw)}, raw


def pin_html(html, write=False):
    digest = hashlib.sha256(read(ROOT, INDEX)).digest()
    pattern = r'data-engine-index="data/issue22-option-index.js(?:\?[^\"]*)?" data-engine-integrity="[^\"]+"'
    replacement = ('data-engine-index="' + INDEX + '?v=' + digest.hex()[:16] +
                   '" data-engine-integrity="sha256-' + base64.b64encode(digest).decode() + '"')
    html, count = re.subn(pattern, replacement, html)
    require(count == 1, 'one current Issue22 lazy index replacement required')
    panel, raw = reviewed_panel()
    path = ROOT / panel['path']
    if write:
        path.write_bytes(raw)
    else:
        require(path.is_file() and path.read_bytes() == raw, 'current PW003 reviewed panel is missing or stale')
    panel_digest = hashlib.sha256(raw).digest()
    tag = ('<script defer src="' + panel['path'] + '?v=' + panel_digest.hex()[:16] +
           '" integrity="sha256-' + base64.b64encode(panel_digest).decode() + '"></script>')
    pattern = r'<script defer src="src/issue22-reviewed-panel-[a-f0-9]{20}\.js(?:\?[^\"]*)?"[^>]*></script>'
    html, count = re.subn(pattern, tag, html)
    require(count == 1, 'one current Issue22 reviewed-panel replacement required')
    return html


def validate_sources(root=ROOT):
    root = Path(root)
    for name, expected in ORIGINAL_PINS.items():
        require(sha(read(root, name)) == expected, 'original source changed: ' + name)
    data = json.loads(read(root, DATA))
    require(script_json(read(root, MODULES[0]), 'HEWRS_IVORY_TROUSERS_DATA') == data,
            'JSON and JavaScript intake data differ')
    require(data.get('schema') == 'hewrs.ivory-trousers.v1' and
            data.get('physical_id') == 'PW003' and data.get('pant_profile_id') == 'P08',
            'intake scope must be exactly PW003/P08')
    require(data.get('asset_status') == 'REGISTERED', 'intake render is not registered')
    require(data.get('source_lock') == ORIGINAL_PINS['data/inputs.json'], 'original catalogue identity differs')
    require(data.get('source_photo') == {
        'uploaded_filename': PHOTO_NAME, 'sha256': PHOTO_SHA256,
        'location': 'owner_attachment_in_conversation', 'retained_in_repository': False,
    }, 'owner source identity or storage declaration differs')
    binding, feature = data.get('binding', {}), data.get('feature', {})
    require(binding.get('id') == 'PW003' and binding.get('historyId') == 'pants-PW003' and
            binding.get('identityPolicy') == 'APPEND_ONLY_NEW_PHYSICAL_GARMENT', 'physical identity differs')
    require(feature.get('id') == 'P08' and feature.get('category') == 'pant_color_profile' and
            feature.get('source', {}).get('sha256') == PHOTO_SHA256, 'new model profile lacks its source')
    physical = binding.get('record', {})
    for field in ('brand', 'fibre_composition', 'fit', 'size', 'front_construction'):
        require(physical.get(field) is None, 'unverified physical fact was asserted: ' + field)
    require(feature.get('fibre_composition') is None and feature.get('seasonal_restrictions') == [],
            'unverified fabric or seasonal restrictions were asserted')
    matching = data.get('matching', {})
    require(matching.get('profile_id') == 'P08' and matching.get('physical_id') == 'PW003' and
            matching.get('owner_approved_scores') is False and
            matching.get('old_profile_bindings_unchanged') is True and
            matching.get('existing_owner_rules_unchanged') is True,
            'new estimates must not claim old or owner-approved score authority')
    layer, thumbnail = binding.get('layer'), data.get('thumbnail')
    require(isinstance(layer, dict) and isinstance(thumbnail, dict), 'registered layer and thumbnail required')
    require(layer.get('rect') == [0, 0, 996, 2748] and
            layer.get('url') == 'assets/ivory-trousers/PW003-render-' + layer.get('sha256', '')[:16] + '.png',
            'registered full-avatar layer path or geometry differs')
    require(thumbnail.get('src') == 'ui/option-cards/' + thumbnail.get('sha256', '') + '.png',
            'thumbnail must be content-addressed')
    require(set(IMAGE_PINS) == {GENERATED, layer['url'], thumbnail['src']}, 'exact inspected image pins required')
    require(layer['sha256'] == IMAGE_PINS[layer['url']] and
            thumbnail['sha256'] == IMAGE_PINS[thumbnail['src']], 'manifest image hashes differ from inspected images')
    png(root, GENERATED, IMAGE_PINS[GENERATED], (766, 2054))
    png(root, layer['url'], layer['sha256'], (996, 2748))
    require((thumbnail.get('width'), thumbnail.get('height')) == (192, 224), 'native thumbnail geometry differs')
    png(root, thumbnail['src'], thumbnail['sha256'], (192, 224))
    png(root, GEOMETRY_SOURCE, ORIGINAL_PINS[GEOMETRY_SOURCE], (996, 2748))
    require(sha(read(root, PROMPT)) == PROMPT_SHA256, 'source generation prompt changed')
    require(REGISTRATION_SHA256 and sha(read(root, REGISTRATION)) == REGISTRATION_SHA256,
            'deterministic registration evidence differs from inspected evidence')
    registration = json.loads(read(root, REGISTRATION))
    require(registration.get('schema') == 'hewrs.ivory-trousers.render-registration.v1' and
            registration.get('physical_id') == 'PW003' and registration.get('owner_photo') == {
                'uploaded_filename': PHOTO_NAME, 'sha256': PHOTO_SHA256,
                'retained_in_conversation': True, 'retained_in_repository': False,
            }, 'registration source identity differs')
    require(registration.get('geometry_reference') == {
        'path': GEOMETRY_SOURCE, 'sha256': ORIGINAL_PINS[GEOMETRY_SOURCE],
        'width': 996, 'height': 2748, 'alpha_bounds': [191, 1210, 806, 2515],
    } and registration.get('registration', {}).get('approved_alpha_equal') is True,
            'registered trouser geometry is not the original approved alpha')
    for key, name, dimensions in [('generated_source', GENERATED, (766, 2054)),
                                  ('output', layer['url'], (996, 2748)),
                                  ('thumbnail', thumbnail['src'], (192, 224))]:
        source = registration.get(key, {})
        require(source.get('path') == name and source.get('sha256') == IMAGE_PINS[name] and
                (source.get('width'), source.get('height')) == dimensions,
                'registration image descriptor differs: ' + key)
    require(registration['generated_source'].get('prompt_file') == PROMPT, 'registration prompt identity differs')
    original = json.loads(read(root, 'data/issue22-option-index.json'))
    index = json.loads(read(root, INDEX_JSON))
    require(script_json(read(root, INDEX), 'HEWRS_OPTION_INDEX') == index, 'matching JSON and JavaScript differ')
    require(index.get('schema') == original['schema'], 'combined index schema differs')
    def key(group):
        return (group['topwearId'], group.get('pantProfileId'))
    old = {key(group): group for group in original['groups']}
    current = {key(group): group for group in index.get('groups', [])}
    require(len(current) == len(index.get('groups', [])), 'duplicate compatibility groups')
    require(all(current.get(k) == group for k, group in old.items()), 'historical compatibility group changed')
    added = set(current) - set(old)
    require(added == {(f'B{number:02d}', 'P08') for number in range(1, 15)},
            'only the fourteen new P08 blazer groups may be precomputed')
    index_source = index.get('ivory_trousers', {})
    require(index_source.get('revision') == data.get('revision') and
            index_source.get('source_photo_sha256') == PHOTO_SHA256 and
            index_source.get('physical_id') == 'PW003' and index_source.get('pant_profile_id') == 'P08' and
            index_source.get('baseline_index_sha256') == ORIGINAL_PINS['data/issue22-option-index.json'] and
            index_source.get('data_sha256') == sha(read(root, DATA)) and
            index_source.get('module_sha256') == sha(read(root, MODULES[1])), 'index source revision differs')
    old_rows = sum(len(group['rows']) for group in original['groups'])
    added_rows = sum(len(current[k]['rows']) for k in added)
    require(index_source.get('additional_groups') == len(added) and
            index_source.get('additional_rows') == added_rows and
            index_source.get('original_groups_preserved') == len(old) and
            index_source.get('original_rows_preserved') == old_rows and
            index_source.get('historical_source_groups_unchanged') is True and
            index.get('counts', {}).get('groups') == len(current) and
            index['counts'].get('rows') == old_rows + added_rows, 'matching row and group counts differ')
    return data


def record(root=ROOT):
    root = Path(root)
    data = validate_sources(root)
    panel, panel_bytes = reviewed_panel(root)
    require(read(root, panel['path']) == panel_bytes, 'reviewed panel bytes differ from current source')
    files = (DATA, *MODULES, INDEX, INDEX_JSON, INDEX_BUILDER, GENERATED,
             REGISTRATION, REGISTRATION_BUILDER, PROMPT, data['binding']['layer']['url'], data['thumbnail']['src'],
             REVIEWED_MODULE, panel['path'])
    return {
        'schema': 'hewrs.ivory-trousers.delivery.v1', 'baseline_commit': BASELINE_COMMIT,
        'physical_id': 'PW003', 'history_id': 'pants-PW003', 'pant_profile_id': 'P08',
        'revision': data['revision'], 'source_photo_sha256': PHOTO_SHA256,
        'source_photo_retained_in_repository': False,
        'files': {name: sha(read(root, name)) for name in files},
        'matching_index': {'path': INDEX, 'sha256': sha(read(root, INDEX))},
        'reviewed_panel': panel,
        'wardrobe_detail_hook': 'PW003_only_registered_render_observed_DNA_and_unknowns',
        'original_sources': dict(ORIGINAL_PINS), 'browser_storage_migration': 'none',
        'authority': {'date': '2026-12-07', 'scope': 'owner_requested_new_trousers_render_dna_and_matching'},
    }


def verify(recorded, root=ROOT):
    require(recorded == record(root), 'release source pins differ')
    return recorded


def verify_html_bindings(recorded, root=ROOT):
    """A manifest alone cannot activate an unused index or reviewed panel."""
    for entrypoint in ('index.html', 'app.html'):
        tags = re.findall(r'<script\b[^>]*>', read(root, entrypoint).decode())
        indexed = [tag for tag in tags if re.search(r'\bdata-engine-index=', tag)]
        require(len(indexed) == 1, entrypoint + ': exactly one lazy compatibility index required')
        for item, tag, url_attribute, integrity_attribute in [
            (recorded['matching_index'], indexed[0], 'data-engine-index', 'data-engine-integrity'),
            (recorded['reviewed_panel'], None, 'src', 'integrity'),
        ]:
            if tag is None:
                panels = [candidate for candidate in tags if re.search(
                    r'\bsrc="' + re.escape(item['path']) + r'(?:\?[^\"]*)?"', candidate)]
                require(len(panels) == 1, entrypoint + ': exactly one registered PW003 reviewed panel required')
                tag = panels[0]
            url_match = re.search(r'\b' + url_attribute + r'="([^\"]+)"', tag)
            integrity_match = re.search(r'\b' + integrity_attribute + r'="([^\"]+)"', tag)
            require(bool(url_match and integrity_match), entrypoint + ': missing source or integrity binding')
            url = urlsplit(url_match[1])
            require(not url.scheme and not url.netloc and not url.fragment and url.path == item['path'] and
                    parse_qs(url.query).get('v') == [item['sha256'][:16]] and
                    integrity_match[1] == 'sha256-' + base64.b64encode(bytes.fromhex(item['sha256'])).decode(),
                    entrypoint + ': PW003 source path, cache key or integrity differs')


def protected_additions(root, active):
    root = Path(root)
    if not active.get('ivory_trousers'):
        require(not (root / DATA).exists(), 'intake sources are not bound by the active delivery')
        return set()
    require(active.get('kind') == 'avatar-v3', 'new intake requires the active V3 profile')
    verified = verify(active['ivory_trousers'], root)
    runtime = read(root, active['runtime'])
    for name in MODULES:
        require(runtime.count(read(root, name)) == 1, 'intake module must occur exactly once: ' + name)
    require(runtime.index(b'/* SOURCE: src/trouser-profiles.js */') <
            runtime.index(b'/* V3 PW003 SOURCE: data/ivory-trousers.js */') <
            runtime.index(b'/* V3 PW003 SOURCE: src/ivory-trousers.js */') <
            runtime.index(b'/* SOURCE: data/batch10.js */'), 'intake installation order differs')
    require(runtime.count(b'HEWRSIvoryTrousers.installThumbnails();') == 1 and
            runtime.index(b'/* SOURCE: data/option-card-thumbnails.js */') <
            runtime.index(b'/* V3 PW003 THUMBNAIL INSTALL */') <
            runtime.index(b'/* SOURCE: src/final-shoe-thumbnails.js */'), 'thumbnail installation order differs')
    require(runtime.count(b'if(globalThis.HEWRSIvoryTrousers.decorateDetails(body,r,group)){}else if(r.view){') == 1,
            'exact PW003 Wardrobe detail hook is absent')
    panel = read(root, verified['reviewed_panel']['path'])
    require(panel.count(read(root, REVIEWED_MODULE)) == 1 and
            panel.index(b'/* V3 ISSUE 22 REVIEWED SOURCE: src/issue22-reviewed-data.js */') <
            panel.index(b'/* V3 PW003 REVIEWED SOURCE: src/ivory-trousers-reviewed.js */') <
            panel.index(b'/* V3 ISSUE 22 REVIEWED PANEL: src/reviewed-rejection-integration.js */'),
            'new reviewed inventory must extend the current review data before panel initialization')
    return {name for name in verified['files'] if name.startswith(('assets/', 'data/', 'ui/'))}
