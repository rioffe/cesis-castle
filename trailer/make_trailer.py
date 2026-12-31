#!/usr/bin/env python3
"""Make the trailer of The Black Dog of Cēsis, of any size and length, straight from the game.

    python3 make_trailer.py                                      # 1920x1080, 96 s, English
    python3 make_trailer.py --cut long --lang lv                 # 139 s, with the church and the museum, in Latvian
    python3 make_trailer.py --cut long --size 5160x2160 --best --progress   # a widescreen master
    python3 make_trailer.py --size 1080x1920 --duration 60       # upright, for phones, a minute
    python3 make_trailer.py --stills                             # just look at the shots first
    python3 make_trailer.py ... --reuse                          # go on after a stop, or change only the words

See SCRIPT.md for the shots, the words and the music.
"""
import argparse, json, math, os, re, shutil, subprocess, sys, threading, time
from typing import NoReturn

HERE = os.path.dirname(os.path.abspath(__file__))
BAR = 2.4            # a bar of the music, seconds: 100 beats a minute. Every shot is so many whole bars
MAX_DRAWN = 7680 * 4320   # the most pixels Chrome grants a WebGL drawing buffer (an 8K frame)
# Which shots leave first when there is not room for all: the long cut's own, then the others. The castle, the title and the last always stay.
DROP = ['18e-armour', '18c-china', '18g-library', '18b-salon', '18h-study', '18d-siege', '18i-hound', '18a-hall', '18f-model', '02a-rose', '02b-over',
        '04-courtyard', '19-keeper', '03-hall', '15-south', '20-care', '08-court', '11-ilze', '16-crawl', '17-letter', '09-stars', '13-foot', '12-stair',
        '02-friends', '14-run', '05-sticks', '18-rain', '10-window', '07-whole', '21-night', '22-passage', '06-knights', '24-hound', '23-eyes']
TITLE, TITLE_UP = '25-title', 6.65   # the shot with the title, and how far into it (s) the title is fully up, a little before it fades


class Help(argparse.ArgumentDefaultsHelpFormatter):
    """Every option with its default, unless it has none to show."""
    def _get_help_string(self, action):
        return action.help if action.default in (None, False) else super()._get_help_string(action)


def die(msg) -> NoReturn:
    sys.exit('make_trailer: ' + msg)


def rate_tag(fps):
    """The frame rate as it goes in a film's name: nothing at 30, '-60fps' at 60."""
    return '' if fps == 30 else f'-{fps}fps'


def read_shots():
    """The shots as film/shots.js has them: [(name, bars, bar it starts at in the short cut or None, in the long cut)]."""
    src = open(os.path.join(HERE, 'film', 'shots.js'), encoding='utf-8').read()
    extra = {k: (int(at), int(n)) for k, at, n in re.findall(r"\{ id: '(\w+)', at: (\d+), n: (\d+) \}", src)}
    later = lambda b: b + sum(n for at, n in extra.values() if b >= at)
    shots = [(name, int(b) - int(a), int(a), later(int(a))) for name, a, b in re.findall(r"^shot\('([\w-]+)', (\d+), (\d+),", src, re.M)]
    for part, name, a, n in re.findall(r"^more\('(\w+)', '([\w-]+)', (\d+), (\d+),", src, re.M):
        at = extra[part][0]
        shots.append((name, int(n), None, at + sum(m for b, m in extra.values() if b < at) + int(a)))
    return sorted(shots, key=lambda s: s[3])


