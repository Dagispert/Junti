// Las herramientas de dibujo del personaje: las piezas ilustradas, cómo se
// colorean y los trazos de tinta con los que se dibuja todo lo demás.

export type XY = [number, number];
type Img = HTMLImageElement | HTMLCanvasElement;
const NOMBRES = ['cabeza', 'ojos1_m', 'ojos1_b', 'ojos1_p', 'ojos2_m', 'ojos2_b', 'ojos2_p', 'ojos3_m', 'nariz_m', 'boca1_m', 'boca2_m', 'boca2_p', 'boca3_m', 'boca3_p', 'boca4_m', 'boca4_p', 'boca5_m', 'ceja1', 'ceja2', 'largo_d', 'largo_t', 'largo_e', 'melena_d', 'melena_t', 'melena_e', 'rizos_d', 'rizos_t', 'rizos_e', 'tupe_d', 'tupe_t', 'mano', 'palma', 'puno', 'zapato'];
export const piezas: Record<string, HTMLImageElement> = {};
export async function cargarPiezas(ruta: (n: string) => string) {
  await Promise.all(NOMBRES.map(async (n) => { if (piezas[n]) return; const i = new Image(); i.src = ruta(n); await i.decode(); piezas[n] = i; }));
}

export const { sin, cos, PI, max, min, hypot, abs, sign, asin, atan2 } = Math;
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mz = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(max(0, min(255, v + (y[i] - v) * k))).toString(16).padStart(2, '0')).join(''); };
export const al = (c: string, a: number) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
export const azar = (s: number) => { const x = sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const sua = (a: number, b: number, x: number) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const TINTA = '#33201C';

export const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
/** el color de la línea y el de la sombra de una tela */
export const T = (c: string) => mz(mz(c, '#1C1218', 0.8), TINTA, 0.4);
export const sombra = (c: string) => mz(c, '#2A1B3A', 0.2);

/** Colorea una pieza gris con cuatro tonos: línea, sombra, base y luz. Se guarda hecha. */
export const hechas = new Map<string, HTMLCanvasElement>();
export function tenir(n: string, tonos: [number, string][]) {
  const k = n + tonos.join();
  const ya = hechas.get(k);
  if (ya) return ya;
  if (hechas.size > 260) hechas.clear();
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

export function curva(p: readonly XY[], n = 8): XY[] {
  const o: XY[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], e = p[min(p.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t); o.push([f(0), f(1)]); }
  }
  return [...o, p[p.length - 1]];
}

/** Los trazos sobre un lienzo. */
export function lapiz(x: CanvasRenderingContext2D) {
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
  return { x, camino, tinta, raya, tela, mancha, pon };
}
export type Lapiz = ReturnType<typeof lapiz>;
