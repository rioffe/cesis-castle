"""Fetches the scanned furniture of the museum (Poly Haven, CC0) and packs its pictures.
   python3 tools/furniture.py <download folder>      then: node tools/furniture.mjs <download folder>
Every material becomes one square: colour; normal x, normal y, roughness; metal (for leaves: where the leaf is)."""
import json, os, subprocess, sys, concurrent.futures as cf
import numpy as np
from PIL import Image
raw = os.path.abspath(sys.argv[1]); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/art/museum'); os.makedirs(out, exist_ok=True); N = 512
THINGS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'furniture.json')))
def curl(u, to):
    if not os.path.exists(to): os.makedirs(os.path.dirname(to), exist_ok=True); subprocess.run(['curl', '-sf', '--retry', '2', '-m', '90', '-o', to, u], check=True)
def fetch(l):
    p = f'{raw}/{l}/files.json'; curl(f'https://api.polyhaven.com/files/{l}', p); g = json.load(open(p))['gltf']['1k']['gltf']
    curl(g['url'], f'{raw}/{l}/{l}.gltf'); [curl(v['url'], f'{raw}/{l}/{k}') for k, v in g['include'].items() if '..' not in k and not k.startswith('/')]; return l
def pictures(l, name):
    d = json.load(open(f'{raw}/{l}/{l}.gltf')); m = next(m for m in d['materials'] if m['name'] == name); p = m.get('pbrMetallicRoughness', {})
    def pic(t, mode='RGB'): return None if t is None else np.asarray(Image.open(f"{raw}/{l}/{d['images'][d['textures'][t['index']]['source']]['uri']}").convert(mode).resize((N, N), Image.LANCZOS)).astype(np.float32)
    masked = m.get('alphaMode') == 'MASK'; c = pic(p.get('baseColorTexture'), 'RGBA' if masked else 'RGB'); n = pic(m.get('normalTexture')); a = pic(p.get('metallicRoughnessTexture')); o = pic(m.get('occlusionTexture'))
    c = np.full((N, N, 3), 200.) if c is None else c; n = np.full((N, N, 3), 128.) if n is None else n; a = np.full((N, N, 3), [255., 255 * p.get('roughnessFactor', .6), 255 * p.get('metallicFactor', 0)]) if a is None else a
    metal = c[..., 3] if masked else a[..., 2]; c = c[..., :3] * (1 if o is None else .5 + .5 * o[..., :1] / 255)
    return c, np.dstack([n[..., 0], n[..., 1], a[..., 1]]), metal
if __name__ == '__main__':
    with cf.ThreadPoolExecutor(8) as e: list(e.map(fetch, sorted({t['from'] for t in THINGS['things'].values()})))
    all_ = [pictures(*q) for q in THINGS['skins']]; C = 6; R = -(-len(all_) // C)
    def row(i):
        first = all_[0][i]; sheet = np.zeros((R * N, C * N) + first.shape[2:], np.uint8)
        for k, q in enumerate(all_): y, x = divmod(k, C); sheet[y * N:y * N + N, x * N:x * N + N] = np.clip(q[i], 0, 255)
        return Image.fromarray(sheet)
    for i, (f, q) in enumerate([('things-c', 84), ('things-n', 88), ('things-m', 80)]): row(i).save(f'{out}/{f}.webp', quality=q, method=6); print(f, os.path.getsize(f'{out}/{f}.webp') // 1024, 'KB')
