// Cómo se mueven los personajes: cada animación es una función del tiempo, así
// que se ve igual en el móvil, en las historias y al exportarlas.

import { llevar, type Objeto, type Postura, QUIETO } from './modelo';

const { sin, cos, PI, max, min, abs, pow, floor } = Math;
const fr = (x: number) => x - floor(x);
const ida = (a: number, b: number, x: number) => {
  const k = max(0, min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export const ANIMACIONES = {
  quieto: 'Tranquilo',
  posar: 'Posar',
  saludar: 'Saludar',
  bailar: 'Bailar',
  celebrar: 'Celebrar',
  reir: 'Reír',
  pensar: 'Pensar',
  corazon: 'Corazón',
  cantar: 'Cantar',
  aplaudir: 'Aplaudir',
  sorpresa: 'Sorpresa',
  triste: 'Triste',
  hablar: 'Hablar',
  andar: 'Andar',
  foto: 'Hacer una foto',
  leer: 'Leer',
  buscar: 'Buscar con lupa',
  dibujar: 'Dibujar',
  movil: 'Hacerse un selfi',
} as const;
export type Animacion = keyof typeof ANIMACIONES;

export const OBJETO: Partial<Record<Animacion, Objeto>> = {
  cantar: 'micro',
  foto: 'camara',
  leer: 'libro',
  buscar: 'lupa',
  dibujar: 'lapiz',
  movil: 'movil',
  corazon: 'corazon',
};

/** La postura en un momento dado. `s` es un número distinto por persona, para que no vayan a la vez. */
export function animar(a: Animacion, t: number, s = 0): Postura {
  const o: Postura = { ...QUIETO };
  const u = t + s * 1.7;
  // siempre: respirar, un pequeño vaivén, parpadear y mirar alrededor
  const res = sin(u * 1.9);
  o.pechoX = res * 0.012;
  o.hIZ += res * 0.012;
  o.hDZ += res * 0.012;
  o.cadZ = sin(u * 0.8) * 0.018;
  o.pechoZ = -o.cadZ * 1.3;
  o.cabZ = sin(u * 0.63) * 0.03;
  const ciclo = fr(u / 3.7 + s * 0.31) * 3.7;
  o.parpado = ciclo < 0.18 ? sin((ciclo / 0.18) * PI) : 0;
  const mira = floor(u / 2.9);
  const r = fr(sin(mira * 91.7 + s * 13) * 437.5);
  const lleva = ida(0, 0.18, fr(u / 2.9) * 2.9);
  const r0 = fr(sin((mira - 1) * 91.7 + s * 13) * 437.5);
  o.mirarX = ((r0 + (r - r0) * lleva) * 2 - 1) * 0.35;

  // las dos manos a la vez, en espejo
  const manos = (x: number, y: number, z: number, codo: [number, number, number] = [0.6, -1, -0.2]) => {
    llevar(o, 'I', [x, y, z], codo);
    llevar(o, 'D', [-x, y, z], codo);
  };
  const rodillas = (k: number) => Object.assign(o, { pIX: k, rI: k * 2, pDX: k, rD: k * 2 });

  switch (a) {
    case 'quieto':
      o.cabY = o.mirarX * 0.35;
      break;
    case 'posar':
      // con las manos en la cintura
      manos(0.185, -0.135, 0.075, [1, 0.1, -0.35]);
      Object.assign(o, { dI: 0.2, dD: 0.2, gI: -0.5, gD: -0.5, mI: -0.5, mD: -0.5, pIZ: 0.1, pDZ: 0.1, cabY: o.mirarX * 0.3, cejas: 0.25 });
      break;
    case 'saludar': {
      const w = sin(u * 8.5);
      llevar(o, 'D', [-0.36 + w * 0.02, 0.44, 0.1], [0.9, -1, 0]);
      Object.assign(o, { gD: -0.1, mD: w * 0.12, dD: 0.02, cabZ: 0.07, pechoZ: -0.04, boca: 'risa', abrir: 0.85, cejas: 0.6, mirarX: 0 });
      o.hDZ += w * 0.05;
      o.cD += w * 0.13;
      break;
    }
    case 'bailar': {
      const b = u * PI * 2 * 0.95, bote = abs(sin(b)), k = sin(b);
      rodillas(0.14 + bote * 0.2);
      llevar(o, 'I', [0.24 + k * 0.04, 0.16 + k * 0.13, 0.25], [1, -0.8, -0.2]);
      llevar(o, 'D', [-0.24 + k * 0.04, 0.16 - k * 0.13, 0.25], [1, -0.8, -0.2]);
      Object.assign(o, { x: k * 0.045, pIZ: 0.13, pDZ: 0.13, cadZ: k * 0.13, pechoZ: -k * 0.17, pechoY: sin(b / 2) * 0.22, cabZ: k * 0.13, cabX: bote * 0.06, dI: 0.95, dD: 0.95, boca: 'risa', abrir: 0.8, cejas: 0.5, mirarX: 0 });
      break;
    }
    case 'celebrar': {
      const f = fr(u / 0.95), aire = f > 0.3 && f < 0.82 ? sin(((f - 0.3) / 0.52) * PI) : 0;
      const agacha = f <= 0.3 ? sin((f / 0.3) * PI) : f >= 0.82 ? sin(((f - 0.82) / 0.18) * PI) * 0.7 : 0;
      const br = ida(0.1, 0.4, f) * (1 - ida(0.8, 1, f));
      manos(0.3 - br * 0.01, 0.42 + br * 0.28, 0.12, [1, -0.6, 0.1]);
      Object.assign(o, { y: aire * 0.24, pIX: agacha * 0.5 + aire * 0.4, rI: agacha * 1.0 + aire * 1.1, pDX: agacha * 0.5, rD: agacha * 1.0 + aire * 0.4, dI: 0.95, dD: 0.95, gI: 0.6, gD: 0.6, pechoX: agacha * 0.16 - aire * 0.07, cabX: -aire * 0.12, boca: aire > 0.2 ? 'abierta' : 'risa', abrir: 0.8 + aire * 0.2, cejas: 0.9, parpado: 0, mirarX: 0 });
      break;
    }
    case 'reir': {
      const v = abs(sin(u * 8)), l = sin(u * 1.4);
      llevar(o, 'I', [0.05, 0.0 + v * 0.01, 0.17], [1, -0.7, 0.2]);
      rodillas(0.1);
      Object.assign(o, { hDX: 0.25, cD: 0.5, dI: 0.25, pechoX: 0.1 + v * 0.045, cabX: -0.12 + v * 0.06, cabZ: l * 0.09, parpado: 1, boca: 'risa', abrir: 0.8 + v * 0.2, cejas: 0.8 });
      break;
    }
    case 'pensar':
      llevar(o, 'D', [-0.075, 0.245 + sin(u * 2.2) * 0.003, 0.185], [0.35, -1, 0.1]);
      llevar(o, 'I', [-0.045, 0.035, 0.2], [1, -0.6, 0.1]);
      Object.assign(o, { dD: 0.85, iD: 0.35, gD: 0.5, dI: 0.35, cabZ: 0.1 + sin(u * 0.9) * 0.025, cabX: -0.05, mirarX: 0.8, mirarY: 0.9, cejas: 0.5, enfado: 0.12, cadZ: 0.035 });
      break;
    case 'corazon': {
      const p = pow(abs(sin(u * 2.6)), 6), z = 0.2 + p * 0.012;
      manos(0.135, 0.07, z, [1, -0.8, -0.1]);
      Object.assign(o, { dI: 0.3, dD: 0.3, mI: -0.55, mD: -0.55, y: p * 0.008, cabZ: sin(u * 1.3) * 0.1, pechoZ: sin(u * 1.3) * 0.06, boca: 'risa', abrir: 0.8, cejas: 0.6, parpado: sin(u * 1.3) > 0.5 ? 1 : o.parpado, mirarX: 0 });
      break;
    }
    case 'cantar': {
      const v = 0.5 + 0.5 * sin(u * 7.3) * sin(u * 2.1), l = sin(u * 1.7);
      llevar(o, 'D', [-0.13, 0.285, 0.185], [0.9, -1, -0.1]);
      llevar(o, 'I', [0.44, 0.2 + l * 0.12, 0.2], [0.8, -1, -0.2]);
      rodillas(0.07 + abs(l) * 0.06);
      Object.assign(o, { dD: 0.82, gD: -0.35, dI: 0.12, gI: -0.8, cadZ: l * 0.07, pechoZ: -l * 0.08, cabX: -0.06 - v * 0.05, cabZ: l * 0.07, parpado: l > 0.55 ? 1 : 0, boca: 'abierta', abrir: 0.25 + v * 0.75, cejas: 0.3 + v * 0.7, mirarX: 0 });
      break;
    }
    case 'aplaudir': {
      const c = pow(0.5 + 0.5 * sin(u * 13), 1.4);
      manos(0.095 + c * 0.075, 0.13, 0.24, [1, -0.9, -0.1]);
      Object.assign(o, { dI: 0.05, dD: 0.05, boca: 'risa', abrir: 0.85, cejas: 0.6, cabZ: sin(u * 2) * 0.05, y: abs(sin(u * 6.5)) * 0.006 });
      break;
    }
    case 'sorpresa': {
      const v = sin(u * 1.5) * 0.004;
      manos(0.215, 0.27 + v, 0.09, [0.7, -1, 0.1]);
      Object.assign(o, { dI: 0.12, dD: 0.12, gI: 0.5, gD: 0.5, pechoX: -0.07, cabX: -0.05, boca: 'o', abrir: 0.9, cejas: 1.5, mirarX: 0 });
      break;
    }
    case 'triste':
      Object.assign(o, { pechoX: 0.13, cabX: 0.18, cabZ: 0.07 + sin(u * 0.8) * 0.03, hIX: 0.06, hDX: 0.06, hIZ: 0.1, hDZ: 0.1, parpado: max(o.parpado, 0.2), mirarY: -0.7, enfado: -1.05, cejas: 0.5, boca: 'triste' });
      break;
    case 'hablar': {
      const v = max(0, sin(u * 11) * 0.5 + sin(u * 6.3) * 0.5), g = sin(u * 2.3), g2 = sin(u * 1.7 + 1);
      llevar(o, 'D', [-0.25 + g2 * 0.04, 0.09 + g * 0.06, 0.25], [0.8, -1, -0.2]);
      llevar(o, 'I', [0.24 + g * 0.03, 0.02 + g2 * 0.05, 0.24], [0.8, -1, -0.2]);
      Object.assign(o, { gD: -0.7, gI: -0.7, dD: 0.18, dI: 0.22, cabX: g * 0.035, cabY: g2 * 0.09, boca: v > 0.1 ? 'abierta' : 'normal', abrir: v * 0.8, cejas: 0.3 + g * 0.4 });
      break;
    }
    case 'andar': {
      const p = u * 5.4, k = sin(p);
      Object.assign(o, { pIX: k * 0.46, pDX: -k * 0.46, rI: max(0, cos(p)) * 0.8 + 0.06, rD: max(0, -cos(p)) * 0.8 + 0.06, hIX: -k * 0.45, hDX: k * 0.45, cI: 0.5, cD: 0.5, dI: 0.5, dD: 0.5, pechoY: k * 0.08, cadZ: k * 0.02, pechoX: 0.03, mirarX: 0, pIZ: 0.02, pDZ: 0.02 });
      break;
    }
    case 'foto': {
      const c = fr(u / 2.6), clic = c > 0.7 && c < 0.78 ? 1 : 0;
      manos(0.135, 0.375, 0.2, [0.9, -1, 0]);
      rodillas(0.1);
      Object.assign(o, { dI: 0.55, dD: 0.55, iD: 0.4 - clic * 0.4, gI: 0.35, gD: 0.35, mI: -0.35, mD: -0.35, cabZ: 0.05, pechoX: 0.03, cejas: 0.4, mirarX: 0, parpado: 0 });
      break;
    }
    case 'leer':
      manos(0.165, 0.03, 0.2, [0.9, -1, -0.1]);
      Object.assign(o, { dI: 0.45, dD: 0.45, gI: -0.7, gD: -0.7, cabX: 0.2, cabY: sin(u * 1.1) * 0.05, mirarX: sin(u * 2.4) * 0.5, mirarY: -0.9, cejas: 0.3 + sin(u * 0.7) * 0.3 });
      break;
    case 'buscar': {
      const l = sin(u * 1.15);
      llevar(o, 'D', [-0.12, 0.25, 0.25], [0.8, -1, 0]);
      rodillas(0.12);
      Object.assign(o, { dD: 0.85, gD: -0.15, pechoX: 0.12, pechoY: l * 0.26, cabX: 0.05, cabY: l * 0.1, mirarY: -0.2, mirarX: -0.35 + l * 0.4, enfado: 0.4, cejas: 0.2, hIX: -0.1, hIZ: 0.3, cI: 0.8 });
      break;
    }
    case 'dibujar': {
      const l = sin(u * 5.2), l2 = sin(u * 1.3);
      llevar(o, 'D', [-0.25 + l2 * 0.07 + l * 0.012, 0.2 + l * 0.02 + sin(u * 2) * 0.04, 0.36], [0.8, -1, -0.1]);
      llevar(o, 'I', [0.2, -0.13, 0.08], [1, 0.1, -0.35]);
      Object.assign(o, { dD: 0.6, iD: 0.45, gD: -0.25, gI: -0.5, mI: -0.5, dI: 0.2, cabY: -0.1 - l2 * 0.09, cabZ: 0.07, mirarX: -0.4 - l2 * 0.3, mirarY: -0.1, cejas: 0.35 });
      break;
    }
    case 'movil': {
      const p2 = sin(u * 1.6);
      llevar(o, 'D', [-0.4, 0.4, 0.27], [0.8, -1, 0]);
      llevar(o, 'I', [0.3, 0.31, 0.17], [1, -0.8, -0.1]);
      Object.assign(o, { dD: 0.3, gD: -0.1, dI: 1, iI: 1, gI: 1.3, cabZ: 0.1 + p2 * 0.04, pechoZ: 0.06, cadZ: -0.04, boca: 'risa', abrir: 0.9, cejas: 0.6, mirarX: -0.35, mirarY: 0.15 });
      break;
    }
  }
  return o;
}
