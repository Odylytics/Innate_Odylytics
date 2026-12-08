# Restyles qr-innate.png (same modules, same link) as dots with rounded finder squares. Run from the repo root.
from PIL import Image, ImageDraw

src = Image.open('tools/assets/qr-innate.png').convert('L')
dark = src.point(lambda v: 255 if v < 128 else 0)
x0, y0, x1, y1 = dark.getbbox()
run = next(i for i in range(x0, x1) if not dark.getpixel((i, y0))) - x0  # top edge of a finder = 7 modules
n = round((x1 - x0) / (run / 7))
step = (x1 - x0) / n
on = [[bool(dark.getpixel((int(x0 + (c + .5) * step), int(y0 + (r + .5) * step)))) for c in range(n)] for r in range(n)]

M, K, Q, INK = 40, 2, 2, (7, 26, 28, 255)  # px per module, supersampling, quiet zone in modules
u = M * K
img = Image.new('RGBA', ((n + 2 * Q) * u, (n + 2 * Q) * u), (255, 255, 255, 0))
d = ImageDraw.Draw(img)
finders = [(0, 0), (0, n - 7), (n - 7, 0)]
for r in range(n):
    for c in range(n):
        if on[r][c] and not any(fr <= r < fr + 7 and fc <= c < fc + 7 for fr, fc in finders):
            x, y, pad = (c + Q) * u, (r + Q) * u, u * .05
            d.ellipse((x + pad, y + pad, x + u - pad, y + u - pad), fill=INK)
for fr, fc in finders:
    x, y = (fc + Q) * u, (fr + Q) * u
    for inset, radius, fill in ((0, 2.2, INK), (1, 1.4, (255, 255, 255, 0)), (2, .9, INK)):
        d.rounded_rectangle((x + inset * u, y + inset * u, x + (7 - inset) * u, y + (7 - inset) * u), radius=radius * u, fill=fill)
img.resize((img.width // K, img.height // K), Image.LANCZOS).save('tools/assets/qr-innate-round.png')
print('modules', n)
