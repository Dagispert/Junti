// El circuito: tres vueltas con un coche de juguete. Acelera solo; se gira
// apretando a un lado o al otro de la pantalla. Cada día hay un circuito nuevo,
// igual para todos, y los demás corren contigo como fantasmas.

import * as THREE from 'three';

import { poseDe } from '@/personaje/marioneta';
import { PELOS, PIELES, type Personaje } from '@/personaje/tipos';
import { azarDe, bucle, LETRA, lienzo, pastilla, tira, TINTA, type Opciones, type Partida } from './comun';
import { COLORES, curvado, curvar, enPantalla, escena, mancha, Recorte, Taller } from './tres';

export type FinCircuito = { puntos: number; tiempo: number; mejor: number; rastro: number[] };
export const VUELTAS = 3, PASO = 1 / 120;
const MEDIO = 88, MURO = 205, CADA = 24;
/** Más puntos cuanto menos tiempo. Los tiempos van en centésimas. */
export const puntosCircuito = (cs: number) => Math.max(1, 60000 - cs), tiempoDe = (puntos: number) => 60000 - puntos;
export const crono = (cs: number) => `${Math.floor(cs / 6000)}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')},${String(cs % 100).padStart(2, '0')}`;

export type Pista = { n: number; paso: number; x: number[]; z: number[]; a: number[]; turbos: { i: number; l: number }[] };
export function trazado(semilla: number): Pista {
  const az = azarDe(semilla ^ 0xc1c0);
  for (let vez = 0; ; vez++) {
    const f = [2, 3, 4, 5].map((k) => [k, az() * 6.283, (0.1 + az() * 0.2) / (k * 0.42) * (1 - vez * 0.02)]), R = 1050, px: number[] = [], pz: number[] = [];
    for (let i = 0; i < 1600; i++) { const t = (i / 1600) * 6.28318, q = R * (1 + f.reduce((s, [k, d, h]) => s + h * Math.cos(k * t + d), 0)); px.push(q * Math.cos(t)); pz.push(q * Math.sin(t) * 1.15); }
    // a pasos iguales
    let largo = 0; const ac = [0]; for (let i = 1; i <= 1600; i++) { largo += Math.hypot(px[i % 1600] - px[i - 1], pz[i % 1600] - pz[i - 1]); ac.push(largo); }
    const n = Math.round(largo / 40), paso = largo / n, x: number[] = [], z: number[] = []; let j = 0;
    for (let i = 0; i < n; i++) { while (ac[j + 1] < i * paso) j++; const u = (i * paso - ac[j]) / (ac[j + 1] - ac[j]); x.push(px[j] + (px[(j + 1) % 1600] - px[j]) * u); z.push(pz[j] + (pz[(j + 1) % 1600] - pz[j]) * u); }
    const a = x.map((_, i) => Math.atan2(x[(i + 1) % n] - x[(i + n - 1) % n], z[(i + 1) % n] - z[(i + n - 1) % n])), dif = (i: number) => Math.abs(Math.atan2(Math.sin(a[(i + 1) % n] - a[i]), Math.cos(a[(i + 1) % n] - a[i])));
    const cerrada = Math.max(...a.map((_, i) => dif(i))) / paso, suma = a.reduce((s, _, i) => s + dif(i), 0);
    if ((1 / cerrada < 235 || suma < 9.5 || largo < 7000 || largo > 9200) && vez < 400) continue;
    // la salida, en lo más recto
    let mejor = 0, menos = 9; for (let i = 0; i < n; i++) { let s = 0; for (let k = -6; k < 10; k++) s += dif((i + k + n) % n); if (s < menos) { menos = s; mejor = i; } }
    const g = (v: number[]) => [...v.slice(mejor), ...v.slice(0, mejor)];
    return { n, paso, x: g(x), z: g(z), a: g(a), turbos: [0.2, 0.42, 0.63, 0.85].map((q) => ({ i: Math.floor((q + az() * 0.08) * n), l: (az() - 0.5) * 100 })) };
  }
}

