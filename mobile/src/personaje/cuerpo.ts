// El cuerpo y la ropa. No es una imagen plana: hombros, caderas, bolsillos y
// dibujos tienen su sitio alrededor del cuerpo y se colocan según el giro, así
// que se puede ver de frente, de lado y de espaldas.

import type { Pose, Mano } from './movimientos';
import { abs, al, atan2, cos, curva, hechas, hypot, lapiz, max, mezcla, min, mz, PI, sign, sin, sombra, sua, T, tenir, type XY } from './pintura';
import { ABIERTAS, type Personaje } from './tipos';

export const SUELO = 985;
type Piel = { piel: string; sP: string; tP: string; tono: [number, string][] };
type Tubo = { I: XY[]; D: XY[]; E: XY[] };

// altura, medio ancho de frente, y fondo por delante y por detrás
const TALLE = [[40, 37, 30, 34], [54, 78, 40, 46], [74, 112, 52, 58], [108, 122, 62, 66], [190, 116, 70, 60], [282, 112, 64, 52], [352, 122, 64, 70], [402, 132, 68, 80]];
const enTalle = (y: number, c: 1 | 2 | 3) => { let i = 0; while (i < TALLE.length - 2 && y > TALLE[i + 1][0]) i++; const a = TALLE[i], b = TALLE[i + 1]; return a[c] + (b[c] - a[c]) * max(0, min(1, (y - a[0]) / (b[0] - a[0]))); };

