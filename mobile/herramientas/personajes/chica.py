"""La chica de la referencia, en Blender. Uso: python chica.py <salida> [vista ...]
Ejes de las formas: x a su izquierda, y arriba, z hacia delante (metros)."""
import sys, time
import numpy as np
import bpy
from mathutils import Matrix
from sdf import *

SAL = sys.argv[1]
VISTAS = sys.argv[2:] or ['cuerpo']
T0 = time.time()
TAM = float(__import__('os').environ.get('TAM', 1))
v3 = lambda *a: np.array(a, np.float32)
espejo = lambda P: P * np.array([-1, 1, 1], np.float32)

# ───────────────────────── Formas ─────────────────────────
OJO = v3(0.0765, 1.315, 0.0)
GIRO_OJO = 0.30
FILO = 0.90
def craneo(P):
    a = elipsoide(P - v3(0, 1.36, -0.012), (0.156, 0.166, 0.160))
    b = elipsoide(P - v3(0, 1.243, 0.004), (0.157, 0.120, 0.146))
    return union(a, b, 0.07)
def frente_cara(x, y, f=craneo):
    """El punto de la cara (z) en cada x, y."""
    x, y = np.broadcast_arrays(np.asarray(x, np.float32), np.asarray(y, np.float32))
    lo, hi = np.zeros(x.size, np.float32), np.full(x.size, 0.3, np.float32)
    for _ in range(24):
        m = (lo + hi) / 2
        d = f(np.stack([x.ravel(), y.ravel(), m], 1))
        lo, hi = np.where(d < 0, m, lo), np.where(d < 0, hi, m)
    return ((lo + hi) / 2).reshape(x.shape)
OJO[2] = frente_cara(OJO[0], OJO[1]) - 0.013
R_OJO = v3(0.0405, 0.0435, 0.028)

def cabeza(P):
    S = P.copy(); S[:, 0] = np.abs(S[:, 0])
    d = craneo(P)
    # cuencas, muy suaves
    q = rot(S, OJO, ey=GIRO_OJO)
    d = resta(d, elipsoide(q, R_OJO + 0.0012), 0.006)
    # orejas: redondas y despegadas
    o = rot(S, (0.181, 1.283, -0.014), ey=0.55, ez=-0.1)
    ore = elipsoide(o, (0.040, 0.050, 0.017))
    ore = resta(ore, elipsoide(o - v3(0.004, 0.002, 0.017), (0.023, 0.033, 0.013)), 0.008)
    d = union(d, ore, 0.012)
    # nariz de botón
    d = union(d, elipsoide(P - v3(0, 1.262, frente_cara(0, 1.262) + 0.008), (0.0215, 0.0180, 0.021)), 0.009)
    # cuello
    c = capsula(P, (0, 1.19, -0.02), (0, 1.0, -0.022), 0.043, 0.046)
    return union(d, c, 0.013)

BR = np.radians(14)          # los brazos, algo separados
HOM = v3(0.104, 0.972, -0.012)
dirb = v3(np.sin(BR), -np.cos(BR), 0.03); dirb /= np.linalg.norm(dirb)
COD = HOM + dirb * 0.225
MUN = COD + (dirb + v3(0, 0, 0.10)) / np.linalg.norm(dirb + v3(0, 0, 0.10)) * 0.205
def ejes_mano():
    y = -(MUN - COD); y /= np.linalg.norm(y)      # y: hacia el codo
    x = np.cross(y, v3(-1, 0.15, 0.0)); x /= np.linalg.norm(x)
    return np.stack([x, y, np.cross(x, y)], 1)     # columnas: ancho (hacia delante), eje, palma->dorso
EM = ejes_mano()
def brazo(P):
    S = P
    d = capsula(S, HOM + dirb * 0.03, COD, 0.029, 0.0275)
    d = union(d, capsula(S, COD, MUN, 0.0275, 0.0215), 0.012)
    q = (S - MUN) @ EM
    if (EM[:, 2] @ v3(1, 0, 0)) < 0: q = q * v3(1, 1, 1)
    palma = caja(rot(q, (0.0, -0.040, 0)), (0.0255, 0.036, 0.0135), 0.0125)
    m = union(palma, capsula(q, (0, 0.01, 0), (0, -0.02, 0), 0.021, 0.018), 0.014)
    # cuatro dedos, relajados (se curvan hacia la palma) y un pulgar
    s = SPALMA
    for x, l, r, y0 in ((0.0185, 0.050, 0.0088, -0.064), (0.0065, 0.057, 0.0092, -0.068), (-0.0055, 0.053, 0.0089, -0.067), (-0.0170, 0.041, 0.0080, -0.062)):
        a = v3(x, y0, 0); b = a + v3(x * 0.10, -l * 0.5, s * l * 0.09); c = b + v3(0, -l * 0.45, s * l * 0.30)
        f = union(capsula(q, a, b, r * 1.04, r), capsula(q, b, c, r, r * 0.86), 0.004)
        m = union(m, f, 0.0035)
    a, b, c = v3(0.015, -0.012, s * 0.004), v3(0.0335, -0.040, s * 0.012), v3(0.0365, -0.065, s * 0.016)
    m = union(m, union(capsula(q, a, b, 0.0125, 0.0105), capsula(q, b, c, 0.0105, 0.0085), 0.005), 0.009)
    return union(d, m, 0.016)
# hacia dónde mira la palma en el eje z de la mano: hacia el cuerpo (-x)
SPALMA = -np.sign(EM[0, 2])

def tronco_camiseta(P):
    ys = [0.700, 0.76, 0.84, 0.92, 0.977, 1.016, 1.045, 1.074]
    w = [0.157, 0.148, 0.133, 0.121, 0.114, 0.096, 0.070, 0.055]
    d = [0.125, 0.114, 0.100, 0.090, 0.080, 0.070, 0.061, 0.054]
    cz = [0.004, 0.003, 0.002, -0.002, -0.008, -0.014, -0.018, -0.02]
    return torre(P, ys, w, d, None, cz, 2.35)
