# Draws flat editorial illustrations (SVG, 1600x900) for articles without photos.
# Run: python tools/art/draw.py   -> writes tools/art/out/<name>.svg
import math, os, random

W, H = 1600, 900
OUT = os.path.join(os.path.dirname(__file__), "out")
os.makedirs(OUT, exist_ok=True)


def svg(name, defs, body):
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs>{defs}</defs>{body}</svg>'
    open(os.path.join(OUT, name + ".svg"), "w", encoding="utf-8").write(s)


def lg(id, c1, c2, x2=0, y2=1):
    return f'<linearGradient id="{id}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>'


def rg(id, c1, c2, cx=0.5, cy=0.5, r=0.6, o2=1):
    return f'<radialGradient id="{id}" cx="{cx}" cy="{cy}" r="{r}"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}" stop-opacity="{o2}"/></radialGradient>'


SHADOW = '<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000" flood-opacity=".35"/></filter>'
SOFT = '<filter id="blur"><feGaussianBlur stdDeviation="40"/></filter>'


def dots(n, color, seed, rmin=1, rmax=3, op=(0.15, 0.5), area=(0, 0, W, H)):
    random.seed(seed)
    x0, y0, x1, y1 = area
    return "".join(
        f'<circle cx="{random.uniform(x0,x1):.0f}" cy="{random.uniform(y0,y1):.0f}" r="{random.uniform(rmin,rmax):.1f}" fill="{color}" opacity="{random.uniform(*op):.2f}"/>'
        for _ in range(n)
    )


def phone(x, y, w, h, screen_fill, inner="", r=46):
    return (
        f'<g filter="url(#sh)"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="#0f1626"/>'
        f'<rect x="{x+14}" y="{y+14}" width="{w-28}" height="{h-28}" rx="{r-12}" fill="{screen_fill}"/>'
        f'<rect x="{x+w/2-50}" y="{y+24}" width="100" height="20" rx="10" fill="#0f1626"/>{inner}</g>'
    )


# 1) UPI fraud safety: phone with payment screen, shield, phishing hook grabbing a rupee coin
def upi():
    d = lg("bg", "#0b1b3f", "#1d3b7a", 1, 1) + rg("glow", "#ff5a5f", "#ff5a5f", r=0.5, o2=0) + lg("scr", "#f7f9ff", "#e3e9f8") + lg("shield", "#ff6b6b", "#c81d3a") + lg("coin", "#ffd76a", "#e3a21a") + SHADOW
    b = f'<rect width="{W}" height="{H}" fill="url(#bg)"/>' + dots(120, "#9fb8ff", 1)
    b += '<circle cx="980" cy="450" r="360" fill="url(#glow)" opacity=".35"/>'
    # phone with generic payment UI
    px, py, pw, ph = 640, 110, 380, 700
    ui = f'<rect x="{px+50}" y="{py+90}" width="{pw-100}" height="60" rx="14" fill="#dbe3f7"/>'
    ui += f'<circle cx="{px+pw/2}" cy="{py+250}" r="58" fill="#c9d5f3"/><text x="{px+pw/2}" y="{py+272}" font-family="Arial" font-weight="700" font-size="60" text-anchor="middle" fill="#3a5bb8">₹</text>'
    for i in range(3):
        ui += f'<rect x="{px+60}" y="{py+350+i*58}" width="{pw-120}" height="34" rx="10" fill="#e8edf9"/>'
    ui += f'<rect x="{px+60}" y="{py+560}" width="{pw-120}" height="64" rx="18" fill="#3a5bb8"/>'
    b += phone(px, py, pw, ph, "url(#scr)", ui)
    # warning shield over the phone
    sx, sy = 960, 170
    b += f'<g filter="url(#sh)" transform="translate({sx},{sy})"><path d="M120 0 L235 40 V150 C235 240 175 300 120 330 C65 300 5 240 5 150 V40 Z" fill="url(#shield)"/>'
    b += '<path d="M120 26 L210 58 V150 C210 225 162 278 120 302 C78 278 30 225 30 150 V58 Z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4"/>'
    b += '<rect x="108" y="85" width="24" height="120" rx="12" fill="#fff"/><circle cx="120" cy="245" r="16" fill="#fff"/></g>'
    # fishing line + hook snagging a coin (phishing)
    b += '<path d="M330 0 C335 120 330 260 340 380" stroke="#cfd8ef" stroke-width="3" fill="none"/>'
    b += '<path d="M340 380 v40 a34 34 0 1 1 -60 22" stroke="#cfd8ef" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M280 442 l-14 -18 l26 4 z" fill="#cfd8ef"/>'
    b += '<g filter="url(#sh)"><circle cx="300" cy="480" r="62" fill="url(#coin)"/><circle cx="300" cy="480" r="48" fill="none" stroke="#b97d0c" stroke-width="4" opacity=".6"/><text x="300" y="503" font-family="Arial" font-weight="700" font-size="64" text-anchor="middle" fill="#8a5a00">₹</text></g>'
    # floating lock + coins on the right
    b += '<g transform="translate(1240,560)" filter="url(#sh)"><rect x="0" y="60" width="150" height="120" rx="20" fill="#2fbf71"/><path d="M28 62 v-22 a47 47 0 0 1 94 0 v22" stroke="#2fbf71" stroke-width="18" fill="none"/><circle cx="75" cy="115" r="14" fill="#0b1b3f"/><rect x="69" y="118" width="12" height="32" rx="6" fill="#0b1b3f"/></g>'
    for cx, cy, r in [(1330, 300, 34), (1420, 380, 24), (200, 720, 28)]:
        b += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#coin)" opacity=".9"/>'
    svg("2026-12-18-upi-fraud-safety-tips", d, b)


