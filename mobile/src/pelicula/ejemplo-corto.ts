// Un corto de ejemplo con los personajes («La tortilla de Carmen», un grupo
// inventado). Todo depende solo del segundo en que va, como la película del
// resumen, así que se puede parar, adelantar y grabar fotograma a fotograma.

import { dibujarPersonaje, entrePoses, poseDe, type Pose } from '@/personaje/marioneta';
import { al, azar, curva, lapiz, max, mezcla, min, mz, PI, sin, cos, sua, T, type XY } from '@/personaje/pintura';
import { BASE, type Personaje } from '@/personaje/tipos';

type X = CanvasRenderingContext2D;
export const ANCHO = 720, ALTO = 1280;

export const FRASES = [
  'Esta semana, Leo echaba de menos su casa.',
  'Así que el martes lanzó un reto: hacer la tortilla de Carmen.',
  'Vera dijo que sí, desde la otra punta del mundo.',
  'A Leo se le quemó un poquito.',
  'Vera le dio la vuelta con mucho estilo.',
  'Quizá con demasiado.',
  'Carmen se rio tanto, que les mandó un audio de dos minutos.',
  'Y el domingo cenaron los tres a la vez.',
  'Cada uno en su cocina, y todos en la misma mesa.',
  'Leo seguía lejos de casa. Pero ya no lo parecía.',
];

const LEO: Personaje = { ...BASE, piel: 1, colorPelo: 1, pelo: 'tupe', barba: 'dias', cejas: 'gruesas', nariz: 'larga', arriba: 'jersey', color: '#D9A23F', color2: '#F4F0E6', abajo: 'vaquero', alto: 0.7 };
const VERA: Personaje = { ...BASE, piel: 4, colorPelo: 0, pelo: 'rizos', forma: 'redonda', iris: '#4A2A1A', arriba: 'camiseta', color: '#C9543A', color2: '#F4F0E6', estampado: 'rayas', pendientes: '#E8B84A', ancho: 0.35 };
const CARMEN: Personaje = { ...BASE, piel: 2, colorPelo: 6, pelo: 'mono', arrugas: true, gafas: 'redondas', montura: '#7A4A2A', iris: '#5C86A8', arriba: 'jersey', color: '#4F9C98', cuello: 'collar', colorCuello: '#C9543A', ancho: 0.5, alto: 0.3 };

/** Dónde empieza cada escena, según lo que dura cada frase. */
export function plan(d: number[]) {
  const f: [number, number][] = [];
  let t = 2.6;
  const di = (i: number, tras: number) => { f[i] = [t, t + d[i]]; t += d[i] + tras; };
  di(0, 1.0);
  const idea = t; di(1, 0.9);
  const vuelo = t; t += 2.4;
  const vera = t; t += 0.3; di(2, 1.0);
  const humo = t; t += 0.5; di(3, 1.0);
  const lanza = t; t += 0.4; di(4, 0); const sube = t - 0.5; t += 1.5; const cae = t; t += 0.45; di(5, 0.7);
  const foto = t; t += 1.1;
  di(6, 0.9);
  const onda = t; t += 1.3;
  const mesa = t; t += 0.2; di(7, 0.5); const junta = t; di(8, 1.0);
  const brindis = t; di(9, 0.7);
  const clic = t; t += 3.4;
  return { f, idea, vuelo, vera, humo, lanza, sube, cae, foto, onda, mesa, junta, brindis, clic, total: t };
}
export type PlanCorto = ReturnType<typeof plan>;

const k01 = (a: number, b: number, t: number) => max(0, min(1, (t - a) / (b - a)));
const lleno = (x: X, c: string | CanvasGradient) => { x.fillStyle = c; x.fillRect(-900, -900, 2600, 3100); };
const grad = (x: X, y0: number, y1: number, ...c: string[]) => { const g = x.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
const halo = (x: X, cx: number, cy: number, r: number, c: string, a: number) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, al(c, a)); g.addColorStop(1, al(c, 0)); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };
const caja = (x: X, a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const mueble = (x: X, a: number, b: number, w: number, h: number, r: number, c: string, borde = 3.4) => { caja(x, a, b, w, h, r); x.fillStyle = c; x.fill(); x.lineWidth = borde; x.strokeStyle = T(c); x.stroke(); };
const disco = (x: X, cx: number, cy: number, a: number, b: number, c: string, borde = 3.4) => { x.beginPath(); x.ellipse(cx, cy, a, b, 0, 0, 7); x.fillStyle = c; x.fill(); if (borde) { x.lineWidth = borde; x.strokeStyle = T(c); x.stroke(); } };
/** cámara: lo que está en (cx, cy) queda en el centro, con zoom z */
const camara = (x: X, cx: number, cy: number, z: number, f: () => void, rot = 0) => { x.save(); x.translate(ANCHO / 2, ALTO / 2); x.rotate(rot); x.scale(z, z); x.translate(-cx, -cy); f(); x.restore(); };
const pers = (x: X, p: Personaje, q: Pose, cx: number, cy: number, e: number) => { x.save(); x.translate(cx, cy); x.scale(e, e); dibujarPersonaje(x, p, q); x.restore(); };

/** quieto, respirando y parpadeando, sin hacer nada más */
const calma = (t: number, f = 0): Pose => ({ ...poseDe('piensa', t, f), bd: [13, -4], bi: [13, -4], fd: [2, 10], fi: [2, 10], md: 'mano', mi: 'mano', zd: 0, zi: 0, inclina: 1.5 * sin(t * 1.1 + f), g: 0, v: 0, mirarX: 0, mirarY: 0, cejas: 0, boca: 1, cadera: 0 });

// ───────── cosas ─────────
const tortilla = (x: X, w: number, quemada = 0, canto = 0.36) => {
  const c = mz('#EDBE4E', '#4A2F22', quemada), h = w * canto;
  x.beginPath(); x.ellipse(0, w * 0.16, w, h, 0, 0, 7); x.fillStyle = mz(c, '#7A4A1E', 0.35); x.fill(); x.lineWidth = 4.4; x.strokeStyle = T(c); x.stroke();
  disco(x, 0, 0, w, h, c, 4.4);
  x.save(); x.beginPath(); x.ellipse(0, 0, w - 3, h - 3, 0, 0, 7); x.clip();
  for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse((azar(i) - 0.5) * 1.7 * w, (azar(i + 20) - 0.5) * 1.7 * h, w * (0.1 + 0.12 * azar(i + 40)), h * (0.1 + 0.14 * azar(i + 40)), 0, 0, 7); x.fillStyle = al(mz('#B9752B', '#1E1512', quemada), 0.6); x.fill(); }
  x.beginPath(); x.ellipse(-w * 0.35, -h * 0.4, w * 0.3, h * 0.18, -0.2, 0, 7); x.fillStyle = al('#FFF1BE', 0.55 * (1 - quemada)); x.fill(); x.restore();
};
/** la sartén, cogida por el mango; hacia dónde mira (1 derecha) */
const sarten = (x: X, dir: number, ang: number, dentro?: () => void) => {
  x.save(); x.scale(dir, 1); x.rotate(ang);
  caja(x, -34, -11, 130, 22, 11); x.fillStyle = '#4A3A34'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#1E1614'; x.stroke();
  x.beginPath(); x.moveTo(84, -8); x.quadraticCurveTo(96, 50, 150, 50); x.lineTo(226, 50); x.quadraticCurveTo(280, 50, 292, -8); x.closePath(); x.fillStyle = '#4C5058'; x.fill(); x.lineWidth = 4.6; x.strokeStyle = '#1E1C20'; x.stroke();
  disco(x, 188, -8, 104, 26, '#33363D', 4.6);
  if (dentro) { x.translate(188, -18); dentro(); }
  x.restore();
};
const movil = (x: X, rot: number, luz = 1) => { x.save(); x.rotate(rot); mueble(x, -36, -76, 72, 138, 13, '#26282D', 4); caja(x, -29, -68, 58, 122, 8); x.fillStyle = mz('#26282D', '#FFF3DC', luz); x.fill(); x.restore(); };
const vaso = (x: X) => { x.save(); x.beginPath(); x.moveTo(-30, -58); x.lineTo(-23, 40); x.quadraticCurveTo(0, 48, 23, 40); x.lineTo(30, -58); x.closePath(); x.fillStyle = 'rgba(255,255,255,0.45)'; x.fill(); x.save(); x.clip(); x.fillStyle = al('#E2764F', 0.85); x.fillRect(-40, -26, 80, 90); x.restore(); x.lineWidth = 4; x.strokeStyle = '#6B5A50'; x.stroke(); x.restore(); };
const vapor = (x: X, cx: number, cy: number, t: number, c = '#FFFFFF', a = 0.5, n = 3, alto = 150) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 30, l: XY[] = Array.from({ length: 7 }, (_, j): XY => [cx + o + sin(t * 1.8 + j * 0.9 + i * 2) * (4 + j * 2.6), cy - (j * alto) / 6]); lapiz(x).tinta(curva(l, 5), 13, al(c, a * (0.75 + 0.25 * sin(t * 1.3 + i))), 0.1, 0.05); } };
const humareda = (x: X, cx: number, cy: number, t: number, fuerza: number) => { for (let i = 0; i < 26; i++) { const v = (t * 0.42 + azar(i)) % 1, r = (26 + 120 * v) * (0.6 + fuerza * 0.6), a = fuerza * sin(PI * v) * 0.5; halo(x, cx + (azar(i + 9) - 0.5) * 260 * v + sin(t + i) * 14, cy - v * 560, r * 1.25, '#8E8782', max(0, min(1, a * 1.15))); } };
const rotulo = (x: X, a: string, b: string, k: number, c = '#F6F1E4') => {
  if (k <= 0) return;
  x.save(); x.globalAlpha = k; x.translate(26 - 24 * (1 - k), 166); x.textAlign = 'left'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(28,18,18,0.72)'; x.lineWidth = 9; x.fillStyle = c;
  x.font = '700 58px Caveat'; x.strokeText(a, 0, 0); x.fillText(a, 0, 0); x.font = '700 36px Caveat'; x.lineWidth = 8; x.strokeText(b, 2, 40); x.fillText(b, 2, 40); x.restore();
};
/** ventana: marco y lo que se ve dentro */
const ventana = (x: X, a: number, b: number, w: number, h: number, c: string, fuera: () => void, cruz = true) => {
  x.save(); caja(x, a, b, w, h, 10); x.clip(); fuera(); x.restore();
  const g = 15; x.lineWidth = g + 7; x.strokeStyle = T(c); caja(x, a, b, w, h, 10); x.stroke(); x.lineWidth = g; x.strokeStyle = c; x.stroke();
  if (cruz) for (const [d, e] of [[T(c), 15], [c, 9]] as const) { x.lineWidth = e; x.strokeStyle = d; x.beginPath(); x.moveTo(a + w / 2, b + 8); x.lineTo(a + w / 2, b + h - 8); x.stroke(); }
  mueble(x, a - 26, b + h + 2, w + 52, 24, 6, c);
};

