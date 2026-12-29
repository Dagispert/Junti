// El personaje de cada persona, de cuerpo entero. La cabeza, el pelo, los
// rasgos, las manos y el calzado son piezas ilustradas (public/personajes) que
// se colorean aquí; los brazos, las piernas y la ropa se dibujan con el mismo
// acabado para que doblen sin costuras. Todo depende solo de la pose, así que
// sirve igual para la app, los juegos y las historias.
//
// Medidas: el origen es la barbilla; la cara mide unos 190 de ancho y los pies
// quedan en y = SUELO.

import { PELOS, PIELES, type Personaje } from './tipos';

type XY = [number, number];
/** Ángulos en grados: 0 es el brazo o la pierna colgando y crece hacia fuera. */
export type Pose = {
  g: number; v: number; inclina: number; ojos: 1 | 2 | 3; mirarX: number; mirarY: number; cejas: number;
  boca: 1 | 2 | 3 | 4 | 5; respira: number; vaiven: number; cadera: number; salto: number; torso: number;
  /** [hombro, codo] del brazo izquierdo y derecho de la pantalla */
  bi: [number, number]; bd: [number, number]; mi: Mano; md: Mano; giroMano: number;
  /** cuánto levanta cada pie */
  pi: number; pd: number;
};
export type Mano = 'mano' | 'palma' | 'puno';
export const QUIETO: Pose = { g: 0, v: 0, inclina: 0, ojos: 1, mirarX: 0, mirarY: 0, cejas: 0, boca: 1, respira: 0, vaiven: 0, cadera: 0, salto: 0, torso: 0, bi: [13, -3], bd: [13, -3], mi: 'mano', md: 'mano', giroMano: 0, pi: 0, pd: 0 };
export const SUELO = 985;

const NOMBRES = ['cabeza', 'ojos1_m', 'ojos1_b', 'ojos1_p', 'ojos2_m', 'ojos2_b', 'ojos2_p', 'ojos3_m', 'nariz_m', 'boca1_m', 'boca2_m', 'boca2_p', 'boca3_m', 'boca3_p', 'boca4_m', 'boca4_p', 'boca5_m', 'ceja1', 'ceja2', 'largo_d', 'largo_e', 'melena_d', 'melena_e', 'rizos_d', 'rizos_t', 'rizos_e', 'tupe_d', 'tupe_t', 'mano', 'palma', 'puno', 'zapato'];
type Img = HTMLImageElement | HTMLCanvasElement;
const piezas: Record<string, HTMLImageElement> = {};
export async function cargarPiezas(ruta: (n: string) => string) {
  await Promise.all(NOMBRES.map(async (n) => { if (piezas[n]) return; const i = new Image(); i.src = ruta(n); await i.decode(); piezas[n] = i; }));
}

const { sin, cos, PI, max, min, hypot, abs } = Math;
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mz = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(max(0, min(255, v + (y[i] - v) * k))).toString(16).padStart(2, '0')).join(''); };
const al = (c: string, a: number) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
const azar = (s: number) => { const x = sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const sua = (a: number, b: number, x: number) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const TINTA = '#33201C';

/** Colorea una pieza gris con cuatro tonos: línea, sombra, base y luz. Se guarda hecha. */
const hechas = new Map<string, HTMLCanvasElement>();
function tenir(n: string, tonos: [number, string][]) {
  const k = n + tonos.join();
  const ya = hechas.get(k);
  if (ya) return ya;
  if (hechas.size > 240) hechas.clear();
  const im = piezas[n], c = document.createElement('canvas');
  c.width = im.width; c.height = im.height;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), t = tonos.map(([p, h]) => [p * 255, ...hex(h)]), L = new Uint8Array(768);
  for (let i = 0; i < 256; i++) {
    let j = 0;
    while (j < t.length - 2 && i > t[j + 1][0]) j++;
    const u = max(0, min(1, (i - t[j][0]) / (t[j + 1][0] - t[j][0])));
    for (let q = 0; q < 3; q++) L[i * 3 + q] = t[j][q + 1] + (t[j + 1][q + 1] - t[j][q + 1]) * u;
  }
  for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i] * 3; d.data[i] = L[v]; d.data[i + 1] = L[v + 1]; d.data[i + 2] = L[v + 2]; }
  x.putImageData(d, 0, 0);
  c.dataset.k = k;
  hechas.set(k, c);
  return c;
}

/** La silueta de la cabeza solo de la oreja para abajo. */
function mitadBaja(forma: string, im: HTMLCanvasElement) {
  const k = `baja-${forma}`, ya = hechas.get(k);
  if (ya) return ya;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const y = c.getContext('2d')!, g = y.createLinearGradient(0, 178, 0, 200); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
  y.drawImage(im, 0, 0); y.globalCompositeOperation = 'destination-in'; y.fillStyle = g; y.fillRect(0, 0, c.width, c.height);
  hechas.set(k, c);
  return c;
}

function curva(p: readonly XY[], n = 8): XY[] {
  const o: XY[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], e = p[min(p.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t); o.push([f(0), f(1)]); }
  }
  return [...o, p[p.length - 1]];
}
const esp = (l: readonly XY[]): XY[] => l.map(([a, b]) => [-a, b]);

let taller: HTMLCanvasElement | null = null;
let globo: HTMLCanvasElement | null = null;
let velo: HTMLCanvasElement | null = null;

/** La cabeza con otra mandíbula: se ensancha o se afina fila a fila por debajo de las orejas. */
function cabezaDe(forma: Personaje['forma'], im: HTMLCanvasElement) {
  if (forma === 'ovalada') return im;
  const k = `cabeza-${forma}-${im.dataset.k}`, ya = hechas.get(k);
  if (ya) return ya;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const y = c.getContext('2d')!;
  for (let f = 0; f < im.height; f++) {
    const e = forma === 'redonda' ? 1 + 0.15 * sua(170, 272, f) : forma === 'cuadrada' ? 1 + 0.23 * sua(170, 266, f) - 0.03 * sua(268, 292, f) : 1 - 0.11 * sua(180, 250, f), w = im.width * e;
    y.drawImage(im, 0, f, im.width, 1, (im.width - w) / 2, f, w, 1.4);
  }
  hechas.set(k, c);
  return c;
}