export type Coche = { x: number; z: number; a: number; vx: number; vz: number; g: number; i: number; vuelta: number; fuera: boolean; turbo: number; paso: number; l: number };
export const enSalida = (P: Pista, l = 0): Coche => ({ x: P.x[0] + Math.cos(P.a[0]) * l, z: P.z[0] - Math.sin(P.a[0]) * l, a: P.a[0], vx: 0, vz: 0, g: 0, i: 0, vuelta: 0, fuera: false, turbo: 0, paso: 0, l: 0 });
/** Un paso de 1/120 s. «gira»: −1 izquierda, 1 derecha. «gas»: lo fino que conduce (los robots). */
export function conduce(P: Pista, c: Coche, gira: number, gas = 1): 'turbo' | 'muro' | 'vuelta' | null {
  let pasa: 'turbo' | 'muro' | 'vuelta' | null = null; const d = PASO; c.paso++;
  const v = Math.hypot(c.vx, c.vz); c.g += (gira - c.g) * Math.min(1, d * 11); c.a -= c.g * 2.35 * Math.min(1, v / 210) * d;
  const s = Math.sin(c.a), k = Math.cos(c.a); let de = c.vx * s + c.vz * k, la = c.vx * k - c.vz * s;
  const tope = (c.turbo > 0 ? 690 : c.fuera ? 250 : 520) * gas; de += (de > tope ? -900 : c.turbo > 0 ? 1000 : 430) * d; if (Math.abs(de - tope) < 9) de = tope; la *= 1 - Math.min(1, d * (c.fuera ? 3.2 : 5)); c.turbo = Math.max(0, c.turbo - d);
  c.vx = de * s + la * k; c.vz = de * k - la * s; c.x += c.vx * d; c.z += c.vz * d;
  // por dónde va de la pista (solo se mira cerca, así no valen atajos)
  let m = 1e9, j = c.i; for (let q = -5; q <= 6; q++) { const i = (c.i + q + P.n) % P.n, e = (P.x[i] - c.x) ** 2 + (P.z[i] - c.z) ** 2; if (e < m) { m = e; j = i; } }
  if (j < 20 && c.i > P.n - 20) { c.vuelta++; pasa = 'vuelta'; } else if (j > P.n - 20 && c.i < 20) c.vuelta--; c.i = j;
  const a = P.a[j]; c.l = (c.x - P.x[j]) * Math.cos(a) - (c.z - P.z[j]) * Math.sin(a); c.fuera = Math.abs(c.l) > MEDIO + 6;
  if (Math.abs(c.l) > MURO) { const f = Math.sign(c.l) * MURO - c.l; c.x += Math.cos(a) * f; c.z -= Math.sin(a) * f; const n = c.vx * Math.cos(a) - c.vz * Math.sin(a); if (n * c.l > 0) { c.vx -= Math.cos(a) * n * 1.3; c.vz += Math.sin(a) * n * 1.3; if (Math.abs(n) > 60) pasa = 'muro'; } }
  if (!c.turbo) for (const t of P.turbos) if (Math.abs(((j - t.i + P.n * 1.5) % P.n) - P.n / 2) < 1.2 && Math.abs(c.l - t.l) < 40) { c.turbo = 0.75; pasa = 'turbo'; }
  return pasa;
}
/** Hacia dónde giraría alguien que mira un poco adelante. */
export function piloto(P: Pista, c: Coche, l = 0) { const j = (c.i + 5) % P.n, a = P.a[j], x = P.x[j] + Math.cos(a) * l, z = P.z[j] - Math.sin(a) * l, w = Math.atan2(x - c.x, z - c.z) - c.a, e = Math.atan2(Math.sin(w), Math.cos(w)); return Math.max(-1, Math.min(1, -e * 5)); }
/** Una carrera entera de mentira, para los rivales de prueba. */
export function robotCircuito(semilla: number, gas: number): { puntos: number; rastro: number[] } { const P = trazado(semilla), c = enSalida(P), az = azarDe(semilla + gas * 1000), rastro: number[] = []; let l = 0; while (c.vuelta < VUELTAS && c.paso < 30000) { if (c.paso % CADA === 0) rastro.push(Math.round(c.x), Math.round(c.z), Math.round(c.a * 100)); if (c.paso % 240 === 0) l = (az() - 0.5) * 90; conduce(P, c, piloto(P, c, l), gas); } return { puntos: puntosCircuito(Math.round((c.paso * 100) / 120)), rastro }; }