def plan_edit(fps, cut='', duration=None, only=None):
    """Which shots, where each starts in the film ('start') and in the cut it is taken from ('from'); that cut; the length; what was left out."""
    shots, dropped = read_shots(), []
    if only:
        find = lambda n: [s[0] for s in shots if n == s[0]] or [s[0] for s in shots if n in s[0].split('-', 1)]
        bad = [n for n in only if not find(n)]
        if bad:
            die(f"no shot called {', '.join(bad)} (the shots: {', '.join(s[0] for s in shots)})")
        want = {q for n in only for q in find(n)}
        shots = [s for s in shots if s[0] in want]
    elif duration is None:
        shots = [s for s in shots if cut == 'long' or s[2] is not None]
    else:
        room, size = math.floor(duration / BAR + 1e-6), lambda: sum(s[1] for s in shots)
        for name in DROP:
            if size() <= room:
                break
            dropped.append(next(s for s in shots if s[0] == name))
            shots = [s for s in shots if s[0] != name]
        for s in reversed(dropped[:]):   # (what was left out for a longer one's sake, and fits after all)
            if size() + s[1] <= room:
                shots.append(s); dropped.remove(s)
        shots.sort(key=lambda s: s[3]); dropped.sort(key=lambda s: s[3])
    base = '' if all(s[2] is not None for s in shots) else 'long'
    plan, f = [], 0
    for name, bars, short, long in shots:
        a = (short if base == '' else long) - 1
        frames = round((a + bars) * BAR * fps) - round(a * BAR * fps)
        plan.append({'name': name, 'bars': bars, 'from': round(a * BAR, 6), 'frames': frames, 'first': f, 'start': f / fps, 'dur': frames / fps})
        f += frames
    return plan, base, f / fps, [s[0] for s in dropped]


def poster_args(ap):
    ap.add_argument('--poster', type=float, metavar='SECONDS', help="the frame put first, before the film, for the players and sites "
                    "that show a video's first frame (the film's own is black) (default: the title fully up, a little before it fades)")
    ap.add_argument('--no-poster', action='store_true', help='no poster frame: the film starts from black')


def choose_poster(a, plan, total, fps):
    """The number of the film's frame that goes first: --poster's, or else the title's; None with --no-poster, or when the title is not in the film."""
    if a.no_poster:
        return None
    if a.poster is None:
        s = next((s for s in plan if s['name'] == TITLE), None)
        return s and s['first'] + round(TITLE_UP * fps)
    k = round(a.poster * fps)
    if not 0 <= k < round(total * fps):
        die(f'--poster {a.poster:g}: not in the film (0 to {total:.1f} s)')
    return k


def frames_of(clip):
    """How many frames a clip has; 0 when there is none, or it is broken."""
    if not os.path.exists(clip):
        return 0
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', clip], capture_output=True, text=True)
    return int(r.stdout.strip() or 0) if r.returncode == 0 and r.stdout.strip().isdigit() else 0


def node(cmd, work):
    if subprocess.run(['node', os.path.join(HERE, 'make.mjs'), cmd, work], cwd=os.path.dirname(HERE)).returncode:
        die(f'make.mjs {cmd} failed')


def contact_sheets(work, plan):
    """The stills tiled four shots to a sheet, first / middle / last frame across."""
    st = os.path.join(work, 'stills')
    for g in range(0, len(plan), 4):
        rows = [(i, s['name']) for i, s in enumerate(plan[g:g + 4], g)]
        ins, filt = [], []
        for r, (i, n) in enumerate(rows):
            for c in 'abc':
                ins += ['-i', os.path.join(st, f'{i:02d}-{n}-{c}.jpg')]
            filt.append(''.join(f'[{3 * r + k}:v]scale=640:-2[{c}{r}];' for k, c in enumerate('abc')) + f'[a{r}][b{r}][c{r}]hstack=3[r{r}]')
        filt.append(''.join(f'[r{r}]' for r in range(len(rows))) + (f'vstack={len(rows)}[o]' if len(rows) > 1 else 'null[o]'))
        out = os.path.join(st, f'sheet-{g // 4 + 1}.jpg')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *ins, '-filter_complex', ';'.join(filt), '-map', '[o]', '-frames:v', '1', '-q:v', '3', out], check=True)
        print('  ' + out)


def make_sound(work, base, plan, whole, ambient, only_music=False):
    """The soundtrack: of the whole cut, or its bars that go with the shots there are. Made again only when something it comes from has changed."""
    tag = ('-long' if base else '') + ('' if ambient == 1 else f'-ambient{ambient:g}')
    out, script = os.path.join(work, ('music' if only_music else 'sound') + tag + '.wav'), os.path.join(HERE, 'sound.py')
    env = {**os.environ, 'TRAILER_WORK': work, 'AMBIENT': f'{ambient:g}'}
    if not os.path.exists(out) or any(os.path.getmtime(out) < os.path.getmtime(f) for f in (script, os.path.join(HERE, 'SCRIPT.md'))):
        subprocess.run([sys.executable, script, *([base] if base else [])], check=True, env=env)
    if whole or only_music:
        return out
    part = os.path.join(work, 'sound-part.wav')
    subprocess.run([sys.executable, script, 'splice', out, part, *(f"{s['from']:.6f}:{s['dur']:.6f}" for s in plan)], check=True, env=env)
    return part


