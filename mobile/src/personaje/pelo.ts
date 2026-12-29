// Los peinados y lo que se lleva en la cabeza. Hay dos clases de pelo: los
// ilustrados (piezas) y los que se dibujan aquí, puestos alrededor de la cabeza
// en tres dimensiones. Todo está en las medidas de la cabeza: la barbilla en 0.

import type { Pose } from './movimientos';
import { abs, al, azar, cos, curva, lapiz, max, min, mezcla, mz, PI, sin, sombra, sua, T, tenir, type XY } from './pintura';
import type { Personaje } from './tipos';

/** Cómo se ve la cabeza: de frente (hasta tres cuartos), de perfil (mirando a la derecha) o por detrás. */
export type Vista = 'frente' | 'perfil' | 'nuca';
export type Cabeza = {
  x: CanvasRenderingContext2D; p: Personaje; q: Pose; vista: Vista;
  /** ángulo con el que se coloca todo alrededor de la cabeza */
  th: number;
  piel: string; sP: string; tP: string; pb: string; pd: string; pl: string;
  tonoPelo: [number, string][];
  /** borra de un lienzo la parte de abajo de la cara (para que el pelo pase por detrás) */
  sinCara: (y: CanvasRenderingContext2D) => void;
};
type P3 = [number, number, number];
const rad = PI / 180;

// piezas: centro y escala de la parte de delante, y de la de atrás
const FOTOS: Record<string, number[]> = { largo: [-100, 1.24, 1.26, -84, 1.26, 1.22], melena: [-130, 1.2, 1.2, -134, 1.22, 1.24], rizos: [-153, 1.18, 1.18, -150, 1.2, 1.2], tupe: [-211, 1.12, 1.04, -190, 0.86, 0.84] };
const PIEZA: Record<string, string> = { largo: 'largo', flequillo: 'melena', melena: 'melena', rizos: 'rizos', tupe: 'tupe' };
export const RAPADOS: readonly string[] = ['rapado', 'cresta'];
const TAPA: readonly string[] = ['lana', 'gorra', 'sombrero'];
export const tapa = (p: Personaje) => TAPA.includes(p.gorro);

// dónde nace el pelo: [longitud en grados desde la nariz, altura]
const NACE: Record<string, [number, number][]> = {
  recogido: [[-84, -118], [-74, -160], [-58, -200], [-34, -226], [0, -234], [34, -226], [58, -200], [74, -160], [84, -118]],
  medio: [[-84, -112], [-74, -152], [-58, -190], [-30, -222], [0, -252], [30, -222], [58, -190], [74, -152], [84, -112]],
  raya: [[-84, -124], [-76, -164], [-62, -202], [-44, -238], [-34, -246], [-10, -216], [26, -198], [56, -190], [74, -160], [84, -124]],
};
const CASCO: Record<string, string> = { coleta: 'recogido', mono: 'recogido', monitos: 'medio', trenzas: 'medio', raya: 'raya' };
const PERFIL: XY[] = [[88, -226], [76, -262], [32, -298], [-30, -304], [-86, -272], [-114, -210], [-110, -140], [-88, -86], [-60, -52]];
const FRENTE: XY[] = [[-94, -126], [-101, -184], [-94, -240], [-58, -290], [0, -307], [58, -290], [94, -240], [101, -184], [94, -126]];

let velo: HTMLCanvasElement | null = null;
/** Pinta en un lienzo aparte (para poder borrar) y lo estampa. */
function aparte(x: CanvasRenderingContext2D, f: (y: CanvasRenderingContext2D) => void) {
  if (!velo) { velo = document.createElement('canvas'); velo.width = 960; velo.height = 1200; }
  const y = velo.getContext('2d')!;
  y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, 960, 1200); y.setTransform(2, 0, 0, 2, 480, 760); y.lineJoin = y.lineCap = 'round';
  f(y);
  x.drawImage(velo, -240, -380, 480, 600);
}

