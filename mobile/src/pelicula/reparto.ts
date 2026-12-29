// El reparto: los personajes de cada persona por encima de la película del
// resumen, como pegatinas recortadas. La historia la cuentan las publicaciones;
// ellos se asoman, las señalan y comentan, sin taparlas nunca. Quién sale en
// cada una lo decide «repartir» (guion.ts); aquí se decide qué hace y se dibuja.
// Todo depende solo del segundo «t», como el resto de la película.

import { moodOf } from '@/lib/film';
import { dibujarPersonaje, entrePoses, poseDe, SUELO, type Gesto, type Pose } from '@/personaje/marioneta';
import { azar, max, mezcla, min, PI, sin, sua, T } from '@/personaje/pintura';
import type { Personaje } from '@/personaje/tipos';

import type { DatosPelicula, Papel, Persona, Pieza, Plan } from './guion';
import { ladoAutor, PISO, seAcerca, type Sitio, TECHO } from './mesa';

type X = CanvasRenderingContext2D;
const k01 = (a: number, b: number, t: number) => max(0, min(1, (t - a) / (b - a)));
/** entra pasándose un poco y vuelve */
const bote = (a: number, d: number, t: number) => { const k = k01(a, a + d, t) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; };
const disco = (x: X, cx: number, cy: number, a: number, b: number, c: string, borde = 4) => { x.beginPath(); x.ellipse(cx, cy, a, b, 0, 0, 7); x.fillStyle = c; x.fill(); if (borde) { x.lineWidth = borde; x.strokeStyle = T(c); x.stroke(); } };

// ───────── pegatinas ─────────
const hojas: Record<string, HTMLCanvasElement> = {};
/** Un lienzo de trabajo, limpio en la zona que se va a usar. */
function limpia(n: string, W: number, H: number) {
  const c = (hojas[n] ??= document.createElement('canvas')), z = c.getContext('2d')!;
  if (c.width < W) c.width = W;
  if (c.height < H) c.height = H;
  z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, W + 2, H + 2);
  return z;
}
/**
 * Pinta «f» con un borde blanco y una sombra suave. Caja de lo que ocupa, en las medidas de «f».
 * El borde se hace a media resolución y la sombra a un octavo (al ampliarla ya sale difusa):
 * con la sombra del propio lienzo y el borde a tamaño real, un móvil no llega.
 */
