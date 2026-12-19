"""Official film poster -> 16:9 cover image for a film article.

Usage (run from D:\\vartavihari):
  python -I tools/poster.py <poster-image-url-or-file> <draft-name> --credit "<studio / distributor / OTT>" --source "<official page URL>"

Example:
  python -I tools/poster.py https://example-studio.com/poster.jpg 2026-12-20-avatar-review-roundup --credit "20th Century Studios" --source https://example-studio.com/avatar

What it does:
  * downloads (or opens) the poster - images only, max 15 MB, at least 400 px tall;
  * a portrait poster is shown whole in the middle of a 1600x900 frame, over a blurred,
    darkened copy of itself (so nothing is cropped on the site's 16:9 cards);
    a landscape image is simply cropped to 16:9;
  * saves images/<draft-name>.jpg and prints the front-matter lines to paste.

Rules (see the daily-drafts task): only OFFICIAL posters released by the film's makers,
distributor or OTT platform, one per article, only in an article about that film.
"""
import argparse
import io
import os
import subprocess
import sys
import tempfile

from PIL import Image, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1600, 900
MAX_BYTES = 15 * 1024 * 1024


def load(src):
    if src.lower().startswith(("http://", "https://")):
        # curl (built into Windows) uses the system certificate store; Python here has none.
        with tempfile.TemporaryDirectory() as d:
            tmp = os.path.join(d, "poster")
            r = subprocess.run(
                ["curl", "-fsSL", "--max-time", "60", "--max-filesize", str(MAX_BYTES),
                 "-A", "Mozilla/5.0 (vaartavihari poster tool)",
                 "-w", "%{content_type}", "-o", tmp, src],
                capture_output=True, text=True)
            if r.returncode != 0:
                sys.exit(f"Download failed: {r.stderr.strip() or 'curl exit ' + str(r.returncode)}")
            if not r.stdout.startswith("image/"):
                sys.exit(f"Not an image (Content-Type: {r.stdout or 'unknown'}). Give the direct image URL.")
            with open(tmp, "rb") as f:
                data = f.read(MAX_BYTES + 1)
    else:
        with open(src, "rb") as f:
            data = f.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        sys.exit("Image is larger than 15 MB.")
    try:
        im = Image.open(io.BytesIO(data))
        im.load()
    except Exception as e:  # noqa: BLE001
        sys.exit(f"Could not read the image: {e}")
    return im.convert("RGB")


def cover(im, w, h):
    s = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def compose(im):
    if im.height < 400:
        sys.exit(f"Poster is too small ({im.width}x{im.height}); find a larger official image.")
    if im.width / im.height >= 1.5:  # already landscape: plain 16:9 crop
        return cover(im, W, H)
    bg = cover(im, W, H).filter(ImageFilter.GaussianBlur(40))
    bg = ImageEnhance.Brightness(bg).enhance(0.45)
    ph = round(H * 0.92)
    fg = im.resize((round(im.width * ph / im.height), ph), Image.LANCZOS)
    shadow = Image.new("RGBA", (fg.width + 40, fg.height + 40), (0, 0, 0, 0))
    shadow.paste((0, 0, 0, 150), (20, 20, fg.width + 20, fg.height + 20))
    shadow = shadow.filter(ImageFilter.GaussianBlur(14))
    x, y = (W - fg.width) // 2, (H - fg.height) // 2
    bg.paste(shadow, (x - 14, y - 10), shadow)
    bg.paste(fg, (x, y))
    return bg


def main():
    sys.stdout.reconfigure(encoding="utf-8")  # Kannada credit line on Windows consoles
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("src")
    ap.add_argument("name")
    ap.add_argument("--credit", required=True, help="who released the poster: studio, distributor or OTT platform")
    ap.add_argument("--source", required=True, help="official page where the poster was published")
    a = ap.parse_args()
    if any(c in a.name for c in "/\\.") or not a.name:
        sys.exit("Name must be the draft file name without .md, e.g. 2026-12-20-film-review")
    out = os.path.join(ROOT, "images", a.name + ".jpg")
    compose(load(a.src)).save(out, "JPEG", quality=85, optimize=True)
    print(f"Saved images/{a.name}.jpg\n")
    print(f"image: /images/{a.name}.jpg")
    print(f"image_credit: ಚಿತ್ರ: ಅಧಿಕೃತ ಪೋಸ್ಟರ್ — {a.credit}")
    print(f"image_source: {a.source}")


if __name__ == "__main__":
    main()
