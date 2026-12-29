// El personaje con acabado de película de animación: línea fina de grosor
// variable, sombras suaves y pelo por mechones. Se pinta en un canvas. Cada
// punto de la cabeza está en 3D (x, y, z), así que al girarla todo se mueve
// con su profundidad.

type P = readonly number[]; // x, y[, z]
type XY = [number, number];

export type Peinado2 = 'bob' | 'largo' | 'rizos' | 'tupe' | 'corto' | 'canas' | 'mono' | 'panuelo';
export type Ropa2 = 'camiseta' | 'camisa' | 'sudadera' | 'chaqueta' | 'rebeca' | 'tirantes';
export type Retrato2 = {
  piel: string; pelo: string; peinado: Peinado2; iris: string;
  cara: 'fina' | 'redonda' | 'ancha'; nariz: 'fina' | 'boton' | 'grande'; labios: string | null;
  cejas: number; pestanas: boolean; barba?: 'no' | 'corta' | 'barba' | 'bigote'; pecas?: boolean; edad?: number;
  ropa: Ropa2; color: string; color2: string; gafas?: string | null; pendientes?: string | null; fondo: string;
};
export type Gesto2 = {
  g: number; v: number; inclina: number; parpado: number; mirarX: number; mirarY: number;
  cejas: number; sonrisa: number; abrir: number; respira: number; vaiven: number;
};
export const CALMA: Gesto2 = { g: 0.3, v: 0, inclina: 0, parpado: 0, mirarX: 0, mirarY: 0, cejas: 0, sonrisa: 0.6, abrir: 0, respira: 0, vaiven: 0 };

