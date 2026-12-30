// La carrera: tu personaje corre por las ciudades del grupo; se toca para
// saltar (más tiempo, más alto). El recorrido sale de la semilla, y las
// partidas de los demás se repiten tal cual (sus toques) como fantasmas.
// Todo el movimiento va a pasos fijos de 1/120 s: el mismo toque da el mismo salto.

import { QUIETO, type Pose } from '@/personaje/marioneta';

import * as THREE from 'three';

import { azarDe, LETRA, lienzo, MANO, TINTA, tira, type Jugador, type Opciones, type Partida } from './comun';
import { COLORES, curvado, curvar, enPantalla, escena, mancha, Recorte, Taller } from './tres';

const DT = 1 / 120, METRO = 30, ALTO = 118;
/** La velocidad depende solo de por dónde vas. */
const vel = (x: number) => Math.min(560, 275 + x * 0.0125);

type Tipo = 'maleta' | 'pila' | 'valla' | 'cono' | 'charco' | 'gaviota';
type Obst = { t: Tipo; x: number; w: number; h: number; y: number };
type Sello = { x: number; y: number };
const TAM: Record<Tipo, [number, number]> = { maleta: [34, 46], pila: [44, 80], valla: [58, 42], cono: [28, 36], charco: [96, 0], gaviota: [44, 24] };

/** El recorrido, según se va necesitando. */
export function recorrido(semilla: number) {
  const r = azarDe(semilla), obst: Obst[] = [], sellos: Sello[] = [];
  let x = 950;
  const hasta = (lejos: number) => {
    while (x < lejos) {
      const n = x / METRO, v = vel(x), opciones: Tipo[] = ['maleta', 'cono', 'valla'];
      if (n > 90) opciones.push('charco', 'maleta');
      if (n > 170) opciones.push('pila', 'gaviota');
      if (n > 380) opciones.push('pila', 'charco', 'gaviota');
      const t = opciones[Math.floor(r() * opciones.length)], [w0, h] = TAM[t], w = t === 'charco' ? w0 + r() * 60 : w0;
      // la gaviota vuela baja (se salta) o alta (se pasa por debajo sin saltar)
      const alta = t === 'gaviota' && r() < 0.45;
      obst.push({ t, x, w, h, y: t === 'gaviota' ? (alta ? 122 : 26) : 0 });
      const arco = r();
      if (arco < 0.5) {
        if (alta) for (let i = 0; i < 3; i++) sellos.push({ x: x - 24 + i * 46, y: 36 });
        else for (let i = -1; i <= 1; i++) sellos.push({ x: x + w / 2 + i * v * 0.17, y: h + 78 - Math.abs(i) * 26 });
      }
      const seguido = v * (1.02 + r() * 0.78 + Math.max(0, 0.3 - n / 900));
      if (arco > 0.72) for (let i = 0; i < 4; i++) sellos.push({ x: x + w + seguido * 0.5 + (i - 1.5) * 36, y: 34 });
      x += w + seguido;
    }
  };
  return { obst, sellos, hasta };
}
type Recorrido = ReturnType<typeof recorrido>;

type Corredor = { x: number; y: number; vy: number; paso: number; antes: boolean; quiere: number; margen: number; i: number; caido: '' | 'golpe' | 'agua' };
const nuevo = (): Corredor => ({ x: 0, y: 0, vy: 0, paso: 0, antes: false, quiere: 0, margen: 0, i: 0, caido: '' });
function mover(s: Corredor, toca: boolean, R: Recorrido) {
  if (s.caido) return;
  s.paso++; s.x += vel(s.x) * DT;
  if (toca && !s.antes) s.quiere = 0.13;
  s.antes = toca;
  s.margen = s.y <= 0 && s.vy <= 0 ? 0.08 : s.margen - DT;
  if (s.quiere > 0 && s.margen > 0) { s.vy = 760; s.quiere = s.margen = 0; }
  s.quiere -= DT;
  if (s.vy !== 0 || s.y > 0) {
    s.vy -= (s.vy > 0 ? (toca ? 1500 : 3900) : 2700) * DT; s.y += s.vy * DT;
    if (s.y <= 0) { s.y = 0; s.vy = 0; }
  }
  R.hasta(s.x + 1400);
  while (s.i < R.obst.length && R.obst[s.i].x + R.obst[s.i].w < s.x - 30) s.i++;
  for (let j = s.i; j < R.obst.length && R.obst[j].x < s.x + 40; j++) {
    const o = R.obst[j];
    if (o.t === 'charco') { if (s.y <= 0 && s.x > o.x + 12 && s.x < o.x + o.w - 12) s.caido = 'agua'; }
    else if (s.x + 13 > o.x + 5 && s.x - 13 < o.x + o.w - 5 && s.y < o.y + o.h - 5 && s.y + 92 > o.y + 4) s.caido = 'golpe';
  }
}

/** Una partida jugada sola hasta «fin» metros (para probar, y para los rivales de mentira). */
export function robot(semilla: number, fin: number) {
  const R = recorrido(semilla), s = nuevo(), saltos: [number, number][] = [];
  let suelta = -1;
  const prueba = (pulsa: number, dura: number) => {
    const q = { ...s }; let vuela = false;
    for (let k = 0; k < 240; k++) { mover(q, k < pulsa, R); if (q.caido) return false; if (q.y > 0) vuela = true; else if (vuela || !pulsa) { if (--dura <= 0) return true; } }
    return true;
  };
  while (!s.caido && s.paso < 120 * 300) {
    // salta cuando ya hace falta y le sale bien; si no le sale, espera hasta el último momento
    const n = s.y <= 0 && s.paso > suelta && s.x / METRO < fin && !prueba(0, 26) ? ([4, 16, 28, 44, 62].find((m) => prueba(m, 10)) ?? 0) : 0;
    if (n) {
      saltos.push([s.paso, s.paso + n]); suelta = s.paso + n;
    }
    mover(s, s.paso < suelta, R);
  }
  return { metros: Math.floor(s.x / METRO), saltos };
}

