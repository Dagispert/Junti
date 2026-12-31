// La isla: el 2048 de siempre, pero lo que se junta va creciendo. Dos brotes
// hacen una flor, dos flores un arbusto… y así hasta el castillo. A todo el
// grupo le van saliendo las mismas piezas.

import * as THREE from 'three';

import { poseDe } from '@/personaje/marioneta';
import { azarDe, bucle, deslizar, LETRA, lienzo, pastilla, tira, TINTA, type Lado, type Opciones, type Partida } from './comun';
import { COLORES, curvar, enPantalla, escena, Recorte, Taller } from './tres';

export type FinIsla = { puntos: number; mayor: string };
export const COSAS = ['Brote', 'Flor', 'Arbusto', 'Árbol', 'Tienda', 'Cabaña', 'Casa', 'Torre', 'Faro', 'Molino', 'Castillo', 'Cohete'];
const BASES = ['#CFE3A8', '#B5D98F', '#97C97F', '#74B47A', '#F0DCA0', '#EFC46F', '#EBA457', '#DD7B4E', '#8CC7CF', '#5FA5B8', '#F3C64C', '#33586B'];
const N = 4, C = 112;

const hoja = (T: Taller, x: number, z: number, y: number, e: number) => { T.tubo('#8A6242', x, y, z, 4 * e, 20 * e); T.cono('#3F8566', x, y + 14 * e, z, 20 * e, 36 * e); T.cono('#4F9A74', x, y + 32 * e, z, 15 * e, 30 * e); };
/** Lo que hay encima de cada pieza (0 = brote). La base mide 100 × 16. */
const CREA: ((T: Taller) => void)[] = [
  (T) => { for (const [x, z] of [[-16, 8], [18, -6], [4, 22]]) { T.tubo('#5E9A4E', x, 16, z, 2, 14); T.bola('#6FB356', x - 6, 30, z, 6, 0.5); T.bola('#83C466', x + 6, 32, z, 6, 0.5); } },
  (T) => { for (const [x, z, c] of [[-20, 6, '#F3C64C'], [18, -8, '#FFFFFF'], [6, 22, '#E4683F']] as const) { T.tubo('#4E8A48', x, 16, z, 2, 24); for (let i = 0; i < 5; i++) T.bola(c, x + 7 * Math.cos(i * 1.257), 42 + 7 * Math.sin(i * 1.257), z + 2, 5.4); T.bola('#B9762F', x, 42, z + 5, 4.5); } },
  (T) => { T.bola('#4F9A62', -10, 32, 0, 25, 0.85); T.bola('#62AE70', 17, 28, 9, 19, 0.85); for (const [x, y, z] of [[-18, 42, 18], [-2, 34, 23], [20, 34, 24], [-26, 28, 16], [10, 44, 10]]) T.bola('#D9452F', x, y, z, 4.4); },
  (T) => { hoja(T, 0, 0, 16, 1.25); },
  (T) => { T.pieza(new THREE.ConeGeometry(34, 46, 4), '#D9654A', 0, 39, 0, [0, 0.785, 0]); T.pieza(new THREE.ConeGeometry(12, 26, 3), '#5B2C22', 0, 28, 19, [-0.3, 0.52, 0]); T.tubo('#8A6242', 0, 58, 0, 1.6, 14); T.caja('#F3C64C', 7, 64, 0, 13, 8, 2); T.caja('#B07A45', -30, 16, 26, 16, 5, 6); },
  (T) => { T.caja('#A8703F', 0, 16, 0, 56, 32, 46); for (let i = 0; i < 3; i++) T.caja('#8E5B32', 0, 23 + i * 9, 0, 58, 2, 48); T.pieza(PRISMA(), '#5E3D28', 0, 59, 0, [0, 0, 0], [70, 24, 56]); T.caja('#4A2F20', -10, 16, 23, 13, 23, 3); T.caja('#FFD774', 14, 26, 23, 13, 12, 3); T.caja('#8C8C88', 17, 54, -8, 10, 28, 10); },
  (T) => { T.caja('#F7EFDF', 0, 16, 0, 60, 44, 48); T.pieza(PRISMA(), '#D9654A', 0, 73, 0, [0, 0, 0], [74, 28, 58]); T.caja('#2F6B57', 0, 16, 24, 14, 25, 3); for (const x of [-20, 20]) { T.caja('#2F5F73', x, 36, 24, 12, 14, 3); T.caja('#2F5F73', x, 18, 24, 12, 11, 3); } hoja(T, 39, 32, 16, 0.6); },
  (T) => { for (let i = 0; i < 4; i++) { T.caja(i % 2 ? '#F4EBDA' : '#E8A65B', 0, 16 + i * 23, 0, 52 - i * 3, 21, 46 - i * 3); T.caja('#FFFFFF', 0, 37 + i * 23, 0, 56 - i * 3, 2, 50 - i * 3); for (const x of [-15, 0, 15]) T.caja('#2F5F73', x, 21 + i * 23, 23 - i * 1.5, 8, 12, 3); } T.tubo('#8C8C88', 8, 108, 0, 2, 18); },
  (T) => { T.bola('#B9B4A6', 0, 18, 0, 34, 0.35); for (let i = 0; i < 5; i++) T.pieza(new THREE.CylinderGeometry(18 - i * 1.7, 19.7 - i * 1.7, 18, 16), i % 2 ? '#FFFFFF' : '#D9452F', 0, 33 + i * 18, 0); T.pieza(new THREE.CylinderGeometry(9, 9, 13, 12), '#FFD774', 0, 121, 0); T.cono('#33586B', 0, 127, 0, 14, 14); },
  (T) => { T.pieza(new THREE.CylinderGeometry(19, 28, 62, 14), '#FBF6EA', 0, 47, 0); T.cono('#B4503C', 0, 78, 0, 24, 24); T.caja('#7A4A34', 0, 16, 25, 13, 22, 6); for (let i = 0; i < 4; i++) { const a = 0.5 + (i * Math.PI) / 2; T.pieza(new THREE.BoxGeometry(9, 42, 2), '#E9D08A', 22 * Math.cos(a), 78 + 22 * Math.sin(a), 27, [0, 0, a - Math.PI / 2]); } T.bola('#7A4A34', 0, 78, 27, 5); },
  (T) => { const p = '#D9D3C2'; T.caja(p, 0, 16, -4, 60, 48, 48); for (const x of [-32, 32]) for (const z of [-26, 18]) { T.pieza(new THREE.CylinderGeometry(12, 12, 66, 12), '#E9E4D6', x, 49, z); T.cono('#33586B', x, 82, z, 16, 28); } for (let i = 0; i < 4; i++) T.caja(p, -21 + i * 14, 64, 17, 8, 8, 6); T.caja('#5B3A26', 0, 16, 20, 19, 29, 4); T.tubo('#8A6242', 0, 64, -8, 1.6, 48); T.caja('#D9452F', 13, 98, -8, 24, 14, 2); },
  (T) => { T.pieza(new THREE.CylinderGeometry(17, 21, 70, 16), '#FFFFFF', 0, 62, 0); T.pieza(new THREE.ConeGeometry(17, 32, 16), '#D9452F', 0, 113, 0); T.bola('#7FD0E0', 0, 78, 15, 8); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52; T.caja('#D9452F', 24 * Math.cos(a), 20, 24 * Math.sin(a), 14, 30, 6, -a); } T.cono('#F3C64C', 0, 12, 0, 13, 18); },
];
/** tejado a dos aguas de medidas 1 × 1 × 1, centrado */
function PRISMA() { const s = new THREE.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(0.5, -0.5); s.lineTo(0, 0.5); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; }
function losa() { const s = new THREE.Shape(), a = 38, q = 12; s.moveTo(-a, -a - q); s.lineTo(a, -a - q); s.quadraticCurveTo(a + q, -a - q, a + q, -a); s.lineTo(a + q, a); s.quadraticCurveTo(a + q, a + q, a, a + q); s.lineTo(-a, a + q); s.quadraticCurveTo(-a - q, a + q, -a - q, a); s.lineTo(-a - q, -a); s.quadraticCurveTo(-a - q, -a - q, -a, -a - q); const g = new THREE.ExtrudeGeometry(s, { depth: 16, bevelEnabled: false, curveSegments: 5 }); g.rotateX(-Math.PI / 2); return g; }

