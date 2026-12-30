#!/usr/bin/env python3
"""Brings the people in from Riga Downhill:  python3 tools/people.py ../go_kart

Copies the characters the story casts (made with Humanoit; see public/art/people/LICENSE.txt) and the cloth pictures
(CC0, Poly Haven), and cuts expressions.bin down to the few movements of the face used here."""
import json, shutil, struct, sys
from pathlib import Path

CAST = ['maris', 'juris']  # Ilze, Andris, Vera and the attendant have models of their own: tools/humanoit.mjs
MOVES = ['blinkL', 'blinkR', 'jaw', 'smileL', 'smileR', 'browIn', 'sad']
kart, out = Path(sys.argv[1]) / 'assets', Path(__file__).resolve().parent.parent / 'public/art/people'
out.mkdir(parents=True, exist_ok=True)
for who in CAST: shutil.copy(kart / f'people/{who}.glb', out)
for t in ['denim_fabric_diff', 'denim_fabric_nor', 'hessian_230_nor']: shutil.copy(kart / f'tex/{t}.jpg', out)
shutil.copy(kart / 'people/Unreal-Engine-EULA.txt', out)

b = (kart / 'expressions.bin').read_bytes(); n = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4 + n]); data = b[4 + n:]
body = bytearray()
def keep(ref, width):  # copies one array, returns its new place
    at, count = ref; k = len(body); body.extend(data[at:at + count * width]); body.extend(b'\0' * (-len(body) % 4)); return [k, count]
parts = {}
for name, p in H['parts'].items():
    q = {'pos': keep(p['pos'], 4), 'uv': keep(p['uv'], 4), 'moves': {}}
    for s, (i, d, *t) in p['moves'].items():
        if s in MOVES: q['moves'][s] = [keep(i, 2), keep(d, 2)] + ([keep(t[0], 1)] if t and t[0] else [])
    if 'idx' in p: q.update(idx=keep(p['idx'], 2), nor=keep(p['nor'], 1), col=keep(p['col'], 1))
    parts[name] = q
head = json.dumps({'shapes': MOVES, 'parts': parts}, separators=(',', ':')).encode(); head += b' ' * (-(4 + len(head)) % 4)
(out / 'faces.bin').write_bytes(struct.pack('<I', len(head)) + head + body)
print('people:', sum(f.stat().st_size for f in out.iterdir()) // 1024, 'KB')
