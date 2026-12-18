"""Source-bound extension for registered knitwear layers. No private source photos."""
import base64
from hashlib import sha256
from pathlib import Path
import struct
import blazer_delivery

ROOT = Path(__file__).resolve().parents[1]
STYLE = 'src/winter.css'
CUFF_SCRIPT = 'src/winter-cuffs.js'
SCRIPTS = (CUFF_SCRIPT, 'src/winter-matching.js', 'src/winter-renderer.js', 'src/winter-app.js')
# Standalone layer identities from both batches. SW002 and SW010 use revised layers.
LAYERS = {
    'SW001': 'ffbc22076f76e9b8de6bdef77ad825a3d806b783cf25b7ff1df3ebb4e3987a77',
    'SW002': '52f3805bd274f554109528e51a9adaa592f5751e471182c3e8b73219dd16f63f',
    'SW003': 'd7a27470f201ba1e83cc774fb710df3838d70e7f8626aa1dd2ba56a941d3ed70',
    'SW004': 'cf0be2aa8fd463a9081870744cbd9ae3b121ba8f11034790227811ee6164d65f',
    'SW005': 'bcbbe6c8b9fdef3c5ed21d0b8a899274cfc3c884016d15730ca9fcbcf29afe41',
    'SW006': '8ba18e157a79cb24580c17bf524ba244b00069ff9b0e109a3f6ef32f3a16aa28',
    'SW007': '1e0bb045381dc364238905170862ed4c6e1c1dd48c8b2e2c3e4068fcc703426e',
    'SW008': '2189fd9f6dbaf39ea8f04151a9463e8682349202ca58504d290544bd38e5cda2',
    'SW009': '6a585c73714e8e60f239e167187220774bed7b13083c96cc14f90490983aca4f',
    'SW010': 'c2f2cd79681d6e45ba27d7986280e17f214a467aef084feca5a331611fad7877',
    'SW011': '37b88e9c5f4eedd44166e8705314d4246c95e6457bf70e040664acf8391ded13',
    'SW012': '1e995287da0117248a630ffdd3962860511852b800222b4a3b790422e921752a',
    'SW013': '41c9b50146da7c04aae154484e4c8bdd29e825fa731b440f5553d854776e788a',
    'SW014': '54847b7d592b637591ecd0f9fb55ca5939c44d167b66a6aef7f202651f1ccc5b',
    'SW015': '38bf8694a65ad71ee403779a15370e0e09d17464a894f980a8e64ef81593056d',
    'SW016': '5090896e4c6f66a27ef2e0d8d9101f29bc830a8d9abb3cd059debf263ed90c17',
    'SW017': '5a21fb0cbbbbfc28aa653ed99c431d982320fbd8cce08bf105bf689047e8eb0c',
    'SW018': 'eb7d0f9c3112f4cd3bccd444a123eabd66353eb9996f0e2e5d5132d48796e609',
    'SW019': '15b88c5bb2747552b45ff274bb3b8ee5dd65543b62faa31e06c64a624b26f9a1',
    'SW020': '50431a3d319496bb1fe151d0691915589d59b7b17efde46c3a1ecc3eff9b6e17',
    'SW021': '707cc0592d38e3337cf7dbb39059cd09bec470f8e7c73c0b390b2e01d6452082',
    'SW022': 'f7605a7acc6f62a146bad2295f17b56f5cbe72215b78a528757b3fb6b1012cfd',
    'SW023': '95b4846b608e00193ffbbb1291cdb1de694551aa003bccd5446bb73533c6ce53',
}
DETAILS = {
    'B02-cuffs.png': 'cbe6216e0f6b47ad383b44b0d9cd9d7b3123fa8acfa3732a9542aa07f5e2c1da',
    'B03-cuffs.png': 'ab1c770110bb05685945a38c5561ccd49670eed56754b191a3d96a20be5d0c34',
    'B04-cuffs.png': '74a09f4023c6b624d380e04af404d1819d7869226423ab346ac9bf1b6c45bf93',
    'B05-cuffs.png': '292b0152599b0ff6341bfb5fbe55e81c543a25e985a2e7afc4aea7d56f68bf2e',
    'B07-cuffs.png': 'e32052c9235e4d0cfd4bad5f7469c9ba049ed5374bfcdc7912c4eae33d8a4f4c',
    'B08-cuffs.png': '299b4212308396f4c1f57089e6d1ef0553fb604d951bf01038855bba34e0831d',
    'B09-cuffs.png': '5b73cf49871d32db1726437490657a847af6378267643ee9a45dd19f65f9dfa3',
    'B11-cuffs.png': 'f58c62ffbaaffdff99714fb66c9d1cd42cf637b679e83b2f83c471e4179cefdf',
    'B12-cuffs.png': 'b088d81ebe8c1e7c47920719cae4590880bb47047cb647b523f0b674b0a11185',
    'B13-cuffs.png': '04fc600bd113df707fa764520c62481fab88ea3a2835cd68826ef696becfb6bf',
    'B14-cuffs.png': '001f03daada0d1ac58b3e7170b48c5acd1fcf661acd2dab382a3f1e470bbeab0',
    'B15-cuffs.png': 'a0b97fc8bae3b1d16ae85e14a7989e60822fac6a072c0cb835371c232e1202a9',
    'DS001-neck.png': '20247822e080bc092ae84cc970f19caa3026df3c96e8c9ea22a49c82cd5f1e62',
}
THUMBNAILS = {
    'SW001': '0b51294b2eed87c57d37629edfb673841c409942bc2e818f9e2b1d6b365e65fe',
    'SW002': 'aea88cd6f714d5d45954f32913d0ac830f19bb9c7575adec1b6d13b67b66f076',
    'SW003': 'e9595c3c8450a6b966f34c524e9508e48af70b5162d8ffe9946e1a04b9b9df5c',
    'SW004': 'bfff1249e9bc05e81c8fa3ac61856aa1b977c53c66bf76fa76c7581268bcc2ed',
    'SW005': '6353c2423ebcc318bf0783421195288b9529e0f30c757e0d97d3f0be4c829dfc',
    'SW006': '5bda613bbb4fcd346bf7ddf8217207339df816048172a3c0ec69b574ae23d102',
    'SW007': 'e8f85d1dfd972fae5e1327363d2220900ed1ff023c0d681ec67b63005d236556',
    'SW008': '9de2fa17fbe59fe500b541fb45cbead85994f98932c5796c13d2263f088443eb',
    'SW009': '90ac6fd625db845fb434c4d508b6f4de9267d8b2bb15d47be88c32e7be117fc9',
    'SW010': 'b976890e8f5423610dd728709a5de50ff57dfe708961b62fa240ea77ce0ed603',
    'SW011': '568239771057c1c4937cd33f5bcef42e5c0a0ccacff05a85a2027de12236c37e',
    'SW012': '057d784f16459baeb6706f62890002caa0b0ca3a14af76894671af07baf21df9',
    'SW013': '5386f15fcfba6045b869421966317c0cb2d65b521f1f9493ab17396a67d20aab',
    'SW014': 'd635e329c23404e78b5cf97460d0cba2f5c78f61c858b6d70381e45cf8ed64c1',
    'SW015': 'ed3420d82846bf0b6d320bb05f3971d0577c7fcf0a11b25d8dcf1336937f416d',
    'SW016': 'e538d88496860868bb61113e97ab30dd689d5b55806d5ed569da9a4a81d72216',
    'SW017': 'f210343d60e76e0b5709c24b261f52f2b7f96ba8367a02a384df00f0a9727e71',
    'SW018': '2cd561f6ecae3da835580012d30e71ef72cd691f8c3026b5b8290996656a9e4b',
    'SW019': 'bcce943ca161371533017f069c343c6d6958140a4a6a2008eca884ed1dcaecbb',
    'SW020': 'd677301dbcd27e52557a65e1d6d63800077ac1441675d16c5a7a554e46352783',
    'SW021': '3cb4fe9e5417f81f773ecc50a0366ef56417e0239159f5e40f66858270cfee1f',
    'SW022': 'baa4e584e94eb0c9ed11def5a123d520ad7bfb8c2dda3b8f6abe5f4a88126773',
    'SW023': '80f207276f88a4ed993d535465ded751698c7b4648ef2754f2a9f184a9efee0a',
}


