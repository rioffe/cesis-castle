"""Writes the museum's open books: two printed in Fraktur about 1774, the count's journal in Kurrent, a sheet of music, and the attendant's notebook of August 1984 in Latvian.
   python3 tools/books.py <folder with UnifrakturMaguntia-Book.ttf, 18thCtrKurTxt.ttf and BadScript-Regular.ttf>     writes public/art/museum/books.webp
All three letterings are under the SIL Open Font License: UnifrakturMaguntia (J. Mach Wust), 18th Century Kurrent (Peter Wiegel), Bad Script (Roman Shchyukin)."""
import json, math, os, re, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W, H = 2048, 1420; rng = np.random.default_rng(1774); PW = W // 2
face = lambda n, px: ImageFont.truetype(f'{src}/{n}', px); FR, KU, BA = 'UnifrakturMaguntia-Book.ttf', '18thCtrKurTxt.ttf', 'BadScript-Regular.ttf'
at = json.load(open(f'{root}/src/pictures.json'))['paper']; pic = Image.open(f'{root}/public/art/museum/pictures.webp').convert('RGB'); PAPER = pic.crop((int(at[0] * pic.width), int(at[3] * pic.height), int(at[1] * pic.width), int(at[2] * pic.height)))
def field(w, h, n, s): r = np.random.default_rng(s); return np.asarray(Image.fromarray((r.random((h // n + 3, w // n + 3)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255
long_s = lambda t: re.sub(r's(?=[a-zäöüßſ])', 'ſ', t).replace('|', '') # the long s, but the round one where a word or its part (|) ends
def justify(d, text, x, y, w, f, lead, col=255, indent=0, end=9999, drop=0, droph=0):
    """Sets a paragraph; returns where the next would start."""
    words = text.split(); line = []; first = True; k = 0
    def out(line, last):
        nonlocal y, first, k; a = x + (indent if first and not drop else 0) + (drop if k < droph else 0); room = x + w - a; tw = sum(f.getlength(q) for q in line); gap = f.getlength(' ') if last else (room - tw) / max(1, len(line) - 1)
        for q in line: d.text((a, y + rng.normal() * .5), q, font=f, fill=col - int(rng.random() * 45), anchor='ls'); a += f.getlength(q) + gap
        y += lead; first = False; k += 1
    for q in words:
        room = w - (indent if first and not drop else 0) - (drop if k < droph else 0)
        if line and f.getlength(' '.join(line + [q])) > room:
            out(line, False); line = [q]
            if y > end: return y
        else: line.append(q)
    out(line, True); return y
def spread(ink, seed, tint=(1, 1, 1), ghost=.05, col=(46, 32, 22), old=1.0, base=None):
    a = np.asarray((base or PAPER).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255; m = a.mean((0, 1)); a = (a * .97 if base else (m + (a - m) * .55 * old) * 1.12) * np.array(tint); k = np.asarray(ink.filter(ImageFilter.GaussianBlur(.7))).astype(np.float32) / 255; back = np.asarray(ink.transpose(Image.FLIP_LEFT_RIGHT).filter(ImageFilter.GaussianBlur(4))).astype(np.float32) / 255
    k = k * (.80 + .3 * field(W, H, 60, seed)); a = a * (1 - ghost * back)[..., None] * (1 - .12 * old * np.clip(field(W, H, 190, seed + 1) - .5, 0, 1))[..., None]; spots = np.clip(field(W, H, 9, seed + 2) * field(W, H, 200, seed + 3) - .70, 0, 1) * old * 1.4; a = a * (1 - spots[..., None] * [.4, .8, 1.2])
    x = np.abs(np.arange(W) - PW)[None, :, None] / PW; y = np.minimum(np.arange(H), H - np.arange(H))[:, None, None] / H; a = a * (1 - .42 * np.exp(-x / .045)) * (1 - .10 * old * np.exp(-(1 - x) / .03)) * (1 - .10 * old * np.exp(-y / .02)); k = np.clip(k, 0, 1)[..., None]; return Image.fromarray(((a * (1 - k) + np.array(col) / 255 * k).clip(0, 1) * 255).astype('uint8'))
def rule(d, x, y, w): d.line([(x, y), (x + w, y)], fill=230, width=3); d.line([(x, y + 7), (x + w, y + 7)], fill=200, width=1)
def flourish(d, x, y, s): # a printer's flower, turned and mirrored
    for g in (1, -1):
        for j in range(3): p = [(x + g * s * (t * 1.6 + j * .5) * math.cos(t * 1.3), y - s * .34 * math.sin(t * 3.1 + j)) for t in np.linspace(0, 1.9, 26)]; d.line(p, fill=235, width=4 - j)
        d.ellipse([x + g * s * .9 - 7, y - 7, x + g * s * .9 + 7, y + 7], fill=235)
    d.polygon([(x, y - s * .3), (x + s * .18, y), (x, y + s * .3), (x - s * .18, y)], fill=240)
def band(d, x, y, w, h): # a woodcut headpiece
    d.rectangle([x, y, x + w, y + h], outline=240, width=4)
    for i in range(int(w // 46)): cx = x + 26 + i * 46; d.arc([cx - 20, y + 10, cx + 20, y + h - 10], 180 * (i % 2), 180 * (i % 2) + 250, fill=240, width=5); d.ellipse([cx - 6, y + h / 2 - 6, cx + 6, y + h / 2 + 6], fill=240); [d.line([(cx, y + h / 2), (cx + 17 * math.cos(a), y + h / 2 + (h / 2 - 10) * math.sin(a))], fill=220, width=3) for a in np.arange(.4, 6.6, 1.05)]
center = lambda d, t, y, px, x=PW // 2, f=FR: d.text((x, y), long_s(t), font=face(f, px), fill=245, anchor='ms')
WENDEN = 'Diese kleine Stadt liegt nicht weit von der Treyder-Aa, auf einem erhabenen und angenehmen Orte, zwölf Meilen von Riga. Vor Alters war sie der Sitz der Heer|meister, und das feste Schloß ward für eines der vor|nehmsten im ganzen Lande gehalten. Jetzt stehen davon nur noch die Mauern und etliche runde Thürme, deren Dicke jeder|mann in Verwunderung setzet.'
W2 = 'Als im Jahr 1577 der Zar Iwan Wasiljewitsch die Stadt belagerte, haben sich die Ein|geschlossenen lieber mit Pulver in die Luft sprengen als ergeben wollen. Seit solcher Zeit ist ein Theil des Schlosses niemals wieder erbauet worden.'
W3 = 'Der gemeine Mann erzählet noch allerley von einem schwarzen Hunde, welcher des Nachts bey dem Thurme sitzen und etwas bewachen soll. Wir lassen solches an seinen Ort gestellet seyn.'
def printed():
    i = Image.new('L', (W, H)); d = ImageDraw.Draw(i); x0, w = 120, 760; center(d, 'Nachrichten', 210, 128); center(d, 'von den alten Schlössern', 300, 62); center(d, 'in', 366, 44); center(d, 'Lief- und Ehst|land,', 466, 92); center(d, 'nebst einer kurzen Beschreibung', 552, 44); center(d, 'der Städte, Flecken und Alterthümer.', 612, 44); rule(d, 200, 660, PW - 400); center(d, 'Gesammelt von einem Liebhaber', 734, 46); center(d, 'der vaterländischen Geschichte.', 794, 46); flourish(d, PW // 2, 930, 120); center(d, 'Erster Theil.', 1060, 56); rule(d, 160, 1110, PW - 320); center(d, 'Riga, 1774.', 1196, 70)
    X = PW + 110; f = face(FR, 43); d.text((X, 120), '86', font=f, fill=235, anchor='ls'); center(d, 'Von der Stadt Wenden.', 120, 40, PW + PW // 2); rule(d, X, 140, w + 20); band(d, X, 172, w + 20, 84); center(d, 'Das vierte Capitel.', 326, 58, PW + PW // 2); d.text((X, 470), 'D', font=face(FR, 190), fill=250, anchor='ls'); y = justify(d, long_s(WENDEN[1:]), X, 392, w + 20, f, 53, drop=172, droph=2); y = justify(d, long_s(W2), X, y, w + 20, f, 53, indent=44); y = justify(d, long_s(W3), X, y, w + 20, f, 53, indent=44, end=1300); d.text((X + w + 20, 1352), 'bewachen', font=f, fill=235, anchor='rs'); return spread(i, 1)
A = 'Die Dächer in hiesigen Gegenden werden mehren|theils mit Stroh oder mit Schindeln gedecket; auf den Höfen aber nimmt man Ziegel, welche im Lande selbst gebrannt werden. Es ist rathsam, solche vor dem Winter fleißig nach|sehen zu lassen.'
A2 = 'Von den Oefen. Ein guter Ofen aus glasurten Kacheln hält die Wärme bis an den andern Morgen, und verzehret weniger Holz als ein Camin. Man setze ihn in die Ecke des Zimmers, und lasse ihn wohl aus|trocknen, ehe man zum ersten Male stark heizet.'
A3 = 'Von den Bienen. Im Monath May besichtige man die Stöcke bey stillem Wetter. Wo das Volk schwach ist, da gebe man ihm Honig mit warmem Wasser, und halte die Mäuse ab.'
A4 = 'Von dem Obste. Aepfel und Birnen, die man lange auf|heben will, müssen bey trockenem Wetter mit der Hand abgenommen und auf Stroh geleget werden, so daß keine Frucht die andere berühret.'
A5 = 'Ein sorgfältiger Haus|vater gehet des Abends selbst noch einmal durch alle Gebäude, siehet nach Feuer und Licht, und schließet die Thüren. So schläft er ruhig, und das Gesinde lernet Ordnung.'
A6 = 'Von den Pferden. Man gebe ihnen reines Wasser, trockene Streu und gutes Heu. Ein Pferd, das warm nach Hause kommt, soll nicht sogleich getränket, sondern erst eine Weile langsam herum|geführet werden.'
A7 = 'Von den Hunden. Ein wachsamer Hund ist dem Hofe mehr werth als zwey Schlösser. Man halte ihn nicht immer an der Kette, füttere ihn selbst, und lüge ihn nicht an; denn er vergisset es nicht.'
def manual():
    i = Image.new('L', (W, H)); d = ImageDraw.Draw(i); f = face(FR, 42); w = 780
    for X, n, head, ps in ((110, '212', 'Der sorgfältige Haus|vater.', (A, A2, A4)), (PW + 110, '213', 'Vier|zehntes Haupt|stück.', (A3, A5, A6, A7))):
        center(d, head, 124, 40, X + w // 2 + 4); d.text((X if X < PW else X + w, 124), n, font=f, fill=235, anchor='ls' if X < PW else 'rs'); rule(d, X, 146, w); y = 226
        for p in ps:
            y = justify(d, long_s(p), X, y, w, f, 52, indent=46, end=1290) + 14
            if y > 1290: break
        if X < PW and y < 1200: flourish(d, X + w // 2, y + 60, 90)
    return spread(i, 11, (1, .985, .95))
def journal():
    i = Image.new('L', (W, H)); d = ImageDraw.Draw(i); L = ['Wenden, den 3ten Martii 1778.', 'Heute Vormittag bin ich mit dem Verwalter', 'um das alte Schloß gegangen. Der Schnee', 'liegt noch hoch im Graben, und das Eis auf', 'der Aa will nicht brechen. Im grossen Thurme', 'fehlet ein Theil der Treppe; ich habe befohlen,', 'daß niemand mehr hinauf gehen soll.', '', 'Den 5ten. Den Bau|meister wegen der Dächer', 'gesprochen. Er verlanget 140 Rubel, welches', 'mir zu viel dünket.']
    R = ['Den 9ten Martii.', 'Der alte Gärtner erzählte mir abermals von', 'dem schwarzen Hunde, der des Nachts bey', 'dem Thurme sitzet. Ich habe gelachet, aber', 'des Abends doch vom Fenster hinaus gesehen.', '', 'Es sass dort ein Hund.', '', 'Den 10ten. Kalter Wind, klarer Himmel.', 'Nach Riga geschrieben, wegen der Bücher,', 'des Papiers und eines neuen Schlosses', 'für diesen Tisch.']
    for X, T in ((110, L), (PW + 100, R)):
        y = 190; tilt = -.006
        for j, t in enumerate(T):
            x = X + (50 if j and T[j - 1] == '' else 0) + rng.normal() * 5; f = face(KU, 50 if j else 56)
            for q in t.replace('|', '').split(): d.text((x, y + (x - X) * tilt + rng.normal() * 1.6), q, font=f, fill=int(215 + 40 * rng.random()), anchor='ls', stroke_width=1, stroke_fill=120); x += f.getlength(q) + f.getlength(' ') * (.75 + .2 * rng.random())
            y += 90
        d.line([(X + 10, y - 40 + 5 * math.sin(t * 3)) if False else (X + 10 + t * 260, y - 30 + 16 * math.sin(t * 9) * (1 - t)) for t in np.linspace(0, 1, 40)], fill=210, width=3)
    d.ellipse([1720, 1240, 1748, 1266], fill=240); d.ellipse([1756, 1262, 1764, 1270], fill=230); return spread(i, 21, (1.02, 1, .96), .10, (46, 28, 14)) # iron gall ink has gone brown, and there is a blot
def score():
    i = Image.new('L', (W, H)); d = ImageDraw.Draw(i); center(d, 'Menuet', 150, 88)
    for X in (100, PW + 90):
        for s in range(5 if X > PW else 4):
            y0 = (130 if X > PW else 250) + s * 236
            for st in (0, 104): [d.line([(X, y0 + st + k * 13), (X + 830, y0 + st + k * 13)], fill=205, width=2) for k in range(5)]
            d.line([(X, y0), (X, y0 + 156)], fill=250, width=6); d.arc([X - 26, y0 - 4, X + 6, y0 + 160], 90, 270, fill=245, width=6); d.arc([X + 18, y0 - 14, X + 46, y0 + 34], 60, 420, fill=245, width=4); d.line([(X + 34, y0 - 24), (X + 30, y0 + 74)], fill=245, width=4); d.arc([X + 16, y0 + 106, X + 46, y0 + 140], 180, 420, fill=245, width=5); p = 5
            for b in range(4):
                a = X + 80 + b * 188; [d.line([(a + 184, y0 + st), (a + 184, y0 + st + 52)], fill=245, width=3) for st in (0, 104)]; run = rng.random() < .55; n = 6 if run else 3; pts = []
                for q in range(n): p = int(np.clip(p + rng.integers(-2, 3), 0, 9)); pts.append((a + 14 + q * 166 / n, y0 + 58 - p * 6.5))
                for q, (x, y) in enumerate(pts): d.ellipse([x - 9, y - 6, x + 9, y + 6], fill=250); d.line([(x + 8, y), (x + 8, y - 44)], fill=245, width=3)
                if run: [d.line([(pts[q][0] + 7, pts[q][1] - 43), (pts[q + 1][0] + 9, pts[q + 1][1] - 43)], fill=250, width=8) for q in range(0, n, 2)]
                x, y = a + 14, y0 + 104 + 13 * rng.integers(0, 5); d.ellipse([x - 9, y - 6, x + 9, y + 6], outline=250, width=4); d.line([(x - 8, y), (x - 8, y + 40)], fill=245, width=3); d.ellipse([x + 16, y - 3, x + 22, y + 3], fill=250)
    return spread(i, 31, (1, .985, .94))
def notes():
    base = Image.new('RGB', (W, H), (238, 236, 224)); b = ImageDraw.Draw(base)
    for y in range(150, H - 40, 62): b.line([(20, y), (W - 20, y)], fill=(168, 188, 212), width=2)
    for x in (150, PW + 130): b.line([(x, 0), (x, H)], fill=(222, 150, 150), width=2)
    i = Image.new('L', (W, H)); d = ImageDraw.Draw(i)
    L = ['Svētdiena, 26. augusts', 'Biļetes: pieaugušie 31, bērni 18', 'Ekskursija no Valmieras plkst. 11', 'Lietus. Tornī atkal pil no griestiem!', 'Pulkstenis steidzas par 5 minūtēm', 'Filca čības izmazgāt!!', '', 'Pirmdiena, 27. augusts', 'Biļetes: pieaugušie 9, bērni 6', 'Zvanīt jumiķim (pēc 14)', 'Nopirkt: spuldzes, ziepes, maizi, pienu', '', 'Puika prasīja par melno suni.', 'Teicu, ka tā ir tikai teika.']
    R = ['Otrdiena, 28. augusts', 'Biļetes: pieaugušie 12, bērni 3', 'Porcelānu slaucīt TIKAI ar otu!', 'Krāsns: neviens neko nemet iekšā!', '', 'Atrasts: 1 cimds, 1 lietussargs,', '1 žurnāls „Bērnība”', '', 'Trīs bērni jau atkal pie grāfa', 'portreta. Pieskatīt!', '', 'Dārzā naktī rēja suns. Mums taču', 'suņa nav.', '', 'Nopirkt: tēju, cukuru']
    for X, T in ((176, L), (PW + 156, R)):
        for j, t in enumerate(T):
            x = X + rng.normal() * 5; y = 206 + j * 62 + 6; f = face(BA, 47 if j and t[:4] not in ('Pirm',) else 52); x0 = x
            for q in t.split():
                for c in q: d.text((x, y - 8 + rng.normal() * 1.3 + (x - X) * -.004), c, font=f, fill=int(200 + 55 * rng.random()), anchor='ls', stroke_width=1 if rng.random() < .55 else 0, stroke_fill=150); x += f.getlength(c)
                x += f.getlength(' ') * (.95 + .3 * rng.random())
            if j == 0 or t.startswith('Pirm') or 'čības' in t: d.line([(x0, y + 6), ((x0 + x) / 2, y + 9), (x - 8, y + 4)], fill=215, width=3)
            if t.startswith('Nopirkt: spul'): d.line([(x0 + 190, y - 18), (x0 + 380, y - 24)], fill=220, width=3)
    d.arc([1800, 1180, 1930, 1310], 0, 330, fill=60, width=5); return spread(i, 41, (1, 1, 1), .06, (28, 44, 128), .12, base) # blue ballpoint, pressed hard
SPREADS = dict(print=printed, manual=manual, journal=journal, score=score, notes=notes); sheet = Image.new('RGB', (2048, 2136), (214, 200, 170))
for n, (k, f) in enumerate(SPREADS.items()): im = f(); im.save(f'{sys.argv[2]}/{k}.png') if len(sys.argv) > 2 else None; sheet.paste(im.resize((1020, 708), Image.LANCZOS), (2 + n % 2 * 1024, 2 + n // 2 * 712))
f = f'{root}/public/art/museum/books.webp'; sheet.save(f, quality=86, method=6); print(os.path.getsize(f) // 1024, 'KB')
