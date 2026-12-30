"""Lays the two portraits of the count's study side by side on a sheet: the count as a young man, and the black dog. Both are made from tools/paintings.json (FLUX 3 Image Klein, run at home).
   python3 tools/portraits.py <folder with young.png and hound.png>     writes public/art/museum/portraits.webp; PORTRAITS in src/museumArt.ts says what is where"""
import os, sys
from PIL import Image
W, H = 1900, 1318; sheet = Image.new('RGB', (W, H), '#241c14'); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/art/museum/portraits.webp')
for n, x, h in (('young', 4, 1310), ('hound', 954, 1178)): # without the worn edges, and a little lighter: it hangs in a dim room
    im = Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB'); m = .04; im = im.resize((942, h), Image.LANCZOS, box=(im.width * m, im.height * m, im.width * (1 - m), im.height * (1 - m))); g = .74 if n == 'hound' else .9; im = im.point([round(255 * (i / 255) ** g) for i in range(256)] * 3); sheet.paste(im.resize((950, h + 8)), (x - 4, 0)); sheet.paste(im, (x, 4))
sheet.save(out, quality=88, method=6); print(os.path.getsize(out) // 1024, 'KB')