// ───────── posturas ─────────
const corre = (k: number): Pose => {
  const a = Math.sin(k * 2 * Math.PI), c = Math.cos(k * 2 * Math.PI);
  return { ...QUIETO, giro: 1.1, giroCabeza: -0.3, boca: 2, cejas: 0.5, salto: -34 * Math.abs(a) + 6, ai: 1.7 * a, ad: -1.7 * a, pi: 0.12 + 0.95 * Math.max(0, c), pd: 0.12 + 0.95 * Math.max(0, -c), fi: [-62 * a, 78], fd: [62 * a, 78], bi: [14, 0], bd: [14, 0], mi: 'puno', md: 'puno', zi: 1, zd: 0, vaiven: 1.8 * a, v: 0.2, inclina: 7, torso: 10 };
};
const SALTA: Pose = { ...QUIETO, giro: 0.95, giroCabeza: -0.3, boca: 4, cejas: 1.2, ai: 1.6, ad: -1.5, pi: 0.75, pd: 0.5, fi: [-60, 60], fd: [120, 20], bi: [22, 0], bd: [22, 0], mi: 'palma', md: 'puno', vaiven: 2, v: 0.6 };
const CAE: Pose = { ...QUIETO, giro: 0.5, boca: 4, cejas: 1.5, ai: 0.5, ad: -0.5, pi: 0.4, pd: 0.4, bi: [80, 40], bd: [80, 40], mi: 'palma', md: 'palma', ojos: 1, vaiven: 2 };
const SENTADO: Pose = { ...QUIETO, giro: 0.3, boca: 1, ojos: 3, inclina: 10, bi: [22, -150], bd: [16, 0], mi: 'palma', zi: 1, vaiven: 0 };