/** Dibuja al personaje con la barbilla en el origen del contexto (ya colocado y escalado). */
export function dibujarPersonaje(x: CanvasRenderingContext2D, p: Personaje, q: Pose, soloCabeza = false) {
  const [piel, sP] = PIELES[p.piel], [pb, pd, pl] = PELOS[p.colorPelo], K = 0.9 + p.ancho * 0.4, H = 0.9 + p.alto * 0.2;
  const liso = p.pelo === 'rapado' || p.pelo === 'calvo';
  const tP = mz(sP, '#22110F', 0.78), T = (c: string) => mz(mz(c, '#1C1218', 0.8), TINTA, 0.4), sombra = (c: string) => mz(c, '#2A1B3A', 0.2);
  const tonoPiel: [number, string][] = [[0.13, tP], [0.4, sP], [0.5, piel], [0.62, mz(piel, '#FFE9D2', 0.4)]];
  const tonoPelo: [number, string][] = [[0.12, mz(pd, '#0E0809', 0.62)], [0.4, pd], [0.5, pb], [0.56, pl]];
  x.lineJoin = x.lineCap = 'round';

  const camino = (l: readonly XY[], cierra = true) => { x.beginPath(); l.forEach((a, i) => (i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]))); if (cierra) x.closePath(); };
  const tinta = (l: readonly XY[], w: number, c = TINTA, a0 = 0.35, a1 = 0.35) => {
    const n = l.length, A: XY[] = [], B: XY[] = [];
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), m = l[max(0, i - 1)], o = l[min(n - 1, i + 1)], dx = o[0] - m[0], dy = o[1] - m[1], d = hypot(dx, dy) || 1;
      const k = (w / 2) * (a0 + (1 - a0) * sua(0, 0.3, u)) * (a1 + (1 - a1) * sua(1, 0.7, u));
      A.push([l[i][0] - (dy / d) * k, l[i][1] + (dx / d) * k]); B.push([l[i][0] + (dy / d) * k, l[i][1] - (dx / d) * k]);
    }
    camino([...A, ...B.reverse()]); x.fillStyle = c; x.fill();
  };
  const raya = (l: readonly XY[], w = 2.2, c = TINTA) => tinta(curva(l), w, c, 0.1, 0.1);
  /** Superficie con su color, un poco de luz a la izquierda, sombra a la derecha y contorno. */
  const tela = (l: readonly XY[], c: string, dentro?: () => void, borde = 4.6) => {
    x.save(); camino(l); x.fillStyle = c; x.fill(); x.clip(); dentro?.(); x.restore();
    camino(l); x.lineWidth = borde; x.strokeStyle = T(c); x.stroke();
  };
  const mancha = (l: readonly XY[], c: string, a = 1) => { camino(l); x.globalAlpha = a; x.fillStyle = c; x.fill(); x.globalAlpha = 1; };
  const pon = (i: Img, cx: number, cy: number, sx: number, sy = sx) => x.drawImage(i, cx - (i.width * sx) / 2, cy - (i.height * sy) / 2, i.width * sx, i.height * sy);

  // ───────── Extremidades ─────────
  /** eje de un miembro con la articulación redondeada */
  const eje = (a: XY, b: XY, c: XY): XY[] => {
    const o: XY[] = [], r = 0.3;
    const en = (p1: XY, p2: XY, k: number): XY => [p1[0] + (p2[0] - p1[0]) * k, p1[1] + (p2[1] - p1[1]) * k];
    const e = en(b, a, r), s = en(b, c, r);
    for (let i = 0; i < 10; i++) o.push(en(a, e, i / 10));
    for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t; o.push([u * u * e[0] + 2 * u * t * b[0] + t * t * s[0], u * u * e[1] + 2 * u * t * b[1] + t * t * s[1]]); }
    for (let i = 1; i <= 10; i++) o.push(en(s, c, i / 10));
    return o;
  };
  type Tubo = { I: XY[]; D: XY[]; E: XY[] };
  const tubo = (E: XY[], w: (u: number) => number, u0 = 0, u1 = 1): Tubo => {
    const I: XY[] = [], D: XY[] = [], C: XY[] = [], n = E.length - 1;
    for (let i = Math.round(u0 * n); i <= Math.round(u1 * n); i++) {
      const m = E[max(0, i - 1)], o = E[min(n, i + 1)], dx = o[0] - m[0], dy = o[1] - m[1], d = hypot(dx, dy) || 1, k = w(i / n) / 2;
      I.push([E[i][0] + (dy / d) * k, E[i][1] - (dx / d) * k]); D.push([E[i][0] - (dy / d) * k, E[i][1] + (dx / d) * k]); C.push(E[i]);
    }
    return { I, D, E: C };
  };
  const pintaTubo = (t: Tubo, c: string, sc: string, tc: string, tapa = true, hombro = false, nace = false) => {
    const m = t.E.length >> 1, gorro: XY[] = [];
    if (hombro) { const [a, b, e] = [t.D[0], t.I[0], t.E[0]], v: XY = [a[0] - e[0], a[1] - e[1]], w: XY = [e[0] - t.E[1][0], e[1] - t.E[1][1]], d = hypot(w[0], w[1]) || 1, R = hypot(v[0], v[1]); void b; for (let i = 1; i < 10; i++) { const f = (PI * i) / 10; gorro.push([e[0] + v[0] * cos(f) + (w[0] / d) * R * sin(f), e[1] + v[1] * cos(f) + (w[1] / d) * R * sin(f)]); } }
    const l = [...t.I, ...[...t.D].reverse(), ...gorro];
    // la sombra va en el lado que mira a la derecha
    const lado = t.I[m][0] > t.D[m][0] ? t.I : t.D;
    camino(l); x.fillStyle = c; x.fill();
    x.save(); camino(l); x.clip();
    mancha([...lado, ...[...lado].reverse().map((a, i, r) => { const e = t.E[r.length - 1 - i], k = nace ? 0.5 * sua(0, 0.3, (r.length - 1 - i) / r.length) : 0.5; return [a[0] + (e[0] - a[0]) * k, a[1] + (e[1] - a[1]) * k] as XY; })], sc, 0.8);
    x.restore();
    x.strokeStyle = tc; x.lineWidth = 4.6; if (gorro.length) { camino([t.D[0], ...gorro, t.I[0]], false); x.stroke(); } camino(t.I, false); x.stroke(); camino(t.D, false); x.stroke();
    if (tapa) { const n = t.E.length - 1, a = t.I[n], b = t.D[n], e = t.E[n], o = t.E[n - 1], d = hypot(e[0] - o[0], e[1] - o[1]) || 1; camino(curva([a, [(a[0] + b[0]) / 2 + ((e[0] - o[0]) / d) * 4, (a[1] + b[1]) / 2 + ((e[1] - o[1]) / d) * 4], b], 6), false); x.stroke(); }
  };

  const suelo = SUELO, dy = q.salto, largo = 1, Y = (y: number) => y;
  const hombroX = 95 * K, cad = q.cadera;

  const brazo = (s: number, a: [number, number], mano: Mano) => {
    const r1 = (a[0] * PI) / 180, r2 = ((a[0] + a[1]) * PI) / 180, L1 = 168 * largo, L2 = 150 * largo;
    const P0: XY = [s * hombroX + q.torso * 0.6, 104 - q.respira * 3], P1: XY = [P0[0] + s * sin(r1) * L1, P0[1] + cos(r1) * L1], P2: XY = [P1[0] + s * sin(r2) * L2, P1[1] + cos(r2) * L2];
    const E = eje(P0, P1, P2), gordo = 0.8 + 0.2 * K, wp = (u: number) => (56 - 24 * sua(0.05, 1, u)) * gordo;
    // la mano
    x.save(); x.translate(P2[0], P2[1]);
    const arriba = cos(r2) < 0 && mano !== 'mano';
    x.rotate(-s * r2 + (arriba ? PI : 0) + (s * q.giroMano * PI) / 180);
    x.scale(s < 0 === (mano === 'mano') ? -1 : 1, 1);
    const im = tenir(mano, tonoPiel), k = mano === 'mano' ? 0.56 : 0.54, gm = 0.9 + 0.1 * K;
    if (mano === 'mano') x.drawImage(im, -78 * k * gm, -62 * k - 5, im.width * k * gm, im.height * k);
    else { const ax = mano === 'palma' ? 88 : 66, ay = mano === 'palma' ? 183 : 118, vv = arriba ? 1 : -1; x.scale(1, vv); x.drawImage(im, -ax * k * gm, -ay * k + 5, im.width * k * gm, im.height * k); }
    x.restore();
    const larga = p.arriba === 'jersey' || p.arriba === 'sudadera';
    if (!larga) pintaTubo(tubo(E, wp, 0, 1), piel, sP, tP, false);
    const c = p.color, fin = larga ? 0.96 : p.arriba === 'camisa' ? 0.55 : 0.42, wt = (u: number) => (larga ? 78 - 26 * sua(0.1, 0.9, u) + 4 * sua(0.55, 0.85, u) : 78 - 4 * u) * gordo;
    pintaTubo(tubo(E, wt, 0, fin), c, sombra(c), T(c), true, true);
    const t = tubo(E, wt, 0, fin), n = t.I.length - 1, linea = al(T(c), 0.75);
    if (p.estampado === 'rayas' && p.arriba !== 'camisa') for (const u of larga ? [0.1, 0.24, 0.38, 0.52, 0.66, 0.8] : [0.1, 0.24]) { const z = tubo(E, (v) => wt(v) - 5, u, u + 0.055); mancha([...z.I, ...z.D.reverse()], p.color2, 0.92); }
    if (larga || p.arriba === 'camisa') { const u0 = larga ? 0.86 : 0.45; pintaTubo(tubo(E, (u) => wt(u) + (larga ? -2 : 9), u0, fin), larga ? mz(c, '#2A1B3A', 0.08) : c, sombra(c), T(c)); { const z = tubo(E, wt, u0, u0 + 0.04); camino([z.I[0], z.D[0]], false); x.lineWidth = 3.2; x.strokeStyle = T(c); x.stroke(); } }
    else { const m = (i: number): XY[] => [t.I[i], t.E[i], t.D[i]].map((a, j) => [a[0] + (t.E[i][0] - a[0]) * (j === 1 ? 0 : 0.18), a[1] + (t.E[i][1] - a[1]) * (j === 1 ? 0 : 0.18)]); raya(m(n - 2), 1.8, linea); }
    if (larga) { const j = Math.round(n * 0.5), d = s < 0 ? t.D : t.I; const e = (i: number, k2: number): XY => [d[i][0] + (t.E[i][0] - d[i][0]) * k2, d[i][1] + (t.E[i][1] - d[i][1]) * k2]; raya([e(j - 1, 0.05), e(j + 1, 0.55), e(j, 1.1)], 2.4, linea); raya([e(j + 3, 0.05), e(j + 3, 0.6)], 2.2, linea); }
  };

  const pierna = (s: number, sube: number) => {
    const cx = cad + s * 66 * K, py = Y(520), tob: XY = [s * (84 + 6 * K), suelo - 92 - sube * 90], rod: XY = [(cx + tob[0]) / 2 + s * (4 + sube * 26), (py + suelo - 92) / 2 - sube * 62];
    const E = eje([cx, py - 60], rod, tob), w = (u: number) => (134 * K - (134 * K - 92) * sua(0, 1, u)) * 1;
    const zc = tenir('zapato', [[0.12, T(p.zapatos)], [0.4, sombra(p.zapatos)], [0.5, p.zapatos], [0.56, mz(p.zapatos, '#FFFFFF', 0.6)]]);
    const piernaPiel = p.abajo !== 'vaquero', wl = (u: number) => (104 * K - (104 * K - 50) * sua(0.05, 1, u));
    // tobillo y zapatilla
    pintaTubo(tubo([[tob[0], tob[1] - 30], [tob[0], tob[1] + 6], [tob[0], tob[1] + 24]], () => 50), piel, sP, tP, false);
    if (piernaPiel) { pintaTubo(tubo(E, wl, 0.2), piel, sP, tP, false); raya([[rod[0] - 14, rod[1] + 16], [rod[0], rod[1] + 22], [rod[0] + 14, rod[1] + 16]], 2.2, al(tP, 0.6)); }
    x.save(); x.translate(tob[0] + s * 5, tob[1] + 6); x.rotate((-s * 7 * PI) / 180); x.scale(s < 0 ? -1 : 1, 1); x.drawImage(zc, -57, -44, 157 * 0.72, 216 * 0.72 - 10); x.restore();
    if (p.abajo === 'falda') return;
    const c = p.colorAbajo, fin = p.abajo === 'corto' ? 0.46 : 0.965, wt = p.abajo === 'corto' ? (u: number) => 134 * K - 8 * u : w;
    pintaTubo(tubo(E, wt, 0, fin), c, sombra(c), T(c), true, false, s < 0);
    pintaTubo(tubo(E, (u) => wt(u) + 7, fin - 0.055, fin), mz(c, '#FFFFFF', 0.14), mz(sombra(c), '#FFFFFF', 0.1), T(c));
    { const z = tubo(E, (u) => wt(u) + 5, fin - 0.055, fin); camino([z.I[0], z.D[0]], false); x.lineWidth = 3; x.strokeStyle = T(c); x.stroke(); }
    if (p.abajo === 'vaquero') for (const k of [0, 1]) raya([[rod[0] - 34 + k * 8, rod[1] - 10 + k * 22], [rod[0] - 8, rod[1] + 2 + k * 20], [rod[0] + 14, rod[1] - 4 + k * 20]], 2.2, al(T(c), 0.55));
  };

  x.save();
  x.translate(0, SUELO); x.scale(H, H); x.translate(0, dy - SUELO);

  // ───────── Cabeza (se prepara el movimiento para el pelo de detrás) ─────────
  const alCuello = () => { x.translate(cad * 0.35 + q.torso * 0.6, q.respira * -3); x.translate(0, 20); x.rotate((q.inclina * PI) / 180); x.translate(0, -20); };
  const pelos = { largo: [0, -100, 1.24, 1.26, 0, -84, 1.26, 1.22], rapado: [0, 0, 1, 1, 0, 0, 1, 1], calvo: [0, 0, 1, 1, 0, 0, 1, 1], melena: [0, -130, 1.2, 1.2, 0, -118, 1.2, 1.2], rizos: [0, -153, 1.18, 1.18, 0, -150, 1.2, 1.2], tupe: [0, -211, 1.12, 1.04, 0, -190, 0.86, 0.84] }[p.pelo];
  const mata = (n: string, cx: number, cy: number, sx: number, sy: number, prof: number) => {
    if (liso) return;
    const im = tenir(n, tonoPelo); x.save();
    const bajo = p.gorro && p.pelo === 'rizos', atras = n.endsWith('_t');
    if (bajo && !atras) { x.beginPath(); x.ellipse(q.g * 2, -108, 154, 124, 0, 0, 7); x.clip(); }
    if (bajo && atras) { cy = -108; sy = 0.96; }
    if (p.gorro && !bajo) { x.beginPath(); x.rect(-300, -218, 600, 700); x.clip(); } x.translate(cx + q.g * prof, cy - q.v * prof * 0.5 - (im.height * sy) / 2);
    x.transform(1, 0, p.pelo === 'largo' ? q.vaiven * 0.05 : p.pelo === 'melena' ? q.vaiven * 0.03 : 0, 1, 0, 0);
    if (n.endsWith('_d') && p.pelo !== 'tupe') {
      // de la oreja para abajo, el pelo pasa por detrás de la cara
      if (!velo) { velo = document.createElement('canvas'); velo.width = 880; velo.height = 1040; }
      const y = velo.getContext('2d')!, m = x.getTransform(); x.restore(); x.save();
      const b = x.getTransform(); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, 880, 1040);
      y.setTransform(new DOMMatrix([2, 0, 0, 2, 440, 690]).multiply(b.inverse().multiply(m)));
      y.drawImage(im, (-im.width * sx) / 2, 0, im.width * sx, im.height * sy);
      const c = mitadBaja(p.forma, cabezaDe(p.forma, tenir('cabeza', tonoPiel)));
      y.setTransform(2, 0, 0, 2, 440, 690); y.globalCompositeOperation = 'destination-out'; y.drawImage(c, -c.width / 2, -289);
      if (p.gorro) { x.beginPath(); if (bajo) x.ellipse(q.g * 2, -108, 154, 124, 0, 0, 7); else x.rect(-300, -218, 600, 700); x.clip(); }
      x.drawImage(velo, -220, -345, 440, 520); x.restore();
      return;
    }
    x.drawImage(im, (-im.width * sx) / 2, 0, im.width * sx, im.height * sy); x.restore();
  };
  // el tupé, con su nuca; los demás, el mismo pelo entero y moviéndose a la vez que el de delante
  x.save(); alCuello();
  if (p.pelo === 'tupe') mata('tupe_t', pelos[4], pelos[5], pelos[6], pelos[7], -9);
  else if (p.pelo === 'rizos' && p.gorro) mata('rizos_t', pelos[4], pelos[5], pelos[6], pelos[7], 0);
  else mata(p.pelo + '_e', pelos[0], pelos[1], pelos[2], pelos[3], 4);
  x.restore();

  // ───────── Cuerpo ─────────
  if (!soloCabeza) {
  if (p.abajo === 'falda') { pierna(-1, q.pi); pierna(1, q.pd); }
  const c = p.color, tc = T(c), cb = p.colorAbajo;
  // cadera
  if (p.abajo === 'falda') {
    const vu = q.vaiven * 10, l = curva([[-104 * K + cad, Y(360)], [-124 * K + cad, Y(420)], [-158 * K + cad + vu, Y(600)]], 8), r = curva([[158 * K + cad + vu, Y(600)], [124 * K + cad, Y(420)], [104 * K + cad, Y(360)]], 8);
    tela([...l, ...curva([[-158 * K + cad + vu, Y(600)], [cad + vu, Y(622)], [158 * K + cad + vu, Y(600)]], 8), ...r], cb, () => { mancha([[60 * K + cad, Y(360)], [96 * K + cad + vu, Y(640)], [200 * K + cad, Y(640)], [180 * K + cad, Y(360)]], sombra(cb), 0.8); for (const k of [-0.6, -0.2, 0.2, 0.6]) raya([[cad + k * 100 * K, Y(410)], [cad + k * 130 * K, Y(520)], [cad + k * 160 * K + vu, Y(612)]], 2.4, al(T(cb), 0.6)); });
  } else {
    const yc = Y(500), l: XY[] = [[-110 * K + cad, Y(360)], [-132 * K + cad, Y(430)], [-133 * K + cad, Y(470)], [-120 * K + cad, Y(486)], [-6, Y(486)], [cad, yc], [6, Y(486)], [120 * K + cad, Y(486)], [133 * K + cad, Y(470)], [132 * K + cad, Y(430)], [110 * K + cad, Y(360)]];
    camino(l); x.fillStyle = cb; x.fill();
    x.save(); camino(l); x.clip(); mancha([[92 * K + cad, Y(350)], [100 * K + cad, Y(500)], [150 * K, Y(500)], [150 * K, Y(350)]], sombra(cb), 0.8); x.restore();
    x.lineWidth = 4.6; x.strokeStyle = T(cb); camino(curva([[-110 * K + cad, Y(360)], [-131 * K + cad, Y(425)], [-133 * K + cad, Y(462)]], 6), false); x.stroke(); camino(curva([[110 * K + cad, Y(360)], [131 * K + cad, Y(425)], [133 * K + cad, Y(462)]], 6), false); x.stroke();
    raya([[cad, Y(384)], [cad, Y(430)], [cad, Y(468)]], 3, T(cb)); raya([[cad + 20, Y(384)], [cad + 20, Y(436)], [cad + 4, Y(456)]], 2, al(T(cb), 0.7));
    for (const s of [-1, 1]) { raya([[cad + s * 78 * K, Y(384)], [cad + s * 90 * K, Y(410)], [cad + s * 128 * K, Y(420)]], 2.4, al(T(cb), 0.8));  }
  }
  if (p.abajo !== 'falda') { pierna(-1, q.pi); pierna(1, q.pd); }
  brazo(-1, q.bi, q.mi); brazo(1, q.bd, q.md);

  const re = q.respira * 3, tx = q.torso;
  const lado = (s: number): XY[] => ([[37, 40 - re * 0.6], [78 * K, 54 - re], [112 * K, 74 - re], [122 * K + 1, 108 - re], [116 * K, 190 - re * 0.5], [112 * K, Y(282)], [122 * K, Y(352)], [132 * K, Y(388)]] as XY[]).map(([a, b]) => [s * a + tx * (1 - sua(60, 390, b)) * 0.6 + cad * sua(100, 390, b), b]);
  const bajo = (s: number): XY[] => [[s * 132 * K + cad, Y(388)], [cad, Y(402)], [-s * 132 * K + cad, Y(388)]];
  const cuerpo = [...curva(lado(1), 8), ...curva(bajo(1), 8), ...curva(lado(-1).reverse(), 8)];
  const cuello = (h: number, w = 40): XY[] => curva([[-w, w > 45 ? 46 : 40], [-w * 0.78, h - 14], [0, h], [w * 0.78, h - 14], [w, w > 45 ? 46 : 40]], 8);
  const cN = p.arriba === 'camisa' ? p.color2 : c;
  tela([...cuerpo], cN, () => {
    mancha([[84 * K, 40], [74 * K, 200], [80 * K, Y(420)], [170 * K, Y(420)], [170 * K, 40]], sombra(cN), 0.75);
    if (p.estampado === 'rayas' && p.arriba !== 'camisa') for (let b = 118; b < 380; b += 44) { x.lineWidth = 17; x.strokeStyle = al(p.color2, 0.92); camino(curva([[-170 * K, b - 8], [tx * 0.4 + cad * 0.5, b + 8], [170 * K, b - 8]], 8), false); x.stroke(); }
    if (p.estampado === 'corazon' && p.arriba !== 'camisa') { const cx = tx * 0.4 + cad * 0.4, cy = 176, C = curva([[0, 40], [-34, 8], [-38, -18], [-20, -32], [0, -16], [20, -32], [38, -18], [34, 8], [0, 40]], 7).map(([a, b]) => [cx + a, cy + b] as XY); mancha(C, p.color2); x.lineWidth = 3; x.strokeStyle = T(p.color2); x.stroke(); }
    if (p.estampado !== 'liso') mancha([[84 * K, 40], [74 * K, 200], [80 * K, Y(420)], [170 * K, Y(420)], [170 * K, 40]], '#2A1B3A', 0.16);
    const ln = al(T(cN), 0.6);
    raya([[-54 * K + cad, Y(300)], [-20 * K + cad, Y(336)], [30 * K + cad, Y(352)]], 2.6, ln); raya([[-62 * K + cad, Y(334)], [-34 * K + cad, Y(352)], [0, Y(358)]], 2, ln);
    if (p.arriba === 'camiseta') { raya([[-108 * K + cad, Y(376)], [cad, Y(388)], [104 * K + cad, Y(376)]], 1.9, ln); }
    if (p.arriba === 'jersey' || p.arriba === 'sudadera') { const b = curva([[-140 * K + cad, Y(364)], [cad, Y(378)], [140 * K + cad, Y(364)]], 8); mancha([...b, [160 * K, Y(420)], [-160 * K, Y(420)]], sombra(cN), 0.4); camino(b, false); x.lineWidth = 3; x.strokeStyle = T(cN); x.stroke(); }
    for (const s of [-1, 1]) raya([[s * 98 * K, 86], [s * 101 * K, 130], [s * 112 * K, 176]], 2.6, al(T(cN), 0.7));
  });
  if (p.arriba === 'sudadera') { // bolsillo y capucha
    const b: XY[] = [[-46 * K + cad, Y(286)], [46 * K + cad, Y(286)], [74 * K + cad, Y(356)], [-74 * K + cad, Y(356)], [-46 * K + cad, Y(286)]]; camino(b); x.lineWidth = 2.8; x.strokeStyle = al(tc, 0.8); x.stroke();
  }
  // cuello de piel y escote
  const an = 36, h = p.arriba === 'sudadera' ? 78 : 88;
  camino([...cuello(h), [40, 34], [-40, 34]]); x.fillStyle = piel; x.fill();
  camino([[-an, -40], [an, -40], [an, 30], [42, 44], [-42, 44], [-an, 30]]); x.fillStyle = piel; x.fill();
  x.save(); camino([[-an, -40], [an, -40], [an, 30], [42, 44], ...cuello(h).reverse(), [-an, 30]]); x.clip(); mancha([[-50, -50], [50, -50], [50, 12], ...curva([[50, 12], [q.g * 8, 34], [-50, 6]], 8)], sP, 0.95); x.restore();
  for (const s of [-1, 1]) tinta(curva([[s * an, -30], [s * an, 14], [s * 38, 32], [s * 46, 42]], 8), 4.2, tP, 1, 0.6);
  { const ce = cuello(h), rib = p.arriba === 'camisa' ? cN : p.arriba === 'camiseta' ? p.color2 : mz(c, '#2A1B3A', 0.1), fuera = cuello(h + 13, 52); tela([...ce, ...[...fuera].reverse()], rib, undefined, 3.4); }
  if (p.arriba === 'sudadera') for (const s of [-1, 1]) {
    tela(curva([[s * 42, 26], [s * 74, 40], [s * 82, 66], [s * 52, 100], [s * 6, 112], [s * 22, 92], [s * 40, 66], [s * 42, 26]], 7), c, () => mancha([[s * 40, 90], [s * 90, 60], [s * 60, 130], [0, 130]], sombra(c), 0.6), 4);
    raya([[s * 20, 104], [s * 23, 136], [s * 20, 168]], 6, tc); tinta(curva([[s * 20, 104], [s * 23, 136], [s * 20, 166]], 6), 3.2, p.color2, 0.9, 0.9);
  }
  if (p.arriba === 'camisa') for (const s of [-1, 1]) {
    const L = curva(lado(s), 8), ab = 46 * K, l: XY[] = [...L, [s * 100 * K + cad, Y(402)], [s * (ab + 6) + cad, Y(410)], ...curva([[s * (ab + 6) + cad, Y(410)], [s * ab + cad * 0.6, Y(240)], [s * 42 + tx * 0.5, 74], [s * 37, 40]], 8)];
    tela(l, c, () => {
      if (s > 0) mancha([[88 * K, 40], [82 * K, 200], [88 * K, Y(420)], [170 * K, Y(420)], [170 * K, 40]], sombra(c), 0.8);
      raya([[s * 100 * K, 86], [s * 102 * K, 130], [s * 114 * K, 176]], 2.6, al(tc, 0.75));
      if (s > 0) { camino([[62 * K, 150], [100 * K, 150], [100 * K, 192], [81 * K, 202], [62 * K, 192]]); x.lineWidth = 2.6; x.strokeStyle = al(tc, 0.8); x.stroke(); raya([[62 * K, 160], [81 * K, 161], [100 * K, 160]], 2, al(tc, 0.7)); }
      else for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(-(ab + 9) + cad * i * 0.2, Y(122 + i * 62), 4, 0, 7); x.fillStyle = '#FFF8EC'; x.fill(); x.lineWidth = 1.8; x.strokeStyle = tc; x.stroke(); }
    });
    tela([[s * 36, 22], [s * 48, 30], [s * 90, 72], [s * 82, 104], [s * 58, 88], [s * 47, 106], [s * 40, 70]], c, () => mancha([[s * 40, 70], [s * 90, 80], [s * 80, 120], [s * 40, 120]], sombra(c), 0.6), 3.8);
  }

  }

  // ───────── Cabeza ─────────
  x.save(); alCuello();
  if (!taller) { taller = document.createElement('canvas'); taller.width = 620; taller.height = 720; }
  const E2 = 2, fx = x; { // la cara se monta aparte para poder oscurecer sobre la piel
    const k = taller.getContext('2d')!; k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, 620, 720); x = k; x.fillStyle = tP; x.fillRect(0, 0, 620, 720); x.setTransform(E2, 0, 0, E2, 310, 650); x.lineJoin = x.lineCap = 'round';
    const im = cabezaDe(p.forma, tenir('cabeza', tonoPiel)); x.drawImage(im, -im.width / 2, -289, im.width, im.height);
    x.globalCompositeOperation = 'source-atop';
    const G = q.g * 15, V = -q.v * 8, est = 1 - 0.05 * abs(q.g);
    const soplo = (cx: number, cy: number, r: number, c1: string, a: number) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, al(c1, a)); g.addColorStop(0.5, al(c1, a * 0.55)); g.addColorStop(1, al(c1, 0)); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };
    // sombra del pelo en la frente y mejillas
    if (p.pelo === 'rapado' || (p.gorro && !liso)) {
      const l = curva([[-98, -130], [-93, -138], [-86, -186], [-66, -214], [0, -224], [66, -214], [86, -186], [93, -138], [98, -130]], 7);
      mancha([...l, [99, -330], [-99, -330]], mz(pb, piel, 0.18), 0.9);
      for (let i = 0; i < 170; i++) { const a = (azar(i) - 0.5) * 200, b = -290 + azar(i + 200) * 150; if (abs(a) > 96 || (abs(a) < 80 && b > -222)) continue; x.beginPath(); x.moveTo(a, b); x.lineTo(a * 1.02, b + 4); x.lineWidth = 1.5; x.strokeStyle = al(pd, 0.55); x.stroke(); }
      x.lineWidth = 2; x.strokeStyle = al(pd, 0.7); camino(l, false); x.stroke();
    }
    const fr = x.createLinearGradient(0, -250, 0, p.pelo === 'tupe' ? -196 : -176); fr.addColorStop(0, al(sP, 0.95)); fr.addColorStop(0.7, al(sP, 0.7)); fr.addColorStop(1, al(sP, 0)); x.fillStyle = fr; if (!liso || p.gorro) x.fillRect(-130, -300, 260, 150);
    for (const s of [-1, 1]) soplo(s * 62 * est + G, -88 + V, 36, p.piel > 3 ? '#B8412E' : '#EE6A5C', p.piel > 3 ? 0.3 : 0.32);
    if (p.pecas) for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, n = (i >> 1) + 0.6, f = n * 2.4 + s, d = Math.sqrt(n / 11); x.beginPath(); x.arc(s * 54 + cos(f) * d * 27 + G, -92 + sin(f) * d * 12 + V, 1.3 + azar(i + 9) * 0.8, 0, 7); x.fillStyle = al(mz(sP, '#7A2F14', 0.5), 0.6); x.fill(); }
    if (p.barba !== 'no') {
      const alta: XY[] = [[-91, -134], [-86, -106], [-77, -82], [-58, -68], [-32, -71], [0, -76], [32, -71], [58, -68], [77, -82], [86, -106], [91, -134]];
      const l = [...curva(alta, 6).map(([a, b]) => [a + G * (1 - min(1, abs(a) / 100)), b + V * (1 - min(1, abs(a) / 100))] as XY), [95, -76], [112, -60], [90, 20], [-90, 20], [-112, -60], [-95, -76]] as XY[];
      const cara = (z: XY[]) => z.map(([a, b]) => [a + G, b + V] as XY), tb = p.colorPelo > 5 ? pd : mz(pb, '#120C0C', 0.1);
      const zona = p.barba === 'perilla' ? cara(curva([[-44, -62], [-24, -74], [0, -72], [24, -74], [44, -62], [46, -34], [34, 20], [-34, 20], [-46, -34], [-44, -62]], 6)) : p.barba === 'bigote' ? cara(curva([[-46, -50], [-34, -66], [-8, -75], [0, -71], [8, -75], [34, -66], [46, -50], [24, -56], [0, -60], [-24, -56], [-46, -50]], 6)) : l;
      const dias = p.barba === 'dias';
      mancha(zona, tb, dias ? 0.24 : 1); x.save(); camino(zona); x.clip();
      for (let i = 0; i < (dias ? 260 : 90); i++) { const a = (azar(i) - 0.5) * 210, b = -104 + azar(i + 70) * 104; if (dias) { x.beginPath(); x.moveTo(a, b); x.lineTo(a, b + 3); x.lineWidth = 1.3; x.strokeStyle = al(pd, 0.5); x.stroke(); } else raya([[a, b], [a * 0.98, b + 9], [a * 0.94, b + 18]], 2, i % 3 ? al(pd, 0.9) : al(pl, 0.6)); }
      x.restore();
      // el borde de arriba, a pelitos
      if (p.barba === 'barba') for (let i = 3; i < 57; i++) { const [a, b] = l[i], m = a < 0 ? 1 : -1; if (abs(a) > 34) raya([[a, b + 6], [a + m * 1.5, b], [a + m * (2 + 2 * azar(i)), b - 3 - 5 * azar(i + 9)]], 2.6, tb); }
      if (!dias && p.barba !== 'bigote') { camino(cara(curva([[-46, -53], [-30, -58], [0, -61], [30, -58], [46, -53], [38, -36], [20, -26], [0, -24], [-20, -26], [-38, -36], [-46, -53]], 6))); x.fillStyle = piel; x.fill(); }
    }
    if (p.arrugas) {
      const c1 = al(mz(sP, '#4A2014', 0.45), 0.75), en = (l: XY[]) => l.map(([a, b]) => [a + G, b + V] as XY);
      for (const s of [-1, 1]) { raya(en([[s * 27, -88], [s * 44, -74], [s * 50, -54]]), 2.6, c1); raya(en([[s * 30, -113], [s * 52, -105], [s * 74, -114]]), 2.2, c1); for (const d of [0, 1, 2]) raya(en([[s * 90, -138 + d * 7], [s * 96, -140 + d * 10], [s * 100, -140 + d * 13]]), 2, c1); }
      for (const b of [-206, -217]) raya(en([[-34, b + 3], [0, b], [34, b + 3]]), 2, c1);
    }
    // rasgos
    const capa = (n: string, cx: number, cy: number, sx: number, sy: number) => { const i = piezas[n]; x.globalCompositeOperation = 'multiply'; x.save(); x.beginPath(); x.rect(-130, -300, 260, 320); x.clip(); x.drawImage(i, cx - (i.width * sx) / 2, cy - (i.height * sy) / 2, i.width * sx, i.height * sy); x.restore(); x.globalCompositeOperation = 'source-atop'; };
    const encima = (n: string, cx: number, cy: number, sx: number, sy: number) => { if (piezas[n]) pon(piezas[n], cx, cy, sx, sy); };
    const nz = { pequena: [0.92, 0.95], media: [1.12, 1.1], ancha: [1.45, 1.22] }[p.nariz]; capa('nariz_m', q.g * 21, -86 + V * 1.3, nz[0], nz[1]);
    const nb = `boca${q.boca}`; capa(nb + '_m', G * 1.05, -43 + V, 1.02 * est, 1); encima(nb + '_p', G * 1.05, -43 + V, 1.02 * est, 1);
    const no = `ojos${q.ojos}`, ox = G, oy = -140 + V, sx = (p.ojos === 'medios' ? 0.7 : 0.78) * est, sy = p.ojos === 'grandes' ? 0.82 : p.ojos === 'medios' ? 0.68 : 0.58;
    capa(no + '_m', ox, oy, sx, sy);
    if (q.ojos < 3) {
      encima(no + '_b', ox, oy, sx, sy);
      if (!globo) { globo = document.createElement('canvas'); globo.width = 468; globo.height = 216; }
      const t = globo, y = t.getContext('2d')!; y.globalCompositeOperation = 'source-over'; y.setTransform(2, 0, 0, 2, 0, 0); y.clearRect(0, 0, 234, 108);
      for (const cx0 of [58, 177]) {
        const ix = cx0 + q.mirarX * 9, iy = 68 + q.mirarY * 5, R = 20.5;
        const sm = y.createLinearGradient(0, 46, 0, 64); sm.addColorStop(0, 'rgba(120,100,110,.55)'); sm.addColorStop(1, 'rgba(120,100,110,0)'); y.fillStyle = sm; y.fillRect(cx0 - 50, 40, 100, 30);
        const g = y.createLinearGradient(0, iy - R, 0, iy + R); g.addColorStop(0, mz(p.iris, '#120A0A', 0.55)); g.addColorStop(0.5, p.iris); g.addColorStop(1, mz(p.iris, '#FFE7B8', 0.38));
        y.beginPath(); y.arc(ix, iy, R, 0, 7); y.fillStyle = g; y.fill(); y.lineWidth = 3; y.strokeStyle = mz(p.iris, '#120A0A', 0.8); y.stroke();
        y.beginPath(); y.arc(ix, iy - 1, 10.5, 0, 7); y.fillStyle = '#170D0D'; y.fill();
        y.beginPath(); y.arc(ix - 7.5, iy - 7, 5, 0, 7); y.fillStyle = '#FFF'; y.fill(); y.beginPath(); y.arc(ix + 7, iy + 7, 2.2, 0, 7); y.fillStyle = 'rgba(255,255,255,.7)'; y.fill();
      }
      y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'destination-in'; y.drawImage(piezas[no + '_b'], 0, 0, t.width, t.height);
      x.drawImage(t, ox - 117 * sx, oy - 54 * sy, 234 * sx, 108 * sy); encima(no + '_p', ox, oy, sx, sy);
    }
    const ce = tenir(p.cejas === 'rectas' ? 'ceja2' : 'ceja1', [[0.2, mz(pd, '#120A0A', 0.45)], [0.5, p.colorPelo === 6 || p.colorPelo === 7 ? '#77747A' : mz(pb, '#2A1712', 0.45)]]);
    for (const s of [-1, 1]) { x.save(); x.translate(s * 55 * est + G, (p.pelo === 'rizos' ? -179 : -183) + V - q.cejas * 9); x.scale(s, 1); x.rotate(-q.cejas * 0.06); pon(ce, 0, 0, 0.74, p.cejas === 'gruesas' ? 1.15 : p.cejas === 'rectas' ? 0.7 : 0.8); x.restore(); }
    x.globalCompositeOperation = 'destination-in'; x.drawImage(im, -im.width / 2, -289, im.width, im.height);
    x.globalCompositeOperation = 'source-over';
    if (p.gafas !== 'no') {
      const mo = p.montura, cu = p.gafas === 'redondas' ? 1 : 0.55;
      const ln = (s: number) => Array.from({ length: 41 }, (_, i) => { const f = (2 * PI * i) / 40, a = cos(f), b = sin(f), e = (z: number, k: number) => Math.sign(z) * abs(z) ** k; return [(s * 51 + (p.gafas === 'redondas' ? 35 : 37) * e(a, cu)) * est + G * 1.1, -134 + (p.gafas === 'redondas' ? 33 : 27) * e(b, cu) + V] as XY; });
      for (const s of [-1, 1]) { camino(ln(s)); x.fillStyle = p.gafas === 'sol' ? 'rgba(32,24,34,.82)' : 'rgba(255,255,255,.12)'; x.fill(); if (p.gafas === 'sol') { x.save(); x.clip(); mancha([[s * 51 + G - 26, -100], [s * 51 + G - 2, -170], [s * 51 + G + 10, -170], [s * 51 + G - 14, -100]], '#FFFFFF', 0.16); x.restore(); camino(ln(s)); } x.lineWidth = 8; x.strokeStyle = mz(mo, '#1A0E0E', 0.75); x.stroke(); x.lineWidth = 4.6; x.strokeStyle = mo; x.stroke(); }
      for (const [w, c1] of [[7.5, mz(mo, '#1A0E0E', 0.75)], [4.2, mo]] as const) { x.lineWidth = w; x.strokeStyle = c1; camino(curva([[-14, -141], [0, -147], [14, -141]], 6).map(([a, b]) => [a + G * 1.1, b + V]), false); x.stroke(); for (const s of [-1, 1]) { camino([[s * 88 * est + G * 1.1, -141 + V], [s * 98, -140]], false); x.stroke(); } }
    }
    x = fx;
  }
  x.drawImage(taller, -155, -325, 310, 360);
  mata(p.pelo + '_d', pelos[0], pelos[1], pelos[2], pelos[3], 4);
  if (p.gorro) {
    const co = p.gorro, a = p.pelo === 'rizos' ? 1.24 : liso ? 0.93 : p.pelo === 'tupe' ? 1.02 : 1.12, d = q.g * 5, w = 118 * a, U = (l: XY[]) => l.map(([m, n]) => [m * a + d, n] as XY);
    x.beginPath(); x.arc(d - q.vaiven * 6, -352, 27, 0, 7); x.fillStyle = p.color2; x.fill(); x.lineWidth = 4.4; x.strokeStyle = T(p.color2); x.stroke();
    tela(U(curva([[-114, -222], [-112, -268], [-72, -320], [0, -338], [72, -320], [112, -268], [114, -222]], 8)), co, () => { mancha(U([[50, -345], [70, -200], [130, -200], [130, -345]]), sombra(co), 0.7); for (const m of [-0.62, -0.22, 0.22, 0.62]) raya([[d + m * 60, -330], [d + m * w * 0.95, -280], [d + m * w * 1.02, -212]], 2.4, al(T(co), 0.5)); });
    tela(U(curva([[-119, -196], [-118, -236], [-60, -246], [0, -249], [60, -246], [118, -236], [119, -196], [60, -207], [0, -211], [-60, -207], [-119, -196]], 6)), mz(co, '#FFFFFF', 0.1), () => { for (let m = -5; m <= 5; m++) raya([[d + m * 21 * a, -252], [d + m * 21.4 * a, -196]], 2.4, al(T(co), 0.5)); });
  }
  if (p.pendientes) for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 104 - q.g * 3, -76, 7, 0, 7); x.fillStyle = p.pendientes; x.fill(); x.lineWidth = 2.6; x.strokeStyle = mz(p.pendientes, '#1A0E0E', 0.7); x.stroke(); }
  x.restore();
  x.restore();
}

