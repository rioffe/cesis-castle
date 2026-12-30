"""Types, prints and stamps the papers on the museum's notice board, August 1984, in Latvian and Russian. What they say is invented; the photographs are of the game itself.
   python3 tools/board.py <folder with castle.jpg, st.png (South Tower), tr3.png (the dig)> <folder with BadScript-Regular.ttf>     writes public/art/museum/board.webp
Where each paper lies on the sheet is also in BOARD in src/museumArt.ts."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
pics, fonts = sys.argv[1:3]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); rng = np.random.default_rng(1984); SYS = '/System/Library/Fonts/Supplemental/'
face = lambda n, px: ImageFont.truetype((fonts + '/BadScript-Regular.ttf') if n == 'hand' else SYS + {'type': 'Courier New Bold.ttf', 'serif': 'Georgia.ttf', 'bold': 'Georgia Bold.ttf'}[n], px)
P, L = (625, 884), (884, 625); SIZE = (2560, 2560); K = 2 # drawn twice as large, then brought down
def noise(w, h, n): return np.asarray(Image.fromarray((rng.random((h // n + 3, w // n + 3)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255
class Sheet:
    def __init__(s, size, tint): s.w, s.h = size[0] * K, size[1] * K; s.i = Image.new('RGB', (s.w, s.h), tint); s.d = ImageDraw.Draw(s.i)
    def type(s, x, y, text, px=24, col=(38, 34, 44), mid=False, red=False):
        """A typewriter: every letter struck a little high or low, dark or faint."""
        f = face('type', px * K); a = (s.w / 2 - f.getlength(text) / 2) if mid else x * K; col = (150, 34, 30) if red else col
        for c in text: t = rng.random() * 46; s.d.text((a, y * K + rng.normal() * .8 * K / 2), c, font=f, fill=tuple(int(q + t) for q in col), anchor='ls'); a += f.getlength(c)
        return s
    def print(s, y, text, px, col=(30, 28, 30), n='bold', x=None):
        f = face(n, px * K); s.d.text((s.w / 2 if x is None else x * K, y * K), text, font=f, fill=col, anchor='ms' if x is None else 'ls'); assert f.getlength(text) < s.w - (20 * K if x is None else (x + 14) * K), text; return s
    def hand(s, x, y, text, px, col=(30, 44, 130), slope=0.0):
        f = face('hand', px * K); a = x * K
        for c in text: s.d.text((a, y * K + rng.normal() * K * .7 - (a - x * K) * slope), c, font=f, fill=col, anchor='ls', stroke_width=1 if rng.random() < .6 else 0, stroke_fill=col); a += f.getlength(c)
        assert a < s.w - 8 * K, text; return s
    def rule(s, y, x=40, col=(40, 38, 40), t=2): s.d.line([(x * K, y * K), (s.w - x * K, y * K)], fill=col, width=t * K); return s
    def photo(s, name, box, x, y, w, h, tone=1.0):
        """A black-and-white print with a white deckle, glued on."""
        m = Image.open(f'{pics}/{name}').convert('L').crop(box); m = ImageOps.autocontrast(ImageOps.fit(m, (w * K, h * K), Image.LANCZOS), 1); a = np.asarray(m).astype(np.float32) / 255; a = np.clip((a - .5) * 1.12 + .5, 0, 1) ** tone * .82 + .07 + (noise(w * K, h * K, 2) - .5) * .09
        s.d.rectangle([(x - 11) * K, (y - 11) * K, (x + w + 14) * K, (y + h + 14) * K], fill=(150, 142, 126)); s.d.rectangle([(x - 12) * K, (y - 12) * K, (x + w + 12) * K, (y + h + 12) * K], fill=(240, 236, 224)); s.i.paste(Image.fromarray((np.dstack([a * 1.0, a * .965, a * .89]) * 255).clip(0, 255).astype('uint8')), (x * K, y * K)); return s
    def stamp(s, x, y, r=62):
        n = r * K * 2 + 20; m = Image.new('L', (n, n)); d = ImageDraw.Draw(m); c = n / 2
        for q, t in ((r, 4), (r - 6, 1), (r * .56, 2)): d.ellipse([c - q * K, c - q * K, c + q * K, c + q * K], outline=255, width=t * K // 2 + 1)
        f = face('bold', int(r * .235 * K)); text = '★ CĒSU VĒSTURES UN MĀKSLAS MUZEJS '; text = text.replace('★', '•')
        for i, ch in enumerate(text): g = Image.new('L', (n, n)); ImageDraw.Draw(g).text((c, c - r * .68 * K), ch, font=f, fill=255, anchor='ms'); m.paste(255, (0, 0), g.rotate(-360 * i / len(text), Image.BICUBIC, center=(c, c)))
        d.text((c, c - r * .04 * K), 'CĒSIS', font=face('bold', int(r * .25 * K)), fill=255, anchor='ms'); d.text((c, c + r * .26 * K), 'ЦЕСИС', font=face('bold', int(r * .22 * K)), fill=255, anchor='ms')
        m = m.rotate(rng.uniform(-22, 22), Image.BICUBIC); a = np.asarray(m).astype(np.float32) * np.clip(.35 + .8 * noise(n, n, 26), 0, .9); s.i.paste((74, 58, 150), (int(x * K - c), int(y * K - c)), Image.fromarray(a.astype('uint8'))); return s
    def sign(s, x, y):
        u = np.linspace(0, 1, 260); a = x + 118 * u + 9 * np.sin(u * 40); b = y - 13 * np.cos(u * 40 + .6) * (1 - u) ** .8 - 26 * np.exp(-((u - .06) / .05) ** 2) - 6 * u; s.d.line([(p * K, q * K) for p, q in zip(a, b)], fill=(34, 48, 130), width=3 * K // 2 + 1, joint='curve'); return s
    def done(s, folds=(), old=.5):
        """Creases, yellowed edges, the odd spot, and the mark round the pin."""
        a = np.asarray(s.i.resize((s.w // K, s.h // K), Image.LANCZOS)).astype(np.float32) / 255; h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)); a = a * (1 - .05 * noise(w, h, 3) - .10 * old * noise(w, h, 150))[..., None]; a = a * (1 - (old * .30 * np.exp(-e / 26))[..., None] * np.array([.35, .6, 1.0]))
        for q in folds: t = y - q * h + 2 * noise(w, h, 80); a = a * (1 - .13 * np.exp(-(t / 1.6) ** 2) + .05 * np.exp(-((t - 4) / 3) ** 2))[..., None]
        spots = np.clip(noise(w, h, 9) * noise(w, h, 160) - .74, 0, 1) * old * 2; a = a * (1 - spots[..., None] * np.array([.4, .8, 1.2])); return Image.fromarray((a.clip(0, 1) * 255).astype('uint8'))
def hours():
    s = Sheet(P, (238, 232, 214)); R = (142, 30, 28); s.print(72, 'CĒSU VĒSTURES UN MĀKSLAS MUZEJS', 26, R).print(106, 'ЦЕСИССКИЙ МУЗЕЙ ИСТОРИИ И ИСКУССТВА', 21, R).rule(126, col=R, t=3).rule(133, col=R, t=1); s.print(190, 'MUZEJA DARBA LAIKS', 34).print(226, 'ЧАСЫ РАБОТЫ МУЗЕЯ', 27)
    for i, (a, b, c) in enumerate((('Pirmdiena', 'Понедельник', '10–18'), ('Otrdiena', 'Вторник', '10–18'), ('Trešdiena', 'Среда', 'SLĒGTS'), ('Ceturtdiena', 'Четверг', '10–18'), ('Piektdiena', 'Пятница', '10–18'), ('Sestdiena', 'Суббота', '10–18'), ('Svētdiena', 'Воскресенье', '10–18'))): y = 286 + i * 45; s.type(46, y, a, 24).type(240, y, b, 24).type(472, y, c, 28 if c[0] == '1' else 26, red=c[0] != '1'); s.d.line([(46 * K, (y + 13) * K), (579 * K, (y + 13) * K)], fill=(170, 160, 140), width=K)
    s.type(472, 286 + 2 * 45 + 0, '', 20); s.print(646, 'IEEJAS MAKSA  •  ВХОДНАЯ ПЛАТА', 25); s.type(46, 694, 'Pieaugušie / Взрослые .. 30 kap.', 24).type(46, 730, 'Bērni / Дети ........... 10 kap.', 24); s.type(46, 786, 'Kase slēdz plkst. 17.30.', 22).type(46, 816, 'Касса закрывается в 17.30.', 22); return s.stamp(520, 806, 58).done((.5,))
def rules(ru):
    s = Sheet(P, (232, 224, 196) if ru else (240, 236, 222)); head = ('ПРАВИЛА', 'для посетителей музея') if ru else ('NOTEIKUMI', 'muzeja apmeklētājiem'); s.print(80, head[0], 42).print(120, head[1], 26, n='serif').rule(142, 150)
    T = [['Верхнюю одежду, сумки и', 'зонты сдавайте в гардероб.'], ['Надевайте войлочные тапочки.', 'По паркету не кататься!'], ['Экспонаты руками не трогать.'], ['За ограждение не заходить.'], ['Дети до 14 лет — только', 'вместе со взрослыми.'], ['Фотографировать со вспышкой', 'не разрешается.'], ['Соблюдайте тишину.'], ['С собаками вход воспрещён.']] if ru else [['Virsdrēbes, somas un', 'lietussargus nododiet garderobē.'], ['Uzvelciet filca čības.', 'Pa parketu neslidināties!'], ['Eksponātus ar rokām neaiztikt.'], ['Aiz norobežojuma neiet.'], ['Bērni līdz 14 gadu vecumam —', 'tikai kopā ar pieaugušajiem.'], ['Fotografēt ar zibspuldzi', 'nav atļauts.'], ['Ievērojiet klusumu.'], ['Ar suņiem ieeja aizliegta.']]
    y = 196
    for i, q in enumerate(T):
        s.type(40, y, f'{i + 1}.', 24)
        for t in q: s.type(92, y, t, 24, red=i == 7 and False); y += 34
        y += 17
    s.type(40, 806, 'Администрация' if ru else 'Administrācija', 24).sign(280, 806); return s.stamp(505, 800, 58).done((.34, .67) if ru else (.5,), .8 if ru else .5)
def dig():
    s = Sheet(P, (236, 230, 210)); s.print(66, 'IZRAKUMI PILSDRUPĀS', 36).print(102, 'РАСКОПКИ В РУИНАХ ЗАМКА', 26).photo('tr3.png', (0, 20, 1180, 720), 62, 136, 500, 290, .9); y = 478
    for t in ('1984. gada vasarā arheologi pēta', 'aizsarggrāvja nogāzi. Atrasti māla', 'trauki, krāsns podiņi un kaltas', 'naglas. Atradumi skatāmi 2. zālē.'): s.type(40, y, t, 24); y += 33
    y += 16
    for t in ('Летом 1984 года археологи изучают', 'склон рва. Найдены глиняная посуда,', 'печные изразцы и кованые гвозди.', 'Находки выставлены в зале № 2.'): s.type(40, y, t, 24); y += 33
    s.print(804, 'Lūdzam izrakumos nekāpt!', 27, (150, 30, 28)).print(840, 'Просим в раскоп не спускаться!', 24, (150, 30, 28)); return s.done((), .5)
def bus():
    s = Sheet(P, (222, 226, 214)); G = (24, 62, 60); s.print(70, 'AUTOBUSI NO CĒSĪM', 36, G).print(106, 'АВТОБУСЫ ИЗ ЦЕСИСА', 27, G).rule(126, col=G, t=3); s.type(40, 172, 'Rīga / Рига', 25); 
    for i, t in enumerate(('6.10   7.45   9.20   11.00', '13.15  15.40  17.30  19.50')): s.type(64, 212 + i * 36, t, 25)
    s.type(40, 306, 'Valmiera / Валмиера', 25).type(64, 346, '7.05   10.30  14.20  18.15', 25).type(40, 404, 'Sigulda / Сигулда', 25).type(64, 444, '8.15   12.40  16.55', 25).type(40, 502, 'Līgatne / Лигатне', 25).type(64, 542, '9.00   15.10  18.40*', 25).rule(574, col=G, t=1); s.type(40, 616, '* tikai darbdienās', 23).type(40, 648, '  только по рабочим дням', 23); s.type(40, 706, 'Pietura: autoosta, 10 min. kājām.', 23).type(40, 740, 'Автостанция: 10 минут пешком.', 23)
    s.d.line([(268 * K, 207 * K), (340 * K, 200 * K)], fill=(30, 44, 130), width=3 * K); return s.hand(60, 812, '9.20 vairs neiet!  9.20 отменён', 32, slope=.03).done((.5,), .6)
def tour():
    s = Sheet(L, (240, 234, 216)); R = (142, 30, 28); s.photo('castle.jpg', (330, 120, 1560, 800), 44, 48, 440, 300, .95); s.print(96, 'EKSKURSIJAS', 38, R, x=520).print(136, 'PILSDRUPĀS', 38, R, x=520).print(188, 'ЭКСКУРСИИ', 32, x=520).print(224, 'ПО РУИНАМ', 32, x=520); s.type(520, 280, 'Sestdienās un', 24).type(520, 312, 'svētdienās', 24).type(520, 344, 'plkst. 11 un 15', 24)
    s.type(520, 392, 'По субботам и', 24).type(520, 424, 'воскресеньям', 24).type(520, 456, 'в 11 и 15 часов', 24); s.type(44, 420, 'Pulcēšanās pie kases.', 25).type(44, 456, 'Сбор у кассы.', 25).rule(486, 44, t=1); s.type(44, 530, 'Grupas lūdzam pieteikt iepriekš pie dežurantes.', 25).type(44, 568, 'Группы просим записывать заранее у дежурной.', 25); return s.done((), .5)
def tower():
    s = Sheet(L, (238, 226, 190)); R = (158, 26, 24); s.d.rectangle([14 * K, 14 * K, s.w - 14 * K, s.h - 14 * K], outline=R, width=7 * K); s.photo('st.png', (470, 60, 860, 590), 592, 62, 236, 330, .9); s.print(116, 'UZMANĪBU!', 58, R, x=48).print(176, 'ВНИМАНИЕ!', 50, R, x=48); s.type(48, 236, 'Dienvidu tornis slēgts.', 27).type(48, 274, 'Kāpņu nav, akmeņi krīt.', 27).type(48, 312, 'Tuvoties bīstami!', 27)
    s.type(48, 372, 'Южная башня закрыта.', 27).type(48, 410, 'Лестницы нет, камни', 27).type(48, 448, 'падают. Подходить', 27).type(48, 486, 'опасно!', 27); s.type(48, 560, 'Muzeja administrācija', 24).sign(420, 560); return s.stamp(700, 500, 66).done((), .7)
def note():
    s = Sheet((560, 330), (236, 240, 240))
    for y in range(20, 330, 24): s.d.line([(0, y * K), (s.w, y * K)], fill=(176, 198, 220), width=K)
    for x in range(12, 560, 24): s.d.line([(x * K, 0), (x * K, s.h)], fill=(176, 198, 220), width=K)
    return s.hand(34, 92, 'Lūdzu nebarot melno suni!', 40, slope=.02).hand(34, 142, 'Muzejam suņa NAV.', 40, slope=.02).hand(34, 214, 'Просьба не кормить', 38, slope=.02).hand(34, 256, 'чёрную собаку! У музея', 38, slope=.02).hand(34, 298, 'собаки НЕТ.', 38, slope=.02).done((), .3)
sheet = Image.new('RGB', SIZE, (190, 180, 155))
AT = dict(hours=(0, 0), rules=(640, 0), pravila=(1280, 0), dig=(1920, 0), bus=(0, 900), tour=(640, 900), tower=(1540, 900), note=(1920, 1540)); MADE = dict(hours=hours(), rules=rules(False), pravila=rules(True), dig=dig(), bus=bus(), tour=tour(), tower=tower(), note=note())
for k, (x, y) in AT.items(): sheet.paste(MADE[k], (x, y))
# The board: green baize, darker under each paper. Middles and turns are those of NOTICES in src/museum.ts
FW, FH = 1212, 780; X0, Y0 = 640, 1700; PX = FW / 1.12; a = np.array([70, 88, 62], np.float32) / 255 * (.80 + .22 * noise(FW, FH, 2) + .16 * noise(FW, FH, 90))[..., None]; sh = Image.new('L', (FW, FH)); d = ImageDraw.Draw(sh)
for x, y, w, h in ((-.435, .172, .2, .283), (-.212, .176, .2, .283), (.012, .17, .2, .283), (.31, .19, .29, .205), (-.39, -.17, .29, .205), (-.105, -.178, .2, .283), (.128, -.172, .2, .283), (.39, -.12, .185, .109)): d.rectangle([(x + .56 - w / 2) * PX + 3, (.36 - y - h / 2) * PX + 5, (x + .56 + w / 2) * PX + 7, (.36 - y + h / 2) * PX + 12], fill=190)
a = a * (1 - np.asarray(sh.filter(ImageFilter.GaussianBlur(6))).astype(np.float32)[..., None] / 255 * .75)
for x, y in rng.random((34, 2)): i, j = int(y * (FH - 6)) + 2, int(x * (FW - 6)) + 2; a[i:i + 2, j:j + 2] *= .35 # old pin holes
sheet.paste(Image.fromarray((a.clip(0, 1) * 255).astype('uint8')), (X0, Y0)); out = f'{root}/public/art/museum/board.webp'; sheet.save(out, quality=86, method=6); print(os.path.getsize(out) // 1024, 'KB')
if len(sys.argv) > 3: sheet.save(sys.argv[3])
