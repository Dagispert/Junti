// El reparto: los personajes de cada persona por encima de la película del
// resumen, como pegatinas recortadas. La historia la siguen contando las
// publicaciones; ellos se asoman, las sujetan y juegan con lo que sale en ellas.
// (De momento solo lo usa la prueba: la app todavía no lo enlaza.)

import { dibujarPersonaje, entrePoses, poseDe, SUELO, type Pose } from '@/personaje/marioneta';
import { al, azar, curva, lapiz, max, mezcla, min, mz, PI, sin, sua, T, type XY } from '@/personaje/pintura';
import type { Personaje } from '@/personaje/tipos';

type X = CanvasRenderingContext2D;
const k01 = (a: number, b: number, t: number) => max(0, min(1, (t - a) / (b - a)));
/** entra pasándose un poco y vuelve */
const bote = (a: number, d: number, t: number) => { const k = k01(a, a + d, t) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; };
const disco = (x: X, cx: number, cy: number, a: number, b: number, c: string, borde = 4) => { x.beginPath(); x.ellipse(cx, cy, a, b, 0, 0, 7); x.fillStyle = c; x.fill(); if (borde) { x.lineWidth = borde; x.strokeStyle = T(c); x.stroke(); } };

// ───────── pegatinas ─────────
let hoja: HTMLCanvasElement | null = null, forma: HTMLCanvasElement | null = null;
/** Pinta «f» con un borde blanco alrededor. Caja de lo que ocupa, en las medidas de «f». */
export function pegatina(x: X, [a, b, w, h]: [number, number, number, number], f: (x: X) => void, borde = 5) {
  const m = x.getTransform(), e = Math.hypot(m.a, m.b);
  if (e < 0.02) return;
  const base = Math.hypot(...(x.canvas.dataset.esc ? [Number(x.canvas.dataset.esc)] : [1])), g = borde * base, W = Math.ceil(w * e + 4 * g), H = Math.ceil(h * e + 4 * g);
  hoja ??= document.createElement('canvas'); forma ??= document.createElement('canvas');
  for (const c of [hoja, forma]) { if (c.width < W) c.width = W; if (c.height < H) c.height = H; }
  const y = hoja.getContext('2d')!, z = forma.getContext('2d')!;
  for (const c of [y, z]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, hoja.width, hoja.height); }
  y.save(); y.setTransform(e, 0, 0, e, 2 * g - a * e, 2 * g - b * e); f(y); y.restore();
  for (let i = 0; i < 20; i++) z.drawImage(hoja, g * Math.cos((i * PI) / 10), g * sin((i * PI) / 10));
  z.globalCompositeOperation = 'source-in'; z.fillStyle = '#FFFFFF'; z.fillRect(0, 0, W, H);
  x.save(); x.transform(1 / e, 0, 0, 1 / e, a - (2 * g) / e, b - (2 * g) / e);
  x.save(); x.shadowColor = 'rgba(20,14,12,0.34)'; x.shadowBlur = 9 * base; x.shadowOffsetY = 4 * base; x.drawImage(forma, 0, 0, W, H, 0, 0, W, H); x.restore();
  x.drawImage(hoja, 0, 0, W, H, 0, 0, W, H); x.restore();
}
/** Un personaje con los pies en (0,0). «suelta» se pinta con él (humo, una tortilla en la cabeza…). */
export const actor = (x: X, p: Personaje, q: Pose, cx: number, cy: number, e: number, rot = 0, suelta?: (x: X) => void) => {
  if (e <= 0.01) return;
  x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(e, e); x.translate(0, -SUELO);
  pegatina(x, [-560, -520, 1120, 1560], (y) => { dibujarPersonaje(y, p, q); suelta?.(y); }); x.restore();
};
/** Lo que se asoma por detrás de un rectángulo redondeado: no se pinta dentro de él. */
const detras = (x: X, [a, b, w, h, r]: number[], lado: 'arriba' | 'dcha' | 'izq', f: () => void) => { x.save(); x.beginPath(); x.rect(lado === 'dcha' ? a + w / 2 : -900, b - 900, lado === 'arriba' ? 3000 : lado === 'dcha' ? 900 : 900 + a + w / 2, 900 + (lado === 'arriba' ? h / 2 : h - 30)); x.clip(); x.beginPath(); x.rect(-3000, -3000, 7000, 7000); x.roundRect(a, b, w, h, r); x.clip('evenodd'); f(); x.restore(); };