// ───────── las ciudades ─────────
type Ciudad = { nombre: string; cielo: [string, string]; suelo: string; fondo: string; camino: string; borde: string; tinta: string; luz: string; nieve?: boolean; trozo: (T: Taller, r: () => number, i: number) => void };
const TROZO = 480, TRAMO = 16;
const ventanas = (T: Taller, x: number, z: number, w: number, h: number, c: string) => { const n = Math.max(1, Math.floor(w / 26)); for (let y = 24; y < h - 16; y += 34) for (let i = 0; i < n; i++) T.pieza(HOJA, c, x - w / 2 + ((i + 0.5) * w) / n, y, z + 0.6, [0, 0, 0], [11, 17, 1]); };
const casa = (T: Taller, x: number, z: number, w: number, h: number, c: string, vidrio: string, techo?: string, pico?: string) => { T.caja(c, x, 0, z - 35, w, h, 70); ventanas(T, x, z, w, h, vidrio); if (techo) T.caja(techo, x, h, z - 35, w + 8, 7, 78); if (pico) T.pieza(PRISMA, pico, x, h + w * 0.2, z - 35, [0, 0, 0], [w * 0.62, w * 0.4, 82]); };
const pino = (T: Taller, x: number, z: number, h: number, nieve = true) => { T.tubo('#6B5140', x, 0, z, h * 0.05, h * 0.2); for (let i = 0; i < 3; i++) T.cono(['#3E6B66', '#4A7B74', '#578A82'][i], x, h * (0.14 + i * 0.24), z, h * (0.31 - i * 0.075), h * 0.42); if (nieve) T.cono('#FFFFFF', x, h * 0.83, z, h * 0.09, h * 0.23); };
const palmera = (T: Taller, x: number, z: number, h: number) => { for (let i = 0; i < 4; i++) T.tubo(i % 2 ? '#9B7A52' : '#8A6A45', x + i * i * 1.6, (h * i) / 4, z, 6 - i * 0.6, h / 4 + 2, -0.05 * i); const a = x + 17; for (let i = 0; i < 7; i++) { const g = (i * 2 * Math.PI) / 7; T.pieza(BOLITA, i % 2 ? '#5B9A64' : '#4A8557', a + 27 * Math.cos(g), h - 6, z + 27 * Math.sin(g), [0, -g, -0.38], [32, 4, 9]); } T.bola('#D9A23F', a, h - 6, z + 8, 6); };
const arbol = (T: Taller, x: number, z: number, h: number, c: string) => { T.tubo('#5D4736', x, 0, z, 5, h * 0.55); T.bola(c, x, h * 0.72, z, h * 0.27); T.bola(c, x + h * 0.17, h * 0.6, z + 6, h * 0.19); };
const PLAYA: Ciudad = {
  nombre: 'Cádiz', cielo: ['#5CBCCB', '#FDF0D0'], suelo: '#F0D8A2', fondo: '#3FA0AE', camino: '#FFF6E2', borde: '#E3C07E', tinta: '#17414A', luz: '#FFF3DC',
  trozo: (T, r, i) => {
    if (i === 6) { T.caja('#F2D59A', 240, 0, -300, 190, 120, 120); T.bola('#E9B23F', 240, 128, -300, 62, 1.15); T.tubo('#F2D59A', 240, 190, -300, 12, 26); T.cono('#E9B23F', 240, 214, -300, 13, 24); for (const a of [128, 352]) { T.caja('#F7E3B5', a, 0, -270, 46, 190, 46); T.caja('#E9B23F', a, 190, -270, 52, 7, 52); T.bola('#E9B23F', a, 204, -270, 20); ventanas(T, a, -247, 40, 180, '#8A6A45'); } }
    else { let a = 34 + r() * 30; while (a < 450) { const w = 62 + r() * 34; if (r() < 0.78) casa(T, a + w / 2, -190 - r() * 70, w, 66 + r() * 92, ['#FFFFFF', '#FBF3E4', '#F6E3B8', '#CFE6E4'][Math.floor(r() * 4)], '#4F9C98', r() < 0.5 ? '#E3B96A' : '#FFFFFF'); a += w + 10; } }
    palmera(T, 60 + r() * 120, -152, 130 + r() * 40); if (r() < 0.6) palmera(T, 330 + r() * 90, -158, 120 + r() * 50);
    if (r() < 0.5) { const a = 100 + r() * 300; T.caja('#FFFFFF', a, 0, -640, 70, 12, 24); T.pieza(VELA, '#FFFFFF', a, 12, -640, [0, 0, 0], [46, 90, 1]); }
    // la arena de delante: sombrillas, toallas y conchas
    const s = 80 + r() * 300, c = ['#E9B23F', '#4F9C98', '#FFFFFF'][Math.floor(r() * 3)]; T.tubo('#8A6A45', s, 0, 300, 2.5, 78); T.cono(c, s, 64, 300, 48, 24); T.caja(c === '#FFFFFF' ? '#4F9C98' : '#FFFFFF', s + 62, 0, 312, 62, 2, 26, 0.15); for (let k = 0; k < 5; k++) T.bola('#E3C07E', r() * 470, 0, 70 + r() * 210, 7 + r() * 9, 0.4);
  },
};
const NIEVE: Ciudad = {
  nombre: 'Berlín', cielo: ['#7FA3C0', '#EAF1F5'], suelo: '#FBFDFF', fondo: '#E3ECF2', camino: '#C9D8E3', borde: '#AFC4D3', tinta: '#1D3547', luz: '#F2F7FF', nieve: true,
  trozo: (T, r, i) => {
    if (i === 9) { T.cono('#8FA3B3', 240, 0, -520, 34, 340); T.tubo('#A9BAC8', 240, 0, -520, 9, 420); T.bola('#C9D6DF', 240, 330, -520, 42); T.tubo('#8FA3B3', 240, 322, -520, 43, 9); T.tubo('#D9A23F', 240, 410, -520, 3.5, 110); }
    if (i === 4) { T.caja('#E8D9B8', 240, 0, -270, 250, 12, 70); for (let k = 0; k < 6; k++) T.tubo('#F1E4C6', 135 + k * 42, 12, -250, 9, 112); T.caja('#E8D9B8', 240, 124, -262, 262, 26, 62); T.caja('#F1E4C6', 240, 150, -262, 110, 22, 50); T.caja('#FFFFFF', 240, 172, -262, 116, 6, 56); T.caja('#5E8C82', 240, 178, -262, 44, 24, 18); }
    else { let a = 30 + r() * 40; while (a < 440) { const w = 70 + r() * 30; if (r() < 0.72) casa(T, a + w / 2, -200 - r() * 60, w, 74 + r() * 70, ['#C9A15C', '#8FB0A9', '#D8C9A8', '#7E9AB0'][Math.floor(r() * 4)], '#FFF0B8', undefined, '#FFFFFF'); a += w + 14; } }
    for (let k = 0; k < 4; k++) pino(T, r() * 470, -150 - r() * 26, 86 + r() * 70); for (let k = 0; k < 5; k++) pino(T, r() * 480, -330 - r() * 260, 110 + r() * 90);
    pino(T, 40 + r() * 400, 250 + r() * 60, 70 + r() * 40); for (let k = 0; k < 4; k++) T.bola('#FFFFFF', r() * 470, 0, 74 + r() * 180, 20 + r() * 26, 0.42);
    if (r() < 0.45) { const a = 60 + r() * 340; T.bola('#FFFFFF', a, 15, 215, 20); T.bola('#FFFFFF', a, 43, 215, 14); T.bola('#FFFFFF', a, 63, 215, 10); T.cono('#E9943F', a, 60, 226, 2.5, 8, 0); T.caja('#2F6E5B', a, 50, 215, 25, 6, 25); T.caja('#33363D', a, 71, 215, 15, 13, 15); }
  },
};
const TARDE: Ciudad = {
  nombre: 'Buenos Aires', cielo: ['#2C6484', '#FBD992'], suelo: '#7FA58C', fondo: '#6A9486', camino: '#D9CDB4', borde: '#A99B80', tinta: '#FFFFFF', luz: '#FFE0A6',
  trozo: (T, r, i) => {
    if (i === 7) { T.pieza(OBEL, '#F7EFDC', 240, 170, -300, [0, Math.PI / 4, 0], [1, 1, 1]); T.pieza(PICO, '#F7EFDC', 240, 354, -300, [0, Math.PI / 4, 0], [1, 1, 1]); T.caja('#D9CDB4', 240, 0, -300, 90, 14, 90); }
    let a = 6; while (a < 450) { const w = 66 + r() * 36; if (!(i === 7 && a > 90 && a < 330)) casa(T, a + w / 2, -205 - r() * 50, w, 96 + r() * 150, ['#D9A23F', '#4C7F96', '#E8DCC0', '#7FA69A', '#2F6278', '#C98F5A'][Math.floor(r() * 6)], '#FFF0B8', '#F4EAD2'); a += w + 4; }
    for (let k = 0; k < 3; k++) T.caja(['#3F7088', '#54869A'][k % 2], 60 + k * 160 + r() * 50, 0, -560 - r() * 160, 90 + r() * 40, 230 + r() * 190, 80);
    arbol(T, 60 + r() * 100, -152, 100 + r() * 30, '#4A8A62'); arbol(T, 280 + r() * 120, -154, 90 + r() * 40, '#5E9C6B');
    T.tubo('#2B3F47', 240, 0, -140, 3, 104); T.bola('#FFF0B8', 240, 108, -140, 10);
    const s = 70 + r() * 300; T.caja('#8A6A45', s, 14, 210, 74, 6, 22); T.caja('#8A6A45', s, 26, 199, 74, 18, 5); T.caja('#2B3F47', s - 28, 0, 210, 5, 15, 20); T.caja('#2B3F47', s + 28, 0, 210, 5, 15, 20); for (let k = 0; k < 5; k++) T.bola(k % 2 ? '#5E9C6B' : '#6BAA78', r() * 470, 4, 170 + r() * 150, 16 + r() * 16, 0.75);
  },
};
const CIUDADES = [PLAYA, NIEVE, TARDE];
const HOJA = new THREE.PlaneGeometry(1, 1), BOLITA = new THREE.IcosahedronGeometry(1, 1);
const PRISMA = (() => { const s = new THREE.Shape(); s.moveTo(-1, -0.5); s.lineTo(1, -0.5); s.lineTo(0, 0.5); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; })();
const VELA = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1, 0); s.lineTo(0, 1); return new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false }); })();
const OBEL = new THREE.CylinderGeometry(17, 27, 340, 4), PICO = new THREE.ConeGeometry(17, 28, 4);
/** Un trozo de mundo, con su suelo (dividido: si no, no se curvaría). */
function trozo(n: number) {
  const q = CIUDADES[Math.floor(n / TRAMO) % 3], T = new Taller(), piso = (c: string, z0: number, z1: number, y: number, nz: number) => { const g = new THREE.PlaneGeometry(TROZO + 0.5, z0 - z1, 8, nz); T.pieza(g, c, TROZO / 2, y, (z0 + z1) / 2, [-Math.PI / 2, 0, 0]); g.dispose(); };
  piso(q.suelo, 1300, q === PLAYA ? -420 : -1700, 0, 20); if (q === PLAYA) piso(q.fondo, -420, -1700, 0.2, 10);
  piso(q.borde, 44, -134, 0.5, 2); piso(q.camino, 38, -128, 1, 2);
  for (let k = 0; k < 4; k++) piso2(T, q.borde, 60 + k * 120, 1.4);
  q.trozo(T, azarDe(n * 31 + 7), n % TRAMO);
  return T.fin();
}
const piso2 = (T: Taller, c: string, x: number, y: number) => T.pieza(HOJA, c, x, y, 24, [-Math.PI / 2, 0, 0], [54, 5, 1]);

