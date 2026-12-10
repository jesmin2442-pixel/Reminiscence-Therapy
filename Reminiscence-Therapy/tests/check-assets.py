"""Decode every original/derived image and sound over HTTP in Chromium."""
import os
from pathlib import Path
import shutil
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000/"


def main():
    pngs = sorted((ROOT / "images").glob("*.png")) + sorted((ROOT / "docs/references").glob("*.png"))
    thumbs = sorted((ROOT / "images/derived/cctv-thumbnails").glob("*.webp"))
    pictures = []
    for path in pngs + thumbs:
        with Image.open(path) as source:
            source.verify()
        with Image.open(path) as source:
            pictures.append([path.relative_to(ROOT).as_posix(), *source.size])
    sounds = sorted(path.relative_to(ROOT).as_posix() for path in (ROOT / "audio").rglob("*")
                    if path.suffix in {".mp3", ".ogg"})
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"),
                                     args=["--no-sandbox"])
        page = browser.new_page()
        page.goto(URL)
        errors = page.evaluate("""async ({ pictures, sounds }) => {
          const errors = [];
          for (const [src, width, height] of pictures) {
            const image = new Image();
            image.src = new URL(src, document.baseURI);
            try {
              await image.decode();
              if (image.naturalWidth !== width || image.naturalHeight !== height) errors.push(src + ': dimensions');
            } catch {
              errors.push(src + ': image decode');
            }
          }
          const context = new OfflineAudioContext(1, 32000, 32000);
          for (const src of sounds) {
            try {
              const response = await fetch(new URL(src, document.baseURI));
              if (!response.ok) throw new Error('HTTP ' + response.status);
              const buffer = await context.decodeAudioData(await response.arrayBuffer());
              if (buffer.duration < .04) errors.push(src + ': duration');
            } catch {
              errors.push(src + ': audio decode');
            }
          }
          return errors;
        }""", {"pictures": pictures, "sounds": sounds})
        assert not errors, errors
        browser.close()
    print(f"Chromium decoded {len(pngs)} original/reference PNGs, {len(thumbs)} WebP thumbnails, and {len(sounds)} sound files.")


if __name__ == "__main__":
    main()
