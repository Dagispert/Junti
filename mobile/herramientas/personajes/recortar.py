"""Recorta la lámina de piezas (fondo verde) y deja cada una lista para colorear.

  python recortar.py lamina.png carpeta_de_salida

- Piezas de un color (piel, pelo, zapatilla): en gris, con 0.5 = color base.
- Rasgos (ojos, nariz, bocas): una capa que oscurece la piel («_m») y otra opaca.
"""
import sys, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from scipy.spatial import ConvexHull

SRC, OUT = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(SRC).convert('RGB')).astype(float)
fondo = np.median(a[:60, :60].reshape(-1, 3), axis=0)
ex = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
A = 1 - np.clip(ex / (fondo[1] - max(fondo[0], fondo[2])), 0, 1)
A = np.clip((A - 0.1) / 0.85, 0, 1)
F = np.clip((a - (1 - A[..., None]) * fondo) / np.maximum(A[..., None], 0.05), 0, 255)
F[..., 1] = np.minimum(F[..., 1], np.maximum(F[..., 0], F[..., 2]) + 4)  # sin reflejo verde
LUM = F @ [0.3, 0.59, 0.11]
info = {}
suave = lambda m, r=0.8: nd.gaussian_filter(m.astype(float), r)

def guarda(n, rgb, al):
    rgb = np.broadcast_to(rgb if rgb.ndim == 3 else rgb[..., None], al.shape + (3,))
    Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(al, 0, 1) * 255]).round().astype('uint8'), 'RGBA').save(f'{OUT}/{n}.webp', lossless=True, method=6)
    info[n] = [al.shape[1], al.shape[0]]

def mayor(m, n=1):
    l, k = nd.label(m); t = nd.sum(m, l, range(1, k + 1))
    return np.isin(l, 1 + np.argsort(t)[::-1][:n])

def color(n, x0, y0, x1, y1, base, quita=None):
    al = A[y0:y1, x0:x1].copy()
    al *= nd.binary_dilation(mayor(al > 0.45 if 'ceja' in n or 'rizos' in n else nd.binary_dilation(al > 0.3, iterations=2)), iterations=1)
    if quita is not None: al *= quita(al.shape, al) if hasattr(quita, 'con_alfa') else quita(al.shape)
    guarda(n, np.clip(LUM[y0:y1, x0:x1] / base * 0.5, 0, 1) * 255, al)

# ── cabeza: sin cuello y sin nariz ──
x0, y0, x1, y1 = 126, 78, 374, 380
piel = np.median(F[180:240, 200:300].reshape(-1, 3), axis=0); lp = piel @ [0.3, 0.59, 0.11]
def sin_cuello(s):
    m = np.ones(s); L = LUM[y0:y1, x0:x1]; X, Y = [], []
    for x in range(98, 164, 2):  # borde de abajo de la mandíbula
        col = L[255:292, x]; t = np.where(col < 95)[0]
        if len(t): X.append(x); Y.append(255 + t[-1] if False else 255 + t[0] + np.argmax(np.append(col[t[0]:] >= 110, True)))
    p = np.polyfit(X, Y, 4)
    for x in range(78, 184): m[int(round(np.polyval(p, np.clip(x, 90, 172)))) + (0 if 90 <= x <= 172 else -int(0.62 * (90 - x if x < 90 else x - 172))):, x] = 0
    m[292:] = 0
    return suave(m, 0.6)
L0 = LUM.copy()
ny0, ny1, nx0, nx1 = 262, 300, 226, 276
LUM[ny0:ny1, nx0:nx1] = lp
color('cabeza', x0, y0, x1, y1, lp, sin_cuello)
LUM = L0