export function pegatina(x: X, [a, b, w, h]: [number, number, number, number], f: (x: X) => void, borde = 5) {
  const m = x.getTransform(), e = Math.hypot(m.a, m.b);
  if (e < 0.02) return;
  const base = Number(x.canvas.dataset.esc) || 1, g = borde * base, aire = 3 * g;
  // sin girar, solo lo que cae dentro de la pantalla
  if (Math.abs(m.b) < 1e-4 && m.a > 0) {
    const l = max(a, (-aire - m.e) / e), r = min(a + w, (x.canvas.width + aire - m.e) / e), u = max(b, (-aire - m.f) / e), d = min(b + h, (x.canvas.height + aire - m.f) / e);
    if (r <= l || d <= u) return;
    a = l; b = u; w = r - l; h = d - u;
  }
  const W = Math.ceil(w * e + 2 * aire), H = Math.ceil(h * e + 2 * aire), W2 = Math.ceil(W / 2), H2 = Math.ceil(H / 2), W8 = Math.ceil(W / 8), H8 = Math.ceil(H / 8);
  const y = limpia('hoja', W, H), v = limpia('media', W2, H2), z = limpia('forma', W2, H2), s = limpia('sombra', W8, H8);
  y.save(); y.setTransform(e, 0, 0, e, aire - a * e, aire - b * e); f(y); y.restore();
  v.drawImage(hojas.hoja, 0, 0, W2 * 2, H2 * 2, 0, 0, W2, H2);
  for (let i = 0; i < 12; i++) z.drawImage(hojas.media, 0, 0, W2, H2, (g / 2) * Math.cos((i * PI) / 6), (g / 2) * sin((i * PI) / 6), W2, H2);
  z.globalCompositeOperation = 'source-in'; z.fillStyle = '#FFFFFF'; z.fillRect(0, 0, W2, H2);
  s.drawImage(hojas.forma, 0, 0, W8 * 4, H8 * 4, 0, 0, W8, H8);
  s.globalCompositeOperation = 'source-in'; s.fillStyle = '#140E0C'; s.fillRect(0, 0, W8, H8);
  x.save(); x.transform(1 / e, 0, 0, 1 / e, a - aire / e, b - aire / e);
  x.save(); x.globalAlpha *= 0.26; x.drawImage(hojas.sombra, 0, 0, W8, H8, 0, 5 * base, W8 * 8, H8 * 8); x.restore();
  x.drawImage(hojas.forma, 0, 0, W2, H2, 0, 0, W2 * 2, H2 * 2);
  x.drawImage(hojas.hoja, 0, 0, W, H, 0, 0, W, H); x.restore();
}
/** Un personaje con los pies en (cx, cy). «alto»: hasta dónde se pinta (si lo de abajo no se va a ver). */
export const actor = (x: X, p: Personaje, q: Pose, cx: number, cy: number, e: number, alto = 1560) => {
  if (e <= 0.01) return;
  x.save(); x.translate(cx, cy); x.scale(e, e); x.translate(0, -SUELO);
  pegatina(x, [-560, -520, 1120, alto], (y) => dibujarPersonaje(y, p, q)); x.restore();
};
/** Lo que se asoma por detrás de un rectángulo redondeado: no se pinta dentro de él. */
const detras = (x: X, [a, b, w, h, r]: number[], lado: 'arriba' | 'dcha' | 'izq', f: () => void) => { x.save(); x.beginPath(); x.rect(lado === 'dcha' ? a + w / 2 : -900, b - 900, lado === 'arriba' ? 3000 : lado === 'dcha' ? 900 : 900 + a + w / 2, 900 + (lado === 'arriba' ? h / 2 : h - 30)); x.clip(); x.beginPath(); x.rect(-3000, -3000, 7000, 7000); x.roundRect(a, b, w, h, r); x.clip('evenodd'); f(); x.restore(); };