/** El coche, con quien conduce visto desde atrás. */
function coche(p: Personaje, ropa: string): THREE.BufferGeometry {
  const T = new Taller(), g = '#24282E', piel = PIELES[p.piel]?.[0] ?? '#EBC2A4', pelo = PELOS[p.colorPelo]?.[0] ?? '#3A2A22';
  T.caja(ropa, 0, 9, 2, 40, 15, 78); T.caja(ropa, 0, 24, -26, 38, 9, 22); T.caja('#FFFFFF', 0, 24.2, 24, 9, 0.8, 34); T.caja('#FFFFFF', 0, 33.2, -26, 9, 0.8, 22); T.caja(g, 0, 6, 0, 44, 6, 66); T.pieza(new THREE.BoxGeometry(34, 14, 2), '#BFE3EA', 0, 29, 13, [-0.45, 0, 0]);
  T.caja(g, 0, 33, -40, 44, 3, 10); T.caja(g, -15, 24, -40, 3, 10, 5); T.caja(g, 15, 24, -40, 3, 10, 5); T.caja('#FFD774', -13, 16, 41, 8, 6, 2); T.caja('#FFD774', 13, 16, 41, 8, 6, 2); T.caja('#D9452F', -14, 16, -37.5, 8, 5, 2); T.caja('#D9452F', 14, 16, -37.5, 8, 5, 2);
  for (const x of [-22, 22]) for (const z of [-24, 26]) { T.pieza(new THREE.CylinderGeometry(11, 11, 10, 14), g, x, 11, z, [0, 0, Math.PI / 2]); T.pieza(new THREE.CylinderGeometry(5, 5, 11, 10), '#DCE3E6', x, 11, z, [0, 0, Math.PI / 2]); }
  // la persona
  T.bola(p.color, 0, 27, -6, 12, 0.9); T.bola(piel, 0, 47, -5, 12);
  if (p.gorro === 'gorra' || p.gorro === 'lana' || p.gorro === 'sombrero') { T.bola(pelo, 0, 46, -8, 12.4); T.bola(p.colorGorro ?? '#D9654A', 0, 51, -6, 13, 0.8); if (p.gorro === 'sombrero') T.tubo(p.colorGorro ?? '#D9654A', 0, 50, -6, 20, 2); }
  else if (p.pelo === 'calvo') { /* nada */ } else if (['afro', 'rizos', 'rizado'].includes(p.pelo)) for (let i = 0; i < 9; i++) T.bola(pelo, 11 * Math.cos(i * 0.7), 53 + 5 * Math.sin(i * 1.9), -8 + 8 * Math.sin(i * 0.7), 8.5);
  else { T.bola(pelo, 0, 50, -8, 13.2); if (['largo', 'flequillo', 'melena', 'trenzas'].includes(p.pelo)) T.bola(pelo, 0, 39, -12, 11, 1.25); if (p.pelo === 'mono') T.bola(pelo, 0, 65, -8, 6.5); if (p.pelo === 'monitos') for (const a of [-9, 9]) T.bola(pelo, a, 61, -8, 6); if (p.pelo === 'coleta') T.bola(pelo, 0, 47, -21, 6, 1.9); if (p.pelo === 'cresta') T.caja(pelo, 0, 58, -8, 5, 9, 18); }
  return T.fin();
}