# 2) Dr. Rajkumar legacy: old single-screen cinema hall, projector beam, curtains, film reel. No people.
def cinema():
    d = lg("bg", "#1a0b0b", "#2a1208") + lg("cur", "#9e1b1b", "#5a0b0b", 1, 0) + lg("cur2", "#5a0b0b", "#9e1b1b", 1, 0) + rg("scr", "#fff7dc", "#f3c86b", r=0.75) + '<linearGradient id="beam" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4" stop-opacity=".75"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient>' + lg("gold", "#f7d77a", "#b8862b") + SHADOW
    b = f'<rect width="{W}" height="{H}" fill="url(#bg)"/>'
    # screen glow + screen
    b += '<ellipse cx="800" cy="330" rx="560" ry="300" fill="#f3c86b" opacity=".12"/>'
    b += '<rect x="330" y="120" width="940" height="430" rx="12" fill="url(#scr)"/>'
    b += '<rect x="330" y="120" width="940" height="430" rx="12" fill="none" stroke="url(#gold)" stroke-width="14"/>'
    # projector beam from back top-right
    b += '<path d="M1560 40 L330 140 L330 540 L1560 80 Z" fill="url(#beam)" opacity=".55"/>'
    b += dots(90, "#fff3c4", 2, 1, 2.6, (0.2, 0.6), (400, 60, 1550, 520))
    # curtains
    b += '<path d="M0 0 H360 C330 200 300 420 250 900 H0 Z" fill="url(#cur)"/><path d="M1600 0 H1240 C1270 200 1300 420 1350 900 H1600 Z" fill="url(#cur2)"/>'
    for i in range(6):
        b += f'<path d="M{40+i*55} 0 C{30+i*52} 300 {20+i*45} 600 {10+i*40} 900" stroke="#3d0606" stroke-opacity=".45" stroke-width="6" fill="none"/>'
        b += f'<path d="M{1560-i*55} 0 C{1570-i*52} 300 {1580-i*45} 600 {1590-i*40} 900" stroke="#3d0606" stroke-opacity=".45" stroke-width="6" fill="none"/>'
    b += f'<path d="M0 0 H{W} V70 C1200 120 400 120 0 70 Z" fill="#7a1010"/><path d="M0 60 C400 110 1200 110 1600 60" stroke="url(#gold)" stroke-width="8" fill="none"/>'
    # seats silhouettes
    for row in range(4):
        y = 640 + row * 70
        n = 14 + row * 2
        w = (W + 200) / n
        for i in range(n):
            x = -100 + i * w + (row % 2) * w / 2
            b += f'<rect x="{x:.0f}" y="{y}" width="{w-14:.0f}" height="120" rx="26" fill="#0d0505" opacity="{0.75+row*0.06:.2f}"/>'
    # film reel bottom-right
    cx, cy = 1360, 690
    b += f'<g filter="url(#sh)"><circle cx="{cx}" cy="{cy}" r="130" fill="url(#gold)"/><circle cx="{cx}" cy="{cy}" r="22" fill="#2a1208"/>'
    for k in range(6):
        a = math.radians(k * 60)
        b += f'<circle cx="{cx+72*math.cos(a):.1f}" cy="{cy+72*math.sin(a):.1f}" r="30" fill="#2a1208"/>'
    b += "</g>"
    b += f'<path d="M{cx-120} {cy+60} C 1100 860 900 800 700 900" stroke="#2b2b2b" stroke-width="34" fill="none"/>'
    for k in range(12):
        t = k / 11
        x = (cx - 120) * (1 - t) ** 3 + 3 * 1100 * t * (1 - t) ** 2 + 3 * 900 * t * t * (1 - t) + 700 * t**3
        y = (cy + 60) * (1 - t) ** 3 + 3 * 860 * t * (1 - t) ** 2 + 3 * 800 * t * t * (1 - t) + 900 * t**3
        b += f'<rect x="{x-6:.0f}" y="{y-6:.0f}" width="12" height="12" fill="#f3c86b" opacity=".7"/>'
    svg("2026-12-18-dr-rajkumar-legacy", d, b)


