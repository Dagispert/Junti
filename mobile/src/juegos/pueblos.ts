// Los pueblos: estrategia por turnos en un mapa que cabe entero en la pantalla.
// Aquí está el dibujo y los mandos; las reglas, en pueblos-reglas.ts.

import * as THREE from 'three';

import { poseDe, QUIETO, type Pose } from '@/personaje/marioneta';
import { azarDe, bucle, LETRA, lienzo, pastilla, tira, TINTA, type Opciones, type Partida } from './comun';
import { alcance, blancos, BRIOS, caben, CARTAS, COL, cuantos, cuenta, descubre, elegir, enPlaza, FIL, ferias, gana, juega, llamar, lejos, mojar, mover, N, pasar, PLAZA, puebloEn, puntos, RECURSO, recoger, repartirMapa, sePuedeLlamar, sePuedeRecoger, tierras, TIPOS, TURNOS, unidadEn, viento, xy, type Carta, type Estado, type Suceso, type Tipo, type Unidad } from './pueblos-reglas';
import { COLORES, curvar, enPantalla, escena, Taller } from './tres';

/** Quita los triángulos que no se van a ver nunca (la cámara mira siempre desde el mismo lado). */
function poda(g: THREE.BufferGeometry, sirve: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => boolean) {
  const a = g.index ? g.toNonIndexed() : g, k = ['position', 'normal', 'color'].map((q) => a.getAttribute(q).array), o: number[][] = [[], [], []], P = k[0], M = k[1], m3 = (q: ArrayLike<number>, i: number, e: number) => (q[i + e] + q[i + 3 + e] + q[i + 6 + e]) / 3;
  for (let i = 0; i < P.length; i += 9) if (sirve(m3(P, i, 0), m3(P, i, 1), m3(P, i, 2), m3(M, i, 0), m3(M, i, 1), m3(M, i, 2))) k.forEach((q, j) => { for (let e = 0; e < 9; e++) o[j].push(q[i + e]); });
  const n = new THREE.BufferGeometry(); ['position', 'normal', 'color'].forEach((q, j) => n.setAttribute(q, new THREE.Float32BufferAttribute(o[j], 3))); g.dispose(); return n;
}
export type FinPueblos = { puntos: number; pueblos: number; puesto: number };
const C = 50, X = (i: number) => (xy(i)[0] - (COL - 1) / 2) * C, Z = (i: number) => (xy(i)[1] - (FIL - 1) / 2) * C;
const TONO = ['#D9452F', '#2F7FA0', '#E09A2B', '#3F8566'], ALTO = 62, ALTURA = [0, 0, 0, -7];
const TERRENO = ['Prado', 'Bosque', 'Montaña', 'Lago'];
type Vista = { m: THREE.Mesh; s: THREE.Mesh; de: number; tipo: Tipo; vida: number; i: number; x: number; z: number; y: number; ruta: number[]; u: number; mira: number; golpe: number; mojada: number; sale: number; nace: number };