// ───────── cielos ─────────
const berlin = (x: X, t: number, a: number, b: number, w: number, h: number) => {
  x.fillStyle = grad(x, b, b + h, '#141D3A', '#27375F', '#5A5F86'); x.fillRect(a, b, w, h);
  for (let i = 0; i < 30; i++) { x.globalAlpha = 0.4 + 0.5 * azar(i + 3) * (0.6 + 0.4 * sin(t * 2 + i)); x.fillStyle = '#FFF6DC'; x.beginPath(); x.arc(a + azar(i) * w, b + azar(i + 50) * h * 0.55, 1.4 + azar(i + 7) * 1.6, 0, 7); x.fill(); } x.globalAlpha = 1;
  // la torre de la tele y los tejados
  x.fillStyle = '#1B2443'; const tx = a + w * 0.74; x.beginPath(); x.moveTo(tx - 7, b + h); x.lineTo(tx - 2.5, b + h * 0.3); x.lineTo(tx, b + h * 0.08); x.lineTo(tx + 2.5, b + h * 0.3); x.lineTo(tx + 7, b + h); x.fill(); x.beginPath(); x.arc(tx, b + h * 0.36, 15, 0, 7); x.fill(); x.fillStyle = '#E2764F'; x.beginPath(); x.arc(tx, b + h * 0.08, 2.5 + 1.5 * max(0, sin(t * 3)), 0, 7); x.fill();
  for (let i = 0; i < 7; i++) { const bw = w / 6, bx = a - 10 + i * bw * 0.92, bh = h * (0.24 + 0.2 * azar(i + 31)), y = b + h - bh, c = i % 2 ? '#222C4E' : '#2B365B'; x.fillStyle = c; x.beginPath(); x.moveTo(bx, b + h); x.lineTo(bx, y); x.lineTo(bx + bw / 2, y - 26); x.lineTo(bx + bw, y); x.lineTo(bx + bw, b + h); x.fill(); for (let j = 0; j < 8; j++) if (azar(i * 9 + j) > 0.45) { x.fillStyle = al('#F7C96B', 0.85); x.fillRect(bx + 10 + (j % 2) * (bw * 0.42), y + 12 + Math.floor(j / 2) * 30, 13, 17); } }
  for (let i = 0; i < 60; i++) { const v = 30 + 50 * azar(i + 60), y = b + ((azar(i) * h + t * v) % h); x.fillStyle = al('#FFFFFF', 0.85); x.beginPath(); x.arc(a + ((azar(i + 100) * w + sin(t * 0.8 + i) * 16 + w) % w), y, 1.8 + 2.6 * azar(i + 70), 0, 7); x.fill(); }
};
const nube = (x: X, cx: number, cy: number, e: number, c: string) => { x.fillStyle = c; for (const [a, b, r] of [[-60, 6, 34], [-22, -14, 46], [30, -8, 40], [66, 8, 28]]) { x.beginPath(); x.arc(cx + a * e, cy + b * e, r * e, 0, 7); x.fill(); } x.beginPath(); x.roundRect(cx - 92 * e, cy + 4 * e, 186 * e, 36 * e, 18 * e); x.fill(); };
const buenosAires = (x: X, t: number, a: number, b: number, w: number, h: number) => {
  x.fillStyle = grad(x, b, b + h, '#5FB2D6', '#A9DCE6', '#F6EBCB'); x.fillRect(a, b, w, h);
  halo(x, a + w * 0.78, b + h * 0.2, h * 0.5, '#FFF3C4', 0.95); disco(x, a + w * 0.78, b + h * 0.2, 27, 27, '#FFE79A', 0);
  nube(x, a + ((w * 0.2 + t * 9) % (w + 200)) - 60, b + h * 0.22, 0.8, 'rgba(255,255,255,0.9)');
  const cs = ['#E2A24F', '#D9705A', '#F0D9A8', '#6FA8A0', '#E9C46A'];
  for (let i = 0; i < 6; i++) { const bw = w / 5, bx = a - 14 + i * bw * 0.94, bh = h * (0.28 + 0.18 * azar(i + 12)), c = cs[i % 5]; x.fillStyle = c; x.fillRect(bx, b + h - bh, bw, bh); x.fillStyle = mz(c, '#2A1B3A', 0.18); x.fillRect(bx + bw * 0.78, b + h - bh, bw * 0.22, bh); x.fillRect(bx, b + h - bh, bw, 8); for (let j = 0; j < 4; j++) { x.fillStyle = al('#3B5B7A', 0.75); x.fillRect(bx + 12 + (j % 2) * bw * 0.36, b + h - bh + 24 + (j >> 1) * 44, 16, 26); } }
  for (const [d, r] of [[-0.02, 62], [0.12, 46], [1.0, 58]]) disco(x, a + w * d, b + h * 1.0 + sin(t * 1.5 + d * 9) * 2, r, r, '#5E8A57', 0);
};
const cadiz = (x: X, t: number, a: number, b: number, w: number, h: number, noche = false) => {
  if (noche) { cadiz(x, t, a, b, w, h); x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#34497E'; x.fillRect(a, b, w, h); x.restore(); disco(x, a + w * 0.4, b + h * 0.24, 25, 25, '#FFF3CF', 0); halo(x, a + w * 0.4, b + h * 0.24, 120, '#FFF3CF', 0.45); return; }
  x.fillStyle = grad(x, b, b + h * 0.62, '#5C7FA8', '#F0A768', '#FAD58C'); x.fillRect(a, b, w, h);
  halo(x, a + w * 0.4, b + h * 0.52, h * 0.5, '#FFE9A8', 0.9); disco(x, a + w * 0.4, b + h * 0.52, 34, 34, '#FFE08A', 0);
  x.fillStyle = grad(x, b + h * 0.6, b + h, '#E39A5E', '#3E7F92', '#2E6478'); x.fillRect(a, b + h * 0.6, w, h * 0.4);
  for (let i = 0; i < 16; i++) { const y = b + h * (0.63 + 0.35 * azar(i + 4)), l = 20 + 46 * azar(i); x.globalAlpha = 0.5 + 0.4 * sin(t * 1.7 + i); x.fillStyle = '#FFE9B8'; x.beginPath(); x.roundRect(a + w * (0.4 + (azar(i + 80) - 0.5) * 0.8) + sin(t + i) * 8, y, l, 4, 2); x.fill(); } x.globalAlpha = 1;
  const bx = a + w * 0.72 + sin(t * 0.3) * 10, by = b + h * 0.63 + sin(t * 1.4) * 2; x.fillStyle = '#FFF8EA'; x.beginPath(); x.moveTo(bx, by - 48); x.lineTo(bx + 28, by - 6); x.lineTo(bx, by - 6); x.fill(); x.fillStyle = '#C9543A'; x.beginPath(); x.moveTo(bx - 24, by - 3); x.lineTo(bx + 32, by - 3); x.lineTo(bx + 20, by + 9); x.lineTo(bx - 14, by + 9); x.fill();
};

// ───────── las tres casas (solo el fondo; x0..x1 por si va en una franja) ─────────
const azulejos = (x: X, y0: number, y1: number, c: string, l: string, s = 60) => { x.fillStyle = c; x.fillRect(-300, y0, 1400, y1 - y0); x.strokeStyle = l; x.lineWidth = 2.4; x.beginPath(); for (let a = -300; a < 1100; a += s) { x.moveTo(a, y0); x.lineTo(a, y1); } for (let b = y0; b <= y1; b += s) { x.moveTo(-300, b); x.lineTo(1100, b); } x.stroke(); };
const estante = (x: X, a: number, b: number, w: number, c: string, cosas: [string, number, number][]) => { let p = a + 16; for (const [k, bw, bh] of cosas) { mueble(x, p, b - bh, bw, bh, min(bw, bh) * 0.22, k, 3); p += bw + 9; } mueble(x, a, b, w, 15, 4, c); };
const planta = (x: X, cx: number, cy: number, e: number, t: number) => { x.save(); x.translate(cx, cy); x.scale(e, e); const { tela } = lapiz(x); for (const [r, l] of [[-1.05, 88], [-0.5, 120], [0, 132], [0.5, 116], [1.05, 86]]) { x.save(); x.rotate(r + 0.03 * sin(t * 1.4 + r * 4)); tela(curva([[0, 0], [-20, -l * 0.5], [0, -l], [20, -l * 0.5], [0, 0]], 7), r < 0.2 ? '#6F9A62' : '#5B8453', undefined, 3.4); x.restore(); } tela([[-38, -6], [38, -6], [28, 58], [-28, 58]], '#C8794F', undefined, 3.4); x.restore(); };
const lampara = (x: X, cx: number, largo: number, c: string, t: number, luz = 0.5) => { x.save(); x.translate(cx, -60); x.rotate(0.012 * sin(t * 1.2)); x.lineWidth = 4; x.strokeStyle = '#2C2424'; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, largo); x.stroke(); halo(x, 0, largo + 62, 420, '#FFDFA0', luz); disco(x, 0, largo + 56, 20, 16, '#FFF2C6', 0); lapiz(x).tela(curva([[-14, largo], [-56, largo + 26], [-74, largo + 58], [74, largo + 58], [56, largo + 26], [14, largo]], 5), c, undefined, 3.6); x.restore(); };

