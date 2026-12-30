// La torre: cada piso llega deslizándose y con un toque lo sueltas. Lo que
// sobresale se cae, así que el siguiente es más estrecho; si lo clavas, no
// pierdes nada, y con tres seguidos recuperas sitio. Tu personaje sube al lado
// en globo y los demás esperan en una nube, a la altura a la que llegaron.

import * as THREE from 'three';

import { poseDe } from '@/personaje/marioneta';
import { azarDe, bucle, LETRA, lienzo, pastilla, tira, TINTA, type Opciones, type Partida } from './comun';
import { COLORES, curvar, enPantalla, escena, Recorte, Taller } from './tres';

export type FinTorre = { puntos: number; clavados: number };
type Piso = { x: number; z: number; w: number; d: number };
const H = 54, A0 = 190, LEJOS = 265, JUSTO = 7;
const FACHADAS = ['#F4EBDA', '#E8A65B', '#8FBFAE', '#E9D08A', '#D9775A', '#C9DCE0', '#5F9A96'], VIDRIO = '#2F5F73';
const CIELOS: [number, string, string][] = [[0, '#6DBAD3', '#E6F1E8'], [16, '#E79A55', '#FBE6B8'], [32, '#1F4D66', '#E08A4E'], [48, '#0C1D2B', '#1F4D66'], [999, '#0C1D2B', '#1F4D66']];
/** a la izquierda y hacia el fondo, vistos desde la cámara (que mira en diagonal) */
const sitio = (derecha: number, fondo: number): [number, number] => [(derecha - fondo) * Math.SQRT1_2, (-derecha - fondo) * Math.SQRT1_2];

const edificio = (T: Taller, p: Piso, color: string, luz: boolean) => {
  T.caja(color, 0, 0, 0, p.w, H - 6, p.d); T.caja('#FFFFFF', 0, H - 6, 0, p.w + 5, 6, p.d + 5);
  const v = luz ? '#FFD774' : VIDRIO, nx = Math.floor(p.w / 40), nz = Math.floor(p.d / 40);
  for (let i = 0; i < nx; i++) T.caja(v, -p.w / 2 + ((i + 0.5) * p.w) / nx, 13, p.d / 2, 16, 23, 2);
  for (let i = 0; i < nz; i++) T.caja(v, p.w / 2, 13, -p.d / 2 + ((i + 0.5) * p.d) / nz, 2, 23, 16);
  return T.fin();
};