const POSE: Pose[] = [poseDe('espera', 0.3), { ...QUIETO, giro: 0.75, boca: 2, ai: 0.5, ad: -0.5, bi: [40, 60], bd: [40, 60], mi: 'puno', md: 'puno' }, { ...poseDe('espera', 0.3), bd: [74, 96], md: 'puno' }, { ...poseDe('celebra', 0.3), salto: 0 }];
/** Lo que lleva cada quien, pintado encima. Pies en (cx, y0). */
function trasto(x: CanvasRenderingContext2D, t: Tipo, cx: number, y0: number, a: number, color: string) {
  x.lineCap = x.lineJoin = 'round';
  if (t === 1) { const r = a * 0.18, y = y0 - r, d = a * 0.29; for (const [an, c] of [[a * 0.1, '#FFFFFF'], [a * 0.045, '#24282E']] as const) { x.strokeStyle = c; x.lineWidth = an; for (const q of [-1, 1]) { x.beginPath(); x.arc(cx + q * d, y, r, 0, 7); x.stroke(); } x.strokeStyle = an > a * 0.08 ? c : color; x.beginPath(); x.moveTo(cx - d, y); x.lineTo(cx - a * 0.08, y - a * 0.23); x.lineTo(cx + a * 0.2, y - a * 0.23); x.lineTo(cx + d, y); x.moveTo(cx - d, y); x.lineTo(cx + a * 0.02, y); x.lineTo(cx + a * 0.2, y - a * 0.23); x.lineTo(cx + a * 0.17, y - a * 0.36); x.lineTo(cx + a * 0.27, y - a * 0.38); x.stroke(); } }
  if (t === 2) { const y = y0 - a * 0.86, r = a * 0.5; x.strokeStyle = '#FFFFFF'; x.lineWidth = a * 0.08; x.beginPath(); x.moveTo(cx + a * 0.26, y); x.lineTo(cx + a * 0.26, y0 - a * 0.42); x.stroke(); x.strokeStyle = '#7A4A34'; x.lineWidth = a * 0.035; x.stroke(); x.beginPath(); x.moveTo(cx - r, y); x.quadraticCurveTo(cx, y - a * 0.66, cx + r, y); for (let i = 0; i < 4; i++) x.quadraticCurveTo(cx + r - (i + 0.5) * r * 0.5, y - a * 0.08, cx + r - (i + 1) * r * 0.5, y); x.closePath(); x.strokeStyle = '#FFFFFF'; x.lineWidth = a * 0.07; x.stroke(); x.fillStyle = color; x.fill(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = a * 0.025; for (const q of [-0.25, 0.25]) { x.beginPath(); x.moveTo(cx + r * q * 2, y); x.quadraticCurveTo(cx + r * q * 1.5, y - a * 0.24, cx, y - a * 0.33); x.stroke(); } }
  if (t === 3) for (const [q, b, r, c] of [[0.36, 0.7, 0.155, '#3FA7D6'], [-0.33, 0.3, 0.12, '#F3C64C']]) { const px = cx + a * (q as number), py = y0 - a * (b as number), e = a * (r as number); x.beginPath(); x.ellipse(px, py, e, e * 1.12, 0.2, 0, 7); x.strokeStyle = '#FFFFFF'; x.lineWidth = a * 0.07; x.stroke(); x.fillStyle = c as string; x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(px - e * 0.35, py - e * 0.4, e * 0.2, e * 0.32, 0.6, 0, 7); x.fill(); }
}

export function pueblos(o: Opciones<FinPueblos> & { guardado?: string | null; guardar?: (s: string | null) => void }): Partida {
  const E = escena(o.sitio, 24);
  if (!E) { o.sitio.textContent = 'Este móvil no puede abrir el juego.'; return { parar: () => { o.sitio.textContent = ''; } }; }
  const L = lienzo(o.sitio, 400), { x, c } = L, { r, s: mundo, c: cam } = E, az = azarDe(o.semilla ^ 0x99), m = COLORES();
  let S: Estado; try { S = o.guardado ? JSON.parse(o.guardado) : repartirMapa(o.semilla); if (S.T?.length !== N) S = repartirMapa(o.semilla); } catch { S = repartirMapa(o.semilla); }
  const jug = [o.yo, ...o.marcas.map((q) => q.jugador)].slice(0, 4), nom = (j: number) => (j ? jug[j]?.nombre ?? 'Alguien' : 'Tú');
  curvar(0, 0, 0); r.setClearColor(0, 0); r.domElement.style.background = 'linear-gradient(#8FD0D8, #5FB0BE)';
  const sol = new THREE.DirectionalLight('#FFF4DC', 2.1); sol.position.set(-0.6, 1, 0.5); mundo.add(new THREE.HemisphereLight('#FFFFFF', '#8FA39A', 1.85), sol);
  const arriba = 126, abajo = 176, v = new THREE.Vector3();
  // el mapa entero, siempre: en el hueco que queda entre los números y el panel
  E.alMedir(() => { const al = (400 * (o.sitio.clientHeight || 1)) / (o.sitio.clientWidth || 1), e = 1.02, t = 2 * Math.tan((cam.fov * Math.PI) / 360), hueco = Math.max(260, al - arriba - abajo), d = Math.max(488 / (t * cam.aspect), (FIL * C * 0.9 + 46) / (t * (hueco / al))), y = ((arriba + hueco / 2) / al - 0.5) * t * d; cam.position.set(0, d * Math.sin(e) + y * Math.cos(e), d * Math.cos(e) - y * Math.sin(e)); cam.rotation.set(-e, 0, 0); });

  // ───────── el terreno ─────────
  const T = new Taller(), CILI = new THREE.CylinderGeometry(1, 1, 1, 9), PEQ = new THREE.IcosahedronGeometry(1, 1), MATA = new THREE.OctahedronGeometry(1);
  T.caja('#D9B67E', 0, -30, 0, COL * C + 18, 14, FIL * C + 18);
  const pino = (px: number, pz: number, e: number) => { T.caja('#8A6242', px, 0, pz, 3.6 * e, 7 * e, 3.6 * e); T.cono('#3F8566', px, 6 * e, pz, 9 * e, 18 * e); T.cono('#4F9A74', px, 15 * e, pz, 7 * e, 14 * e); };
  for (let i = 0; i < N; i++) {
    const t = S.T[i], [a, b] = xy(i), q = (a + b) % 2, px = X(i), pz = Z(i); T.caja(t === 3 ? '#B98A5C' : '#C79A63', px, -18, pz, C, 12, C); if (t !== 3) T.caja([['#9CCB7F', '#93C477'], ['#86BB74', '#7FB46E'], ['#A9BE8C', '#A2B786'], ['', '']][t][q], px, -6, pz, C, 6, C); else T.caja(q ? '#58B4CC' : '#52AEC7', px, -8, pz, C, 3, C);
    if (t === 1) for (const [u, w, e] of [[-13, -10, 1], [12, -13, 0.85], [-2, -16, 0.7], [15, 4, 0.75]]) pino(px + u + (az() - 0.5) * 4, pz + w, e * (0.9 + az() * 0.25));
    if (t === 2) { const e = 0.9 + az() * 0.2; T.cono('#8C9793', px - 5, 0, pz - 8, 21 * e, 34 * e, az()); T.cono('#FFFFFF', px - 5, 22.5 * e, pz - 8, 7.6 * e, 12.2 * e, 0); T.cono('#7E8A87', px + 12, 0, pz - 2, 12 * e, 19 * e, az()); }
    if (t === 0 && az() < 0.5) for (let k = 0; k < 3; k++) T.pieza(MATA, k % 2 ? '#7FB46A' : '#B4DA95', px + (az() - 0.5) * 38, 0.5, pz + (az() - 0.5) * 38, [0, 0, 0], [2.6, 1.6, 2.6]);
  }
  // La Plaza: suelo de piedra y una fuente
  { const px = X(PLAZA), pz = Z(PLAZA); T.pieza(new THREE.CylinderGeometry(1, 1, 1, 22), '#E9DCC0', px, 0.6, pz, [0, 0, 0], [23, 1.6, 23]); T.pieza(CILI, '#D9CBB0', px, 3, pz - 5, [0, 0, 0], [13, 6, 13]); T.pieza(CILI, '#7FD0E0', px, 6.2, pz - 5, [0, 0, 0], [10.5, 1, 10.5]); T.pieza(CILI, '#F4EBDA', px, 11, pz - 5, [0, 0, 0], [2.6, 14, 2.6]); T.pieza(CILI, '#D9CBB0', px, 18, pz - 5, [0, 0, 0], [6.5, 2.4, 6.5]); for (const [u, w] of [[-19, 12], [19, 12], [-19, -16], [19, -16]]) { T.pieza(CILI, '#5B4A3E', px + u, 7, pz + w, [0, 0, 0], [0.9, 14, 0.9]); T.pieza(PEQ, '#FFD774', px + u, 15, pz + w, [0, 0, 0], [2.8, 2.8, 2.8]); } }
  const LADO = (COL * C) / 2 - 1, FONDO = (FIL * C) / 2 - 1, lago = (a: number, b: number) => { const q = Math.round(a / C + (COL - 1) / 2), w = Math.round(b / C + (FIL - 1) / 2); return q >= 0 && q < COL && w >= 0 && w < FIL && S.T[q + w * COL] === 3; };
  mundo.add(new THREE.Mesh(poda(T.fin(), (a, y, b, u, w, d) => w > -0.5 && d > -0.6 && ((w > 0.5 && y < -15.5 && y > -16.5) || (y > 0.05 || w > 0.5 ? y > -9 || Math.abs(a) > LADO || Math.abs(b) > FONDO : Math.abs(a) > LADO || Math.abs(b) > FONDO || lago(a + u * 12, b + d * 12)))), m));

  // lo que se recoge
  const gRec = [0, 1, 2, 3].map((t) => { const A = new Taller(); if (t === 0) { A.pieza(PEQ, '#5D9E57', 0, 7, 0, [0, 0, 0], [11, 8.5, 9]); for (const [a, b, d] of [[-6, 9, 7], [2, 13, 5], [6, 7, 7.5], [-1, 5, 9]]) A.pieza(PEQ, '#E2402F', a, b, d, [0, 0, 0], [2.9, 2.9, 2.9]); } if (t === 1) for (const [a, d, e] of [[-6, 0, 1], [6, 4, 0.75]]) { A.pieza(CILI, '#FBF3E2', a, 4 * e, d, [0, 0, 0], [3 * e, 9 * e, 3 * e]); A.pieza(PEQ, '#D9653A', a, 9 * e, d, [0, 0, 0], [8 * e, 5 * e, 8 * e]); for (const u of [-3, 3]) A.pieza(PEQ, '#FFFFFF', a + u * e, 12 * e, d + 4 * e, [0, 0, 0], [1.6, 1.2, 1.6]); } if (t === 2) for (const [a, d, e, g] of [[-5, 2, 1, 0.2], [4, 0, 1.25, -0.1], [11, 4, 0.7, -0.35]]) A.pieza(new THREE.ConeGeometry(4.5, 17, 5), '#F0B93A', a, 7 * e, d, [0, 0, g], [e, e, e]); if (t === 3) for (const [a, d, e, col] of [[-9, 2, 1, '#F3A24C'], [8, -7, 0.8, '#FFFFFF']] as const) { A.pieza(PEQ, col, a, 0, d, [0, 0, 0], [8 * e, 3 * e, 4 * e]); A.pieza(new THREE.ConeGeometry(4, 7, 4), col, a - 9 * e, 0, d, [0, 0, -Math.PI / 2], [e, e, 0.6 * e]); } return A.fin(); });
  const recursos = new Map<number, THREE.Mesh>();
  // los pueblos
  const PICO = new THREE.ConeGeometry(1, 1, 4), dibPueblo = (nivel: number, de: number, capital: boolean) => {
    const A = new Taller(), techo = de < 0 ? '#C9CCC6' : TONO[de], casa = (a: number, d: number, w: number, h: number) => { A.caja('#FBF3E4', a, 0, d, w, h, w); A.pieza(PICO, techo, a, h + w * 0.36, d, [0, Math.PI / 4, 0], [w * 0.82, w * 0.72, w * 0.82]); A.caja('#6B4A36', a, 0, d + w / 2, w * 0.28, h * 0.55, 0.8); };
    const l: [number, number, number, number][] = [[-11, -11, 14, 10], [10, -13, 12, 12], [15, 3, 10, 8], [-16, 4, 10, 8], [0, -17, 11, 18]]; for (let k = 0; k < Math.min(5, nivel + 1); k++) casa(...l[k]);
    if (capital) { A.caja('#F4EBDA', -1, 0, -8, 11, 26, 11); A.pieza(PICO, techo, -1, 32, -8, [0, Math.PI / 4, 0], [9.5, 12, 9.5]); A.caja('#FFD774', -1, 16, -2.4, 4, 6, 1); A.pieza(CILI, '#6B4A36', -1, 43, -8, [0, 0, 0], [0.8, 14, 0.8]); A.caja(techo, 5, 44, -8, 11, 7, 1); } return A.fin();
  };
  const casas = S.P.map(() => { const z = new THREE.Mesh(new THREE.BufferGeometry(), m); mundo.add(z); return { z, k: '', bota: 0 }; });
  // las fronteras, del color de cada quien
  const mLlano = new THREE.MeshBasicMaterial({ vertexColors: true }), mTinte = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false }), linde = new THREE.Mesh(new THREE.BufferGeometry(), mLlano), tinte = new THREE.Mesh(new THREE.BufferGeometry(), mTinte); linde.frustumCulled = tinte.frustumCulled = false; mundo.add(linde, tinte);
  // las nubes que tapan lo que no has visto
  const gN = (() => { const A = new Taller(); const l = [[-13, 12, -12, 19], [12, 14, -11, 20], [-11, 13, 12, 20], [14, 11, 12, 18], [0, 20, 0, 20]]; for (const [a, b, d, e] of l) A.pieza(PEQ, '#FFFFFF', a, b, d, [0, 0, 0], [e, e * 0.8, e]); return poda(A.fin(), (x0, y0, z0, _nx, ny, nz) => ny * 0.85 + nz * 0.52 > -0.05 && y0 > 1 && l.filter(([a, b, d, e]) => Math.hypot((x0 - a) / e, (y0 - b) / (e * 0.8), (z0 - d) / e) < 0.86).length < 1); })(), nubes = new THREE.InstancedMesh(gN, m, N), tapa = new Float32Array(N).fill(1), M4 = new THREE.Matrix4(), QI = new THREE.Quaternion(); nubes.frustumCulled = false; mundo.add(nubes); S.visto.forEach((q, i) => { if (q) tapa[i] = 0; });

  // ───────── la gente ─────────
  const plano = new THREE.PlaneGeometry(ALTO * 1.2, ALTO * 1.24); plano.translate(0, (ALTO * 1.24) / 2 - 8, 0); const disco = new THREE.CircleGeometry(16, 26); disco.rotateX(-Math.PI / 2);
  const mDisco = TONO.map((q) => new THREE.MeshBasicMaterial({ color: q, depthTest: false, transparent: true }));
  const trajes = jug.map((j, de) => ([0, 1, 2, 3] as Tipo[]).map((t) => tira(j.personaje, [POSE[t], POSE[t === 2 ? 2 : 3]], ALTO, L.esc * 1.35, 0.5).img.map((img) => { const g = img.getContext('2d')!; trasto(g, t, (ALTO * 1.2) / 2, ALTO * 1.24 - 8, ALTO, TONO[de]); const z = new THREE.CanvasTexture(img); z.colorSpace = THREE.SRGBColorSpace; z.generateMipmaps = false; z.minFilter = THREE.LinearFilter; return new THREE.MeshBasicMaterial({ map: z, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); })));
  const vistas = new Map<number, Vista>(); let reloj = 0;
  const pon = (u: Unidad, nace = false) => { const z = new THREE.Mesh(plano, trajes[u.de][u.tipo][0]), s = new THREE.Mesh(disco, mDisco[u.de]); mundo.add(z, s); vistas.set(u.id, { m: z, s, de: u.de, tipo: u.tipo, vida: u.vida, i: u.i, x: X(u.i), z: Z(u.i), y: 0, ruta: [], u: 0, mira: 1, golpe: 0, mojada: 0, sale: 0, nace: nace ? 0 : 1 }); };
  const quitaVista = (id: number) => { const q = vistas.get(id); if (q) { mundo.remove(q.m, q.s); vistas.delete(id); } };

  let t = tierras(S);
  /** Pone el dibujo al día con la partida. */
  const alDia = (todo = false) => {
    t = tierras(S);
    S.P.forEach((p, k) => { if (p.plaza) return; const q = casas[k], cl = `${p.nivel}${p.de}`; if (q.k === cl) return; if (q.k) q.bota = 1; q.k = cl; q.z.geometry.dispose(); q.z.geometry = dibPueblo(p.nivel, p.de, p.capital); q.z.position.set(X(p.i), 0, Z(p.i)); });
    for (let i = 0; i < N; i++) { const z = recursos.get(i); if (S.R[i] && !z) { const q = new THREE.Mesh(gRec[S.T[i]], m); q.position.set(X(i) + (S.T[i] === 2 ? 4 : 0), S.T[i] === 3 ? -4 : 0, Z(i) + (S.T[i] === 3 ? 0 : 11)); mundo.add(q); recursos.set(i, q); } else if (!S.R[i] && z) { mundo.remove(z); recursos.delete(i); } }
    const A = new Taller(), B = new Taller(), de = (i: number) => (t[i] < 0 || !S.visto[i] ? -1 : S.P[t[i]].de); let hay = false;
    for (let i = 0; i < N; i++) { const j = de(i); if (j < 0) continue; hay = true; const [a, b] = xy(i), y = ALTURA[S.T[i]] + 1; B.caja(TONO[j], X(i), y - 0.4, Z(i), C, 0.4, C); for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const f = a + u < 0 || a + u >= COL || b + w < 0 || b + w >= FIL ? -2 : de(i + u + w * COL); if (f !== j) A.caja(TONO[j], X(i) + u * (C / 2 - 1.8), y, Z(i) + w * (C / 2 - 1.8), u ? 3 : C, 1.6, w ? 3 : C); } }
    linde.geometry.dispose(); tinte.geometry.dispose(); linde.visible = tinte.visible = hay; if (hay) { linde.geometry = A.fin(); tinte.geometry = B.fin(); }
    if (todo) { for (const id of [...vistas.keys()]) quitaVista(id); S.U.forEach((u) => pon(u)); }
  };

  // ───────── lo que va pasando ─────────
  const cola: Suceso[] = [], letras: { s: string; x: number; y: number; z: number; t: number; c: string }[] = [], gotas: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number }[] = [], tiros: { a: [number, number]; b: [number, number]; t: number; d: number; n: number }[] = [];
  let espera = 0, sel: { u?: number; p?: number; i?: number } = {}, turnoDe: Generator<Suceso[]> | null = null, letrero = '', letreroT = 0, fin = 0, ayuda = false, deshacer: string[] = [], k = 0, puestos = [0, 0, 0, 0];
  const marcas = [...o.marcas].sort((a, b) => a.puntos - b.puntos), di = (s: string, q = 1.5) => { letrero = s; letreroT = q; }, flota = (s: string, i: number, col = TINTA) => letras.push({ s, x: X(i), y: 50, z: Z(i), t: 0, c: col });
  const salpica = (i: number, n: number) => { for (let q = 0; q < n; q++) gotas.push({ x: X(i), y: 30, z: Z(i), vx: (Math.random() - 0.5) * 150, vy: 60 + Math.random() * 120, vz: (Math.random() - 0.5) * 110, t: 0 }); };
  const hace = (e: Suceso) => {
    const ve = (i: number) => S.visto[i];
    if (e.t === 'mueve') { const q = vistas.get(e.id); if (!q) return; if (e.ruta.some(ve)) { q.ruta = e.ruta.slice(1); q.u = 0; espera = 0.15 * q.ruta.length + (q.de ? 0.08 : 0); if (!q.de) o.audio.golpe(700, 0.06, 0.2); } else { q.i = e.ruta.at(-1)!; q.x = X(q.i); q.z = Z(q.i); } }
    else if (e.t === 'moja') { const a = vistas.get(e.a), d = vistas.get(e.d); if (d) d.vida -= e.n; if (!ve(e.en) && !ve(e.de)) return; if (a) { a.golpe = 1; a.mira = Math.sign(X(e.en) - X(e.de)) || a.mira; } tiros.push({ a: [X(e.de), Z(e.de)], b: [X(e.en), Z(e.en)], t: 0, d: e.d, n: e.n }); o.audio.tono(520, 760, 0.12, 0.08); espera = 0.55; }
    else if (e.t === 'casa') { const q = vistas.get(e.id); if (q) { q.sale = 0.01; if (ve(e.i)) { flota('¡A secarse!', e.i, TONO[q.de]); espera = 0.4; } } }
    else if (e.t === 'llega') { const u = S.U.find((q) => q.id === e.id); if (u) { pon(u, true); if (!u.de) o.audio.tono(400, 700, 0.12, 0.1); if (ve(u.i)) espera = 0.18; } }
    else if (e.t === 'une') { alDia(); const p = S.P[e.p]; if (!e.de) { o.audio.bien(); di(e.antes < 0 ? `¡${p.nombre} se une a ti!` : `¡${p.nombre} ahora es contigo!`, 1.8); espera = 0.3; } else if (ve(p.i)) { flota(`Se une a ${nom(e.de)}`, p.i, TONO[e.de]); espera = 0.45; if (e.antes === 0) { di(`${p.nombre} se va con ${nom(e.de)}`, 2); o.audio.tono(420, 160, 0.4, 0.14); } } }
    else if (e.t === 'ocupa') { const p = S.P[e.p]; if (p.de === 0) { di(`${nom(e.de)} está en ${p.nombre}: échalo o lo pierdes`, 2.6); o.audio.tono(300, 220, 0.3, 0.14); } else if (!e.de) di('Aguanta ahí un turno y será tuyo', 2.2); }
    else if (e.t === 'recoge') { alDia(); const p = S.P[e.p]; if (!p.de) { flota('+1', p.i, TONO[0]); o.audio.nota(67 + S.P[e.p].crece * 2, 0.35); } if (ve(p.i)) { casas[e.p].bota = 0.6; if (p.de) espera = 0.1; } }
    else if (e.t === 'crece') { alDia(); const p = S.P[e.p]; if (!p.de) { [60, 64, 67, 72].forEach((n, i) => setTimeout(() => vivo && o.audio.nota(n, 0.3), i * 70)); espera = 0.25; } else if (ve(p.i)) { flota(`Nivel ${p.nivel}`, p.i, TONO[p.de]); espera = 0.2; } }
    else if (e.t === 'plaza' && !e.de) flota(`Juntos en La Plaza: +${5 + 5 * e.n}`, PLAZA);
    else if (e.t === 'ferias' && !e.de) { const l = e.con.map(nom); flota(`Feria con ${l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]}`, S.P.find((p) => p.capital && !p.de)!.i); }
  };
  const quieto = () => !cola.length && espera <= 0 && !turnoDe && S.toca === 0 && !S.fin && !fin;
  const guarda = () => { if (S.toca === 0 && !S.fin) o.guardar?.(JSON.stringify(S)); };
  /** Una jugada tuya: se apunta para poder deshacerla, salvo que descubra terreno. */
  const jugada = (f: () => Suceso[]) => { const antes = JSON.stringify(S), veia = S.visto.filter(Boolean).length; cola.push(...f()); if (S.visto.filter(Boolean).length > veia) deshacer = []; else deshacer.push(antes); mira(); panel(); };
  /** Las cuentas de arriba: solo cuando algo cambia, no en cada fotograma. */
  let cobra = 0, sopla = 0, conFeria: number[] = [], conPlaza: number[] = [];
  const mira = () => { const q = tierras(S); puestos = [0, 1, 2, 3].map((j) => puntos(S, j, q)); cobra = gana(S, 0); sopla = viento(S, 0); conFeria = ferias(S, 0, q); conPlaza = enPlaza(S); while (k < marcas.length && puestos[0] > marcas[k].puntos) { const q = marcas[k++]; o.onSuperar?.(q.jugador); }; };
  const listos = () => S.U.filter((u) => !u.de && !u.actuo && (!u.movio || blancos(S, u).some((d) => S.visto[d.i])));
  const siguiente = () => { const l = listos(); if (!l.length) return; const i = l.findIndex((u) => u.id === sel.u); sel = { u: l[(i + 1) % l.length].id }; o.audio.golpe(900, 0.04, 0.15); panel(); };
  const pasa = () => { if (!quieto() || S.elige) return; deshacer = []; sel = {}; cola.push(...pasar(S)); panel(); };

  // ───────── el panel de abajo ─────────
  const caja = document.createElement('div'), est = document.createElement('style');
  est.textContent = `.pb{position:absolute;left:0;right:0;bottom:0;z-index:2;background:#fff;border-radius:24px 24px 0 0;padding:13px 14px max(14px,env(safe-area-inset-bottom));color:${TINTA};font:500 14px/1.35 ${LETRA};box-shadow:0 -6px 24px rgba(20,40,46,.16);touch-action:manipulation;user-select:none;-webkit-user-select:none}.pb h3{margin:0;font-size:17px;font-weight:800;letter-spacing:-.01em}.pb p{margin:2px 0 0;color:#55595F}.pb .f{display:flex;gap:8px;margin-top:10px}.pb button{font:700 14px/1.2 ${LETRA};color:${TINTA};border:0;border-radius:16px;min-height:48px;padding:6px 10px;background:#EDEDEF;flex:1;cursor:pointer}.pb button[disabled]{opacity:.55}.pb .si{background:${TINTA};color:#fff}.pb .oro{background:#F3C64C}.pb .g{flex:0 0 48px;padding:0;font-size:18px}.pb small{display:block;font-weight:500;font-size:12px;margin-top:2px}.pb ul{margin:8px 0 0;padding:0 0 0 18px;max-height:46vh;overflow:auto}.pb li{margin:0 0 7px;background:none;display:list-item;padding:0}.pb li::before{content:none}.pb li b{font-weight:700}`;
  caja.className = 'pb'; o.sitio.append(est, caja);
  const boton = (s: string, f: () => void, cl = '', sub = '', no = false) => { const b = document.createElement('button'); b.type = 'button'; b.className = cl; b.textContent = s; b.disabled = no; if (sub) { const q = document.createElement('small'); q.textContent = sub; b.append(q); } b.onclick = () => { o.audio.despertar(); f(); }; return b; };
  const titulo = (h: string, p: string) => { const a = document.createElement('h3'), b = document.createElement('p'); a.textContent = h; b.textContent = p; caja.append(a, b); };
  const filaDe = (...b: HTMLElement[]) => { const d = document.createElement('div'); d.className = 'f'; d.append(...b); caja.append(d); };
  const consejo = () => {
    const l = listos(), r1 = S.R.some((_, i) => sePuedeRecoger(S, 0, i, t) && RECURSO[S.T[i]].cuesta <= S.estrellas[0]);
    if (l.length) return S.turno < 3 ? 'Toca a tu gente y luego una casilla iluminada. Si entras en un pueblo gris, se une a ti.' : 'Aún tienes gente sin mover.';
    if (r1) return S.turno < 3 ? 'Con tus estrellas, toca una fruta, una seta o un pez de tu tierra: tu pueblo crecerá.' : 'Puedes recoger algo más, o llamar a gente tocando un pueblo.';
    return 'Ya está todo. Termina el turno.';
  };
  const panel = () => {
    caja.replaceChildren(); if (S.fin || fin) { caja.hidden = true; return; } caja.hidden = false;
    if (ayuda) { caja.innerHTML = `<h3>Cómo se juega</h3><ul><li><b>Doce turnos.</b> Gana quien sume más puntos: pueblos, tierra, ferias y Plaza.</li><li><b>Pueblos grises:</b> entra y se unen a ti. Los de otros, aguantando un turno dentro. La capital no se puede perder.</li><li><b>Crecer:</b> gasta estrellas en recoger lo que hay en tu tierra. Al subir de nivel eliges un premio.</li><li><b>Globos de agua:</b> antes de tirar ves cuánto vas a mojar. Quien acaba empapado se va a casa y vuelve en tres turnos.</li><li><b>Feria:</b> si vuestras tierras son vecinas y lleváis tres turnos sin mojaros, ganáis los dos una estrella y 5 puntos en cada turno.</li><li><b>La Plaza</b> es de todos: ten a alguien allí y suma puntos, más cuanta más gente se junte.</li></ul>`; filaDe(boton('Entendido', () => { ayuda = false; panel(); }, 'si')); return; }
    if (S.toca || turnoDe) { titulo(`Juega ${nom(S.toca)}`, 'Ahora mismo te toca.'); return; }
    if (S.elige) { const p = S.P[S.elige.p]; titulo(`${p.nombre} sube al nivel ${p.nivel}`, 'Elige un premio:'); filaDe(...S.elige.ops.map((q: Carta) => boton(CARTAS[q].nombre, () => { if (S.elige) jugada(() => elegir(S, q)); }, 'oro', CARTAS[q].que))); return; }
    const u = S.U.find((q) => q.id === sel.u);
    if (u && !u.de) { const T1 = TIPOS[u.tipo], ve = blancos(S, u).filter((d) => S.visto[d.i]); titulo(`${T1.nombre} · ${u.vida} de ${T1.vida} seco`, u.actuo ? 'Ya ha jugado en este turno.' : ve.length ? 'Toca a quien quieras mojar: ves el resultado encima.' : u.movio ? 'Ya se ha movido.' : `${T1.que}. Toca una casilla iluminada.`); const p = puebloEn(S, u.i); filaDe(...(p >= 0 && S.P[p].de === 0 ? [boton('Ver el pueblo', () => { sel = { p }; panel(); })] : []), boton('Listo', () => { sel = {}; panel(); }, 'si')); return; }
    if (sel.p !== undefined) { const p = S.P[sel.p], lleno = cuantos(S, 0) >= caben(S, 0); titulo(`${p.nombre} · nivel ${p.nivel}`, unidadEn(S, p.i) ? 'Hay alguien dentro: muévelo para poder llamar a otra persona.' : lleno ? 'No cabe más gente: une más pueblos.' : `Da ${p.nivel + p.extra + (p.capital ? 1 : 0)} ★ por turno. ¿A quién llamas?`); filaDe(...TIPOS.map((q, i) => boton(q.nombre === 'Lanzaglobos' ? 'Globos' : q.nombre, () => jugada(() => { const e = llamar(S, p, i as Tipo); sel = {}; return e; }), '', `${q.cuesta} ★`, !sePuedeLlamar(S, p, i as Tipo)))); return; }
    if (sel.i !== undefined) { const i = sel.i, q = RECURSO[S.T[i]], p = S.P[t[i]]; if (sePuedeRecoger(S, 0, i, t)) { titulo(`${q.nombre[0].toUpperCase()}${q.nombre.slice(1)}`, `${p.nombre} crece ${q.da}. Le faltan ${p.nivel + 1 - p.crece} para el nivel ${p.nivel + 1}.`); filaDe(boton('Dejarlo', () => { sel = {}; panel(); }), boton(`Recoger por ${q.cuesta} ★`, () => jugada(() => { sel = {}; return recoger(S, i); }), 'oro', '', S.estrellas[0] < q.cuesta)); return; } }
    const l = listos().length; titulo(S.turno === TURNOS ? 'Último turno' : `Turno ${S.turno} de ${TURNOS}`, consejo());
    const b = boton('?', () => { ayuda = true; panel(); }, 'g'), d = boton('↶', () => { const a = deshacer.pop(); if (!a || !quieto()) return; S = JSON.parse(a); sel = {}; alDia(true); mira(); panel(); }, 'g', '', !deshacer.length); b.setAttribute('aria-label', 'Cómo se juega'); d.setAttribute('aria-label', 'Deshacer');
    filaDe(b, d, ...(l ? [boton(`Falta mover a ${l}`, siguiente)] : []), boton('Fin del turno', pasa, l ? 'si' : 'oro'));
  };

  // ───────── tocar el mapa ─────────
  const rayo = new THREE.Raycaster(), suelo = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const toca = (px: number, py: number) => {
    if (ayuda || !quieto() || S.elige) return; rayo.setFromCamera(new THREE.Vector2((px / 400) * 2 - 1, 1 - (py / L.alto) * 2), cam); if (!rayo.ray.intersectPlane(suelo, v)) return; const a = Math.round(v.x / C + (COL - 1) / 2), b = Math.round(v.z / C + (FIL - 1) / 2); let i = a < 0 || a >= COL || b < 0 || b >= FIL ? -1 : a + b * COL;
    // si has tocado la cabeza de alguien (que cae sobre la casilla de detrás), vale por esa persona
    const u = S.U.find((q) => q.id === sel.u), va = (j: number) => u && (alcance(S, u).has(j) || blancos(S, u).some((d) => d.i === j && S.visto[j]));
    if (i >= 0 && !va(i) && !(unidadEn(S, i) && S.visto[i]) && i + COL < N) { const q = unidadEn(S, i + COL); if (q && S.visto[q.i] && v.z > Z(i) - C * 0.1) i = q.i; }
    if (i < 0 || !S.visto[i]) { sel = {}; panel(); return; }
    const q = unidadEn(S, i);
    if (u && !u.de) { if (q && blancos(S, u).includes(q)) { jugada(() => mojar(S, u, q)); sel = {}; panel(); return; } if (alcance(S, u).has(i)) { jugada(() => mover(S, u, i)); if (u.actuo || !blancos(S, u).some((d) => S.visto[d.i])) sel = {}; panel(); return; } }
    const p = puebloEn(S, i); o.audio.golpe(900, 0.04, 0.15);
    if (q && !q.de && sel.u !== q.id) sel = { u: q.id }; else if (p >= 0 && S.P[p].de === 0) sel = sel.p === p ? {} : { p }; else if (sePuedeRecoger(S, 0, i, t)) sel = { i };
    else { sel = {}; if (q && q.de) di(`${TIPOS[q.tipo].nombre} de ${nom(q.de)} · ${q.vida} de ${TIPOS[q.tipo].vida} seco`, 1.8); else if (i === PLAZA) di('La Plaza es de todos: juntaos y sumáis', 1.8); else if (p >= 0) di(`${S.P[p].nombre} · ${S.P[p].de < 0 ? 'entra y se une a ti' : `de ${nom(S.P[p].de)}`}`, 1.8); else di(`${TERRENO[S.T[i]]}${S.T[i] === 3 ? ': no se puede pasar' : S.T[i] ? ': frena, pero protege' : ''}`, 1.4); }
    panel();
  };
  const baja = (e: PointerEvent) => { e.preventDefault(); o.audio.despertar(); const b = c.getBoundingClientRect(); toca(((e.clientX - b.left) / b.width) * 400, ((e.clientY - b.top) / b.height) * L.alto); };
  c.addEventListener('pointerdown', baja);

  alDia(true); mira(); panel(); let vivo = true, dormida = true;
  const P = (a: number, b: number, z: number): [number, number] => { const [q, w] = enPantalla(cam, a, b, z); return [q * 400, w * L.alto]; };
  const marca = (i: number, relleno: string, linea: string, e = 0.44) => { const y = ALTURA[S.T[i]] + 2, a = X(i), z = Z(i), l = C * e; x.beginPath(); for (const [q, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) x.lineTo(...P(a + q * l, y, z + w * l)); x.closePath(); x.fillStyle = relleno; x.fill(); if (linea) { x.strokeStyle = linea; x.lineWidth = 2.5; x.lineJoin = 'round'; x.stroke(); } };

  const para = bucle((dt, real) => {
    reloj += dt; if (real) E.vigila(real); letreroT = Math.max(0, letreroT - dt);
    // lo que tiene que pasar, una cosa detrás de otra
    espera -= dt; let vez = 0;
    while (espera <= 0 && vez++ < 60) {
      if (cola.length) { dormida = false; hace(cola.shift()!); if (espera > 0) mira(); continue; }
      if (S.fin) { if (!fin) { fin = 0.001; alDia(); mira(); caja.hidden = true; o.guardar?.(null); const l = puestos.filter((q) => q > puestos[0]).length; di(l ? 'Se acabó' : '¡Has ganado la partida!', 3); if (!l) o.audio.bien(); } break; }
      if (S.toca) { if (!turnoDe) { turnoDe = juega(S, BRIOS[S.toca]); panel(); } const q = turnoDe.next(); if (q.done) { turnoDe = null; cola.push(...pasar(S)); if (!S.toca && !S.fin) { di(S.turno === TURNOS ? 'Último turno' : `Turno ${S.turno}  ·  ${S.estrellas[0]} ★`); o.audio.nota(67, 0.3); o.audio.nota(72, 0.3); } } else cola.push(...q.value); continue; }
      if (!dormida) { dormida = true; alDia(); mira(); panel(); guarda(); } break;
    }
    if (fin) fin += dt;

    // nubes
    let nn = 0; for (let i = 0; i < N; i++) { const q = S.visto[i] ? 0 : 1; if (tapa[i] !== q) tapa[i] = Math.max(q, tapa[i] - dt * 3.4); if (!tapa[i]) continue; const e = tapa[i] * (1 + 0.03 * Math.sin(reloj * 0.9 + i * 1.7)); nubes.setMatrixAt(nn++, M4.compose(v.set(X(i), 2 + (1 - tapa[i]) * 34, Z(i)), QI, new THREE.Vector3(e, e, e))); } nubes.count = nn; nubes.instanceMatrix.needsUpdate = true;
    casas.forEach((q, i) => { q.z.visible = S.visto[S.P[i].i]; q.bota = Math.max(0, q.bota - dt * 2.6); const e = 1 + 0.2 * Math.sin(q.bota * Math.PI) * q.bota; q.z.scale.set(1 + (e - 1) * 0.6, e, 1 + (e - 1) * 0.6); });
    for (const [i, q] of recursos) { q.visible = S.visto[i]; const mia = S.toca === 0 && t[i] >= 0 && S.P[t[i]].de === 0 && RECURSO[S.T[i]].cuesta <= S.estrellas[0]; q.position.y = (S.T[i] === 3 ? -4 : 0) + (mia ? 3 * Math.abs(Math.sin(reloj * 2.4 + i)) : 0); q.scale.setScalar(sel.i === i ? 1.25 : 1); }
    // la gente
    for (const [id, q] of vistas) {
      if (q.ruta.length) { q.u += dt / 0.15; const a = q.i, b = q.ruta[0], f = Math.min(1, q.u); q.x = X(a) + (X(b) - X(a)) * f; q.z = Z(a) + (Z(b) - Z(a)) * f; q.y = 13 * Math.sin(Math.PI * f); if (X(b) !== X(a)) q.mira = Math.sign(X(b) - X(a)); if (q.u >= 1) { q.i = q.ruta.shift()!; q.u = 0; q.y = 0; } }
      q.golpe = Math.max(0, q.golpe - dt * 3); q.mojada = Math.max(0, q.mojada - dt * 2.6); q.nace = Math.min(1, q.nace + dt * 4); if (q.sale) { q.sale += dt * 1.8; if (q.sale > 1) { quitaVista(id); continue; } }
      const u = S.U.find((z) => z.id === id), libre = u && !u.de && S.toca === 0 && !u.actuo && !u.movio, en = sel.u === id, bote = en ? 5 * Math.abs(Math.sin(reloj * 6)) : libre ? 2.4 * Math.abs(Math.sin(reloj * 3 + id)) : 0, e = q.nace * (1 - q.sale) * (1 + 0.12 * Math.sin(q.golpe * Math.PI));
      q.m.visible = q.s.visible = S.visto[q.i] || (q.ruta.length > 0 && S.visto[q.ruta[0]]); q.m.position.set(q.x + 4 * Math.sin(q.mojada * 26) * q.mojada, q.y + bote + q.sale * 60, q.z + 13); q.m.rotation.x = -0.5; q.m.scale.set(e * q.mira, e, 1); q.m.material = trajes[q.de][q.tipo][q.golpe > 0.2 ? 1 : 0]; q.m.renderOrder = 1000 + q.z; q.s.position.set(q.x, 2, q.z + 11); q.s.scale.setScalar(Math.max(0.01, 1 - q.sale)); q.s.renderOrder = 50;
    }
    r.render(mundo, cam);

    // ───────── encima ─────────
    x.setTransform(L.esc, 0, 0, L.esc, 0, 0); x.clearRect(0, 0, 400, L.alto); x.textAlign = 'center'; x.textBaseline = 'middle';
    const u = S.U.find((q) => q.id === sel.u), li = quieto();
    if (u && li) { for (const i of alcance(S, u).keys()) { const p = puebloEn(S, i), bien = p >= 0 && S.P[p].de !== 0 && !S.P[p].plaza && S.visto[i]; const [a, b] = P(X(i), ALTURA[S.T[i]] + 2, Z(i)); if (bien) marca(i, 'rgba(243,198,76,.5)', '#F3C64C'); else { marca(i, 'rgba(255,255,255,.34)', '#FFFFFF', 0.42); x.beginPath(); x.arc(a, b, 4.5, 0, 7); x.fillStyle = '#FFFFFF'; x.fill(); } } }
    if (sel.p !== undefined && li) marca(S.P[sel.p].i, 'rgba(255,255,255,.2)', '#FFFFFF', 0.48); if (sel.i !== undefined && li) marca(sel.i, 'rgba(243,198,76,.35)', '#F3C64C', 0.48);
    // cómo va cada pueblo: su nivel y lo que le falta
    for (const p of S.P) { if (p.plaza || p.de < 0 || !S.visto[p.i]) continue; const [a, b] = P(X(p.i), 0, Z(p.i) + 25), n = p.nivel < 5 ? p.nivel + 1 : 0, w = 17 + n * 6; x.beginPath(); x.roundRect(a - w / 2, b + 1, w, 14, 7); x.fillStyle = TONO[p.de]; x.fill(); x.fillStyle = '#FFFFFF'; x.font = `800 11px ${LETRA}`; x.fillText(String(p.nivel), a - w / 2 + 8, b + 8.4); for (let q = 0; q < n; q++) { x.beginPath(); x.arc(a - w / 2 + 17 + q * 6, b + 8, 2, 0, 7); x.fillStyle = q < p.crece ? '#FFFFFF' : 'rgba(255,255,255,.38)'; x.fill(); } }
    // cuánto le queda seco a cada quien
    for (const [id, q] of vistas) { if (!q.m.visible || q.sale || (q.vida >= TIPOS[q.tipo].vida && sel.u !== id)) continue; const [a, b] = P(q.x, 0, q.z + 22), f = Math.max(0, q.vida / TIPOS[q.tipo].vida); x.beginPath(); x.roundRect(a - 14, b - 3, 28, 6, 3); x.fillStyle = 'rgba(29,31,34,.6)'; x.fill(); x.beginPath(); x.roundRect(a - 13, b - 2, 26 * f, 4, 2); x.fillStyle = f > 0.45 ? '#9BE07E' : '#F3C64C'; x.fill(); }
    if (u && li && !u.de) for (const d of blancos(S, u)) if (S.visto[d.i]) { const q = cuenta(S, u, d), [a, b] = P(X(d.i), 62, Z(d.i)); marca(d.i, 'rgba(63,167,214,.35)', '#3FA7D6', 0.46); pastilla(x, q.fuera ? '¡A casa!' : `−${q.hace}${q.recibe ? `  tú −${q.recibe}` : ''}`, Math.max(46, Math.min(354, a)), b, '#1F6F96', '#FFFFFF', 12); }
    for (const q of [...tiros]) { q.t += dt / 0.3; const f = Math.min(1, q.t), [a, b] = P(q.a[0] + (q.b[0] - q.a[0]) * f, 34 + 44 * Math.sin(Math.PI * f), q.a[1] + (q.b[1] - q.a[1]) * f); if (f < 1) { x.beginPath(); x.ellipse(a, b, 8, 9.5, q.t * 6, 0, 7); x.strokeStyle = '#FFFFFF'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#3FA7D6'; x.fill(); } else { tiros.splice(tiros.indexOf(q), 1); const i = Math.round(q.b[0] / C + 4) + Math.round(q.b[1] / C + 6) * COL; salpica(i, 14); flota(`−${q.n}`, i, '#1F6F96'); o.audio.golpe(1600, 0.2, 0.45); const z = vistas.get(q.d); if (z) z.mojada = 1; } }
    for (const q of [...gotas]) { q.t += dt; if (q.t > 0.7) { gotas.splice(gotas.indexOf(q), 1); continue; } q.vy -= 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const [a, b] = P(q.x, q.y, q.z); x.globalAlpha = Math.min(1, (0.7 - q.t) * 4); x.beginPath(); x.arc(a, b, 3.2, 0, 7); x.fillStyle = '#3FA7D6'; x.fill(); } x.globalAlpha = 1;
    for (const q of [...letras]) { q.t += dt; if (q.t > 1.3) { letras.splice(letras.indexOf(q), 1); continue; } const [a, b] = P(q.x, q.y, q.z); x.globalAlpha = Math.min(1, (1.3 - q.t) * 3); x.font = `800 15px ${LETRA}`; const w = x.measureText(q.s).width / 2 + 6, xx = Math.max(w, Math.min(400 - w, a)); x.lineJoin = 'round'; x.strokeStyle = '#FFFFFF'; x.lineWidth = 5; x.strokeText(q.s, xx, b - 22 * q.t); x.fillStyle = q.c; x.fillText(q.s, xx, b - 22 * q.t); } x.globalAlpha = 1;

    // arriba: estrellas y cómo vais
    x.fillStyle = TINTA; x.font = `800 27px ${LETRA}`; x.fillText(`${S.estrellas[0]} ★`, 200, 30); x.font = `600 13px ${LETRA}`; x.fillText(`+${cobra} por turno${sopla ? ', con viento a favor' : ''}`, 200, 51);
    for (let j = 0; j < 4; j++) { const a = 8 + j * 97, act = S.toca === j && !S.fin; x.beginPath(); x.roundRect(a, 68, 93, 40, 13); x.fillStyle = act ? '#FFFFFF' : 'rgba(255,255,255,.62)'; x.fill(); if (act) { x.strokeStyle = TONO[j]; x.lineWidth = 2.5; x.stroke(); } x.beginPath(); x.arc(a + 14, 81, 5, 0, 7); x.fillStyle = TONO[j]; x.fill(); x.textAlign = 'left'; x.fillStyle = TINTA; x.font = `700 12.5px ${LETRA}`; x.fillText(nom(j), a + 24, 81.5, 64); x.font = `800 13px ${LETRA}`; x.fillText(String(puestos[j]), a + 10, 98); x.font = `600 11px ${LETRA}`; x.textAlign = 'right'; x.fillText(j && conFeria.includes(j) ? 'feria' : conPlaza.includes(j) ? 'Plaza' : '', a + 86, 98); } x.textAlign = 'center';
    if (letreroT) { x.globalAlpha = Math.min(1, letreroT * 4); pastilla(x, letrero, 200, 138, '#1D1F22', '#FFFFFF', 15); x.globalAlpha = 1; }
    if (fin > 2.6) { para(); o.onFin({ puntos: puestos[0], pueblos: S.P.filter((p) => !p.de).length, puesto: 1 + puestos.filter((q) => q > puestos[0]).length }); }
  });
  if ((window as { __juntiPruebas?: boolean }).__juntiPruebas) (window as unknown as Record<string, unknown>).__pueblos = { S: () => S, quieto, info: () => r.info.render.triangles, dbg: () => ({ cola: cola.length, espera, turnoDe: !!turnoDe, fin, dormida }), donde: (i: number) => P(X(i), 0, Z(i)), alcance: (id: number) => [...alcance(S, S.U.find((u) => u.id === id)!).keys()], blancos: (id: number) => blancos(S, S.U.find((u) => u.id === id)!).map((d) => d.i), sel: () => sel, pon: (f: (s: Estado) => void) => { f(S); descubre(S); alDia(true); mira(); panel(); }, lejos };
  let quitado = false;
  return { parar: () => { if (quitado) return; quitado = true; vivo = false; para(); caja.remove(); est.remove(); trajes.flat(2).forEach((q) => { q.map?.dispose(); q.dispose(); }); mDisco.forEach((q) => q.dispose()); gRec.forEach((q) => q.dispose()); gN.dispose(); plano.dispose(); disco.dispose(); E.quitar(); L.quitar(); } };
}