const casaLeo = (x: X, t: number, _n = false) => {
  lleno(x, grad(x, 0, 1100, '#2F4A5C', '#3F6073', '#38566A'));
  azulejos(x, 760, 1010, '#44687A', al('#22394A', 0.5));
  ventana(x, 60, 250, 330, 440, '#D8CDB8', () => berlin(x, t, 60, 250, 330, 440));
  estante(x, 470, 470, 260, '#8C6246', [['#C9543A', 40, 62], ['#EFE6D2', 34, 48], ['#D9A23F', 46, 74], ['#6F8A5B', 32, 54]]);
  estante(x, 500, 640, 240, '#8C6246', [['#EFE6D2', 60, 30], ['#54799C', 44, 60], ['#EFE6D2', 34, 40]]);
  lampara(x, 560, 250, '#C9543A', t, 0.42);
};
const casaVera = (x: X, t: number, _n = false) => {
  lleno(x, grad(x, 0, 1100, '#F6D58F', '#F3C46F', '#EDB45C'));
  azulejos(x, 770, 1010, '#F7ECD2', al('#D9A26A', 0.5));
  ventana(x, 330, 240, 340, 440, '#4F9C98', () => buenosAires(x, t, 330, 240, 340, 440));
  estante(x, -10, 420, 250, '#B8764A', [['#4F9C98', 40, 60], ['#C9543A', 50, 44], ['#F7ECD2', 36, 66], ['#6F8A5B', 38, 40]]);
  planta(x, 96, 640, 0.95, t); mueble(x, -10, 698, 230, 15, 4, '#B8764A');
  x.save(); x.globalAlpha = 0.16; x.fillStyle = '#FFFBE6'; x.beginPath(); x.moveTo(330, 260); x.lineTo(670, 260); x.lineTo(420, 1280); x.lineTo(-140, 1280); x.fill(); x.restore();
};
const casaCarmen = (x: X, t: number, noche = false) => {
  lleno(x, grad(x, 0, 1100, '#F2E3C9', '#EBCFA6', '#E3BE90'));
  ventana(x, 50, 250, 300, 430, '#FBF5E6', () => cadiz(x, t, 50, 250, 300, 430, noche));
  // fotos de la familia
  for (const [i, [a, b, w, h, c]] of ([[440, 250, 130, 160, '#B8764A'], [584, 290, 96, 124, '#6F8A5B'], [500, 450, 104, 104, '#54799C']] as [number, number, number, number, string][]).entries()) { mueble(x, a, b, w, h, 6, c); x.save(); caja(x, a + 13, b + 13, w - 26, h - 26, 3); x.fillStyle = '#FBF1DC'; x.fill(); x.clip(); x.translate(a + w / 2, b + h * 0.72); x.scale(0.26, 0.26); dibujarPersonaje(x, [LEO, VERA, CARMEN][i], { ...poseDe('guina', 0), boca: 2 }); x.restore(); }
  azulejos(x, 800, 1010, '#F8F3E4', al('#54799C', 0.35), 54);
  for (let a = -300; a < 1100; a += 108) for (const s of [0, 1]) { x.save(); x.translate(a + 27 + s * 54, 827 + s * 54); x.rotate(PI / 4); x.fillStyle = al('#54799C', 0.55); x.fillRect(-10, -10, 20, 20); x.restore(); }
  planta(x, 652, 740, 0.8, t); 
};
const encimera = (x: X, c: string, y = 1000) => { mueble(x, -400, y + 34, 1600, 500, 0, mz(c, '#2A1B1A', 0.3)); mueble(x, -400, y, 1600, 44, 8, c); x.fillStyle = al('#FFFFFF', 0.25); x.fillRect(-400, y + 7, 1600, 6); for (const a of [-60, 240, 540]) { caja(x, a, y + 80, 250, 260, 10); x.lineWidth = 3; x.strokeStyle = al('#1E1210', 0.35); x.stroke(); } };
/** la luz del sitio sobre todo lo que hay delante */
const ambiente = (x: X, c: string, a: number, modo: GlobalCompositeOperation) => { x.save(); x.globalCompositeOperation = modo; x.globalAlpha = a; lleno(x, c); x.restore(); };
const vineta = (x: X, a = 0.4) => { const g = x.createRadialGradient(360, 600, 420, 360, 640, 900); g.addColorStop(0, 'rgba(20,10,16,0)'); g.addColorStop(1, `rgba(20,10,16,${a})`); x.fillStyle = g; x.fillRect(0, 0, ANCHO, ALTO); };

