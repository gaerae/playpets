"""Lifts the album's pictures to stand beside the friends: a curve on CIE Lab L only.

Run from the repository root (Pillow only):

    python3 assets/sources/album-tone-2026-12-08/tone.py [--dry-run]

For every sheet an album picture or a collection specimen is cut from (except the discovery
sheets, which `pnpm run art:pack` copies afresh from their sources), it measures L over the opaque
pixels (alpha 245 and over) of the crops cut from it and, when their 95th percentile is under
TARGET, maps L through a monotone curve that
- leaves L 0 to KEEP alone, so outlines and blacks stay where they are;
- lifts the median by MID of the lift and the 95th percentile by the lift, TARGET minus it
  (aimed once more where the sRGB gamut lands it short), at most CAP, so a dark subject (a black
  hat, a brown cricket) keeps its colour;
- keeps L 100 at 100.
Then each drawing in MATCH is lifted on its own, in its crop, to the reference drawing's mean L,
with L up to 15 kept and its highlights under 97.
a* and b* are kept, alpha is kept exactly, and fully clear pixels keep their bytes. It writes the
sheets in place and each sheet's numbers to tone.json beside this file. A sheet whose pixels are
the ones it last wrote is skipped, so running it again changes nothing.
"""
import hashlib, json, os, re, sys
from PIL import Image, ImageFilter

TARGET, KEEP, MID, CAP = 92.0, 25.0, 0.4, 12.0
# Drawings lifted on their own afterwards, to the reference's mean L (within `within`).
MATCH = {'reference': 'wedding_cake', 'ids': ['ring_box', 'satin_heels'], 'within': 1.0}
GRID = 65
HERE = os.path.dirname(os.path.abspath(__file__))
RECORD = os.path.join(HERE, 'tone.json')

# sRGB (D65) and CIE Lab.
WHITE = (0.95047, 1.0, 1.08883)
EPS, KAPPA = 216 / 24389, 24389 / 27


def lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def gam(v):
    v = min(1.0, max(0.0, v))
    return 12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055


def f(t):
    return t ** (1 / 3) if t > EPS else (KAPPA * t + 16) / 116


def finv(t):
    return t ** 3 if t ** 3 > EPS else (116 * t - 16) / KAPPA


def to_lab(r, g, b):
    r, g, b = lin(r), lin(g), lin(b)
    x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / WHITE[0]
    y = 0.2126729 * r + 0.7151522 * g + 0.0721750 * b
    z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / WHITE[2]
    return 116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))


def from_lab(L, a, b):
    fy = (L + 16) / 116
    x, y, z = finv(fy + a / 500) * WHITE[0], finv(fy), finv(fy - b / 200) * WHITE[2]
    return (gam(3.2404542 * x - 1.5371385 * y - 0.4985314 * z),
            gam(-0.9692660 * x + 1.8760108 * y + 0.0415560 * z),
            gam(0.0556434 * x - 0.2040259 * y + 1.0572252 * z))


LIGHTNESS = None


def lightness(r, g, b):
    global LIGHTNESS
    if LIGHTNESS is None:
        LIGHTNESS = [lin(c / 255) for c in range(256)]
    y = 0.2126729 * LIGHTNESS[r] + 0.7151522 * LIGHTNESS[g] + 0.0721750 * LIGHTNESS[b]
    return 116 * f(y) - 16


def stats(img, crops):
    """Mean and percentiles of L over the opaque pixels of each crop (overlaps count twice)."""
    hist = {}
    for x, y, w, h in crops:
        region = img.crop((x, y, x + w, y + h))
        for count, (r, g, b, a) in region.getcolors(region.width * region.height):
            if a >= 245:
                hist[(r, g, b)] = hist.get((r, g, b), 0) + count
    samples = sorted((lightness(*rgb), n) for rgb, n in hist.items())
    total = sum(n for _, n in samples)

    def pct(p):
        run = 0
        for value, n in samples:
            run += n
            if run >= p * total:
                return value
        return samples[-1][0]

    mean = sum(v * n for v, n in samples) / total
    return {'mean': round(mean, 1), 'p05': round(pct(0.05), 1), 'p50': round(pct(0.5), 1),
            'p95': round(pct(0.95), 1), 'p99': round(pct(0.99), 1)}