// ───────── cosas que sacan ─────────
const vaso = (x: X) => { x.beginPath(); x.moveTo(-34, -66); x.lineTo(-26, 44); x.quadraticCurveTo(0, 54, 26, 44); x.lineTo(34, -66); x.closePath(); x.fillStyle = '#FBF3E2'; x.fill(); x.save(); x.clip(); x.fillStyle = '#E2764F'; x.fillRect(-50, -32, 100, 100); x.restore(); x.lineWidth = 5; x.strokeStyle = '#6B5A50'; x.stroke(); };
const movil = (x: X, rot: number) => { x.save(); x.rotate(rot); x.beginPath(); x.roundRect(-38, -80, 76, 146, 14); x.fillStyle = '#26282D'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#121316'; x.stroke(); x.beginPath(); x.roundRect(-30, -71, 60, 128, 8); x.fillStyle = '#FFF3DC'; x.fill(); x.restore(); };
const micro = (x: X) => { x.save(); x.rotate(0.25); x.beginPath(); x.roundRect(-11, -24, 22, 88, 9); x.fillStyle = '#33363D'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#17181B'; x.stroke(); disco(x, 0, -44, 27, 29, '#C9CCD3', 4); x.restore(); };
const lapicero = (x: X) => { x.save(); x.rotate(0.5); x.beginPath(); x.rect(-9, -84, 18, 116); x.fillStyle = '#E9B23F'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#4A3420'; x.stroke(); x.beginPath(); x.moveTo(-9, 32); x.lineTo(0, 58); x.lineTo(9, 32); x.closePath(); x.fillStyle = '#F7E3C0'; x.fill(); x.stroke(); x.restore(); };
const lupa = (x: X) => { x.lineCap = 'round'; x.lineWidth = 17; x.strokeStyle = '#4A3420'; x.beginPath(); x.moveTo(0, 44); x.lineTo(0, -26); x.stroke(); x.beginPath(); x.arc(0, -76, 46, 0, 7); x.fillStyle = 'rgba(205,232,240,0.6)'; x.fill(); x.lineWidth = 11; x.strokeStyle = '#33363D'; x.stroke(); };

/** Parte un texto en líneas que quepan en «ancho» (y lo corta si pasa de «max»). */
function enLineas(x: X, s: string, ancho: number, maximo: number) {
  const l: string[] = [];
  for (const p of s.replace(/\s+/g, ' ').trim().split(' ')) {
    const u = l[l.length - 1];
    if (u != null && x.measureText(`${u} ${p}`).width <= ancho) l[l.length - 1] = `${u} ${p}`;
    else l.push(p);
  }
  // una palabra larguísima (un enlace…) no se sale
  const corta = (v: string, puntos: boolean) => { let w = v; while (w.length > 1 && x.measureText(w + (puntos ? '…' : '')).width > ancho) { w = w.slice(0, -1); puntos = true; } return w + (puntos ? '…' : ''); };
  return l.slice(0, maximo).map((v, i) => corta(v, i === maximo - 1 && l.length > maximo));
}
/** lo que dice alguien, en un bocadillo; pico: 1 si está a su derecha, −1 si a su izquierda. (cx, cy) es el centro. */
function bocadillo(x: X, s: string, cx: number, cy: number, k: number, pico: number) {
  if (k <= 0.02) return;
  x.save(); x.translate(cx, cy); x.scale(k, k);
  x.font = '600 34px Caveat_600SemiBold, Caveat, cursive';
  const l = enLineas(x, s, 200, 4), w = max(90, ...l.map((v) => x.measureText(v).width)) + 40, h = l.length * 34 + 30;
  const b = pico * (w / 2 - 8);
  x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 26); x.moveTo(b, -14); x.lineTo(b + pico * 34, -26); x.lineTo(b, 10);
  x.shadowColor = 'rgba(20,14,12,0.25)'; x.shadowBlur = 10; x.shadowOffsetY = 4; x.fillStyle = '#FFFFFF'; x.fill(); x.shadowColor = 'transparent';
  x.fillStyle = '#1D1F22'; x.textAlign = 'center'; x.textBaseline = 'middle'; l.forEach((v, i) => x.fillText(v, 0, (i - (l.length - 1) / 2) * 34 + 1)); x.restore();
}

/** respirando y parpadeando, sin hacer nada más */
const calma = (t: number, f = 0): Pose => ({ ...poseDe('piensa', t, f), bd: [13, -4], bi: [13, -4], fd: [2, 10], fi: [2, 10], md: 'mano', mi: 'mano', zd: 0, zi: 0, inclina: 1.5 * sin(t * 1.1 + f), g: 0, v: 0, mirarX: 0, mirarY: 0, cejas: 0, boca: 1, cadera: 0 });


// ───────── qué hace cada uno ─────────
type Brazo = { hombro: number; codo: number; delante?: [number, number]; cosa?: (x: X) => void; mano?: Pose['mi']; z?: 0 | 1 | 2 };
/** Un brazo: «d» es el de la derecha de la pantalla. */
const brazo = (lado: number, b: Brazo): Partial<Pose> => lado > 0
  ? { bd: [b.hombro, b.codo], fd: b.delante ?? [30, 0], md: b.mano ?? 'palma', zd: b.z ?? 1, cosaD: b.cosa }
  : { bi: [b.hombro, b.codo], fi: b.delante ?? [30, 0], mi: b.mano ?? 'palma', zi: b.z ?? 1, cosaI: b.cosa };
const TRISTE = /[😢😭🥺💔🫂]/u;
const semilla = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/** Lo que hace quien la publicó. «lado»: −1 si está a la izquierda (la publicación le queda a la derecha y arriba). */
function pose(p: Pieza, t: number, f: number, lado: number): Pose {
  const c = calma(t, f), hacia = -lado, animo = moodOf(p.text, ...p.comments.map((q) => q.text));
  const mira: Partial<Pose> = { giro: 0.22 * hacia, mirarX: 0.8 * hacia, mirarY: -0.7, v: 0.35, inclina: 3 * hacia };
  if (p.reactions.some((r) => TRISTE.test(r))) return { ...c, inclina: -5 * hacia, cejas: -0.4, mirarY: 0.3, ...brazo(hacia, { hombro: 22, codo: -150, z: 1 }) };
  switch (p.tipo) {
    case 'voz': return { ...poseDe('habla', t, f), ...brazo(-hacia, { hombro: 34, codo: -150 + 4 * sin(t * 3), cosa: (x) => movil(x, 0.1 * hacia), mano: 'puno' }) };
    case 'cancion': case 'karaoke': case 'karaokeJuego': return { ...poseDe('baila', t, f), boca: p.tipo === 'cancion' ? 2 : 4, ...brazo(hacia, { hombro: 34, codo: -150, cosa: p.tipo === 'cancion' ? undefined : micro, mano: 'puno', z: 2 }) };
    case 'video': return { ...c, ...mira, boca: 2, ...brazo(hacia, { hombro: 62, codo: 70, cosa: (x) => movil(x, 0.1 * hacia), mano: 'puno' }) };
    case 'reto': return { ...poseDe('celebra', t, f), giro: 0.12 * hacia };
    case 'retoNuevo': return { ...c, ...mira, boca: 2, cejas: 0.8, ...brazo(hacia, { hombro: 138, codo: 12 + 6 * sin(t * 6), mano: 'puno' }), ...brazo(-hacia, { hombro: 44, codo: -98, mano: 'puno', delante: [0, 0] }) };
    case 'encuesta': case 'quiz': case 'pregunta': return { ...poseDe('piensa', t, f), giro: 0.15 * hacia };
    case 'zoom': return { ...c, ...mira, cejas: 0.7, ...brazo(hacia, { hombro: 70, codo: 66 + 6 * sin(t * 2), cosa: lupa, mano: 'puno' }) };
    case 'dibujo': return { ...c, ...mira, boca: 2, ...brazo(hacia, { hombro: 60, codo: 66 + 9 * sin(t * 7), cosa: lapicero, mano: 'puno' }) };
    case 'cuento': return poseDe('habla', t, f);
  }
  if (animo === 'comida' || animo === 'fiesta') return { ...c, ...mira, boca: 2, ojos: sin(t * 1.3) > 0.6 ? 3 : 1, ...brazo(hacia, { hombro: 80 + 8 * sin(t * 2.2), codo: 52, cosa: vaso, mano: 'puno' }) };
  if (animo === 'musica') return poseDe('baila', t, f);
  if (animo === 'alegria') return poseDe('rie', t, f);
  if (animo === 'amor' || animo === 'nostalgia') return { ...c, boca: 2, ojos: sin(t * 0.9 + f) > 0.3 ? 3 : 1, inclina: 5 * hacia, ...brazo(hacia, { hombro: 22, codo: -150 }) };
  // lo demás: la enseña, o la mira contento
  const n = semilla(p.id) % 3;
  if (n === 0) return poseDe('guina', t, f);
  return { ...c, ...mira, boca: 2, cejas: 0.6, ...brazo(hacia, { hombro: 132, codo: 14 + 5 * sin(t * 4) }), ...(n === 2 ? brazo(-hacia, { hombro: 44, codo: -98, mano: 'puno', delante: [0, 0] }) : {}) };
}

/** El gesto del momento grande, según lo que os hizo sentir. */
function sentir(p: Pieza): Gesto | 'corazon' {
  const r = p.reactions.join('');
  if (TRISTE.test(r)) return 'corazon';
  if (/[😂🤣😄😆]/u.test(r)) return 'rie';
  if (/[😱😮🤯😳]/u.test(r)) return 'sorpresa';
  if (/[👏🔥🎉🥳💪🏆🙌]/u.test(r)) return 'aplaude';
  return /[❤🥰😍💖💕]/u.test(r) ? 'corazon' : 'rie';
}

/** Personas con personaje, y dónde se ponen. Se calcula una vez por película. */
export function prepararReparto(d: DatosPelicula) {
  const gente = d.people.filter((p): p is Persona & { personaje: Personaje } => !!p.personaje);
  const intro = d.voices.intro?.text ?? '', dicho = (p: Persona) => new RegExp(`(^|[^\\p{L}])${p.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'u').test(intro);
  return { d, gente, viajero: gente.find(dicho) ?? gente.find((p) => p.id === d.pieces[0]?.authorId) ?? gente[0] };
}
export type Elenco = ReturnType<typeof prepararReparto>;

const RELOJ = [150, 350, 420, 420, 118], HOJA = [150, 345, 420, 428, 110];
type Rincon = { lado: 'arriba' | 'dcha' | 'izq'; x: number; y: number; r: number };
/** Se asoma por detrás de un recuadro. k: 0 escondido, 1 fuera. */
function asomarse(x: X, caja: number[], { lado, x: a, y: b, r }: Rincon, p: Personaje, q: Pose, k: number) {
  if (k <= 0) return;
  detras(x, caja, lado, () => { x.save(); x.translate(a, b); x.rotate(r); actor(x, p, q, 0, SUELO * 0.34 + 118 - 104 * k, 0.34, 940); x.restore(); });
}
const ESQUINAS: Rincon[] = [{ lado: 'arriba', x: 250, y: 350, r: -0.05 }, { lado: 'arriba', x: 474, y: 350, r: 0.05 }, { lado: 'dcha', x: 570, y: 590, r: 1 }, { lado: 'izq', x: 150, y: 600, r: -1 }];
const LADOS: Rincon[] = [{ lado: 'arriba', x: 450, y: 348, r: 0.04 }, { lado: 'dcha', x: 570, y: 575, r: 1.05 }, { lado: 'izq', x: 150, y: 600, r: -1.05 }];

/** Pinta a los personajes en el segundo «t» (en las medidas de la película: 720 × 1280). */
export function pintarReparto(x: X, t: number, P: Plan, { d, gente, viajero }: Elenco, sitio: ((i: number, t: number) => Sitio) | null) {
  if (!gente.length) return;
  const contento = (f: number): Pose => ({ ...calma(t, f), boca: 2 });
  // ── el reloj: se asoman por detrás y saludan
  if (t < P.reloj[1] + 0.1) {
    const fuera = 1 - sua(P.reloj[1] - 0.45, P.reloj[1] + 0.05, t);
    gente.slice(0, 4).forEach((p, i) => { const a = 0.45 + i * 0.45; asomarse(x, RELOJ, ESQUINAS[i], p.personaje, entrePoses(contento(i), poseDe('saluda', t, i), sua(a + 0.2, a + 0.5, t)), bote(a, 0.6, t) * fuera); });
  }
  // ── la ventanilla: alguien se acerca a mirar y dibuja un corazón en el cristal
  const [va, vb] = P.ventanilla;
  if (t > va && t < vb) {
    const u = t - va, llega = sua(0.1, 1.2, u), k = sua(1.75, 2.9, u);
    if (k > 0 && t < vb - 0.6) { x.save(); x.globalAlpha = 1 - sua(vb - 0.95, vb - 0.6, t); x.lineWidth = 6; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = d.accent ?? '#E2643C'; x.setLineDash([290 * k, 900]); x.stroke(new Path2D('M352 512 C 292 470 300 420 330 422 C 346 423 352 438 352 446 C 352 438 360 423 376 422 C 406 420 412 470 352 512')); x.restore(); }
    const mira: Pose = { ...calma(t), giro: PI, giroCabeza: 0.4 * sua(3, 3.6, u), bi: [112, 34 + 6 * sin(u * 7) * sua(1.7, 2, u) * (1 - sua(2.8, 3.1, u))], zi: 1, inclina: -5 * sua(3, 3.7, u), torso: 2, v: 0.2 };
    actor(x, viajero.personaje, entrePoses({ ...poseDe('anda', t), giro: 1.05 }, mira, sua(1.2, 1.7, u)), mezcla(-160, 196, llega), 1040, 0.36 * (1 - sua(vb - 0.75, vb - 0.05, t)));
  }
  // ── la libreta: cada uno por un lado del mapa
  const [la, lb] = P.libreta;
  if (t > la + 0.9 && t < lb) {
    const fin = 1 - sua(lb - 0.75, lb - 0.3, t);
    gente.slice(0, 3).forEach((p, i) => { const a = la + 1.1 + i * 0.8; asomarse(x, HOJA, LADOS[i], p.personaje, entrePoses({ ...contento(i), mirarY: 0.8, v: -0.4 }, poseDe('saluda', t, i), sua(a + 0.2, a + 0.5, t) * (1 - sua(a + 1.6, a + 2, t))), bote(a, 0.6, t) * fin); });
  }
  // ── las publicaciones
  d.pieces.forEach((p, i) => {
    const pz = P.piezas[i], papel = d.papeles?.[p.id];
    if (!pz || !papel || !sitio || t < pz.a + 0.8) return;
    const ultima = i === d.pieces.length - 1;
    if (t > pz.b + (ultima ? 0 : 0.9)) return;
    escena(x, t, p, papel, pz, i, sitio(i, t), ultima, gente);
    if (papel.grande && papel.autor?.personaje) momentoGrande(x, t, p, papel.autor.personaje, pz, gente.findIndex((g) => g.id === papel.autor!.id));
  });
  // ── las cifras: se salen de su casilla
  const [ra, rb] = P.recuerdos;
  if (t > ra + 1.7 && t < rb - 0.5) {
    const g = gente.slice(0, 3), s = (a: number) => bote(ra + a, 0.5, t) * (1 - sua(rb - 0.95, rb - 0.6, t));
    g.forEach((p, i) => actor(x, p.personaje, poseDe((['aplaude', 'rie', 'celebra'] as const)[i], t, i), 360 + (i - (g.length - 1) / 2) * 70, 872, 0.155 * s(1.9 + i * 0.18)));
  }
  // ── el final: caen encima del nombre y se juntan
  const fa = P.final[0];
  if (t > fa + 2.4) {
    const g = gente.slice(0, 5), n = g.length, paso = min(114, 400 / n), e = n > 3 ? 0.21 : 0.235, junta = sua(fa + 4.1, fa + 4.7, t);
    g.forEach((p, i) => {
      const a = fa + 2.5 + i * 0.22, k = k01(a, a + 0.42, t);
      if (k <= 0) return;
      const lado = i - (n - 1) / 2, s = Math.sign(lado), v = t - a - 0.42, apl = v > 0 ? 0.1 * Math.exp(-v * 7) * sin(v * 22) : 0;
      const orilla = i === 0 || i === n - 1, saluda: Brazo = { hombro: 120, codo: 20 + 10 * sin(t * 7 + i) };
      const abrazo: Pose = { ...calma(t, i), boca: 2, ojos: 3, inclina: -6 * s, ...(orilla ? { ...brazo(s || 1, saluda), ...(s ? brazo(-s, { hombro: 70, codo: 14, delante: [20, 0], z: 0 }) : {}) } : {}) };
      x.save(); x.translate(360 + lado * paso * (1 - 0.22 * junta), 470 - 700 * (1 - k * k)); x.scale(1 + apl, 1 - apl); actor(x, p.personaje, entrePoses({ ...poseDe('celebra', t, i), salto: 0 }, abrazo, junta), 0, 0, e); x.restore();
    });
  }
}

/** Quien la publicó y, a veces, quien la comentó: de pie bajo la publicación, sin taparla, y pegados a la mesa. */
function escena(x: X, t: number, p: Pieza, papel: Papel, pz: { a: number; b: number }, i: number, { m, z, limpio }: Sitio, ultima: boolean, gente: Persona[]) {
  const u = t - pz.a, dura = pz.b - pz.a, corte = papel.grande && papel.autor ? seAcerca(dura) : ultima ? dura - 0.2 : 99, sale = 1 - sua(corte - 0.25, corte + 0.1, u);
  if (sale <= 0) return;
  const S = (a: number) => bote(a, 0.5, u) * sale, lado = ladoAutor(i), piso = (PISO - TECHO) / z, e = min(0.4 / z, (piso - limpio) / 1290), f = (q: Persona) => gente.findIndex((g) => g.id === q.id);
  x.save(); x.transform(...m);
  if (papel.autor?.personaje) actor(x, papel.autor.personaje, pose(p, t, f(papel.autor), lado), (lado * 196) / z, piso, e * S(0.9));
  if (papel.otro?.personaje) {
    const q = papel.otro, a = 1.6, k = sua(a + 0.4, a + 0.8, u), yo: Pose = papel.dice ? { ...poseDe('habla', t, f(q)), giro: 0.2 * lado } : { ...calma(t, f(q)), boca: 2, cejas: 1, ...brazo(-lado, { hombro: 160, codo: 8 + 6 * sin(t * 9) }), salto: -80 * max(0, sin((u - a) * 9)) * (1 - k) };
    actor(x, q.personaje!, yo, (-lado * 196) / z, piso, e * 0.92 * S(a));
    if (papel.dice) { x.translate(0, piso - (1010 * e)); x.scale(1 / z, 1 / z); bocadillo(x, papel.dice, 0, 52, S(a + 0.25), -lado); }
  }
  x.restore();
}

/** El momento grande: la publicación se queda arriba y el personaje ocupa media pantalla, con las reacciones que le pusisteis. */
function momentoGrande(x: X, t: number, p: Pieza, quien: Personaje, pz: { a: number; b: number }, f: number) {
  const a = pz.a + seAcerca(pz.b - pz.a) + 0.15, u = t - a, k = sua(0, 0.55, u) * (1 - sua(pz.b - 0.35, pz.b, t));
  if (k <= 0) return;
  const g = sentir(p), q: Pose = g === 'corazon' ? { ...calma(t, f), boca: 2, ojos: sin(t * 1.4) > 0.55 ? 3 : 1, cejas: 0.4, inclina: 5 * sin(t * 1.2), ...brazo(1, { hombro: 22, codo: -150 }), ...brazo(-1, { hombro: 20, codo: -146, delante: [24, 0] }) } : { ...poseDe(g, g === 'sorpresa' ? u : t, f), salto: 0 };
  x.save(); x.beginPath(); x.rect(-100, 0, 920, PISO); x.clip();
  // las reacciones, subiendo por los lados
  const em = [...new Set(p.reactions)].slice(0, 4);
  if (em.length) for (let i = 0; i < 9; i++) {
    const v = ((u - 0.35) * 0.42 + azar(i + 3)) % 1; if (u < 0.35 + azar(i) * 0.5) continue;
    const lado = i % 2 ? 1 : -1; x.save(); x.globalAlpha = k * min(1, v * 6) * (1 - sua(0.75, 1, v)); x.translate(360 + lado * (225 + 95 * azar(i + 20)) + 14 * sin(t * 2 + i), PISO - 20 - v * 400); x.rotate(0.25 * sin(t * 1.6 + i)); x.font = `${38 + 20 * azar(i + 9)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(em[i % em.length], 0, 0); x.restore();
  }
  const E = 0.7;
  actor(x, quien, q, 360, PISO + (SUELO - 270) * E + 470 * (1 - k), E);
  x.restore();
  x.save(); x.globalAlpha = k; x.lineWidth = 3; x.lineCap = 'round'; x.strokeStyle = '#1D1F22'; x.beginPath(); x.moveTo(360 - 300 * k, PISO + 1); x.bezierCurveTo(260, PISO - 3, 440, PISO + 5, 360 + 300 * k, PISO); x.stroke(); x.restore();
}