export function torre(o: Opciones<FinTorre>): Partida {
  const E = escena(o.sitio, 30);
  if (!E) { o.sitio.textContent = 'Este móvil no puede abrir el juego.'; return { parar: () => { o.sitio.textContent = ''; } }; }
  const L = lienzo(o.sitio, 400), { x, c } = L, { r, s: mundo, c: cam } = E, az = azarDe(o.semilla ^ 0x70e3), m = COLORES();
  const marcas = [...o.marcas].sort((a, b) => a.puntos - b.puntos), tono0 = Math.floor(az() * FACHADAS.length);
  curvar(0, 0, 0); r.setClearColor(0, 0); cam.far = 24000;
  const sol = new THREE.DirectionalLight('#FFFFFF', 2.1); sol.position.set(0.35, 1, 0.9); mundo.add(new THREE.HemisphereLight('#FFFFFF', '#9FA8A0', 1.8), sol);
  let base = 2000; E.alMedir(() => { base = 610 / (2 * Math.tan((cam.fov * Math.PI) / 360) * Math.min(cam.aspect, 0.66)); });

  // la isla de abajo y las nubes del camino
  const T = new Taller();
  T.pieza(new THREE.CylinderGeometry(330, 300, 34, 28), '#7DB074', 0, -17, 0); T.pieza(new THREE.CylinderGeometry(300, 60, 210, 14), '#B98A5C', 0, -139, 0);
  for (let i = 0; i < 17; i++) { const a = (i / 17) * 6.28 + az() * 0.2, q = 215 + az() * 70, X = Math.cos(a) * q, Z = Math.sin(a) * q; if (X + Z > 270) continue; if (i % 4 === 1) { T.caja('#F4EBDA', X, 0, Z, 46, 34, 46); T.cono('#D9775A', X, 34, Z, 42, 30, 0.785); } else { T.tubo('#8A6242', X, 0, Z, 4, 22); T.cono('#3F8566', X, 16, Z, 19, 46); T.cono('#4F9A74', X, 38, Z, 14, 34); } }
  for (let i = 0; i < 26; i++) { const [X, Z] = sitio((i % 2 ? 1 : -1) * (150 + az() * 170), 380 + az() * 400), y = 260 + i * 130 + az() * 60, e = 0.7 + az() * 0.7; for (const [a, b, q] of [[-34, 0, 26], [0, 10, 36], [36, 0, 28]]) T.bola('#FFFFFF', X + a * e * 0.7, y + b * e, Z - a * e * 0.7, q * e, 0.7); }
  mundo.add(new THREE.Mesh(T.fin(), m));
  const est = new Float32Array(900); for (let i = 0; i < 300; i++) { const [X, Z] = sitio((az() - 0.5) * 1500, 1200); est.set([X, 36 * H + az() * 5200, Z], i * 3); }
  const gE = new THREE.BufferGeometry(); gE.setAttribute('position', new THREE.BufferAttribute(est, 3)); mundo.add(new THREE.Points(gE, new THREE.PointsMaterial({ color: '#FFFFFF', size: 9, transparent: true, opacity: 0.85 })));

  // tu globo
  const globo = new THREE.Group(), G = new Taller();
  for (let i = 0; i < 10; i++) G.pieza(new THREE.SphereGeometry(72, 5, 14, (i / 10) * 6.2832, 0.6283), i % 2 ? '#F4EBDA' : '#D9654A', 0, 208, 0, [0, 0, 0], [1, 1.12, 1]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) G.tubo('#8A6242', a * 25, 26, b * 17, 1.3, 122);
  G.caja('#C08A4E', 0, 0, 20, 62, 36, 5); G.caja('#A87440', 0, 0, -20, 62, 36, 5); G.caja('#A87440', -29, 0, 0, 5, 36, 36); G.caja('#A87440', 29, 0, 0, 5, 36, 36); G.caja('#E9C98F', 0, 34, 22, 66, 6, 7);
  const gl = new THREE.Mesh(G.fin(), m), yo = new Recorte(tira(o.yo.personaje, [poseDe('espera', 0.3), poseDe('celebra', 0.3), poseDe('aplaude', 0.2), { ...poseDe('espera', 0.3), boca: 4, cejas: 1.4 }], 116, L.esc * 1.4, 0.5), r); globo.add(gl, yo.malla); globo.rotation.y = Math.PI / 4; globo.scale.setScalar(1.3); mundo.add(globo);
  // los demás, cada uno en su nube
  const otros = marcas.map((q) => {
    const N = new Taller(); for (const [a, b, e] of [[-40, -12, 26], [-8, -8, 34], [32, -12, 27]]) N.bola('#FFFFFF', a, b - 12, 0, e, 0.65);
    const g = new THREE.Group(), R = new Recorte(tira(q.jugador.personaje, [poseDe('saluda', 0.35), poseDe('rie', 0.3)], 104, L.esc, 0.5), r); g.add(new THREE.Mesh(N.fin(), m), R.malla); R.malla.position.z = 8; g.rotation.y = Math.PI / 4;
    const [X, Z] = sitio(205, 330); g.position.set(X, q.puntos * H + 40, Z); mundo.add(g); return { q, g, R };
  });

  const pisos: Piso[] = [{ x: 0, z: 0, w: A0, d: A0 }], caen: { m: THREE.Mesh; vx: number; vy: number; vz: number; g: number }[] = [];
  const pon = (g: THREE.BufferGeometry, X: number, y: number, Z: number) => { const z = new THREE.Mesh(g, m); z.position.set(X, y, Z); mundo.add(z); return z; };
  const color = (i: number) => FACHADAS[(tono0 + Math.floor(i / 3)) % FACHADAS.length], luz = (i: number) => i > 24 && (i * 7) % 3 !== 0;
  pon(edificio(new Taller(), pisos[0], color(0), false), 0, 0, 0);
  let n = 0, k = 0, racha = 0, clavados = 0, fase = 0, reloj = 0, mira = 60, bota = 0, fin = 0, gesto = 0, hasta = 0, brillo = 0, cielo = '', temblor = 0;
  let ultimo = pon(new THREE.BufferGeometry(), 0, 0, 0), movil = ultimo;
  let eje: 'x' | 'z' = 'x', dir = 1;
  const vel = () => 250 + Math.min(300, n * 6.5);
  const siguiente = () => { const a = pisos[n]; eje = n % 2 ? 'z' : 'x'; dir = Math.floor(n / 2) % 2 ? -1 : 1; fase = 0; movil = pon(edificio(new Taller(), a, color(n + 1), luz(n + 1)), a.x, (n + 1) * H, a.z); };
  /** de un lado al otro, sin pararse en las puntas */
  const donde = () => { const q = (fase / LEJOS) % 4; return dir * LEJOS * (q < 2 ? q - 1 : 3 - q); };
  siguiente();
  const di = (g: number, t: number) => { gesto = g; hasta = reloj + t; };
  const suelta = () => {
    if (fin) return;
    const a = pisos[n], p = donde(), l = eje === 'x' ? a.w : a.d, q = Math.abs(p);
    if (q >= l) { caen.push({ m: movil, vx: 0, vy: 0, vz: 0, g: (eje === 'x' ? -1 : 1) * Math.sign(p) * 1.6 }); fin = reloj; di(3, 9); o.audio.tono(420, 90, 0.7, 0.16); otros.forEach((z) => z.R.dibujo(1)); return; }
    const b: Piso = { ...a };
    if (q <= JUSTO) {
      racha++; clavados++; brillo = 1; di(racha > 2 ? 1 : 2, 0.9);
      if (racha > 2) { b.w = Math.min(A0, b.w + 16); b.d = Math.min(A0, b.d + 16); }
      const e = [0, 2, 4, 7, 9][(racha - 1) % 5] + 12 * Math.min(2, Math.floor((racha - 1) / 5)); o.audio.nota(60 + e, 0.5); o.audio.nota(67 + e, 0.35);
    } else {
      racha = 0; const s = Math.sign(p), queda = l - q, T2 = new Taller();
      if (eje === 'x') { b.w = queda; b.x += p / 2; T2.caja(color(n + 1), 0, 0, 0, q, H - 3, b.d); } else { b.d = queda; b.z += p / 2; T2.caja(color(n + 1), 0, 0, 0, b.w, H - 3, q); }
      const borde = (s * (l + q)) / 2; // el centro del trozo que sobra
      caen.push({ m: pon(T2.fin(), eje === 'x' ? a.x + borde : a.x, (n + 1) * H, eje === 'z' ? a.z + borde : a.z), vx: eje === 'x' ? s * 60 : 0, vy: 0, vz: eje === 'z' ? s * 60 : 0, g: (eje === 'x' ? -1 : 1) * s * 1.9 });
      o.audio.golpe(520, 0.18, 0.5); o.audio.nota(43, 0.25);
    }
    movil.geometry.dispose(); movil.geometry = edificio(new Taller(), b, color(n + 1), luz(n + 1)); movil.position.set(b.x, (n + 1) * H, b.z); ultimo = movil;
    pisos.push(b); n++; bota = 1; temblor = 1;
    while (k < marcas.length && n > marcas[k].puntos) { o.onSuperar?.(marcas[k].jugador); otros[k].R.dibujo(1); k++; }
    siguiente();
  };
  const abajo = (e: PointerEvent) => { e.preventDefault(); o.audio.despertar(); suelta(); };
  const tecla = (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); o.audio.despertar(); suelta(); } };
  c.addEventListener('pointerdown', abajo); window.addEventListener('keydown', tecla);

  const A = new THREE.Color(), B = new THREE.Color(), D = new THREE.Vector3(Math.cos(0.5) * Math.SQRT1_2, Math.sin(0.5), Math.cos(0.5) * Math.SQRT1_2);
  const mezcla = (i: number, u: number, j: 1 | 2) => `#${A.set(CIELOS[i][j]).lerp(B.set(CIELOS[i + 1][j]), u).getHexString()}`;
  let zoom = 0;
  const cada = (dt: number, real: number) => {
    reloj += dt; if (real) E.vigila(real);
    if (!fin) { fase += vel() * dt; const p = donde(), a = pisos[n]; movil.position.set(a.x + (eje === 'x' ? p : 0), (n + 1) * H, a.z + (eje === 'z' ? p : 0)); }
    for (const q of caen) { q.vy -= 1500 * dt; q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt; if (q.m === movil ? eje === 'x' : q.vx) q.m.rotation.z += q.g * dt; else q.m.rotation.x += q.g * dt; }
    while (caen.length && caen[0].m.position.y < (n - 40) * H - 900) { const q = caen.shift()!; mundo.remove(q.m); q.m.geometry.dispose(); }
    temblor = Math.max(0, temblor - dt * 6); brillo = Math.max(0, brillo - dt * 1.9); bota = Math.max(0, bota - dt * 5);
    ultimo.scale.y = 1 - 0.09 * Math.sin(Math.PI * temblor);
    // al acabar, la cámara se aleja y enseña la torre entera
    zoom += ((fin ? 1 : 0) - zoom) * Math.min(1, dt * 2.4);
    const alto = n * H, entera = Math.max(base, (alto + 700) * 1.25), dist = base + (Math.min(16000, entera) - base) * zoom, quiere = (alto + 25) * (1 - zoom) + alto * 0.5 * zoom;
    mira += (quiere - mira) * Math.min(1, dt * 5); cam.position.copy(D).multiplyScalar(dist); cam.position.y += mira; cam.lookAt(0, mira, 0);
    const [X, Z] = sitio(-158, 330); globo.position.set(X, mira + 20 + 9 * Math.sin(reloj * 1.3), Z); globo.rotation.z = 0.03 * Math.sin(reloj * 0.9);
    if (reloj > hasta && !fin) gesto = 0; yo.dibujo(gesto); yo.malla.position.y = 4 + (gesto === 1 ? 9 * Math.abs(Math.sin(reloj * 9)) : 0);
    for (const z of otros) z.g.position.y = z.q.puntos * H + 40 + 5 * Math.sin(reloj * 1.1 + z.q.puntos);
    const h = Math.max(0, mira / H), i = CIELOS.findIndex((_, j) => h < CIELOS[j + 1][0]), u = Math.min(1, (h - CIELOS[i][0]) / (CIELOS[i + 1][0] - CIELOS[i][0])), f = `linear-gradient(${mezcla(i, u, 1)}, ${mezcla(i, u, 2)})`;
    if (f !== cielo) { cielo = f; r.domElement.style.background = f; }
    r.render(mundo, cam);

    x.setTransform(L.esc, 0, 0, L.esc, 0, 0); x.clearRect(0, 0, 400, L.alto);
    const P = (a: number, b: number, z: number) => { const [q, w] = enPantalla(cam, a, b, z); return [q * 400, w * L.alto]; };
    if (brillo && n) { const a = pisos[n], y = n * H + 1, e = 1 + (1 - brillo) * 0.35; x.globalAlpha = brillo; x.strokeStyle = '#FFFFFF'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); for (const [q, w] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const [X2, Y2] = P(a.x + (q * a.w * e) / 2, y, a.z + (w * a.d * e) / 2); x.lineTo(X2, Y2); } x.closePath(); x.stroke(); x.globalAlpha = 1; }
    for (const z of otros) { const [a, b] = P(z.g.position.x, z.g.position.y - 46, z.g.position.z); if (b > 150 && b < L.alto + 20) pastilla(x, `${z.q.jugador.nombre} · ${z.q.puntos}`, Math.min(a, 340), b, '#FFFFFF', TINTA, 13); }
    const noche = h > 24; x.fillStyle = noche ? '#FFFFFF' : TINTA; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 ${56 + 8 * bota}px ${LETRA}`; x.fillText(String(n), 200, 122); x.font = `600 14px ${LETRA}`; x.fillText(n === 1 ? 'piso' : 'pisos', 200, 144);
    if (racha > 1 && !fin) pastilla(x, `${racha} clavados seguidos`, 200, L.alto - 74, '#F3C64C', TINTA, 15);
    if (!n && !fin) { x.fillStyle = TINTA; x.font = `800 25px ${LETRA}`; x.fillText('Toca para soltar el piso', 200, L.alto - 92); x.font = `600 14px ${LETRA}`; x.fillText('Lo que sobresale se cae', 200, L.alto - 68); }
    if (fin && reloj - fin > 2.1) { para(); o.onFin({ puntos: n, clavados }); }
  };
  const para = bucle(cada);
  if ((window as { __juntiPruebas?: boolean }).__juntiPruebas) (window as unknown as Record<string, unknown>).__torre = { sig: () => ({ p: donde(), n, fin, l: eje === 'x' ? pisos[n].w : pisos[n].d }), suelta };
  let quitado = false;
  return { parar: () => { if (quitado) return; quitado = true; para(); window.removeEventListener('keydown', tecla); yo.quitar(); otros.forEach((z) => z.R.quitar()); E.quitar(); L.quitar(); } };
}
