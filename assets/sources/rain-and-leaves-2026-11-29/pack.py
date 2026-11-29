# Makes the drawings of the rainy season and the falling leaves (2026-11-29) from the paintings
# beside this file, saved as assets/art/rain-and-leaves/<id>.png, and writes rain-and-leaves.json
# beside this file with each one's size in pixels and its foot (the share of its height where the
# painting ends). Run from the repository root with a Python that has Pillow:
# python3 assets/sources/rain-and-leaves-2026-11-29/pack.py
#
# - Each painting keeps its largest opaque piece (and the soft edge beside it), so a stray speck
#   the generator left goes; its faint halo is cleared (alpha under 50 to 0) and the generator's
#   top alpha (253) is made whole (245 and over to 255). Only those steps touch pixels.
# - The album specimens, the gifts and the leaf pile are cropped to their silhouette with a margin
#   and scaled so the longer side is at most MOST pixels; src/art/collection.json cuts the whole
#   picture of each specimen and gift, and pnpm run art:pack writes their wrappers and WebP.
# - The leaf pile is no album kind: this script writes its wrapper,
#   src/art/rain-and-leaves/leaf_pile.svg, at the size events.json gives it.
# - The planted patch (patch-lacecap_hydrangea.png) joins the other patches on their one sheet:
#   ../flower-patches-2026-11-27/pack.py packs it.
import json
import pathlib
from PIL import Image

HERE = pathlib.Path(__file__).parent
OUT = pathlib.Path('assets/art/rain-and-leaves')
MOST = 640
MARGIN = 14
KINDS = ['lacecap_hydrangea', 'pale_chub', 'garden_snail', 'tree_frog', 'umbrella_stand', 'leaf_rake', 'leaf_pile']


def piece(path):
    im = Image.open(path).convert('RGBA')
    w, h = im.size
    alpha = im.getchannel('A').load()
    seen = bytearray(w * h)
    best = []
    for sy in range(0, h, 3):
        for sx in range(0, w, 3):
            if alpha[sx, sy] <= 60 or seen[sy * w + sx]:
                continue
            stack, comp = [(sx, sy)], []
            seen[sy * w + sx] = 1
            while stack:
                x, y = stack.pop()
                comp.append((x, y))
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and alpha[nx, ny] > 60:
                        seen[ny * w + nx] = 1
                        stack.append((nx, ny))
            if len(comp) > len(best):
                best = comp
    keep = bytearray(w * h)
    for x, y in best:
        keep[y * w + x] = 1
    src, out = im.load(), Image.new('RGBA', (w, h))
    dst = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            if a < 50:
                continue
            near = any(
                0 <= x + dx < w and 0 <= y + dy < h and keep[(y + dy) * w + x + dx]
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
            )
            if keep[y * w + x] or (a <= 60 and near):
                dst[x, y] = (r, g, b, 255 if a >= 245 else a)
    return out


def wrapper(path, w, h, href, sheet, clip):
    sw, sh = sheet
    path.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}"><svg width="{w:g}" height="{h:g}" '
        f'viewBox="0 0 {sw} {sh}" overflow="hidden"><defs><clipPath id="{clip}"><rect x="0" y="0" width="{sw}" '
        f'height="{sh}"/></clipPath></defs><image href="{href}" width="{sw}" height="{sh}" '
        f'clip-path="url(#{clip})"/></svg></svg>\n'
    )


OUT.mkdir(parents=True, exist_ok=True)
sizes = {}
for kind in KINDS:
    im = piece(HERE / f'{kind}.png')
    x0, y0, x1, y1 = im.getbbox()
    im = im.crop((max(0, x0 - MARGIN), max(0, y0 - MARGIN), min(im.width, x1 + MARGIN), min(im.height, y1 + MARGIN)))
    scale = min(1, MOST / max(im.size))
    if scale < 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    im.save(OUT / f'{kind}.png', optimize=True)
    bottom = im.getbbox()[3]
    sizes[kind] = {'size': list(im.size), 'foot': round(bottom / im.height, 3)}
    print(kind, im.size, sizes[kind]['foot'])

# The leaf pile at the size the event gives it (events.json "piles"), 64 units across.
pw, ph = sizes['leaf_pile']['size']
pile = [64, round(64 * ph / pw, 2)]
sizes['leaf_pile']['units'] = pile
pathlib.Path('src/art/rain-and-leaves').mkdir(parents=True, exist_ok=True)
wrapper(pathlib.Path('src/art/rain-and-leaves/leaf_pile.svg'), *pile, 'art/rain-and-leaves/leaf_pile.webp', (pw, ph), 'leaf-pile')
print('leaf_pile units', pile)
(HERE / 'rain-and-leaves.json').write_text(json.dumps(sizes, indent=1) + '\n')