/** el reto, como sale en la app */
const tarjeta = (x: X, cx: number, cy: number, e: number, rot = 0) => {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(e, e);
  x.shadowColor = 'rgba(20,12,10,0.4)'; x.shadowBlur = 40; x.shadowOffsetY = 14; caja(x, -230, -140, 460, 280, 30); x.fillStyle = '#FFFDF7'; x.fill(); x.shadowColor = 'transparent';
  x.fillStyle = '#C9543A'; caja(x, -200, -112, 148, 38, 19); x.fill(); x.fillStyle = '#FFFDF7'; x.font = '600 20px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Reto nuevo', -126, -92);
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#1D1F22'; x.font = '700 50px Caveat'; x.fillText('La tortilla', -200, -18); x.fillText('de Carmen', -200, 30);
  x.save(); x.translate(136, -20); tortilla(x, 66); x.restore();
  x.fillStyle = '#1D1F22'; caja(x, -200, 62, 400, 52, 26); x.fill(); x.fillStyle = '#FFFDF7'; x.font = '600 22px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('Me apunto', 0, 96); x.restore();
};

// ───────── escenas ─────────
let punta: XY = [0, 0]; // dónde está la sartén de Vera (para la tortilla que vuela)
const apunta = (x: X, a: number, b: number) => { const m = x.getTransform(), o = base.inverse().multiply(m); punta = [o.a * a + o.c * b + o.e, o.b * a + o.d * b + o.f]; };
let base = new DOMMatrix();
let lienzo: HTMLCanvasElement | null = null;

const escenaLeo = (x: X, t: number, P: PlanCorto) => {
  const u = sua(P.idea - 0.1, P.idea + 0.7, t), z = sua(P.vuelo - 0.6, P.vuelo + 0.5, t), z0 = 1.18 - 0.1 * sua(0, P.idea, t);
  camara(x, mezcla(360, 225, z), mezcla(660 - 20 * (1 - u), 470, z), z0 + 3.4 * z * z, () => {
    casaLeo(x, t);
    const triste: Pose = { ...calma(t), giro: -0.7, giroCabeza: -0.25, inclina: -5 + sin(t), v: -0.15, cejas: -0.5, boca: 1, mirarX: -0.8, bd: [18, -30], bi: [16, -20], torso: -3 };
    const idea: Pose = { ...calma(t), giro: 0.12, inclina: 5, v: -0.5 + 0.3 * sua(P.f[1][0] + 1.6, P.f[1][0] + 2, t), mirarY: 0.8, mirarX: 0.5, cejas: 0.9, boca: 2, bd: [26, -150], fd: [30, 0], md: 'palma', zd: 1, bi: [44, -98], mi: 'puno', zi: 1, cosaD: (y) => movil(y, -0.12) };
    pers(x, LEO, entrePoses(triste, idea, u), 430, 600, 0.82);
    encimera(x, '#A9764E');
    // unos fideos de sobre
    lapiz(x).tela([[96, 900], [212, 900], [196, 1004], [112, 1004]], '#EFE6D2', () => { x.fillStyle = '#C9543A'; x.fillRect(80, 930, 160, 34); }, 3.8); disco(x, 154, 900, 58, 13, '#E9C878', 3.8); vapor(x, 154, 890, t, '#FFFFFF', 0.35);
    ambiente(x, '#4A5C94', 0.3 * (1 - 0.45 * u), 'multiply'); halo(x, 560, 300, 640, '#FFC978', 0.2 + 0.08 * u);
  });
  const c = sua(P.f[1][0] + 1.1, P.f[1][0] + 1.7, t), v = sua(P.vuelo - 0.35, P.vuelo + 0.35, t);
  if (c > 0) tarjeta(x, mezcla(mezcla(560, 360, c), 330, v), mezcla(mezcla(760, 400, c), 520, v) + 8 * sin(t * 2), (0.1 + 0.9 * c + 0.08 * sin(PI * c)) * (1 - 0.72 * v), mezcla(0.3 * (1 - c), -0.2, v));
  rotulo(x, 'Berlín', 'martes, 21:04', sua(0.7, 1.4, t) * (1 - sua(P.idea, P.idea + 0.5, t)));
};