MAN = HOM + dirb * 0.135
def camiseta_solida(P):
    S = P.copy(); S[:, 0] = np.abs(S[:, 0])
    m = capsula(S, HOM + v3(-0.018, 0.004, 0), HOM + dirb * 0.17, 0.045, 0.0465)
    d = union(tronco_camiseta(P), m, 0.026)
    # arrugas suaves: axila y un poco de vuelo abajo
    a = np.arctan2(P[:, 0], P[:, 2])
    d = d + 0.0022 * np.sin(a * 5 + 0.6) * suave(0.86, 0.71, P[:, 1]) * (np.abs(P[:, 0]) < 0.2)
    t = (S - HOM) @ dirb
    return d + 0.0016 * np.sin(t * 95 + S[:, 2] * 30) * suave(0.0, 0.05, t) * suave(0.13, 0.08, t) * suave(0.10, 0.13, S[:, 0])
def bordes_camiseta(P):
    """distancia a cada abertura: cuello, manga, bajo (positivo = tela)"""
    S = P.copy(); S[:, 0] = np.abs(S[:, 0])
    cue = elipsoide(rot(P, (0, 1.066, -0.012), ex=0.30), (0.066, 0.040, 0.068))
    man = -((S - MAN) @ dirb)
    en = capsula(S, HOM, HOM + dirb * 0.17, 0.046, 0.0465) < tronco_camiseta(P)
    man = np.where(en & (S[:, 0] > 0.112), man, 1.0)
    baj = P[:, 1] - (0.713 + 0.006 * np.sin(P[:, 0] * 9 + 1.0))
    return cue, man, baj
def camiseta(P, g=0.0045):
    f = camiseta_solida(P)
    c, m, b = bordes_camiseta(P)
    cas = np.maximum(f - g / 2, -(f + g / 2))
    return corte(cas, -np.minimum(np.minimum(c, m), b), 0.002)
def ribete(cual, ancho):
    def f(P):
        s = camiseta_solida(P)
        b = bordes_camiseta(P)[cual]
        # un cordón de tela plano, con los bordes redondos
        q = np.stack([np.abs(s) - (0.0036 - 0.002), np.abs(b - ancho / 2 + 0.001) - (ancho / 2 - 0.002)], 1)
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - 0.002
    return f

def pierna(P):
    ys = [0.085, 0.13, 0.20, 0.32, 0.45, 0.56, 0.66, 0.74]
    w = [0.108, 0.108, 0.106, 0.101, 0.094, 0.087, 0.078, 0.070]
    d = [0.104, 0.105, 0.106, 0.106, 0.104, 0.102, 0.100, 0.094]
    cx = [0.1165, 0.115, 0.112, 0.106, 0.098, 0.089, 0.076, 0.066]
    cz = [0.012, 0.012, 0.010, 0.007, 0.004, 0.0, -0.002, -0.002]
    return torre(P, ys, w, d, cx, cz, 2.25)
def pantalon(P):
    S = P.copy(); S[:, 0] = np.abs(S[:, 0])
    cad = torre(P, [0.60, 0.66, 0.70, 0.74, 0.775], [0.10, 0.147, 0.144, 0.134, 0.122], [0.07, 0.098, 0.096, 0.088, 0.078], None, [0, -0.002, -0.002, -0.001, 0], 2.3)
    p = pierna(S)
    d = union(p, cad, 0.03)
    # el tejano cae con pliegues suaves
    a = np.arctan2(S[:, 0] - 0.11, S[:, 2])
    k = suave(0.62, 0.2, P[:, 1])
    d = d + 0.0022 * k * np.sin(a * 3 + P[:, 1] * 9) + 0.0014 * suave(0.6, 0.7, P[:, 1]) * np.sin(np.abs(P[:, 0]) * 60 + P[:, 1] * 50) * suave(0.0, 0.05, P[:, 2])
    # la separación entre las piernas
    sep = np.abs(P[:, 0]) - 0.0014 - 0.0025 * suave(0.5, 0.1, P[:, 1])
    d = resta(d, np.maximum(sep, P[:, 1] - 0.62), 0.006)
    hueco = np.maximum(pierna(S) + 0.006, P[:, 1] - 0.18)
    return resta(np.maximum(d, 0.092 - P[:, 1]), hueco, 0.002)
def vuelta(P):
    S = P.copy(); S[:, 0] = np.abs(S[:, 0])
    f = pierna(S) - 0.0075
    y = P[:, 1] - 0.1315 - 0.004 * np.sin(S[:, 0] * 14)
    q = np.stack([np.abs(f) - 0.0, np.abs(y) - 0.022], 1)
    d = np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - 0.0075
    return resta(d, np.abs(P[:, 0]) - 0.0015, 0.004)

ZAP = v3(0.114, 0, 0.0)
GZ = 1.2 # talla
def en_pie(P):
    S = P.copy(); S[:, 0] = np.abs(S[:, 0])
    return rot(S, ZAP, ey=0.06) / GZ
def planta(q, m=0.0):
    """silueta de la suela vista desde arriba"""
    z = np.clip((q[:, 2] + 0.075) / 0.215, 0, 1)
    w = np.interp(z, [0, .12, .35, .6, .78, .92, 1], [0.030, 0.036, 0.037, 0.044, 0.046, 0.040, 0.028])
    d = capsula(np.stack([q[:, 0], q[:, 2], 0 * z], 1), (0, -0.038, 0), (0, 0.096, 0), 0.038, 0.0465)
    return d + 0.0025 * np.exp(-((q[:, 2] - 0.025) / 0.03) ** 2) - m