def assemble(work, plan, clips, words, sound, total, w, h, fps, crf, out, best, codec, poster):
    """The clips one after another, the words over them, the sound under them. The poster, if any, is one frame before the film, and the
    sound starts a frame later with it."""
    lst = os.path.join(work, 'clips.txt')
    with open(lst, 'w', encoding='utf-8') as f:
        f.writelines("file '{}'\n".format(os.path.join(clips, s['name'] + '.mp4').replace("'", "'\\''")) for s in plan)
    over = f'scale=out_color_matrix=bt709:out_range=tv,format=yuva444p[c];[0:v]setsar=1[b];[b][c]overlay=format=yuv444'
    pix, end = 'yuv420p10le' if codec == 'hevc' else 'yuv420p', total
    args = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-stats', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-i', words]
    if poster is None:
        g = [f'[1:v]{over},format={pix}[vout]']
    else:
        s = next(s for s in reversed(plan) if s['first'] <= poster)
        still = os.path.join(work, 'poster.yuv')
        print(f'  poster: the frame at {poster / fps:.2f} s, put first')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', f"{max(0, (poster - s['first'] - 0.5) / fps):.5f}", '-i', os.path.join(clips, s['name'] + '.mp4'),
                        '-ss', f'{max(0, (poster - 0.5) / fps):.5f}', '-i', words, '-filter_complex', f'[1:v]{over},format=yuv444p[p]', '-map', '[p]',
                        '-frames:v', '1', '-f', 'rawvideo', still], check=True)
        args += ['-f', 'rawvideo', '-pixel_format', 'yuv444p', '-video_size', f'{w}x{h}', '-framerate', str(fps), '-colorspace', 'bt709', '-color_range', 'tv', '-i', still]
        g = [f'[1:v]{over},format=yuv444p,tpad=start=1:start_mode=add:color=black[later]', '[2:v]setsar=1,format=yuv444p[still]',
             f'[later][still]overlay=eof_action=pass:repeatlast=0:format=yuv444,format={pix}[vout]']
        end = total + 1 / fps
    maps = ['-map', '[vout]']
    if sound:
        args += ['-i', sound]
        g.append(f"[{2 if poster is None else 3}:a]atrim=0:{total:.4f}{'' if poster is None else f',adelay=delays={round(48000 / fps)}S:all=1'}[aout]")   # (a frame's worth of samples)
        maps += ['-map', '[aout]', '-c:a', 'aac', '-b:a', '320k' if best else '256k']
    if codec == 'hevc':   # (10-bit HEVC, tagged hvc1 so QuickTime and Apple's decoders take it; any size up to 8K)
        venc = ['-c:v', 'libx265', '-preset', 'slow', '-crf', str(crf), '-profile:v', 'main10', '-tag:v', 'hvc1',
                '-x265-params', f'keyint={2 * fps}:min-keyint={fps}:colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited:log-level=error']
    else:
        venc = ['-c:v', 'libx264', '-preset', 'slower' if best else 'slow', *(['-tune', 'film'] if best else []), '-crf', str(crf), '-profile:v', 'high', '-g', str(2 * fps)]
    half = out + '.part.mp4'
    subprocess.run([*args, '-filter_complex', ';'.join(g), *maps, *venc, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
                    '-pix_fmt', pix, '-r', str(fps), '-movflags', '+faststart', '-t', f'{end:.4f}', half], check=True)
    os.replace(half, out)


