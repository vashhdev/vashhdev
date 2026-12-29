"""Converts Noddy's PNG sprite strips to vector paths, one per colour, for the README SVG.

Usage: python sprites.py PATH_TO/zoro_pet/media/sprites/noddy
Only needed again if the sprites change. Writes sprites.json.
"""

import json
import sys
from collections import defaultdict
from pathlib import Path

from PIL import Image

src = Path(sys.argv[1])
manifest = json.loads((src / "manifest.json").read_text())
out = {}
for name in ("run", "sit", "pant", "playbow", "lie", "sleep", "paw"):
    spec = manifest[name]
    image = Image.open(src / f"{name}.png").convert("RGBA")
    px = image.load()
    done, paths = set(), defaultdict(str)
    for y in range(image.height):
        for x in range(image.width):
            if (x, y) in done or px[x, y][3] < 128:
                continue
            colour = px[x, y]
            w = 1
            while x + w < image.width and px[x + w, y] == colour and (x + w, y) not in done:
                w += 1
            h = 1
            while y + h < image.height and all(px[x + i, y + h] == colour and (x + i, y + h) not in done for i in range(w)):
                h += 1
            done.update((x + i, y + j) for i in range(w) for j in range(h))
            paths["#%02x%02x%02x" % colour[:3]] += f"M{x} {y}h{w}v{h}h-{w}z"
    out[name] = {k: spec[k] for k in ("w", "h", "frames", "fps")} | {"paths": paths}
Path(__file__).with_name("sprites.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
print({k: sum(map(len, v["paths"].values())) for k, v in out.items()})
