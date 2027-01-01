"""Builds the moving pictures of the README from the guide's own art and from real recordings.

    python scripts/readme/media.py <frames folder> [hero signs banners spanish tours ...]

Needs Pillow and NumPy. Each animation in images/readme/ has a still twin for readers who prefer reduced motion.
The lettering uses Georgia and Segoe UI when they are installed, or the fonts named in README_SERIF and README_SANS.
"""
import math
import os
import pathlib
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
DOCS, OUT = ROOT / 'docs', ROOT / 'images' / 'readme'
FRAMES = pathlib.Path(sys.argv[1])
SERIF = os.environ.get('README_SERIF', 'georgiaz.ttf')
SERIF_UP = os.environ.get('README_SERIF_UP', 'georgiab.ttf')
SANS = os.environ.get('README_SANS', 'segoeuib.ttf')
NAVY, CREAM, PEACH, MINT = (9, 26, 40), (255, 246, 230), (255, 190, 138), (143, 240, 210)
font = lambda name, size: ImageFont.truetype(name, size)
ease = lambda t: t * t * (3 - 2 * t)


def save(name, frames, durations, quality=62, still=0):
    OUT.mkdir(parents=True, exist_ok=True)
    f = OUT / f'{name}.webp'
    frames[0].save(f, save_all=True, append_images=frames[1:], duration=durations, loop=0, quality=quality, method=4)
    frames[still].save(OUT / f'{name}-still.webp', quality=84, method=6)
    print(f'{name}: {len(frames)} frames, {frames[0].size}, {f.stat().st_size / 1e6:.2f} MB', flush=True)


def shade(size, solid, clear, strength=0.94):
    """Dark veil from the left edge, so the lettering reads on any picture."""
    w, h = size
    x = np.linspace(0, 1, w)
    a = np.clip((clear - x) / (clear - solid), 0, 1)
    a = a * a * (3 - 2 * a) * strength * 255
    veil = Image.new('RGBA', size, NAVY + (0,))
    veil.putalpha(Image.fromarray(np.repeat(a[None], h, 0).astype('uint8')))
    return veil


def glow(size, x, y, radius, color, power):
    w, h = size
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.exp(-(((xx - x) ** 2 + (yy - y) ** 2) / (2 * radius**2)))
    return (d[..., None] * np.array(color) * power).astype('float32')


def screen(base, light):
    return 255 - (255 - base) * (1 - np.clip(light, 0, 255) / 255)


HERO = {
    '': ('GTA VI  /  UNOFFICIAL FIELD GUIDE', ['200 missions · 1,007 objectives', '15,605 places on the map', 'English and Spanish, one journal']),
    '-es': ('GTA VI  /  GUÍA NO OFICIAL', ['200 misiones · 1.007 objetivos', '15.605 lugares en el mapa', 'Español e inglés, un solo diario']),
}