def cuff_source(root=ROOT):
    """Share V3's exact wrist fitter without installing a second atomic renderer."""
    source = (root / 'src/avatar-v3-cuff-fit.js').read_text()
    cut = 'function create(visible,connection,options={}){'
    if source.count(cut) != 1 or source.count('function fitted(') != 1:
        raise ValueError('V3 cuff implementation changed. Check winter registration.')
    return ('// Generated by tools/winter_delivery.py from src/avatar-v3-cuff-fit.js.\n'
            + source.split(cut)[0]
            + 'root.HEWRSWinterCuffFit=Object.freeze({spec,fitted});\n})(globalThis);\n')


def record(root=ROOT):
    if (root / CUFF_SCRIPT).read_text() != cuff_source(root):
        raise ValueError('Rebuild the winter wrist fitter from the current V3 source.')
    files = {}
    for name in (STYLE, *SCRIPTS, *blazer_delivery.SOURCES):
        files[name] = sha256((root / name).read_bytes()).hexdigest()
    for group, suffix in ((LAYERS, ''), (THUMBNAILS, '-thumb')):
        for code, expected in group.items():
            path = f'assets/winter/{code}{suffix}.png'
            raw = (root / path).read_bytes()
            if (root / path).is_symlink() or sha256(raw).hexdigest() != expected:
                raise ValueError('Winter garment hash mismatch for ' + path)
            if struct.unpack('>II', raw[16:24]) != ((204, 252) if suffix else (996, 2748)):
                raise ValueError('Incorrect winter registration for ' + code)
            files[path] = expected
    renderer = (root / 'src/winter-renderer.js').read_text()
    dna = (root / 'src/winter-matching.js').read_text()
    for code, expected in LAYERS.items():
        if expected not in renderer or THUMBNAILS[code] not in renderer or expected not in dna:
            raise ValueError('Winter layer sha256 absent for ' + code)
    for name, expected in DETAILS.items():
        path = 'assets/winter/' + name
        if ((root / path).is_symlink() or sha256((root / path).read_bytes()).hexdigest() != expected
                or expected not in renderer):
            raise ValueError('Winter detail registration differs for ' + path)
        files[path] = expected
    return {
        'schema': 'hewrs.winter.v1', 'ids': list(LAYERS),
        'files': files, 'storage_migration': 'none',
        'historical_fit_review_pending': ['SW005', 'SW001+B15'],
        'new_fit_review_pending': list(LAYERS)[6:],
        'avatar_profile': 'AVATAR_V3', 'owner_photographs_included': False,
        'calculation': 'local winter styling rules, no replacement of frozen scores',
    }