// ───────── obstáculos: ocupan todo el camino, para que también los salten los demás ─────────
const FILAS = [0, -34, -68, -102];
const maleta = (T: Taller, x: number, y: number, z: number, w: number, h: number, c: string) => { T.caja(c, x, y, z, w, h, 24); for (const k of [-0.26, 0.26]) T.caja('#F4E9D0', x + w * k, y - 0.4, z, 4, h + 0.8, 25); T.caja('#33363D', x, y + h, z, 16, 6, 5); };
const HECHOS: Record<Exclude<Tipo, 'gaviota'>, (T: Taller) => void> = {
  maleta: (T) => FILAS.forEach((z, i) => maleta(T, 17, 0, z, 34, 40, ['#2F8F8A', '#D9A23F', '#3C6E94', '#C98F5A'][i])),
  pila: (T) => FILAS.forEach((z, i) => { maleta(T, 22, 0, z, 44, 38, ['#D9A23F', '#2F8F8A', '#C98F5A', '#3C6E94'][i]); maleta(T, 23, 44, z, 34, 30, ['#3C6E94', '#F1E4C6', '#2F8F8A', '#D9A23F'][i]); }),
  valla: (T) => FILAS.forEach((z, i) => { T.caja('#B98652', 29, 0, z, 58, 30, 27); for (const y of [3, 17]) T.caja('#D9A874', 29, y, z, 60, 9, 29); for (let k = 0; k < 6; k++) T.bola(i % 2 ? '#8DB05A' : '#F3C64C', 8 + k * 8.4, 34, z + (k % 2 ? 5 : -5), 7.5); }),
  cono: (T) => FILAS.forEach((z) => { T.caja('#F0A73A', 14, 0, z, 28, 4, 24); T.cono('#F0A73A', 14, 3, z, 10, 34); T.pieza(TRONCO, '#FFFFFF', 14, 17, z); }),
  charco: (T) => { T.pieza(DISCO, '#2B7F96', 0.5, 1.6, -46, [-Math.PI / 2, 0, 0], [0.5, 80, 1]); T.pieza(DISCO, '#6DB9C9', 0.44, 2, -36, [-Math.PI / 2, 0, 0], [0.32, 50, 1]); },
};
const TRONCO = new THREE.CylinderGeometry(4.6, 7.4, 8, 9), DISCO = new THREE.CircleGeometry(1, 26);
const gaviota = (arriba: boolean) => { const T = new Taller(); for (const z of [0, -68]) { T.bola('#FFFFFF', 22, 12, z, 11, 0.8).pieza(BOLITA, '#FFFFFF', 25, 12, z, [0, 0, 0], [19, 8, 9]).bola('#FFFFFF', 6, 17, z, 7.5); T.pieza(BOLITA, '#E9943F', -4, 15, z, [0, 0, 0], [6, 2.4, 2.4]); T.bola('#1D1F22', 3, 19, z + 6.4, 1.6); T.pieza(BOLITA, '#C6D0D8', 44, 13, z, [0, 0, 0.2], [9, 2, 6]); for (const k of [-1, 1]) T.pieza(BOLITA, '#D5DDE3', 25, arriba ? 26 : 8, z + k * 17, [k * (arriba ? -0.75 : 0.45), 0, 0], [10, 2, 20]); } return T.fin(); };
const ESTRELLA = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6.5 : 14, a = (i * Math.PI) / 5 + Math.PI / 2; if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a)); else s.moveTo(r * Math.cos(a), r * Math.sin(a)); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 1 }); g.translate(0, 0, -2); return g; });

