// Los movimientos del personaje: cada uno es una función del tiempo (segundos),
// así que valen igual para la app, los juegos y las historias.

import { abs, azar, max, mezcla, min, PI, sin, sua } from './pintura';

/** Ángulos en grados: 0 es el brazo o la pierna colgando y crece hacia fuera. */
export type Pose = {
  /** cuerpo entero, en radianes: 0 de frente, + hacia la derecha de la pantalla, π de espaldas */
  giro: number;
  /** lo que la cabeza va por delante del cuerpo, en radianes */
  giroCabeza: number;
  /** gestos pequeños de la cabeza (−1 a 1) */
  g: number; v: number; inclina: number;
  ojos: 1 | 2 | 3; guino: boolean; mirarX: number; mirarY: number; cejas: number; boca: 1 | 2 | 3 | 4 | 5;
  respira: number; vaiven: number; cadera: number; salto: number; torso: number;
  /** cuánto se estira (+) o se aplasta (−) */
  estira: number;
  /** cuánto se abre la falda al girar */
  vuelo: number;
  /** [hombro, codo] del brazo izquierdo y derecho de la pantalla, y lo mismo hacia delante */
  bi: [number, number]; bd: [number, number]; fi: [number, number]; fd: [number, number];
  mi: Mano; md: Mano; giroMano: number;
  /** 0 el brazo pasa por detrás del cuerpo, 1 por delante, 2 también por delante de la cara */
  zi: 0 | 1 | 2; zd: 0 | 1 | 2;
  /** cuánto levanta cada pie y cuánto lo adelanta (−1 a 1) */
  pi: number; pd: number; ai: number; ad: number;
  /** lo que lleva en cada mano: se dibuja con el origen en la mano, sin girar, y los dedos quedan por delante */
  cosaI?: (x: CanvasRenderingContext2D) => void; cosaD?: (x: CanvasRenderingContext2D) => void;
};
export type Mano = 'mano' | 'palma' | 'puno';
export const QUIETO: Pose = { giro: 0, giroCabeza: 0, g: 0, v: 0, inclina: 0, ojos: 1, guino: false, mirarX: 0, mirarY: 0, cejas: 0, boca: 1, respira: 0, vaiven: 0, cadera: 0, salto: 0, torso: 0, estira: 0, vuelo: 0, bi: [13, -3], bd: [13, -3], fi: [2, 10], fd: [2, 10], mi: 'mano', md: 'mano', giroMano: 0, zi: 0, zd: 0, pi: 0, pd: 0, ai: 0, ad: 0 };

export const GESTOS = ['espera', 'saluda', 'celebra', 'baila', 'habla', 'anda', 'rie', 'piensa', 'aplaude', 'gira', 'guina', 'sorpresa', 'estira'] as const;
export type Gesto = (typeof GESTOS)[number];

/** De una postura a otra sin saltos. */
export function entrePoses(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const o = { ...b } as Record<string, unknown>, A = a as unknown as Record<string, unknown>, B = b as unknown as Record<string, unknown>;
  for (const c of Object.keys(b)) {
    const u = A[c], w = B[c];
    if (Array.isArray(u) && Array.isArray(w)) o[c] = u.map((n: number, i) => mezcla(n, w[i], k));
    else if (typeof u === 'number' && typeof w === 'number' && !['ojos', 'boca', 'zi', 'zd'].includes(c)) o[c] = mezcla(u, w, k);
    else if (k < 0.5) o[c] = u;
  }
  return o as Pose;
}

const onda = (t: number, T: number, f = 0) => sin((2 * PI * t) / T + f);

/** Cosas que hace una persona mientras espera. k va de 0 a 1; el volumen de cada una sube y baja aparte. */
const RATITOS: ((k: number) => Partial<Pose>)[] = [
  () => ({ bi: [44, -98], bd: [44, -98], mi: 'puno', md: 'puno', zi: 1, zd: 1, cadera: 10, inclina: -4, torso: -4 }),
  (k) => ({ giroCabeza: 0.75 * sin(k * 2 * PI), mirarX: sin(k * 2 * PI), cejas: 0.5 }),
  (k) => ({ bd: [118, 100 + 6 * sin(k * 40)], md: 'mano', zd: 2, inclina: 8, mirarX: 0.8, mirarY: -0.7, boca: 5, cejas: 0.6 }),
  (k) => ({ salto: -14, pi: 0.05, pd: 0.05, bi: [20, 4], bd: [20, 4], v: 0.4, vaiven: sin(k * 12), cejas: 0.7 }),
  () => ({ v: -0.9, mirarY: 1, pd: 0.2, ad: 0.25, bi: [22, 10], bd: [22, 10], cadera: -10 }),
  (k) => ({ bd: [98, 66 + 14 * sin(k * 26)], md: 'palma', boca: 2, cejas: 0.9, inclina: 5 }),
  (k) => ({ cadera: 16 * sin(k * 4 * PI), torso: -9 * sin(k * 4 * PI), inclina: 5 * sin(k * 4 * PI + 0.6), bi: [24 + 10 * sin(k * 4 * PI), 30], bd: [24 - 10 * sin(k * 4 * PI), 30], mi: 'puno', md: 'puno', boca: 2, vaiven: -sin(k * 4 * PI) }),
  () => ({ guino: true, inclina: 6, boca: 2, cejas: 0.5 }),
];