def curve(xs, ys):
    """Monotone cubic (Fritsch-Carlson) through the points, with slope 1 up to the second one."""
    h = [xs[i + 1] - xs[i] for i in range(len(xs) - 1)]
    d = [(ys[i + 1] - ys[i]) / h[i] for i in range(len(h))]
    m = [1.0, 1.0] + [0.0] * (len(xs) - 2)
    for i in range(2, len(xs) - 1):
        if d[i - 1] * d[i] > 0:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    m[-1] = d[-1]

    def at(x):
        i = max(0, min(len(h) - 1, next((k for k in range(len(h)) if x <= xs[k + 1]), len(h) - 1)))
        t = (x - xs[i]) / h[i]
        return ((2 * t ** 3 - 3 * t ** 2 + 1) * ys[i] + (t ** 3 - 2 * t ** 2 + t) * h[i] * m[i]
                + (-2 * t ** 3 + 3 * t ** 2) * ys[i + 1] + (t ** 3 - t ** 2) * h[i] * m[i + 1])

    return at


def tone(img, xs, ys):
    at = curve(xs, ys)

    def lab(r, g, b):
        L, a, bb = to_lab(r, g, b)
        return from_lab(at(L), a, bb)

    rgb = img.convert('RGB').filter(ImageFilter.Color3DLUT.generate(GRID, lab)).convert('RGBA')
    rgb.putalpha(img.getchannel('A'))
    return Image.composite(rgb, img, img.getchannel('A').point(lambda a: 255 if a else 0))


def lifted(img, crops, before, lift):
    xs, ys = [0.0, KEEP], [0.0, KEEP]
    if before['p50'] > KEEP + 5:
        xs.append(before['p50'])
        ys.append(round(before['p50'] + MID * lift, 2))
    xs += [before['p95'], 100.0]
    ys += [round(before['p95'] + lift, 2), 100.0]
    toned = tone(img, xs, ys)
    return xs, ys, toned, stats(toned, crops)


def album_sheets():
    """Every sheet (relative to assets/art) an album picture or a specimen is cut from, with its crops."""
    sheets = {}

    def add(atlas, crop):
        sheets.setdefault(atlas.replace('.webp', '.png'), []).append([int(round(v)) for v in crop])

    for record in json.load(open('src/art/collection.json')):
        add(record['atlas'], record['crop'])
    catalog = json.load(open('src/content/catalog.json'))
    arts = [k.get('art') for book in ('flowers', 'fish', 'bugs', 'gifts', 'treasures', 'shoots') for k in catalog[book]]
    arts += [k.get('whole') for k in catalog['tracks']]
    for art in arts:
        if not art or not art.endswith('.svg'):
            continue
        text = open(os.path.join('src/art', art)).read()
        sheet = re.search(r'<image[^>]*\shref="art/([^"]+\.webp)"', text)
        inner = re.search(r'<svg[^>]*\swidth="[^"]+"[^>]*\sviewBox="([^"]+)"', text)
        if sheet and inner:
            x, y, w, h = (float(v) for v in inner.group(1).split())
            add(sheet.group(1), [max(0, x), max(0, y), w, h])
    # `pnpm run art:pack` copies the discovery sheets (the yard's trees among them) afresh from
    # their accepted sources, so a tone written here would not last; they keep their own.
    copied = {source['atlas'] for source in json.load(open('assets/discovery/ART-SOURCES.json'))['sources']}
    for name in copied:
        sheets.pop(name, None)
    for crops in sheets.values():
        crops[:] = [list(c) for c in sorted({tuple(c) for c in crops})]
    return sheets


def histogram(img, crop):
    x, y, w, h = crop
    region = img.crop((x, y, x + w, y + h))
    hist = {}
    for count, (r, g, b, a) in region.getcolors(region.width * region.height):
        if a >= 245:
            value = lightness(r, g, b)
            hist[value] = hist.get(value, 0) + count
    return hist


def mean_of(hist, at=lambda v: v):
    return sum(at(v) * n for v, n in hist.items()) / sum(hist.values())