def main():
    ap = argparse.ArgumentParser(description='Make a Black Dog of Cēsis trailer of any size and length.', formatter_class=Help)
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the words' language: English, Russian, Latvian")
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT of the video, or 720p, 1080p, 1440p, 4k; every shot is also framed for widescreen (2580x1080, 5160x2160) and upright (1080x1920)')
    ap.add_argument('--cut', default='short', choices=['short', 'long'], help='the 96-second film, or the 139-second one with the church and the museum')
    ap.add_argument('--duration', type=float, help='another length in seconds, 20 to 139.2: shots are left out to fit, in whole bars of the music (2.4 s) (default: the whole cut)')
    ap.add_argument('--fps', type=int, default=60, help='frames per second: 60, or 30 for half the frames to draw; not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger (1 to 2) and scale it down; capped so the '
                    'drawn frame fits the largest WebGL buffer Chrome grants (7680x4320 worth of pixels) (default: 2 up to 1440p, 1 above)')
    ap.add_argument('--best', action='store_true', help='highest quality: supersample 2 at any size (or as near as Chrome allows), CRF 12 with x264 (CRF 14 with x265) '
                    'preset slower and film tuning, 320 kbit/s audio (for a master; slow, and a big file)')
    ap.add_argument('--codec', choices=['h264', 'hevc'], help='h264 (plays everywhere) or hevc (10-bit, for frames larger than 4096x2304; '
                    'default: h264, or hevc for frames too large for H.264 to play on most machines)')
    ap.add_argument('--crf', type=int, default=16, help='quality: lower is better and bigger (16 is near transparent, 20 is lighter)')
    ap.add_argument('--shots', help='only these shots, comma-separated, e.g. 07-whole,18g-library or 07,library (cut together, with their words and their bars of the music)')
    ap.add_argument('--list-shots', action='store_true', help='list this film’s shots and exit')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    poster_args(ap)
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--progress', action='store_true', help='now and then, how far the drawing has got and when it will finish')
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/music.wav)')
    ap.add_argument('--synth', choices=['fluidsynth'], default='fluidsynth', help='what plays the music: FluidSynth, always')
    ap.add_argument('--ambient', type=float, default=1.0, help="how loud the game's own sound is under the music (the steps, the rain, the birds, the dog)")
    ap.add_argument('--reuse', action='store_true', help='keep the shots already drawn at this size, rate and quality and draw only what is missing: to go on after a stop, or for other words')
    ap.add_argument('--redraw', metavar='SHOTS', help='like --reuse, but draw these shots again, comma-separated')
    ap.add_argument('--jobs', type=int, default=4, help='how many Chromes draw at once')
    ap.add_argument('--out', help='output file (default: black-dog-trailer-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', default=os.path.join(HERE, 'work'), help='folder for the intermediate files')
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(line_buffering=True)

    names = lambda s: [n.strip() for n in s.split(',') if n.strip()] if s else None
    if a.duration is not None and not a.shots:
        if a.duration < 20:
            die('--duration: at least 20 seconds')
        if a.duration > 139.2 + 1e-6:
            print(f'note: there are 139.2 s of shots; making that instead of {a.duration:g}')
    if not 1 <= a.fps <= 120:
        die('--fps: between 1 and 120')
    if a.jobs < 1:
        die('--jobs: at least 1')
    plan, base, total, dropped = plan_edit(a.fps, a.cut, a.duration, names(a.shots))
    if a.list_shots:
        print(f'trailer: {len(plan)} shots, {total:.1f} s, 100 a minute')
        for s in plan:
            print(f'  {s["name"]:<12} {s["bars"]} bar{"s" if s["bars"] > 1 else " "}  {s["dur"]:.2f} s  starts at {s["start"]:.2f} s')
        return

    presets = {'720p': (1280, 720), '1080p': (1920, 1080), '1440p': (2560, 1440), '4k': (3840, 2160), '2160p': (3840, 2160)}
    try:
        w, h = presets.get(a.size.lower()) or tuple(int(v) for v in a.size.lower().split('x'))
    except ValueError:
        die(f'--size {a.size}: want WIDTHxHEIGHT, e.g. 1920x1080')
    if w < 16 or h < 16:
        die(f'--size {a.size}: too small')
    if w % 2 or h % 2:
        w, h = w + w % 2, h + h % 2
        print(f'note: video wants even sizes; making it {w}x{h}')
    ss = a.supersample or (2 if a.best or w * h <= 2560 * 1440 else 1)
    if not 1 <= ss <= 2:
        die('--supersample: between 1 and 2')
    # Chrome gives a WebGL canvas no more than 7680x4320 worth of pixels; asked for more it quietly hands back a smaller buffer, and the frames
    # would be cropped. So the frame is drawn no larger than that.
    cap = math.floor(math.sqrt(MAX_DRAWN / (w * h)) * 100) / 100
    if ss > cap:
        if a.supersample:
            print(f'note: --supersample {ss:g} at {w}x{h} would draw more than Chrome allows; using {max(1.0, cap):g}')
        ss = max(1.0, cap)
    if int(w * ss) * int(h * ss) > MAX_DRAWN:
        die(f'{w}x{h} is too large to draw in Chrome (at most {MAX_DRAWN} pixels a frame)')
    codec = a.codec or ('hevc' if w > 4096 or h > 2304 or w * h > 4096 * 2304 else 'h264')
    if codec == 'hevc' and not a.codec:
        print(f'note: {w}x{h} is larger than H.264 plays on most machines (4096x2304); encoding HEVC (10-bit) instead')
    crf = (14 if codec == 'hevc' else 12) if a.best and a.crf == 16 else a.crf   # (x265's 14 is about x264's 12)
    for tool in ('node', 'ffmpeg', 'ffprobe', *(() if a.silent or a.stills else ('fluidsynth',))):
        if not shutil.which(tool):
            die(f'{tool} is not installed')
    if not os.path.exists(os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')):
        die('Google Chrome not found (set CHROME=/path/to/chrome)')

    poster = choose_poster(a, plan, total, a.fps)
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    out = os.path.abspath(a.out or os.path.join(HERE, f'black-dog-trailer-{a.lang}-{w}x{h}{rate_tag(a.fps)}-{layout}-{round(total)}s.mp4'))
    work = os.path.abspath(a.work); os.makedirs(work, exist_ok=True)
    t0 = time.time()
    whole = not a.shots and not dropped
    if a.music_only:
        print(f"\n{make_sound(work, base, plan, whole, a.ambient, True)}  ({time.time() - t0:.0f} s)")
        return
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {len(plan)} shots, 100 a minute')
    if dropped:
        print('  left out to fit: ' + ', '.join(dropped))
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.1f}" for s in plan))

    clips = os.path.join(work, 'clips', f"{w}x{h}-{a.fps}fps-x{ss:g}{'-best' if a.best else ''}"); clip = lambda n: os.path.join(clips, n + '.mp4')
    again = {s['name'] for s in plan_edit(a.fps, only=names(a.redraw))[0]} if a.redraw else set()
    draw = [s['name'] for s in plan if not (a.reuse or a.redraw) or s['name'] in again or frames_of(clip(s['name'])) != s['frames']]
    words = os.path.join(work, f'words-{a.lang}-{w}x{h}.mov')
    json.dump({'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'jpegq': 0.97 if a.best else 0.94, 'cut': base, 'total': total, 'jobs': a.jobs, 'port': a.port,
               'progress': a.progress, 'shots': plan, 'draw': draw, 'clips': clips, 'words': words}, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
    if a.stills:
        print('\nstills')
        shutil.rmtree(os.path.join(work, 'stills'), ignore_errors=True)
        node('stills', work)
        contact_sheets(work, plan)
        return
    print('\npictures')
    if len(draw) < len(plan):
        print(f'  {len(plan) - len(draw)} of {len(plan)} shots already drawn')
    for n in draw:   # (so that --reuse after a stop never takes an old one for a new one)
        if os.path.exists(clip(n)):
            os.remove(clip(n))
    got = {}

    def sound():
        try:
            got['sound'] = make_sound(work, base, plan, whole, a.ambient)
        except Exception as e:
            got['wrong'] = e
    th = None if a.silent else threading.Thread(target=sound, daemon=True)
    if th:
        th.start()   # (while the pictures are drawn)
    if draw:
        node('render', work)
    if th:
        print('\nsound'); th.join()
        if 'wrong' in got:
            die(f"the sound: {got['wrong']}")
    print('\nwords')
    node('cards', work)
    print('\ntogether')
    assemble(work, plan, clips, words, got.get('sound'), total, w, h, a.fps, crf, out, a.best, codec, poster)
    print(f'\n{out}\n{w}x{h}, {total:.1f} s, {os.path.getsize(out) / 1e6:.0f} MB, made in {time.time() - t0:.0f} s')


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        sys.exit('\nstopped; the same command with --reuse goes on from here')