export function poseDe(gesto: Gesto, t: number, f = 0): Pose {
  const u = t + f * 1.7, pa = (u % 3.1) < 0.13 || ((u + 0.9) % 6.2) < 0.12, r = onda(u, 3.2);
  const b: Pose = {
    ...QUIETO, g: 0.45 * onda(u, 6) + 0.15 * onda(u, 3), v: 0.2 * onda(u, 4), inclina: 2.5 * onda(u, 6, 1), giro: 0.07 * onda(u, 8), ojos: pa ? 3 : 1, mirarX: 0.7 * onda(u, 6, 0.4), cejas: max(0, onda(u, 6, 2)) * 0.7,
    respira: 0.5 + 0.5 * r, estira: 0.004 * r, vaiven: onda(u, 3.2, 0.8) * 0.6, cadera: 7 * onda(u, 6), torso: -2.5 * onda(u, 6), bi: [13 + 2.5 * r, -4 - 2 * onda(u, 6)], bd: [13 + 2.5 * onda(u, 3.2, 0.6), -4 + 2 * onda(u, 6)],
  };
  switch (gesto) {
    case 'espera': {
      // cada pocos segundos, un ratito distinto
      const D = 4.6, n = Math.floor(u / D), k = (u % D) / D, i = Math.floor(azar(n + f * 13) * (RATITOS.length + 3)), h = RATITOS[i];
      if (!h || n === 0) return b;
      const vol = sua(0.12, 0.24, k) * (1 - sua(0.76, 0.9, k));
      return entrePoses(b, { ...b, ...h(k), ojos: b.ojos } as Pose, vol);
    }
    case 'saluda': { const k = onda(u, 0.75); return { ...b, inclina: 6 + 2 * k, giro: 0.12, boca: 2, cejas: 0.8, bd: [104, 62 + 16 * k], md: 'palma', giroMano: -10 * k, torso: 4, cadera: -8, salto: -5 * abs(k), pi: 0, bi: [20 + 4 * k, 6], vaiven: k }; }
    case 'celebra': { const c = (u % 0.95) / 0.95, h = max(0, sin(PI * (c * 1.25 - 0.25))), a = 1 - sua(0, 0.2, c) + sua(0.92, 1, c); return { ...b, salto: -110 * h, estira: 0.05 * h - 0.06 * a, pi: 0.6 * h, pd: 0.6 * h, bi: [132 + 20 * h, 22], bd: [132 + 20 * h, 22], mi: 'puno', md: 'puno', boca: 3, ojos: h > 0.55 ? 3 : 1, cejas: 1, v: 0.6 * h, inclina: 6 * onda(u, 1.9), vaiven: onda(u, 0.95) * 1.8 }; }
    case 'baila': { const k = onda(u, 1.1), s = onda(u, 1.1, 1), c = onda(u, 4.4); return { ...b, giro: 0.45 * c, cadera: 24 * k, torso: -15 * k, inclina: 8 * s, g: 0.5 * s, salto: -11 * abs(k), estira: -0.02 * abs(s), pi: max(0, k) * 0.28, pd: max(0, -k) * 0.28, bi: [62 + 34 * k, 62 + 20 * s], bd: [62 - 34 * k, 62 - 20 * s], mi: 'puno', md: 'puno', boca: 2, ojos: c > 0.75 ? 3 : b.ojos, vaiven: -1.6 * s }; }
    case 'habla': { const m = Math.floor(u * 7), o = onda(u, 1.4), w = onda(u, 2.3); return { ...b, boca: ([1, 3, 2, 3, 5, 3, 4] as const)[Math.floor(azar(m) * 7)], bd: [28 + 8 * onda(u, 1.8), 92 + 16 * o], md: 'palma', bi: [20 + 6 * w, 40 * sua(0, 1, w)], mi: w > 0.3 ? 'palma' : 'mano', cejas: 0.4 + 0.5 * onda(u, 1.8), giro: 0.12 * w, torso: 4 * o, inclina: 4 * w, v: 0.25 * o }; }
    case 'anda': { const T = 1.05, k = onda(u, T), c = onda(u, T, PI / 2), l = max(-1, min(1, 2.6 * onda(u, 8.4))), z = 1.15 * l; return { ...b, giro: z, salto: -9 * abs(c), ai: 0.85 * k, ad: -0.85 * k, pi: 0.3 * max(0, c), pd: 0.3 * max(0, -c), fi: [-26 * k, 16 + 10 * max(0, -k)], fd: [26 * k, 16 + 10 * max(0, k)], bi: [9, 0], bd: [9, 0], cadera: 0, torso: 0, inclina: 1.5 * k, boca: 2, vaiven: 1.1 * k - 0.6 * l, g: 0, mirarX: 0 }; }
    case 'rie': { const k = abs(onda(u, 0.42)); return { ...b, v: 0.5 + 0.3 * k, inclina: 5 * onda(u, 1.7), boca: 3, ojos: 3, cejas: 1, salto: -6 * k, torso: 5 * onda(u, 0.84), estira: -0.012 * k, bi: [30, -118], bd: [30 + 4 * k, -118], mi: 'puno', md: 'mano', zi: 1, zd: 1, vaiven: 1.2 * onda(u, 0.42) }; }
    case 'piensa': return { ...b, bd: [14, -167 + 3 * onda(u, 0.9)], fd: [60, -60], md: 'puno', zd: 2, bi: [22, -100], mi: 'mano', zi: 1, inclina: 7 + 2 * onda(u, 5), g: 0.5, v: 0.3, mirarX: 0.8, mirarY: -0.8, cejas: 0.5 + 0.5 * onda(u, 2.6), boca: 5, cadera: -8 };
    case 'aplaude': { const k = abs(onda(u, 0.62)); return { ...b, bi: [26 + 10 * k, -118 + 34 * k], bd: [26 + 10 * k, -118 + 34 * k], mi: 'palma', md: 'palma', zi: 1, zd: 1, boca: 3, cejas: 0.8, salto: -7 * k, inclina: 4 * onda(u, 1.24), vaiven: k }; }
    case 'gira': { const D = 3.4, k = (u % D) / D, a = sua(0.08, 0.5, k), v = max(0, sin(PI * min(1, max(0, (k - 0.08) / 0.46)))), p = sua(0.5, 0.58, k) * (1 - sua(0.9, 1, k)); return { ...b, giro: 2 * PI * a, giroCabeza: 0.5 * v, vuelo: v, vaiven: 1.8 * v, bi: [13 + 62 * v + 31 * p, 8 - 95 * p], bd: [13 + 62 * v + 85 * p, 8 + 60 * p], mi: p > 0.5 ? 'puno' : 'mano', md: p > 0.5 ? 'palma' : 'mano', zi: p > 0.5 ? 1 : 0, salto: -22 * v, pi: 0.14 * v, boca: 2, cejas: v, cadera: 10 * p, inclina: 6 * p }; }
    case 'guina': { const k = (u % 2.6) / 2.6, p = sua(0.1, 0.2, k) * (1 - sua(0.7, 0.8, k)); return { ...b, guino: p > 0.5, inclina: 9 * p, boca: 2, cejas: 0.6 * p, bd: [40 * p + 13, -3 + 100 * p], md: p > 0.4 ? 'puno' : 'mano', cadera: 12 * p, bi: [13 + 31 * p, -3 - 95 * p], mi: 'puno', zi: 1, giro: 0.15 * p }; }
    case 'sorpresa': { const k = (u % 3) / 3, p = sua(0.08, 0.16, k) * (1 - sua(0.8, 0.95, k)), z = max(0, sin(PI * min(1, max(0, (k - 0.06) / 0.16)))); return { ...b, boca: p > 0.4 ? 4 : 1, cejas: 1.5 * p, ojos: 1, salto: -46 * z, estira: 0.05 * z, pi: 0.2 * z, pd: 0.2 * z, bi: [13 + 40 * p, -3 + 105 * p], bd: [13 + 40 * p, -3 + 105 * p], mi: p > 0.4 ? 'palma' : 'mano', md: p > 0.4 ? 'palma' : 'mano', v: 0.4 * p, vaiven: 2 * z, mirarX: 0 }; }
    case 'estira': { const k = (u % 4.4) / 4.4, p = sua(0.08, 0.3, k) * (1 - sua(0.68, 0.86, k)); return { ...b, bi: [13 + 152 * p, -3 + 14 * p], bd: [13 + 152 * p, -3 + 14 * p], mi: p > 0.5 ? 'puno' : 'mano', md: p > 0.5 ? 'puno' : 'mano', estira: 0.045 * p, salto: -8 * p, inclina: 10 * p * onda(u, 2.2), torso: 8 * p * onda(u, 2.2), ojos: p > 0.5 ? 3 : b.ojos, boca: p > 0.6 ? 4 : 1, v: 0.7 * p }; }
  }
  return b;
}
