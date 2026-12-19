"""The campfire's flicker: its accepted drawing, framed as the album box, and its flames bent
into a loop of frames side by side (assets/art/decor/campfire.png).

Usage: python3 flicker.py campfire.png ../../art/decor/campfire.png
then python3 assets/sources/album-tone-2026-12-08/tone.py from the repository root, which lifts
the sheet to stand beside the friends, and pnpm run assets:webp.
Needs Pillow. Each frame keeps every pixel below the flames (stones, logs, embers) as drawn; the
flames above sway, still at their foot and most at their tips, each tongue at its own phase.
"""
import colorsys
import math
import sys
from PIL import Image

FRAMES = 10
FRAME = (192, 207)  # three times the yard's 64 x 69 box
WORK = 2  # bent at twice the frame size, then scaled down
SWAY, LIFT = 5.7, 5.7  # pixels at the work size, at a flame's tip


def is_flame(p):
    """True for flame, False for anything else drawn, None for the empty background."""
    r, g, b, a = p
    if a < 40:
        return None
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    return 0.02 <= h <= 0.17 and s >= 0.35 and v >= 0.80


def framed(source):
    """The drawing on the box: the stone ring as wide as the box, its foot where the old one stood."""
    art = source.crop(source.getbbox())
    w, h = FRAME[0] * WORK, FRAME[1] * WORK
    width = w - 4
    height = round(art.height * width / art.width)
    art = art.resize((width, height), Image.LANCZOS)
    canvas = Image.new('RGBA', (w, h))
    canvas.alpha_composite(art, (2, h - round(h * 0.076) - height))
    return canvas


def bend(still):
    px = still.load()
    w, h = still.size
    # Per column, where the flames end: the first drawn pixel from the top that is not flame,
    # taken as the lowest across neighbours so the bend has no seams between columns.
    first = []
    for x in range(w):
        y = next((y for y in range(h) if is_flame(px[x, y]) is False), h)
        first.append(y - 4)
    cut = [min(first[max(0, x - 12) : x + 13]) for x in range(w)]
    top = min((y for x in range(w) for y in range(min(cut[x], h)) if is_flame(px[x, y])), default=0)

    def sample(x, y):
        if x < 0 or y < 0 or x >= w - 1 or y >= h - 1:
            return (0, 0, 0, 0)
        x0, y0 = int(x), int(y)
        fx, fy = x - x0, y - y0
        acc = [0.0] * 4
        for xx, yy, k in ((x0, y0, (1 - fx) * (1 - fy)), (x0 + 1, y0, fx * (1 - fy)), (x0, y0 + 1, (1 - fx) * fy), (x0 + 1, y0 + 1, fx * fy)):
            if yy >= cut[xx] and not is_flame(px[xx, yy]):
                continue
            r, g, b, a = px[xx, yy]
            acc[0] += r * a * k
            acc[1] += g * a * k
            acc[2] += b * a * k
            acc[3] += a * k
        if acc[3] <= 0:
            return (0, 0, 0, 0)
        return (round(acc[0] / acc[3]), round(acc[1] / acc[3]), round(acc[2] / acc[3]), round(acc[3]))

    frames = []
    for n in range(FRAMES):
        t = n / FRAMES
        frame = still.copy()
        fp = frame.load()
        for x in range(w):
            span = max(1, cut[x] - top)
            phase = 2 * math.pi * x / w * 1.4
            for y in range(min(cut[x] + 6, h)):
                rise = max(0.0, min(1.0, (cut[x] - y) / span)) ** 1.6
                dx = SWAY * rise * math.sin(2 * math.pi * t + phase)
                dy = -LIFT * rise * (0.5 + 0.5 * math.sin(4 * math.pi * t + phase + 1.1))
                fp[x, y] = sample(x - dx, y - dy)
        frames.append(frame.resize(FRAME, Image.LANCZOS))
    return frames


def main():
    source, out = sys.argv[1:3]
    frames = bend(framed(Image.open(source).convert('RGBA')))
    strip = Image.new('RGBA', (FRAME[0] * FRAMES, FRAME[1]))
    for n, frame in enumerate(frames):
        strip.alpha_composite(frame, (FRAME[0] * n, 0))
    strip.save(out, optimize=True)


if __name__ == '__main__':
    main()
