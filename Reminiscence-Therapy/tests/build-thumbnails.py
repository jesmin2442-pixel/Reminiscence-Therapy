"""Build the small CCTV feeds from the same scene maps as Detail and Compare."""
import json
from pathlib import Path
import subprocess

from PIL import Image

APP = Path(__file__).resolve().parents[1]
DATA = """
import { AMBIENT_CAMERAS, ROOMS } from './js/game-data.js';
const feeds = Object.fromEntries(
  [...new Set(Object.values(AMBIENT_CAMERAS))].map(path =>
    [path, { background: 'images/' + path.split('/').at(-1).replace('.webp', '.png'), layers: [] }])
);
for (const room of Object.values(ROOMS)) {
  feeds[room.thumbnail] = room.reference;
  if (room.updated) feeds[room.updatedThumbnail] = room.updated;
}
console.log(JSON.stringify(feeds));
"""

def build():
    feeds = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", DATA], cwd=APP, text=True))
    for target, scene in feeds.items():
        with Image.open(APP / scene["background"]) as image:
            frame = image.convert("RGBA")
        for layer in scene["layers"]:
            with Image.open(APP / layer["path"]) as image:
                art = image.convert("RGBA")
            if "crop" in layer:
                art = art.crop(layer["crop"])
            x, y, w, h = (int(v * 2) for v in layer["rect"])
            if art.size != (w, h):
                art = art.resize((w, h), Image.Resampling.LANCZOS)
            frame.alpha_composite(art, (x, y))
        target_path = APP / target
        target_path.parent.mkdir(parents=True, exist_ok=True)
        frame.convert("RGB").resize((640, 360), Image.Resampling.LANCZOS).save(
            target_path, format="WEBP", quality=86, method=6
        )

if __name__ == "__main__":
    build()