const etiqueta = (x: CanvasRenderingContext2D, s: string, a: number, y: number, fondo = '#FFFFFF', tinta = TINTA) => { x.font = `600 12px ${LETRA}`; const w = x.measureText(s).width + 16; x.beginPath(); x.roundRect(a - w / 2, y - 11, w, 22, 11); x.fillStyle = fondo; x.fill(); x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, a, y + 0.5); };
function cartel(s: string) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 96; const x = c.getContext('2d')!; x.fillStyle = '#1F6652'; x.beginPath(); x.roundRect(2, 2, 380, 92, 18); x.fill(); x.lineWidth = 5; x.strokeStyle = '#FFFFFF'; x.beginPath(); x.roundRect(9, 9, 366, 78, 13); x.stroke(); x.fillStyle = '#FFFFFF'; x.font = `700 46px ${LETRA}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 192, 51);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(136, 34), curvado(new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false }))), palo = new THREE.Mesh(new THREE.BoxGeometry(7, 132, 5), curvado(new THREE.MeshLambertMaterial({ color: '#6B727A' })));
  m.position.set(0, 142, 4); palo.position.set(0, 66, 0); g.add(palo, m); return g;
}

export type FinCarrera = { puntos: number; metros: number; sellos: number; saltos: [number, number][] };
const VALE = 5;

export function carrera(o: Opciones<FinCarrera>): Partida {
  const E = escena(o.sitio, 32), L = lienzo(o.sitio, 400), { c, x } = L, R = recorrido(o.semilla), yo = nuevo(), saltos: [number, number][] = [];
  if (!E) { x.font = `600 16px ${LETRA}`; x.textAlign = 'center'; x.fillText('Este móvil no puede con los juegos en 3D', 200 * L.esc, 300); return { parar: L.quitar }; }
  const { r, s: mundo, c: cam } = E;
  // la cámara: 400 de ancho a la altura del camino, un poco desde arriba
  E.alMedir(() => { const t = Math.tan((16 * Math.PI) / 180), D = Math.min(1900, Math.max(400 / (2 * t * cam.aspect), 760 / (2 * t))), y = 0.215 * 2 * D * t; cam.position.set(82, y + D * 0.17, D); cam.lookAt(82, y - 4, 0); curvar(0.00026, 0.00011, D + 60); if (mundo.fog) { (mundo.fog as THREE.Fog).near = D + 260; (mundo.fog as THREE.Fog).far = D + 1500; } });
  mundo.fog = new THREE.Fog('#ffffff', cam.position.z + 260, cam.position.z + 1500);
  r.setClearColor(0, 0);
  const hemi = new THREE.HemisphereLight('#FFFFFF', '#B9AE97', 2.1), sol = new THREE.DirectionalLight('#FFFFFF', 1.9); sol.position.set(-0.5, 1, 0.75); mundo.add(hemi, sol);
  const pista = new THREE.Group(); mundo.add(pista);
  const mat = COLORES(), oro = curvado(new THREE.MeshLambertMaterial({ color: '#F6C443', emissive: '#7A5200' })), gEst = ESTRELLA(), geos = new Map<string, THREE.BufferGeometry>();
  const geoDe = (k: string, f: () => THREE.BufferGeometry) => { let g = geos.get(k); if (!g) geos.set(k, (g = f())); return g; };
  // sol y nubes, muy al fondo
  const disco = new THREE.Mesh(new THREE.CircleGeometry(95, 40), new THREE.MeshBasicMaterial({ color: '#FFFBEA', fog: false, transparent: true })); disco.position.set(330, 640, -1750); mundo.add(disco);
  const nubes = new THREE.Group(), gNube = (() => { const T = new Taller(); for (const [a, b, q] of [[0, 0, 46], [52, -8, 36], [-52, -10, 34], [90, -18, 22], [-88, -20, 20]]) T.pieza(BOLITA2, '#FFFFFF', a, b, 0, [0, 0, 0], [q * 1.25, q * 0.72, 14]); return T.fin(); })(), mNube = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.8, fog: false });
  for (let i = 0; i < 5; i++) { const n = new THREE.Mesh(gNube, mNube); n.position.set(i * 330, 520 + ((i * 137) % 260), -1500); n.scale.setScalar(0.8 + (i % 3) * 0.3); nubes.add(n); } mundo.add(nubes);
  // la nieve
  const nCopos = 150, copos = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#FFFFFF', size: 9, transparent: true, opacity: 0, depthWrite: false, fog: false })), pc = new Float32Array(nCopos * 3), az = azarDe(5); for (let i = 0; i < nCopos; i++) { pc[i * 3] = az() * 620 - 230; pc[i * 3 + 1] = az() * 900; pc[i * 3 + 2] = az() * 500 - 250; } copos.geometry.setAttribute('position', new THREE.BufferAttribute(pc, 3)); copos.frustumCulled = false; mundo.add(copos);
  // las chispas
  const nCh = 48, chispas = new THREE.InstancedMesh(BOLITA2.clone(), curvado(new THREE.MeshBasicMaterial({ fog: false })), nCh), M4 = new THREE.Matrix4(), COL = new THREE.Color(); chispas.frustumCulled = false; mundo.add(chispas);
  const ch = Array.from({ length: nCh }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, v: 0, r: 4 })); let nch = 0;
  const chispa = (px: number, py: number, vx: number, vy: number, v: number, color: string, rad = 4, z = 6) => { const i = nch++ % nCh; ch[i] = { x: px, y: py, z, vx, vy, v, r: rad }; chispas.setColorAt(i, COL.set(color)); if (chispas.instanceColor) chispas.instanceColor.needsUpdate = true; };

  const dibujar = (j: Jugador, n: number, e: number, opaco = 1) => ({ n, p: new Recorte(tira(j.personaje, [...Array.from({ length: n }, (_, i) => corre(i / n)), SALTA, CAE, SENTADO], ALTO, e), r, opaco), sombra: mancha(52, 18, opaco < 1 ? 0.12 : 0.24) });
  const mio = dibujar(o.yo, 14, L.esc); mundo.add(mio.p.malla, mio.sombra);
  const otros = o.marcas.filter((m) => m.saltos).map((m, i) => { const t = dibujar(m.jugador, 8, Math.min(L.esc, 1.6), 0.62), z = FILAS[(i % 3) + 1]; mundo.add(t.p.malla, t.sombra); return { ...m, s: nuevo(), k: 0, d: 26 + 24 * i, z, pasado: false, t }; });
  const cogidos = new Set<number>(), aire: { x: number; y: number; s: string; t: number }[] = [];
  let toca = false, vivo = true, id = 0, antes = 0, resto = 0, reloj = 0, empezado = false, caida = 0, nSellos = 0, desde = 0, tiembla = 0, enAire = false, chafa = 0;
  const abajo = (e: Event) => { e.preventDefault(); o.audio.despertar(); if (!vivo || yo.caido) return; empezado = true; if (!toca) { toca = true; desde = yo.paso; } };
  const arriba = () => { if (toca) { toca = false; saltos.push([desde, yo.paso]); } };
  const tecla = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'ArrowUp') { if (e.type === 'keyup') arriba(); else if (!e.repeat) abajo(e); else e.preventDefault(); } };
  c.addEventListener('pointerdown', abajo); window.addEventListener('pointerup', arriba); window.addEventListener('pointercancel', arriba); window.addEventListener('keydown', tecla); window.addEventListener('keyup', tecla);
  // al salir de la app a medias no se cae nadie: se para
  const vuelve = () => { antes = 0; }; document.addEventListener('visibilitychange', vuelve);

  const avanza = () => {
    const y0 = yo.vy; mover(yo, toca, R);
    if (yo.vy > 0 && y0 <= 0) { o.audio.tono(330, 620, 0.14, 0.09); }
    if (yo.y > 0) enAire = true; else if (enAire) { enAire = false; chafa = 1; for (let i = 0; i < 5; i++) chispa(yo.x + (i - 2) * 7, 4, (i - 2) * 30, 50, 0.35, '#FFFFFF', 4, 12); }
    R.sellos.forEach((s, i) => { if (s.x < yo.x - 60 || s.x > yo.x + 60 || cogidos.has(i)) return; if (Math.abs(s.x - yo.x) < 27 && s.y > yo.y - 14 && s.y < yo.y + 112) { cogidos.add(i); nSellos++; aire.push({ x: s.x, y: s.y + 10, s: `+${VALE}`, t: 0 }); o.audio.tono(880, 1320, 0.16, 0.08, 'sine'); for (let q = 0; q < 6; q++) chispa(s.x, s.y, 100 * Math.cos(q), 100 * Math.sin(q), 0.4, '#F6C443'); } });
    if (yo.caido) { caida = reloj; tiembla = 1; arriba(); o.audio.golpe(yo.caido === 'agua' ? 1500 : 420, 0.3, 0.7); o.audio.tono(300, 90, 0.4, 0.14); for (let i = 0; i < 16; i++) chispa(yo.x + 14, yo.y + 30, 190 * Math.cos(i * 0.9), 70 + 220 * Math.abs(Math.sin(i * 0.9)), 0.7, yo.caido === 'agua' ? '#7CC6D6' : i % 2 ? '#F6C443' : '#FFFFFF', 5); }
    // los fantasmas, un poco por detrás y con sus mismos toques
    for (const g of otros) {
      while (!g.s.caido && g.s.x < yo.x - g.d) { while (g.k < g.saltos!.length && g.s.paso >= g.saltos![g.k][1]) g.k++; mover(g.s, g.k < g.saltos!.length && g.s.paso >= g.saltos![g.k][0], R); }
      if (!g.pasado && g.s.caido && yo.x > g.s.x + 20) { g.pasado = true; o.onSuperar?.(g.jugador); o.audio.tono(520, 1040, 0.25, 0.08, 'sine'); }
    }
  };

  // lo que hay montado ahora mismo, por su número
  const trozos = new Map<number, THREE.Mesh>(), cosas = new Map<string, THREE.Object3D>();
  const monta = () => {
    const n0 = Math.floor((yo.x - 700) / TROZO), n1 = Math.floor((yo.x + 1000) / TROZO);
    for (let n = n0; n <= n1; n++) if (!trozos.has(n)) { const m = new THREE.Mesh(trozo(n < 0 ? 16 + n : n % 48), mat); m.position.x = n * TROZO; m.frustumCulled = false; trozos.set(n, m); pista.add(m); if (reloj > 0) break; }
    for (const [n, m] of trozos) if (n < n0) { pista.remove(m); m.geometry.dispose(); trozos.delete(n); }
    const usa = new Set<string>(), mete = (k: string, f: () => THREE.Object3D) => { usa.add(k); if (!cosas.has(k)) { const q = f(); cosas.set(k, q); pista.add(q); } return cosas.get(k)!; };
    R.hasta(yo.x + 1400);
    for (let j = Math.max(0, yo.i - 4); j < R.obst.length && R.obst[j].x < yo.x + 560; j++) { const b = R.obst[j]; if (b.x + b.w < yo.x - 260) continue; const q = mete(`o${j}`, () => { const m = new THREE.Mesh(b.t === 'gaviota' ? geoDe('g0', () => gaviota(false)) : geoDe(b.t, () => { const T = new Taller(); HECHOS[b.t as 'cono'](T); return T.fin(); }), mat); m.frustumCulled = false; m.position.set(b.x, b.y, 0); if (b.t === 'charco') m.scale.x = b.w; return m; }) as THREE.Mesh; if (b.t === 'gaviota') { q.geometry = Math.sin(reloj * 17 + j) > 0 ? geoDe('g1', () => gaviota(true)) : geoDe('g0', () => gaviota(false)); q.position.y = b.y + 2.5 * Math.sin(reloj * 6 + j); } }
    R.sellos.forEach((q, i) => { if (q.x < yo.x - 260 || q.x > yo.x + 560 || cogidos.has(i)) return; const m = mete(`e${i}`, () => { const z = new THREE.Mesh(gEst, oro); z.frustumCulled = false; z.position.set(q.x, q.y, 0); return z; }); m.rotation.y = reloj * 3.2 + i * 0.5; });
    for (let k = Math.max(0, Math.floor((yo.x - 400) / (TROZO * TRAMO))); k <= Math.floor((yo.x + 500) / (TROZO * TRAMO)); k++) mete(`c${k}`, () => { const g = cartel(CIUDADES[k % 3].nombre); g.position.set(k ? k * TROZO * TRAMO : 215, 0, -146); return g; });
    for (const [k, q] of cosas) if (!usa.has(k)) { pista.remove(q); cosas.delete(k); }
  };
  const A = new THREE.Color(), B = new THREE.Color(), entre = (a: string, b: string, k: number) => A.set(a).lerp(B.set(b), k).getStyle();
  let cieloDe = -1;
  const pinta = (dt: number) => {
    const m = yo.x / METRO, tr = yo.x / (TROZO * TRAMO), n = Math.floor(tr), k = Math.min(1, (tr - n) * 12), q = CIUDADES[n % 3], p = n && k < 1 ? CIUDADES[(n + 2) % 3] : q;
    // la ciudad manda en el cielo, la niebla y la luz
    const clave = n * 2 + k; if (clave !== cieloDe) { cieloDe = clave; const bajo = entre(p.cielo[1], q.cielo[1], k); r.domElement.style.background = `linear-gradient(${entre(p.cielo[0], q.cielo[0], k)}, ${bajo} 72%)`; (mundo.fog as THREE.Fog).color.set(p.cielo[1]).lerp(B.set(q.cielo[1]), k); sol.color.set(p.luz).lerp(B.set(q.luz), k); mNube.opacity = 0.8; }
    (copos.material as THREE.PointsMaterial).opacity = (p.nieve ? 1 - k : 0) + (q.nieve ? (p.nieve ? 1 : k) : 0); copos.visible = (copos.material as THREE.PointsMaterial).opacity > 0;
    if (copos.visible) { for (let i = 0; i < nCopos; i++) { pc[i * 3] -= (empezado && !yo.caido ? vel(yo.x) * 0.9 : 20) * dt; pc[i * 3 + 1] -= (70 + (i % 5) * 16) * dt; if (pc[i * 3] < -240) pc[i * 3] += 620; if (pc[i * 3 + 1] < 0) pc[i * 3 + 1] += 900; } copos.geometry.attributes.position.needsUpdate = true; }
    monta(); pista.position.x = -yo.x; nubes.children.forEach((z, i) => { z.position.x = ((((i * 330 - yo.x * 0.05 - reloj * 6) % 1650) + 1650) % 1650) - 680; });
    const cuadro = (s: Corredor, z: { n: number }) => (s.y > 0 ? z.n : Math.floor((s.x / 118) * z.n) % z.n);
    for (const g of otros) { const a = g.s.x - yo.x, ve = a > -330; g.t.p.malla.visible = g.t.sombra.visible = ve; if (!ve) continue; g.t.p.dibujo(g.s.caido ? g.t.n + 2 : cuadro(g.s, g.t)); g.t.p.malla.position.set(a, g.s.caido ? 0 : g.s.y, g.z); g.t.p.malla.material.opacity = g.s.caido ? 1 : 0.62; g.t.sombra.position.set(a, 2.4, g.z); }
    chafa = Math.max(0, chafa - dt * 6); const mm = mio.p.malla;
    if (yo.caido) { const u = Math.min(1, (reloj - caida) / 0.62), h = Math.sin(Math.PI * u); mio.p.dibujo(mio.n + 1); mm.position.set(-52 * u, yo.y * (1 - u) + 95 * h + 7 * u, 8); mm.rotation.set(0, 2 * Math.PI * u, -1.42 * u); mm.scale.set(1, 1, 1); }
    else { mio.p.dibujo(empezado ? cuadro(yo, mio) : 0); mm.position.set(0, yo.y, 0); mm.rotation.z = yo.y > 0 ? yo.vy * 0.00018 : -0.05; mm.scale.set(1 + 0.12 * chafa, 1 - 0.14 * chafa, 1); }
    mio.sombra.position.set(mm.position.x, 2.6, 0); mio.sombra.scale.set(26 * (1 - yo.y / 380), 9 * (1 - yo.y / 380), 1);
    ch.forEach((z, i) => { z.v -= dt; z.x += z.vx * dt; z.y = Math.max(2, z.y + z.vy * dt); z.vy -= 460 * dt; const e = z.v > 0 ? z.r * Math.min(1, z.v * 4) : 0; chispas.setMatrixAt(i, M4.makeScale(e, e, e).setPosition(z.x - yo.x, z.y, z.z)); }); chispas.instanceMatrix.needsUpdate = true;
    const cx = cam.position.x, cy = cam.position.y; if (tiembla > 0) { cam.position.x += 7 * tiembla * Math.sin(reloj * 90); cam.position.y += 5 * tiembla * Math.cos(reloj * 70); cam.updateMatrixWorld(); }
    r.render(mundo, cam); if (tiembla > 0) { cam.position.x = cx; cam.position.y = cy; cam.updateMatrixWorld(); }
    // los rótulos, por encima
    x.setTransform(L.esc, 0, 0, L.esc, 0, 0); x.clearRect(0, 0, 400, L.alto);
    const P = (a: number, b: number, z: number) => { const [u, w] = enPantalla(cam, a - yo.x, b, z); return [u * 400, w * L.alto]; };
    for (const g of otros) { if (!g.t.p.malla.visible) continue; const [a, b] = P(g.s.x, g.s.y + 136, g.z); if (g.s.caido) etiqueta(x, `${g.jugador.nombre} · ${Math.floor(g.s.x / METRO)} m`, a, b); }
    for (const z of aire) { const [a, b] = P(z.x, z.y + 46 * z.t, 0); x.globalAlpha = 1 - z.t / 0.7; x.font = `800 20px ${LETRA}`; x.textAlign = 'center'; x.fillStyle = '#FFFFFF'; x.strokeStyle = TINTA; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeText(z.s, a, b); x.fillText(z.s, a, b); } x.globalAlpha = 1;
    x.fillStyle = q.tinta; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 48px ${LETRA}`; x.fillText(String(Math.floor(m) + nSellos * VALE), 200, 118);
    x.font = `600 14px ${LETRA}`; x.fillText(`${Math.floor(m)} m  ·  ${nSellos} ${nSellos === 1 ? 'estrella' : 'estrellas'}`, 200, 140);
    if (!empezado) { x.font = `700 38px ${MANO}`; x.fillText('Toca para saltar', 200, 214 + 4 * Math.sin(reloj * 4)); x.font = `600 14px ${LETRA}`; x.fillText('Si mantienes el dedo, saltas más alto', 200, 240); }
  };

  const bucle = (ms: number) => {
    if (!vivo) return;
    const real = antes ? (ms - antes) / 1000 : 0, dt = Math.min(0.05, real); antes = ms; reloj += dt; if (real) E.vigila(real);
    if (empezado && !yo.caido) { resto += dt; while (resto >= DT && !yo.caido) { avanza(); resto -= DT; } }
    if (tiembla > 0) tiembla = Math.max(0, tiembla - dt * 3.5);
    for (const a of aire) a.t += dt; while (aire.length && aire[0].t > 0.7) aire.shift();
    pinta(dt);
    if (yo.caido && reloj - caida > 1.25) { parar(false); const metros = Math.floor(yo.x / METRO); o.onFin({ puntos: metros + nSellos * VALE, metros, sellos: nSellos, saltos }); return; }
    id = requestAnimationFrame(bucle);
  };
  let quitado = false;
  const parar = (quitar = true) => { vivo = false; cancelAnimationFrame(id); window.removeEventListener('pointerup', arriba); window.removeEventListener('pointercancel', arriba); window.removeEventListener('keydown', tecla); window.removeEventListener('keyup', tecla); document.removeEventListener('visibilitychange', vuelve); if (quitar && !quitado) { quitado = true; mio.p.quitar(); otros.forEach((g) => g.t.p.quitar()); geos.forEach((g) => g.dispose()); E.quitar(); L.quitar(); } };
  if ((window as { __juntiPruebas?: boolean }).__juntiPruebas) (window as unknown as Record<string, unknown>).__carrera = { yo, R, r, hasta: (m: number, y = 0) => { empezado = false; yo.x = m * METRO; yo.y = y; yo.i = 0; for (const [, t] of trozos) pista.remove(t); trozos.clear(); const g = reloj; reloj = 0; monta(); reloj = g; } };
  monta(); id = requestAnimationFrame(bucle);
  return { parar };
}
const BOLITA2 = new THREE.IcosahedronGeometry(1, 1);