def match(img, crop, reference):
    """Lifts one drawing until its mean L is the reference's, highlights kept under L 97."""
    hist = histogram(img, crop)
    values = sorted(hist)
    total, run, p50, p95 = sum(hist.values()), 0, None, None
    for v in values:
        run += hist[v]
        if p50 is None and run >= total / 2:
            p50 = v
        if run >= total * 0.95:
            p95 = v
            break

    def points(lift):
        high = min(97.0, p95 + 0.6 * lift)
        return [0.0, 15.0, p50, p95, 100.0], [0.0, 15.0, min(p50 + lift, high - 1), high, 100.0]

    goal, low, high = reference - 0.5, 0.0, 40.0
    for _ in range(30):
        lift = (low + high) / 2
        if mean_of(hist, curve(*points(lift))) < goal:
            low = lift
        else:
            high = lift
    xs, ys = points(round(low, 2))
    x, y, w, h = crop
    region = img.crop((x, y, x + w, y + h))
    img.paste(tone(region, xs, ys), (x, y))
    return {'lift': round(low, 1), 'anchors': [[round(a, 1), round(b, 1)] for a, b in zip(xs, ys)]}


def pixels(img):
    return hashlib.sha256(img.tobytes()).hexdigest()


def main():
    dry = '--dry-run' in sys.argv
    record = json.load(open(RECORD)) if os.path.exists(RECORD) else {}
    done = record.get('sheets', {})
    out = {'target': TARGET, 'keep': KEEP, 'mid': MID, 'cap': CAP, 'match': MATCH, 'sheets': {}}
    for name, crops in sorted(album_sheets().items()):
        path = os.path.join('assets/art', name)
        img = Image.open(path).convert('RGBA')
        if done.get(name, {}).get('toned') == pixels(img):
            out['sheets'][name] = done[name]
            print(f'{name:46s} already toned')
            continue
        before = stats(img, crops)
        lift = round(min(TARGET - before['p95'], CAP), 1)
        if lift < 0.5:
            print(f'{name:46s} L95 {before["p95"]:5.1f}, kept')
            continue
        xs, ys, toned, after = lifted(img, crops, before, lift)
        # Colours past the sRGB gamut and the lookup's grid land a little short: aim once more.
        if after['p95'] < TARGET - 0.3 and lift < CAP:
            lift = round(min(CAP, lift + TARGET - after['p95']), 1)
            xs, ys, toned, after = lifted(img, crops, before, lift)
        out['sheets'][name] = {
            'untoned': pixels(img), 'toned': pixels(toned), 'before': before, 'after': after,
            'lift': lift, 'capped': lift == CAP, 'anchors': [[x, y] for x, y in zip(xs, ys)],
        }
        print(f'{name:46s} L95 {before["p95"]:5.1f} -> {after["p95"]:5.1f}, mean {before["mean"]:5.1f} -> {after["mean"]:5.1f}'
              + (' (capped)' if lift == CAP else ''))
        if not dry:
            toned.save(path, optimize=True)
    # The owner asked for these to be as light as the lace cake they are set out beside.
    specimens = {r['id']: r for r in json.load(open('src/art/collection.json'))}
    ref = specimens[MATCH['reference']]
    reference = mean_of(histogram(Image.open(os.path.join('assets/art', ref['atlas'].replace('.webp', '.png'))).convert('RGBA'), ref['crop']))
    for id_ in MATCH['ids']:
        spec = specimens[id_]
        name = spec['atlas'].replace('.webp', '.png')
        path = os.path.join('assets/art', name)
        img = Image.open(path).convert('RGBA')
        before = mean_of(histogram(img, spec['crop']))
        if reference - before <= MATCH['within']:
            print(f'{id_:46s} L mean {before:5.1f}, beside {reference:5.1f}, kept')
            continue
        entry = match(img, spec['crop'], reference)
        after = mean_of(histogram(img, spec['crop']))
        entry.update({'reference': MATCH['reference'], 'before': round(before, 1), 'after': round(after, 1)})
        sheet = out['sheets'].setdefault(name, {'untoned': pixels(Image.open(path).convert('RGBA')), 'lift': 0, 'capped': False})
        sheet.setdefault('matched', {})[id_] = entry
        sheet['toned'] = pixels(img)
        print(f'{id_:46s} L mean {before:5.1f} -> {after:5.1f}, beside {reference:5.1f}')
        if not dry:
            img.save(path, optimize=True)
    # Nothing new leaves the record as it is (Oxfmt keeps its layout).
    if not dry and out != record:
        with open(RECORD, 'w') as fh:
            json.dump(out, fh, indent=2)
            fh.write('\n')


if __name__ == '__main__':
    main()