export function pelo(c: Cabeza) {
  const { x, p, q, vista, th, pb, pd, pl, tP } = c, { camino, raya, tela, mancha } = lapiz(x), h = p.pelo, tapado = tapa(p), S = sin(th), C = cos(th), tinta = mz(pd, '#0E0809', 0.62), vv = q.vaiven;
  const P = ([a, y, z]: P3): [number, number, number] => [a * C + z * S, y, z * C - a * S], pt = (v: P3): XY => { const g = P(v); return [g[0], g[1]]; };
  const lon = (g: number, y: number, r = 97): XY => [r * sin(g * rad + th) + (vista === 'frente' ? 0 : 0), y];
  const recorta = () => { if (tapado) { x.beginPath(); x.rect(-300, -218, 600, 800); x.clip(); } };
  const mata = (l: XY[], w = 4.6) => { tela(l, pb, undefined, w); };

  /** una pieza ilustrada */
  const foto = (n: string, y: CanvasRenderingContext2D, cy: number, sx: number, sy: number, dx = 0) => {
    const im = tenir(n, c.tonoPelo); y.save(); y.translate(dx, cy - (im.height * sy) / 2); y.transform(1, 0, n.startsWith('largo') ? vv * 0.05 : n.startsWith('melena') ? vv * 0.03 : 0, 1, 0, 0);
    y.drawImage(im, (-im.width * sx) / 2, 0, im.width * sx, im.height * sy); y.restore();
  };
  /** el pelo rizado que se dibuja: bolitas alrededor de la cabeza */
  const bolas = (delante: boolean) => {
    const afro = h === 'afro', e = afro ? 1.3 : 1, r0 = afro ? 29 : 25, l: { v: [number, number, number]; r: number; i: number }[] = [];
    const filas: [number, number, number, number][] = afro ? [[-312, 30, 0, 5], [-292, 66, 0, 10], [-262, 88, 0, 14], [-228, 102, 0, 16], [-190, 107, 52, 17], [-152, 107, 76, 17], [-114, 103, 88, 16], [-78, 92, 98, 14], [-46, 74, 112, 11]] : [[-300, 30, 0, 4], [-280, 62, 0, 8], [-248, 86, 0, 12], [-208, 98, 46, 14], [-168, 101, 76, 15], [-128, 97, 104, 13], [-90, 84, 122, 11]];
    filas.forEach(([y, r, libre, n], f) => { if (tapado && y < -205) return; for (let i = 0; i < n; i++) { const g = -180 + ((i + (f % 2) / 2) * 360) / n + 8 * (azar(f * 20 + i) - 0.5), a = ((g + 540) % 360) - 180; if (abs(a) < (vista === 'perfil' && libre ? max(libre + 16, y > -175 ? 104 : 0) : libre)) continue; const R = r * (f > 0 && afro ? e : e), v = P([R * sin(a * rad), y * (afro && y < -240 ? 1.08 : 1) + vv * 1.5, R * cos(a * rad) - 6]); if (delante === v[2] > (vista === 'frente' ? -18 : vista === 'perfil' ? -6 : -30)) l.push({ v, r: r0 * (0.9 + 0.25 * azar(f * 31 + i)), i: f * 20 + i }); } });
    l.sort((a, b) => a.v[2] - b.v[2]);
    if (delante) mancha(forma(NACE.recogido, 1), pd);
    x.fillStyle = tinta; for (const b of l) { x.beginPath(); x.arc(b.v[0], b.v[1], b.r + 2.4, 0, 7); x.fill(); }
    for (const b of l) { x.beginPath(); x.arc(b.v[0], b.v[1], b.r, 0, 7); x.fillStyle = b.v[1] > -170 || !delante ? mz(pb, pd, delante ? sua(-190, -80, b.v[1]) * 0.7 : 0.9) : pb; x.fill(); }
    if (delante) for (const b of l) { const f0 = azar(b.i) * 6, R = b.r * 0.62; x.beginPath(); x.arc(b.v[0], b.v[1], R, f0, f0 + 2.6); x.lineWidth = 2.6; x.strokeStyle = al(pd, 0.95); x.stroke(); if (b.v[1] < -200 && b.i % 2) { x.beginPath(); x.arc(b.v[0] - 3, b.v[1] - 3, R * 1.1, 3.6, 4.9); x.lineWidth = 3.6; x.strokeStyle = al(pl, 0.7); x.stroke(); } }
  };
  const forma = (n: [number, number][], cae: number): XY[] => {
    const borde = n.map(([g, y]) => lon(g, y));
    if (vista === 'frente') return [...curva(FRENTE.map(([a, y]): XY => [a * cae - S * 10, y * (y < -200 ? cae : 1)]), 8), ...curva([...borde].reverse(), 7)];
    if (vista === 'nuca') return [...curva(FRENTE.map(([a, y]): XY => [a * cae - S * 10, y * (y < -200 ? cae : 1)]), 8), ...curva([[98, -122], [84, -84], [44, -48], [0, -38], [-44, -48], [-84, -84], [-98, -122]], 7)];
    { const m = n.filter(([g]) => g < -8), f: XY = [90, n.find(([g]) => g >= -8)![1] + 4]; return [...curva([f, ...PERFIL.slice(1).map(([a, y]): XY => [a * cae, y * (y < -200 ? cae : 1)])], 8), ...curva([[-60, -52], [-44, -66], [-38, -110], [-32, -154], [-8, -166], [4, -150], [8, -116]], 6), ...curva([...m.map(([g, y]) => lon(g, y)), f], 7)]; }
  };
  /** el casco de los recogidos y del corte a raya */
  const casco = () => {
    const n = NACE[CASCO[h]], cae = h === 'raya' ? 1.05 : 1, borde = n.map(([g, y]) => lon(g, y)), l = forma(n, cae);
    tela(l, pb, () => {
      mancha(vista === 'perfil' ? [[-60, -320], [-52, -200], [-20, -170], [-20, 0], [-140, 0], [-140, -320]] : [[62 - S * 10, -320], [58, -200], [70, 0], [140, 0], [140, -320]], pd, 0.7);
      const nudo: XY = h === 'coleta' || h === 'mono' ? pt([0, h === 'mono' ? -300 : -276, h === 'mono' ? -20 : -88]) : pt([h === 'raya' ? -42 : 0, -298, 0]);
      const luz = al(pl, 0.55), osc = al(tinta, 0.62);
      if (h === 'coleta' || h === 'mono') {
        const de: XY[] = vista === 'nuca' ? [[-94, -150], [-78, -92], [-44, -56], [0, -42], [44, -56], [78, -92], [94, -150]] : vista === 'perfil' ? [[4, -150], [22, -176], [52, -204], [78, -224], [-40, -90], [-58, -60]] : borde;
        de.forEach((b, i) => { const m: XY = [(b[0] + nudo[0]) / 2 + (b[0] - nudo[0]) * 0.16, (b[1] + nudo[1]) / 2 - 12]; raya([b, m, nudo], 2.8, osc); if (i % 2) raya([[b[0] * 0.93, b[1] - 14], [m[0] * 0.94, m[1] - 3], [(m[0] + nudo[0]) / 2, (m[1] + nudo[1]) / 2 - 4]], 7, luz); });
      } else if (h === 'raya') {
        if (vista === 'nuca') for (const a of [-70, -36, 0, 36, 70]) raya([[a * 0.3, -300], [a * 0.95, -200], [a * 0.8, -70]], 2.6, osc);
        else if (vista === 'perfil') { for (const k of [0, 1, 2, 3]) raya([[62 - k * 26, -286 - k * 5], [40 - k * 34, -230], [10 - k * 34, -180 + k * 22]], 2.8, osc); raya([[60, -262], [30, -248], [4, -216]], 9, luz); }
        else { for (const k of [0, 1, 2, 3]) raya([nudo, [nudo[0] + 34 + k * 22, -290 + k * 14], lon(8 + k * 22, -212 + k * 6)], 2.8, osc); for (const k of [0, 1]) raya([nudo, [nudo[0] - 26 - k * 8, -268 + k * 10], lon(-62 - k * 10, -206 + k * 34)], 2.6, osc); raya([[nudo[0] + 22, -282], [nudo[0] + 66, -270], [nudo[0] + 100, -232]], 11, luz); raya([[nudo[0] - 20, -272], [nudo[0] - 38, -240]], 8, luz); }
      } else {
        // raya en medio: el pelo baja hacia los lados
        const fr = vista === 'nuca' ? pt([0, -44, -97]) : lon(0, -250); if (vista !== 'perfil') raya([[nudo[0], -304], [(nudo[0] + fr[0]) / 2, -278], fr], 3.4, tinta);
        for (const s of vista === 'perfil' ? [-1] : [-1, 1]) for (const k of [0, 1, 2]) { const a: XY = vista === 'nuca' ? [s * 4, -270 + k * 60] : vista === 'perfil' ? [74 - k * 44, -274 - k * 10] : [nudo[0] + s * 3, -300 + k * 14], b: XY = vista === 'nuca' ? [s * 86, -190 + k * 50] : vista === 'perfil' ? [18 - k * 40, -168 + k * 24] : lon(s * (80 - k * 14), -138 - k * 36); raya([a, [(a[0] + b[0]) / 2 + s * 8, (a[1] + b[1]) / 2 - 14], b], 2.8, osc); if (k === 1) raya([[a[0] + s * 10, a[1] + 10], [(a[0] + b[0]) / 2 + s * 14, (a[1] + b[1]) / 2 - 6]], 9, luz); }
      }
    });
  };
  const goma = (a: XY, r: number, c1 = p.color) => { x.beginPath(); x.ellipse(a[0], a[1], r, r * 0.72, 0, 0, 7); x.fillStyle = c1; x.fill(); x.lineWidth = 4; x.strokeStyle = T(c1); x.stroke(); };
  const bolaPelo = (a: XY, r: number) => { const l = Array.from({ length: 25 }, (_, i): XY => { const f = (i / 24) * 2 * PI; return [a[0] + cos(f) * r * (1 + 0.03 * sin(f * 5)), a[1] + sin(f) * r * 0.92]; }); tela(l, pb, () => { mancha(l.map(([m, n]): XY => [m + r * 0.7, n + r * 0.35]), pd, 0.75); for (const k of [0.25, 0.55, 0.85]) { x.beginPath(); x.ellipse(a[0] - r * 0.1, a[1] + r * 0.1, r * k, r * k * 0.8, 0.5 + k, 0.4, 4.2); x.lineWidth = 2.8; x.strokeStyle = al(tinta, 0.7); x.stroke(); } x.beginPath(); x.arc(a[0], a[1], r * 0.72, 3.5, 4.5); x.lineWidth = 7; x.strokeStyle = al(pl, 0.6); x.stroke(); }); };
  const mechon = (eje: P3[], anchos: number[]) => {
    const e = curva(eje.map(pt), 8), n = e.length - 1, A: XY[] = [], B: XY[] = [];
    e.forEach((a, i) => { const m = e[max(0, i - 1)], o = e[min(n, i + 1)], dx = o[0] - m[0], dy = o[1] - m[1], d = Math.hypot(dx, dy) || 1, u = (i / n) * (anchos.length - 1), j = min(anchos.length - 2, Math.floor(u)), w = mezcla(anchos[j], anchos[j + 1], u - j) / 2; A.push([a[0] + (dy / d) * w, a[1] - (dx / d) * w]); B.push([a[0] - (dy / d) * w, a[1] + (dx / d) * w]); });
    tela([...A, ...B.reverse()], pb, () => { mancha([...A.map((a, i): XY => (a[0] > e[i][0] ? a : B[n - i])), ...[...e].reverse()], pd, 0.6); for (const k of [0.35, -0.3]) raya(e.map((a, i): XY => [a[0] + (A[i][0] - a[0]) * k, a[1] + (A[i][1] - a[1]) * k]).filter((_, i) => i % 5 === 0), 2.8, al(tinta, 0.65)); raya(e.map((a, i): XY => [a[0] - abs(A[i][0] - a[0]) * 0.5, a[1]]).filter((_, i) => i > n * 0.2 && i < n * 0.6 && i % 4 === 0), 7, al(pl, 0.6)); });
  };
  const coleta = () => { const y0 = tapado ? -150 : -276; mechon([[0, y0 + 6, -84], [14, y0 + 2, -132], [52 + vv * 6, y0 + 74, -164], [80 + vv * 14, -90, -160], [74 + vv * 26, 52, -136]], [26, 58, 82, 76, 8]); goma(pt([0, y0 - 4, -96]), 19); };
  const trenza = (s: number) => {
    const e = curva([[s * 101, -118, -18], [s * 112, -56, -2], [s * 108 + vv * 3, 28, 34], [s * 88 + vv * 8, 132, 62]].map((v) => pt(v as P3)), 14), n = e.length - 1, A: XY[] = [], B: XY[] = [], N: XY[] = [], paso = 8;
    e.forEach((a, i) => { const m = e[max(0, i - 1)], o = e[min(n, i + 1)], dx = o[0] - m[0], dy = o[1] - m[1], d = Math.hypot(dx, dy) || 1, g = mezcla(25, 17, i / n) * (0.45 + 0.55 * sua(0, 0.14, i / n)), w = (k: number) => g * (0.8 + 0.24 * abs(sin(((i + k) / paso) * PI))); N.push([dy / d, -dx / d]); A.push([a[0] + (dy / d) * w(0), a[1] - (dx / d) * w(0)]); B.push([a[0] - (dy / d) * w(paso / 2), a[1] + (dx / d) * w(paso / 2)]); });
    const f = e[n]; tela(curva([[f[0] - 9, f[1]], [f[0] - 15, f[1] + 24], [f[0] + vv * 4, f[1] + 46], [f[0] + 15, f[1] + 24], [f[0] + 9, f[1]]], 6), pb, undefined, 4.2);
    tela([...A, ...B.reverse()], pb, () => {
      mancha([...e.map((a): XY => [a[0] + 7, a[1]]), ...[...e].reverse().map((a): XY => [a[0] + 60, a[1]])], pd, 0.55);
      for (let i = 0; i + paso <= n; i += paso / 2) { const g = (i / (paso / 2)) % 2 ? 1 : -1, a = e[i], b = e[min(n, i + paso - 1)], m = N[i]; raya([[a[0] + m[0] * 27 * g, a[1] + m[1] * 27 * g], [(a[0] + b[0]) / 2 + m[0] * 9 * g, (a[1] + b[1]) / 2 + m[1] * 9 * g - 1], [b[0] - m[0] * 7 * g, b[1] - m[1] * 7 * g]], 3.6, tinta); if (g < 0) raya([[a[0] - 14, a[1] + 7], [a[0] - 6, a[1] + 13]], 5, al(pl, 0.6)); }
    });
    goma([f[0], f[1]], 14);
  };
  /** El pelo liso visto de lado: los mechones salen de la coronilla y caen. */
  const lacio = () => {
    const corto = h === 'melena', fleq = h !== 'largo', cor: XY = [-26, -311], on = corto ? 0 : 1, mece = ([a, y]: XY): XY => [a + vv * 5 * sua(-120, 90, y), y];
    const atras = curva((corto ? [cor, [-74, -298], [-116, -254], [-137, -194], [-147, -130], [-152, -70], [-138, -14]] : [cor, [-74, -298], [-116, -254], [-136, -196], [-150, -138], [-138, -76], [-158, -18], [-142, 42], [-160, 90]]) as XY[], 8).map(mece);
    const cara = curva((corto ? [cor, [22, -304], [52, -276], [62, -232], [48, -180], [36, -130], [34, -80], [36, -36], [28, 0]] : fleq ? [cor, [22, -304], [52, -276], [62, -232], [48, -180], [32, -132], [26, -78], [42, -20], [24, 36], [38, 84]] : [cor, [20, -309], [62, -288], [88, -250], [70, -214], [48, -176], [32, -132], [26, -78], [42, -20], [24, 36], [38, 84]]) as XY[], 8).map(mece);
    const en = (l: XY[], t: number): XY => { const u = max(0, min(1, t)) * (l.length - 1), i = min(l.length - 2, Math.floor(u)); return [mezcla(l[i][0], l[i + 1][0], u - i), mezcla(l[i][1], l[i + 1][1], u - i)]; };
    /** un punto del pelo: k de atrás (0) a la cara (1), t de la coronilla a la punta */
    const H = (k: number, t: number): XY => { const a = en(atras, t), b = en(cara, t), o = on * 9 * sin(t * 17 + k * 4) * sua(0.35, 0.7, t); return [mezcla(a[0], b[0], k) + (k > 0 && k < 1 ? o : 0), mezcla(a[1], b[1], k) + 12 * sin(k * PI) * t]; };
    // cada mechón baja en curva hasta su punta y vuelve a subir un poco
    const puntas: XY[] = [], bez = (a: XY, b: XY, c1: XY) => { for (let i = 0; i < 7; i++) { const t = i / 7, u = 1 - t; puntas.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c1[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c1[1]]); } };
    const cortes = corto ? [0, 0.2, 0.52, 0.8, 1] : [0, 0.24, 0.42, 0.74, 1], sube = corto ? 7 : 26;
    for (let i = 0; i < 4; i++) { const a = H(cortes[i], 1), z = H(cortes[i + 1], 1), w = z[0] - a[0], t: XY = [a[0] + w * (corto ? 0.8 : [0.2, 0.62, 0.3, 0.7][i]), a[1] + (corto ? 13 : 22 - i * 3)], a2: XY = i ? [a[0], a[1] - sube] : a, z2: XY = i < 3 ? [z[0], z[1] - sube] : z; bez(a2, [a2[0] + w * (corto ? 0.12 : 0.06), mezcla(a2[1], t[1], 0.72)], t); bez(t, [z2[0] - w * 0.16, mezcla(z2[1], t[1], 0.62)], z2); }
    const hilo = (k: number, a: number, b: number, k2 = k) => Array.from({ length: 9 }, (_, i): XY => H(mezcla(k, k2, i / 8), mezcla(a, b, i / 8)));
    tela([...atras, ...puntas, ...[...cara].reverse()], pb, () => {
      // las puntas y la parte de atrás, más oscuras, en forma de mechones
      for (const [k, w, a] of [[0, 0.1, 0.3], [0.17, 0.09, 0.58], [0.36, 0.1, 0.5], [0.55, 0.09, 0.62], [0.74, 0.1, 0.54], [0.93, 0.07, 0.46]]) mancha([...hilo(k, a, 1.1, k - w), ...hilo(k, a, 1.1, k + w).reverse()], pd, 0.75);
      for (const [k, a, b] of [[0.12, 0.1, 0.62], [0.3, 0.04, 0.44], [0.46, 0.4, 0.95], [0.64, 0.05, 0.5], [0.84, 0.3, 0.92], [0.26, 0.62, 0.98]]) raya(hilo(k, a, b, k + 0.03), 3.2, al(tinta, 0.75));
      for (const [k, a, b] of [[0.2, 0.24, 0.36], [0.27, 0.21, 0.4], [0.35, 0.24, 0.35], [0.5, 0.22, 0.37], [0.57, 0.25, 0.34], [0.73, 0.24, 0.35], [0.4, 0.58, 0.76], [0.68, 0.6, 0.76]]) raya(hilo(k, a, b), 9, al(pl, 0.6));
      mancha([...cara.slice(Math.round(cara.length * 0.45)), ...cara.slice(Math.round(cara.length * 0.45)).map(([a, b]): XY => [a - 9, b]).reverse()], pd, 0.55);
    });
    if (fleq) tela([...curva([cor, [22, -309], [68, -288], [100, -246], [110, -206], [107, -184]], 8), ...curva([[107, -184], [98, -178], [90, -176]], 5), ...curva([[91, -186], [80, -176], [66, -170]], 5), ...curva([[68, -182], [58, -166], [40, -142], [38, -180], [30, -230], [4, -286], cor], 7)], pb, () => {
      for (const l of [[[-10, -304], [48, -272], [78, -226], [84, -188]], [[-14, -300], [32, -262], [56, -218], [62, -182]], [[8, -306], [70, -276], [96, -236], [100, -196]]] as XY[][]) raya(l, 3, al(tinta, 0.7));
      for (const l of [[[52, -258], [64, -242], [72, -222]], [[68, -262], [82, -244], [90, -224]], [[34, -250], [44, -234], [50, -216]]] as XY[][]) raya(l, 8, al(pl, 0.6));
      mancha([[30, -176], [70, -190], [116, -200], [116, -150], [30, -130]], pd, 0.4);
    });
    else raya([[-10, -309], [30, -300], [66, -276], [82, -250]], 3, al(tinta, 0.6));
  };
  const cresta = () => {
    if (tapado) return;
    if (vista === 'perfil') { const l: XY[] = [[74, -238]]; for (let i = 0; i <= 9; i++) { const f = (24 + i * 17) * rad, r = i % 1 === 0 ? 170 - i * 4 : 150; l.push([-14 + cos(f - 0.11) * (r - 34), -196 - sin(f - 0.11) * (r - 34) * 0.96], [-14 + cos(f) * r + 10, -196 - sin(f) * r * 0.96]); } l.push([-112, -168]); tela([...l, ...curva(PERFIL.slice(1, 6).map(([a, y]): XY => [a * 0.93 + 3, y * 0.95]), 6).reverse()], pb, () => { for (let i = 0; i < 9; i++) { const f = (30 + i * 16) * rad; raya([[-14 + cos(f) * 92, -196 - sin(f) * 94], [-14 + cos(f) * 126, -196 - sin(f) * 122]], 3, al(tinta, 0.7)); raya([[-14 + cos(f + 0.1) * 104, -196 - sin(f + 0.1) * 104], [-14 + cos(f + 0.1) * 128, -196 - sin(f + 0.1) * 126]], 6, al(pl, 0.5)); } }); return; }
    const d = S * 60, z: XY[] = vista === 'nuca' ? [[-26, -120], [-34, -200], [-38, -276]] : [[-24 + d, -226], [-38 + d * 0.9, -262], [-40 + d * 0.6, -300]];
    const t = vista === 'nuca' ? -d * 0.2 : d * 0.2, r = z.map(([a, y]): XY => [vista === 'nuca' ? -a : 2 * d * (y > -240 ? 1 : y > -280 ? 0.9 : 0.6) - a, y]).reverse();
    tela([...z, [-42 + t, -330], [-24 + t, -322], [-16 + t + vv * 2, -366], [0 + t, -336], [14 + t + vv * 3, -374], [22 + t, -326], [40 + t, -340], ...r, ...(vista === 'nuca' ? [[0, -96] as XY] : [[d + 8, -212] as XY, [d - 6, -230] as XY])], pb, () => { mancha([[t + 14, -380], [d + 10, vista === 'nuca' ? -80 : -200], [140, vista === 'nuca' ? -80 : -200], [140, -380]], pd, 0.7); for (const a of [-20, 0, 18]) raya([[a * 0.8 + (vista === 'nuca' ? 0 : d), vista === 'nuca' ? -150 : -236], [a + t, -290], [a * 1.1 + t, -334]], 3, al(tinta, 0.7)); raya([[-26 + t, -262], [-26 + t, -306]], 7, al(pl, 0.6)); });
  };
  const PANO = p.colorGorro, tela2 = (l: XY[], f: () => void) => tela(l, PANO, f);
  const cuerpoPano: XY[] = [[-66, 116], [-112, 76], [-98, 10], [-110, -80], [-118, -186], [-94, -266], [-48, -306], [0, -315], [48, -306], [94, -266], [118, -186], [110, -80], [98, 10], [112, 76], [66, 116], [0, 128], [-66, 116]];

  /** Lo que va detrás del cuerpo (o detrás de la cabeza). */
  const detras = () => {
    x.save();
    if (vista === 'nuca') { if (h === 'trenzas') for (const s of [-1, 1]) trenza(s); x.restore(); return; }
    const pz = PIEZA[h], f = FOTOS[pz];
    if (vista === 'frente') {
      const g = 4 * q.g + S * 34;
      if (h === 'panuelo') tela(curva(cuerpoPano, 7), sombra(PANO));
      if (h === 'afro' || h === 'rizado') bolas(false);
      if (h === 'coleta') coleta();
      if (!tapado && h === 'mono') { bolaPelo(pt([0, -330, -30]), 44); }
      if (!tapado && h === 'monitos') for (const s of [-1, 1]) bolaPelo(pt([s * 78, -292, -14]), 38);
      recorta();
      if (h === 'flequillo') foto('largo_t', x, -72, 1.16, 1.2, -S * 20);
      if (h === 'tupe') foto('tupe_t', x, f[3], f[4], f[5], -9 * q.g - S * 40);
      else if (h === 'rizos' && tapado) { x.restore(); x.save(); foto('rizos_t', x, -108, 1.2, 0.96); }
      else if (pz) foto(pz + '_e', x, f[0], f[1], f[2], g);
    }
    if (vista === 'perfil') { if (h === 'coleta') coleta(); if (h === 'afro' || h === 'rizado') bolas(false); if (h === 'trenzas') trenza(1); if (!tapado && h === 'monitos') bolaPelo(pt([78, -292, -14]), 36); if (!tapado && h === 'mono') bolaPelo(pt([0, -318, -52]), 44); }
    x.restore();
  };

  /** Lo que va por delante de la cara. */
  const delante = () => {
    x.save();
    const pz = PIEZA[h], f = FOTOS[pz];
    if (h === 'panuelo') {
      if (vista === 'nuca') tela2(curva(cuerpoPano, 7), () => { mancha([[50, -330], [60, 140], [150, 140], [150, -330]], sombra(PANO), 0.75); raya([[-70, -40], [0, -10], [76, -50]], 3.4, al(T(PANO), 0.6)); raya([[-40, 20], [6, 50], [60, 20]], 3.4, al(T(PANO), 0.5)); });
      else if (vista === 'perfil') tela2([...curva([[92, -214], [72, -276], [20, -310], [-42, -308], [-100, -264], [-124, -186], [-112, -90], [-98, 0], [-116, 80], [-60, 122], [40, 124], [92, 76], [64, 24], [84, 4]], 7), ...curva([[84, 4], [48, -10], [26, -56], [30, -130], [54, -192], [92, -214]], 7)], () => { mancha([[-60, -330], [-50, 140], [-160, 140], [-160, -330]], sombra(PANO), 0.75); raya([[30, -40], [-20, -20], [-80, -60]], 3.4, al(T(PANO), 0.6)); raya([[56, 30], [0, 40], [-80, 10]], 3.4, al(T(PANO), 0.6)); raya([[40, -240], [0, -200], [-10, -120]], 3, al(T(PANO), 0.45)); });
      else {
        const d = S * 40, op = curva([[d, -222], [d + 56, -206], [d * 0.8 + 86, -150], [d * 0.7 + 82, -84], [d * 0.8 + 50, -22], [d, 4], [d * 0.8 - 50, -22], [d * 0.7 - 82, -84], [d * 0.8 - 86, -150], [d - 56, -206], [d, -222]], 7), fu = curva(cuerpoPano, 7);
        const dos = () => { x.beginPath(); for (const l of [fu, op]) { l.forEach((a, i) => (i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]))); x.closePath(); } };
        dos(); x.fillStyle = PANO; x.fill('evenodd'); x.save(); dos(); x.clip('evenodd'); mancha([[70, -330], [84, -150], [40, 0], [40, 140], [150, 140], [150, -330]], sombra(PANO), 0.75); const o = al(T(PANO), 0.6); raya([[-88, -10], [-20, 34], [60, 10], [96, -30]], 3.4, o); raya([[-90, 40], [-10, 76], [70, 56]], 3.4, o); raya([[d - 40, -218], [-50, -268], [-30, -300]], 3, o); raya([[d + 44, -216], [66, -262], [52, -294]], 3, o); x.restore();
        x.lineWidth = 4.6; x.strokeStyle = T(PANO); camino(fu); x.stroke(); camino(op); x.stroke();
      }
      x.restore(); return;
    }
    if (pz && vista === 'frente') {
      const bajo = tapado && h === 'rizos'; if (bajo) { x.beginPath(); x.ellipse(q.g * 2, -108, 154, 124, 0, 0, 7); x.clip(); } else recorta();
      const g = 4 * q.g + S * 34;
      if (h === 'tupe') foto('tupe_d', x, f[0], f[1], f[2], g);
      else aparte(x, (y) => { foto(pz + '_d', y, bajo ? -108 : f[0], f[1], f[2], g); c.sinCara(y); }); // de la oreja para abajo, por detrás de la cara
    } else if (pz) {
      recorta();
      const bajo = tapado && h === 'rizos', cy = bajo ? -112 : f[3];
      if (vista === 'nuca') { if (h === 'flequillo') foto('largo_t', x, -66, 1.2, 1.22); else foto(pz + '_t', x, cy, f[4], f[5] * (bajo ? 0.85 : 1)); }
      else if (h === 'melena' || h === 'largo' || h === 'flequillo') lacio();
      else {
        const l: XY[] = curva(h === 'tupe' ? [[96, -232], [72, -224], [50, -200], [38, -166], [32, -120], [16, -122], [8, -156], [-14, -164], [-32, -150], [-38, -104], [-56, -62], [-90, -30]] : [[118, -214], [104, -200], [90, -208], [76, -194], [62, -198], [56, -178], [44, -172], [46, -152], [34, -140], [38, -120], [26, -106], [30, -86], [18, -70], [18, -50], [2, -36], [2, -14], [-14, 0], [-12, 60]], 8);
        aparte(x, (y) => {
          foto(pz + '_t', y, h === 'tupe' ? -196 : cy, f[4] * (h === 'tupe' ? 1.02 : 0.92), f[5] * (bajo ? 0.85 : 1), h === 'tupe' ? -14 : -24);
          const t = lapiz(y); y.globalCompositeOperation = 'destination-out'; t.camino([...l, [l[l.length - 1][0], 400], [400, 400], [400, l[0][1]]]); y.fillStyle = '#000'; y.fill();
          y.globalCompositeOperation = 'source-atop'; t.camino(l, false); y.lineWidth = 26; y.strokeStyle = al(pd, 0.45); y.stroke(); y.lineWidth = 7; y.strokeStyle = tinta; y.stroke();
          y.globalCompositeOperation = 'source-over';
        });
        if (h === 'tupe' && !tapado) mata(curva([[92, -226], [112, -262], [96, -300], [58, -322], [10, -318], [-20, -300], [30, -276], [62, -240], [92, -226]], 7)), raya([[96, -262], [66, -296], [20, -300]], 3, al(tinta, 0.7)), raya([[88, -280], [62, -304]], 8, al(pl, 0.6));
      }
    }
    if (h === 'afro' || h === 'rizado') bolas(true);
    if (h === 'trenzas' && vista !== 'nuca') for (const s of vista === 'perfil' ? [-1] : [-1, 1]) trenza(s);
    if (CASCO[h]) { x.save(); recorta(); casco(); x.restore(); }
    if (h === 'cresta') cresta();
    if (vista === 'perfil' && !tapado && h === 'monitos') bolaPelo(pt([-78, -290, -14]), 40);
    if (vista === 'nuca') { if (h === 'coleta') coleta(); if (!tapado && h === 'mono') bolaPelo(pt([0, -318, -30]), 46); if (!tapado && h === 'monitos') for (const s of [-1, 1]) bolaPelo(pt([s * 78, -290, -14]), 40); }
    x.restore();
  };
  return { detras, delante };
}

