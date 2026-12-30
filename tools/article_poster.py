# Designed 1280x720 poster for an article: main picture + share thumbnail.
#
#   python -I tools/article_poster.py <draft name> --photo images/<file>.jpg --theme farming \
#       --badge "ಮುಂಗಾರು 2027" --title "ಮುಂದಿನ ವರ್ಷ|[ಒಳ್ಳೆಯ ಮಳೆ?]" \
#       --line "[ಮೇ] ನಂತರ ಎಲ್ ನಿನೊ ಇಳಿಕೆ" --line "..." [--foot "..."] [--focus 50] [--side right]
#
# "|" starts a new title line; [words] are highlighted. Text shrinks by itself until it fits.
# Text keeps 86px from the edge: the site trims 64px each side of a section's top picture.
# Saves images/<draft name>-poster.jpg and a small phone-size preview in drafts/poster-previews/.
import argparse, html, pathlib, re, subprocess, sys, tempfile
from PIL import Image

sys.stdout.reconfigure(encoding="utf8")
ROOT = pathlib.Path(__file__).resolve().parent.parent
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
# background, second background, highlight
THEMES = {
    "news": ("#3a0a12", "#7a1023", "#ffd23f"), "scheme": ("#062b2b", "#0b5a55", "#ffd23f"),
    "tech": ("#081a3a", "#123f86", "#5ff0ff"), "gadgets": ("#170d36", "#4a1c96", "#7dff9b"),
    "entertainment": ("#2d0830", "#82196f", "#ffd23f"), "culture": ("#3b1505", "#97400c", "#ffd98a"),
    "farming": ("#0c2a12", "#256b2c", "#ffe14d"), "astrology": ("#0f0f3a", "#3a2c8c", "#ffd98a"),
}

a = argparse.ArgumentParser()
a.add_argument("name"); a.add_argument("--photo", default="", help="leave out for a text-only poster"); a.add_argument("--theme", choices=THEMES, required=True)
a.add_argument("--badge", required=True); a.add_argument("--title", required=True); a.add_argument("--line", action="append", default=[])
a.add_argument("--foot", default=""); a.add_argument("--focus", type=int, default=50); a.add_argument("--side", choices=["left", "right"], default="left")
a.add_argument("--version", default="", help="2, 3...: new file name when replacing a poster that is already live")
o = a.parse_args()
if not re.fullmatch(r"[a-z0-9-]+", o.name): sys.exit("Draft name: lowercase letters, digits and hyphens only.")
if not 1 <= len(o.line) <= 3: sys.exit("Give 1 to 3 --line items: a poster with more is unreadable on a phone.")
photo = (ROOT / o.photo).resolve()
if o.photo and not photo.is_file(): sys.exit(f"Photo not found: {photo}")

bg, bg2, hi = THEMES[o.theme]
mark = lambda s: re.sub(r"\[(.+?)\]", r"<b>\1</b>", html.escape(s))
left = o.side == "left"
fade = "90deg" if left else "270deg"
css = f"""*{{box-sizing:border-box;margin:0}}body{{width:1280px;height:720px;overflow:hidden;position:relative;color:#fff;font-family:"Nirmala UI";font-weight:700;
background:radial-gradient(circle at {'85% 10%' if left else '15% 10%'},{bg2},{bg} 68%)}}
.ph{{position:absolute;top:0;{'left' if left else 'right'}:0;width:640px;height:720px;background:url("{photo.as_uri()}") {o.focus}% 50%/cover;
-webkit-mask-image:linear-gradient({fade},#000 58%,rgba(0,0,0,.7) 72%,rgba(0,0,0,.2) 90%,transparent)}}
.t{{position:absolute;{'left:90px;right:90px' if not o.photo else 'left:548px;right:86px' if left else 'left:86px;right:548px'};top:50px;height:560px;display:flex;flex-direction:column;justify-content:center}}
.l{{white-space:nowrap;width:max-content}}.badge{{background:{hi};color:{bg};font-size:32px;padding:4px 20px 8px;border-radius:8px;margin-bottom:12px}}
.h{{font-size:{92 if o.photo else 124}px;line-height:1.25;text-shadow:0 3px 14px rgba(0,0,0,.45)}}b{{color:{hi}}}
.p{{font-size:46px;line-height:1.3;padding:7px 0 9px 22px;border-left:7px solid {hi};margin-top:14px;text-shadow:0 2px 8px rgba(0,0,0,.4)}}
.f{{font-size:32px;color:{hi};margin-top:20px}}.b{{position:absolute;{'right' if left else 'left'}:86px;bottom:28px;font-size:26px}}"""
titles = "".join(f'<div class="l h">{mark(x.strip())}</div>' for x in o.title.split("|"))
lines = "".join(f'<div class="l p">{mark(x)}</div>' for x in o.line)
foot = f'<div class="l f">{mark(o.foot)}</div>' if o.foot else ""
js = """const t=document.querySelector('.t'),W=t.clientWidth,g=(e)=>parseFloat(getComputedStyle(e).fontSize);
for(const c of ['h','p','badge','f']){const E=[...document.querySelectorAll('.'+c)];if(!E.length)continue;let s=g(E[0]);
while(s>18&&E.some(e=>e.offsetWidth>W)){s--;E.forEach(e=>e.style.fontSize=s+'px')}}
let n=0;while(t.scrollHeight>t.clientHeight&&n++<60)document.querySelectorAll('.h,.p').forEach(e=>e.style.fontSize=(g(e)-1)+'px');
document.title=[g(document.querySelector('.h')),g(document.querySelector('.p'))].join(' ')"""
ph = '<div class="ph"></div>' if o.photo else ""
page = f'<!doctype html><meta charset="utf-8"><style>{css}</style>{ph}<div class="t"><div class="l badge">{mark(o.badge)}</div>{titles}{lines}{foot}</div><div class="b">ವಾರ್ತಾ ವಿಹಾರಿ · vaartavihari.in</div><script>{js}</script>'

out = ROOT / "images" / f"{o.name}-poster{'-' + o.version if o.version else ''}.jpg"
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
    d = pathlib.Path(d); f = d / "p.html"; f.write_text(page, encoding="utf8"); png = d / "p.png"
    base = [EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", f"--user-data-dir={d / 'u'}", "--window-size=1280,900"]
    subprocess.run(base + [f"--screenshot={png}", f.as_uri()], timeout=45, capture_output=True)
    if not png.exists(): sys.exit("Edge did not make the picture. Try again.")
    dom = subprocess.run(base + ["--dump-dom", f.as_uri()], timeout=45, capture_output=True).stdout.decode("utf8", "replace")
    im = Image.open(png).convert("RGB").crop((0, 0, 1280, 720)); im.save(out, quality=90)
prev = ROOT / "drafts" / "poster-previews"; prev.mkdir(parents=True, exist_ok=True)
im.crop((0, 25, 1280, 695)).resize((400, 209), Image.LANCZOS).save(prev / f"{o.name}-small.jpg", quality=90)
m = re.search(r"<title>([\d.]+) ([\d.]+)</title>", dom)
if m:
    h, p = float(m[1]), float(m[2])
    print(f"Text size: title {h:.0f}px, lines {p:.0f}px" + ("" if h >= 60 and p >= 36 else "  <- TOO SMALL: shorten the text and run again"))
print(f"image: /images/{out.name}")
print("image_credit: ಪೋಸ್ಟರ್: ವಾರ್ತಾ ವಿಹಾರಿ · ಮೂಲ <the photo's own image_credit line>")
print("image_source: <the photo's own image_source>")