# 3) Google / FTC / schools: desk with laptop, search bar, AI toggle OFF, padlock, books, apple
def school():
    d = lg("wall", "#e8f1ff", "#cfe0fb") + lg("desk", "#c98f55", "#a86f3c") + lg("lap", "#2c3446", "#1c2230") + lg("scr", "#ffffff", "#eef3fb") + lg("lock", "#34a853", "#1e7e3c") + SHADOW
    b = f'<rect width="{W}" height="{H}" fill="url(#wall)"/>'
    # window + chalkboard hints
    b += '<rect x="90" y="90" width="360" height="300" rx="16" fill="#ffffff" opacity=".7"/><path d="M270 90 V390 M90 240 H450" stroke="#cfe0fb" stroke-width="10"/>'
    b += '<rect x="1140" y="80" width="380" height="250" rx="14" fill="#2f5d50"/><rect x="1140" y="80" width="380" height="250" rx="14" fill="none" stroke="#b07b45" stroke-width="12"/>'
    b += '<path d="M1185 140 q40 -30 80 0 t80 0 M1190 200 h220 M1190 250 h150" stroke="#e8f3ee" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>'
    # desk
    b += '<path d="M0 640 H1600 V900 H0 Z" fill="url(#desk)"/><rect y="630" width="1600" height="22" fill="#d9a06a"/>'
    # laptop
    b += '<g filter="url(#sh)"><path d="M520 220 H1080 a24 24 0 0 1 24 24 V610 H496 V244 a24 24 0 0 1 24 -24 Z" fill="url(#lap)"/>'
    b += '<rect x="526" y="250" width="548" height="340" rx="8" fill="url(#scr)"/>'
    b += '<path d="M430 610 H1170 L1210 660 H390 Z" fill="#3a4357"/><rect x="740" y="612" width="120" height="12" rx="6" fill="#262d3c"/></g>'
    # search UI (generic)
    b += '<rect x="600" y="330" width="400" height="58" rx="29" fill="#fff" stroke="#c7d3ea" stroke-width="3"/><circle cx="635" cy="359" r="12" fill="none" stroke="#7a8aa8" stroke-width="4"/><path d="M644 368 l10 10" stroke="#7a8aa8" stroke-width="4" stroke-linecap="round"/>'
    for i, w in enumerate([340, 280, 310]):
        b += f'<rect x="600" y="{420+i*40}" width="{w}" height="16" rx="8" fill="#dfe6f3"/>'
    # AI sparkle + toggle OFF (floating)
    def sparkle(cx, cy, s, col):
        return f'<path d="M{cx} {cy-s} Q{cx+s*0.18} {cy-s*0.18} {cx+s} {cy} Q{cx+s*0.18} {cy+s*0.18} {cx} {cy+s} Q{cx-s*0.18} {cy+s*0.18} {cx-s} {cy} Q{cx-s*0.18} {cy-s*0.18} {cx} {cy-s} Z" fill="{col}"/>'
    b += '<g filter="url(#sh)" transform="translate(1150,400)"><rect x="0" y="0" width="300" height="150" rx="75" fill="#ffffff"/>'
    b += '<rect x="130" y="40" width="140" height="70" rx="35" fill="#c5cede"/><circle cx="165" cy="75" r="29" fill="#ffffff" stroke="#aab6cc" stroke-width="3"/>'
    b += sparkle(65, 75, 38, "#a6b2c8") + "</g>"
    b += '<path d="M1230 470 l40 0" stroke="#e05555" stroke-width="0"/>'
    # padlock
    b += '<g filter="url(#sh)" transform="translate(300,470)"><rect x="0" y="70" width="150" height="120" rx="22" fill="url(#lock)"/><path d="M30 72 v-26 a45 45 0 0 1 90 0 v26" stroke="#1e7e3c" stroke-width="18" fill="none"/><circle cx="75" cy="122" r="14" fill="#fff"/><rect x="69" y="126" width="12" height="32" rx="6" fill="#fff"/></g>'
    # books + pencil + apple
    for i, (c, w) in enumerate([("#e5534b", 220), ("#4285f4", 200), ("#fbbc05", 230)]):
        b += f'<rect x="{1240-i*6}" y="{760-i*34}" width="{w}" height="34" rx="6" fill="{c}"/>'
    b += '<g transform="translate(160,700) rotate(-12)"><rect width="260" height="22" rx="4" fill="#fbbc05"/><path d="M260 0 l34 11 l-34 11 z" fill="#f2d3a1"/><rect x="-26" width="26" height="22" rx="4" fill="#e5534b"/></g>'
    b += '<g transform="translate(980,700)"><circle cx="40" cy="50" r="44" fill="#e5534b"/><path d="M40 8 q6 -20 22 -24" stroke="#6b4423" stroke-width="7" fill="none"/><path d="M44 10 q24 -16 40 0 q-20 14 -40 0" fill="#34a853"/></g>'
    svg("2026-12-18-google-ftc-settlement-schools-ai", d, b)