def suela(P):
    q = en_pie(P)
    a = np.stack([planta(q) + 0.004, np.abs(q[:, 1] - 0.0125) - 0.0085], 1)
    d = np.linalg.norm(np.maximum(a, 0), axis=1) + np.minimum(a.max(1), 0) - 0.004
    # estrías de goma en la puntera
    an = np.arctan2(q[:, 0], q[:, 2] - 0.05)
    return d + 0.0006 * np.sin(an * 90) * suave(0.02, 0.06, q[:, 2]) * (np.abs(q[:, 1] - 0.0125) < 0.007)
def horma(q):
    alto = np.interp(q[:, 2], [-0.08, -0.03, 0.01, 0.05, 0.085, 0.12, 0.145], [0.105, 0.108, 0.103, 0.080, 0.062, 0.052, 0.03])
    y = np.clip(q[:, 1] / alto, 0, 1.4)
    lado = planta(q) + 0.0035 + 0.024 * np.clip(y, 0, 1.4) ** 2.6
    arr = (q[:, 1] - alto) * 0.8
    return corte(np.maximum(lado, 0.012 - q[:, 1]), arr, 0.022)
def zapato(P): return horma(en_pie(P))
def limite(q): return q[:, 2] - 0.080 + 0.6 * (np.abs(q[:, 0]) ** 1.5) * 4 - (q[:, 1] - 0.05) * 0.25
def puntera(P):
    q = en_pie(P)
    return corte(horma(q) - 0.0022, -limite(q), 0.004)
def lengueta(P):
    q = en_pie(P)
    f = np.maximum(horma(q) - 0.0018, np.abs(q[:, 0]) - 0.0145 - 0.05 * np.clip(0.06 - q[:, 2], 0, 1))
    return corte(corte(f, limite(q) - 0.004, 0.004), -0.002 - q[:, 2], 0.004)

# ───────────────────────── Pelo ─────────────────────────
rng = np.random.default_rng(4)
CEN = v3(0, 1.345, -0.012)
def sobre(d, extra):
    """un punto a `extra` del cráneo en la dirección d (desde el centro)"""
    d = d / np.linalg.norm(d, axis=1, keepdims=True)
    lo, hi = np.zeros(len(d)), np.full(len(d), 0.4)
    for _ in range(22):
        m = (lo + hi) / 2
        s = craneo((CEN + d * m[:, None]).astype(np.float32)) < 0
        lo, hi = np.where(s, m, lo), np.where(s, hi, m)
    return CEN + d * (lo + extra)[:, None]
def curva(pts, n):
    """Catmull–Rom repartida por longitud"""
    pts = np.asarray(pts, float)
    l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    from scipy.interpolate import CubicSpline, Akima1DInterpolator
    return Akima1DInterpolator(l, pts)(np.linspace(0, l[-1], n))
MECH = []
def mechon(pts, ancho, grueso, n=26, punta=0.12, raiz=0.35, gira=0.0, eje=None):
    C = curva(pts, n)
    u = np.linspace(0, 1, n)
    N = C - (np.array([0, 1.30, -0.01]) if eje is None else eje)
    bajo = C[:, 1] < 1.30
    N[bajo, 1] = 0
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    W = ancho * (raiz + (1 - raiz) * suave(0, 0.28, u)) * (punta + (1 - punta) * suave(1.0, 0.62, u) ** 0.8)
    T = grueso * (0.5 + 0.5 * suave(0, 0.25, u)) * (max(0.22, punta) + (1 - max(0.22, punta)) * suave(1.0, 0.7, u))
    V, F, uv = barrido(C, N, W, T, 12, 2.0, np.full(n, gira) * suave(0.2, 0.9, u))
    MECH.append((V, F, uv + rng.random(2) * 3))

def melena():
    # largos: de la raya, por encima del cráneo, y caen en ondas por detrás de las orejas
    for capa, n, ex in ((0, 15, 0.020), (1, 14, 0.036)):
        for s in (-1, 1):
            for i in range(n):
                f = (i + 0.5 * capa) / (n - 1)
                if f > 1: continue
                th = np.radians(104 + 76 * f + rng.normal(0, 1.2)) # azimut al caer (0 = cara, 180 = nuca)
                z0 = 0.100 - 0.175 * f                                # dónde nace en la raya
                r0 = np.array([s * 0.004, 0.17, z0 + 0.012])
                pts = []
                caida = np.array([np.sin(th) * s, 0, np.cos(th)])
                for k in np.linspace(0, 1, 7):
                    d = r0 / np.linalg.norm(r0) * (1 - k) ** 1.1 + (caida + np.array([0, 0.02, 0])) * k ** 0.9
                    vol = ex + 0.019 * np.sin(np.pi * min(1, k * 1.05)) - 0.012 * (1 - k) ** 6
                    pts.append(sobre(d[None], np.array([vol]))[0])
                b = pts[-1]
                largo = 1.055 + 0.012 * np.cos(th) + rng.normal(0, 0.005) + (0.012 if capa == 0 else 0)
                fase = 0.5 + rng.normal(0, 0.16)
                ys = np.linspace(b[1], largo, 17)[1:]
                for y in ys:
                    q = (b[1] - y) / (b[1] - largo)
                    ab = 0.052 * suave(-0.05, 0.6, q)                    # se abre hacia abajo
                    onda = 0.017 * suave(0.05, 0.35, q) * suave(1.05, 0.8, q) * np.sin(q * 11.5 + fase)
                    mete = -0.085 * max(0, (q - 0.66) / 0.34) ** 2                 # la punta, hacia dentro
                    rad = np.array([b[0], 0, b[2] + 0.012]); R = np.hypot(*rad[[0, 2]]); rad /= R
                    lat = np.array([rad[2], 0, -rad[0]])
                    p = np.array([0, y, -0.012]) + rad * (R + ab + onda + mete) + lat * s * 0.010 * np.sin(q * 8 + fase + 1.3) * suave(0.1, 0.5, q)
                    pts.append(p)
                mechon(pts, 0.034 if capa else 0.036, 0.0165 if capa else 0.021, n=44, punta=0.70, gira=rng.normal(0, 0.12))
