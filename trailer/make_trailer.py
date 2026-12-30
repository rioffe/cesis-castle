#!/usr/bin/env python3
"""Make the trailer of The Black Dog of Cēsis from the game: music, sounds, pictures and words, all in one go.

    python3 trailer/make_trailer.py                  # 1920x1080, 60 frames a second, English
    python3 trailer/make_trailer.py --lang lv        # other words (en, lv, ru); add --reuse to keep the pictures already drawn
    python3 trailer/make_trailer.py --shots 12,24    # draw only these again and put the film back together
    python3 trailer/make_trailer.py --stills         # just a few frames of every shot, on sheets
    python3 trailer/make_trailer.py --size 3840x2160 # any 16:9 size
    python3 trailer/make_trailer.py --size 2580x1080 # widescreen, 2.39:1
    python3 trailer/make_trailer.py --size 1080x1920 # upright, for phones
    python3 trailer/make_trailer.py --cut long       # the long one, with the church and the museum
"""
import argparse, os, subprocess, sys, threading, time
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.join(HERE, 'work')
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--lang', default='en', choices=['en', 'lv', 'ru']); ap.add_argument('--size', default='1920x1080'); ap.add_argument('--cut', default='', choices=['', 'long']); ap.add_argument('--fps', default='60'); ap.add_argument('--jobs', default='4', help='Chromes drawing at once'); ap.add_argument('--shots'); ap.add_argument('--reuse', action='store_true'); ap.add_argument('--stills', action='store_true'); a = ap.parse_args()
wrong = []
def run(*c):
    if subprocess.run(c).returncode: wrong.append(os.path.basename(c[1])); raise SystemExit(f'{" ".join(c)} failed')
make = lambda cmd, *x: run('node', os.path.join(HERE, 'make.mjs'), cmd, *x, '--lang', a.lang, '--size', a.size, '--fps', a.fps, '--jobs', a.jobs, *(['--cut', a.cut] if a.cut else []))
ids = a.shots.split(',') if a.shots else []; t0 = time.time(); sound = os.path.join(WORK, f'sound-{a.cut}.wav' if a.cut else 'sound.wav')
if a.stills: make('stills', *ids); sys.exit()
fresh = os.path.exists(sound) and all(os.path.getmtime(sound) > os.path.getmtime(os.path.join(HERE, f)) for f in ('sound.py', 'SCRIPT.md'))
th = threading.Thread(target=lambda: fresh or run(sys.executable, os.path.join(HERE, 'sound.py'), *([a.cut] if a.cut else []))); th.start()
if not a.reuse: make('render', *ids)
make('cards'); th.join()
if wrong: sys.exit('stopped: ' + ', '.join(wrong))
make('film'); print(f'made in {time.time() - t0:.0f} s')