# 4) WhatsApp / rival AI assistants: chat phone behind a gate, robots outside, one inside
def robot(x, y, s, body, face="#ffffff", eyes="#0f1626"):
    return (
        f'<g transform="translate({x},{y}) scale({s})"><line x1="60" y1="-34" x2="60" y2="0" stroke="{body}" stroke-width="6"/><circle cx="60" cy="-40" r="10" fill="{body}"/>'
        f'<rect x="0" y="0" width="120" height="96" rx="30" fill="{body}"/><rect x="16" y="20" width="88" height="54" rx="22" fill="{face}"/>'
        f'<circle cx="44" cy="47" r="9" fill="{eyes}"/><circle cx="76" cy="47" r="9" fill="{eyes}"/>'
        f'<rect x="20" y="104" width="80" height="62" rx="22" fill="{body}"/></g>'
    )


def whatsapp():
    d = lg("bg", "#e9f7ef", "#cdeedc", 1, 1) + lg("scr", "#eaf6ee", "#dcefe3") + lg("gate", "#3b4a5a", "#24303d") + SHADOW
    b = f'<rect width="{W}" height="{H}" fill="url(#bg)"/>'
    # government building silhouette (generic, no emblem)
    b += '<g opacity=".18" fill="#0d3b2a"><rect x="1080" y="300" width="420" height="300"/><path d="M1060 300 L1290 180 L1520 300 Z"/>'
    for i in range(6):
        b += f'<rect x="{1110+i*64}" y="330" width="30" height="250"/>'
    b += '<path d="M1290 120 a40 40 0 0 1 40 40 h-80 a40 40 0 0 1 40 -40 Z"/></g>'
    b += '<rect y="600" width="1600" height="300" fill="#b9e3c9"/>'
    # phone
    px, py, pw, ph = 600, 90, 400, 720
    ui = f'<rect x="{px+14}" y="{py+14}" width="{pw-28}" height="90" rx="34" fill="#1f8f5f"/>'
    for i, (side, w) in enumerate([("l", 230), ("r", 190), ("l", 260), ("r", 150), ("l", 210)]):
        yy = py + 140 + i * 100
        if side == "l":
            ui += f'<rect x="{px+40}" y="{yy}" width="{w}" height="64" rx="22" fill="#ffffff"/>'
        else:
            ui += f'<rect x="{px+pw-40-w}" y="{yy}" width="{w}" height="64" rx="22" fill="#c9f2d6"/>'
    ui += robot(px + 150, py + 600, 0.62, "#1f8f5f")
    b += phone(px, py, pw, ph, "url(#scr)", ui)
    # gate across the phone
    b += f'<g filter="url(#sh)"><rect x="{px-40}" y="{py+60}" width="{pw+80}" height="22" rx="8" fill="url(#gate)"/><rect x="{px-40}" y="{py+ph-130}" width="{pw+80}" height="22" rx="8" fill="url(#gate)"/>'
    for i in range(7):
        b += f'<rect x="{px-20+i*((pw+40)/6)-7:.0f}" y="{py+40}" width="14" height="{ph-140}" rx="7" fill="url(#gate)"/>'
    b += f'<rect x="{px+pw/2-36}" y="{py+ph/2-40}" width="72" height="62" rx="12" fill="#f4b400"/><path d="M{px+pw/2-22} {py+ph/2-40} v-18 a22 22 0 0 1 44 0 v18" stroke="#f4b400" stroke-width="10" fill="none"/></g>'
    # robots waiting outside
    cols = ["#4f7cff", "#ff7a59", "#9b5cff", "#00a6c8"]
    pos = [(250, 470, 1.0), (380, 560, 0.85), (1100, 520, 1.0), (1260, 600, 0.8)]
    for (x, y, s), c in zip(pos, cols):
        b += f'<g filter="url(#sh)">{robot(x, y, s, c)}</g>'
    svg("2026-12-18-meity-meta-whatsapp-ai-assistants", d, b)


