"""Makes the smaller copies phones and tablets load: the big pictures at half their width and height, and the people with half-size skins and clothes.
   python3 tools/lite.py        run it again after changing anything in public/art (tests/files.test.ts tells you when)
Writes public/art/lite/ and src/lite.json, which says what each copy was made from."""
import hashlib, io, json, os, struct
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); art = f'{root}/public/art'; MARK = f'{root}/src/lite.json'
WHOLE = {'floor', 'light', 'light2', 'seen'} # measured light: every dot counts
names = [f for f in sorted(os.listdir(art)) if f[:2].isdigit() and f.endswith('.webp')] + [f'museum/{f}' for f in sorted(os.listdir(f'{art}/museum')) if f.endswith('.webp') and f[:-5] not in WHOLE] + [f'people/{f}' for f in sorted(os.listdir(f'{art}/people')) if f.endswith('.glb')]
half = lambda im: im.resize((im.width // 2, im.height // 2), Image.BOX)

def picture(src, dst): im = Image.open(src); half(im).save(dst, quality=86, method=6)
def person(src, dst): # a .glb: swap the pictures, keep everything else byte for byte
    d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); b = d[28 + n:]; pics = {im['bufferView']: im for im in j.get('images', [])}; out = b''; views = j['bufferViews']; moved = {}
    for i in sorted((i for i, v in enumerate(views) if v['buffer'] == 0 and not v.get('extensions')), key=lambda i: views[i].get('byteOffset', 0)): moved[i] = views[i]
    where = [(v.get('byteOffset', 0), v['byteLength'], v, i) for i, v in moved.items()] + [(e.get('byteOffset', 0), e['byteLength'], e, None) for v in views for e in (v.get('extensions') or {}).values() if e.get('buffer') == 0]
    for at, size, v, i in sorted(where, key=lambda q: q[0]):
        x = b[at:at + size]
        if i in pics:
            im = Image.open(io.BytesIO(x))
            if max(im.size) > 512: f = io.BytesIO(); jpg = im.format == 'JPEG'; half(im).save(f, im.format, quality=88, **({'optimize': True} if jpg else {'method': 6})); x = f.getvalue()
        out += b'\0' * (-len(out) % 8); v['byteOffset'] = len(out); v['byteLength'] = len(x); out += x
    out += b'\0' * (-len(out) % 4); j['buffers'][0]['byteLength'] = len(out); h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(out)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(out), b'BIN\0') + out)

was = json.load(open(MARK)) if os.path.exists(MARK) else {}; now = {}
def one(f):
    src, dst = f'{art}/{f}', f'{art}/lite/{f}'; now[f] = hashlib.sha256(open(src, 'rb').read()).hexdigest()[:10]
    if was.get(f) == now[f] and os.path.exists(dst): return
    os.makedirs(os.path.dirname(dst), exist_ok=True); (person if f.endswith('.glb') else picture)(src, dst)
with ThreadPoolExecutor(6) as p: list(p.map(one, names))
json.dump(dict(sorted(now.items())), open(MARK, 'w'), indent=1); size = lambda d: sum(os.path.getsize(f'{d}/{f}') for f in names) // 1024
print(len(names), 'files:', size(art), 'KB, for phones', size(f'{art}/lite'), 'KB')
