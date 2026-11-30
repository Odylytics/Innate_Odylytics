#!/usr/bin/env python3
"""Exploded isometric stack for the deck (slide 'AI and research basis').
Writes arch-stack.svg, arch-stack.png (via rsvg-convert) and arch-labels.json (label anchors in inches).
Run: python3 tools/assets/arch-stack.py"""
import json, math, subprocess, os

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, PPI = 1640, 1060, 200          # canvas px; 200 px = 1 inch on the slide
CX, CY = 860, 640
UX, UY, UZ = 88, 36, 62          # iso unit vectors (30 degrees)
INK, JADE, MINT, STONE, MUTED = '#071A1C', '#11B88F', '#63E6BE', '#DDE8E5', '#52666A'
LINE = '#5E7377'
CORAL, AMBER = '#FF7A6B', '#F5B941'

def P(x, y, z): return (CX + (x - y) * UX, CY + (x + y) * UY - z * UZ)
def pts(ps): return ' '.join('%.1f,%.1f' % p for p in ps)
out = []
def add(s): out.append(s)

def poly(ps, fill, stroke=LINE, sw=1.6, extra=''):
    add('<polygon points="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linejoin="round" %s/>' % (pts(ps), fill, stroke, sw, extra))

def slab(x0, y0, z0, w, d, h, top='#FFFFFF', left='#E8EFED', right='#D3DFDC', stroke=LINE, sw=1.6, topop=1):
    z1 = z0 + h
    poly([P(x0, y0 + d, z0), P(x0 + w, y0 + d, z0), P(x0 + w, y0 + d, z1), P(x0, y0 + d, z1)], left, stroke, sw)
    poly([P(x0 + w, y0 + d, z0), P(x0 + w, y0, z0), P(x0 + w, y0, z1), P(x0 + w, y0 + d, z1)], right, stroke, sw)
    poly([P(x0, y0, z1), P(x0 + w, y0, z1), P(x0 + w, y0 + d, z1), P(x0, y0 + d, z1)], top, stroke, sw, 'fill-opacity="%s"' % topop)

def rect_top(x, y, w, d, z, fill, stroke='none', sw=1, op=1):
    poly([P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)], fill, stroke, sw, 'fill-opacity="%s"' % op)

def ellipse_top(x, y, r, z, fill, stroke='none', sw=2, op=1):
    # circle on the top plane = iso ellipse; approximate with 28-gon
    ps = [P(x + r * math.cos(t * math.pi / 14), y + r * math.sin(t * math.pi / 14), z) for t in range(28)]
    poly(ps, fill, stroke, sw, 'fill-opacity="%s"' % op)

add('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">' % (W, H, W, H))
add('<defs><filter id="glow" x="-30%%" y="-30%%" width="160%%" height="160%%"><feGaussianBlur stdDeviation="22"/></filter>'
    '<marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="%s"/></marker>'
    '<marker id="ahg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="%s"/></marker></defs>' % (MUTED, JADE))

# geometry: layers (z = height of the underside)
LW, LD = 2.8, 4.8                     # phone-like slab, x by y
lx, ly = -LW / 2, -LD / 2
Z_TOUCH, Z_INNATE, Z_WALLET, Z_CORE = 6.6, 3.4, 0.4, -2.7
IW, ID = 3.6, 5.6                     # the Innate pane is larger so it reads as a screen across the whole stack
ix, iy = -IW / 2, -ID / 2

# ---- draw order: back to front = bottom to top
# 4 core
slab(lx - 0.2, ly - 0.2, Z_CORE, LW + 0.4, LD + 0.4, 0.45)
for k in range(1, 6):   # grid on the core slab
    a, b = P(lx - 0.2, ly - 0.2 + k * (LD + 0.4) / 6, Z_CORE + 0.45), P(lx + LW + 0.2, ly - 0.2 + k * (LD + 0.4) / 6, Z_CORE + 0.45)
    add('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="1" stroke-opacity=".55"/>' % (a[0], a[1], b[0], b[1], LINE))
# 3 wallet app: three check bars
slab(lx, ly, Z_WALLET, LW, LD, 0.22)
for i in range(3):
    yy = ly + 0.5 + i * 1.3
    rect_top(lx + 0.4, yy, 2.0, 0.8, Z_WALLET + 0.22, '#F1F6F5', LINE, 1.2)
    ellipse_top(lx + 0.85, yy + 0.4, 0.2, Z_WALLET + 0.22, 'none', LINE, 1.6)
    rect_top(lx + 1.3, yy + 0.26, 0.9, 0.12, Z_WALLET + 0.22, LINE, 'none', 1, .45)
    rect_top(lx + 1.3, yy + 0.46, 0.6, 0.1, Z_WALLET + 0.22, LINE, 'none', 1, .3)