# 5) Gemini Transcribe: microphone, sound waves becoming abstract script lines, glowing globe
def transcribe():
    d = lg("bg", "#120c3a", "#0b2a4a", 1, 1) + rg("glow", "#7b5cff", "#7b5cff", r=0.5, o2=0) + lg("mic", "#e9ecf5", "#9aa4bd", 1, 0) + lg("wave", "#00d1c1", "#9b5cff", 1, 0) + rg("globe", "#3ec5ff", "#1b3a8a", 0.4, 0.35, 0.75) + SHADOW
    b = f'<rect width="{W}" height="{H}" fill="url(#bg)"/>' + dots(110, "#bcd0ff", 5)
    b += '<circle cx="520" cy="450" r="380" fill="url(#glow)" opacity=".45"/>'
    # globe on the right
    gx, gy, gr = 1200, 450, 230
    b += f'<g filter="url(#sh)"><circle cx="{gx}" cy="{gy}" r="{gr}" fill="url(#globe)"/>'
    for k in (-2, -1, 0, 1, 2):
        b += f'<ellipse cx="{gx}" cy="{gy}" rx="{gr}" ry="{abs(k)*45+12 if k else 6}" fill="none" stroke="#bfe9ff" stroke-opacity=".35" stroke-width="3" transform="translate(0,{k*70})" />'
    for k in (0.35, 0.7, 1.0):
        b += f'<ellipse cx="{gx}" cy="{gy}" rx="{gr*k}" ry="{gr}" fill="none" stroke="#bfe9ff" stroke-opacity=".35" stroke-width="3"/>'
    b += "</g>"
    # sound waves from mic
    for i in range(5):
        r = 120 + i * 70
        b += f'<path d="M{520+r*0.5:.0f} {450-r*0.86:.0f} A{r} {r} 0 0 1 {520+r*0.5:.0f} {450+r*0.86:.0f}" stroke="url(#wave)" stroke-width="{10-i*1.4:.1f}" fill="none" stroke-linecap="round" opacity="{0.9-i*0.13:.2f}"/>'
    # flowing abstract "script" lines (curvy glyph-like strokes, not real words)
    random.seed(9)
    for row in range(6):
        y = 220 + row * 95
        x = 820 + (row % 2) * 30
        while x < 1480:
            w = random.randint(26, 64)
            kind = random.random()
            if kind < 0.33:
                g = f'<path d="M{x} {y} q{w/2} -{w/2} {w} 0" '
            elif kind < 0.66:
                g = f'<path d="M{x} {y-10} c{w/3} 20 {w*2/3} -20 {w} 0" '
            else:
                g = f'<path d="M{x} {y} a{w/4} {w/4} 0 1 1 {w/2} 0 h{w/2}" '
            b += g + f'stroke="#ffffff" stroke-opacity="{random.uniform(.35,.8):.2f}" stroke-width="5" fill="none" stroke-linecap="round"/>'
            x += w + random.randint(14, 30)
    # microphone
    b += '<g filter="url(#sh)"><rect x="440" y="230" width="160" height="290" rx="80" fill="url(#mic)"/>'
    for i in range(6):
        b += f'<path d="M460 {300+i*36} H580" stroke="#7c86a2" stroke-width="5" stroke-linecap="round" opacity=".7"/>'
    b += '<path d="M400 420 v20 a120 120 0 0 0 240 0 v-20" stroke="#cfd5e6" stroke-width="20" fill="none" stroke-linecap="round"/>'
    b += '<rect x="508" y="560" width="24" height="120" fill="#cfd5e6"/><rect x="430" y="680" width="180" height="26" rx="13" fill="#cfd5e6"/></g>'
    svg("2026-12-18-google-gemini-transcribe-speech-ai", d, b)