/** Una pieza ilustrada con el contorno tan grueso como el del resto y, en las manos, la muñeca a la medida del brazo. */
function manoDe(n: string, tono: [number, string][], borde: string) {
  const im = tenir(n, tono), k = `mano-${n}-${im.dataset.k}`, ya = hechas.get(k); if (ya) return ya;
  const W = im.width, Hh = im.height, a = document.createElement('canvas'), c = document.createElement('canvas'); a.width = c.width = W + 12; a.height = c.height = Hh + 12;
  const y = a.getContext('2d')!, [corte, cx, k0] = n === 'mano' ? [62, 78, 0.95] : n === 'palma' ? [183, 85, 0.78] : n === 'puno' ? [118, 64, 0.72] : [0, 0, 1];
  if (k0 === 1) y.drawImage(im, 6, 6); else for (let f = 0; f < Hh; f++) { const e = 1 - (1 - k0) * (1 - sua(0, 46, abs(f - corte))); y.drawImage(im, 0, f, W, 1, 6 + cx - cx * e, 6 + f, W * e, 1.2); }
  const s = document.createElement('canvas'); s.width = a.width; s.height = a.height; const g = s.getContext('2d')!; g.drawImage(a, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = borde; g.fillRect(0, 0, s.width, s.height);
  const o = c.getContext('2d')!; for (let i = 0; i < 16; i++) o.drawImage(s, cos((i * PI) / 8) * 2.8, sin((i * PI) / 8) * 2.8); o.drawImage(a, 0, 0);
  hechas.set(k, c); return c;
}

/** Las figuras que se estampan en la camiseta, con el centro en 0. */
const FIGURAS: Record<string, XY[]> = {
  corazon: curva([[0, 40], [-34, 8], [-38, -18], [-20, -32], [0, -16], [20, -32], [38, -18], [34, 8], [0, 40]], 7),
  estrella: Array.from({ length: 11 }, (_, i): XY => { const f = (PI * i) / 5 - PI / 2, r = i % 2 ? 18 : 42; return [cos(f) * r, sin(f) * r]; }),
  rayo: [[10, -44], [-26, 6], [-4, 6], [-12, 44], [28, -10], [4, -10], [10, -44]],
};

export function cuerpo(x: CanvasRenderingContext2D, p: Personaje, q: Pose, { piel, sP, tP, tono }: Piel) {
  const { camino, tinta, raya, tela, mancha } = lapiz(x), K = 0.9 + p.ancho * 0.4;
  const ct = cos(q.giro), st = sin(q.giro), lado = abs(st), frente = ct >= 0, cad = q.cadera, tx = q.torso, re = q.respira * 3;
  const base = (y: number) => tx * (1 - sua(60, 390, y)) * 0.6 + cad * sua(60, 390, y);
  /** de un punto de la ropa vista de frente (o de espaldas) a la pantalla; z > 0 si se ve */
  const M = (a: number, y: number, detras = false): [number, number, number] => {
    const w = enTalle(y, 1) * K, u = max(-1, min(1, a / w)), c = Math.sqrt(1 - u * u), d = (detras ? -enTalle(y, 3) : enTalle(y, 2)) * (0.75 + 0.25 * K) * c;
    return [a * ct + d * st + base(y), y, d * ct - a * st];
  };
  const visto = (l: XY[], w: number, c: string, detras = false) => { const m = l.map(([a, y]) => M(a, y, detras)); if (m.every((v) => v[2] > 0)) raya(m.map((v) => [v[0], v[1]] as XY), w, c); };
  const orilla = (y: number, s: number) => { const f = 0.75 + 0.25 * K, d = (enTalle(y, 2) + enTalle(y, 3)) / 2, c = (enTalle(y, 2) - enTalle(y, 3)) / 2; return base(y) + st * c * f + s * hypot(enTalle(y, 1) * K * ct, d * f * st); };

  const L = (s: number, y1 = 388): XY[] => [40, 54, 74, 108, 190, 282, 352, y1].map((y) => [orilla(y, s), y - (y < 200 ? re * (y < 50 ? 0.6 : 1) : 0)]);
  const todo = [...curva(L(1), 8), ...curva([[orilla(388, 1), 388], [base(388), 402], [orilla(388, -1), 388]], 8), ...curva(L(-1).reverse(), 8)];

  // ───────── extremidades ─────────
  // Las uniones no se ven: cada miembro se funde con la pieza de la que sale. El
  // relleno tapa la línea de debajo, el contorno solo se marca por fuera de esa
  // pieza, y por dentro la línea nace poco a poco (la axila, el codo).
  const fuera = (l: XY[]) => { x.beginPath(); x.rect(-900, -900, 1800, 2700); l.forEach((a, i) => (i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]))); x.closePath(); x.clip('evenodd'); };
  /** una línea que va cogiendo grosor entre d0 y d1 (en distancia desde su principio) */
  const nace = (l: XY[], w: number, c: string, d0: number, d1: number) => {
    const A: XY[] = [], B: XY[] = []; let d = 0;
    l.forEach((a, i) => { const m = l[max(0, i - 1)], o = l[min(l.length - 1, i + 1)], dx = o[0] - m[0], dy = o[1] - m[1], h = hypot(dx, dy) || 1; if (i) d += hypot(a[0] - m[0], a[1] - m[1]); const k = (w / 2) * sua(d0, d1, d); A.push([a[0] - (dy / h) * k, a[1] + (dx / h) * k]); B.push([a[0] + (dy / h) * k, a[1] - (dx / h) * k]); });
    camino([...A, ...B.reverse()]); x.fillStyle = c; x.fill();
  };
  /** eje de un miembro con la articulación redondeada */
  const eje = (a: XY, b: XY, c: XY): XY[] => {
    const o: XY[] = [], r = 0.3, en = (p1: XY, p2: XY, k: number): XY => [p1[0] + (p2[0] - p1[0]) * k, p1[1] + (p2[1] - p1[1]) * k], e = en(b, a, r), s = en(b, c, r);
    for (let i = 0; i < 10; i++) o.push(en(a, e, i / 10));
    for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t; o.push([u * u * e[0] + 2 * u * t * b[0] + t * t * s[0], u * u * e[1] + 2 * u * t * b[1] + t * t * s[1]]); }
    for (let i = 1; i <= 10; i++) o.push(en(s, c, i / 10));
    return o;
  };
  const tubo = (E: XY[], w: (u: number) => number, u0 = 0, u1 = 1): Tubo => {
    const I: XY[] = [], D: XY[] = [], C: XY[] = [], n = E.length - 1;
    for (let i = Math.round(u0 * n); i <= Math.round(u1 * n); i++) {
      const m = E[max(0, i - 1)], o = E[min(n, i + 1)], dx = o[0] - m[0], dy = o[1] - m[1], d = hypot(dx, dy) || 1, k = w(i / n) / 2;
      I.push([E[i][0] + (dy / d) * k, E[i][1] - (dx / d) * k]); D.push([E[i][0] - (dy / d) * k, E[i][1] + (dx / d) * k]); C.push(E[i]);
    }
    return { I, D, E: C };
  };
  const pintaTubo = (t: Tubo, c: string, sc: string, tc: string, tapa = true, hombro = false, limpio = hombro ? 1 : 0, une?: XY[], dentro = true) => {
    const m = t.E.length >> 1, gorro: XY[] = [];
    if (hombro) { const [a, e] = [t.D[0], t.E[0]], v: XY = [a[0] - e[0], a[1] - e[1]], w: XY = [e[0] - t.E[1][0], e[1] - t.E[1][1]], d = hypot(w[0], w[1]) || 1, R = hypot(v[0], v[1]); for (let i = 1; i < 10; i++) { const f = (PI * i) / 10; gorro.push([e[0] + v[0] * cos(f) + (w[0] / d) * R * sin(f), e[1] + v[1] * cos(f) + (w[1] / d) * R * sin(f)]); } }
    const punta = (): XY[] => { const n = t.E.length - 1, a = t.I[n], b = t.D[n], e = t.E[n], o = t.E[n - 1], d = hypot(e[0] - o[0], e[1] - o[1]) || 1; return curva([a, [(a[0] + b[0]) / 2 + ((e[0] - o[0]) / d) * 4, (a[1] + b[1]) / 2 + ((e[1] - o[1]) / d) * 4], b], 6); }, fin = tapa ? punta() : [];
    const l = [...t.I, ...fin, ...[...t.D].reverse(), ...gorro], der = t.I[m][0] > t.D[m][0] ? t.I : t.D; // la sombra, en el lado que mira a la derecha
    camino(l); x.fillStyle = c; x.fill();
    x.save(); camino(l); x.clip();
    mancha([...der, ...[...der].reverse().map((a, i, r) => { const e = t.E[r.length - 1 - i], k = 0.5 * (1 - limpio * (1 - sua(0, 0.3, (r.length - 1 - i) / r.length))); return [a[0] + (e[0] - a[0]) * k, a[1] + (e[1] - a[1]) * k] as XY; })], sc, 0.8);
    x.restore();
    x.strokeStyle = tc; x.lineWidth = 4.6; if (!tapa) x.lineCap = 'butt';
    const lineas = () => { if (gorro.length) { camino([t.D[0], ...gorro, t.I[0]], false); x.stroke(); } camino(t.I, false); x.stroke(); camino(t.D, false); x.stroke(); };
    if (une) { x.save(); fuera(une); lineas(); x.restore(); if (dentro) { x.save(); camino(une); x.clip(); nace(t.I, 4.6, tc, 34, 96); nace(t.D, 4.6, tc, 34, 96); x.restore(); } } else lineas();
    x.lineCap = 'round'; if (tapa) { camino(fin, false); x.stroke(); }
  };
  const aro = (t: Tubo, c: string, w = 3.2) => { camino([t.I[0], t.D[0]], false); x.lineWidth = w; x.strokeStyle = T(c); x.stroke(); };

  const LARGAS = ['jersey', 'cisne', 'sudadera', 'cazadora', 'americana'], larga = LARGAS.includes(p.arriba), abierta = ABIERTAS.includes(p.arriba);
  const estampa = !abierta && p.arriba !== 'tirantes' ? p.estampado : p.arriba === 'tirantes' ? p.estampado : 'liso';

  const lejos = st > 0 ? 1 : -1; // el lado que queda más lejos
  const z = (s: number) => (s < 0 ? q.zi : q.zd), cerca = (s: number) => lado > 0.35 && s === -lejos;
  const cadera: XY[] = [[-400, 340], [400, 340], [400, 461], [-400, 461]];

  /** s: −1 el de la izquierda visto de frente, 1 el otro */
  const brazo = (s: number, modo: 'entero' | 'hombro' = 'entero') => {
    const a = s < 0 ? q.bi : q.bd, f = s < 0 ? q.fi : q.fd, mano: Mano = s < 0 ? q.mi : q.md, r1 = (a[0] * PI) / 180, r2 = ((a[0] + a[1]) * PI) / 180, f1 = (f[0] * PI) / 180, f2 = ((f[0] + f[1]) * PI) / 180, L1 = 168, L2 = 150;
    const va = (r: number, h: number): XY => { const c = max(0, cos(r)); return [s * sin(r) * ct + st * (sin(h) * c + 0.72 * abs(sin(r)) * sua(0.35, 0.9, abs(r))), c > 0 ? c * cos(h) : cos(r)]; };
    const d1 = va(r1, f1), d2 = va(r2, f2), P0: XY = [s * 98 * K * ct - st * 6 + base(104), 104 - re], P1: XY = [P0[0] + d1[0] * L1, P0[1] + d1[1] * L1], P2: XY = [P1[0] + d2[0] * L2, P1[1] + d2[1] * L2];
    const E = eje(P0, P1, P2), gordo = 0.8 + 0.2 * K, wp = (u: number) => (56 - 24 * sua(0.05, 1, u)) * gordo;
    const junto = p.arriba === 'tirantes' && modo === 'entero' && (cerca(s) || z(s)) ? undefined : todo;
    if (modo === 'hombro') { x.save(); x.beginPath(); x.arc(P0[0], P0[1] - 6, 56, 0, 7); x.clip(); if (abierta) { const o = M(s * 62 * K, 100)[0]; x.beginPath(); x.rect(s * ct > 0 ? o : o - 400, -100, 400, 600); x.clip(); } }
    else {
    const cosa = s < 0 ? q.cosaI : q.cosaD;
    if (cosa) { x.save(); x.translate(P2[0] + d2[0] * 46, P2[1] + d2[1] * 46); cosa(x); x.restore(); }
    x.save(); x.translate(P2[0], P2[1]);
    const ang = atan2(d2[0], d2[1]), arriba = d2[1] < 0 && mano !== 'mano';
    x.rotate(-ang + (arriba ? PI : 0) + (s * q.giroMano * PI) / 180);
    const vuelta = lado > 0.6 ? st > 0 : (s < 0) === frente;
    x.scale(vuelta === (mano === 'mano') ? -1 : 1, 1);
    const im = manoDe(mano, tono, tP), k = mano === 'mano' ? 0.56 : 0.54, gm = 0.9 + 0.1 * K;
    if (mano === 'mano') x.drawImage(im, -(78 + 6) * k * gm, -(62 + 6) * k - 5, im.width * k * gm, im.height * k);
    else { const ax = mano === 'palma' ? 88 : 66, ay = mano === 'palma' ? 183 : 118; x.scale(1, arriba ? 1 : -1); x.drawImage(im, -(ax + 6) * k * gm, -(ay + 6) * k + 5, im.width * k * gm, im.height * k); }
    x.restore();
    }
    if (modo === 'entero' && d1[0] * d2[0] + d1[1] * d2[1] < -0.35 * hypot(...d1) * hypot(...d2)) { // muy doblado: el antebrazo va por encima
      const c = p.color, wm = (u: number) => (78 - 26 * sua(0.1, 0.9, u)) * gordo, recto = (A: XY, B: XY): XY[] => Array.from({ length: 13 }, (_, i) => [A[0] + ((B[0] - A[0]) * i) / 12, A[1] + ((B[1] - A[1]) * i) / 12]), U = recto(P0, P1), F = recto(P1, P2);
      pintaTubo(tubo(U, (u) => (larga ? wm(u / 2) : wp(u / 2))), larga ? c : piel, larga ? sombra(c) : sP, larga ? T(c) : tP, false, true, 1, junto);
      if (!larga && p.arriba !== 'tirantes') pintaTubo(tubo(U, (u) => (70 + 8 * sua(0, 0.4, u)) * gordo, 0, 0.75), c, sombra(c), T(c), true, true, 1, junto);
      const tU = tubo(U, (u) => (larga ? wm(u / 2) : wp(u / 2))), codo = [...tU.I, ...[...tU.D].reverse()];
      pintaTubo(tubo(F, (u) => (larga ? wm(0.5 + u / 2) : wp(0.5 + u / 2)), 0, larga ? 0.92 : 1), larga ? c : piel, larga ? sombra(c) : sP, larga ? T(c) : tP, larga, true, 1, !larga && p.arriba !== 'tirantes' ? undefined : codo);
      if (larga) aro(tubo(F, (u) => wm(0.5 + u / 2), 0.74, 0.78), c);
      return;
    }
    if (p.arriba === 'tirantes') { pintaTubo(tubo(E, (u) => wp(u) + 12 * (1 - sua(0, 0.3, u))), piel, sP, tP, false, true, 1, junto, modo === 'entero'); if (modo === 'hombro') x.restore(); return; }
    if (!larga && modo === 'entero') pintaTubo(tubo(E, wp), piel, sP, tP, false);
    const c = p.color, fin = larga ? 0.96 : p.arriba === 'camisa' ? 0.55 : p.arriba === 'vestido' ? 0.3 : 0.42, mas = p.arriba === 'cazadora' ? 8 : p.arriba === 'cisne' ? -8 : 0, wt = (u: number) => (larga ? 78 + mas - 26 * sua(0.1, 0.9, u) + 4 * sua(0.55, 0.85, u) : 78 - 4 * u) * gordo * (0.9 + 0.1 * sua(0, 0.2, u));
    pintaTubo(tubo(E, wt, 0, fin), c, sombra(c), T(c), true, true, 1, junto, modo === 'entero');
    if (modo === 'hombro') { x.restore(); return; }
    const t = tubo(E, wt, 0, fin), n = t.I.length - 1, linea = al(T(c), 0.75);
    if (estampa === 'rayas' || estampa === 'cuadros') for (const u of larga ? [0.1, 0.24, 0.38, 0.52, 0.66, 0.8] : p.arriba === 'vestido' ? [0.1] : [0.1, 0.24]) { const z = tubo(E, (v) => wt(v) - 5, u, u + 0.055); mancha([...z.I, ...z.D.reverse()], p.color2, estampa === 'rayas' ? 0.92 : 0.5); }
    if (estampa === 'lunares') for (let i = 2, j = 0; i < n - 1; i += 3, j++) for (const m of j % 2 ? [0] : [-0.55, 0.55]) { const g = m < 0 ? t.I[i] : t.D[i], e = t.E[i]; x.beginPath(); x.arc(e[0] + (g[0] - e[0]) * abs(m), e[1] + (g[1] - e[1]) * abs(m), 6, 0, 7); x.fillStyle = p.color2; x.fill(); }
    if (larga && p.arriba !== 'americana' || p.arriba === 'camisa' || p.arriba === 'polo') { const u0 = larga ? 0.86 : p.arriba === 'polo' ? 0.36 : 0.45, cp = p.arriba === 'polo' ? p.color2 : larga ? mz(c, '#2A1B3A', p.arriba === 'cazadora' ? 0.28 : 0.08) : c; pintaTubo(tubo(E, (u) => wt(u) + (larga ? -2 : 7), u0, fin), cp, sombra(cp), T(cp)); aro(tubo(E, wt, u0, u0 + 0.04), cp); }
    else if (p.arriba === 'americana') { for (const u of [0.86, 0.91]) { const z = tubo(E, wt, u, u), b = frente ? z.D[0] : z.I[0], e = z.E[0]; x.beginPath(); x.arc(b[0] + (e[0] - b[0]) * 0.35, b[1] + (e[1] - b[1]) * 0.35, 3.2, 0, 7); x.fillStyle = T(c); x.fill(); } }
    else { const m = (i: number): XY[] => [t.I[i], t.E[i], t.D[i]].map((b, j) => [b[0] + (t.E[i][0] - b[0]) * (j === 1 ? 0 : 0.18), b[1] + (t.E[i][1] - b[1]) * (j === 1 ? 0 : 0.18)]); raya(m(n - 2), 1.8, linea); }
    if (larga) { const j = Math.round(n * 0.5), d = s < 0 ? t.D : t.I, e = (i: number, k2: number): XY => [d[i][0] + (t.E[i][0] - d[i][0]) * k2, d[i][1] + (t.E[i][1] - d[i][1]) * k2]; raya([e(j - 1, 0.05), e(j + 1, 0.55), e(j, 1.1)], 2.4, linea); raya([e(j + 3, 0.05), e(j + 3, 0.6)], 2.2, linea); }
  };

  const falda = p.arriba === 'vestido' || p.abajo === 'falda' || p.abajo === 'faldaLarga', faldon = p.arriba !== 'vestido' && p.abajo === 'faldaLarga';
  const zapato = (tob: XY, s: number) => {
    const c = p.zapatos, tc = T(c), sc = sombra(c), suela = p.calzado === 'zapatilla' ? mz(c, '#FFFFFF', 0.72) : mz(c, '#1C1218', 0.6), bota = p.calzado === 'bota', de = sign(st) || 1;
    const cana = () => { const E = eje([tob[0], tob[1] - 104], [tob[0], tob[1] - 50], [tob[0], tob[1] + 22]), corta = !falda && p.abajo !== 'corto', pie: XY[] = [[tob[0] - 200, tob[1] + 5], [tob[0] + 200, tob[1] + 5], [tob[0] + 200, tob[1] + 90], [tob[0] - 200, tob[1] + 90]]; pintaTubo(tubo(E, (u) => 74 - 14 * sua(0, 0.7, u), corta ? 0.55 : 0), c, sc, tc, false, false, 0, pie, false); if (!corta) pintaTubo(tubo(E, (u) => 82 - 14 * u, 0, 0.12), mz(c, '#FFFFFF', 0.12), sc, tc); };
    x.save(); x.translate(tob[0], tob[1] + 6);
    if (lado < 0.62 && frente) {
      x.translate(s * 5 * ct, 0); x.transform(1, 0, st * 0.42, 1, -st * 6, 0); x.rotate((-s * 7 * ct * PI) / 180); x.scale(s < 0 ? -1 : 1, 1);
      if (p.calzado === 'zapatilla') x.drawImage(manoDe('zapato', [[0.12, tc], [0.4, sc], [0.5, c], [0.56, mz(c, '#FFFFFF', 0.6)]], tc), -57 - 6 * 0.72, -44 - 6 * 0.68, 169 * 0.72, 228 * 0.68);
      else {
        tela(curva([[-46, 78], [-49, 92], [-34, 108], [0, 111], [34, 108], [49, 92], [46, 78]], 6), suela, undefined, 4);
        tela(curva([[-28, bota ? -6 : 8], [-37, 40], [-47, 78], [-32, 98], [0, 102], [32, 98], [47, 78], [37, 40], [28, bota ? -6 : 8]], 7), c, () => { mancha([[10, 0], [22, 60], [18, 110], [60, 110], [60, 0]], sc, 0.8); mancha(curva([[-28, 84], [-22, 62], [-10, 56]], 6).concat([[-14, 70], [-20, 88]]), mz(c, '#FFFFFF', 0.45), 0.6); }, 4.2);
        if (bota) { raya([[-34, 56], [0, 46], [34, 56]], 2.8, tc); for (const y of [2, 16, 30]) raya([[-14, y], [0, y + 5], [14, y]], 3, tc); }
        else { mancha(curva([[-24, 8], [-22, 34], [0, 44], [22, 34], [24, 8]], 6), sP); camino(curva([[-24, 8], [-22, 34], [0, 44], [22, 34], [24, 8]], 6), false); x.lineWidth = 3.4; x.strokeStyle = tc; x.stroke(); raya([[-24, 58], [0, 50], [24, 58]], 3, tc); }
      }
    } else if (lado < 0.62) {
      tela(curva([[-37, 84], [-40, 98], [-24, 106], [24, 106], [40, 98], [37, 84]], 6), suela, undefined, 4);
      tela(curva([[-26, p.calzado === 'mocasin' ? 24 : 2], [-33, 40], [-38, 90], [0, 95], [38, 90], [33, 40], [26, p.calzado === 'mocasin' ? 24 : 2], [0, p.calzado === 'mocasin' ? 18 : -6], [-26, p.calzado === 'mocasin' ? 24 : 2]], 6), c, () => mancha([[8, -20], [16, 100], [60, 100], [60, -20]], sc, 0.8), 4.2);
      tela(curva([[-12, 20], [-14, 60], [-12, 92], [12, 92], [14, 60], [12, 20]], 5), mz(c, '#2A1B3A', 0.1), undefined, 2.6);
    } else {
      x.scale(de * (0.86 + 0.14 * lado), 1);
      tela(curva([[-42, 84], [-46, 102], [-36, 108], [40, 108], [108, 107], [122, 94], [114, 84]], 6), suela, undefined, 4);
      const alto = p.calzado === 'mocasin' ? 26 : -6;
      tela(curva([[-32, alto], [-38, 40], [-43, 92], [30, 95], [116, 92], [112, 70], [84, 54], [50, 36], [32, alto + 6], [0, alto + 12], [-32, alto]], 7), c, () => { mancha([[-60, 78], [20, 80], [130, 76], [130, 110], [-60, 110]], sc, 0.75); mancha([[60, 52], [92, 64], [100, 74], [80, 66]], mz(c, '#FFFFFF', 0.5), 0.6); }, 4.2);
      if (p.calzado === 'zapatilla') { raya([[78, 92], [76, 72], [86, 56]], 2.8, tc); for (const i of [0, 1, 2]) raya([[36 + i * 14, 16 + i * 11 + 8], [44 + i * 13, 32 + i * 8]], 4, tc); raya([[-36, 52], [-10, 62], [20, 50]], 2.4, al(tc, 0.7)); }
      else if (bota) { for (const i of [0, 1, 2]) raya([[26 + i * 13, 8 + i * 14], [40 + i * 13, 16 + i * 13]], 3.4, tc); raya([[70, 94], [66, 70], [78, 52]], 2.6, tc); }
      else raya([[34, 92], [42, 60], [58, 42]], 3, tc);
    }
    x.restore();
    if (bota) cana();
  };
  const pierna = (s: number) => {
    const sube = s < 0 ? q.pi : q.pd, paso = s < 0 ? q.ai : q.ad, cx = base(400) + s * 66 * K * ct - st * 4, py = 520, pasa = s === lejos ? st * 24 * sua(0.8, 1, lado) : 0; // de lado, el pie de atrás asoma por delante
    const tob: XY = [s * (84 + 6 * K) * ct + st * (paso * 128 - sube * 60 - 6) + cad * 0.1 + pasa, SUELO - 92 - sube * 90 + (paso * ct * 10)], dob = sube * 26 * (1 - lado) + 4;
    const rod: XY = [(cx + tob[0]) / 2 + s * dob * ct + st * (8 + sube * 130 + abs(paso) * 8), (py + tob[1]) / 2 - sube * 17], E = eje([cx, py - 60], rod, tob);
    const w0 = mezcla(134, 146, lado) * K, w = (u: number) => (p.abajo === 'ancho' ? w0 + 4 - 6 * u : p.abajo === 'pitillo' ? w0 - (w0 - 74) * sua(0, 0.85, u) : p.abajo === 'chandal' ? w0 - (w0 - 84) * sua(0.1, 1, u) : w0 - (w0 - 92) * sua(0, 1, u)), wl = (u: number) => 104 * K - (104 * K - 50) * sua(0.05, 1, u);
    const desnuda = falda || p.abajo === 'corto';
    if (!desnuda) pintaTubo(tubo([[tob[0], tob[1] - 30], [tob[0], tob[1] + 6], [tob[0], tob[1] + 48]], () => 50), piel, sP, tP, false);
    if (desnuda) { const B = [...E, [tob[0], tob[1] + 16] as XY, [tob[0], tob[1] + 32] as XY, [tob[0], tob[1] + 48] as XY]; pintaTubo(tubo(B, wl, 0.2), piel, sP, tP, false); if (frente) raya([[rod[0] - 14 + st * 14, rod[1] + 16], [rod[0] + st * 16, rod[1] + 22], [rod[0] + 14 + st * 14, rod[1] + 16]], 2.2, al(tP, 0.6)); }
    zapato(tob, s);
    if (falda) return;
    const c = p.colorAbajo, fin = p.abajo === 'corto' ? 0.46 : p.abajo === 'ancho' ? 1 : 0.965, wt = p.abajo === 'corto' ? (u: number) => w0 - 8 * u : w, u0 = p.abajo === 'chandal' ? 0.92 : fin - 0.055;
    // arriba, la pierna arranca justo en la línea de la cadera
    const tp = tubo(E, wt, 0, fin); for (const [l, g] of [[tp.I, 1], [tp.D, -1]] as const) for (let i = 0; i < l.length; i++) { const u = i / (E.length - 1), k = 1 - sua(0, 0.32, u); l[i] = [mezcla(l[i][0], cx + (g * w0) / 2 + (rod[0] - cx) * u, k), mezcla(l[i][1], E[i][1], k)]; }
    pintaTubo(tp, c, sombra(c), T(c), true, false, (s < 0) === (ct > 0) ? 1 : sua(0.05, 0.25, lado), cadera);
    if (p.abajo === 'chandal') { const t = tubo(E, wt, 0, fin), n = t.E.length, g = s * ct - 0; void g; const l = t.E.map((e, i): XY => { const z = s > 0 === ct > 0 ? (t.D[i][0] > t.I[i][0] ? t.D[i] : t.I[i]) : (t.D[i][0] > t.I[i][0] ? t.I[i] : t.D[i]), k = 0.8 * (1 - lado); return [e[0] + (z[0] - e[0]) * k, e[1] + (z[1] - e[1]) * k]; }).slice(0, n - 1); if (lado < 0.75 || s * st < 0) { camino(l, false); x.lineWidth = 11; x.strokeStyle = '#F4F0E6'; x.stroke(); } }
    const cv = p.abajo === 'chandal' ? mz(c, '#2A1B3A', 0.12) : mz(c, '#FFFFFF', 0.14);
    if (p.abajo !== 'ancho') { pintaTubo(tubo(E, (u) => wt(u) + 7, u0, fin), cv, mz(sombra(c), '#FFFFFF', 0.1), T(c)); aro(tubo(E, (u) => wt(u) + 5, u0, fin), c, 3); }
    if (p.abajo !== 'corto' && p.abajo !== 'chandal') { for (const k of [0, 1]) raya([[rod[0] - 34 + k * 8, rod[1] - 10 + k * 22], [rod[0] - 8, rod[1] + 2 + k * 20], [rod[0] + 14, rod[1] - 4 + k * 20]], 2.2, al(T(c), 0.55)); }
    if (p.abajo === 'ancho') raya([[cx + (tob[0] - cx) * 0.3, 640], [rod[0], rod[1] + 30], [tob[0], tob[1] - 30]], 2.4, al(T(c), 0.45));
  };

  // lo que lleva a la espalda cuando queda detrás
  const detras = () => {
    const c = p.colorEspalda;
    if (p.espalda === 'mochila' && ct > -0.35) {
      const cx = -st * 104 + base(200), w = mezcla(104 * K, 58, lado);
      tela(curva([[cx - w, 330], [cx - w - 4, 180], [cx - w * 0.7, 92], [cx, 74], [cx + w * 0.7, 92], [cx + w + 4, 180], [cx + w, 330], [cx, 346], [cx - w, 330]], 7), c, () => { mancha([[cx + w * 0.45, 60], [cx + w * 0.45, 360], [cx + w + 20, 360], [cx + w + 20, 60]], sombra(c), 0.8); if (lado > 0.5) { raya([[cx - w, 220], [cx, 232], [cx + w, 220]], 3, T(c)); } });
    }
    if (p.espalda === 'capa' && ct > -0.35) capa();
  };
  const capa = () => {
    const c = p.colorEspalda, v = q.vaiven * 16 - q.salto * 0.3, atras = -st * (70 + abs(q.vaiven) * 10), w = mezcla(1, 0.42, lado), f = 1 + q.vuelo * 0.35;
    const y1 = 740, l: XY[] = [[-86 * K * w + atras * 0.35, 58], [-120 * K * w + atras * 0.6, 150], [-150 * K * w * f + atras * 1.2 + v * 0.4, 460], [-176 * K * w * f + atras * 1.9 + v, y1]], r = l.map(([a, b]): XY => [2 * (atras * (b < 100 ? 0.35 : b < 200 ? 0.6 : b < 500 ? 1.2 : 1.9) + (b > 700 ? v : b > 400 ? v * 0.4 : 0)) - a, b]).reverse();
    const bajo = Array.from({ length: 6 }, (_, i): XY => { const k = (i + 1) / 7; return [l[3][0] + (r[0][0] - l[3][0]) * k, y1 + (i % 2 ? 4 : 22)]; });
    const m = (z: XY[]) => z.map(([a, b]): XY => [a + base(b), b]);
    tela([...curva(m(l), 8), ...curva(m([l[3], ...bajo, r[0]]), 6), ...curva(m(r), 8)], c, () => { for (const k of [0.25, 0.5, 0.75]) { const e = (i: number): XY => [m(l)[i][0] + (m(r)[3 - i][0] - m(l)[i][0]) * k, l[i][1]]; raya([e(0), e(1), e(2), e(3)], 3.2, al(T(c), 0.55)); } mancha(m([[l[1][0] + (r[2][0] - l[1][0]) * 0.72, 40], [l[3][0] + (r[0][0] - l[3][0]) * 0.72, 800], [r[0][0] + 60, 800], [r[1][0] + 60, 40]]), sombra(c), 0.75); });
  };

  // ───────── de atrás adelante ─────────
  detras();
  const cb = p.arriba === 'vestido' ? p.color : p.colorAbajo;
  const H = (y: number, w: number, d: number, s: number) => base(y) - st * 5 + s * hypot(w * K * ct, d * (0.75 + 0.25 * K) * st), anca = 66 * abs(ct) + mezcla(134, 146, lado) / 2;
  if (falda) {
    pierna(lejos); pierna(-lejos);
    const vu = q.vaiven * 10, fl = q.vuelo * 60, y1 = faldon ? 850 : 604, w1 = (faldon ? 150 : 158) + fl, m = (s: number): XY[] => [[H(360, p.arriba === 'vestido' ? 122 : 104, p.arriba === 'vestido' ? 70 : 72, s), 360], [H(420, p.arriba === 'vestido' ? 137 : 124, p.arriba === 'vestido' ? 84 : 88, s), 420], [H(500, 140 + fl * 0.4, 106 + fl * 0.4, s) + vu * 0.5, 510], [H(600, w1, w1 * 0.84, s) + vu + st * (faldon ? (q.ai - q.ad) * 4 : 0), y1 - fl * 0.7]];
    const l = m(-1), r = m(1), md = (l[3][0] + r[3][0]) / 2;
    tela([...curva(l, 8), ...curva([l[3], [md, y1 + 20], r[3]], 8), ...curva([...r].reverse(), 8)], cb, () => {
      if (estampa !== 'liso' && p.arriba === 'vestido') {
        if (estampa === 'rayas' || estampa === 'cuadros') for (let b = 426; b < y1; b += 44) { x.lineWidth = 17; x.strokeStyle = al(p.color2, estampa === 'rayas' ? 0.92 : 0.45); camino(curva([[-220 * K, b - 8], [md, b + 12], [220 * K, b - 8]], 8), false); x.stroke(); }
        if (estampa === 'lunares') for (let b = 0; b < 5; b++) for (let i = -5; i < 6; i++) { x.beginPath(); x.arc(md + (i + (b % 2) / 2) * 44 * (0.8 + b * 0.06), 410 + b * 42, 7, 0, 7); x.fillStyle = p.color2; x.fill(); }
      }
      mancha([[mezcla(l[0][0], r[0][0], 0.78), 350], [mezcla(l[3][0], r[3][0], 0.8), y1 + 40], [r[3][0] + 90, y1 + 40], [r[0][0] + 80, 350]], sombra(cb), 0.8);
      for (const k of [0.16, 0.34, 0.52, 0.7, 0.88]) { const g = (((k + q.giro / PI) % 1) + 1) % 1, e = (i: number): XY => [mezcla(l[i][0], r[i][0], (1 - cos(g * PI)) / 2), l[i][1] + (i === 3 ? 8 : 0)]; raya([e(1), e(2), e(3)], 2.4, al(T(cb), 0.6)); }
    });
    if (faldon && frente && lado < 0.5) raya([[md + 60, y1 - 4], [md + 56, y1 - 60], [md + 48, y1 - 120]], 3, T(cb));
  } else {
    pierna(lejos);
    const W = (y: number, s: number): number => (y < 400 ? H(y, 110, 66, s) : base(y) - st * 4 + s * anca * K), l: XY[] = [[W(360, -1), 360], [W(430, -1), 430], [W(470, -1), 470], [mezcla(W(486, -1) + 12, W(486, -1), lado), 486], [base(486) - 6, 486], [base(486), 500], [base(486) + 6, 486], [mezcla(W(486, 1) - 12, W(486, 1), lado), 486], [W(470, 1), 470], [W(430, 1), 430], [W(360, 1), 360]];
    const bloque = () => {
      camino(l); x.fillStyle = cb; x.fill();
      x.save(); camino(l); x.clip(); mancha([[W(360, 1) - 26 + 10 * lado, 350], [W(430, 1) - 32 + 14 * lado, 500], [W(430, 1) + 40, 500], [W(430, 1) + 40, 350]], sombra(cb), 0.8 * (1 - sua(0.05, 0.25, lado))); x.restore();
      x.lineWidth = 4.6; x.strokeStyle = T(cb); for (const s of [-1, 1]) { camino(curva([[W(360, s), 360], [W(425, s), 425], [W(462, s), 462]], 6), false); x.stroke(); }
      const m = (a: number, y: number, de = false): XY | null => { const u = a / 133, d = (de ? -78 : 72) * Math.sqrt(max(0, 1 - u * u)); return (d * ct - a * K * st) > 0 ? [a * K * ct + d * st + base(y), y] : null; };
      const linea = (z: [number, number][], w: number, c: string, de = false) => { const g = z.map(([a, y]) => m(a, y, de)); if (g.every(Boolean)) raya(g as XY[], w, c); };
      if (p.abajo !== 'chandal') { linea([[0, 384], [0, 430], [0, 468]], 3, T(cb)); linea([[20, 384], [20, 436], [4, 456]], 2, al(T(cb), 0.7)); }
      linea([[0, 384], [0, 430], [0, 480]], 3, T(cb), true);
      for (const s of [-1, 1]) { linea([[s * 78, 384], [s * 90, 410], [s * 122, 420]], 2.4, al(T(cb), 0.8)); if (p.abajo !== 'chandal') { linea([[s * 34, 418], [s * 34, 452], [s * 62, 466]], 2.4, al(T(cb), 0.8), true); linea([[s * 62, 466], [s * 92, 450], [s * 92, 418]], 2.4, al(T(cb), 0.8), true); linea([[s * 34, 418], [s * 62, 420], [s * 92, 418]], 2.4, al(T(cb), 0.8), true); } }
    };
    if (lado > 0.5) { bloque(); pierna(-lejos); } else { bloque(); pierna(-lejos); }
  }
  // el brazo que queda detrás del cuerpo
  const tapado = (s: number) => lado > 0.35 && s === lejos && !(frente && z(s));
  for (const s of [lejos, -lejos]) if (tapado(s)) brazo(s);
  /** los hombros: lo que no queda detrás se dibuja sobre el torso, fundido con él */
  const hombros = () => { for (const s of [lejos, -lejos]) { if (tapado(s)) { if (lado < 0.72) brazo(s, 'hombro'); } else if (!(cerca(s) && p.arriba === 'tirantes') && !(z(s) && (frente || cerca(s)))) brazo(s); } };

  // ───────── torso ─────────
  const c = p.color, tc = T(c), cN = abierta ? p.color2 : p.arriba === 'tirantes' ? piel : c, bajoY = p.arriba === 'cazadora' ? 372 : 388;
  const sombraT = (col: string, a = 0.75) => mancha([...curva([[orilla(128, 1) + 4, 128], [orilla(170, 1) - 14 * K, 170], [orilla(240, 1) - 32 * K, 250], [orilla(400, 1) - 34 * K, 420]], 6), [orilla(200, 1) + 60, 420], [orilla(200, 1) + 60, 128]], col, a);
  const dibujo = () => {
    if (estampa === 'liso') return;
    const c2 = p.color2;
    if (estampa === 'rayas' || estampa === 'cuadros') {
      for (let b = 118; b < 400; b += 44) { x.lineWidth = 17; x.strokeStyle = al(c2, estampa === 'rayas' ? 0.92 : 0.45); camino(curva([[orilla(b, -1) - 20, b - 8], [base(b), b + 8], [orilla(b, 1) + 20, b - 8]], 8), false); x.stroke(); }
      if (estampa === 'cuadros') for (const de of [false, true]) for (const a of [-88, -44, 0, 44, 88]) { const l = [46, 110, 200, 300, 400].map((y) => M(a * K, y, de)); if (l[2][2] > 0) { x.lineWidth = 17 * max(0.3, l[2][2] / 80); x.strokeStyle = al(c2, 0.45); camino(curva(l.map((v): XY => [v[0], v[1]]), 6), false); x.stroke(); } }
    } else if (estampa === 'lunares') { for (const de of [false, true]) for (let b = 0; b < 8; b++) for (let i = -3; i < 4; i++) { const v = M((i + (b % 2) / 2) * 38 * K, 92 + b * 40, de); if (v[2] > 4) { x.beginPath(); x.ellipse(v[0], v[1], 7 * min(1, v[2] / 50), 7, 0, 0, 7); x.fillStyle = c2; x.fill(); } } }
    else {
      const v = M(0, 176); if (v[2] < 12) return;
      x.save(); x.translate(v[0], v[1]); x.scale(max(0.2, ct), 1);
      if (FIGURAS[estampa]) { mancha(FIGURAS[estampa], c2); x.lineWidth = 3; x.strokeStyle = T(c2); x.stroke(); }
      else if (estampa === 'flor') { for (const g of [0, 1]) for (let i = 0; i < 5; i++) { const f = (2 * PI * i) / 5 - PI / 2; x.beginPath(); x.arc(cos(f) * 22, sin(f) * 22, g ? 15 : 17.5, 0, 7); x.fillStyle = g ? c2 : T(c2); x.fill(); } x.beginPath(); x.arc(0, 0, 12, 0, 7); x.fillStyle = '#E8B84A'; x.fill(); x.lineWidth = 3; x.strokeStyle = T('#E8B84A'); x.stroke(); }
      else { x.beginPath(); x.arc(0, 0, 38, 0, 7); x.fillStyle = c2; x.fill(); x.lineWidth = 3; x.strokeStyle = T(c2); x.stroke(); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 13, -9, 4, 7, 0, 0, 7); x.fillStyle = T(c2); x.fill(); } raya([[-20, 9], [0, 22], [20, 9]], 5, T(c2)); }
      x.restore();
    }
    sombraT('#2A1B3A', 0.16);
  };
  const ln = al(T(cN), 0.6);
  tela(todo, cN, () => {
    sombraT(p.arriba === 'tirantes' ? sP : sombra(cN)); if (p.arriba !== 'tirantes') dibujo();
    visto([[-54 * K, 300], [-20 * K, 336], [30 * K, 352]], 2.6, ln); visto([[-62 * K, 334], [-34 * K, 352], [0, 358]], 2, ln);
    visto([[-40 * K, 318], [0, 340], [44 * K, 330]], 2.6, ln, true);
    if (p.arriba === 'camiseta' || p.arriba === 'polo') { camino(curva([[orilla(376, -1), 376], [base(376), 388], [orilla(376, 1), 376]], 8), false); x.lineWidth = 1.9; x.strokeStyle = ln; x.stroke(); }
    if (p.arriba === 'jersey' || p.arriba === 'sudadera' || p.arriba === 'cisne') { const b = curva([[orilla(364, -1) - 9, 364], [base(364), 378], [orilla(364, 1) + 9, 364]], 8); mancha([...b, [180 * K, 420], [-180 * K, 420]], sombra(cN), 0.4); camino(b, false); x.lineWidth = 3; x.strokeStyle = T(cN); x.stroke(); }
    if (p.arriba === 'vestido') { const b = curva([[orilla(352, -1) - 9, 344], [base(352), 356], [orilla(352, 1) + 9, 344]], 8); camino(b, false); x.lineWidth = 15; x.strokeStyle = p.color2 === c ? sombra(c) : p.color2; x.stroke(); }
  });
  if (p.arriba === 'vestido') { x.lineWidth = 6; x.strokeStyle = cb; camino(curva([[orilla(388, -1) + 5, 389], [base(388), 402], [orilla(388, 1) - 5, 389]], 8), false); x.stroke(); }
  if (p.arriba === 'tirantes') {
    hombros();
    const de = !frente, pt = (a: number, y: number): XY => { const v = M((de ? -a : a) * K, y, de); return [v[0], y]; };
    const t: XY[] = [...curva([pt(-68, 50), pt(-74, 100), pt(-92, 150), [orilla(176, -1), 176]], 6), ...curva([[orilla(176, -1), 176], [orilla(282, -1), 282], [orilla(352, -1), 352], [orilla(388, -1), 388]], 6), ...curva([[orilla(388, -1), 388], [base(388), 402], [orilla(388, 1), 388]], 6), ...curva([[orilla(388, 1), 388], [orilla(352, 1), 352], [orilla(282, 1), 282], [orilla(176, 1), 176]], 6), ...curva([[orilla(176, 1), 176], pt(92, 150), pt(74, 100), pt(68, 50)], 6), pt(42, 46), ...curva([pt(42, 46), pt(40, 90), pt(0, de ? 96 : 122), pt(-40, 90), pt(-42, 46)], 7)];
    tela(t, c, () => { dibujo(); sombraT(sombra(c)); visto([[-54 * K, 300], [-20 * K, 336], [30 * K, 352]], 2.6, al(tc, 0.6)); });
  }
  if (p.arriba === 'sudadera') { const b = ([[-46, 286], [46, 286], [74, 356], [-74, 356], [-46, 286]] as XY[]).map(([a, y]) => M(a * K, y)); if (b.every((v) => v[2] > 0)) { camino(b.map((v): XY => [v[0], v[1]])); x.lineWidth = 2.8; x.strokeStyle = al(tc, 0.8); x.stroke(); } }
  if (p.abajo === 'peto' && p.arriba !== 'vestido') { // la pechera y los tirantes
    const de = !frente, cc = p.colorAbajo, pt = (a: number, y: number): XY => [M((de ? -a : a) * K, y, de)[0], y], b = M(0, 230, de)[2] > 10;
    if (b) { tela([pt(-60, de ? 270 : 178), pt(60, de ? 270 : 178), ...curva([pt(64, 250), pt(84, 320), [orilla(352, 1), 350], [orilla(388, 1), 392]], 5), [base(388), 404], ...curva([[orilla(388, -1), 392], [orilla(352, -1), 350], pt(-84, 320), pt(-64, 250)], 5)], cc, () => { mancha([pt(38, 170), pt(60, 420), pt(140, 420), pt(140, 170)], sombra(cc), 0.7); if (!de) { camino([pt(-32, 222), pt(32, 222), pt(32, 268), pt(0, 280), pt(-32, 268)]); x.lineWidth = 2.6; x.strokeStyle = al(T(cc), 0.8); x.stroke(); } }); }
    for (const s of [-1, 1]) { const y1 = de ? 276 : 190, l = [pt(s * 62, 52), pt(s * 58, 110), pt(s * (de ? 40 : 50), y1)], v = M((de ? -s : s) * 58 * K, 120, de); if (v[2] > 0) { camino(curva(l, 6), false); x.lineCap = 'butt'; x.lineWidth = 23 * max(0.5, abs(ct)); x.strokeStyle = T(cc); x.stroke(); x.lineWidth -= 7; x.strokeStyle = cc; x.stroke(); x.lineCap = 'round'; if (!de) { x.beginPath(); x.arc(l[2][0], y1, 6.5, 0, 7); x.fillStyle = '#E8B84A'; x.fill(); x.lineWidth = 2.6; x.strokeStyle = T('#E8B84A'); x.stroke(); } } }
  }

  if (!abierta && p.arriba !== 'tirantes') hombros();

  // ───────── cuello y escote ─────────
  const an = 36, ade = st * 10, h = (frente ? mezcla(p.arriba === 'sudadera' ? 78 : p.arriba === 'cisne' || p.arriba === 'cazadora' ? 64 : 88, 60, lado) : mezcla(50, 60, lado));
  const boca = (hh: number, w = 40): XY[] => curva([[-w, w > 45 ? 46 : 40], [-w * 0.78 + st * 6, hh - 14 - st * 8], [st * 20, hh], [w * 0.78 + st * 6, hh - 14 + st * 8], [w, w > 45 ? 46 : 40]].map(([a, b]): XY => [a * (1 - 0.1 * lado) + st * 4, b]), 8).map(([a, b]) => [a + base(50), b - re * 0.5]);
  if (p.arriba !== 'tirantes') { camino([...boca(h), [40, 34], [-40, 34]]); x.fillStyle = piel; x.fill(); }
  const bajo = base(50), alto = ade + cad * 0.35 + tx * 0.6; // el cuello acompaña a la cabeza cuando el cuerpo se inclina
  camino([[-an + alto, -40], [an + alto, -40], [an + ade * 0.5 + bajo, 30], [mezcla(42, 34, lado) + bajo, 44], [-mezcla(42, 34, lado) + bajo, 44], [-an + ade * 0.5 + bajo, 30]]); x.fillStyle = piel; x.fill();
  x.save(); camino([[-an + alto, -40], [an + alto, -40], [an + ade * 0.5 + bajo, 30], [42 + bajo, 44], ...boca(h).reverse(), [-an + ade * 0.5 + bajo, 30]]); x.clip(); mancha([[-70, -50], [70, -50], [70, 12], ...curva([[70, 12], [q.g * 8 + st * 26, 34], [-70, 6]], 8)], sP, 0.95); x.restore();
  for (const s of [-1, 1]) tinta(curva([[s * an + alto, -30], [s * an + ade * 0.7 + bajo + cad * 0.3, 14], [s * mezcla(38, 36, lado) + ade * 0.45 + bajo, 32], [s * mezcla(46, 38, lado) + ade * 0.2 + bajo, 42]], 8), 4.6, tP, 1, 0.8);
  if (p.arriba !== 'tirantes') { const ce = boca(h), rib = abierta ? cN : p.arriba === 'camiseta' || p.arriba === 'polo' ? p.color2 : mz(c, '#2A1B3A', 0.1); if (p.arriba === 'cisne') { /* lo tapa el cuello alto */ } else if (p.arriba !== 'vestido') tela([...ce, ...boca(h + 13, mezcla(52, 45.5, lado)).reverse()], rib, undefined, 3.4); else { camino(ce, false); x.lineWidth = 4; x.strokeStyle = tc; x.stroke(); } }
  if (p.arriba === 'cisne') tela(curva([[-43 + ade * 0.8, -8], [-46, 26], [-56, 52], [0, 66], [56, 52], [46, 26], [43 + ade * 0.8, -8], [ade, 4], [-43 + ade * 0.8, -8]], 7), c, () => { mancha([[14, -20], [20, 80], [70, 80], [70, -20]], sombra(c), 0.8); for (const a of [-28, -10, 8, 26]) raya([[a + ade * 0.8, -2], [a * 1.05, 54]], 2, al(tc, 0.5)); camino(curva([[-46, 20], [0, 32], [46, 20]], 6), false); x.lineWidth = 2.6; x.strokeStyle = al(tc, 0.8); x.stroke(); }, 4);
  const solapas = (s: number, l: XY[], col: string) => { const v = M(s * 40, 70); if (s === -lejos || lado < 0.12 ? frente && (p.arriba !== 'americana' || lado < 0.9) : frente && v[2] > 0 && lado < 0.62) tela(l.map(([a, b]): XY => { const cu = s * a * mezcla(1, 0.8, lado) + st * 8 + base(60); return [mezcla(cu, M(s * a, max(b, 74))[0], sua(30, 74, b)), b]; }), col, () => mancha([[s * 40, 70], [s * 90, 80], [s * 80, 120], [s * 40, 120]], sombra(col), 0.5), 3.8); };
  if (p.arriba === 'polo') { const m = [M(0, h + 4), M(0, 150)]; if (m[1][2] > 5) { x.lineCap = 'butt'; for (const [w, k] of [[26 * abs(ct), tc], [20 * abs(ct), c]] as const) { camino([[m[0][0], h + 6], [m[1][0], 152]], false); x.lineWidth = w; x.strokeStyle = k; x.stroke(); } x.lineCap = 'round'; for (const y of [112, 134]) { x.beginPath(); x.arc(M(0, y)[0], y, 3.6, 0, 7); x.fillStyle = '#FFF8EC'; x.fill(); x.lineWidth = 1.6; x.strokeStyle = tc; x.stroke(); } } for (const s of [-1, 1]) solapas(s, [[34, 24], [50, 34], [72, 66], [44, 100], [4, 88], [26, 62]], p.color2); }
  if (abierta) {
    const ab = p.arriba === 'cazadora' ? 30 : 46;
    if (!frente || lado > 0.55) { // la espalda, y el costado hasta la abertura
      const s0 = -lejos, b = [60, 74, 108, 190, 282, 352, bajoY].map((y) => M(s0 * ab * K, y));
      const l = frente ? [...curva(b.map((v): XY => [v[0], v[1]]), 6), ...curva([[b[6][0], bajoY + 14], [orilla(bajoY, s0), bajoY + 2]], 4), ...curva(L(s0, bajoY).reverse(), 8)] : null;
      if (l) tela(l, c, () => { sombraT(sombra(c)); });
      else {
        const vis = M(s0 * ab * K, 190)[2] > 0, t: XY[] = vis ? [...curva(L(s0, bajoY), 8), ...curva([[orilla(bajoY, s0), bajoY + 2], [b[6][0], bajoY + 14]], 4), ...curva(b.map((v): XY => [v[0], v[1]]).reverse(), 6)] : [...curva(L(1, bajoY), 8), ...curva([[orilla(bajoY, 1), bajoY + 2], [base(388), bajoY + 14], [orilla(bajoY, -1), bajoY + 2]], 8), ...curva(L(-1, bajoY).reverse(), 8)];
        tela(t, c, () => { sombraT(sombra(c)); if (p.arriba === 'americana') visto([[0, 300], [0, 350], [0, 396]], 3, tc, true); visto([[-92 * K, 118], [0, 128], [92 * K, 118]], 2.6, al(tc, 0.6), true); });
      }
    }
    if (frente) for (const s of [-1, 1]) {
      if (lado > 0.55 && s === -lejos) continue;
      const b = [40, 74, 240, 388].map((y) => M(s * (y < 60 ? 37 : y < 100 ? 42 : ab * K + (y > 300 ? 6 : 0)), y)); if (b[2][2] < 0) continue;
      const l: XY[] = [...curva(L(s, bajoY), 8), [orilla(bajoY, s) - s * 30 * K * ct, bajoY + 14], [b[3][0], bajoY + 20], ...curva([[b[3][0], bajoY + 20], [b[2][0], 240], [b[1][0], 74], [b[0][0], 40]], 8)];
      tela(l, c, () => {
        if (s > 0) sombraT(sombra(c), 0.8);
        const caja = (z: XY[]) => { const v = z.map(([a, y]) => M(a * K, y)); if (v.every((g) => g[2] > 0)) { camino(v.map((g): XY => [g[0], g[1]])); x.lineWidth = 2.6; x.strokeStyle = al(tc, 0.8); x.stroke(); } };
        if (p.arriba === 'camisa') { if (s > 0) { caja([[62, 150], [100, 150], [100, 192], [81, 202], [62, 192]]); visto([[62 * K, 160], [81 * K, 161], [100 * K, 160]], 2, al(tc, 0.7)); } else for (let i = 0; i < 5; i++) { const v = M(-(ab + 9) * K, 122 + i * 62); if (v[2] > 0) { x.beginPath(); x.arc(v[0], v[1], 4, 0, 7); x.fillStyle = '#FFF8EC'; x.fill(); x.lineWidth = 1.8; x.strokeStyle = tc; x.stroke(); } } }
        if (p.arriba === 'cazadora') { camino([[b[1][0] + s * 5, 74], [b[2][0] + s * 5, 240], [b[3][0] + s * 5, 400]], false); x.lineWidth = 5; x.strokeStyle = '#D8D3C8'; x.stroke(); x.setLineDash([3, 5]); x.lineWidth = 5; x.strokeStyle = al(tc, 0.7); x.stroke(); x.setLineDash([]); visto([[s * 66 * K, 262], [s * 80 * K, 290], [s * 90 * K, 318]], 5, tc); const d = curva([[orilla(348, -1) - 9, 346], [base(348), 358], [orilla(348, 1) + 9, 346]], 6); mancha([...d, [200, 430], [-200, 430]], '#2A1B3A', 0.22); camino(d, false); x.lineWidth = 3; x.strokeStyle = tc; x.stroke(); }
        if (p.arriba === 'americana') { caja([[62, 306], [104, 300], [106, 318], [62, 324]]); if (s > 0) { visto([[66 * K, 172], [84 * K, 168], [100 * K, 168]], 4, tc); } if (s < 0) for (const y of [262, 304]) { const v = M(-(ab + 12) * K, y); if (v[2] > 0) { x.beginPath(); x.arc(v[0], y, 5.5, 0, 7); x.fillStyle = mz(c, '#1C1218', 0.45); x.fill(); x.lineWidth = 1.8; x.strokeStyle = tc; x.stroke(); } } }
      });
    }
    hombros();
    for (const s of [-1, 1]) solapas(s, p.arriba === 'americana' ? [[34, 22], [50, 30], [86, 92], [66, 98], [78, 112], [46, 236], [40, 120]] : p.arriba === 'cazadora' ? [[30, 4], [50, 8], [66, 40], [62, 70], [40, 78], [34, 40]] : [[36, 22], [48, 30], [90, 72], [82, 104], [58, 88], [47, 106], [40, 70]], p.arriba === 'cazadora' ? mz(c, '#2A1B3A', 0.28) : c);
  }
  if (p.arriba === 'sudadera') {
    if (frente && lado < 0.75) for (const s of [-1, 1]) {
      const d = (l: XY[]) => l.map(([a, b]): XY => [s * a * mezcla(1, 0.7, lado) + st * 24, b]);
      tela(curva(d([[42, 26], [74, 40], [82, 66], [52, 100], [6, 112], [22, 92], [40, 66], [42, 26]]), 7), c, () => mancha([[s * 40, 90], [s * 90, 60], [s * 60, 130], [0, 130]], sombra(c), 0.6), 4);
      raya(d([[20, 104], [23, 136], [20, 168]]), 6, tc); tinta(curva(d([[20, 104], [23, 136], [20, 166]]), 6), 3.2, p.color2, 0.9, 0.9);
    } else { // la capucha, caída por detrás
      const cx = -st * 46, w = mezcla(86, 58, lado);
      tela(curva([[cx - w, 58], [cx - w * 0.9, 20], [cx - w * 0.3, 4], [cx + w * 0.3, 4], [cx + w * 0.9, 20], [cx + w, 58], [cx + w * 0.6, 116], [cx, 146], [cx - w * 0.6, 116], [cx - w, 58]], 7), c, () => { mancha([[cx + w * 0.4, 0], [cx + w * 0.3, 160], [cx + w * 1.4, 160], [cx + w * 1.4, 0]], sombra(c), 0.75); raya([[cx - w * 0.7, 50], [cx, 92], [cx + w * 0.7, 50]], 3.4, al(tc, 0.8)); }, 4.4);
    }
  }

  // ───────── complementos ─────────
  if (p.cuello === 'collar' && frente) { const g = curva([[-38, 44], [-24 + st * 14, 84], [st * 26, 104], [24 + st * 14, 84], [38, 44]], 8); camino(g, false); x.lineWidth = 6; x.strokeStyle = T(p.colorCuello); x.stroke(); x.lineWidth = 3; x.strokeStyle = p.colorCuello; x.stroke(); x.beginPath(); x.arc(st * 26, 112, 10, 0, 7); x.fillStyle = p.colorCuello; x.fill(); x.lineWidth = 3; x.strokeStyle = T(p.colorCuello); x.stroke(); }
  if (p.cuello === 'pajarita' && frente && lado < 0.85) { const cc = p.colorCuello; x.save(); x.translate(st * 24, 66); x.scale(mezcla(1, 0.6, lado), 1); for (const s of [-1, 1]) tela(curva([[s * 8, -9], [s * 40, -23], [s * 46, 0], [s * 40, 23], [s * 8, 9]], 5), cc, () => mancha([[s * 6, -4], [s * 24, 0], [s * 6, 6]], sombra(cc)), 3.6); tela([[-10, -11], [10, -11], [10, 11], [-10, 11]], mz(cc, '#2A1B3A', 0.12), undefined, 3.4); x.restore(); }
  if (p.cuello === 'bufanda') {
    const cc = p.colorCuello, punta = (cx: number, y0: number, y1: number, w: number) => tela([[cx - w, y0], [cx + w, y0], [cx + w + 5 + q.vaiven * 4, y1], [cx - w + 2 + q.vaiven * 4, y1]], cc, () => { mancha([[cx + w * 0.3, y0], [cx + w * 0.4, y1], [cx + w * 2, y1], [cx + w * 2, y0]], sombra(cc), 0.7); for (const y of [y1 - 44, y1 - 24]) { camino([[cx - w - 6, y], [cx + w + 14, y]], false); x.lineWidth = 9; x.strokeStyle = al(mz(cc, '#FFFFFF', 0.7), 0.9); x.stroke(); } }, 4);
    if (frente) { punta(-30 * ct + st * 40, 70, 246, 25); punta(6 * ct + st * 44, 70, 210, 24); } else punta(20 * ct - st * 40, 60, 200, 25);
    tela(curva([[-62 + ade, 22], [-70, 50], [-50, 82], [st * 14, 94], [50, 82], [70, 50], [62 + ade, 22], [ade, 8], [-62 + ade, 22]], 7), cc, () => { mancha([[24, 0], [28, 100], [90, 100], [90, 0]], sombra(cc), 0.75); raya([[-62, 48], [0, 70], [62, 44]], 3, al(T(cc), 0.7)); raya([[-54, 32], [0, 46], [56, 30]], 2.6, al(T(cc), 0.6)); }, 4.4);
  }
  const ce = p.colorEspalda;
  if (p.espalda === 'mochila') {
    for (const s of [-1, 1]) { const l = [50, 90, 150, 220, 268].map((y) => M(s * (y < 60 ? 62 : y < 200 ? 76 : y < 240 ? 90 : 106) * K, y)); if (l.every((v) => v[2] > -30)) { camino(curva(l.map((v): XY => [v[0], v[1]]), 6), false); for (const [w, k] of [[24, T(ce)], [16, ce]] as const) { x.lineWidth = w * mezcla(1, 0.8, lado); x.strokeStyle = k; x.stroke(); } } }
    if (ct <= -0.35) { const cx = -st * 60 + base(200), w = mezcla(92 * K, 70, lado); tela(curva([[cx - w, 330], [cx - w - 4, 180], [cx - w * 0.75, 92], [cx, 72], [cx + w * 0.75, 92], [cx + w + 4, 180], [cx + w, 330], [cx, 346], [cx - w, 330]], 7), ce, () => { mancha([[cx + w * 0.55, 60], [cx + w * 0.5, 360], [cx + w + 30, 360], [cx + w + 30, 60]], sombra(ce), 0.75); raya([[cx - w, 176], [cx, 190], [cx + w, 176]], 3.4, T(ce)); camino([[cx - w * 0.66, 232], [cx + w * 0.66, 232], [cx + w * 0.7, 318], [cx - w * 0.7, 318]]); x.fillStyle = mz(ce, '#FFFFFF', 0.1); x.fill(); x.lineWidth = 3.4; x.strokeStyle = T(ce); x.stroke(); raya([[cx - w * 0.5, 252], [cx, 256], [cx + w * 0.5, 252]], 5, T(ce)); }); }
  }
  if (p.espalda === 'capa') { if (ct <= -0.35) capa(); if (frente && p.cuello !== 'bufanda') { const g = curva([[-44, 48], [st * 20, 74], [44, 48]], 6); camino(g, false); x.lineWidth = 15; x.strokeStyle = T(ce); x.stroke(); x.lineWidth = 8; x.strokeStyle = ce; x.stroke(); x.beginPath(); x.arc(st * 20, 74, 10, 0, 7); x.fillStyle = '#E8B84A'; x.fill(); x.lineWidth = 3; x.strokeStyle = T('#E8B84A'); x.stroke(); } }
  if (p.espalda === 'bandolera') {
    for (const de of [false, true]) { const l = ([[-70, 50], [-30, 120], [30, 220], [84, 310], [110, 370]] as XY[]).map(([a, y]) => M(a * K, y, de)), v = l.filter((g) => g[2] > 0); if (v.length > 2) { camino(curva(v.map((g): XY => [g[0], g[1]]), 6), false); for (const [w, k] of [[15, T(ce)], [8, ce]] as const) { x.lineWidth = w; x.strokeStyle = k; x.stroke(); } } }
    const cx = 118 * K * ct + base(400) + (st < 0 ? -st * -20 : 0), ver = 118 * K * -st > -60 || abs(ct) > 0.5; if (ver) { const w = mezcla(36, 58, lado); tela([[cx - w, 372], [cx + w, 372], [cx + w + 4, 454], [cx + w - 6, 462], [cx - w + 6, 462], [cx - w - 4, 454]], ce, () => mancha([[cx + w * 0.4, 360], [cx + w * 0.4, 470], [cx + w * 2, 470], [cx + w * 2, 360]], sombra(ce), 0.75)); tela(curva([[cx - w, 372], [cx - w, 408], [cx, 424], [cx + w, 408], [cx + w, 372]], 5), mz(ce, '#FFFFFF', 0.08), undefined, 3.6); x.beginPath(); x.arc(cx, 422, 6, 0, 7); x.fillStyle = '#E8B84A'; x.fill(); x.lineWidth = 2.6; x.strokeStyle = T('#E8B84A'); x.stroke(); }
  }
  for (const s of [lejos, -lejos]) if (cerca(s) ? z(s) === 1 || (z(s) === 0 && p.arriba === 'tirantes') : frente && z(s) === 1) brazo(s);
  /** los brazos que pasan por delante de la cara */
  return () => { for (const s of [lejos, -lejos]) if (z(s) === 2 && (frente || cerca(s))) brazo(s); };
}