def hero(lang=''):
    w, h, n = 1280, 512, 60
    art = Image.open(DOCS / 'covers/keys.webp').convert('RGB')
    sun, tail = (316, 222), glow((w, h), 316, 330, 90, (255, 150, 90), 0.5)
    halo = glow((w, h), *sun, 120, (255, 170, 96), 0.75)
    veil = shade((w, h), 0.0, 0.4, 0.46)
    yy, xx = np.mgrid[0:h, 0:w]
    water = ((yy > 262) & (yy < 372) & (xx < 590)).astype('float32')
    water = np.asarray(Image.fromarray((water * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(16))) / 255.0
    label, lines = HERO[lang]
    title, small, tag = font(SERIF, 104), font(SANS, 17), font(SANS, 25)
    birds = [(random.Random(k).uniform(0, 1), random.Random(k + 9).uniform(36, 118), random.Random(k + 40).uniform(0, 6)) for k in range(5)]
    frames = []
    for i in range(n):
        t, a = i / n, 2 * math.pi * i / n
        z = 1.018 - 0.018 * math.cos(a)
        box = ((1 - 1 / z) * art.width * 0.62, (1 - 1 / z) * art.height * 0.4)
        im = art.transform((w, h), Image.AFFINE, (art.width / w / z, 0, box[0], 0, art.height / h / z, box[1]), Image.BICUBIC)
        p = np.asarray(im).astype('float32')
        ripple = np.sin(yy * 0.9 + 3 * np.sin(xx * 0.021 + a) + 2 * a) * np.sin(xx * 0.05 - a)
        p = screen(p, halo * (0.72 + 0.28 * math.sin(a)) + tail * (0.5 + 0.5 * ripple)[..., None] * water[..., None])
        p = p * (1 + 0.05 * ripple * water)[..., None]
        im = Image.fromarray(np.clip(p, 0, 255).astype('uint8')).convert('RGBA')
        im.alpha_composite(veil)
        d = ImageDraw.Draw(im)
        for x0, y0, ph in birds:
            x, y = ((x0 + t) % 1) * (w * 0.55) - 20, y0 + 8 * math.sin(a + ph)
            f = 5 * math.sin(a * 6 + ph)
            d.line([(x - 10, y - f), (x, y), (x + 10, y - f)], fill=(40, 24, 48, 200), width=2, joint='curve')
        d.text((58, 46), label, font=small, fill=MINT)
        word = Image.new('L', (w, h))
        ImageDraw.Draw(word).text((50, 60), 'Leonida', font=title, fill=255)
        im.paste(Image.new('RGBA', (w, h), (4, 12, 22, 255)), (0, 5), word.filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * 0.75)))
        band = np.exp(-((xx + yy * 0.5 - (t * 1.7 - 0.2) * 760) ** 2) / (2 * 46**2))[..., None]
        ink = np.array(CREAM) * (1 - band) + np.array((255, 176, 120)) * band
        im.paste(Image.fromarray(ink.astype('uint8')), (0, 0), word)
        d.rounded_rectangle((58, 424, 58 + 250, 427), 2, fill=(255, 255, 255, 50))
        d.rounded_rectangle((58, 424, 58 + 250 * ease((t * 3) % 1), 427), 2, fill=PEACH)
        k, u = int(t * 3), (t * 3) % 1
        fade = min(1, u / 0.16, (1 - u) / 0.12)
        line = Image.new('RGBA', (w, h))
        ImageDraw.Draw(line).text((58, 440 + 8 * (1 - ease(max(0, min(1, u / 0.16))))), lines[k], font=tag, fill=CREAM + (int(255 * max(0, fade)),))
        im.alpha_composite(line)
        frames.append(im.convert('RGB'))
    save('hero' + lang, frames, 84, 60, still=8)