const escenaVuelo = (x: X, t: number, P: PlanCorto) => {
  const k = k01(P.vuelo, P.vera, t), d = sua(0.15, 0.8, k), H = 960;
  lleno(x, grad(x, 0, H, mz('#141D3A', '#5FB2D6', d), mz('#27375F', '#A9DCE6', d), mz(mz('#5A5F86', '#F0A768', sin(PI * d)), '#F6EBCB', d)));
  for (let i = 0; i < 70; i++) { x.globalAlpha = (1 - d) * (0.3 + 0.7 * azar(i)); x.fillStyle = '#FFF6DC'; x.beginPath(); x.arc(((azar(i + 5) * 900 - k * 200) + 900) % 900, azar(i + 40) * 760, 2 + 2 * azar(i + 9), 0, 7); x.fill(); } x.globalAlpha = 1;
  disco(x, 640 - 200 * k, mezcla(1150, 270, d), 62, 62, '#FFE79A', 0); halo(x, 640 - 200 * k, mezcla(1150, 270, d), 400, '#FFF0BE', 0.8 * d);
  for (let i = 0; i < 7; i++) nube(x, ((azar(i) * 1500 - k * (900 + 900 * azar(i + 3)) + 3000) % 1300) - 280, 160 + i * 112, 0.8 + 0.7 * azar(i + 8), al(mz('#6E7BA6', '#FFFFFF', d), 0.85));
  x.fillStyle = grad(x, H, ALTO, mz('#1E2C54', '#4FA3B8', d), mz('#121B38', '#2E7389', d)); x.fillRect(0, H, ANCHO, 400);
  for (let i = 0; i < 26; i++) { x.fillStyle = al('#FFFFFF', 0.28); x.beginPath(); const y = H + 14 + 290 * azar(i) ** 1.4; x.roundRect(((azar(i + 20) * 1200 - k * (y - H + 80) * 9) % 1000 + 1000) % 1000 - 140, y, 60 + (y - H) * 0.4, 4 + (y - H) * 0.012, 3); x.fill(); }
  const px = mezcla(330, 380, k) + 30 * sin(k * 7), py = 520 - 130 * sin(PI * k) + 14 * sin(t * 6), l: XY[] = Array.from({ length: 12 }, (_, i): XY => [px - 30 - i * 44, py + 20 + sin(t * 6 - i * 0.5) * (6 + i * 2) + i * 5]);
  lapiz(x).tinta(curva(l, 4), 15, al('#FFF7DE', 0.75), 1, 0); tarjeta(x, px, py, mezcla(0.28, 0.42, sin(PI * k)), -0.2 + 0.1 * sin(t * 5));
};

const escenaVera = (x: X, t: number, P: PlanCorto) => {
  const e = 1 - sua(P.vera - 0.05, P.vera + 0.75, t), v = P.f[2][0];
  camara(x, mezcla(360, 500, e), mezcla(650, 460, e), 1.1 + 0.05 * k01(P.vera, P.humo, t) + 3.2 * e * e, () => {
    casaVera(x, t);
    const a = sua(v + 0.2, v + 0.7, t), mira: Pose = { ...calma(t, 1), giro: 0.1, mirarY: 0.8, mirarX: -0.6, v: -0.4, boca: 2, cejas: 0.7, inclina: -5, bi: [26, -150], fi: [30, 0], mi: 'palma', zi: 1, cosaI: (y) => movil(y, 0.12) };
    pers(x, VERA, entrePoses(mira, { ...poseDe('celebra', t - v), cosaI: a < 0.5 ? mira.cosaI : undefined }, a), 330, 640, 0.8);
    encimera(x, '#D98A5B'); ambiente(x, '#FFE3A0', 0.18, 'multiply');
  });
  const n = sua(P.vera + 0.35, P.vera + 0.8, t) * (1 - sua(v + 0.5, v + 0.9, t)); if (n > 0) tarjeta(x, mezcla(420, 380, n), 330 - 40 * (1 - n), 0.75 * n, -0.05);
  // confeti
  const c = t - v - 0.5; if (c > 0) for (let i = 0; i < 46; i++) { const g = azar(i) * PI, s = 420 + 520 * azar(i + 9), y = 520 - sin(g) * s * c + 620 * c * c; x.save(); x.globalAlpha = 1 - sua(1.5, 2.3, c); x.translate(330 + cos(g) * s * c * 0.8, y); x.rotate(c * 6 + i); x.fillStyle = ['#C9543A', '#4F9C98', '#F4F0E6', '#54799C', '#E9B23F'][i % 5]; x.fillRect(-7, -4, 15, 9); x.restore(); }
  rotulo(x, 'Buenos Aires', 'el mismo martes, 17:04', sua(v + 0.7, v + 1.2, t), '#FFFDF2');
};

const escenaHumo = (x: X, t: number, P: PlanCorto) => {
  const u = t - P.humo, s = sua(P.f[3][0] + 0.3, P.f[3][0] + 0.55, t), sus = max(0, sin(PI * k01(P.f[3][0] + 0.3, P.f[3][0] + 0.75, t)));
  camara(x, 360, 660, 1.14 + 0.06 * u / 3, () => {
    casaLeo(x, t);
    const agita = sin(t * 15), sarta = (y: X) => sarten(y, 1, -0.06 + 0.02 * agita * s, () => tortilla(y, 80, 0.86));
    const alegre: Pose = { ...calma(t), giro: 0.15, giroCabeza: -0.5, boca: 2, cejas: 0.5, mirarX: -0.8, inclina: -4, bd: [6, 30], md: 'puno', zd: 1, cosaD: sarta, bi: [44, -98], mi: 'puno', zi: 1 };
    const susto: Pose = { ...alegre, giro: 0.3, giroCabeza: 0.1, boca: 4, cejas: 1.4, mirarX: 0.9, mirarY: 0.6, inclina: 5, salto: -26 * sus, estira: 0.03 * sus, bi: [62, -150 + 20 * agita], fi: [40, 0], mi: 'palma', zi: 1, torso: -6 };
    pers(x, LEO, entrePoses(alegre, susto, s), 235, 600, 0.82);
    encimera(x, '#A9764E'); ambiente(x, '#4A5C94', 0.18, 'multiply'); halo(x, 560, 300, 640, '#FFC978', 0.26);
    humareda(x, 548, 915, t, 0.35 + 0.75 * s);
  });
  rotulo(x, 'Berlín', 'intento número 1', sua(P.humo + 0.3, P.humo + 0.8, t));
  const f = sua(P.lanza - 0.55, P.lanza, t); if (f > 0) { x.fillStyle = al('#EDE7DD', f); x.fillRect(0, 0, ANCHO, ALTO); }
};