const { sin, cos, PI, abs, max, min, sqrt, hypot } = Math;
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mz = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(max(0, min(255, v + (y[i] - v) * k))).toString(16).padStart(2, '0')).join(''); };
const al = (c: string, a: number) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
const clara = (c: string) => { const [r, g, b] = hex(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const sua = (a: number, b: number, x: number) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const azar = (s: number) => { const x = sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/** Curva suave que pasa por los puntos. */
function curva(p: readonly P[], n = 10): number[][] {
  const o: number[][] = [], d = p[0].length;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], e = p[min(p.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t, q: number[] = [];
      for (let j = 0; j < d; j++) q.push(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t3));
      o.push(q);
    }
  }
  o.push([...p[p.length - 1]]);
  return o;
}
const cerrada = (p: readonly P[], n = 8) => { const l = p.length, q = curva([p[l - 1], ...p, p[0], p[1]], n); return q.slice(n, n * (l + 1)); };

export function pintarRetrato(x: CanvasRenderingContext2D, p: Retrato2, q: Gesto2, W = 500, H = 560) {
  const hombre = p.cara === 'ancha', th = q.g * 0.6, ph = q.v * 0.22, C = cos(th), S = sin(th);
  const Z = (a: number) => 94 * sqrt(max(0.02, 1 - (a / 116) ** 2));
  /** de la cabeza (en 3D) al dibujo; sin z, pegado a la cara */
  const pr = (a: P): XY => { const z = a.length > 2 ? a[2] : Z(a[0]); const y = a[1] < -30 ? -30 + (a[1] + 30) * 0.8 : a[1]; return [a[0] * 1.09 * C + z * S, y + z * sin(ph)]; };
  const PR = (l: readonly P[]) => l.map(pr);
  const e = W / 500;
  x.save();
  x.setTransform(e, 0, 0, e, 0, 0);
  x.clearRect(0, 0, 500, 560);
  x.lineJoin = x.lineCap = 'round';

  const TINTA = mz(mz(p.piel, '#2A1512', 0.82), '#1A1214', 0.35), tp = clara(p.pelo) < 0.25 ? '#120D0F' : mz(p.pelo, '#1E100C', 0.78);
  const camino = (l: readonly P[], cierra = true) => { x.beginPath(); l.forEach((a, i) => (i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]))); if (cierra) x.closePath(); };
  const llena = (l: readonly P[], c: string | CanvasGradient) => { camino(l); x.fillStyle = c; x.fill(); };
  /** trazo de tinta: fino en las puntas, más grueso en medio */
  const tinta = (l: readonly P[], w: number, c = TINTA, a0 = 0.15, a1 = 0.15) => {
    const n = l.length;
    if (n < 2) return;
    const A: XY[] = [], B: XY[] = [];
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), m = l[max(0, i - 1)], o = l[min(n - 1, i + 1)], dx = o[0] - m[0], dy = o[1] - m[1], d = hypot(dx, dy) || 1;
      const k = (w / 2) * (a0 + (1 - a0) * sua(0, 0.35, u)) * (a1 + (1 - a1) * sua(1, 0.65, u));
      A.push([l[i][0] - (dy / d) * k, l[i][1] + (dx / d) * k]);
      B.push([l[i][0] + (dy / d) * k, l[i][1] - (dx / d) * k]);
    }
    llena([...A, ...B.reverse()], c);
  };
  /** mancha difuminada (sombra, colorete, luz) */
  const mancha = (cx: number, cy: number, rx: number, ry: number, c: string, a: number, ang = 0) => {
    x.save(); x.translate(cx, cy); x.rotate(ang); x.scale(rx, ry);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, al(c, a)); g.addColorStop(0.45, al(c, a * 0.62)); g.addColorStop(1, al(c, 0));
    x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
  };
  const vert = (y0: number, y1: number, ...s: [number, string][]) => { const g = x.createLinearGradient(0, y0, 0, y1); s.forEach(([o, c]) => g.addColorStop(o, c)); return g; };

  // ───────── Pelo ─────────
  const osc = clara(p.pelo) < 0.3, hL = mz(p.pelo, osc ? '#B9A7A6' : '#FFF3D2', osc ? 0.2 : 0.36), hD = mz(p.pelo, '#160B10', 0.42);
  type Op = { n?: number; onda?: number; frec?: number; desfase?: number; punta?: number; tono?: number; s?: number; afila?: number; raya?: number; borde?: number };
  /** Una masa de pelo entre varias guías: se reparte en mechones que las siguen. */
  const cortina = (guias: readonly (readonly P[])[], o: Op = {}) => {
    const { n = 6, onda = 0, frec = 2, desfase = 0.5, punta = 0.12, tono = 0, s = 1, afila = 0.17, raya = 2, borde = 1 } = o, M = 40;
    const G = guias.map((g) => {
      const c = curva(g, 14).map((a) => { const b = pr(a), k = max(0, a[1] - 40) / 200; return [b[0] + q.vaiven * 16 * k * k, b[1]]; });
      // repartida por igual a lo largo
      const L = [0]; for (let i = 1; i < c.length; i++) L.push(L[i - 1] + hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
      let j = 0;
      return Array.from({ length: M + 1 }, (_, i) => { const d = (L[L.length - 1] * i) / M; while (j < c.length - 2 && L[j + 1] < d) j++; const k = (d - L[j]) / (L[j + 1] - L[j] || 1); return [c[j][0] + (c[j + 1][0] - c[j][0]) * k, c[j][1] + (c[j + 1][1] - c[j][1]) * k]; });
    });
    const en = (t: number, u: number, fase: number): XY => {
      const f = max(0, min(1, t)) * (G.length - 1), i = min(G.length - 2, Math.floor(f)), k = f - i, m = u * M, a = min(M - 1, Math.floor(m)), b = m - a;
      const P1 = (g: number[][]) => [g[a][0] + (g[a + 1][0] - g[a][0]) * b, g[a][1] + (g[a + 1][1] - g[a][1]) * b];
      const B = P1(G[i]), E = P1(G[i + 1]), A = i ? P1(G[i - 1]) : [2 * B[0] - E[0], 2 * B[1] - E[1]], D = i + 2 < G.length ? P1(G[i + 2]) : [2 * E[0] - B[0], 2 * E[1] - B[1]];
      const cr = (j: number) => 0.5 * (2 * B[j] + (E[j] - A[j]) * k + (2 * A[j] - 5 * B[j] + 4 * E[j] - D[j]) * k * k + (3 * B[j] - A[j] - 3 * E[j] + D[j]) * k * k * k), X = cr(0), Y = cr(1);
      if (!onda) return [X, Y];
      const g = G[i], dx = g[a + 1][0] - g[a][0], dy = g[a + 1][1] - g[a][1], d = hypot(dx, dy) || 1, w = onda * sua(0.1, 0.45, u) * sin(2 * PI * frec * u + fase);
      return [X - (dy / d) * w, Y + (dx / d) * w];
    };
    const NP = onda && frec > 2.5 ? 72 : 36, paso = Array.from({ length: NP + 1 }, (_, i) => i / NP);
    // de fondo, la masa entera en oscuro para que no queden huecos
    llena([...paso.map((u) => en(0, u * (0.88 - punta), 0)), ...paso.map((t) => en(t, 0.88 - punta, t * n * desfase)), ...paso.map((u) => en(1, (1 - u) * (0.88 - punta), n * desfase)), ...paso.map((t) => en(1 - t, 0, 0))], mz(hD, '#000000', 0.1));
    const orden = Array.from({ length: n }, (_, i) => i).sort((a, b) => azar(a + s * 7) - azar(b + s * 7));
    for (const i of orden) {
      const a = i / n - 0.35 / n, b = (i + 1) / n + 0.35 / n, r = azar(i * 3.1 + s), fin = 1 - punta * r, fase = i * desfase * 2 + s;
      const lado = (t: number, m: number) => paso.map((u) => en(t + (m - t) * sua(1 - afila, 1.03, u) * 0.96, u * fin, fase));
      const m = (a + b) / 2 + (r - 0.5) * 0.3 / n, I = lado(a, m), D = lado(b, m), t = tono + (r - 0.5) * 0.24;
      const v = (c: string) => (t > 0 ? mz(c, hL, min(1, t)) : mz(c, hD, min(1, -t)));
      llena([...I, ...[...D].reverse()], vert(-215, 300, [0, v(p.pelo)], [0.14, v(mz(p.pelo, hL, 0.75))], [0.3, v(p.pelo)], [0.55, v(mz(p.pelo, hD, 0.45))], [0.74, v(mz(p.pelo, hL, 0.4))], [1, v(mz(p.pelo, hD, 0.5))]));
      for (let k = 1; k <= raya; k++) {
        const tt = a + ((b - a) * k) / (raya + 1), u0 = 0.04 + 0.3 * azar(i * 7 + k), u1 = 0.7 + 0.28 * azar(i * 5 + k * 3);
        const c = paso.filter((u) => u >= u0 && u <= u1).map((u) => en(tt + (m - tt) * sua(1 - afila, 1, u) * 0.96, u * fin, fase));
        tinta(c, 1.5, k % 2 ? al(hL, osc ? 0.4 : 0.55) : al(hD, 0.55), 0.05, 0.05);
      }
      tinta(I, 1.7 * borde, al(tp, 0.7), 0.1, 0.25); tinta(D, 1.7 * borde, al(tp, 0.7), 0.1, 0.25);
    }
    // el contorno, un poco más firme
    if (borde) { tinta(paso.map((u) => en(0, u * (1 - punta * 0.5), s)), 3 * borde, tp, 0.4, 0.2); tinta(paso.map((u) => en(1, u * (1 - punta * 0.5), (n - 1) * desfase * 2 + s)), 3 * borde, tp, 0.4, 0.2); }
  };
  const suelto = (l: readonly P[], w = 1.3) => tinta(PR(curva(l, 8)), w, al(tp, 0.8), 0.1, 0.02);
  const esp = (l: readonly P[]) => l.map((a) => [-a[0], a[1], a[2] ?? 0]);

  // ───────── Medidas de la cara ─────────
  const A = p.edad ?? 0;
  const K = p.cara === 'fina' ? { t: 97, c: 95, j: 64, ch: 20, by: 160, cu: 42 } : p.cara === 'redonda' ? { t: 99, c: 102, j: 74, ch: 25, by: 156, cu: 43 } : { t: 98, c: 97, j: 83, ch: 38, by: 174, cu: 62 };
  const abre = q.abrir * 9;
  const mitad: P[] = [[K.t - 8, -100, 10], [K.t, -52, 4], [K.t, 0, 2], [K.c, 56, 8], [K.j + 15, 96 + abre * 0.4, 24], [K.j - 5, K.by - 33 + abre * 0.7, 44], [K.ch + 4, K.by - 7 + abre, 62], [0, K.by + abre, 68]];
  const cont = PR([[0, -190, 0], [62, -172, 0], ...mitad, ...esp(mitad.slice(0, -1)).reverse(), [-62, -172, 0]]);
  const rostro = cerrada(cont, 8);
  const giro = () => { x.translate(250, 262 - q.respira * 2.5); x.translate(0, 170); x.rotate((q.inclina * PI) / 180); x.translate(0, -170); };

  // fondo: una pastilla de color, propia de cada uno
  x.fillStyle = p.fondo;
  x.beginPath(); x.moveTo(20, 560); x.lineTo(20, 270); x.arc(250, 270, 230, PI, 0); x.lineTo(480, 560); x.closePath(); x.fill();
  x.save(); x.beginPath(); x.rect(0, 0, 500, 560); x.clip();

  // ───────── Pelo de detrás ─────────
  x.save(); giro();
  const caer = (y: number, sep: number) => {
    for (const s of [-1, 1]) {
      const g = [
        [[s * 10, -190, -30], [s * 108, -130, -40], [s * (128 + sep * 0.4), 0, -40], [s * (130 + sep), y * 0.6, -36], [s * (118 + sep), y, -30]],
        [[s * 6, -180, -50], [s * 80, -90, -60], [s * 90, 20, -70], [s * 82, y * 0.6, -70], [s * 76, y + 4, -60]],
        [[0, -170, -60], [s * 40, -60, -80], [s * 36, 40, -90], [s * 26, y * 0.6, -90], [s * 14, y, -80]],
      ];
      cortina(g, { n: 7, tono: -0.55, punta: 0.08, s: 3 + s, onda: p.peinado === 'bob' ? 6 : 4, frec: 1.6 });
    }
  };
  if (p.peinado === 'bob') caer(164, 4);
  if (p.peinado === 'largo') caer(330, 14);
  if (p.peinado === 'rizos')
    for (const s of [-1, 1]) {
      cortina([[[s * 0, -205, -40], [s * 90, -190, -40], [s * 158, -90, -40], [s * 190, 40, -40], [s * 196, 170, -40], [s * 176, 262, -40]], [[0, -190, -50], [s * 76, -140, -50], [s * 118, -40, -50], [s * 130, 80, -50], [s * 134, 190, -50], [s * 120, 280, -50]], [[0, -170, -60], [s * 50, -80, -60], [s * 74, 20, -70], [s * 70, 120, -70], [s * 60, 200, -70], [s * 50, 262, -70]]], { n: 12, onda: 10, frec: 5.4, desfase: 0.9, punta: 0.1, afila: 0.1, tono: -0.3, s: 5 + s, raya: 2 });
      for (let i = 0; i < 5; i++) suelto([[s * (100 + i * 18), -160 + i * 40, -40], [s * (134 + i * 16), -140 + i * 44, -40], [s * (150 + i * 14), -104 + i * 50, -40], [s * (142 + i * 15), -70 + i * 54, -40]]);
    }
  if (p.peinado === 'canas') caer(78, 0);
  if (p.peinado === 'mono') {
    const my = p.peinado === 'mono' ? -238 : -226;
    for (const s of [-1, 1]) cortina([[[s * 8, my + 44, -40], [s * 48, my + 32, -40], [s * 50, my - 14, -40], [s * 6, my - 36, -40]], [[s * 4, my + 40, -40], [s * 22, my + 26, -40], [s * 22, my - 4, -40], [0, my - 14, -40]]], { n: 4, tono: -0.1, punta: 0, afila: 0.1, s: 9 });
  }
  x.restore();

  // ───────── Cuello y cuerpo ─────────
  x.save(); x.translate(250, 262 - q.respira * 1.2);
  const cu = K.cu, an = hombre ? 226 : 192, hy = hombre ? 236 : 246, dS = S * 16;
  const cuello = [...curva([[-cu + dS, 96], [-cu + dS * 0.6, 170], [-cu - 4, 212], [-cu - 50, hy], [-an + 14, hy + 24], [-an - 6, hy + 58], [-an - 12, 330]], 10), ...curva([[an + 12, 330], [an + 6, hy + 58], [an - 14, hy + 24], [cu + 50, hy], [cu + 4, 212], [cu + dS * 0.6, 170], [cu + dS, 96]], 10)];
  const sP = mz(p.piel, clara(p.piel) > 0.55 ? '#C4604A' : '#3A120C', clara(p.piel) > 0.55 ? 0.34 : 0.42);
  llena(cuello, vert(120, 300, [0, sP], [0.42, mz(p.piel, sP, 0.45)], [1, p.piel]));
  tinta(curva([[-cu + dS, 100], [-cu + dS * 0.6, 170], [-cu - 4, 212], [-cu - 50, hy]], 10), 2.8); tinta(curva([[cu + dS, 100], [cu + dS * 0.6, 170], [cu + 4, 212], [cu + 50, hy]], 10), 2.8);
  tinta(curva([[-cu * 0.35, 196], [-10, 236], [-34, 246]], 8), 1.8, al(TINTA, 0.55)); tinta(curva([[cu * 0.35, 196], [10, 236], [34, 246]], 8), 1.8, al(TINTA, 0.55));

  const tela = (l: readonly P[], c: string) => { llena(l, vert(200, 310, [0, mz(c, '#FFFFFF', 0.08)], [1, mz(c, '#2A1838', 0.2)])); };
  const arruga = (l: readonly P[], w = 1.8) => tinta(curva(l, 8), w, al('#1C1216', 0.6));
  const hombro = (s: number): P[] => [[s * (cu + 20), hy - 12], [s * (cu + 58), hy + 2], [s * (an - 14), hy + 24], [s * (an + 6), hy + 58], [s * (an + 12), 330]];
  const cuerpo = (esc: P[]) => [...curva([...esc, ...hombro(1)], 8), ...curva(hombro(-1).reverse(), 8)];
  const bordeH = (w = 2.8) => { for (const s of [-1, 1]) tinta(curva(hombro(s), 8), w, '#1C1216', 0.3, 0.6); };
  const pliegues = () => { for (const s of [-1, 1]) { arruga([[s * (an - 48), 330], [s * (an - 52), 296], [s * (an - 40), 272]], 2.2); arruga([[s * (an - 60), 300], [s * (an - 84), 288], [s * (an - 104), 286]]); } };
  const cue = (y: number, w = cu + 20): P[] => [[-w, hy - 12], [-w * 0.72, y - 10], [0, y + 4], [w * 0.72, y - 10], [w, hy - 12]];
  const solapa = (s: number, c: string, d: P[]) => { const l = d.map(([a, b]) => [a * s, b]); llena(l, vert(190, 300, [0, mz(c, '#FFFFFF', 0.12)], [1, mz(c, '#2A1838', 0.12)])); for (let i = 0; i < l.length; i++) tinta([l[i], l[(i + 1) % l.length]].flatMap(([a, b], j, r) => (j ? [[a, b]] : [[a, b], [(a + r[1][0]) / 2, (b + r[1][1]) / 2]])), 2.4, '#1C1216', 0.6, 0.6); };
  if (p.ropa === 'camiseta' || p.ropa === 'chaqueta' || p.ropa === 'rebeca' || p.ropa === 'tirantes') {
    const cc = p.ropa === 'camiseta' ? p.color : p.color2, y = p.ropa === 'tirantes' ? 276 : 256;
    if (p.ropa === 'tirantes') {
      const l = [...curva([[-cu - 44, hy - 4], [-cu - 26, 262], [0, y + 10], [cu + 26, 262], [cu + 44, hy - 4]], 8), ...curva([[cu + 74, hy + 6], [cu + 72, 282], [cu + 92, 330]], 8), ...curva([[-cu - 92, 330], [-cu - 72, 282], [-cu - 74, hy + 6]], 8)];
      tela(l, cc); camino(l); x.strokeStyle = '#1C1216'; x.lineWidth = 2.4; x.stroke(); bordeH(2.6);
    } else {
      tela(cuerpo(cue(y)), cc);
      tinta(curva(cue(y), 10), 2.8, '#1C1216', 0.5, 0.5); tinta(curva(cue(y + 11, cu + 25), 10), 1.7, al('#1C1216', 0.55));
      bordeH(); pliegues();
    }
  }
  if (p.ropa === 'camisa') {
    tela(cuerpo([[-cu - 20, hy - 12], [-28, 258], [0, 292], [28, 258], [cu + 20, hy - 12]]), p.color); bordeH(); pliegues();
    arruga([[0, 290], [2, 312], [1, 330]], 2.4);
    for (const s of [-1, 1]) solapa(s, p.color2, [[cu + 1, 196], [cu + 28, 222], [cu + 20, 268], [2, 294], [cu * 0.6, 250]]);
  }
  if (p.ropa === 'chaqueta' || p.ropa === 'rebeca') {
    const reb = p.ropa === 'rebeca';
    for (const s of [-1, 1]) {
      const l = [...curva([[s * (cu + 14), hy - 22], [s * (cu + 14), 268], [s * (reb ? 34 : 56), 330]], 8), ...curva([...hombro(s)].reverse(), 8)];
      tela(l, p.color); tinta(curva([[s * (cu + 14), hy - 22], [s * (cu + 14), 268], [s * (reb ? 34 : 56), 330]], 8), 2.6, '#1C1216', 0.5, 0.6);
      if (reb) for (let i = 0; i < 6; i++) arruga([[s * (cu + 34 + i * 20), hy + 8 + i * 5], [s * (cu + 26 + i * 21), 330]], 1.2);
      else solapa(s, mz(p.color, '#2A1838', 0.12), [[cu + 4, 190], [cu + 44, 214], [cu + 64, 268], [cu + 34, 264], [cu + 14, 312], [cu + 8, 250]]);
    }
    bordeH(); pliegues();
  }
  if (p.ropa === 'sudadera') {
    tela(cuerpo(cue(250)), p.color); bordeH(); pliegues();
    for (const s of [-1, 1]) {
      const l = cerrada([[s * (cu + 2), 178], [s * (cu + 42), 206], [s * (cu + 48), 246], [s * (cu - 4), 280], [s * 2, 288], [s * 20, 258], [s * (cu - 6), 226]], 8);
      llena(l, vert(180, 290, [0, mz(p.color, '#FFFFFF', 0.1)], [1, mz(p.color, '#2A1838', 0.26)])); tinta([...l, l[0]], 2.6, '#1C1216', 0.7, 0.7);
      tinta(curva([[s * 24, 276], [s * 27, 300], [s * 24, 326]], 6), 6, '#1C1216', 0.7, 0.8); tinta(curva([[s * 24, 276], [s * 27, 300], [s * 24, 324]], 6), 3.2, p.color2, 0.7, 0.8);
    }
  }
  x.restore();

  // ───────── Cabeza ─────────
  x.save(); giro();
  const calido = clara(p.piel) > 0.55 ? '#E8655A' : clara(p.piel) > 0.33 ? '#D2502F' : '#B8432E';
  const oreja = (s: number) => {
    const cerca = s * q.g < 0, X = s * (K.t - 2), z = -6 + (cerca ? 26 * abs(S) : 0);
    const l = cerrada(PR([[X - s * 6, -18, z], [X + s * 12, -32, z - 12], [X + s * 24, -14, z - 18], [X + s * 19, 16, z - 14], [X + s * 6, 38, z - 4], [X - s * 6, 30, z]]), 8);
    llena(l, p.piel); x.save(); camino(l); x.clip(); const m = pr([X + s * 10, 4, z - 10]); mancha(m[0], m[1], 22, 36, calido, 0.4); x.restore();
    tinta([...l, l[0]], 2.6, TINTA, 0.6, 0.6);
    tinta(curva(PR([[X + s * 4, -18, z - 8], [X + s * 17, -16, z - 14], [X + s * 12, 8, z - 12], [X + s * 5, 18, z - 6]]), 6), 1.9, al(TINTA, 0.75));
    if (p.pendientes) { const b = pr([X + s * 9, 46, z - 4]); x.beginPath(); x.arc(b[0] + q.vaiven * 3, b[1], 6.5, 0, 7); x.fillStyle = p.pendientes; x.fill(); x.strokeStyle = '#1C1216'; x.lineWidth = 2; x.stroke(); x.beginPath(); x.arc(b[0] - 2, b[1] - 2, 2, 0, 7); x.fillStyle = 'rgba(255,255,255,.8)'; x.fill(); }
  };
  oreja(q.g > 0 ? 1 : -1);
  llena(rostro, p.piel);
  x.save(); camino(rostro); x.clip();
  // luz arriba y sombra suave a los lados y bajo los pómulos
  const c0 = pr([0, -60]); mancha(c0[0] - 18, c0[1], 95, 90, mz(p.piel, '#FFF3DC', 0.6), 0.5);
  for (const s of [-1, 1]) {
    const a = pr([s * 100, 60, 4]); mancha(a[0], a[1] + 20, 44, 130, sP, s * q.g > 0 ? 0.3 : 0.55);
    const b = pr([s * 66, 58]); mancha(b[0], b[1], 40 * (0.6 + 0.4 * cos(th + s * 0.7)), 27, calido, clara(p.piel) > 0.55 ? 0.42 : 0.34);
    const c = pr([s * 58, -14]); mancha(c[0], c[1] - 12, 46, 34, sP, 0.34);
  }
  const ba = pr([0, K.by + 8, 60]); mancha(ba[0], ba[1], 84, 46, sP, 0.5);
  const nb = pr([0, 58, 104]); mancha(nb[0], nb[1], 30, 24, calido, 0.34);
  if (p.peinado !== 'panuelo') { const f = pr([0, -140, 50]); mancha(f[0], f[1], 130, 46, sP, 0.75); }

  // barba: sombra o pelo corto a trazos
  if (p.barba && p.barba !== 'no') {
    const corta = p.barba === 'corta', cb = p.pelo;
    const zona: P[] = p.barba === 'bigote' ? [] : [[K.c + 6, 26, 2], [K.c - 14, 62, 26], [58, 86], [50, 92], [27, 84], [0, 87], [-27, 84], [-50, 92], [-58, 86], [-K.c + 14, 62, 26], [-K.c - 6, 26, 2], [-K.j - 14, 130, 20], [-30, K.by + 20, 60], [30, K.by + 20, 60], [K.j + 14, 130, 20]];
    if (zona.length) {
      const l = cerrada(PR(zona), 8);
      if (corta) for (let i = 0; i < 7; i++) { x.save(); x.globalAlpha = 0.075; llena(l.map(([a, b]) => [a, b + i * 2.5]), cb); x.restore(); }
      else llena(l, vert(40, K.by + 20, [0, mz(cb, hL, 0.1)], [0.5, cb], [1, mz(cb, hD, 0.6)]));
      x.save(); camino(l); x.clip();
      for (let i = 0; i < (corta ? 420 : 520); i++) {
        const a = (azar(i) - 0.5) * 2 * (K.c + 4), b = 26 + azar(i + 900) * (K.by - 14), z = Z(a) * 0.9, r = pr([a, b, z]), L = corta ? 4 : 11 + 5 * azar(i + 50), an2 = PI / 2 - (a / 110) * 0.7 + (azar(i + 77) - 0.5) * 0.5;
        x.beginPath(); x.moveTo(r[0], r[1]); x.lineTo(r[0] + cos(an2) * L, r[1] + sin(an2) * L); x.strokeStyle = corta ? al(hD, 0.4) : i % 3 ? al(hD, 0.75) : al(hL, 0.55); x.lineWidth = corta ? 1.1 : 1.4; x.stroke();
      }
      x.restore();
    }
  }
  x.restore();
  tinta([...rostro.slice(8 * 2), ...rostro.slice(0, 8)], 3.2, TINTA, 0.5, 0.5);
  if (p.barba === 'barba') for (let i = 0; i < 60; i++) { const u = i / 59, a = (u - 0.5) * 2, X = a * (K.j + 6), y = K.by - abs(a) ** 2.4 * 78, r = pr([X, y, 60 - abs(a) * 46]), an2 = PI / 2 - a * 0.9; tinta([[r[0], r[1] - 8], [r[0] + cos(an2) * 3, r[1]], [r[0] + cos(an2 + 0.2) * (7 + 4 * azar(i)), r[1] + sin(an2) * (6 + 4 * azar(i))]], 2.4, i % 3 ? mz(p.pelo, hD, 0.5) : p.pelo, 0.6, 0.05); }

  // ojos
  const ab = 1 - q.parpado, em = hombre ? 1.02 : 1.17;
  for (const s of [-1, 1]) {
    const cx = s * 47, cy = 2, dx = q.mirarX * 9 + q.g * 3, dy = q.mirarY * 6;
    const loc = (u: number, v: number): XY => pr([cx + s * u * em, cy + v * em]);
    const caida = A * 5, up: P[] = [[-26, 5], [-18, -11], [-3, -20 + caida], [14, -18 + caida], [30, -4 + caida]], dn: P[] = [[30, -4 + caida], [21, 11], [3, 18], [-15, 15], [-26, 5]];
    const k = ab, UP = up.map(([u, v], i) => loc(u, v * k + (1 - k) * (i === 0 ? 9 : i === 4 ? 2 : 15))), DN = dn.map(([u, v], i) => loc(u, i === 0 ? v * k + (1 - k) * 2 : v));
    const arr = curva(UP, 10), aba = curva(DN, 10), ojo = [...arr, ...aba];
    if (k > 0.12) {
      llena(ojo, '#FFFDF9'); x.save(); camino(ojo); x.clip();
      const c = loc(0, 0), ix = c[0] + dx, iy = c[1] - 2 + dy, R = 17.5 * em * 1.06, fx = 0.75 + 0.25 * cos(th + s * 0.5);
      x.save(); x.translate(ix, iy); x.scale(fx, 1);
      const g = x.createRadialGradient(0, 5, 2, 0, 0, R); g.addColorStop(0, mz(p.iris, '#FFFFFF', 0.35)); g.addColorStop(0.6, p.iris); g.addColorStop(1, mz(p.iris, '#0A0608', 0.72));
      x.beginPath(); x.arc(0, 0, R, 0, 7); x.fillStyle = g; x.fill(); x.lineWidth = 2; x.strokeStyle = mz(p.iris, '#0A0608', 0.85); x.stroke();
      x.beginPath(); x.arc(0, 0, R * 0.53, 0, 7); x.fillStyle = '#0B0709'; x.fill();
      x.beginPath(); x.arc(-6, -6.5, 5.2, 0, 7); x.fillStyle = '#FFFFFF'; x.fill(); x.beginPath(); x.arc(6, 6, 2, 0, 7); x.fillStyle = 'rgba(255,255,255,.75)'; x.fill(); x.restore();
      const sm = loc(0, -22); mancha(sm[0], sm[1] + 2, 44, 17, '#5A3A44', 0.5); x.restore();
    }
    tinta(aba, 1.6, al(TINTA, 0.65), 0.3, 0.1);
    tinta(k > 0.12 ? [...arr, ...(p.pestanas ? curva([UP[4], loc(39, -13 + caida)], 4) : [])] : arr, p.pestanas ? 6.2 : 4.4, '#1A0F10', 0.12, p.pestanas ? 0.25 : 0.4);
    if (p.pestanas) for (const [u, v, a, b] of [[25, -11, 34, -17]]) tinta(curva([loc(u, v * k + (1 - k) * 12 + caida), loc((u + a) / 2 + 1, ((v + b) / 2) * k + (1 - k) * 15 + caida), loc(a, b * k + (1 - k) * 20 + caida)], 5), 3, '#1A0F10', 0.9, 0.05);
    // pliegue del párpado
    tinta(curva([loc(-22, -13), loc(-8, -25), loc(12, -26), loc(29, -14)], 8), 1.6, al(TINTA, 0.5), 0.05, 0.05);
    if (A > 0.4) { tinta(curva([loc(-20, 22), loc(0, 29), loc(20, 24)], 8), 1.6, al(TINTA, 0.5)); for (const d of [0, 1, 2]) tinta(curva([loc(39, 2 + d * 6), loc(47, 1 + d * 9), loc(53, 4 + d * 11)], 6), 1.4, al(TINTA, 0.5)); }
    // ceja
    const cj = q.cejas * 9, w = p.cejas * (hombre ? 11.5 : 8.5), cb = clara(p.pelo) > 0.5 ? mz(p.pelo, '#4A2A18', 0.55) : mz(p.pelo, '#140C0C', 0.3);
    const lin = curva([[cx - s * 26, -51 - cj * 1.2], [cx - s * 8, -59 - cj], [cx + s * 16, -61 - cj], [cx + s * 40, -46 - cj * 0.6]].map(([a, b]) => pr([a, b])), 10);
    tinta(lin, w, cb, 0.55, 0.05);
    for (let i = 1; i < lin.length - 6; i += 1) { const [a, b] = lin[i], u = i / lin.length, hh = w * (0.62 - 0.25 * u); tinta([[a - s * 1, b + hh * 0.5], [a + s * 3, b], [a + s * (5 + 3 * u), b - hh * 0.62]], 1.7, i % 3 ? cb : mz(cb, hL, 0.25), 0.6, 0.05); }
  }
  // nariz
  const gr = p.nariz === 'grande' ? 1.08 : p.nariz === 'boton' ? 0.76 : 0.74, ny = p.nariz === 'grande' ? 62 : 54, N = (a: number, b: number, z: number) => pr([a * gr, ny + b, z]), ls = q.g >= 0 ? 1 : -1;
  x.save(); camino(rostro); x.clip(); const nl = N(0, -10, 122); mancha(nl[0] - 3, nl[1], 13, 11, '#FFF6E8', 0.42); const ns = N(0, 8, 104); mancha(ns[0], ns[1], 26, 10, sP, 0.6); x.restore();
  for (const s of [-1, 1]) {
    tinta(curva([N(s * 15, -13, 98), N(s * 24, -4, 92), N(s * 21, 7, 94), N(s * 13, 7, 100)], 8), 2.3, al(TINTA, 0.85), 0.05, 0.1);
    tinta(curva([N(s * 14, 5, 102), N(s * 9, 2, 106), N(s * 5, 6, 108)], 6), 2.6, al(TINTA, 0.85), 0.15, 0.1);
  }
  tinta(curva([N(-7, 9, 110), N(0, 12, 114), N(7, 9, 110)], 6), 1.8, al(TINTA, 0.6), 0.05, 0.05);
  tinta(curva([pr([ls * 11, 8, 100]), N(ls * 10, -26, 110), N(ls * 13, -13, 114)], 8), 1.5, al(TINTA, 0.42), 0.02, 0.02);
  // boca
  const so = q.sonrisa, mw = (hombre ? 42 : 37) + so * 9, my = p.nariz === 'grande' ? 108 : 98, cy = my - 11 * so, B = (a: number, b: number, z = 6) => pr([a, b, Z(a) + z]), la = p.labios ?? mz(p.piel, calido, 0.42), op = q.abrir;
  const media = [B(-mw, cy, 0), B(-mw * 0.55, my + 3 * so - 1), B(-9, my + 5 * so, 10), B(0, my + 5 * so + 0.6, 11), B(9, my + 5 * so, 10), B(mw * 0.55, my + 3 * so - 1), B(mw, cy, 0)];
  const cen = curva(media, 8), sup = curva([B(mw, cy, 0), B(mw * 0.5, my - 4 + 1.5 * so), B(9, my - 6.5 + 4.5 * so, 10), B(0, my - 4.5 + 4.5 * so, 11), B(-9, my - 6.5 + 4.5 * so, 10), B(-mw * 0.5, my - 4 + 1.5 * so), B(-mw, cy, 0)], 8);
  const hon = op * 30, inf = curva([B(mw * 0.94, cy + 1, 0), B(mw * 0.55, my + 8 + 4 * so + hon * 0.75), B(0, my + 13 + 5 * so + hon, 10), B(-mw * 0.55, my + 8 + 4 * so + hon * 0.75), B(-mw * 0.94, cy + 1, 0)], 8);
  if (p.barba === 'bigote' || p.barba === 'barba' || p.barba === 'corta') {
    const cb = p.pelo, l = [...curva([B(-54, my + 8), B(-32, my - 12), B(-6, my - 21, 12), B(6, my - 21, 12), B(32, my - 12), B(54, my + 8)], 8), ...curva([B(32, my + 1), B(0, my - 3 + 4 * so, 12), B(-32, my + 1)], 8)];
    if (p.barba !== 'corta') { llena(l, mz(cb, hD, 0.2)); for (let i = 0; i < 90; i++) { const u = (azar(i + 5) - 0.5) * 2, r = B(u * 46, my - 16 + 14 * abs(u) + azar(i) * 6, 12); tinta([r, [r[0] + u * 5, r[1] + 5], [r[0] + u * 11, r[1] + 10]], 2, i % 3 ? al(hD, 0.85) : al(hL, 0.6), 0.5, 0.05); } }
  }
  if (op > 0.06) {
    const hueco = [...cen, ...inf]; llena(hueco, '#5B1B1E'); x.save(); camino(hueco); x.clip();
    const t0 = B(0, my + 5 * so, 10); llena([...cen, ...[...cen].reverse().map(([a, b]) => [a, b + 9 + hon * 0.45])], '#FFFDF8');
    mancha(t0[0], t0[1] + 18 + hon, 30, 14, '#E0686A', 0.95); x.restore();
    llena([...cen, ...sup], la);
    llena([...inf, ...[...inf].reverse().map(([a, b], i, r) => [a, b + 8 * sin((PI * i) / (r.length - 1))])], mz(la, '#FFFFFF', 0.1));
    tinta(inf, 2.2, TINTA, 0.2, 0.2);
  } else {
    x.globalAlpha = p.labios ? 0.92 : 0.6; llena([...cen, ...sup], mz(la, '#4A1010', 0.16)); llena([...cen, ...inf], la); x.globalAlpha = 1;
    const br = B(2, my + 9 + 5 * so, 10); mancha(br[0], br[1], 15, 4.5, '#FFFFFF', p.labios ? 0.5 : 0.28);
    if (!p.labios) tinta(curva([B(-15, my + 19 + 5 * so), B(0, my + 21 + 5 * so, 10), B(15, my + 19 + 5 * so)], 6), 1.8, al(TINTA, 0.55), 0.05, 0.05);
  }
  tinta(cen, 2.6, mz(TINTA, '#3A0E0E', 0.4), 0.35, 0.35);
  for (const s of [-1, 1]) {
    tinta(curva([B(s * (mw - 2), cy - 6, 0), B(s * (mw + 5), cy, 0), B(s * (mw + 2), cy + 7, 0)], 6), 2, al(TINTA, 0.75), 0.05, 0.05);
    if (A > 0.4) tinta(curva([N(s * 29, -2, 86), pr([s * 47, 84]), pr([s * 56, 108])], 8), 1.8, al(TINTA, 0.6), 0.05, 0.05);
  }
  if (p.pecas) for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, r = pr([s * (26 + azar(i) * 52), 26 + azar(i + 40) * 32]); x.beginPath(); x.arc(r[0], r[1], 1.2 + azar(i + 9), 0, 7); x.fillStyle = al(mz(p.piel, '#8A3A1C', 0.65), 0.65); x.fill(); }
  if (A > 0.4) for (const y of [-98, -84]) tinta(curva([pr([-38, y + 4]), pr([0, y]), pr([38, y + 4])], 8), 1.4, al(TINTA, 0.32), 0.05, 0.05);

  const tapan = p.peinado === 'canas' || p.peinado === 'bob' || p.peinado === 'largo' || p.peinado === 'rizos' || p.peinado === 'panuelo';
  if (!tapan) oreja(q.g > 0 ? -1 : 1);

  // ───────── Pelo de delante ─────────
  // (primero, la sombra que echa sobre la frente ya está pintada)
  const pb = p.peinado;
  if (pb === 'bob' || pb === 'largo' || pb === 'canas') {
    const Y = pb === 'bob' ? 168 : pb === 'canas' ? 76 : 322, on = pb === 'bob' ? 9 : pb === 'canas' ? 8 : 11, r0 = -30, sp = pb === 'bob' ? 30 : pb === 'canas' ? 26 : 22;
    // lado corto de la raya
    cortina([[[r0 + 4, -196, 36], [-88, -188, 10], [-124, -110, -8], [-130 - sp * 0.3, 0, -8], [-134 - sp, Y * 0.62, -4], [-128 - sp, Y * 0.86, -2], [-92 - sp * 0.6, Y + 2, 6]], [[r0 + 2, -190, 56], [-78, -156, 46], [-110, -80, 14], [-114, 20, 4], [-110 - sp * 0.5, Y * 0.62, 4], [-84, Y + 8, 8]], [[r0, -164, 78], [-60, -136, 78], [-92, -82, 46], [-101, 6, 18], [-94, Y * 0.62, 10], [-70, Y + 2, 14]]], { n: 5, onda: on, frec: pb === 'largo' ? 2.4 : 1.7, desfase: 0.16, punta: pb === 'largo' ? 0.06 : 0.03, afila: pb === 'largo' ? 0.17 : 0.09, s: 2 });
    // lado largo, con volumen
    cortina([[[r0 + 2, -200, 34], [40, -222, 20], [116, -168, 0], [136, -50, -8], [142 + sp, Y * 0.6, -4], [138 + sp, Y * 0.85, -2], [98 + sp * 0.6, Y + 2, 6]], [[r0, -194, 54], [30, -196, 50], [96, -130, 30], [118, -20, 6], [116 + sp * 0.5, Y * 0.6, 4], [90, Y + 8, 8]], [[r0 - 2, -164, 80], [10, -152, 88], [66, -112, 72], [97, -34, 30], [98, Y * 0.62, 10], [74, Y + 2, 14]]], { n: 6, onda: on, frec: pb === 'largo' ? 2.4 : 1.7, desfase: 0.16, punta: pb === 'largo' ? 0.06 : 0.03, afila: pb === 'largo' ? 0.17 : 0.09, s: 6 });
    suelto([[r0, -198, 40], [34, -230, 20], [92, -194, 10], [124, -150, 0]]); suelto([[136 + sp, Y - 70, 0], [150 + sp, Y - 24, 0], [128 + sp, Y + 6, 0]]);
  }
  if (pb === 'rizos') {
    for (const s of [-1, 1]) cortina([[[s * 4, -214, 30], [s * 84, -214, 10], [s * 140, -130, 0], [s * 160, -10, 0], [s * 172, 110, 0], [s * 160, 200, 0]], [[s * 2, -200, 54], [s * 70, -172, 40], [s * 112, -96, 16], [s * 124, 10, 6], [s * 132, 120, 0], [s * 122, 214, 0]], [[0, -160, 82], [s * 46, -138, 78], [s * 88, -88, 48], [s * 101, 4, 18], [s * 98, 100, 10], [s * 86, 186, 6]]], { n: 11, onda: 9, frec: 5, desfase: 0.8, punta: 0.12, afila: 0.1, s: 11 + s, raya: 2, tono: 0.05 });
    for (let i = 0; i < 6; i++) suelto([[-70 + i * 26, -206, 20], [-60 + i * 26, -226 - 5 * sin(i), 20], [-44 + i * 26, -224, 20], [-40 + i * 27, -210, 20]]);
  }
  if (pb === 'tupe' || pb === 'corto') {
    // los lados, muy cortos: sombra de pelo y trazos
    for (const s of [-1, 1]) {
      const l = cerrada(PR([[s * 58, -166, 40], [s * 72, -112, 66], [s * 88, -70, 38], [s * 92, -20, 20], [s * 98, 14, 6], [s * 106, -30, -8], [s * 109, -96, -8], [s * 92, -160, 0]]), 8);
      llena(l, vert(-160, 20, [0, mz(p.pelo, hD, 0.2)], [0.6, p.pelo], [1, mz(p.pelo, p.piel, 0.42)])); x.save(); camino(l); x.clip();
      for (let i = 0; i < 150; i++) { const a = pr([s * (70 + 38 * azar(i + 3)), -160 + 176 * azar(i + 30), 30 - 38 * azar(i + 3)]); tinta([a, [a[0] + s * 1.5, a[1] + 6], [a[0] + s * 2, a[1] + 12]], 1.4, i % 3 ? al(hD, 0.6) : al(hL, 0.45), 0.4, 0.05); }
      x.restore(); tinta(curva(PR([[s * 96, -150, 0], [s * 109, -96, -8], [s * 106, -30, -8], [s * 99, 10, 4]]), 8), 2.4, tp, 0.2, 0.1);
    }
    const alto = pb === 'tupe' ? 1 : 0.45;
    llena(cerrada(PR([[-84, -112, 50], [-106, -150, 10], [-92, -196, 0], [-30, -216, 0], [50, -212, 0], [100, -178, 0], [110, -120, -4], [84, -108, 50], [30, -128, 86], [-34, -130, 86]]), 8), mz(p.pelo, hD, 0.15));
    // el tupé: nace en la frente, sube y se peina hacia un lado
    cortina([[[-82, -108, 56], [-108, -160, 34], [-100, -196 - 14 * alto, 20], [-60, -212 - 22 * alto, 10], [0, -214 - 22 * alto, 0]], [[-32, -132, 86], [-58, -172 - 8 * alto, 80], [-46, -206 - 26 * alto, 60], [6, -218 - 30 * alto, 40], [62, -206 - 18 * alto, 20]], [[26, -134, 88], [0, -170 - 6 * alto, 92], [18, -200 - 24 * alto, 76], [66, -206 - 20 * alto, 44], [102, -176, 10]], [[84, -110, 54], [70, -146, 72], [84, -166 - 8 * alto, 50], [104, -158, 20], [112, -122, -4]]], { n: pb === 'tupe' ? 7 : 9, onda: pb === 'tupe' ? 5 : 2, frec: 1.1, desfase: 0.3, punta: 0.12, s: 4, afila: 0.4 });
    for (let i = 0; i < 5; i++) suelto([[-50 + i * 30, -196, 40], [-44 + i * 32, -222 - 26 * alto, 40], [-16 + i * 30, -234 - 22 * alto + i * 5, 30]]);
    if (pb === 'tupe') { suelto([[-8, -130, 90], [-20, -112, 96], [-10, -98, 98]], 2.4); suelto([[2, -132, 90], [-6, -116, 96], [6, -106, 98]], 2); }
  }
  if (pb === 'mono') {
    for (const s of [-1, 1]) cortina([[[s * 74, -30, 40], [s * 108, -50, 6], [s * 116, -120, -4], [s * 76, -186, 0], [s * 8, -206, -10]], [[s * 84, -84, 46], [s * 100, -118, 24], [s * 84, -164, 20], [s * 44, -192, 10], [s * 6, -208, -6]], [[s * 46, -124, 80], [s * 58, -150, 66], [s * 44, -178, 46], [s * 20, -196, 24], [s * 3, -208, 0]], [[0, -140, 92], [s * 6, -164, 78], [s * 5, -184, 54], [s * 2, -198, 28], [0, -208, 4]]], { n: 9, onda: 2, frec: 1, punta: 0, afila: 0.1, s: 8 + s, tono: 0.06 });
    for (const s of [-1, 1]) suelto([[s * 82, -70, 46], [s * 98, -30, 30], [s * 92, 12, 26], [s * 101, 34, 20]], 2);
  }
  if (pb === 'panuelo') {
    const c = p.pelo, c2 = mz(c, '#2A1838', 0.35);
    const fuera = cerrada(PR([[0, -214, 0], [78, -196, 0], [118, -118, -8], [122, 0, -8], [108, 110, 0], [66, 186, 30], [0, 206, 40], [-66, 186, 30], [-108, 110, 0], [-122, 0, -8], [-118, -118, -8], [-78, -196, 0]]), 8);
    const dentro = cerrada(PR([[0, -138, 88], [56, -122, 76], [87, -62, 42], [91, 10, 30], [76, 92, 42], [44, 146, 62], [0, 166, 74], [-44, 146, 62], [-76, 92, 42], [-91, 10, 30], [-87, -62, 42], [-56, -122, 76]]), 8);
    x.beginPath(); fuera.forEach((a, i) => (i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]))); x.closePath(); dentro.forEach((a, i) => (i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]))); x.closePath();
    x.fillStyle = vert(-210, 200, [0, mz(c, '#FFFFFF', 0.2)], [0.5, c], [1, c2]); x.fill('evenodd');
    tinta([...fuera, fuera[0]], 3.2, '#1C1216', 0.6, 0.6); tinta([...dentro, dentro[0]], 2.8, '#1C1216', 0.6, 0.6);
    for (const [k, w] of [[0.3, 1.8], [0.62, 1.6]] as const) for (const s of [-1, 1]) tinta(curva(PR([[s * 6, -138 - 70 * k, 60], [s * (62 + 26 * k), -118 - 60 * k, 40], [s * (90 + 28 * k), -40, 16], [s * (88 + 26 * k), 60, 14], [s * 70, 140 + 24 * k, 36]]), 8), w, al('#1C1216', 0.42), 0.05, 0.05);
  }

  // gafas
  if (p.gafas) {
    const lente = (s: number) => cerrada(PR([[s * 14, -14, 104], [s * 48, -34, 92], [s * 82, -20, 66], [s * 82, 16, 62], [s * 50, 36, 86], [s * 17, 20, 102]]), 8);
    for (const s of [-1, 1]) { const l = lente(s); llena(l, 'rgba(255,255,255,.13)'); camino(l); x.strokeStyle = '#1C1216'; x.lineWidth = 8; x.stroke(); x.strokeStyle = p.gafas; x.lineWidth = 4.6; x.stroke(); }
    for (const [c, w] of [['#1C1216', 8], [p.gafas, 4.6]] as const) { camino(curva(PR([[-14, -6, 106], [0, -13, 112], [14, -6, 106]]), 6), false); x.strokeStyle = c; x.lineWidth = w; x.stroke(); const s = q.g > 0 ? -1 : 1; camino(PR([[s * 84, -8, 62], [s * (K.t + 2), -12, 8]]), false); x.stroke(); }
  }
  x.restore(); x.restore(); x.restore();
}