def laterales():
    # de la raya hacia atrás, tapando la sien y por encima de la oreja
    for s in (-1, 1):
        for i, th in enumerate((50, 60, 70, 80)):
            t = np.radians(th)
            r0 = np.array([s * 0.004, 0.17, 0.105 - 0.012 * i])
            fin = np.array([np.sin(t) * s, 0.10 - 0.02 * i, np.cos(t)])
            pts = []
            for k in np.linspace(0, 1, 8):
                d = r0 / np.linalg.norm(r0) * (1 - k) ** 1.05 + fin * k ** 0.95
                pts.append(sobre(d[None], np.array([0.023 + 0.022 * np.sin(np.pi * min(1, k * 1.08)) - 0.010 * (1 - k) ** 6]))[0])
            # y sigue hacia atrás y abajo, detrás de la oreja
            for a, el, ex in ((th + 13, 0.0, 0.020), (112, -0.10, 0.010)):
                a = np.radians(a)
                pts.append(sobre(np.array([[np.sin(a) * s, el, np.cos(a)]]), np.array([ex]))[0])
            mechon(pts, 0.029, 0.013, n=30, punta=0.45)
        # la patilla, delante de la oreja
        pts = [sobre(np.array([[np.sin(np.radians(a)) * s, e, np.cos(np.radians(a))]]), np.array([x]))[0] for a, e, x in ((62, 0.55, 0.016), (66, 0.30, 0.013), (69, 0.08, 0.009), (70, -0.12, 0.006), (70, -0.26, 0.004))]
        mechon(pts, 0.014, 0.007, n=16, punta=0.05)
def flequillo():
    # abanico desde la raya hasta las cejas; con un hueco pequeño en el centro
    xs = np.array([-0.130, -0.104, -0.078, -0.052, -0.027, -0.006, 0.020, 0.046, 0.072, 0.100, 0.129])
    for capa in (0, 1):
        for i, x in enumerate(xs + (0.009 if capa else 0)):
            if capa and i == len(xs) - 1: continue
            bajo = 1.388 - 0.10 * (abs(x) / 0.128) ** 2.2 * 0.35 + rng.normal(0, 0.006) + (0.006 if capa else 0)
            pts = []
            x0 = x * 0.20
            for k in np.linspace(0, 1, 9):
                y = 1.505 + (bajo - 1.505) * k
                xx = x0 + (x - x0) * (k ** 0.62)
                if k < 0.02:
                    pts.append(sobre(np.array([[x0 * 0.6, 0.165, 0.062]]), np.array([0.026]))[0])
                    pts.append(sobre(np.array([[x0 * 0.8, 0.165, 0.092]]), np.array([0.036]))[0])
                z = frente_cara(np.array([xx]), np.array([y]))[0]
                ex = 0.034 * (1 - k) ** 0.9 + 0.012 + 0.003 * capa - 0.004 * suave(0.75, 1, k)
                p = np.array([xx, y, z]); nn = p - CEN; nn /= np.linalg.norm(nn)
                pts.append(p + nn * ex)
            mechon(pts, 0.0215 if capa else 0.0235, 0.0085, n=26, punta=0.16, raiz=0.5)
melena(); laterales(); flequillo()
def casquete(P):
    d = craneo(P) - 0.012
    y, z = P[:, 1], P[:, 2]
    # nace: alto en la frente, baja por delante de la oreja y cubre la nuca
    linea = np.interp(z, [-0.2, -0.05, -0.01, 0.05, 0.10, 0.17], [1.20, 1.22, 1.33, 1.40, 1.43, 1.44])
    return corte(np.maximum(d, -(craneo(P) + 0.004)), linea - y, 0.006)

# ───────────────────────── Blender ─────────────────────────
bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene
AB = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))) # (x, y, z) → Blender (x, -z, y)
ab = lambda V: np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)

def nodo(m, tipo, **e):
    n = m.node_tree.nodes.new(tipo)
    for k, v in e.items(): n.inputs[k].default_value = v
    return n
def lin(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return (*np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4), 1)
def material(nombre, color, **e):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color)
    for k, v in e.items(): b.inputs[k.replace('_', ' ')].default_value = v
    m.diffuse_color = lin(color)
    return m, b
def poner_malla(nombre, V, F, mat, N=None, uv=None, padre=None):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(ab(np.asarray(V, float)).tolist(), [], [tuple(int(i) for i in f) for f in F] if not isinstance(F, np.ndarray) else F.tolist())
    me.validate()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if uv is not None:
        l = me.uv_layers.new(name='UV'); idx = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', idx)
        l.data.foreach_set('uv', uv[idx].ravel())
    o = bpy.data.objects.new(nombre, me); esc.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if N is not None: me.normals_split_custom_set_from_vertices(ab(N).tolist())
    return o