# ── rasgos ──
def rasgo(n, x0, y0, x1, y1, ojos=False, boca=False):
    f, al = F[y0:y1, x0:x1], A[y0:y1, x0:x1]
    h, w = al.shape
    loc = np.median(f[al > 0.95], axis=0)
    r = np.clip(f / loc, 0, 1); r[r.min(axis=2) > (0.88 if ojos else 0.93)] = 1
    peso = suave(nd.binary_erosion(np.pad(al > 0.9, 1), iterations=5)[1:-1, 1:-1], 1.5)
    if ojos:  # fuera las cejas del parche: van aparte
        osc = (LUM[y0:y1, x0:x1] < 105) & (al > 0.5); l, k = nd.label(osc)
        for i, s in enumerate(nd.find_objects(l)):
            if s[0].start < 16: peso *= 1 - suave(nd.binary_dilation(l == i + 1, iterations=4), 1)
    if boca:
        yy, xx = np.mgrid[:h, :w]
        peso *= np.clip((1 - ((xx - w / 2) / (w * 0.47)) ** 2 - np.clip((yy - 26) / 40, 0, 1) ** 2) * 6, 0, 1)
    r = 1 - (1 - r) * peso[..., None]
    guarda(n + '_m', r * 255, np.ones((h, w)))
    R, G, B = f[..., 0], f[..., 1], f[..., 2]
    if ojos:
        blanco = (np.abs(R - B) < 42) & (LUM[y0:y1, x0:x1] > 165) & (al > 0.9)
        # el hueco del ojo: el blanco y el iris, sin las pestañas
        lleno = nd.binary_opening(nd.binary_fill_holes(blanco | ((LUM[y0:y1, x0:x1] < 105) & (peso > 0.5))), iterations=4)
        blanco |= lleno & (LUM[y0:y1, x0:x1] > 72) & (LUM[y0:y1, x0:x1] < 135) & (R - B > 45)
        iris = Image.new('L', (w * 4, h * 4)); d = ImageDraw.Draw(iris); hay = False
        for lado in (0, 1):
            m = np.zeros_like(blanco); s = slice(0, w // 2) if lado == 0 else slice(w // 2, w); m[:, s] = blanco[:, s]
            if m.sum() < 60: continue
            m = nd.binary_opening(m); p = np.argwhere(m)[:, ::-1]; hu = p[ConvexHull(p).vertices]; hay = True
            d.polygon([(int(x * 4 + 2), int(y * 4 + 2)) for x, y in hu], fill=255)
            info[f'{n}_{"id"[lado]}'] = [float(hu[:, 0].min()), float(hu[:, 1].min()), float(hu[:, 0].max()), float(hu[:, 1].max())]
        if hay:
            m = np.asarray(iris.resize((w, h), Image.LANCZOS)) / 255.
            guarda(n + '_b', np.full((h, w), 255.), np.clip(suave(m > 0.5, 1) * 1.6, 0, 1))
            osc = np.clip((130 - LUM[y0:y1, x0:x1]) / 60, 0, 1) * peso * (1 - suave(nd.binary_erosion(m > 0.5, iterations=2), 0.7))
            guarda(n + '_p', np.broadcast_to(np.array([44, 24, 22.]), (h, w, 3)), osc)
    if boca:
        d = ((np.abs(R - B) < 50) & (LUM[y0:y1, x0:x1] > 170)) | (G < R * 0.5)
        d = nd.binary_fill_holes(nd.binary_closing(d & (al > 0.9), iterations=2)); d = nd.binary_opening(d, iterations=2)
        if d.sum() > 150: guarda(n + '_p', f, suave(mayor(d), 0.8))

for n, x in (('ojos1', 458), ('ojos2', 736), ('ojos3', 1014)): rasgo(n, x, 209, x + 234, 317, ojos=True)
rasgo('nariz', 1722, 218, 1790, 248)
for i, x in enumerate((1675, 1863, 2052, 2239, 2427)): rasgo(f'boca{i + 1}', x + 22, 246, x + 142, 309, boca=True)
color('ceja1', 1488, 202, 1592, 242, 60); color('ceja2', 1487, 274, 1590, 322, 60)

# ── pelo ──
P = 222
def funde(y0, y1, y2, y3):
    """Quita el borde del hueco de la cara entre la oreja y el hombro: ahí el pelo de delante
    se funde con el de detrás, para que sirva con cualquier forma de cara."""
    def f(s, al):
        h, w = s; hueco = np.zeros(s, bool); c = w // 2
        for y in range(h):
            v = al[y] < 0.5
            if not v[c]: continue
            i = c - np.argmax(~v[c::-1]) if (~v[:c]).any() else 0
            d = c + np.argmax(~v[c:]) if (~v[c:]).any() else w
            if i > 0 and d < w: hueco[y, i + 1:d] = True
        dist = nd.distance_transform_edt(~hueco)
        t = np.clip((dist - 8) / 16, 0, 1); t = t * t * (3 - 2 * t)
        Y = np.arange(h)[:, None]
        k = np.clip((Y - y0) / (y1 - y0), 0, 1) * np.clip((y3 - Y) / (y3 - y2), 0, 1)
        return 1 - k * (1 - t)
    f.con_alfa = True
    return f
FUNDE = {'largo_d': (158, 176, 246, 270), 'melena_d': (170, 188, 900, 901), 'rizos_d': (180, 198, 900, 901)}
for n, b in (('largo_d', (93, 527, 399, 904)), ('largo_t', (408, 527, 704, 919)), ('melena_d', (768, 537, 1046, 819)), ('melena_t', (1060, 538, 1336, 818)), ('rizos_d', (1398, 527, 1705, 812)), ('rizos_t', (1724, 527, 2032, 826)), ('tupe_d', (2097, 527, 2330, 738)), ('tupe_t', (2356, 526, 2589, 812))): color(n, *b, P, funde(*FUNDE[n]) if n in FUNDE else None)

# ── manos sin la bola de la muñeca, y zapatilla ──
corta = lambda y0=None, y1=None: (lambda s: suave(np.arange(s[0])[:, None] * np.ones(s) >= y0, 0.6) if y0 else suave(np.arange(s[0])[:, None] * np.ones(s) < y1, 0.6))
color('mano', 1365, 1061, 1496, 1297, lp, corta(y0=62))
color('palma', 1523, 1034, 1710, 1279, lp, corta(y1=183))
color('puno', 1734, 1098, 1865, 1280, lp, corta(y1=118))
color('zapato', 2388, 1220, 2545, 1436, P, corta(y0=52))
json.dump(info, open(f'{OUT}/medidas.json', 'w'), separators=(',', ':'))