// ───────── cosas que sacan ─────────
export const tortilla = (x: X, w: number, quemada = 0, canto = 0.36) => {
  const c = mz('#EDBE4E', '#4A2F22', quemada), h = w * canto;
  x.beginPath(); x.ellipse(0, w * 0.16, w, h, 0, 0, 7); x.fillStyle = mz(c, '#7A4A1E', 0.35); x.fill(); x.lineWidth = 6; x.strokeStyle = T(c); x.stroke(); disco(x, 0, 0, w, h, c, 6);
  x.save(); x.beginPath(); x.ellipse(0, 0, w - 4, h - 4, 0, 0, 7); x.clip();
  for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse((azar(i) - 0.5) * 1.7 * w, (azar(i + 20) - 0.5) * 1.7 * h, w * (0.1 + 0.12 * azar(i + 40)), h * (0.1 + 0.14 * azar(i + 40)), 0, 0, 7); x.fillStyle = al(mz('#B9752B', '#1E1512', quemada), 0.6); x.fill(); } x.restore();
};
const sarten = (x: X, dir: number, dentro?: () => void) => {
  x.save(); x.scale(dir, 1); x.beginPath(); x.roundRect(-34, -11, 130, 22, 11); x.fillStyle = '#4A3A34'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#1E1614'; x.stroke();
  x.beginPath(); x.moveTo(84, -8); x.quadraticCurveTo(96, 50, 150, 50); x.lineTo(226, 50); x.quadraticCurveTo(280, 50, 292, -8); x.closePath(); x.fillStyle = '#4C5058'; x.fill(); x.strokeStyle = '#1E1C20'; x.stroke();
  disco(x, 188, -8, 104, 26, '#33363D', 5); if (dentro) { x.translate(188, -18); dentro(); } x.restore();
};
const vaso = (x: X) => { x.beginPath(); x.moveTo(-34, -66); x.lineTo(-26, 44); x.quadraticCurveTo(0, 54, 26, 44); x.lineTo(34, -66); x.closePath(); x.fillStyle = '#FBF3E2'; x.fill(); x.save(); x.clip(); x.fillStyle = '#E2764F'; x.fillRect(-50, -32, 100, 100); x.restore(); x.lineWidth = 5; x.strokeStyle = '#6B5A50'; x.stroke(); };
const movil = (x: X, rot: number) => { x.save(); x.rotate(rot); x.beginPath(); x.roundRect(-38, -80, 76, 146, 14); x.fillStyle = '#26282D'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#121316'; x.stroke(); x.beginPath(); x.roundRect(-30, -71, 60, 128, 8); x.fillStyle = '#FFF3DC'; x.fill(); x.restore(); };
const fideos = (x: X, t: number) => {
  const l = lapiz(x); l.tela([[-62, -70], [62, -70], [46, 56], [-46, 56]], '#F4EAD4', () => { x.fillStyle = '#C9543A'; x.fillRect(-80, -34, 160, 38); }, 4.4); disco(x, 0, -70, 62, 15, '#E9C878', 4.4);
  for (let i = 0; i < 3; i++) l.tinta(curva(Array.from({ length: 6 }, (_, j): XY => [(i - 1) * 32 + sin(t * 2 + j + i * 2) * (4 + j * 2), -92 - j * 20]), 5), 11, '#CFC8BE', 0.2, 0.1);
};
const humo = (x: X, cx: number, cy: number, t: number, a: number) => { for (let i = 0; i < 7; i++) { const v = (t * 0.55 + i / 7) % 1; x.globalAlpha = a * sin(PI * v); disco(x, cx + sin(i * 9 + t) * 34 * (0.4 + v), cy - v * 300, 26 + 44 * v, 24 + 40 * v, '#A29B96', 0); } x.globalAlpha = 1; };
/** lo que dice alguien (un comentario de verdad), en un bocadillo; pico: 1 si está a su derecha, −1 si a su izquierda */
const bocadillo = (x: X, s: string, cx: number, cy: number, k: number, pico: number) => {
  if (k <= 0.02) return;
  x.save(); x.translate(cx, cy); x.scale(k, k); x.font = '700 40px Caveat, Caveat_700Bold, cursive'; const w = x.measureText(s).width + 52;
  x.beginPath(); x.roundRect(-w / 2, -36, w, 72, 34); const l = pico * (w / 2 - 8); x.moveTo(l, -16); x.lineTo(l + pico * 42, -26); x.lineTo(l, 10); x.shadowColor = 'rgba(20,14,12,0.25)'; x.shadowBlur = 12; x.shadowOffsetY = 4; x.fillStyle = '#FFFFFF'; x.fill();
  x.shadowColor = 'transparent'; x.fillStyle = '#1D1F22'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 1); x.restore();
};