def esculpir(nombre, f, lo, hi, paso, tris, mat, dos=False):
    V, F = malla(f, lo, hi, paso)
    o = poner_malla(nombre, V, F, None)
    r = tris / max(1, len(F))
    if r < 1:
        md = o.modifiers.new('d', 'DECIMATE'); md.ratio = r; md.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        n = len(me.vertices); c = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', c); c = c.reshape(-1, 3)
        V = np.stack([c[:, 0], c[:, 2], -c[:, 1]], 1)
        F = np.array([p.vertices[:] for p in me.polygons])
    bpy.data.objects.remove(o)
    V = pegar(f, V.astype(np.float32), 3)
    out = []
    for s in ((1, -1) if dos else (1,)):
        VV, FF, NN = (V, F, normales(f, V)) if s > 0 else (espejo(V), F[:, ::-1], espejo(normales(f, V)))
        out.append(poner_malla(nombre + ('' if not dos else '.I' if s > 0 else '.D'), VV, FF, mat, NN))
    print(f'{nombre}: {len(F)} tris, {time.time() - T0:.1f}s', flush=True)
    return out

# — materiales —
PIEL, PELO = '#F6C3A2', '#15161B'
mp, b = material('Piel', PIEL, Roughness=0.52, Subsurface_Weight=0.22, Subsurface_Scale=0.03, Specular_IOR_Level=0.32)
b.inputs['Subsurface Radius'].default_value = (1.0, 0.35, 0.2)
nt = mp.node_tree
geo = nt.nodes.new('ShaderNodeNewGeometry')
col = None
def mancha(ant, centro, radio, color, fuerza, dureza=(0.0, 1.0)):
    """un toque de color alrededor de un punto (coloretes, nariz, orejas)"""
    d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'SUBTRACT'; nt.links.new(geo.outputs['Position'], d.inputs[0])
    d.inputs[1].default_value = (centro[0], -centro[2], centro[1])
    e = nt.nodes.new('ShaderNodeVectorMath'); e.operation = 'DIVIDE'; nt.links.new(d.outputs[0], e.inputs[0]); e.inputs[1].default_value = (radio[0], radio[2], radio[1])
    l = nt.nodes.new('ShaderNodeVectorMath'); l.operation = 'LENGTH'; nt.links.new(e.outputs[0], l.inputs[0])
    r = nt.nodes.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHERSTEP'
    nt.links.new(l.outputs['Value'], r.inputs['Value'])
    r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = dureza
    r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = fuerza, 0
    x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'
    nt.links.new(r.outputs[0], x.inputs['Factor'])
    if ant: nt.links.new(ant, x.inputs[6])
    else: x.inputs[6].default_value = lin(PIEL)
    x.inputs[7].default_value = lin(color)
    return x.outputs[2]
for s in (-1, 1):
    zc = float(frente_cara(0.110, 1.238))
    col = mancha(col, (s * 0.112, 1.236, zc), (0.074, 0.060, 0.09), '#EC6466', 0.80)
    col = mancha(col, (s * 0.186, 1.278, -0.01), (0.036, 0.048, 0.04), '#EE7A66', 0.78)
    for x, y in ((0.086, 1.264), (0.104, 1.270), (0.120, 1.262), (0.112, 1.254)):
        col = mancha(col, (s * x, y, float(frente_cara(x, y))), (0.0026,) * 3, '#C8604E', 0.75, (0.5, 1))
col = mancha(col, (0, 1.264, float(frente_cara(0, 1.262)) + 0.022), (0.030, 0.026, 0.030), '#EF7A66', 0.80)
nt.links.new(col, b.inputs['Base Color'])