const escenaLanza = (x: X, t: number, P: PlanCorto) => {
  const s0 = P.sube, s1 = P.cae, sube = sua(s0, s0 + 0.55, t) * (1 - sua(s1 - 0.5, s1 + 0.05, t)), aire = t > s0 && t < s1, plaf = t >= s1, g = t - s1;
  const toma = sua(s0 - 0.6, s0 - 0.12, t) * (1 - sua(s0 - 0.12, s0 + 0.04, t)), tiembla = plaf ? sin(g * 38) * 0.02 * Math.exp(-g * 5) : 0;
  camara(x, 360, 640 - 620 * sube, 1.12, () => {
    casaVera(x, t);
    if (sube > 0) { x.fillStyle = grad(x, -900, 40, '#D98A4B', '#F6D58F'); x.fillRect(-300, -900, 1400, 940); lampara(x, 210, 20, '#4F9C98', t, 0.25); }
    const llena = !aire && !plaf, sar = (y: X) => { sarten(y, 1, -0.05 + 0.3 * toma - 0.35 * sua(s0 - 0.1, s0 + 0.05, t) * (1 - sua(s0 + 0.1, s0 + 0.5, t)), llena ? () => tortilla(y, 82) : undefined); apunta(y, 188, -30); };
    const lista: Pose = { ...calma(t, 1), giro: 0.18, boca: 2, cejas: 0.8, inclina: 5 + 2 * sin(t * 3), mirarX: 0.7, mirarY: 0.4, guino: t > P.f[4][0] + 0.5 && t < P.f[4][0] + 1.1, cadera: 10 * sin(t * 3.4), torso: -5 * sin(t * 3.4), bd: [6, 30 - 14 * toma + 40 * sua(s0 - 0.1, s0 + 0.03, t) * (1 - sua(s0 + 0.1, s0 + 0.5, t))], md: 'puno', zd: 1, cosaD: sar, bi: [44, -98], mi: 'puno', zi: 1, salto: 10 * toma };
    const arriba: Pose = { ...lista, guino: false, cadera: 0, torso: 0, v: 1, mirarY: -1, mirarX: 0.1, boca: 4, cejas: 1.4, inclina: 0, bi: [50, 100], mi: 'palma', zi: 0 };
    const tras: Pose = { ...lista, guino: false, cadera: 0, torso: 0, boca: g > 0.9 ? 2 : 5, cejas: g > 0.9 ? 0.6 : 0.1, mirarX: 0, mirarY: g < 0.8 ? -1 : 0, inclina: 0, v: 0, ojos: g < 0.16 ? 3 : 1, giro: 0.05, estira: -0.05 * Math.exp(-g * 9), bi: [20, 8], mi: 'mano', zi: 0, bd: [6, 30] };
    const q = plaf ? tras : entrePoses(lista, arriba, sua(s0 + 0.05, s0 + 0.4, t)), vx = 265, vy = 640, es = 0.8;
    pers(x, VERA, q, vx, vy, es);
    if (plaf) { // de sombrero
      x.save(); x.translate(vx, vy - 292 * es + 5 + 24 * (1 - Math.exp(-g * 9))); x.rotate(-0.07 + tiembla * 2); const y = x, w = 150 * es; tortilla(y, w * (1 + 0.1 * Math.exp(-g * 8)), 0, 0.3);
      for (const [a, l] of [[-0.75, 26], [-0.3, 40], [0.35, 32], [0.78, 22]]) { const h = l * (1 + 0.1 * sin(t * 2 + a)) * sua(0, 0.25, g); lapiz(y).tela(curva([[a * w - 14, 34], [a * w - 9, 38 + h], [a * w, 44 + h], [a * w + 9, 38 + h], [a * w + 14, 34]], 5), '#D9A640', undefined, 3.4); }
      x.restore();
    }
    encimera(x, '#D98A5B'); ambiente(x, '#FFE3A0', 0.18, 'multiply');
    if (aire) { const k = k01(s0, s1, t), h = 4 * k * (1 - k), px = mezcla(punta[0] || 548, vx, sua(0.1, 1, k)), py = mezcla(900, vy - 230, k) - 1010 * h; x.save(); x.translate(px, py); x.rotate(k * PI * 4); x.scale(1, 0.55 + 0.75 * Math.abs(sin(k * 9))); tortilla(x, 74); x.restore(); for (let i = 0; i < 3; i++) lapiz(x).raya([[px - 40 + i * 40, py + 90 + 30 * i], [px - 40 + i * 40, py + 190]], 5, al('#FFFFFF', 0.6 * (1 - k) * sua(0.02, 0.1, k))); }
  });
  rotulo(x, 'Buenos Aires', 'intento número 1', sua(P.lanza + 0.4, P.lanza + 0.9, t) * (1 - sube), '#FFFDF2');
  const f = 1 - sua(P.lanza, P.lanza + 0.6, t); if (f > 0) { x.fillStyle = al('#EDE7DD', f); x.fillRect(0, 0, ANCHO, ALTO); }
};

const ondaAudio = (x: X, t: number, x0: number, x1: number, cy: number, amp: number, w: number, c: string) => { const l: XY[] = []; for (let a = x0; a <= x1; a += 5) { const u = (a - x0) / max(1, x1 - x0); l.push([a, cy + amp * sin(a * 0.055 - t * 9) * (0.55 + 0.45 * sin(a * 0.021 + t * 3)) * sin(PI * min(1, u * 1.3 + 0.05))]); } x.lineCap = x.lineJoin = 'round'; x.lineWidth = w; x.strokeStyle = c; x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); };

const escenaCarmen = (x: X, t: number, P: PlanCorto) => {
  const s = sua(P.foto + 0.25, P.foto + 1.0, t), graba = sua(P.f[6][0] + 1.5, P.f[6][0] + 2, t), q0 = poseDe('rie', t);
  camara(x, 360, 670, 1.16 - 0.06 * s, () => {
    casaCarmen(x, t);
    const conMovil = (y: X) => movil(y, 0.1);
    const rie: Pose = { ...q0, inclina: 5 * sin(t * 3.6), bd: [30, -118], md: 'mano', zd: 1, bi: [40, -170], fi: [30, 0], mi: 'palma', zi: 1, cosaI: conMovil, giro: -0.1 };
    const habla: Pose = { ...poseDe('habla', t), giro: -0.12, bi: [26, -186], fi: [44, -20], mi: 'palma', zi: 1, cosaI: conMovil, cejas: 0.9, boca: poseDe('habla', t).boca };
    pers(x, CARMEN, entrePoses(rie, habla, graba), 390, 640, 0.84);
    encimera(x, '#C79A6A'); ambiente(x, '#FFC98A', 0.22, 'multiply');
  });
  if (graba > 0) { x.save(); x.globalAlpha = graba * (1 - sua(P.onda, P.onda + 0.3, t)); x.shadowColor = 'rgba(20,12,10,0.35)'; x.shadowBlur = 26; caja(x, 130, 1010, 460, 84, 42); x.fillStyle = '#FFFDF7'; x.fill(); x.shadowColor = 'transparent'; disco(x, 174, 1052, 25, 25, '#C9543A', 0); x.fillStyle = '#FFFDF7'; x.beginPath(); x.moveTo(167, 1040); x.lineTo(186, 1052); x.lineTo(167, 1064); x.fill();
    const k = k01(P.f[6][0] + 1.7, P.f[6][1] + 0.6, t); for (let i = 0; i < 34; i++) { const h = 8 + 42 * azar(i) * (0.7 + 0.3 * sin(t * 8 + i)); x.fillStyle = i / 34 < k ? '#C9543A' : '#D9CFC0'; caja(x, 214 + i * 8.4, 1052 - h / 2, 5, h, 2.5); x.fill(); } x.fillStyle = '#1D1F22'; x.font = '600 24px Inter, sans-serif'; x.textAlign = 'right'; const sg = Math.round(k * 122); x.fillText(`${Math.floor(sg / 60)}:${String(sg % 60).padStart(2, '0')}`, 566, 1061); x.restore(); }
  // la foto que le llega
  if (s < 1 && lienzo) { const w = mezcla(ANCHO, 60, s), h = mezcla(ALTO, 118, s), cx = mezcla(360, 236, s), cy = mezcla(640, 700, s) - 120 * sin(PI * s), b = 26 * sin(PI * min(1, s * 1.6 + 0.12)); x.save(); x.translate(cx, cy); x.rotate(-0.16 * sin(PI * s * 0.8)); x.globalAlpha = 1 - sua(0.88, 1, s); x.shadowColor = 'rgba(20,12,10,0.4)'; x.shadowBlur = 40; x.fillStyle = '#FFFDF7'; x.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b); x.shadowColor = 'transparent'; x.drawImage(lienzo, -w / 2, -h / 2, w, h); x.restore(); }
  const fl = 1 - sua(P.foto, P.foto + 0.28, t); if (fl > 0) { x.fillStyle = al('#FFFFFF', fl); x.fillRect(0, 0, ANCHO, ALTO); }
  rotulo(x, 'Cádiz', 'miércoles, 18:05', sua(P.foto + 1.0, P.foto + 1.5, t) * (1 - sua(P.onda, P.onda + 0.3, t)), '#FFFDF2');
};