/** respirando y parpadeando, sin hacer nada más */
const calma = (t: number, f = 0): Pose => ({ ...poseDe('piensa', t, f), bd: [13, -4], bi: [13, -4], fd: [2, 10], fi: [2, 10], md: 'mano', mi: 'mano', zd: 0, zi: 0, inclina: 1.5 * sin(t * 1.1 + f), g: 0, v: 0, mirarX: 0, mirarY: 0, cejas: 0, boca: 1, cadera: 0 });

export type Tiempos = { reloj: [number, number]; ventanilla: [number, number]; libreta: [number, number]; piezas: { a: number; b: number }[]; recuerdos: [number, number]; final: [number, number] };
export type Reparto = { leo: Personaje; vera: Personaje; carmen: Personaje };

/** Todo el reparto de «La tortilla de Carmen» en el segundo «t». carta(i): dónde está ahora la publicación i. */
export function pintarReparto(x: X, t: number, P: Tiempos, { leo, vera, carmen }: Reparto, carta: (i: number) => DOMMatrix | null) {
  // ── el reloj: se asoman por detrás y saludan cuando los nombran
  if (t < P.reloj[1] + 0.3) {
    const fuera = 1 - sua(P.reloj[1] - 0.45, P.reloj[1] + 0.05, t);
    const asoma = (a: number) => bote(a, 0.6, t) * fuera;
    const h = (a: number, f: number): Pose => entrePoses({ ...calma(t, f), boca: 2 }, poseDe('saluda', t, f), sua(a + 0.2, a + 0.5, t));
    const reloj = [150, 350, 420, 420, 118];
    detras(x, reloj, 'arriba', () => {
      actor(x, leo, h(0.5, 0), 250, 350 + SUELO * 0.34 - 78 * asoma(0.45) + 110, 0.34, -0.05);
      actor(x, vera, h(1.1, 1), 474, 350 + SUELO * 0.34 - 78 * asoma(0.95) + 110, 0.34, 0.05);
    });
    detras(x, reloj, 'dcha', () => {
      x.save(); x.translate(570, 590); x.rotate(1.0); actor(x, carmen, h(1.6, 2), 0, SUELO * 0.34 + 120 - 104 * asoma(1.45), 0.34); x.restore();
    });
  }
  // ── la ventanilla: Leo se acerca, mira la nieve y dibuja su casa en el cristal
  const [va, vb] = P.ventanilla;
  if (t > va && t < vb + 0.3) {
    const u = t - va, ll = sua(0.1, 1.2, u), vuelve = sua(1.2, 1.7, u), se = sua(vb - 0.75, vb - 0.05, t);
    const andando: Pose = { ...poseDe('anda', t), giro: 1.05 }, mira: Pose = { ...calma(t), giro: PI, giroCabeza: 0.5 * sua(3, 3.6, u), bi: [112, 34 + 6 * sin(u * 7) * sua(1.7, 2, u) * (1 - sua(3, 3.4, u))], zi: 1, inclina: -5 * sua(3, 3.7, u), torso: 2, v: 0.2 };
    const k = sua(1.75, 3.1, u);
    if (k > 0 && t < vb - 0.6) { x.save(); x.globalAlpha = 1 - sua(vb - 0.95, vb - 0.6, t); x.beginPath(); x.translate(-86, 0); x.beginPath(); x.rect(380, 370, 112 * k, 200); x.clip(); x.lineWidth = 5.5; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#E2643C'; x.stroke(new Path2D('M396 520 L396 462 L436 426 L476 462 L476 520 Z M426 520 L426 490 L446 490 L446 520 M458 440 L458 424 M458 414 C452 402 470 398 462 386')); x.restore(); }
    actor(x, leo, entrePoses(andando, mira, vuelve), mezcla(-160, 196, ll), 1040, 0.36 * (1 - se));
  }
  // ── la libreta: cada uno, en su lado del mapa, aparece cuando dicen su ciudad
  const [la, lb] = P.libreta;
  if (t > la + 0.9 && t < lb) {
    const fin = 1 - sua(lb - 0.75, lb - 0.3, t), u = t - la;
    const hoja = [150, 345, 420, 428, 110];
    {
      const h = (a: number, f: number): Pose => entrePoses({ ...calma(t, f), boca: 2 }, poseDe('saluda', t, f), sua(a + 0.2, a + 0.5, u) * (1 - sua(a + 1.9, a + 2.3, u)));
      detras(x, hoja, 'arriba', () => actor(x, leo, { ...calma(t), boca: 2, mirarY: 1, v: -0.5, inclina: 5 }, 450, 350 + SUELO * 0.34 + 110 - 82 * bote(la + 1.1, 0.6, t) * fin, 0.34, 0.04));
      detras(x, hoja, 'dcha', () => { x.save(); x.translate(570, 560); x.rotate(1.05); actor(x, carmen, h(2.0, 2), 0, SUELO * 0.34 + 120 - 108 * bote(la + 2.0, 0.6, t) * fin, 0.34); x.restore(); });
      detras(x, hoja, 'izq', () => { x.save(); x.translate(150, 600); x.rotate(-1.05); actor(x, vera, h(4.0, 1), 0, SUELO * 0.34 + 120 - 108 * bote(la + 3.9, 0.6, t) * fin, 0.34); x.restore(); });
    }
  }
  // ── sobre cada publicación: van pegados a la mesa, así que entran y se van con ella
  P.piezas.forEach((pz, i) => {
    const u = t - pz.a, sig = P.piezas[i + 1]?.a ?? P.recuerdos[0], d = pz.b - pz.a, m = carta(i);
    if (!m || u < 0.4 || t > sig + 0.9) return;
    x.save(); x.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    const sale = i === P.piezas.length - 1 ? 1 - sua(d - 0.35, d, u) : 1;
    const S = (a: number) => bote(a, 0.5, u) * sale;
    ACTOS[i]?.(x, u, t, d, S, { leo, vera, carmen }); x.restore();
  });
  // ── las cifras: los tres se salen de su casilla
  const [ra, rb] = P.recuerdos;
  if (t > ra + 1.7 && t < rb - 0.5) {
    const s = (a: number) => bote(ra + a, 0.5, t) * (1 - sua(rb - 0.95, rb - 0.6, t));
    [[leo, 290, 0], [carmen, 360, 2], [vera, 430, 1]].forEach(([p, cx, f], i) => { const q = poseDe((['aplaude', 'rie', 'celebra'] as const)[i], t, f as number); actor(x, p as Personaje, q, cx as number, 872, 0.155 * s(1.9 + i * 0.18)); });
  }
  // ── el final: caen encima del nombre y se abrazan
  const [fa, fb] = P.final;
  if (t > fa + 2.4) {
    const cae = (a: number) => k01(fa + a, fa + a + 0.42, t), junta = sua(fa + 4.2, fa + 4.8, t);
    const cs: [Personaje, number, number, number][] = [[leo, 246, 2.5, 0], [vera, 474, 2.75, 1], [carmen, 360, 3.0, 2]];
    for (const [p, cx, a, f] of cs) {
      const k = cae(a); if (k <= 0) continue;
      const g = t - fa - a - 0.42, apl = g > 0 ? 0.1 * Math.exp(-g * 7) * sin(g * 22) : 0;
      const salta: Pose = { ...poseDe('celebra', t, f), salto: 0 }, fuera = f === 2 ? 0 : f === 0 ? 1 : -1;
      const abrazo: Pose = { ...calma(t, f), boca: 2, ojos: 3, inclina: 6 * fuera, ...(f === 0 ? { bd: [70, 14], fd: [20, 0], zd: 0, bi: [120, 20 + 10 * sin(t * 7)], mi: 'palma' } : f === 1 ? { bi: [70, 14], fi: [20, 0], zi: 0, bd: [120, 20 + 10 * sin(t * 7)], md: 'palma' } : {}) };
      x.save(); x.translate(cx + fuera * 26 * junta, 470 - 700 * (1 - k * k)); x.scale(1 + apl, 1 - apl); actor(x, p, entrePoses(salta, abrazo, junta), 0, 0, 0.235); x.restore();
    }
    void fb;
  }
}

type Acto = (x: X, u: number, t: number, d: number, S: (a: number) => number, r: Reparto) => void;
/** Medidas de la mesa: la publicación va de −270 a 270 y empieza en y = 140. */
const ACTOS: Acto[] = [
  // la nota: Leo y sus fideos; Carmen dice su comentario
  (x, u, t, _d, S, { leo, carmen }) => {
    actor(x, leo, { ...calma(t), giro: -0.25, inclina: -6 + sin(t), v: -0.1, cejas: -0.6, boca: 5, ojos: (t % 3.1) < 0.13 ? 3 : 1, mirarY: 0.3, mirarX: -0.6, bd: [16, -64], fd: [44, 40], md: 'puno', zd: 1, bi: [16, -64], fi: [44, 40], mi: 'puno', zi: 1, torso: -3 }, 205, 765, 0.31 * S(0.9), 0, (y) => { y.save(); y.translate(-6, 330); fideos(y, t); y.restore(); });
    actor(x, carmen, { ...calma(t, 2), boca: 5, cejas: 0.9, inclina: 7, giro: 0.35, mirarX: 1, bi: [22, -150], fi: [30, 0], mi: 'palma', zi: 2 }, -212, 765, 0.245 * S(1.75));
    bocadillo(x, '¡Ay, mi niño!', -22, 566, S(2.0), -1);
  },
  // el reto: Leo clava la bandera y las otras dos se apuntan
  (x, u, t, _d, S, { leo, vera, carmen }) => {
    actor(x, leo, { ...calma(t), boca: 2, cejas: 0.7, giro: -0.15, bi: [150, 12], mi: 'puno', zi: 1, bd: [44, -98], md: 'puno', zd: 1, inclina: 4 }, -160, 795, 0.31 * S(1.0));
    const yo = (f: number, a: number): Pose => { const s = max(0, sin((u - a) * 9)) * (1 - sua(a + 1, a + 1.5, u)); return { ...calma(t, f), boca: 2, cejas: 1, bd: [165, 6 + 6 * sin(t * 9)], md: 'palma', zd: 1, salto: -90 * s, estira: 0.03 * s }; };
    actor(x, vera, yo(1, 1.9), 40, 795, 0.31 * S(1.8)); actor(x, carmen, yo(2, 2.3), 205, 795, 0.31 * S(2.2));
  },
  // la tortilla quemada: el humo se sale de la foto
  (x, u, t, _d, S, { leo, vera }) => {
    const s = sua(1.5, 1.75, u), ag = sin(t * 14);
    actor(x, leo, { ...calma(t), giro: 0.2, boca: 4, cejas: 1.2 * s, mirarX: 0.9, mirarY: 0.7, inclina: 4, bd: [10, 34], md: 'puno', zd: 1, cosaD: (y) => sarten(y, 1, () => tortilla(y, 80, 0.88)), bi: [62, -150 + 22 * ag * s], fi: [40, 0], mi: 'palma', zi: 1, torso: -5 }, -215, 885, 0.36 * S(0.95));
    actor(x, vera, { ...poseDe('rie', t, 1), giro: -0.25 }, 226, 885, 0.235 * S(1.7)); bocadillo(x, 'Eso es carbón 😂', 38, 800, S(1.95), 1);
    x.save(); humo(x, -72, 712, t, 0.75 * S(1.3)); x.restore();
  },
  // la de Vera se escapa de la foto y le cae en la cabeza
  (x, u, t, d, S, { leo, vera }) => {
    const sal = 1.35, cae = d - 0.95, k = k01(sal, cae, u), ya = sua(cae, cae + 0.12, u), px = -205, e = 0.36, gol = u > cae ? Math.exp(-(u - cae) * 6) * sin((u - cae) * 24) : 0;
    const q: Pose = entrePoses({ ...calma(t, 1), giro: 0.15, boca: 5, cejas: 0.9, mirarX: 0.8, mirarY: -1, v: 0.6, bd: [10, 34], md: 'puno', zd: 1, cosaD: (y) => sarten(y, 1), bi: [30, 20], fi: [10, 0] }, { ...calma(t, 1), boca: 4, cejas: 1.4, giro: 0, bd: [60, 60], bi: [60, 60], md: 'palma', mi: 'palma', cosaD: undefined, mirarY: -1 }, ya);
    actor(x, vera, { ...q, estira: q.estira - 0.09 * gol }, px, 895, e * S(0.95), 0, ya ? (y) => { y.save(); y.translate(4, -318 + 26 * gol); y.rotate(-0.08 + 0.1 * gol); tortilla(y, 150, 0, 0.3); y.restore(); } : undefined);
    if (u > sal && !ya) { x.save(); x.translate(mezcla(-80, px + 2, k), mezcla(400, 895 - (985 + 318) * e, k) - 330 * 4 * k * (1 - k) * 0.6); x.rotate(k * 2 * PI * 1.98); const w = mezcla(70, 150 * e, k); pegatina(x, [-w - 12, -w * 0.5 - 12, 2 * w + 24, w * 1.2 + 24], (y) => tortilla(y, w, 0, 0.42 + 0.3 * Math.abs(sin(k * 9)))); x.restore(); }
    actor(x, leo, { ...calma(t), giro: -0.3, boca: ya ? 2 : 5, cejas: 1, mirarX: -0.9, mirarY: ya ? 0 : -0.7, bi: [40, -150], fi: [30, 0], mi: 'palma', zi: 1 }, 226, 895, 0.24 * S(1.5)); bocadillo(x, '¿Y dónde cayó?', 42, 805, S(1.8), 1);
  },
  // la nota de voz: Carmen se parte de risa y los otros la escuchan
  (x, u, t, _d, S, { leo, vera, carmen }) => {
    const oye = (f: number): Pose => ({ ...poseDe('rie', t, f), ...(f ? { bi: [30, -150], fi: [20, 0], mi: 'puno', zi: 2 } : { bd: [30, -150], fd: [20, 0], md: 'puno', zd: 2 }) }) as Pose;
    actor(x, carmen, { ...poseDe('rie', t * 1.15, 2), cosaD: (y) => movil(y, 0.1) }, 0, 762, 0.235 * S(0.9));
    actor(x, leo, oye(0), -190, 762, 0.225 * S(1.7)); actor(x, vera, oye(1), 190, 762, 0.225 * S(1.95));
  },
  // la cena: brindan delante de la foto
  (x, u, t, d, S, { leo, vera, carmen }) => {
    const b = sua(d - 1.9, d - 1.45, u), q = (f: number, l: 'i' | 'd'): Pose => ({ ...calma(t, f), boca: 2, ojos: b > 0.6 ? 3 : 1, inclina: (l === 'd' ? 4 : -4) * b, ...(l === 'd' ? { bd: [mezcla(20, 92, b), mezcla(-90, 40, b)], fd: [30, 0], md: 'puno', zd: 1, cosaD: vaso } : { bi: [mezcla(20, 92, b), mezcla(-90, 40, b)], fi: [30, 0], mi: 'puno', zi: 1, cosaI: vaso }) }) as Pose;
    actor(x, carmen, { ...q(2, 'd'), bd: [mezcla(20, 150, b), mezcla(-90, 10, b)] }, 0, 842, 0.29 * S(1.3));
    actor(x, leo, q(0, 'd'), -205, 842, 0.3 * S(0.95)); actor(x, vera, q(1, 'i'), 205, 842, 0.3 * S(1.6));
  },
];