# connectors between slabs (exploded view): dashed verticals at the four corners
def connectors(z_hi, z_lo, w, d, x, y, col=LINE):
    for cx_, cy_ in ((x, y + d), (x + w, y + d), (x + w, y)):
        a, b = P(cx_, cy_, z_hi), P(cx_, cy_, z_lo)
        add('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="1.3" stroke-dasharray="5 7" stroke-opacity=".7"/>' % (a[0], a[1], b[0], b[1], col))
connectors(Z_WALLET, Z_CORE + 0.45, LW, LD, lx, ly)

# 2 Innate pane: glow + glass slab
g = [P(ix, iy, Z_INNATE + 0.1), P(ix + IW, iy, Z_INNATE + 0.1), P(ix + IW, iy + ID, Z_INNATE + 0.1), P(ix, iy + ID, Z_INNATE + 0.1)]
add('<polygon points="%s" fill="%s" fill-opacity=".55" filter="url(#glow)"/>' % (pts(g), MINT))
slab(ix, iy, Z_INNATE, IW, ID, 0.14, top=MINT, left='#8FE9CF', right='#4FCBA6', stroke=JADE, sw=2.6, topop=.5)
# scan grid on the pane
for k in range(1, 8):
    a, b = P(ix, iy + k * ID / 8, Z_INNATE + 0.14), P(ix + IW, iy + k * ID / 8, Z_INNATE + 0.14)
    add('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="1" stroke-opacity=".45"/>' % (a[0], a[1], b[0], b[1], JADE))
for k in range(1, 5):
    a, b = P(ix + k * IW / 5, iy, Z_INNATE + 0.14), P(ix + k * IW / 5, iy + ID, Z_INNATE + 0.14)
    add('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="1" stroke-opacity=".45"/>' % (a[0], a[1], b[0], b[1], JADE))
# three check lenses on the pane (numbered in the slide text layer)
lens = []
for i in range(3):
    cy_ = iy + 1.3 + i * 1.5
    ellipse_top(0, cy_, 0.5, Z_INNATE + 0.15, '#FFFFFF', JADE, 2.4, .9)
    ellipse_top(0, cy_, 0.24, Z_INNATE + 0.15, JADE, 'none', 1, .85)
    lens.append(P(0, cy_, Z_INNATE + 0.15))
connectors(Z_INNATE, Z_WALLET + 0.22, IW, ID, ix, iy, JADE)

# 1 touch layer with keypad and finger taps
slab(lx, ly, Z_TOUCH, LW, LD, 0.22)
kx0, ky0 = lx + 0.3, ly + 0.4
keys = []
for r in range(4):
    for c in range(3):
        x, y = kx0 + c * 0.8, ky0 + r * 1.0
        rect_top(x, y, 0.6, 0.78, Z_TOUCH + 0.22, '#F1F6F5', LINE, 1.1)
        keys.append((x, y))
for (x, y) in (keys[1], keys[7], keys[3], keys[10]):     # four taps: rhythm = where, how long, how far apart
    ellipse_top(x + 0.3, y + 0.39, 0.17, Z_TOUCH + 0.22, JADE, 'none', 1, .95)
    ellipse_top(x + 0.3, y + 0.39, 0.36, Z_TOUCH + 0.22, 'none', JADE, 1.8, .7)
connectors(Z_TOUCH, Z_INNATE + 0.14, LW, LD, lx, ly)

# signal arrows: touch -> Innate (data), Innate -> wallet (decision)
a, b = P(lx + LW + 0.05, ly + 0.2, Z_TOUCH), P(lx + LW + 0.05, ly + 0.2, Z_INNATE + 0.3)
a2, b2 = P(0, ly + LD + 0.35, Z_TOUCH + 0.1), P(0, ly + LD + 0.35, Z_INNATE + 0.3)
add('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="3" marker-end="url(#ahg)"/>' % (a2[0] - 0, a2[1], b2[0], b2[1] + 8, JADE))
d1, d2 = P(0, iy + ID + 0.4, Z_INNATE + 0.0), P(0, iy + ID + 0.4, Z_WALLET + 0.5)
add('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="3" marker-end="url(#ahg)"/>' % (d1[0], d1[1], d2[0], d2[1] - 6, JADE))
# decision dots next to that arrow
for i, c in enumerate((JADE, AMBER, CORAL)):
    px, py = d1[0] + 46, (d1[1] + d2[1]) / 2 - 38 + i * 38
    add('<circle cx="%.1f" cy="%.1f" r="11" fill="%s"/>' % (px, py, c))