# 6) Identity card deactivation (generic ID card — no real logo/emblem), fingerprint, switch turned off
def idcard():
    d = lg("bg", "#0e2a47", "#1b4f7a", 1, 1) + rg("glow", "#ffb347", "#ffb347", r=0.5, o2=0) + lg("card", "#ffffff", "#eef3fb") + lg("band", "#f28c28", "#e2611b", 1, 0) + lg("band2", "#1f8a4c", "#156b3a", 1, 0) + SHADOW
    b = f'<rect width="{W}" height="{H}" fill="url(#bg)"/>' + dots(110, "#a9c7ff", 6)
    b += '<circle cx="760" cy="450" r="380" fill="url(#glow)" opacity=".28"/>'
    # ID card (generic): top saffron band, bottom green band, photo box, text lines, QR-like block
    cx, cy, cw, ch = 330, 230, 760, 470
    b += f'<g filter="url(#sh)" transform="rotate(-6 {cx+cw/2} {cy+ch/2})">'
    b += f'<rect x="{cx}" y="{cy}" width="{cw}" height="{ch}" rx="34" fill="url(#card)"/>'
    b += f'<path d="M{cx} {cy+34} a34 34 0 0 1 34 -34 h{cw-68} a34 34 0 0 1 34 34 v40 h-{cw} z" fill="url(#band)"/>'
    b += f'<path d="M{cx} {cy+ch-56} h{cw} v22 a34 34 0 0 1 -34 34 h-{cw-68} a34 34 0 0 1 -34 -34 z" fill="url(#band2)"/>'
    b += f'<rect x="{cx+50}" y="{cy+120}" width="170" height="210" rx="16" fill="#dbe4f3"/>'
    b += f'<circle cx="{cx+135}" cy="{cy+195}" r="44" fill="#a9b8d3"/><path d="M{cx+65} {cy+320} a70 62 0 0 1 140 0 z" fill="#a9b8d3"/>'
    for i, wl in enumerate((360, 300, 330, 240)):
        b += f'<rect x="{cx+260}" y="{cy+135+i*48}" width="{wl}" height="20" rx="10" fill="#c9d4e8"/>'
    random.seed(9)
    qx, qy = cx + cw - 190, cy + 300
    for i in range(7):
        for j in range(5):
            if random.random() > 0.45:
                b += f'<rect x="{qx+i*20}" y="{qy+j*20}" width="16" height="16" rx="2" fill="#2b3a55"/>'
    b += '</g>'
    # fingerprint ring
    fx, fy = 1220, 300
    b += f'<g filter="url(#sh)"><circle cx="{fx}" cy="{fy}" r="120" fill="#ffffff"/>'
    for k, r in enumerate((22, 40, 58, 76, 94)):
        b += f'<path d="M{fx-r} {fy+12} a{r} {r} 0 0 1 {2*r} 0" stroke="#2f6fd0" stroke-width="9" fill="none" stroke-linecap="round" opacity="{1-k*0.12:.2f}"/>'
        b += f'<path d="M{fx-r+8} {fy+30} v{18+k*6}" stroke="#2f6fd0" stroke-width="9" stroke-linecap="round" opacity="{1-k*0.12:.2f}"/>'
    b += '</g>'
    # big switch turned OFF (deactivated)
    sx, sy = 1080, 560
    b += f'<g filter="url(#sh)"><rect x="{sx}" y="{sy}" width="300" height="140" rx="70" fill="#5b6478"/>'
    b += f'<circle cx="{sx+70}" cy="{sy+70}" r="54" fill="#ffffff"/>'
    b += f'<circle cx="{sx+70}" cy="{sy+70}" r="22" fill="none" stroke="#c81d3a" stroke-width="8"/><path d="M{sx+70} {sy+38} v30" stroke="#c81d3a" stroke-width="8" stroke-linecap="round"/></g>'
    svg("2026-12-19-aadhaar-deceased-deactivation", d, b)