const MESA = 850;
const mesaPuesta = (x: X, t: number) => {
  x.fillStyle = '#F7EFDD'; x.fillRect(0, MESA, ANCHO, 500); x.fillStyle = al('#C9543A', 0.16); for (let a = 0; a < ANCHO; a += 72) x.fillRect(a, MESA, 36, 500); for (let b = MESA + 30; b < ALTO; b += 72) x.fillRect(0, b, ANCHO, 36);
  x.fillStyle = al('#7A4A2A', 0.18); x.fillRect(0, MESA, ANCHO, 16); x.lineWidth = 4.6; x.strokeStyle = '#6B4A3C'; x.beginPath(); x.moveTo(0, MESA); x.lineTo(ANCHO, MESA); x.stroke();
  for (const a of [120, 360, 600]) { disco(x, a, 965, 92, 30, '#FFFDF7', 4); disco(x, a, 963, 66, 20, '#F1E9DA', 0); }
  for (const [a, q] of [[120, 0.55], [360, 0], [600, 0.08]]) { x.save(); x.translate(a, 950); tortilla(x, 60, q); x.restore(); vapor(x, a, 935, t + a, '#FFFFFF', 0.3, 2, 100); }
};
const comensal = (x: X, i: number, t: number, P: PlanCorto) => {
  const m = t - P.junta, j = sua(0.9, 1.6, m), b = sua(P.brindis - 0.1, P.brindis + 0.5, t), f = sua(P.brindis + 1.6, P.brindis + 2.2, t);
  const p = [LEO, CARMEN, VERA][i], cx = [120, 360, 600][i], lado = [1, 0, -1][i], q = calma(t, i * 1.3);
  const come: Pose = { ...q, boca: 2, cejas: 0.4, mirarY: 0.6, v: -0.3, bd: [16, -30], bi: [16, -30] };
  const mira: Pose = { ...q, giro: lado * 0.35, giroCabeza: lado * 0.3 + (i === 1 ? 0.6 * sin(t * 1.7) : 0), boca: 3, cejas: 1, inclina: 4 * lado, bd: [18, -20], bi: [18, -20] };
  const alza = i === 0 ? { bd: [10, 90 + 3 * sin(t * 5)] as [number, number], md: 'puno' as const, zd: 1 as const, cosaD: vaso } : i === 2 ? { bi: [10, 90 + 3 * sin(t * 5 + 1)] as [number, number], mi: 'puno' as const, zi: 1 as const, cosaI: vaso } : { bd: [24, -118 + 3 * sin(t * 5)] as [number, number], md: 'puno' as const, zd: 1 as const, cosaD: vaso };
  const brinda: Pose = { ...mira, giroCabeza: 0, giro: lado * 0.15, ...alza, boca: i === 1 ? 3 : 2, ojos: i === 1 && f < 0.5 ? 3 : q.ojos };
  pers(x, p, entrePoses(entrePoses(come, mira, j), brinda, b), cx, 640 + [-14, 26, 6][i], 0.62);
};
const escenaMesa = (x: X, t: number, P: PlanCorto) => {
  const abre = sua(P.mesa - 0.35, P.mesa + 0.45, t), j = sua(P.junta + 0.35, P.junta + 1.5, t), ap = sua(P.brindis, P.brindis + 3, t);
  const fondos = [casaLeo, casaCarmen, casaVera], desvio = [230, 200, 490];
  camara(x, 360, 640 + 40 * ap, 1 + 0.05 * j + 0.05 * ap, () => {
    // la terraza que sale cuando se juntan
    lleno(x, grad(x, 0, MESA, '#27375F', '#8A6A84', '#F0A768'));
    for (let i = 0; i < 40; i++) { x.fillStyle = al('#FFF6DC', 0.3 + 0.6 * azar(i) * (0.6 + 0.4 * sin(t * 2 + i))); x.beginPath(); x.arc(azar(i + 6) * 720, azar(i + 60) * 430, 1.6 + 1.6 * azar(i + 2), 0, 7); x.fill(); }
    for (let i = 0; i < 9; i++) { const bw = 100, h = 90 + 120 * azar(i + 5), c = ['#3B4468', '#5A4E70', '#6B5670'][i % 3]; x.fillStyle = c; x.fillRect(i * 88 - 20, MESA - h, bw, h); for (let n = 0; n < 4; n++) if (azar(i * 5 + n) > 0.4) { x.fillStyle = al('#F7C96B', 0.8); x.fillRect(i * 88 + (n % 2) * 42, MESA - h + 18 + (n >> 1) * 40, 13, 18); } }
    for (const [y0, f] of [[150, 0], [250, 3]]) { const g = (a: number) => y0 + 70 * sin((PI * a) / 720) + 12 * sin(a * 0.02 + f); x.lineWidth = 3; x.strokeStyle = '#2C2430'; x.beginPath(); for (let a = -10; a <= 730; a += 10) x.lineTo(a, g(a)); x.stroke(); for (let a = 40; a < 720; a += 80) { halo(x, a, g(a) + 14, 60, '#FFD98A', 0.7); disco(x, a, g(a) + 14, 9, 11, '#FFF0BE', 0); } }
    // las tres cocinas, que se retiran hacia arriba
    for (let i = 0; i < 3; i++) { const y = -1000 * sua(0.12 * i, 0.64 + 0.12 * i, j); if (y > -990) { x.save(); x.beginPath(); x.rect(i * 240, y - 400, 240, MESA + 400); x.clip(); x.translate(i * 240 + 120 - desvio[i] * 0.86, y + 40); x.scale(0.86, 0.86); fondos[i](x, t, true); x.restore(); } }
    for (const i of [1, 0, 2]) comensal(x, i, t, P);
    if (j < 1) { x.save(); x.globalAlpha = 1 - sua(0, 0.3, j); x.fillStyle = '#FFFDF7'; for (const a of [240, 480]) x.fillRect(a - 5, -400 , 10, 400 + MESA); x.restore(); }
    mesaPuesta(x, t);
    ambiente(x, '#E08A5A', 0.16 * j, 'multiply'); halo(x, 360, 420, 620, '#FFCF87', 0.22 * j);
  });
  const h = sua(P.mesa + 0.4, P.mesa + 0.9, t) * (1 - sua(0, 0.3, j)); if (h > 0) for (const [a, c, r] of [[120, 'Berlín', '21:00'], [360, 'Cádiz', '21:00'], [600, 'Buenos Aires', '17:00']] as const) { x.save(); x.globalAlpha = h; x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(28,18,18,0.72)'; x.lineWidth = 8; x.fillStyle = '#FFFDF2'; x.font = '700 42px Caveat'; x.strokeText(c, a, 172); x.fillText(c, a, 172); x.font = '700 36px Caveat'; x.strokeText(r, a, 210); x.fillText(r, a, 210); x.restore(); }
  // se abre desde la línea del audio
  if (abre < 1) { const a = MESA * (1 - abre), b = MESA + (ALTO - MESA) * abre; x.save(); x.beginPath(); x.rect(0, 0, ANCHO, a); x.rect(0, b, ANCHO, ALTO - b); x.clip(); escenaCarmen(x, t, P); x.restore(); }
};

const escenaFinal = (x: X, t: number, P: PlanCorto) => {
  const u = t - P.clic, s = sua(0.15, 1.0, u);
  lleno(x, grad(x, 0, ALTO, '#1B1C20', '#141518')); halo(x, 360, 560, 620, '#E2764F', 0.22 * s);
  const w = mezcla(ANCHO, 470, s), h = mezcla(ALTO, 560, s), e = w / ANCHO, b = 24 * s;
  x.save(); x.translate(360, mezcla(640, 500, s)); x.rotate(-0.05 * s); x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 50 * s; x.fillStyle = '#FFFDF7'; x.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b + 74 * s); x.shadowColor = 'transparent';
  if (lienzo) { x.save(); x.beginPath(); x.rect(-w / 2, -h / 2, w, h); x.clip(); x.drawImage(lienzo, -w / 2, -mezcla(640, 610, s) * e, w, ALTO * e); x.restore(); }
  x.globalAlpha = sua(0.8, 1.2, u); x.fillStyle = '#1D1F22'; x.font = '600 38px Caveat'; x.textAlign = 'center'; x.fillText('domingo, 22 de noviembre', 0, h / 2 + b + 40); x.restore();
  const k = sua(1.0, 1.6, u); x.save(); x.globalAlpha = k; x.textAlign = 'center'; x.fillStyle = '#F6F1E4'; x.font = '700 68px Caveat'; x.fillText('Tres cocinas, una mesa', 360, 960 + 16 * (1 - k)); x.fillStyle = '#A9A79C'; x.font = '600 34px Caveat'; x.fillText('la semana de Los de siempre', 360, 1008 + 16 * (1 - k)); x.restore();
  const fl = 1 - sua(0, 0.3, u); if (fl > 0) { x.fillStyle = al('#FFFFFF', fl); x.fillRect(0, 0, ANCHO, ALTO); }
};