// ───────── Movimientos: cada uno, función del tiempo en segundos ─────────
const onda = (t: number, T: number, f = 0) => sin((2 * PI * t) / T + f);
export type Gesto = 'espera' | 'saluda' | 'celebra' | 'baila' | 'habla';
export function poseDe(gesto: Gesto, t: number, f = 0): Pose {
  const u = t + f * 1.7, pa = (u % 3.1) < 0.13 || ((u + 0.9) % 6.2) < 0.12;
  const b: Pose = { ...QUIETO, g: 0.45 * onda(u, 6) + 0.15 * onda(u, 3), v: 0.2 * onda(u, 4), inclina: 2.5 * onda(u, 6, 1), ojos: pa ? 3 : 1, mirarX: 0.7 * onda(u, 6, 0.4), cejas: max(0, onda(u, 6, 2)) * 0.7, respira: 0.5 + 0.5 * onda(u, 3), vaiven: onda(u, 3, 0.8) * 0.6, cadera: 4 * onda(u, 6), bi: [13 + 2 * onda(u, 3), -4], bd: [13 + 2 * onda(u, 3, 0.6), -4] };
  if (gesto === 'saluda') { const k = onda(u, 0.75); return { ...b, inclina: 5 + 1.5 * k, boca: 2, cejas: 0.8, bd: [104, 62 + 14 * k], md: 'palma', giroMano: -8 * k, torso: 4 }; }
  if (gesto === 'celebra') { const c = (u % 0.9) / 0.9, h = sin(PI * c); return { ...b, salto: -95 * h, pi: 0.55 * h, pd: 0.55 * h, bi: [138 + 14 * h, 22], bd: [138 + 14 * h, 22], mi: 'puno', md: 'puno', boca: 3, ojos: h > 0.55 ? 3 : 1, cejas: 1, v: 0.6 * h, vaiven: onda(u, 0.9) * 1.6 }; }
  if (gesto === 'baila') { const k = onda(u, 1.1), s = onda(u, 1.1, 1); return { ...b, cadera: 22 * k, torso: -14 * k, inclina: 7 * s, g: 0.5 * s, salto: -9 * abs(k), pi: max(0, k) * 0.22, pd: max(0, -k) * 0.22, bi: [58 + 26 * k, 62], bd: [58 - 26 * k, 62], mi: 'puno', md: 'puno', boca: 2, vaiven: -1.5 * s }; }
  if (gesto === 'habla') { const m = Math.floor(u * 7); return { ...b, boca: ([1, 3, 2, 3, 5, 3, 4] as const)[Math.floor(azar(m) * 7)], bd: [24 + 6 * onda(u, 1.8), 96 + 12 * onda(u, 1.4)], md: 'palma', cejas: 0.4 + 0.4 * onda(u, 1.8) }; }
  return b;
}