# 7) Provident fund: savings jar of coins, periodic payouts flowing to a calendar, 90/10 ring
def pfsavings():
    d = lg("bg", "#0d3b36", "#16695d", 1, 1) + rg("glow", "#ffe08a", "#ffe08a", r=0.5, o2=0) + lg("jar", "#e9fbf6", "#bfe9de") + lg("coin", "#ffd76a", "#e3a21a") + lg("cal", "#ffffff", "#eaf2f0") + SHADOW
    b = f'<rect width="{W}" height="{H}" fill="url(#bg)"/>' + dots(110, "#b8f0e2", 7)
    b += '<circle cx="520" cy="470" r="360" fill="url(#glow)" opacity=".25"/>'
    # jar
    jx, jy = 330, 250
    b += f'<g filter="url(#sh)"><rect x="{jx+40}" y="{jy-40}" width="300" height="60" rx="18" fill="#8fd3c3"/>'
    b += f'<path d="M{jx} {jy+40} q0 -40 40 -40 h300 q40 0 40 40 v380 q0 50 -50 50 h-280 q-50 0 -50 -50 z" fill="url(#jar)" opacity=".95"/>'
    random.seed(4)
    for row in range(6):
        for k in range(5 - (row % 2)):
            x = jx + 70 + k * 62 + (31 if row % 2 else 0)
            y = jy + 420 - row * 44
            b += f'<ellipse cx="{x}" cy="{y}" rx="30" ry="14" fill="url(#coin)" stroke="#c98a12" stroke-width="3"/>'
    b += f'<text x="{jx+190}" y="{jy+120}" font-family="Arial" font-weight="700" font-size="110" text-anchor="middle" fill="#16695d" opacity=".85">₹</text></g>'
    # coins flowing (periodic payouts)
    for i, (x, y) in enumerate(((800, 360), (880, 330), (960, 315), (1040, 320))):
        b += f'<g><circle cx="{x}" cy="{y+6}" r="30" fill="#000" opacity=".18"/><circle cx="{x}" cy="{y}" r="30" fill="url(#coin)" stroke="#c98a12" stroke-width="4"/><text x="{x}" y="{y+12}" font-family="Arial" font-weight="700" font-size="32" text-anchor="middle" fill="#8a5a00">₹</text></g>'
    b += '<path d="M770 420 C880 300 1000 280 1110 330" stroke="#ffe08a" stroke-width="6" fill="none" stroke-dasharray="14 14" opacity=".8"/>'
    # calendar with ticked months
    kx, ky = 1100, 360
    b += f'<g filter="url(#sh)"><rect x="{kx}" y="{ky}" width="340" height="300" rx="26" fill="url(#cal)"/>'
    b += f'<path d="M{kx} {ky+26} a26 26 0 0 1 26 -26 h288 a26 26 0 0 1 26 26 v44 h-340 z" fill="#e2611b"/>'
    b += f'<rect x="{kx+70}" y="{ky-24}" width="18" height="50" rx="9" fill="#2b3a55"/><rect x="{kx+252}" y="{ky-24}" width="18" height="50" rx="9" fill="#2b3a55"/>'
    for r in range(3):
        for c in range(4):
            x, y = kx + 30 + c * 74, ky + 100 + r * 62
            b += f'<rect x="{x}" y="{y}" width="60" height="46" rx="10" fill="#d8ebe6"/>'
            if (r * 4 + c) % 3 == 0:
                b += f'<path d="M{x+16} {y+24} l10 10 l20 -20" stroke="#16a34a" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    b += '</g>'
    # ring: 90% open, 10% kept
    rx, ry, rr = 1270, 190, 90
    import math as _m
    a = 2 * _m.pi * 0.9
    ex, ey = rx + rr * _m.sin(a), ry - rr * _m.cos(a)
    b += f'<g filter="url(#sh)"><circle cx="{rx}" cy="{ry}" r="{rr}" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width="34"/>'
    b += f'<path d="M{rx} {ry-rr} A{rr} {rr} 0 1 1 {ex:.1f} {ey:.1f}" fill="none" stroke="#ffd76a" stroke-width="34"/>'
    b += f'<path d="M{ex:.1f} {ey:.1f} A{rr} {rr} 0 0 1 {rx} {ry-rr}" fill="none" stroke="#ff8a5b" stroke-width="34"/></g>'
    svg("2026-12-19-epfo-withdrawal-rules-swp", d, b)


import sys

ALL = {f.__name__: f for f in (upi, cinema, school, whatsapp, transcribe, idcard, pfsavings)}
names = sys.argv[1:] or list(ALL)
for n in names:
    ALL[n]()
print("drew", ", ".join(names), "into", OUT)