def tag(name, digest):
    url = name + '?v=' + digest[:16]
    sri = 'sha256-' + base64.b64encode(bytes.fromhex(digest)).decode()
    if name == STYLE:
        return f'<link rel="stylesheet" href="{url}" integrity="{sri}">'
    return f'<script defer src="{url}" integrity="{sri}"></script>'


def pin_html(html, write=False):
    if write:
        (ROOT / CUFF_SCRIPT).write_text(cuff_source())
    pins = record()['files']
    if any(name in html for name in (STYLE, *SCRIPTS)):
        raise ValueError('Winter extension already present')
    html = html.replace('</head>', tag(STYLE, pins[STYLE]) + '\n</head>')
    scripts = '\n'.join(tag(name, pins[name]) for name in SCRIPTS)
    return html.replace('</body>', scripts + '\n</body>')


def verify(root, release, preview):
    required = record(root)
    runtime = (root / release['runtime']).read_bytes()
    for name in blazer_delivery.SOURCES:
        if runtime.count((root / name).read_bytes()) != 1:
            raise ValueError('V3 blazer module mismatch for '+name)
    if required != release.get('winter') or required != preview.get('winter'):
        raise ValueError('Winter release bindings differ')
    for page in ('index.html', 'app.html', 'avatar-v3-review.html'):
        html = (root / page).read_text()
        last = -1
        for name in (STYLE, *SCRIPTS):
            binding = tag(name, required['files'][name])
            if html.count(name) != 1 or html.find(binding) <= last:
                raise ValueError(f'Missing or stale winter binding {name} in {page}')
            last = html.index(binding)
    return required