def tejido(m, b, escala, fuerza, claro=0.0):
    """trama: dos ondas finas cruzadas"""
    nt = m.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord')
    w = []
    for dirw in ('X', 'Z'):
        n = nt.nodes.new('ShaderNodeTexWave'); n.bands_direction = dirw; n.inputs['Scale'].default_value = escala; n.inputs['Distortion'].default_value = 1.6; n.inputs['Detail Scale'].default_value = 4
        nt.links.new(tc.outputs['Object'], n.inputs['Vector']); w.append(n)
    x = nt.nodes.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; nt.links.new(w[0].outputs['Fac'], x.inputs[0]); nt.links.new(w[1].outputs['Fac'], x.inputs[1])
    bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = fuerza; bu.inputs['Distance'].default_value = 0.0006
    nt.links.new(x.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    if claro:
        base = b.inputs['Base Color'].default_value[:]
        no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 420; no.inputs['Detail'].default_value = 3
        nt.links.new(tc.outputs['Object'], no.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = [c * (1 - claro) for c in base[:3]] + [1]; mx.inputs[7].default_value = [min(1, c * (1 + claro)) for c in base[:3]] + [1]
        ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; nt.links.new(x.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = 0.5; nt.links.new(no.outputs[0], ad.inputs[2])
        nt.links.new(ad.outputs[0], mx.inputs['Factor']); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
tela = dict(Roughness=0.92, Sheen_Weight=0.25, Sheen_Roughness=0.5, Specular_IOR_Level=0.15)
mcam, bc = material('Camiseta', '#E9B6C1', **tela); tejido(mcam, bc, 190, 0.35)
mrib, br = material('Ribete', '#C4707F', **tela); tejido(mrib, br, 190, 0.5)
mvaq, bv = material('Vaquero', '#6C8BAA', **tela); tejido(mvaq, bv, 120, 1.0, 0.24)
mcos, _ = material('Costura', '#5F7E9F', Roughness=0.9)
mfl1, _ = material('Flor', '#D9778D', **tela); mfl2, _ = material('Centro', '#F3DE9A', **tela)
mros, bz = material('Zapato', '#E88FA5', **tela); tejido(mros, bz, 190, 0.4)
mbla, _ = material('Goma', '#F3F1EE', Roughness=0.45)
mcor, _ = material('Cordones', '#FBFAF8', Roughness=0.8)
mneg, _ = material('Trazo', '#17120F', Roughness=0.55)
mbo, _ = material('Boca', '#9C4038', Roughness=0.6)
mesc, _ = material('Ojo', '#FBFAF7', Roughness=0.3, Specular_IOR_Level=0.3)
mpu, _ = material('Iris', '#040304', Roughness=0.6, Specular_IOR_Level=0.0)
mbr = bpy.data.materials.new('Brillo'); mbr.use_nodes = True
e = nodo(mbr, 'ShaderNodeEmission', Strength=1.3); mbr.node_tree.links.new(e.outputs[0], mbr.node_tree.nodes['Material Output'].inputs[0])
mce, _ = material('Cejas', '#1C1716', Roughness=0.7)
# el pelo: hebras finas a lo largo de cada mechón, y brillo alargado
mpe, bp = material('Pelo', PELO, Roughness=0.40, Specular_IOR_Level=0.42, Anisotropic=0.75, Coat_Weight=0.0, Coat_Roughness=0.25)
nt2 = mpe.node_tree; uvn = nt2.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'UV'
mpn = nt2.nodes.new('ShaderNodeMapping'); mpn.inputs['Scale'].default_value = (1, 0.018, 1); nt2.links.new(uvn.outputs[0], mpn.inputs[0])
al = None
for esca, pe in ((950, 0.55), (330, 0.45)):
    n = nt2.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = esca; n.inputs['Detail'].default_value = 2; nt2.links.new(mpn.outputs[0], n.inputs['Vector'])
    a = nt2.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = pe; nt2.links.new(n.outputs[0], a.inputs[0])
    if al: nt2.links.new(al, a.inputs[2])
    else: a.inputs[2].default_value = 0
    al = a.outputs[0]
bu = nt2.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.9; bu.inputs['Distance'].default_value = 0.0022; nt2.links.new(al, bu.inputs['Height']); nt2.links.new(bu.outputs[0], bp.inputs['Normal'])
rp = nt2.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position = 0.35; rp.color_ramp.elements[1].position = 0.7
rp.color_ramp.elements[0].color = lin('#08080B'); rp.color_ramp.elements[1].color = lin('#1B1C23'); nt2.links.new(al, rp.inputs[0]); nt2.links.new(rp.outputs[0], bp.inputs['Base Color'])
tn = nt2.nodes.new('ShaderNodeTangent'); tn.direction_type = 'UV_MAP'; tn.uv_map = 'UV'; nt2.links.new(tn.outputs[0], bp.inputs['Tangent'])

# — piezas —
esculpir('Cabeza', cabeza, (-0.24, 0.97, -0.21), (0.24, 1.56, 0.21), 0.0032, 26000, mp)
esculpir('Brazo', brazo, (0.06, 0.36, -0.07), (0.31, 1.03, 0.12), 0.0019, 16000, mp, True)
esculpir('Camiseta', camiseta, (-0.24, 0.69, -0.13), (0.24, 1.08, 0.13), 0.0019, 26000, mcam)
for i, (n, an) in enumerate((('Cuello', 0.012), ('Puño', 0.0135), ('Bajo', 0.007))):
    esculpir(n, ribete(i, an), (-0.24, 0.69, -0.13), (0.24, 1.08, 0.13), 0.0018, 9000, mrib if i < 2 else mcam)
esculpir('Pantalón', pantalon, (-0.25, 0.08, -0.13), (0.25, 0.785, 0.14), 0.0032, 26000, mvaq)
esculpir('Vuelta', vuelta, (-0.25, 0.08, -0.13), (0.25, 0.18, 0.15), 0.0022, 12000, mvaq)
esculpir('Suela', suela, (0.03, -0.002, -0.12), (0.20, 0.036, 0.20), 0.0013, 10000, mbla, True)
esculpir('Zapato', zapato, (0.03, 0.005, -0.12), (0.20, 0.14, 0.20), 0.002, 6000, mros, True)
esculpir('Puntera', puntera, (0.03, 0.005, -0.12), (0.20, 0.14, 0.20), 0.002, 5000, mbla, True)
esculpir('Lengüeta', lengueta, (0.03, 0.005, -0.12), (0.20, 0.14, 0.20), 0.002, 4000, mbla, True)
esculpir('Casquete', casquete, (-0.2, 1.17, -0.21), (0.2, 1.56, 0.2), 0.0034, 6000, mpe)
V, F, U, k = [], [], [], 0
for v, f, u in MECH:
    V.append(v); U.append(u); F += [tuple(i + k for i in x) for x in f]; k += len(v)
o = poner_malla('Pelo', np.concatenate(V), F, mpe, uv=np.concatenate(U))
md = o.modifiers.new('Suavizar', 'SUBSURF'); md.levels = md.render_levels = 1

# — trazos sobre una superficie: boca, cejas, costuras, cordones —
def tubo(nombre, C, N, W, T, mat, m=10, e=2.0):
    v, f, u = barrido(C, N, W, T, m, e); return poner_malla(nombre, v, f, mat)
def sobre_cara(xs, ys, ex=0.0):
    z = frente_cara(xs, ys); P = np.stack([xs, ys, z], 1).astype(np.float32); N = normales(craneo, P); return P + N * ex, N
u = np.linspace(-1, 1, 41)
C, N = sobre_cara(0.038 * u, 1.2075 + 0.0085 * np.abs(u) ** 2.0 + 0.0015 * u, 0.0002)
tubo('Boca', C, N, 0.0017 * (1 - 0.75 * np.abs(u) ** 3), np.full(41, 0.0010), mbo)
for s in (-1, 1):
    a = np.linspace(-1, 1, 11)
    C, N = sobre_cara(s * (0.0395 + 0.0012 * (1 - a * a)), 1.2168 + 0.0034 * a, 0.0001)
    tubo('Comisura', C, N, 0.0010 * (1 - 0.8 * a * a), np.full(11, 0.0008), mbo)
    t = np.linspace(0, 1, 19)
    C, N = sobre_cara(s * (0.046 + 0.063 * t), 1.377 + 0.0065 * np.sin(t * np.pi) - 0.007 * t, 0.0022)
    tubo('Ceja', C, N, 0.0074 * (0.72 + 0.28 * suave(0, 0.25, t)) * (0.25 + 0.75 * suave(1.02, 0.55, t)), 0.0034 * (0.4 + 0.6 * np.sin(np.pi * np.clip(t, .06, .94))), mce, 12, 2.6)

# — ojos: globo, iris grande, brillos, párpado con su raya y pestañas —
def esf(nombre, c, mats, ey, escala, polo=None, corte_ang=None, r=1.0, ex=0.0, n=48):
    """casquete de esfera alrededor de +z, deformado con el ojo"""
    a = np.linspace(0, corte_ang or np.pi, n // 2); b = np.linspace(0, 2 * np.pi, n, endpoint=False)
    A, B = np.meshgrid(a, b, indexing='ij')
    v = np.stack([np.sin(A) * np.cos(B), np.sin(A) * np.sin(B), np.cos(A)], 2).reshape(-1, 3) * r
    return v
def al_mundo(v, s):
    c, q = np.cos(GIRO_OJO), np.sin(GIRO_OJO)
    w = v * R_OJO
    w = np.stack([w[:, 0] * c + w[:, 2] * q, w[:, 1], -w[:, 0] * q + w[:, 2] * c], 1) + OJO
    return w * np.array([s, 1, 1])
def rejilla(n, m, cierra=True):
    return [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m if cierra else m - 1)]
def girar(v, dx, dy):
    c, s = np.cos(dx), np.sin(dx); v = np.stack([v[:, 0] * c + v[:, 2] * s, v[:, 1], -v[:, 0] * s + v[:, 2] * c], 1)
    c, s = np.cos(dy), np.sin(dy); return np.stack([v[:, 0], v[:, 1] * c + v[:, 2] * s, -v[:, 1] * s + v[:, 2] * c], 1)
for s in (-1, 1):
    m = 48
    sf = lambda F: F if s > 0 else [f[::-1] for f in F]
    poner_malla('Ojo', al_mundo(esf('', 0, 0, 0, 0, n=m), s), sf(rejilla(m // 2, m)), mesc)
    # mira un poco hacia dentro (en coordenadas de su lado)
    poner_malla('Iris', al_mundo(girar(esf('', 0, 0, 0, 0, corte_ang=0.72, r=1.012, n=m), -0.13, 0.03), s), sf(rejilla(m // 2, m)), mpu)
    for dx, dy, r in ((0.30 * s - 0.05, 0.36, 0.19), (-0.30 * s - 0.12, -0.32, 0.085)):
        poner_malla('Brillo', al_mundo(girar(esf('', 0, 0, 0, 0, corte_ang=r, r=1.03, n=24), dx, dy), s), sf(rejilla(12, 24)), mbr)
    # párpado de arriba: un gajo de esfera; su filo lleva la raya
    def filo(b, alto): return girar(np.stack([np.cos(b), np.zeros_like(b), np.sin(b)], 1), 0, alto)
    b = np.linspace(-0.12, np.pi + 0.12, 40)
    caidas = np.linspace(FILO, 1.6, 10)
    v = np.concatenate([filo(b, a) * 1.03 for a in caidas])
    poner_malla('Párpado', al_mundo(v, s), sf([f for f in rejilla(10, 40, False)]), mp)
    b = np.linspace(-0.02, np.pi - 0.05, 40)
    P = al_mundo(filo(b, FILO + 0.01) * 1.05, s); N = al_mundo(filo(b, FILO + 0.01) * 2, s) - P; N /= np.linalg.norm(N, axis=1, keepdims=True)
    q = np.linspace(1, 0, 40) # 1 = lado de fuera
    tubo('Raya', P, N, 0.0012 + 0.0032 * suave(0.05, 0.75, q), np.full(40, 0.0016), mneg)
    for ang, l, sube in ((0.06, 0.017, 0.35), (0.30, 0.018, 0.75), (0.56, 0.0145, 1.05)):
        p0 = al_mundo(filo(np.array([ang]), FILO + 0.01) * 1.05, s)[0]
        t = np.linspace(0, 1, 12)[:, None]
        d = np.array([s * np.cos(sube), np.sin(sube), 0.25])
        C = p0 + d * l * t + np.array([0, 1, 0.2]) * l * 0.35 * t ** 2
        tubo('Pestaña', C, np.tile([0, 0, 1.0], (12, 1)), 0.0030 * (1 - t[:, 0]) ** 0.8 + 0.0002, 0.0018 * (1 - t[:, 0]) + 0.0002, mneg)

# — flor de la camiseta, pegada a la tela —
def parche(nombre, forma, cx, cy, ex, mat, aros=14, m=96):
    a = np.linspace(0, 2 * np.pi, m, endpoint=False); r = np.linspace(0.001, 1, aros)
    A, R = np.meshgrid(a, r); X = cx + np.cos(A) * forma(A) * R; Y = cy + np.sin(A) * forma(A) * R
    def z(x, y): return frente_cara(x, y, lambda P: camiseta_solida(P))
    P = np.stack([X.ravel(), Y.ravel(), z(X, Y).ravel()], 1).astype(np.float32)
    P = P + normales(camiseta_solida, P) * (0.0024 + ex)
    poner_malla(nombre, P, rejilla(aros, m), mat)
for i in range(6):
    a = np.pi / 2 + i * np.pi / 3
    parche('Pétalo', lambda A, a=a: 1 / np.sqrt((np.cos(A - a) / 0.0205) ** 2 + (np.sin(A - a) / 0.0165) ** 2), 0.004 + 0.0375 * np.cos(a), 0.900 + 0.0375 * np.sin(a), 0.0002, mfl1, 8, 40)
parche('Centro', lambda A: 0.0 * A + 0.0195, 0.004, 0.900, 0.0007, mfl2, 8, 48)

# — costuras del vaquero —
def costura(nombre, xs, ys, ex=0.0004, r=0.0011, mat=mcos):
    z = frente_cara(xs, ys, pantalon); P = np.stack([xs, ys, z], 1).astype(np.float32); N = normales(pantalon, P, 0.002)
    return tubo(nombre, P + N * ex, N, np.full(len(xs), r), np.full(len(xs), r * 0.7), mat, 8)
t = np.linspace(0, 1, 30)
for s in (-1, 1):
    for d in (0, 0.0045):
        costura('Bolsillo', s * (0.075 + 0.062 * suave(0, 1, t) + d * 0.3), 0.722 - (0.058 + d) * np.sin(t * np.pi / 2) ** 1.6 + d * 0)
costura('Bragueta', 0.020 - 0.018 * suave(0.72, 1, t), 0.735 - 0.095 * t)
costura('Bragueta', 0.001 + 0 * t, 0.735 - 0.112 * t, 0.0002, 0.0014)
# — cordones —
qz = [0.066, 0.050, 0.034, 0.018]
for s in (1, -1):
    for i, z in enumerate(qz):
        for cruz in (0, 1):
            tt = np.linspace(-1, 1, 15); x = tt * (0.0235 - 0.001 * i); zz = z + (0.0075 * tt * (1 if cruz else -1))
            y = np.full(15, 0.05); lo, hi = np.full(15, 0.0), np.full(15, 0.2)
            def loc(y): return np.stack([x, y, zz], 1).astype(np.float32)
            for _ in range(22):
                mm = (lo + hi) / 2; dd = horma(loc(mm)) < 0; lo, hi = np.where(dd, mm, lo), np.where(dd, hi, mm)
            L = loc(lo); N = normales(horma, L); L = L + N * (0.0036 + 0.0012 * cruz * (1 - tt[:, None] ** 2))
            c, q = np.cos(0.06), np.sin(0.06); gir = lambda v: np.stack([v[:, 0] * c + v[:, 2] * q, v[:, 1], -v[:, 0] * q + v[:, 2] * c], 1)
            tubo('Cordón', (gir(L) * GZ + ZAP) * [s, 1, 1], gir(N) * [s, 1, 1], np.full(15, 0.0036), np.full(15, 0.0017), mcor, 8)

# ───────────────────────── Estudio y fotos ─────────────────────────
mm, _ = material('Suelo', '#FFFFFF', Roughness=0.9)
bpy.ops.mesh.primitive_plane_add(size=40); su = bpy.context.object; su.data.materials.append(mm); su.is_shadow_catcher = True
w = bpy.data.worlds.new('Mundo'); esc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 0.985, 0.97, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.52
def luz(n, pos, tam, w_, col=(1, 1, 1)):
    l = bpy.data.lights.new(n, 'AREA'); l.size = tam; l.energy = w_; l.color = col; o = bpy.data.objects.new(n, l); esc.collection.objects.link(o); o.location = pos
    from mathutils import Vector
    o.rotation_euler = (Vector((0, 0, 0.95)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
luz('Principal', (1.9, -2.6, 2.7), 1.5, 60, (1, 0.97, 0.935))
luz('Relleno', (-2.4, -2.2, 1.5), 2.2, 18, (0.93, 0.96, 1))
luz('Contra', (-1.3, 2.3, 2.5), 1.0, 70)
luz('Contra2', (1.8, 2.0, 2.0), 0.8, 40)
cam = bpy.data.cameras.new('Cámara'); co = bpy.data.objects.new('Cámara', cam); esc.collection.objects.link(co); esc.camera = co
esc.render.engine = 'CYCLES'; esc.cycles.device = 'CPU'; esc.cycles.samples = 28; esc.cycles.use_denoising = True; esc.cycles.max_bounces = 5
esc.render.film_transparent = True; esc.view_settings.view_transform = 'Standard'; esc.render.image_settings.file_format = 'PNG'
from mathutils import Vector
bpy.ops.wm.save_as_mainfile(filepath=SAL + '/chica.blend', compress=True)
print('tris', sum(len(p.vertices) - 2 for o in esc.objects if o.type == 'MESH' for p in o.data.polygons), f'{time.time() - T0:.1f}s', flush=True)
DEF = {'cuerpo': (0, 0.79, 4.9, 0.02, 480, 760, 96), 'cara': (0, 1.30, 2.6, 0.03, 640, 640, 130), 'tres': (0.65, 0.79, 4.9, 0.10, 480, 760, 96), 'perfil': (1.57, 0.79, 4.9, 0.05, 480, 760, 96), 'espalda': (2.7, 0.79, 4.9, 0.10, 480, 760, 96), 'caratres': (0.6, 1.30, 2.6, 0.05, 640, 640, 130), 'mano': (0.5, 0.50, 2.4, 0.05, 480, 480, 170), 'pies': (0.35, 0.10, 2.4, 0.45, 640, 420, 130)}
for v in VISTAS:
    a, y, d, el, W, H, foc = DEF[v]
    pos = Vector((np.sin(a) * np.cos(el) * d, -np.cos(a) * np.cos(el) * d, y + np.sin(el) * d))
    mira = Vector((0.17 if v == 'mano' else 0, 0, y))
    co.location = pos; co.rotation_euler = (mira - pos).to_track_quat('-Z', 'Y').to_euler(); cam.lens = foc
    esc.render.resolution_x, esc.render.resolution_y = int(W * TAM), int(H * TAM); esc.render.filepath = f'{SAL}/{v}.png'
    bpy.ops.render.render(write_still=True); print(v, f'{time.time() - T0:.1f}s', flush=True)