export function circuito(o: Opciones<FinCircuito>): Partida {
  const E = escena(o.sitio, 58);
  if (!E) { o.sitio.textContent = 'Este móvil no puede abrir el juego.'; return { parar: () => { o.sitio.textContent = ''; } }; }
  const L = lienzo(o.sitio, 400), { x, c } = L, { r, s: mundo, c: cam } = E, P = trazado(o.semilla), az = azarDe(o.semilla ^ 0x77), m = COLORES();
  r.setClearColor(0, 0); r.domElement.style.background = 'linear-gradient(#5FB6D6, #DDF0EC 34%)'; curvar(0, 0.00011, 520); E.alMedir(() => { cam.fov = cam.aspect < 0.75 ? 58 : 44; });
  const sol = new THREE.DirectionalLight('#FFF4DC', 2); sol.position.set(-0.5, 1, 0.35); mundo.add(new THREE.HemisphereLight('#FFFFFF', '#8FA68C', 1.9), sol);

  // ───────── el sitio ─────────
  const lado = Math.max(...P.x.map(Math.abs), ...P.z.map(Math.abs)) + 900, sg = new THREE.PlaneGeometry(lado * 2, lado * 2, 70, 70); sg.rotateX(-Math.PI / 2);
  const hierba = new Float32Array(sg.attributes.position.count * 3), cA = new THREE.Color('#86BD72'), cB = new THREE.Color('#79B26A'); for (let i = 0; i < hierba.length / 3; i++) { const q = (i + Math.floor(i / 71)) % 2 ? cA : cB; hierba.set([q.r, q.g, q.b], i * 3); } sg.setAttribute('color', new THREE.BufferAttribute(hierba, 3));
  const plano = curvado(new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false })), suelo = new THREE.Mesh(sg, plano); suelo.renderOrder = -10; mundo.add(suelo);
  /** una tira a lo largo de la pista, entre dos distancias a su centro */
  const cinta = (a: number, b: number, y: number, col: (i: number) => string, orden: number) => {
    const p: number[] = [], k: number[] = [], q = new THREE.Color();
    for (let i = 0; i < P.n; i++) { const j = (i + 1) % P.n, pt = (n: number, l: number) => [P.x[n] + Math.cos(P.a[n]) * l, y, P.z[n] - Math.sin(P.a[n]) * l]; q.set(col(i)); p.push(...pt(i, a), ...pt(i, b), ...pt(j, a), ...pt(j, a), ...pt(i, b), ...pt(j, b)); for (let n = 0; n < 6; n++) k.push(q.r, q.g, q.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); const z = new THREE.Mesh(g, mCinta); z.renderOrder = orden; z.frustumCulled = false; mundo.add(z);
  };
  const mCinta = curvado(new THREE.MeshBasicMaterial({ vertexColors: true, depthWrite: false, side: THREE.DoubleSide }));
  cinta(-MEDIO - 40, MEDIO + 40, 0.5, () => '#E9D6A2', -9); for (const s of [-1, 1]) cinta(s * MEDIO, s * (MEDIO + 13), 1, (i) => (i % 2 ? '#D9452F' : '#FFFFFF'), -8);
  cinta(-MEDIO, MEDIO, 1, (i) => (i % 2 ? '#55616B' : '#59656F'), -8); cinta(-3, 3, 1.2, (i) => (i % 4 < 2 ? '#F3E9CF' : '#57636D'), -7);
  const T = new Taller(), en = (i: number, l: number): [number, number] => [P.x[(i + P.n) % P.n] + Math.cos(P.a[(i + P.n) % P.n]) * l, P.z[(i + P.n) % P.n] - Math.sin(P.a[(i + P.n) % P.n]) * l];
  // el muro de neumáticos y balas de paja
  for (let i = 0; i < P.n; i += 2) for (const s of [-1, 1]) { const [X, Z] = en(i, s * (MURO + 32)); T.pieza(BALA, i % 6 ? '#E2B85A' : '#D9654A', X, 13, Z, [0, P.a[i], 0]); }
  const lejos = (X: number, Z: number) => { let q = 1e9; for (let i = 0; i < P.n; i += 3) q = Math.min(q, (P.x[i] - X) ** 2 + (P.z[i] - Z) ** 2); return Math.sqrt(q); };
  for (let i = 0; i < 420; i++) { const X = (az() - 0.5) * 2 * (lado - 300), Z = (az() - 0.5) * 2 * (lado - 300), d = lejos(X, Z); if (d < MURO + 85 || d > 900) continue; const e = 0.8 + az() * 0.9, q = i % 13;
    if (q === 0 && d > 330) { const h = 70 + az() * 50, col = ['#F4EBDA', '#E8A65B', '#D9775A', '#C9DCE0'][Math.floor(az() * 4)]; T.caja(col, X, 0, Z, 100, h, 80); T.pieza(TEJADO, '#8E4A34', X, h + 22, Z, [0, 0, 0], [116, 46, 94]); for (const a of [-26, 26]) for (const b of [-1, 1]) T.caja('#2F5F73', X + a, h * 0.4, Z + b * 40, 18, 24, 3); }
    else if (q < 4) { T.bola('#5DA36B', X, 16 * e, Z, 26 * e, 0.8); } else { T.tubo('#8A6242', X, 0, Z, 7 * e, 34 * e); T.cono('#3F8566', X, 26 * e, Z, 36 * e, 74 * e); T.cono('#4F9A74', X, 62 * e, Z, 27 * e, 56 * e); } }
  // la meta: un arco y el suelo a cuadros
  for (const s of [-1, 1]) { const [X, Z] = en(0, s * (MEDIO + 26)); T.pieza(new THREE.BoxGeometry(16, 400, 16), '#F4EBDA', X, 200, Z, [0, P.a[0], 0]); }
  { const [X, Z] = en(0, 0); T.pieza(new THREE.BoxGeometry(2 * MEDIO + 70, 42, 12), '#D9452F', X, 392, Z, [0, P.a[0], 0]); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const l = (i - 5.5) * 20, [A, B] = en(0, l); T.pieza(new THREE.BoxGeometry(20, 14, 14), (i + j) % 2 ? '#FFFFFF' : TINTA, A, 385 + j * 14, B, [0, P.a[0], 0]); } }
  mundo.add(new THREE.Mesh(T.fin(), m));
  const M = new Taller(); { const s = Math.sin(P.a[0]), k = Math.cos(P.a[0]); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const l = (i - 5.5) * (MEDIO / 6), f = (j - 1) * 14.6; M.pieza(new THREE.PlaneGeometry(MEDIO / 6, 14.6).rotateX(-Math.PI / 2), (i + j) % 2 ? '#FFFFFF' : TINTA, P.x[0] + k * l + s * f, 1.6, P.z[0] - s * l + k * f, [0, P.a[0], 0]); } }
  // los turbos: tres flechas en el suelo
  const flecha = new THREE.Shape(); flecha.moveTo(-30, -14); flecha.lineTo(0, 12); flecha.lineTo(30, -14); flecha.lineTo(30, 2); flecha.lineTo(0, 28); flecha.lineTo(-30, 2); const gF = new THREE.ShapeGeometry(flecha); gF.rotateX(Math.PI / 2);
  for (const t of P.turbos) for (let j = -1; j < 2; j++) { const s = Math.sin(P.a[t.i]), k = Math.cos(P.a[t.i]), [X, Z] = en(t.i, t.l); M.pieza(gF, '#F3C64C', X + s * j * 30, 1.8, Z + k * j * 30, [0, P.a[t.i], 0]); }
  const pintado = new THREE.Mesh(M.fin(), mCinta); pintado.renderOrder = -6; mundo.add(pintado);

  // ───────── quien corre ─────────
  const tonos = ['#D9452F', '#2F7FA0', '#E8A23A', '#3F8566', '#F4EBDA'], mF = () => curvado(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.55 }));
  const mio = new THREE.Mesh(coche(o.yo.personaje, tonos[0]), m), sombra = mancha(58, 92, 0.25); sombra.rotation.order = 'YXZ'; mio.rotation.order = 'YXZ'; mundo.add(sombra, mio);
  const rivales = o.marcas.map((q, i) => { const z = new THREE.Mesh(coche(q.jugador.personaje, tonos[1 + (i % 4)]), mF()); z.rotation.order = 'YXZ'; mundo.add(z); return { q, z, i: 0, vuelta: 0, ido: false, x: 0, zz: 0 }; });
  // los demás, en persona, animando junto a la meta
  const publico = o.marcas.map((q, i) => { const R = new Recorte(tira(q.jugador.personaje, [poseDe('celebra', 0.3), poseDe('saluda', 0.35), poseDe('aplaude', 0.2)], 104, L.esc * 1.5, 0.5), r), [X, Z] = en(5 + i * 2, (i % 2 ? 1 : -1) * (MEDIO + 62)); R.malla.position.set(X, 0, Z); R.dibujo(i % 3); mundo.add(R.malla); return R; });
  const humo = Array.from({ length: 26 }, () => { const z = new THREE.Mesh(new THREE.CircleGeometry(9, 10).rotateX(-Math.PI / 2), curvado(new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthWrite: false }))); z.visible = false; mundo.add(z); return { z, t: 9 }; }); let hu = 0, humoT = 0;

  const yo = enSalida(P), rastro: number[] = [], dedos = new Map<number | string, number>();
  let reloj = 0, cuenta = 3.4, dicho = 4, sobra = 0, fin = 0, camA = yo.a, vuelta0 = 0, mejor = 1e9, aviso = '', avisoT = 0, pide = 0, motor: ReturnType<typeof o.audio.motor> | null = null, tembleque = 0, puesto = 1;
  const listos = new Set<number>();
  const quiere = () => { const v = [...dedos.values()]; return v.length ? v.at(-1)! : 0; };
  const abajo = (e: PointerEvent) => { e.preventDefault(); o.audio.despertar(); const b = c.getBoundingClientRect(); dedos.set(e.pointerId, e.clientX - b.left < b.width / 2 ? -1 : 1); };
  const mueve = (e: PointerEvent) => { if (!dedos.has(e.pointerId)) return; const b = c.getBoundingClientRect(); dedos.set(e.pointerId, e.clientX - b.left < b.width / 2 ? -1 : 1); };
  const arriba = (e: PointerEvent) => { dedos.delete(e.pointerId); };
  const tecla = (e: KeyboardEvent) => { const l = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (!l) return; e.preventDefault(); if (e.type === 'keydown') dedos.set(e.key, l); else dedos.delete(e.key); };
  c.addEventListener('pointerdown', abajo); window.addEventListener('pointermove', mueve); window.addEventListener('pointerup', arriba); window.addEventListener('pointercancel', arriba); window.addEventListener('keydown', tecla); window.addEventListener('keyup', tecla);
  const di = (s: string, t = 1.4) => { aviso = s; avisoT = t; };
  /** cuánto lleva recorrido, en casillas */
  const lleva = (i: number, v: number) => v * P.n + i;
  let auto = false;

  const para = bucle((dt, real) => {
    reloj += dt; if (real) E.vigila(real); avisoT = Math.max(0, avisoT - dt); tembleque = Math.max(0, tembleque - dt * 3);
    if (cuenta > 0) { cuenta -= dt; const q = Math.ceil(cuenta); if (q < dicho && q <= 3) { dicho = q; o.audio.tono(q ? 440 : 880, q ? 440 : 880, q ? 0.16 : 0.5, 0.16, 'square'); if (!q) { motor = o.audio.motor(); di('¡Ya!', 0.8); } } }
    if (cuenta <= 0) {
      sobra += dt;
      while (sobra >= PASO) {
        sobra -= PASO;
        if (!fin && yo.paso % CADA === 0) rastro.push(Math.round(yo.x), Math.round(yo.z), Math.round(yo.a * 100));
        const q = conduce(P, yo, fin || auto ? piloto(P, yo) : quiere(), fin ? 0.5 : 1);
        if (q === 'turbo') { o.audio.tono(260, 900, 0.4, 0.14, 'sawtooth'); if (!fin) di('¡Turbo!', 0.7); } if (q === 'muro') { o.audio.golpe(420, 0.2, 0.45); tembleque = 1; }
        if (q === 'vuelta' && !fin && yo.vuelta > vuelta0) {
          const cs = Math.round((yo.paso * 100) / 120), esta = cs - pide; pide = cs; vuelta0 = yo.vuelta; mejor = Math.min(mejor, esta);
          if (yo.vuelta >= VUELTAS) { fin = reloj; di('¡Meta!', 3); o.audio.bien(); } else { di(yo.vuelta === VUELTAS - 1 ? 'Última vuelta' : `Vuelta ${yo.vuelta + 1}`); o.audio.nota(72, 0.4); o.audio.nota(79, 0.4); }
        }
      }
    }
    const v = Math.hypot(yo.vx, yo.vz); motor?.pon(Math.min(1, v / 690));
    mio.position.set(yo.x, yo.fuera ? 2 * Math.abs(Math.sin(reloj * 34)) : 0, yo.z); mio.rotation.set(-0.02 * (yo.turbo ? 2.5 : 0), yo.a - yo.g * 0.16, yo.g * 0.05); sombra.position.set(yo.x, 2, yo.z); sombra.rotation.set(-Math.PI / 2, yo.a - yo.g * 0.16, 0);
    // los fantasmas
    const f = Math.max(0, yo.paso / CADA); let delante = 0;
    for (const q of rivales) { const R = q.q.rastro ?? [], n = R.length / 3; if (!n) { q.z.visible = false; continue; } const a = Math.min(n - 1, Math.floor(f)), b = Math.min(n - 1, a + 1), u = a === b ? 0 : f - a, X = R[a * 3] + (R[b * 3] - R[a * 3]) * u, Z = R[a * 3 + 1] + (R[b * 3 + 1] - R[a * 3 + 1]) * u; q.x = X; q.zz = Z; q.z.position.set(X, 0, Z); q.z.rotation.y = (R[a * 3 + 2] + (R[b * 3 + 2] - R[a * 3 + 2]) * u) / 100; // pegado a ti se desvanece, para que no te tape
      q.z.visible = (a < n - 1 || !fin) && cuenta <= 0; q.z.material.opacity = Math.min(0.6, Math.max(0.12, (Math.hypot(X - yo.x, Z - yo.z) - 20) / 130));
      let e = 1e9, j = q.i; for (let k = -4; k < 12; k++) { const i = (q.i + k + P.n) % P.n, w = (P.x[i] - X) ** 2 + (P.z[i] - Z) ** 2; if (w < e) { e = w; j = i; } } if (j < 20 && q.i > P.n - 20) q.vuelta++; else if (j > P.n - 20 && q.i < 20) q.vuelta--; q.i = j; if (a === n - 1) q.vuelta = VUELTAS;
      if (!fin) q.ido = lleva(q.i, q.vuelta) > lleva(yo.i, yo.vuelta); if (q.ido) delante++; }
    if (!fin) { const nuevo = delante + 1; if (nuevo < puesto && yo.paso > 360) { const q = rivales.findIndex((z, i) => !z.ido && !listos.has(i) && lleva(z.i, z.vuelta) > lleva(yo.i, yo.vuelta) - 8); if (q >= 0) { listos.add(q); o.onSuperar?.(rivales[q].q.jugador); } } puesto = nuevo; }
    // polvo al salirse y al derrapar
    const lat = Math.abs(yo.vx * Math.cos(yo.a) - yo.vz * Math.sin(yo.a)); humoT -= dt;
    if (humoT < 0 && v > 90 && (yo.fuera || lat > 120 || yo.turbo)) { humoT = 0.03; const h = humo[hu++ % humo.length], l = hu % 2 ? 17 : -17; h.t = 0; h.z.position.set(yo.x - Math.sin(yo.a) * 38 + Math.cos(yo.a) * l, 4, yo.z - Math.cos(yo.a) * 38 - Math.sin(yo.a) * l); (h.z.material as THREE.MeshBasicMaterial).color.set(yo.turbo ? '#F3C64C' : yo.fuera ? '#D8C48C' : '#FFFFFF'); }
    for (const h of humo) { h.t += dt; h.z.visible = h.t < 0.5; const e = 0.7 + h.t * 3.4; h.z.scale.set(e, 1, e); (h.z.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - h.t / 0.5); }
    // la cámara, detrás y con un poco de pereza
    const dA = Math.atan2(Math.sin(yo.a - camA), Math.cos(yo.a - camA)); camA += dA * Math.min(1, dt * 4.2); const s = Math.sin(camA), k = Math.cos(camA), t = tembleque * 6 * Math.sin(reloj * 60);
    cam.position.set(yo.x - s * 330 + k * t, 300, yo.z - k * 330 - s * t); cam.lookAt(yo.x + s * 190, 0, yo.z + k * 190);
    for (const q of publico) { q.malla.rotation.y = Math.atan2(cam.position.x - q.malla.position.x, cam.position.z - q.malla.position.z); q.malla.position.y = 10 * Math.abs(Math.sin(reloj * 6 + q.malla.position.x)); }
    r.render(mundo, cam);

    x.setTransform(L.esc, 0, 0, L.esc, 0, 0); x.clearRect(0, 0, 400, L.alto);
    for (const q of rivales) if (q.z.visible && q.z.material.opacity > 0.4) { const [a, b] = enPantalla(cam, q.x, 86, q.zz); if (a > -0.1 && a < 1.1 && b > 0.18 && b < 1 && Math.hypot(q.x - yo.x, q.zz - yo.z) < 900 && (q.x - cam.position.x) * s + (q.zz - cam.position.z) * k > 60) pastilla(x, q.q.jugador.nombre, a * 400, b * L.alto, '#FFFFFF', TINTA, 12); }
    const pon = (s: string, y: number) => { x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 5; x.strokeText(s, 200, y); x.fillText(s, 200, y); };
    x.fillStyle = TINTA; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 40px ${LETRA}`; pon(crono(Math.floor(((fin ? pide * 1.2 : yo.paso) * 100) / 120)), 92); x.font = `700 14px ${LETRA}`; pon(`Vuelta ${Math.min(VUELTAS, Math.max(0, yo.vuelta) + 1)} de ${VUELTAS}  ·  ${puesto}º de ${rivales.length + 1}`, 115);
    // el mapa pequeño
    const e = 62 / lado, pt = (X: number, Z: number): [number, number] => [44 - X * e, 128 - Z * e]; x.strokeStyle = 'rgba(29,31,34,.75)'; x.lineWidth = 6; x.lineJoin = 'round'; const traza = () => { x.beginPath(); for (let i = 0; i < P.n; i += 4) x.lineTo(...pt(P.x[i], P.z[i])); x.closePath(); x.stroke(); }; traza(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 3; traza();
    for (const [X, Z, col, q] of [...rivales.filter((z) => z.z.visible).map((z, i) => [z.x, z.zz, tonos[1 + (i % 4)], 3.4] as const), [yo.x, yo.z, tonos[0], 5] as const]) { x.beginPath(); x.arc(...pt(X, Z), q, 0, 7); x.fillStyle = col; x.fill(); }
    // los mandos
    if (!fin) { const q = quiere(); for (const l of [-1, 1]) { const X = 200 + l * 142, Y = L.alto - 86; x.globalAlpha = q === l ? 0.95 : 0.55; x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(X, Y, 38, 0, 7); x.fill(); x.globalAlpha = 1; x.strokeStyle = TINTA; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(X - l * 7, Y - 14); x.lineTo(X + l * 8, Y); x.lineTo(X - l * 7, Y + 14); x.stroke(); } }
    if (cuenta > 0) { const q = Math.min(3, Math.ceil(cuenta)); x.fillStyle = '#FFFFFF'; x.strokeStyle = TINTA; x.lineWidth = 12; x.lineJoin = 'round'; x.textAlign = 'center'; x.font = `800 ${110 + 40 * (cuenta % 1)}px ${LETRA}`; x.strokeText(String(q), 200, L.alto * 0.42); x.fillText(String(q), 200, L.alto * 0.42); pastilla(x, 'Mantén apretado un lado para girar', 200, L.alto - 158, TINTA, '#FFFFFF', 15); }
    else if (avisoT) { x.globalAlpha = Math.min(1, avisoT * 4); pastilla(x, aviso, 200, 158, '#F3C64C', TINTA, 19); x.globalAlpha = 1; }
    if (fin && reloj - fin > 2.2) { para(); motor?.fin(); motor = null; o.onFin({ puntos: puntosCircuito(pide), tiempo: pide, mejor, rastro }); }
  });
  if ((window as { __juntiPruebas?: boolean }).__juntiPruebas) (window as unknown as Record<string, unknown>).__coche = { yo, P, auto: (v: boolean) => { auto = v; }, piloto: () => piloto(P, yo), salta: () => { cuenta = 0.01; }, puesto: () => puesto };
  let quitado = false;
  return { parar: () => { if (quitado) return; quitado = true; para(); motor?.fin(); window.removeEventListener('pointermove', mueve); window.removeEventListener('pointerup', arriba); window.removeEventListener('pointercancel', arriba); window.removeEventListener('keydown', tecla); window.removeEventListener('keyup', tecla); publico.forEach((q) => q.quitar()); E.quitar(); L.quitar(); } };
}
const BALA = new THREE.BoxGeometry(30, 26, 58), TEJADO = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(0.5, -0.5); s.lineTo(0, 0.5); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; })();