# ---- biometric data cards (left): flat charts, dashed feed lines into the Innate pane
def card(x, y, w, h):
    add('<rect x="%d" y="%d" width="%d" height="%d" rx="14" fill="#FFFFFF" stroke="%s" stroke-width="1.6"/>' % (x, y, w, h, LINE))
cards = []
cw, ch = 300, 170
cx0 = 24
ys = [150, 395, 640]
for i, y in enumerate(ys):
    card(cx0, y, cw, ch); cards.append((cx0, y))
# 1 hold time bars
bx = cx0 + 34
for k, hh in enumerate((70, 112, 52, 96, 82)):
    add('<rect x="%d" y="%d" width="30" height="%d" rx="4" fill="%s" fill-opacity="%s"/>' % (bx + k * 48, ys[0] + ch - 30 - hh, hh, JADE, 1 if k in (1, 3) else .35))
# 2 gaps between taps: ticks on a timeline
ty = ys[1] + ch / 2
add('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="%s" stroke-width="2"/>' % (cx0 + 30, ty, cx0 + cw - 30, ty, LINE))
xs = [cx0 + 48, cx0 + 105, cx0 + 142, cx0 + 215, cx0 + 252]
for k, x in enumerate(xs):
    add('<circle cx="%d" cy="%d" r="9" fill="%s"/>' % (x, ty, JADE))
for k in range(4):
    mx = (xs[k] + xs[k + 1]) / 2
    add('<path d="M%d,%d q%d,-34 %d,0" fill="none" stroke="%s" stroke-width="2"/>' % (xs[k] + 8, ty - 14, (xs[k + 1] - xs[k] - 16) / 2, xs[k + 1] - xs[k] - 16, LINE))
# 3 landing spots on a key
kx, ky, kw_, kh = cx0 + 100, ys[2] + 30, 100, 110
add('<rect x="%d" y="%d" width="%d" height="%d" rx="14" fill="#F1F6F5" stroke="%s" stroke-width="1.6"/>' % (kx, ky, kw_, kh, LINE))
for (dx_, dy_) in ((-14, -18), (-6, -6), (-18, 8), (4, -14), (-10, 14), (10, 2), (-2, 20)):
    add('<circle cx="%d" cy="%d" r="6" fill="%s" fill-opacity=".85"/>' % (kx + kw_ / 2 + dx_ * 1.3, ky + kh / 2 + dy_ * 1.3, JADE))
# feed lines from cards to the Innate pane's left edge
tgt = P(ix, iy + ID * 0.5, Z_INNATE + 0.07)
for (x, y) in cards:
    add('<path d="M%d,%d C %d,%d %d,%d %.1f,%.1f" fill="none" stroke="%s" stroke-width="2.4" stroke-dasharray="3 9" stroke-linecap="round" marker-end="url(#ahg)"/>'
        % (x + cw, y + ch / 2, x + cw + 130, y + ch / 2, tgt[0] - 150, tgt[1], tgt[0] - 6, tgt[1], JADE))

add('</svg>')
svg = os.path.join(HERE, 'arch-stack.svg'); png = os.path.join(HERE, 'arch-stack.png')
open(svg, 'w').write('\n'.join(out))
subprocess.run(['rsvg-convert', '-w', str(W), '-b', '#F5FBF9', svg, '-o', png], check=True)

def inch(p): return [round(p[0] / PPI, 3), round(p[1] / PPI, 3)]
labels = {
    'size': [W / PPI, H / PPI],
    'cards': [inch((x, y)) for x, y in cards], 'card_wh': [cw / PPI, ch / PPI],
    'lens': [inch(p) for p in lens],
    'layers': {
        'touch': inch(P(lx + LW, ly, Z_TOUCH + 0.11)), 'innate': inch(P(ix + IW, iy, Z_INNATE + 0.07)),
        'wallet': inch(P(lx + LW, ly, Z_WALLET + 0.11)), 'core': inch(P(lx + LW + 0.2, ly - 0.2, Z_CORE + 0.22)),
    },
    'decision': inch((d1[0] + 46, (d1[1] + d2[1]) / 2)),
}
json.dump(labels, open(os.path.join(HERE, 'arch-labels.json'), 'w'), indent=1)
print(json.dumps(labels))
