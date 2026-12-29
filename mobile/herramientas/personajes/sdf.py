"""Formas orgánicas: se describen como distancias, se mallan y se colocan
exactamente sobre la superficie (así las normales salen perfectas)."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes


def suave(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def union(a, b, k=0.0):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def resta(a, b, k=0.0):
    return -union(-a, b, k)


def corte(a, b, k=0.0):
    return -union(-a, -b, k)


def rot(P, c, ex=0, ey=0, ez=0):
    """P en el sistema de un objeto con centro c, girado ez, ex y luego ey."""
    q = P - np.asarray(c, np.float32)
    cx, sx, cy, sy, cz, sz = np.cos(ex), np.sin(ex), np.cos(ey), np.sin(ey), np.cos(ez), np.sin(ez)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return q @ (Ry @ Rx @ Rz).astype(np.float32)


def elipsoide(p, r):
    r = np.asarray(r, np.float32)
    k0 = np.linalg.norm(p / r, axis=1)
    k1 = np.linalg.norm(p / (r * r), axis=1) + 1e-9
    return k0 * (k0 - 1) / k1


def capsula(P, a, b, ra, rb):
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32)
    d = b - a
    h = np.clip((P - a) @ d / (d @ d), 0, 1)
    return np.linalg.norm(P - a - h[:, None] * d, axis=1) - (ra + (rb - ra) * h)


def caja(p, r, e):
    q = np.abs(p) - (np.asarray(r, np.float32) - e)
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - e


def torre(P, ys, w, d, cx=None, cz=None, n=2.3):
    """Un cuerpo por secciones: a cada altura, medio ancho, medio fondo y centro."""
    f = lambda v: PchipInterpolator(ys, v)(np.clip(P[:, 1], ys[0], ys[-1])) if np.ndim(v) else (v or 0.0)
    x, z = P[:, 0] - f(cx), P[:, 2] - f(cz)
    a, b = f(w), f(d)
    q = ((np.abs(x) / a) ** n + (np.abs(z) / b) ** n) ** (1 / n) + 1e-9
    r = np.hypot(x, z)
    lado = np.where(r < 1e-5, -np.minimum(a, b), r - r / q)
    return np.maximum(lado, np.maximum(ys[0] - P[:, 1], P[:, 1] - ys[-1]))


def gradiente(f, P, e=0.0006):
    g = np.empty_like(P)
    for i in range(3):
        d = np.zeros(3, np.float32)
        d[i] = e
        g[:, i] = f(P + d) - f(P - d)
    return g / (2 * e)


def normales(f, P, e=0.0012):
    g = gradiente(f, P, e)
    return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)


def pegar(f, P, pasos=3, tope=0.004):
    for _ in range(pasos):
        g = gradiente(f, P)
        v = f(P)[:, None] * g / (np.sum(g * g, 1, keepdims=True) + 1e-6)
        l = np.linalg.norm(v, axis=1, keepdims=True)
        P = P - v * np.minimum(1, tope / (l + 1e-9))
    return P


def malla(f, lo, hi, paso):
    lo, hi = np.asarray(lo, np.float32), np.asarray(hi, np.float32)
    n = np.ceil((hi - lo) / paso).astype(int) + 1
    x, y, z = (lo[i] + np.arange(n[i], dtype=np.float32) * paso for i in range(3))
    v = np.empty(n, np.float32)
    for i in range(0, n[0], 24):
        X, Y, Z = np.meshgrid(x[i:i + 24], y, z, indexing='ij')
        v[i:i + 24] = f(np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1).astype(np.float32)).reshape(X.shape)
    V, F, _, _ = marching_cubes(v, 0, spacing=(paso,) * 3)
    return pegar(f, (V + lo).astype(np.float32), 2), F.astype(np.int32)


def barrido(C, N, W, T, m=12, e=2.0, vuelta=None):
    """Un mechón: recorre los puntos C (normal N hacia fuera) con ancho W y grosor T."""
    C, N, W, T = map(lambda a: np.asarray(a, float), (C, N, W, T))
    t = np.gradient(C, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
    B = np.cross(t, N)
    B /= np.linalg.norm(B, axis=1, keepdims=True) + 1e-9
    N = np.cross(B, t)
    if vuelta is not None:
        c, s = np.cos(vuelta)[:, None], np.sin(vuelta)[:, None]
        B, N = B * c + N * s, N * c - B * s
    a = np.arange(m) / m * 2 * np.pi
    ca, sa = np.cos(a), np.sin(a)
    sg = lambda v: np.sign(v) * np.abs(v) ** (2 / e)
    V = C[:, None] + B[:, None] * (sg(ca)[None, :, None] * W[:, None, None]) + N[:, None] * (sg(sa)[None, :, None] * T[:, None, None])
    k = len(C)
    F = []
    for i in range(k - 1):
        for j in range(m):
            q = (j + 1) % m
            F.append((i * m + j, i * m + q, (i + 1) * m + q, (i + 1) * m + j))
    largo = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    uv = np.stack([np.broadcast_to(ca[None] * W[:, None], (k, m)), np.broadcast_to(largo[:, None], (k, m))], 2)
    return V.reshape(-1, 3), F + [tuple(range(m))[::-1], tuple((k - 1) * m + j for j in range(m))], uv.reshape(-1, 2)