def signs():
    """A departures board: every slot turns to the next drawing in a diagonal wave."""
    cols, rows, cell, n = 13, 3, 96, 72
    w, h = 1280, rows * cell + 28
    pick = random.Random(6)
    pool = [sorted((DOCS / 'iconos' / d).glob('*.webp')) for d in ('marcas', 'cosas', 'edificios', 'piezas')]
    for p in pool:
        pick.shuffle(p)
    order = [pool[(r + c) % 4].pop() for _ in range(3) for r in range(rows) for c in range(cols)]
    tile = [Image.open(f).convert('RGBA').resize((82, 82), Image.LANCZOS) for f in order]
    board = Image.new('RGB', (w, h), NAVY)
    d = ImageDraw.Draw(board)
    left = (w - cols * cell) // 2
    for r in range(rows):
        for c in range(cols):
            x, y = left + c * cell, 14 + r * cell
            d.rounded_rectangle((x + 3, y + 3, x + cell - 3, y + cell - 3), 16, fill=(18, 52, 72), outline=(44, 96, 118))
    frames = []
    for i in range(n):
        im = board.copy()
        phase, step = divmod(i, n // 3)
        for r in range(rows):
            for c in range(cols):
                x, y, k = left + c * cell + 7, 14 + r * cell + 7, r * cols + c
                u = min(1, max(0, (step - 8 - (c + r * 1.5) * 0.62) / 5))
                face = tile[((phase + (u >= 0.5)) % 3) * rows * cols + k]
                s = abs(math.cos(math.pi * u))
                if s < 0.999:
                    face = face.resize((82, max(2, round(82 * s))), Image.BILINEAR)
                im.paste(face, (x, y + (82 - face.height) // 2), face)
        frames.append(im)
    save('signs', frames, 84, 70)


CHAPTERS = {
    'start': ('Try it in a minute', 'One objective, two languages', 'n10', 0.3),
    'atlas': ('The atlas', 'From the coastline to a crossroads', 'm133', 0.42),
    'reports': ('Directions from players', '3,971 more places, a line for each', 'n1', 0.3),
    'once': ('Before a door closes', 'What you can only find once', 'm124', 0.5),
    'works': ('How the guide works', 'Two editions, one set of records', 'n23', 0.5),
    'help': ('Help improve a location', 'Tell me what you saw', 'n14', 0.24),
}


SPANISH = {
    'start': ('Pruébala en un minuto', 'Un objetivo, dos idiomas'),
    'atlas': ('El atlas', 'De la costa a un cruce'),
    'reports': ('Pistas de otros jugadores', '3.971 lugares más, con su pista'),
    'once': ('Antes de que se cierre', 'Lo que solo aparece una vez'),
    'works': ('Cómo funciona la guía', 'Dos ediciones, los mismos datos'),
    'help': ('Mejora un lugar', 'Cuéntame qué viste'),
}


def banners(lang=''):
    w, h, n = 1280, 208, 40
    for number, (name, (title, line, art, top)) in enumerate(CHAPTERS.items(), 1):
        if lang:
            title, line = SPANISH[name]
        src = Image.open(DOCS / f'arte/{art}.webp').convert('RGB')
        wide = 800
        tall = round(src.height * wide / src.width)
        veil = shade((w, h), 0.4, 0.74, 1)
        frames = []
        for i in range(n):
            a = 2 * math.pi * i / n
            z = 1.06 + 0.03 * math.sin(a)
            k = src.width / wide / z
            ox = (src.width - wide * k) * (0.5 + 0.3 * math.cos(a))
            oy = min(src.height - h * k, max(0, (tall * top - h * 0.3) * src.width / wide + 6 * math.sin(a)))
            pic = src.transform((wide, h), Image.AFFINE, (k, 0, ox, 0, k, oy), Image.BICUBIC)
            im = Image.new('RGBA', (w, h), NAVY + (255,))
            im.paste(pic, (w - wide, 0))
            im.alpha_composite(veil)
            d = ImageDraw.Draw(im)
            # Route shield, like the state road signs.
            d.rounded_rectangle((52, 62, 130, 146), 20, fill=CREAM)
            d.rounded_rectangle((57, 67, 125, 141), 16, outline=NAVY, width=3)
            d.text((91, 103), str(number), font=font(SERIF_UP, 46), fill=NAVY, anchor='mm')
            d.text((158, 62), title, font=font(SERIF_UP, 46), fill=CREAM)
            d.text((160, 122), line, font=font(SANS, 21), fill=MINT)
            # Lane markings slide by.
            for m in range(-1, 9):
                x = 160 + m * 64 + (i * 64 * 2 / n) % 64
                x0, x1 = max(160, x), min(620, x + 34)
                if x1 > x0:
                    d.rounded_rectangle((x0, 168, x1, 172), 2, fill=PEACH)
            frames.append(im.convert('RGB'))
        save('chapter-' + name + lang, frames, 90, 60)


def spanish():
    hero('-es')
    banners('-es')


def load(name, width, crop=None):
    out = []
    for f in sorted((FRAMES / name).glob('*.png')):
        im = Image.open(f).convert('RGB')
        im = im.crop(crop) if crop else im
        out.append(im.resize((width, round(im.height * width / im.width)), Image.LANCZOS))
    return out


def fades(shots, hold, steps=7, each=70):
    frames, times = [], []
    for k, a in enumerate(shots):
        b = shots[(k + 1) % len(shots)]
        frames.append(a)
        times.append(hold)
        for i in range(1, steps + 1):
            frames.append(Image.blend(a, b, ease(i / (steps + 1))))
            times.append(each)
    return frames, times


def tours():
    zoom = load('zoom', 880)
    save('tour-zoom', zoom, [1100] + [90] * (len(zoom) - 2) + [1400], 44, still=40)
    light, t = fades(load('light', 960), 1500, 6)
    save('tour-light', light, t, 64, still=14)
    journal, t = fades(load('journal', 1000, (96, 0, 1344, 712)), 1700, 4)
    save('tour-journal', journal, t, 72, still=10)
    reports, t = fades(load('reports', 1100, (16, 330, 1424, 810)), 2400, 5)
    save('tour-reports', reports, t, 70)


if __name__ == '__main__':
    for job in sys.argv[2:] or ['hero', 'signs', 'banners', 'spanish', 'tours']:
        globals()[job]()