/** dos geometrías de colores, en una */
function une(a: THREE.BufferGeometry, b: THREE.BufferGeometry) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const p = a.getAttribute(k).array, q = b.getAttribute(k).array, r = new Float32Array(p.length + q.length); r.set(p); r.set(q, p.length); g.setAttribute(k, new THREE.BufferAttribute(r, 3)); } g.computeVertexNormals(); return g; }

type Pieza = { v: number; i: number; j: number; ai: number; aj: number; m: THREE.Mesh; nace: number; bota: number };

export function isla(o: Opciones<FinIsla>): Partida {
  const E = escena(o.sitio, 30);
  if (!E) { o.sitio.textContent = 'Este móvil no puede abrir el juego.'; return { parar: () => { o.sitio.textContent = ''; } }; }
  const L = lienzo(o.sitio, 400), { x, c } = L, { r, s: mundo, c: cam } = E, az = azarDe(o.semilla ^ 0x15a), m = COLORES();
  const marcas = [...o.marcas].sort((a, b) => a.puntos - b.puntos), X = (i: number) => (i - (N - 1) / 2) * C;
  curvar(0, 0, 0); r.setClearColor(0, 0); r.domElement.style.background = 'linear-gradient(#BFE6E6, #4FA9B8 38%, #2F8A9E)';
  const sol = new THREE.DirectionalLight('#FFF6E0', 2.1); sol.position.set(-0.55, 1, 0.55); mundo.add(new THREE.HemisphereLight('#FFFFFF', '#8FA39A', 1.8), sol);
  E.alMedir(() => { const e = 1.14, d = 575 / (2 * Math.tan((cam.fov * Math.PI) / 360) * Math.min(cam.aspect, 0.64)); cam.position.set(0, d * Math.sin(e), d * Math.cos(e) - 10); cam.lookAt(0, 0, -10); });

  // la isla
  const T = new Taller(), W = N * C + 26;
  const orilla = (q: number, y: number, h: number, col: string) => T.pieza(new THREE.CylinderGeometry(q, q * 1.03, h, 40), col, 0, y, 0, [0, 0, 0], [1, 1, 1.12]);
  orilla(400, -62, 8, '#8FD3D6'); orilla(366, -52, 24, '#F3E2B4'); orilla(334, -36, 26, '#8CC47C');
  T.caja('#B07A45', 0, -23, 0, W + 14, 20, W + 14); T.caja('#8E5F35', 0, -5, 0, W, 4, W);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) T.pieza(losa(), '#A87645', X(i), -14, X(j));
  for (const [q, w, e] of [[-276, -120, 1], [-262, 150, 1.2], [272, -60, 1.15], [262, 190, 0.9], [-292, 20, 0.8], [286, 70, 0.8], [-130, -296, 1.1], [150, -300, 1], [60, -306, 0.8]]) hoja(T, q, w, -24, e);
  T.caja('#F7EFDF', -230, -24, -232, 46, 34, 40); T.pieza(PRISMA(), '#D9654A', -230, 21, -232, [0, 0, 0], [58, 24, 50]);
  mundo.add(new THREE.Mesh(T.fin(), m));
  // tu personaje, en la orilla de abajo, animando
  const yo = new Recorte(tira(o.yo.personaje, [poseDe('espera', 0.3), poseDe('celebra', 0.3), poseDe('saluda', 0.35), { ...poseDe('espera', 0.3), boca: 4, cejas: 1.4 }], 130, L.esc * 0.9, 0.5), r); yo.malla.position.set(190, -22, -258); yo.malla.rotation.x = -0.75; mundo.add(yo.malla);

  const formas = CREA.map((f, i) => { const Q = new Taller(); Q.pieza(losa(), BASES[i], 0, 0, 0); const A = new Taller(); f(A); const g = A.fin(); g.computeBoundingBox(); const e = 1.18, y = Math.min(1.18, 96 / (g.boundingBox!.max.y - 16)); g.translate(0, -16, 0); g.scale(e, y, e); g.translate(0, 16, -9); return une(Q.fin(), g); });
  let piezas: Pieza[] = [], van: Pieza[] = [], puntos = 0, visto = 0, k = 0, t = 1, reloj = 0, fin = 0, movidas = 0, cola: Lado | null = null, bota = 0, contento = 0, dicho = '', dichoT = 0, mayor = 0;
  const pon = (v: number, i: number, j: number): Pieza => { const z = new THREE.Mesh(formas[v], m); mundo.add(z); const p = { v, i, j, ai: i, aj: j, m: z, nace: reloj, bota: -9 }; piezas.push(p); return p; };
  const en = (i: number, j: number) => piezas.find((p) => p.i === i && p.j === j);
  const sale = () => { const h: [number, number][] = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!en(i, j)) h.push([i, j]); const a = az(), b = az(); if (h.length) pon(b < 0.9 ? 0 : 1, ...h[Math.floor(a * h.length)]); };
  sale(); sale();
  const hay = () => piezas.length < N * N || piezas.some((p) => [en(p.i + 1, p.j), en(p.i, p.j + 1)].some((q) => q && q.v === p.v));
  const mueve = (l: Lado) => {
    if (fin) return; if (t < 1) { cola = l; return; }
    const [a, b] = { izq: [-1, 0], der: [1, 0], arr: [0, -1], aba: [0, 1] }[l], orden = [...piezas].sort((p, q) => (q.i - p.i) * a + (q.j - p.j) * b), hechas = new Set<Pieza>(); let algo = false, gana = 0;
    for (const p of piezas) { p.ai = p.i; p.aj = p.j; }
    for (const p of orden) {
      let i = p.i, j = p.j; while (i + a >= 0 && i + a < N && j + b >= 0 && j + b < N && !en(i + a, j + b)) { i += a; j += b; }
      const q = en(i + a, j + b);
      if (q && q.v === p.v && !hechas.has(q) && q.v < CREA.length - 1) { p.i = q.i; p.j = q.j; piezas = piezas.filter((z) => z !== p); van.push(p); q.v++; hechas.add(q); q.bota = 0; gana += 2 ** (q.v + 1); algo = true; mayor = Math.max(mayor, q.v); } else if (i !== p.i || j !== p.j) { p.i = i; p.j = j; algo = true; }
    }
    if (!algo) return;
    movidas++; puntos += gana; t = 0; o.audio.golpe(700, 0.07, 0.2);
    if (gana) { bota = 1; for (const q of hechas) o.audio.nota(55 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 28][q.v], 0.42); }
    if (mayor > visto) { visto = mayor; if (mayor > 2) { dicho = `¡${COSAS[mayor]}!`; dichoT = 1.5; contento = 1.3; } }
    while (k < marcas.length && puntos > marcas[k].puntos) { const q = marcas[k++]; o.onSuperar?.(q.jugador); }
    sale(); piezas.at(-1)!.nace = reloj + 0.1;
  };
  const quita = deslizar(c, o.audio, mueve);
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Terminar';
  b.style.cssText = `position:absolute;left:50%;transform:translateX(-50%);bottom:max(20px,env(safe-area-inset-bottom));min-height:46px;padding:0 26px;border-radius:23px;background:rgba(255,255,255,.92);color:${TINTA};font:600 15px ${LETRA};z-index:2;white-space:nowrap`;
  // pide confirmarlo con un segundo toque: no hay vuelta atrás
  let seguro = 0; b.onclick = () => { if (fin) return; if (reloj - seguro < 3 && seguro) { fin = reloj; b.hidden = true; } else { seguro = reloj || 0.01; b.textContent = '¿Seguro? Toca otra vez'; } }; o.sitio.append(b);

  const para = bucle((dt, real) => {
    reloj += dt; if (real) E.vigila(real); t = Math.min(1, t + dt / 0.13); bota = Math.max(0, bota - dt * 5); contento = Math.max(0, contento - dt); dichoT = Math.max(0, dichoT - dt);
    if (seguro && reloj - seguro > 3) { seguro = 0; b.textContent = 'Terminar'; }
    const u = 1 - (1 - t) ** 3;
    if (t >= 1) { for (const p of van) mundo.remove(p.m); van = []; for (const p of piezas) { p.ai = p.i; p.aj = p.j; p.m.geometry = formas[p.v]; } if (cola) { const l = cola; cola = null; mueve(l); } else if (!fin && !hay()) { fin = reloj; b.hidden = true; o.audio.tono(330, 110, 0.6, 0.14); } }
    for (const p of [...piezas, ...van]) {
      p.m.position.set(X(p.ai) + (X(p.i) - X(p.ai)) * u, 0, X(p.aj) + (X(p.j) - X(p.aj)) * u);
      if (p.bota >= 0 && t >= 1) p.bota += dt; const q = p.bota >= 0 && p.bota < 0.22 ? Math.sin((p.bota / 0.22) * Math.PI) : 0, z = Math.max(0.001, Math.min(1, (reloj - p.nace) / 0.16)), e = z * (1 + 0.14 * q); p.m.visible = reloj >= p.nace; p.m.scale.set(e, z * (1 + 0.3 * q), e);
    }
    yo.dibujo(fin ? 3 : contento ? 1 : !movidas ? 2 : 0); yo.malla.position.y = -22 + (contento ? 12 * Math.abs(Math.sin(reloj * 9)) : 0);
    r.render(mundo, cam);

    x.setTransform(L.esc, 0, 0, L.esc, 0, 0); x.clearRect(0, 0, 400, L.alto); x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const p of piezas) { if (!p.m.visible || (p.nace && reloj - p.nace < 0.1)) continue; const [a, w] = enPantalla(cam, p.m.position.x + 27, 16, p.m.position.z + 35), s = String(2 ** (p.v + 1)), claro = p.v === 11 || p.v === 9 || p.v === 7; x.font = `800 ${s.length > 3 ? 13 : 15}px ${LETRA}`; x.fillStyle = claro ? '#FFFFFF' : TINTA; x.textAlign = 'right'; x.fillText(s, a * 400 + 10, w * L.alto); }
    x.fillStyle = TINTA; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 ${46 + 6 * bota}px ${LETRA}`; x.fillText(String(puntos), 200, 96); x.font = `600 14px ${LETRA}`; x.fillText(marcas[k] ? `${marcas[k].jugador.nombre} lleva ${marcas[k].puntos}` : '¡Vas en cabeza!', 200, 118);
    if (dichoT) { x.globalAlpha = Math.min(1, dichoT * 3); pastilla(x, dicho, 200, L.alto - 104, '#F3C64C', TINTA, 19); x.globalAlpha = 1; }
    else if (movidas < 3 && !fin) { pastilla(x, 'Desliza: dos iguales se juntan', 200, L.alto - 104, '#FFFFFF', TINTA, 15); }
    if (fin && !seguro) pastilla(x, 'Ya no cabe nada más', 200, L.alto - 60, TINTA, '#FFFFFF', 16);
    if (fin && reloj - fin > (seguro ? 0.3 : 1.6)) { para(); o.onFin({ puntos, mayor: COSAS[mayor] }); }
  });
  if ((window as { __juntiPruebas?: boolean }).__juntiPruebas) (window as unknown as Record<string, unknown>).__isla = { est: () => ({ puntos, t, fin, mapa: piezas.map((p) => [p.i, p.j, p.v]) }), mueve, llena: () => { piezas.forEach((p) => mundo.remove(p.m)); piezas = []; for (let i = 0; i < 12; i++) pon(i, i % 4, Math.floor(i / 4)); } };
  let quitado = false;
  return { parar: () => { if (quitado) return; quitado = true; para(); quita(); b.remove(); yo.quitar(); formas.forEach((g) => g.dispose()); E.quitar(); L.quitar(); } };
}
