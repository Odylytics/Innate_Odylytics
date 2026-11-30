#!/usr/bin/env python3
"""Illustration for the Problem slide: (1) a fake 'Security Update' app asks for full control, (2) the transfer taps itself.
Own drawing, not a real app. Writes fraud-phones.svg + fraud-phones.png (rsvg-convert). Run: python3 tools/assets/fraud-phones.py"""
import os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, PPI = 700, 540, 200            # 200 px = 1 inch on the slide
INK, RED, GREY, LINE = '#071A1C', '#D92D20', '#5E7377', '#C9D8D5'
FONT = "Helvetica Neue, Helvetica, Arial, sans-serif"
o = []
def add(s): o.append(s)

def phone(x, y, w=300, h=520):
    add('<rect x="%d" y="%d" width="%d" height="%d" rx="40" fill="%s"/>' % (x, y, w, h, INK))
    add('<rect x="%d" y="%d" width="%d" height="%d" rx="31" fill="#FFFFFF"/>' % (x + 9, y + 9, w - 18, h - 18))
    add('<rect x="%d" y="%d" width="70" height="14" rx="7" fill="%s"/>' % (x + w / 2 - 35, y + 18, INK))   # camera pill

def text(x, y, s, size=15, weight='400', fill=INK, anchor='start'):
    add('<text x="%d" y="%d" font-family="%s" font-size="%d" font-weight="%s" fill="%s" text-anchor="%s">%s</text>' % (x, y, FONT, size, weight, fill, anchor, s))

def ripple(cx, cy, r=26, dot=True):
    add('<circle cx="%d" cy="%d" r="%d" fill="%s" fill-opacity=".16"/>' % (cx, cy, r + 14, RED))
    add('<circle cx="%d" cy="%d" r="%d" fill="none" stroke="%s" stroke-width="3"/>' % (cx, cy, r, RED))
    if dot: add('<circle cx="%d" cy="%d" r="7" fill="%s"/>' % (cx, cy, RED))

add('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">' % (W, H, W, H))
add('<defs><filter id="sh" x="-20%%" y="-20%%" width="140%%" height="150%%"><feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#000" flood-opacity=".18"/></filter></defs>')

# ---------- phone 1: the fake update asks for full control
px, py = 20, 10
phone(px, py)
add('<rect x="%d" y="%d" width="282" height="502" rx="31" fill="#EEF2F3"/>' % (px + 9, py + 9))
text(px + 32, py + 62, '9:41', 14, '700', GREY)
add('<rect x="%d" y="%d" width="244" height="330" rx="22" fill="#FFFFFF" filter="url(#sh)"/>' % (px + 28, py + 100))
add('<circle cx="%d" cy="%d" r="26" fill="#E3E9EA"/>' % (px + 150, py + 148))
add('<circle cx="%d" cy="%d" r="9" fill="none" stroke="%s" stroke-width="5"/>' % (px + 150, py + 148, GREY))
text(px + 150, py + 208, 'Security Update', 21, '700', INK, 'middle')
text(px + 150, py + 234, 'wants full control of your device', 14, '400', GREY, 'middle')
for i, t in enumerate(('View and control the screen', 'Observe your actions', 'Perform taps and swipes')):
    add('<circle cx="%d" cy="%d" r="4" fill="%s"/>' % (px + 56, py + 274 + i * 28, RED))
    text(px + 70, py + 279 + i * 28, t, 14, '400', INK)
ripple(px + 196, py + 390, 34, False)
text(px + 100, py + 396, 'DENY', 15, '700', GREY, 'middle')
add('<rect x="%d" y="%d" width="108" height="42" rx="21" fill="%s"/>' % (px + 142, py + 369, RED))
text(px + 196, py + 396, 'ALLOW', 15, '700', '#FFFFFF', 'middle')

# ---------- phone 2: the transfer taps itself
qx, qy = 380, 10
phone(qx, qy)
add('<rect x="%d" y="%d" width="282" height="502" rx="31" fill="#FFFFFF"/>' % (qx + 9, qy + 9))
add('<rect x="%d" y="%d" width="282" height="40" fill="%s"/>' % (qx + 9, qy + 50, RED))
add('<circle cx="%d" cy="%d" r="6" fill="#FFFFFF"/>' % (qx + 36, qy + 70))
text(qx + 50, qy + 75, 'Remote control active', 14, '700', '#FFFFFF')
text(qx + 32, qy + 128, 'Transfer', 17, '700', INK)
text(qx + 32, qy + 168, '50,000,000 VND', 26, '700', INK)
text(qx + 32, qy + 194, 'To: unknown account', 13, '400', GREY)
for i in range(6):
    add('<circle cx="%d" cy="%d" r="8" fill="%s"/>' % (qx + 66 + i * 34, qy + 232, INK))
keys = []
for r in range(4):
    for c in range(3):
        kx, ky = qx + 34 + c * 82, qy + 262 + r * 56
        add('<rect x="%d" y="%d" width="70" height="46" rx="12" fill="#F1F5F5" stroke="%s" stroke-width="1.2"/>' % (kx, ky, LINE))
        d = '1234567890'[r * 3 + c] if r * 3 + c < 9 else ('' if c == 0 else ('0' if c == 1 else ''))
        if d: text(kx + 35, ky + 31, d, 20, '600', INK, 'middle')
        keys.append((kx + 35, ky + 23))
for i in (2, 3, 8, 10):   # scattered taps: 3, 4, 9, 0
    ripple(keys[i][0], keys[i][1], 22, False)
# ghost pointer near the last tap
x0, y0 = keys[10][0] + 8, keys[10][1] + 8
add('<polygon points="%d,%d %d,%d %d,%d %d,%d" fill="%s" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>' % (x0, y0, x0 + 4, y0 + 40, x0 + 15, y0 + 29, x0 + 33, y0 + 29, RED))

add('</svg>')
svg = os.path.join(HERE, 'fraud-phones.svg'); png = os.path.join(HERE, 'fraud-phones.png')
open(svg, 'w').write('\n'.join(o))
subprocess.run(['rsvg-convert', '-w', str(W * 2), svg, '-o', png], check=True)
print(W / PPI, H / PPI)
