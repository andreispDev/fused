"""Finds one-frame glitches: python tools/flicker.py folder-of-jpg-frames"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

W, H = 960, 540


def load(path):
    return np.asarray(Image.open(path).convert("L").resize((W, H)), np.int16)


with ThreadPoolExecutor(4) as pool:
    f = np.stack(list(pool.map(load, sorted(Path(sys.argv[1]).glob("*.jpg")))))
h, w = H, W
B = 30  # block size: a glitch fills blocks, moving edges do not


def blocks(d):
    return np.abs(d)[:, : h // B * B, : w // B * B].reshape(len(d), h // B, B, w // B, B).mean((2, 4))


before, after = blocks(f[1:-1] - f[:-2]), blocks(f[1:-1] - f[2:])
across = blocks(f[2:] - f[:-2])
score = (np.minimum(before, after) - across).max((1, 2))
print("frames", len(f), "| worst:", [(int(i) + 1, round(float(score[i]), 1)) for i in np.argsort(-score)[:12]])
# Launch video: the frames that show the app, where nothing should score high.
print("app frames over 25:", [(i + 1, round(float(v), 1)) for i, v in enumerate(score) if 120 <= i + 1 < 1630 and v > 25])
jump = np.abs(f[1:] - f[:-1]).mean((1, 2))
spikes = [i for i in range(1, len(jump) - 1) if jump[i] > 1.5 and jump[i] > 2.2 * max(jump[i - 1], jump[i + 1])]
print("sudden steps (page changes are fine, a blank or a tone change is not):", [(i + 1, round(float(jump[i]), 1)) for i in spikes])
print("biggest whole-frame changes:", [(int(i) + 1, round(float(jump[i]), 1)) for i in np.argsort(-jump)[:10]])