// ───────── montaje ─────────
const NOMBRES = ['Leo', 'Vera', 'Carmen'];
const subtitulo = (x: X, t: number, P: PlanCorto) => {
  const i = P.f.findIndex(([a, b]) => t >= a - 0.05 && t < b + 0.45); if (i < 0) return;
  const [a, b] = P.f[i], sale = 1 - sua(b + 0.2, b + 0.45, t), s = FRASES[i], dicho = s.length * min(1, ((t - a) / (b - a)) * 1.06);
  x.save(); x.font = '700 50px Caveat'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  const total = x.measureText(s).width, tope = total > 620 ? (total / Math.ceil(total / 620)) * 1.22 : 640; const filas: { w: string; o: number; x: number }[][] = [[]]; let an = 0, pos = 0; const anchos: number[] = [], sp = x.measureText(' ').width;
  for (const w of s.split(' ')) { const m = x.measureText(w).width; if (an + m > tope) { anchos.push(an - sp); filas.push([]); an = 0; } filas[filas.length - 1].push({ w, o: pos, x: an }); an += m + sp; pos += w.length + 1; } anchos.push(an - sp);
  const g = x.createLinearGradient(0, 1010, 0, ALTO); g.addColorStop(0, 'rgba(20,12,14,0)'); g.addColorStop(1, 'rgba(20,12,14,0.62)'); x.globalAlpha = sale * sua(a - 0.05, a + 0.2, t); x.fillStyle = g; x.fillRect(0, 1010, ANCHO, 270);
  filas.forEach((f, n) => { for (const p of f) { const o = max(0, min(1, (dicho - p.o) / 4 + 0.25)); if (o <= 0) continue; const y = 1172 + (n - (filas.length - 1) / 2) * 54 + 8 * (1 - o), px = 360 - anchos[n] / 2 + p.x; x.globalAlpha = o * sale; x.lineWidth = 9; x.strokeStyle = 'rgba(28,18,18,0.75)'; x.strokeText(p.w, px, y); x.fillStyle = NOMBRES.includes(p.w.replace(/[^\p{L}]/gu, '')) ? '#FFC36B' : '#FFFDF2'; x.fillText(p.w, px, y); } });
  x.restore();
};

const dibuja = (x: X, t: number, P: PlanCorto) => {
  if (t < P.vuelo + 0.3) escenaLeo(x, t, P); else if (t < P.vera) escenaVuelo(x, t, P); else if (t < P.humo) escenaVera(x, t, P); else if (t < P.lanza) escenaHumo(x, t, P);
  else if (t < P.foto) escenaLanza(x, t, P); else if (t < P.mesa - 0.35) escenaCarmen(x, t, P); else if (t < P.clic) escenaMesa(x, t, P); else escenaFinal(x, t, P);
};

let foto = '';
export function pintarCorto(x: X, t: number, P: PlanCorto) {
  base = x.getTransform();
  // las dos fotos fijas: Vera con su sombrero y la mesa del final
  const quiere = t >= P.clic ? 'mesa' : t >= P.foto && t < P.foto + 1.2 ? 'vera' : '';
  if (quiere && foto !== quiere) { foto = quiere; lienzo = document.createElement('canvas'); lienzo.width = ANCHO * 1.5; lienzo.height = ALTO * 1.5; const y = lienzo.getContext('2d')!; y.scale(1.5, 1.5); const b = base; base = y.getTransform(); dibuja(y, (quiere === 'mesa' ? P.clic : P.foto) - 0.02, P); base = b; }
  x.save(); x.beginPath(); x.rect(0, 0, ANCHO, ALTO); x.clip();
  dibuja(x, t, P);
  if (t > P.vuelo + 0.3 && t < P.vuelo + 0.6) velo(x, '#27375F', 1 - sua(P.vuelo + 0.3, P.vuelo + 0.6, t));
  if (t > P.vuelo && t < P.vuelo + 0.3) velo(x, '#27375F', sua(P.vuelo, P.vuelo + 0.3, t));
  if (t > P.vera - 0.3 && t < P.vera) velo(x, '#CDE9EA', sua(P.vera - 0.3, P.vera, t)); if (t >= P.vera && t < P.vera + 0.4) velo(x, '#CDE9EA', 1 - sua(P.vera, P.vera + 0.4, t));
  if (t > P.humo - 0.22 && t < P.humo + 0.22) velo(x, '#1B2030', 1 - Math.abs(t - P.humo) / 0.22);
  // el audio de Carmen se estira hasta ser el borde de la mesa
  const o = sua(P.onda - 0.1, P.onda + 0.9, t); if (o > 0 && t < P.mesa + 0.4) { x.globalAlpha = 1 - sua(P.mesa + 0.05, P.mesa + 0.4, t); ondaAudio(x, t, 360 - 380 * o, 360 + 380 * o, mezcla(1052, MESA, sua(0, 0.8, o)), 74 * (1 - sua(P.onda + 0.75, P.mesa - 0.3, t)), 15, '#FFFDF7'); ondaAudio(x, t, 360 - 380 * o, 360 + 380 * o, mezcla(1052, MESA, sua(0, 0.8, o)), 74 * (1 - sua(P.onda + 0.75, P.mesa - 0.3, t)), 8, '#C9543A'); x.globalAlpha = 1; }
  if (t < P.clic) vineta(x, 0.34);
  if (t < 0.8) velo(x, '#141518', 1 - sua(0, 0.8, t));
  subtitulo(x, t, P);
  x.restore();
}
const velo = (x: X, c: string, a: number) => { x.fillStyle = al(c, a); x.fillRect(0, 0, ANCHO, ALTO); };