/** Gorros, diademas y cascos. */
export function gorro(c: Cabeza) {
  const { p, q, x, vista, th } = c, { camino, raya, tela, mancha } = lapiz(x), S = sin(th), C = cos(th), co = p.colorGorro, h = p.pelo;
  if (p.gorro === 'no') return;
  const liso = h === 'calvo' || h === 'rapado' || h === 'cresta' || !!CASCO[h] || h === 'rizado', a = h === 'rizos' ? 1.24 : h === 'afro' ? (tapa(p) ? 1.2 : 1.42) : h === 'panuelo' ? 1.08 : liso ? 0.95 : h === 'tupe' ? 1.02 : 1.12, d = vista === 'perfil' ? -8 : q.g * 5 + S * 12, U = (l: XY[]) => l.map(([m, n]): XY => [m * a + d, n]);
  if (p.gorro === 'lana') {
    const w = 118 * a;
    x.beginPath(); x.arc(d - q.vaiven * 6, -352, 27, 0, 7); x.fillStyle = p.color2; x.fill(); x.lineWidth = 4.4; x.strokeStyle = T(p.color2); x.stroke();
    tela(U(curva([[-114, -222], [-112, -268], [-72, -320], [0, -338], [72, -320], [112, -268], [114, -222]], 8)), co, () => { mancha(U([[50, -345], [70, -200], [130, -200], [130, -345]]), sombra(co), 0.7); for (const m of [-0.62, -0.22, 0.22, 0.62]) raya([[d + m * 60, -330], [d + m * w * 0.95, -280], [d + m * w * 1.02, -212]], 2.4, al(T(co), 0.5)); });
    tela(U(curva([[-119, -196], [-118, -236], [-60, -246], [0, -249], [60, -246], [118, -236], [119, -196], [60, -207], [0, -211], [-60, -207], [-119, -196]], 6)), mz(co, '#FFFFFF', 0.1), () => { for (let m = -5; m <= 5; m++) raya([[d + m * 21 * a, -252], [d + m * 21.4 * a, -196]], 2.4, al(T(co), 0.5)); });
  }
  if (p.gorro === 'gorra') {
    const vis = () => { if (vista === 'perfil') { tela(curva([[d + 70 * a, -226], [d + 116 * a, -222], [d + 176 * a, -206], [d + 198 * a, -192], [d + 176 * a, -188], [d + 120 * a, -196], [d + 60 * a, -204], [d + 70 * a, -226]], 6), mz(co, '#2A1B3A', 0.14), () => mancha([[d + 50 * a, -202], [d + 210 * a, -198], [d + 210 * a, -170], [d + 50 * a, -170]], sombra(co))); return; } const A: XY[] = [], B: XY[] = []; for (let g = -62; g <= 62; g += 4) { const f = g * rad, s = sin(f + th), z = cos(f + th), r = 104 + 78 * sua(0, 0.4, cos((g / 62) * (PI / 2))); A.push([d + s * 106 * a, -216 + z * 8]); B.push([d + s * r * a, -212 + z * r * 0.24]); } tela([...A, ...B.reverse()], mz(co, '#2A1B3A', 0.14), () => { x.globalAlpha = 0.6; camino(B.map(([m, n]): XY => [m, n - 6]), false); x.lineWidth = 2.4; x.strokeStyle = T(co); x.stroke(); x.globalAlpha = 1; }); };
    if (vista === 'nuca') vis();
    tela(U([...curva([[-112, -212], [-112, -262], [-76, -314], [0, -332], [76, -314], [112, -262], [112, -212]], 8), ...curva([[112, -212], [0, -202], [-112, -212]], 8)]), co, () => { mancha(U([[50, -345], [66, -190], [130, -190], [130, -345]]), sombra(co), 0.7); for (const g of [-60, 0, 60, 120, 180, 240]) if (cos(g * rad + th) > 0) { const s = sin(g * rad + th) * 112 * a; raya([[d, -331], [d + s * 0.72, -296], [d + s, -206]], 2.6, al(T(co), 0.55)); } if (vista === 'nuca') { x.beginPath(); x.ellipse(d, -206, 34, 30, 0, 0, 7); x.fillStyle = c.pd; x.fill(); x.lineWidth = 4; x.strokeStyle = T(co); x.stroke(); } else { const s = d + S * 104 * a; x.beginPath(); x.ellipse(s - (vista === 'perfil' ? 14 : 0), -262, vista === 'perfil' ? 8 : 24, 22, 0, 0, 7); x.fillStyle = p.color2; x.fill(); x.lineWidth = 3; x.strokeStyle = T(p.color2); x.stroke(); } });
    x.beginPath(); x.ellipse(d, -333, 9, 6, 0, 0, 7); x.fillStyle = co; x.fill(); x.lineWidth = 3.6; x.strokeStyle = T(co); x.stroke();
    if (vista !== 'nuca') vis();
  }
  if (p.gorro === 'sombrero') {
    const el = (rx: number, ry: number, cy: number) => Array.from({ length: 41 }, (_, i): XY => { const f = (i / 40) * 2 * PI; return [d + cos(f) * rx * a, cy + sin(f) * ry - abs(cos(f)) ** 3 * 8]; }), trama = () => { for (let i = -9; i <= 9; i++) raya([[d + i * 24, -360], [d + i * 26 + 10, -270], [d + i * 24, -180]], 1.8, al(T(co), 0.32)); };
    tela(el(198, 36, -222), co, () => { trama(); mancha(el(130, 17, -226), sombra(co), 0.7); mancha([[d + 110 * a, -280], [d + 70 * a, -180], [d + 230 * a, -180], [d + 230 * a, -280]], sombra(co), 0.5); });
    tela(U([...curva([[-98, -226], [-98, -280], [-72, -328], [0, -342], [72, -328], [98, -280], [98, -226]], 8), ...curva([[98, -226], [0, -212], [-98, -226]], 8)]), co, () => { trama(); mancha(U([[44, -350], [58, -190], [130, -190], [130, -350]]), sombra(co), 0.6); mancha(U([...curva([[-110, -256], [0, -240], [110, -256]], 8), ...curva([[110, -222], [0, -206], [-110, -222]], 8)]), p.color2); x.lineWidth = 3; x.strokeStyle = T(p.color2); camino(U(curva([[-110, -256], [0, -240], [110, -256]], 8)), false); x.stroke(); });
  }
  // las que cruzan de oreja a oreja
  const arco = (r: number, y0: number, alto: number, z: number) => Array.from({ length: 25 }, (_, i): XY => { const f = PI * (i / 24); return [-cos(f) * r * a * C + z * S * a + (vista === 'perfil' ? -6 : d * 0.4), y0 - sin(f) * alto * (h === 'afro' ? 1.12 : h === 'rizos' ? 1.1 : liso ? 0.97 : 1.03)]; });
  const banda = (l: XY[], w: number, k: string) => { camino(l, false); x.lineWidth = w; x.strokeStyle = T(k); x.stroke(); x.lineWidth = w - 7; x.strokeStyle = k; x.stroke(); };
  if (p.gorro === 'diadema') { const l = arco(103, -168, 128, 34); banda(l, 22, co); if (vista !== 'nuca') raya(l.slice(5, 11), 4, al('#FFFFFF', 0.45)); }
  if (p.gorro === 'cascos') {
    banda(arco(108, -140, 176, 0), 23, co);
    const copa = (cx: number, w: number) => { x.beginPath(); x.ellipse(cx, -122, w, 40, 0, 0, 7); x.fillStyle = mz(co, '#1C1218', 0.55); x.fill(); x.lineWidth = 4.4; x.strokeStyle = T(co); x.stroke(); x.beginPath(); x.ellipse(cx + (w > 30 ? 0 : cx > 0 ? 7 : -7), -122, w * 0.72, 31, 0, 0, 7); x.fillStyle = co; x.fill(); x.stroke(); x.beginPath(); x.arc(cx + (w > 30 ? 0 : cx > 0 ? 7 : -7), -122, w > 30 ? 9 : 4, 0, 7); x.fillStyle = p.color2; x.fill(); };
    if (vista === 'perfil') copa(-10, 38); else for (const s of [-1, 1]) if (s * S < 0.25 || vista === 'nuca') copa(s * 111 * a * C * (vista === 'nuca' ? -1 : 1) + d * 0.4, 20 + abs(S) * 16);
  }
  if (p.gorro === 'lazo') {
    const s = vista === 'nuca' ? -1 : 1, z = 62 * a, bx = vista === 'perfil' ? 16 : s * z * abs(C) + 40 * S, by = h === 'afro' ? -330 : -288;
    x.save(); x.translate(bx, by); x.rotate(vista === 'perfil' ? -0.1 : s * 0.42); x.scale(1.15, 1.15);
    for (const g of [-1, 1]) { tela(curva([[g * 4, 8], [g * 16, 30], [g * 30 + q.vaiven * 3, 42], [g * 32, 22], [g * 8, 2]], 5), mz(co, '#2A1B3A', 0.1), undefined, 3.8); tela(curva([[g * 6, -9], [g * 34, -30], [g * 52, -20], [g * 54, 8], [g * 40, 22], [g * 6, 9]], 7), co, () => { mancha([[g * 4, -2], [g * 34, 6], [g * 50, 26], [g * 4, 20]], sombra(co), 0.75); raya([[g * 10, 0], [g * 24, -6], [g * 34, -12]], 2.8, al(T(co), 0.7)); }, 4.2); }
    tela(curva([[-11, -11], [11, -11], [13, 0], [11, 11], [-11, 11], [-13, 0], [-11, -11]], 4), mz(co, '#FFFFFF', 0.12), undefined, 4); x.restore();
  }
}
