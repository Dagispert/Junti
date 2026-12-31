// El hilo: el juego de Junti. La gente del grupo anda repartida por un planeta
// pequeño y tú la unes con un hilo rojo, sin levantar el dedo. Al soltar, el
// hilo tira y acaban en un abrazo, que deja una luz encendida en ese sitio.
// Cuanta más gente de una vez, más puntos; pero los aviones y las tormentas
// cortan el hilo, y no se puede cruzar consigo mismo. Si alguien echa de menos
// a otra persona y las unes directamente, el abrazo vale el doble.

import * as THREE from 'three';

import { poseDe, QUIETO, type Pose } from '@/personaje/marioneta';
import { alAzar, type Personaje } from '@/personaje/tipos';
import { azarDe, bucle, LETRA, lienzo, pastilla, tira, TINTA, type Opciones, type Partida } from './comun';
import { COLORES, curvar, escena, Taller } from './tres';

export type FinHilo = { puntos: number; abrazos: number; mayor: number; km: number };
export const DURA = 60, R = 180;
const VECINOS = 9, ROJO = '#D9362B', ALTO = 84, FINAL = 10;
/** 2 personas, 10 puntos; 3, 30; 4, 60; 5, 100… */
export const valeAbrazo = (n: number) => (n * (n - 1)) / 2 * 10;

const ANDA = (s: number): Pose => ({ ...QUIETO, giro: 0.7, boca: 2, ai: 0.8 * s, ad: -0.8 * s, pi: s > 0 ? 0.5 : 0.08, pd: s < 0 ? 0.5 : 0.08, fi: [-34 * s, 30], fd: [34 * s, 30], vaiven: 2 * s });
const ATADA: Pose = { ...poseDe('saluda', 0.35), cejas: 1 };
const ABRAZO = (s: number): Pose => ({ ...QUIETO, giro: 0.5 * s, boca: 2, ojos: 3, inclina: 7 * s, bi: [80, 34], bd: [80, 34], mi: 'palma', md: 'palma', zi: 1, zd: 1 });
const PENA: Pose = { ...QUIETO, boca: 4, ojos: 1, cejas: 1.4, bi: [16, -30], bd: [16, -30], inclina: -5 };

type Alguien = { quien: number; de: THREE.Vector3; va: THREE.Vector3; m: THREE.Mesh; nace: number; x: number; y: number; z: number; e: number; lista: boolean; pena: number; junta: Junta | null; dx: number; dy: number; mira: number };
type Junta = { gente: Alguien[]; t: number; en: THREE.Vector3; vale: number; doble: boolean; dicho: boolean };
type Avion = { t: number; dura: number; a: [number, number]; b: [number, number]; m: THREE.Group; aviso: number };
type Nube = { de: THREE.Vector3; m: THREE.Group; x: number; y: number; z: number; r: number; rayo: number; carga: number };

/** ¿Se cruzan los segmentos ab y cd? */
const cruza = (a: P2, b: P2, c: P2, d: P2) => { const g = (p: P2, q: P2, r: P2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return g(a, b, c) * g(a, b, d) < 0 && g(c, d, a) * g(c, d, b) < 0; };
const aSegmento = (p: P2, a: P2, b: P2) => { const x = b[0] - a[0], y = b[1] - a[1], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - x * u, p[1] - a[1] - y * u); };
type P2 = [number, number];

export function hilo(o: Opciones<FinHilo>): Partida {
  const E = escena(o.sitio, 26);
  if (!E) { o.sitio.textContent = 'Este móvil no puede abrir el juego.'; return { parar: () => { o.sitio.textContent = ''; } }; }
  const L = lienzo(o.sitio, 400), { x, c } = L, { r, s: mundo, c: cam } = E, az = azarDe(o.semilla ^ 0x4111), m = COLORES();
  const marcas = [...o.marcas].sort((a, b) => a.puntos - b.puntos);
  curvar(0, 0, 0); r.setClearColor(0, 0); r.domElement.style.background = 'linear-gradient(#F9E9C8, #F4C48F 62%, #EDA873)';
  const sol = new THREE.DirectionalLight('#FFF6E2', 2.2); sol.position.set(-0.6, 0.9, 0.9); mundo.add(new THREE.HemisphereLight('#FFFFFF', '#B79A86', 1.7), sol);
  // el planeta, a lo ancho y con el centro un poco por debajo de la mitad
  let D = 1000, cy = 0; const tan = Math.tan((13 * Math.PI) / 180);
  E.alMedir(() => { const a = Math.min(cam.aspect, 0.72); D = 408 / (2 * tan * a) + 60; cy = 2 * D * tan * 0.045; cam.position.set(0, cy, D); cam.lookAt(0, cy, 0); cam.updateMatrixWorld(); });
  const v = new THREE.Vector3();
  const aPantalla = (p: THREE.Vector3): P2 => { v.copy(p).project(cam); return [(v.x + 1) * 200, ((1 - v.y) / 2) * L.alto]; };
  /** un punto de la pantalla, llevado al mundo a la distancia z */
  const aMundo = (a: number, b: number, z: number, d: THREE.Vector3) => { const h = 2 * (D - z) * tan; return d.set((a / 400 - 0.5) * h * cam.aspect, cy + (0.5 - b / L.alto) * h, z); };

  // ───────── el planeta ─────────
  const globo = new THREE.Group(); globo.rotation.x = 0.3; mundo.add(globo);
  const ondas = Array.from({ length: 6 }, () => [az() * 3 - 1.5, az() * 3 - 1.5, az() * 3 - 1.5, az() * 6.28]);
  const tierra = (n: THREE.Vector3) => ondas.reduce((s, [a, b, d, f]) => s + Math.sin(2.1 * (a * n.x + b * n.y + d * n.z) + f), 0) / 3 + 0.12;
  const bola = new THREE.IcosahedronGeometry(1, 13), pos = bola.attributes.position, col = new Float32Array(pos.count * 3), q = new THREE.Color(), n1 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    n1.set(0, 0, 0); for (let k = 0; k < 3; k++) n1.add(v.fromBufferAttribute(pos, i + k)); n1.normalize(); const t = tierra(n1); q.set(t < 0 ? '#5FB0BE' : t < 0.12 ? '#F1DDA6' : t < 0.75 ? '#8CC47C' : '#74B06C'); q.offsetHSL(0, 0, (az() - 0.5) * 0.025);
    for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, i + k); const h = R * (tierra(v) > 0 ? 1.012 : 1); pos.setXYZ(i + k, v.x * h, v.y * h, v.z * h); q.toArray(col, (i + k) * 3); }
  }
  bola.setAttribute('color', new THREE.BufferAttribute(col, 3)); bola.computeVertexNormals(); globo.add(new THREE.Mesh(bola, m));
  const T = new Taller(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), arriba = new THREE.Vector3(0, 1, 0);
  const planta = (g: THREE.BufferGeometry, color: string, n: THREE.Vector3, h: number, s: [number, number, number]) => { Eu.setFromQuaternion(Q.setFromUnitVectors(arriba, n)); T.pieza(g, color, n.x * (R + h), n.y * (R + h), n.z * (R + h), [Eu.x, Eu.y, Eu.z], s); };
  const alrededor = () => { const z = az() * 2 - 1, a = az() * 6.2832, k = Math.sqrt(1 - z * z); return new THREE.Vector3(k * Math.cos(a), z, k * Math.sin(a)); };
  const CONO = new THREE.ConeGeometry(1, 1, 7), CUBO = new THREE.BoxGeometry(1, 1, 1), PICO = new THREE.ConeGeometry(1, 1, 4), VELA = new THREE.ConeGeometry(1, 1, 3);
  for (let i = 0; i < 190; i++) { const n = alrededor(), t = tierra(n); if (t < 0) { if (i % 9 === 0) { planta(CUBO, '#8E5B32', n, 2, [9, 3, 4]); planta(VELA, '#FFFFFF', n, 9, [4, 12, 4]); } continue; } if (t < 0.13) continue; if (i % 7 === 0) { planta(CUBO, '#F7EFDF', n, 5, [10, 9, 9]); planta(PICO, '#D9654A', n, 13, [9.5, 8, 9.5]); } else { const e = 0.8 + az() * 0.6; planta(CONO, '#3F8566', n, 7 * e, [5.4 * e, 12 * e, 5.4 * e]); planta(CONO, '#4F9A74', n, 12 * e, [4 * e, 9 * e, 4 * e]); } }
  globo.add(new THREE.Mesh(T.fin(), m));
  // las luces que dejan los abrazos
  const luces: { m: THREE.Mesh; t: number; e: number }[] = [], gLuz = new THREE.IcosahedronGeometry(1, 1), mLuz = new THREE.MeshBasicMaterial({ color: '#FFE27A' }), mHalo = new THREE.MeshBasicMaterial({ color: '#FFE9A0', transparent: true, opacity: 0.4, depthWrite: false });

  // ───────── la gente ─────────
  const grupo: Personaje[] = [o.yo.personaje, ...marcas.map((z) => z.jugador.personaje)], nombres = ['Tú', ...marcas.map((z) => z.jugador.nombre)], gente = [...grupo, ...Array.from({ length: VECINOS }, () => alAzar(az))];
  const plano = new THREE.PlaneGeometry(ALTO * 1.2, ALTO * 1.24); plano.translate(0, (ALTO * 1.24) / 2 - 8, 0);
  const POSES = [poseDe('espera', 0.3), ANDA(-1), ANDA(1), ATADA, ABRAZO(1), ABRAZO(-1), PENA, poseDe('celebra', 0.3)];
  const caras: HTMLCanvasElement[] = [];
  const trajes = gente.map((p) => { const t = tira(p, POSES, ALTO, L.esc * 1.15, 0.5); caras.push(t.img[0]); return t.img.map((img) => { const z = new THREE.CanvasTexture(img); z.colorSpace = THREE.SRGBColorSpace; z.generateMipmaps = false; z.minFilter = THREE.LinearFilter; r.initTexture(z); return new THREE.MeshBasicMaterial({ map: z, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); }); });
  const todos: Alguien[] = [], w = new THREE.Vector3(), inv = new THREE.Quaternion();
  /** Un sitio de los que se ven, lo más lejos posible de los demás. */
  const hueco = (delante: boolean) => { let mejor = alrededor(), lejos = -1; inv.copy(globo.quaternion).invert(); for (let i = 0; i < 14; i++) { const n = alrededor(); if (delante) { n.set(n.x * 0.86, n.y * 0.8 - 0.06, 0.35 + Math.abs(n.z)).normalize().applyQuaternion(inv); } const d = todos.reduce((s, a) => (a.junta ? s : Math.min(s, a.de.distanceTo(n))), 9); if (d > lejos) { lejos = d; mejor = n; } } return mejor; };
  let reloj = 0;
  const llega = (quien: number, delante = true, espera = 0) => { const z = new THREE.Mesh(plano, trajes[quien][0]); mundo.add(z); const de = hueco(delante), va = alrededor().cross(de).normalize(); todos.push({ quien, de, va, m: z, nace: reloj + espera, x: 0, y: 0, z: 0, e: 0, lista: false, pena: 0, junta: null, dx: 0, dy: 0, mira: 1 }); };
  /** alguien de paso que no esté ya en el planeta */
  const vecino = () => { const l = Array.from({ length: VECINOS }, (_, i) => grupo.length + i).filter((i) => !todos.some((a) => a.quien === i)); return l[Math.floor(az() * l.length)] ?? grupo.length + Math.floor(az() * VECINOS); };
  grupo.forEach((_, i) => llega(i, i < 3 || i % 2 === 0)); for (let i = 0; i < 4; i++) llega(grupo.length + i, i % 2 === 0);

  // ───────── aviones y tormentas ─────────
  const aparte = m.clone(); aparte.transparent = true; aparte.onBeforeCompile = () => {}; aparte.customProgramCacheKey = () => 'aparte';
  const gAvion = (() => { const A = new Taller(); A.pieza(new THREE.CapsuleGeometry(6, 30, 4, 10), '#FFFFFF', 0, 0, 0, [0, 0, Math.PI / 2]); A.caja('#2F7FA0', 1, -1, 0, 11, 2.4, 52); A.caja('#2F7FA0', -18, 0, 0, 7, 2, 20); A.caja('#D9654A', -19, 0, 0, 7, 14, 2.4); for (let i = 0; i < 4; i++) A.caja('#2F5F73', -8 + i * 6, 0.5, 5.4, 3, 3, 1.4); return A.fin(); })();
  const gNube = (() => { const A = new Taller(); for (const [a, b, e] of [[-24, -4, 17], [0, 4, 23], [24, -3, 18], [8, -8, 17], [-9, -8, 16]]) A.bola('#5C6C78', a, b, 0, e, 0.8); return A.fin(); })();
  const aviones: Avion[] = [], nubes: Nube[] = []; let otroAvion = 7;
  const saleAvion = () => { const l = az() < 0.5 ? -1 : 1, h = L.alto * 0.545, a: P2 = [200 - l * 250, h + (az() - 0.5) * 300], b: P2 = [200 + l * 250, h + (az() - 0.5) * 300], g = new THREE.Group(), z = new THREE.Mesh(gAvion, aparte); z.renderOrder = 900; z.rotation.x = 0.75; g.add(z); mundo.add(g); aviones.push({ t: 0, dura: 3.3 - Math.min(1.3, reloj * 0.024), a, b, m: g, aviso: 1.1 }); };
  const saleNube = () => { const g = new THREE.Group(), z = new THREE.Mesh(gNube, aparte); z.renderOrder = 800; g.add(z); mundo.add(g); nubes.push({ de: hueco(true), m: g, x: 0, y: 0, z: 0, r: 40, rayo: 0, carga: 0 }); };

  // ───────── el hilo ─────────
  let empezado = false, fin = 0, giro = 0, puntos = 0, abrazos = 0, mayor = 0, km = 0, k = 0, bota = 0, dedo: number | null = null, punta: P2 = [0, 0], atadas: Alguien[] = [], ruedo = 0, sigue = 0, ultimo = 0;
  const restos: { a: P2; b: P2; t: number }[] = [], juntas: Junta[] = [], motas: { x: number; y: number; vx: number; vy: number; t: number; f: number }[] = [], letras: { s: string; x: number; y: number; t: number; g: number }[] = [];
  let anora: { quien: number; por: number } | null = null, otraAnora = 4, avisado = '', avisoT = 0;
  let mal = false;
  const di = (s: string, t = 1.3, malo = false) => { avisado = s; avisoT = t; mal = malo; };
  const mano = (a: Alguien): P2 => [a.x, a.y - 36 * a.e];
  const cerca = (p: P2) => { let b: Alguien | null = null, d = dedo === null ? 44 : 30; for (const a of todos) { if (!a.lista || a.junta) continue; const q = Math.hypot(p[0] - a.x, p[1] - Math.max(a.y - 66 * a.e, Math.min(a.y - 10, p[1]))); if (q < d) { d = q; b = a; } } return b; };
  const ata = (a: Alguien) => {
    const i = atadas.indexOf(a); if (i >= 0) { if (i === atadas.length - 2) { atadas.pop(); o.audio.nota(52, 0.2); } return; }
    if (atadas.length > 2) { const p = mano(atadas.at(-1)!), s = mano(a); for (let j = 0; j < atadas.length - 2; j++) if (cruza(p, s, mano(atadas[j]), mano(atadas[j + 1]))) { if (reloj - ultimo > 0.8) { ultimo = reloj; di('El hilo no se puede cruzar', 1, true); o.audio.golpe(300, 0.1, 0.3); } return; } }
    atadas.push(a); a.pena = 0; o.audio.nota([60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84][Math.min(10, atadas.length - 1)], 0.4); try { navigator.vibrate?.(8); } catch { /* */ }
  };
  const corta = (p: P2) => {
    for (let i = 0; i < atadas.length; i++) { const a = mano(atadas[i]), b = i + 1 < atadas.length ? mano(atadas[i + 1]) : punta; restos.push({ a, b, t: 0 }); atadas[i].pena = 0.9; }
    atadas = []; dedo = null; ruedo = 0; o.audio.tono(900, 160, 0.22, 0.2, 'sawtooth'); o.audio.golpe(1400, 0.14, 0.4); di('¡Se ha cortado!', 1.3, true); for (let i = 0; i < 7; i++) motas.push({ x: p[0], y: p[1], vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 200, t: 0, f: 1 });
  };
  const suelta = () => {
    dedo = null; const g = atadas; atadas = []; if (g.length < 2 || fin) return;
    let largo = 0; for (let i = 1; i < g.length; i++) { const a = mano(g[i - 1]), b = mano(g[i]); largo += Math.hypot(a[0] - b[0], a[1] - b[1]); } km += Math.round(largo / 30);
    const doble = !!anora && g.some((a, i) => i > 0 && ((a.quien === anora!.quien && g[i - 1].quien === anora!.por) || (a.quien === anora!.por && g[i - 1].quien === anora!.quien)));
    const en = new THREE.Vector3(); g.forEach((a) => en.add(a.de)); en.normalize(); const queda = DURA - reloj;
    const j: Junta = { gente: g, t: 0, en, vale: valeAbrazo(g.length) * (doble ? 2 : 1) * (queda < FINAL ? 2 : 1), doble, dicho: false }; juntas.push(j);
    // en el abrazo se colocan apretados, en una o dos filas
    const fila = Math.ceil(g.length / (g.length > 5 ? 2 : 1)); g.forEach((a, i) => { a.junta = j; const f = Math.floor(i / fila), nf = Math.min(fila, g.length - f * fila); a.dx = ((i % fila) - (nf - 1) / 2) * 25 + (f ? 6 : 0); a.dy = f * -15; a.mira = a.dx <= 0 ? 1 : -1; });
    if (doble) { anora = null; otraAnora = reloj + 5; } o.audio.tono(240, 620, 0.26, 0.12);
  };
  const llegan = (j: Junta) => {
    j.dicho = true; const n = j.gente.length, [a, b] = [j.gente[0].x - j.gente[0].dx, j.gente[0].y]; puntos += j.vale; abrazos++; mayor = Math.max(mayor, n); bota = 1; ruedo = 1;
    [0, 4, 7, 12, 16, 19, 24].slice(0, Math.min(7, n + 1)).forEach((q, i) => setTimeout(() => { if (vivo) o.audio.nota(55 + q, 0.36); }, i * 42)); o.audio.golpe(260, 0.2, 0.45);
    for (let i = 0; i < 6 + n * 3; i++) motas.push({ x: a, y: b - 40, vx: (Math.random() - 0.5) * (170 + n * 34), vy: -90 - Math.random() * (150 + n * 22), t: 0, f: i % 3 ? 0 : 2 });
    letras.push({ s: `+${j.vale}`, x: a, y: b - 96, t: 0, g: 24 + Math.min(20, n * 3) }); if (j.doble) di('¡Se echaban de menos! Vale doble', 1.7); else if (n >= 5) di(n >= 8 ? '¡Abrazo gigante!' : n > 6 ? '¡Menudo abrazo!' : '¡Abrazo de grupo!');
    const z = new THREE.Mesh(gLuz, mLuz), h = new THREE.Mesh(gLuz, mHalo), e = 2.6 + n * 0.75; z.position.copy(j.en).multiplyScalar(R * 1.03); h.scale.setScalar(2.1); z.add(h); globo.add(z); luces.push({ m: z, t: 0, e });
    while (k < marcas.length && puntos > marcas[k].puntos) { const q = marcas[k++]; o.onSuperar?.(q.jugador); }
  };

  const aqui = (e: { clientX: number; clientY: number }): P2 => { const b = c.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 400, ((e.clientY - b.top) / b.height) * L.alto]; };
  const abajo = (e: PointerEvent) => { e.preventDefault(); o.audio.despertar(); if (dedo !== null || fin) return; punta = aqui(e); const a = cerca(punta); dedo = e.pointerId; if (a) { empezado = true; ata(a); } };
  const lleva = (p: P2) => {
    if (dedo === null || fin) return; const a = punta, n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / 12));
    // aunque el dedo vaya deprisa, no se salta a nadie por el camino
    for (let i = 1; i <= n && dedo !== null; i++) { punta = [a[0] + ((p[0] - a[0]) * i) / n, a[1] + ((p[1] - a[1]) * i) / n]; const z = cerca(punta); if (z && z !== atadas.at(-1)) { empezado = true; ata(z); } }
  };
  // (el número del dedo puede ser negativo en el iPhone: solo se compara, nunca se mira su signo)
  const mueve = (e: PointerEvent) => { if (e.pointerId === dedo) lleva(aqui(e)); };
  const sube = (e: PointerEvent) => { if (e.pointerId === dedo && !(e.type === 'pointercancel' && e.pointerType === 'touch')) suelta(); };
  // y por si el móvil deja de mandar los «pointer» a medio arrastre, también se escuchan los toques de siempre
  const toque = (e: TouchEvent) => { e.preventDefault(); const t = e.targetTouches[0]; if (t) lleva(aqui(t)); }, quita = (e: TouchEvent) => { if (!e.targetTouches.length && dedo !== null) suelta(); };
  c.addEventListener('touchmove', toque, { passive: false }); c.addEventListener('touchend', quita); c.addEventListener('touchcancel', quita);
  c.addEventListener('pointerdown', abajo); window.addEventListener('pointermove', mueve); window.addEventListener('pointerup', sube); window.addEventListener('pointercancel', sube);

  const corazon = (cx: number, cyy: number, e: number, color: string) => { x.fillStyle = color; x.beginPath(); x.moveTo(cx, cyy + e); x.bezierCurveTo(cx - e * 1.5, cyy - e * 0.1, cx - e * 0.75, cyy - e * 1.25, cx, cyy - e * 0.4); x.bezierCurveTo(cx + e * 0.75, cyy - e * 1.25, cx + e * 1.5, cyy - e * 0.1, cx, cyy + e); x.fill(); };
  /** El hilo entre dos manos: con su borde blanco y un temblor de cuerda. */
  const cuerda = (ps: P2[], alfa = 1) => {
    x.globalAlpha = alfa; x.lineCap = x.lineJoin = 'round';
    for (const [an, co] of [[9, '#FFFFFF'], [5, ROJO]] as const) { x.strokeStyle = co; x.lineWidth = an; x.beginPath(); ps.forEach((p, i) => { if (!i) return x.moveTo(...p); const a = ps[i - 1], d = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, s = Math.sin(reloj * 13 + i * 2) * Math.min(7, d * 0.05); x.quadraticCurveTo((a[0] + p[0]) / 2 - ((p[1] - a[1]) / d) * s, (a[1] + p[1]) / 2 + ((p[0] - a[0]) / d) * s + d * 0.04, ...p); }); x.stroke(); }
    x.globalAlpha = 1;
  };
  let vivo = true, tic = 99;
  const tmp = new THREE.Vector3(), eje = new THREE.Vector3();

  const para = bucle((dt, real) => {
    if (real) E.vigila(real); const corre = empezado && !fin; if (corre) reloj += dt; else if (!empezado) sigue += dt; const vista = reloj + sigue;
    const queda = Math.max(0, DURA - reloj), final = corre && queda < FINAL;
    if (corre && queda <= 0) { suelta(); atadas = []; fin = 0.001; o.audio.bien(); } if (fin) fin += dt;
    if (final && Math.ceil(queda) < tic) { if (tic === 99) di('¡Últimos segundos! Todo vale doble', 2); tic = Math.ceil(queda); o.audio.tono(tic < 4 ? 880 : 660, tic < 4 ? 880 : 660, 0.07, 0.08, 'square'); }
    bota = Math.max(0, bota - dt * 4); avisoT = Math.max(0, avisoT - dt); ruedo = Math.max(0, ruedo - dt * 2.4);
    // el planeta gira solo, y casi se para mientras tiras del hilo
    giro += dt * (atadas.length ? 0.03 : fin ? 0.5 : 0.13); globo.rotation.y = giro; const la = 1 + 0.035 * Math.sin(ruedo * Math.PI * 2) * ruedo; globo.scale.set(la, 2 - la, la); globo.updateMatrixWorld();
    for (const l of luces) { l.t += dt; l.m.scale.setScalar(l.e * Math.min(1, l.t * 4) * (1 + 0.1 * Math.sin(l.t * 3))); }

    // la gente
    const paso = Math.floor(vista * 5) % 2;
    for (const a of todos) {
      const g = a.junta; a.pena = Math.max(0, a.pena - dt);
      if (!g && !atadas.includes(a) && !a.pena && !fin) { eje.crossVectors(a.de, a.va).normalize(); const an = dt * (0.055 + Math.min(0.05, reloj * 0.0008)); a.de.applyAxisAngle(eje, an); a.va.applyAxisAngle(eje, an).applyAxisAngle(a.de, dt * 0.35 * Math.sin(vista * 0.7 + a.quien * 2)); for (const b of todos) if (b !== a && !b.junta) { const d = a.de.distanceTo(b.de); if (d < 0.42) a.de.addScaledVector(tmp.subVectors(a.de, b.de), ((0.42 - d) * dt * 1.4) / (d || 1)).normalize(); } a.va.addScaledVector(a.de, -a.va.dot(a.de)).normalize(); }
      w.copy(a.de).multiplyScalar(R * 1.012); globo.localToWorld(w); let z = w.z / R; const cae = Math.min(1, Math.max(0, (vista - a.nace) / 0.55)); let y3 = (1 - cae) ** 2 * 260, e = Math.max(0, Math.min(1, z * 5 + 0.1)) * (0.8 + 0.25 * z), dib = a.pena ? 6 : atadas.includes(a) ? 3 : a.va.lengthSq() && !fin && (a.quien + Math.floor(vista * 0.4)) % 4 ? 1 + paso : 0;
      if (cae >= 1 && cae < 1.01 && vista - a.nace < 0.7) e *= 1 + 0.12 * Math.sin(((vista - a.nace - 0.55) / 0.15) * Math.PI);
      let ox = 0, oy = 0;
      if (g) { const u = Math.min(1, g.t / 0.26) ** 2; tmp.copy(g.en).multiplyScalar(R * 1.012); globo.localToWorld(tmp); w.lerp(tmp, u); z = 1; e = 1.02; ox = a.dx * u; oy = a.dy * u; dib = u < 1 ? 3 : g.t < 1.15 ? (a.mira > 0 ? 4 : 5) : 7; if (g.t > 1.15) { const q = g.t - 1.15; y3 = 420 * q * q + 60 * q; e *= Math.max(0, 1 - q * 1.7); } else if (u >= 1) y3 = 5 * Math.abs(Math.sin(g.t * 8)); }
      else { tmp.copy(a.va).applyQuaternion(globo.quaternion); a.mira = Math.abs(tmp.x) > 0.15 ? Math.sign(tmp.x) : a.mira; }
      a.m.position.set(w.x + ox, w.y + y3 + oy, w.z); a.m.rotation.z = g ? 0 : (-w.x / R) * 0.42; a.m.scale.set(e * (dib === 1 || dib === 2 || g ? a.mira : 1), e, 1); a.m.visible = e > 0.02; a.m.material = trajes[a.quien][dib]; a.m.renderOrder = 100 + Math.round((R * 1.2 - w.y) / 4) + (g ? 120 : 0);
      [a.x, a.y] = aPantalla(tmp.set(w.x + ox, w.y + y3 + oy, w.z)); a.z = z; a.e = e; a.lista = !g && z > 0.16 && cae >= 1;
    }
    for (const j of [...juntas]) { j.t += dt; if (!j.dicho && j.t >= 0.26) llegan(j); if (j.t > 1.75) { juntas.splice(juntas.indexOf(j), 1); for (const a of j.gente) { mundo.remove(a.m); todos.splice(todos.indexOf(a), 1); } if (!fin) { const faltan = j.gente.filter((a) => a.quien < grupo.length); faltan.forEach((a, i) => llega(a.quien, true, i * 0.12)); for (let i = 0; i < j.gente.length - faltan.length; i++) llega(vecino(), true, 0.1 + i * 0.1); } } }
    if (corre && todos.length < Math.min(13, grupo.length + 4 + Math.floor(reloj / 9))) llega(vecino());

    // quién echa de menos a quién
    if (corre && !anora && reloj > otraAnora) { const l = todos.filter((a) => a.quien < grupo.length && a.lista && !atadas.includes(a)); if (l.length > 1) { const a = l[Math.floor(az() * l.length)], b = l.filter((i) => i !== a)[Math.floor(az() * (l.length - 1))]; anora = { quien: a.quien, por: b.quien }; o.audio.nota(79, 0.2); o.audio.nota(76, 0.2); } }

    // aviones y tormentas, solo con la partida en marcha
    const ps: P2[] = atadas.map(mano); if (dedo !== null && ps.length) ps.push(punta);
    const alcanza = (p: P2, d: number) => ps.some((q, i) => i > 0 && aSegmento(p, ps[i - 1], q) < d);
    if (corre && reloj > otroAvion) { saleAvion(); otroAvion = reloj + Math.max(2.4, 6.2 - reloj * 0.065) * (0.8 + az() * 0.4); } if (corre && nubes.length < (reloj > 24 ? 1 : 0) + (reloj > 43 ? 1 : 0)) saleNube();
    for (const a of [...aviones]) {
      if (a.aviso > 0) { a.aviso -= dt; a.m.visible = false; continue; } a.t += dt / a.dura; const u = a.t, p: P2 = [a.a[0] + (a.b[0] - a.a[0]) * u, a.a[1] + (a.b[1] - a.a[1]) * u - 26 * Math.sin(Math.PI * u)]; a.m.visible = true; aMundo(...p, R * 1.35, a.m.position); const l = Math.sign(a.b[0] - a.a[0]); a.m.scale.set(l, 1, 1); a.m.rotation.z = Math.atan2(-(a.b[1] - a.a[1]) + 82 * Math.cos(Math.PI * u), Math.abs(a.b[0] - a.a[0])) * l; if (atadas.length && alcanza(p, 13)) { corta(p); ps.length = 0; }
      if (u > 1) { mundo.remove(a.m); aviones.splice(aviones.indexOf(a), 1); }
    }
    for (const nu of nubes) { w.copy(nu.de).multiplyScalar(R * 1.16); globo.localToWorld(w); nu.z = w.z / R; const e = Math.max(0.001, Math.min(1, nu.z * 4)); nu.m.position.copy(w); nu.m.scale.setScalar(e); nu.m.visible = nu.z > 0.02; [nu.x, nu.y] = aPantalla(w); eje.set(0, 1, 0); nu.de.applyAxisAngle(eje, -dt * 0.09); nu.rayo = Math.max(0, nu.rayo - dt * 3);
      // la tormenta avisa: hay que quitar el hilo de debajo en medio segundo
      if (nu.z > 0.2 && atadas.length && alcanza([nu.x, nu.y + 12], 34)) { nu.carga += dt; if (nu.carga > 0.55) { nu.carga = 0; nu.rayo = 1; corta([nu.x, nu.y + 20]); ps.length = 0; } } else nu.carga = Math.max(0, nu.carga - dt * 2); if (nu.z < -0.5) nu.de.copy(hueco(true)).applyAxisAngle(eje, 1.2); }
    r.render(mundo, cam);

    // ───────── encima ─────────
    x.setTransform(L.esc, 0, 0, L.esc, 0, 0); x.clearRect(0, 0, 400, L.alto);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const a of todos) if (a.lista && a.quien < grupo.length) { x.font = `800 12px ${LETRA}`; x.strokeStyle = '#FFFFFF'; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeText(nombres[a.quien], a.x, a.y + 10); x.fillStyle = TINTA; x.fillText(nombres[a.quien], a.x, a.y + 10); }
    for (const j of juntas) if (j.t < 0.26) { const u = j.t / 0.26; cuerda(j.gente.map(mano), 1 - u * 0.4); }
    if (ps.length > 1 || (ps.length && dedo !== null)) cuerda(ps); for (const p of ps.slice(0, atadas.length)) { x.beginPath(); x.arc(p[0], p[1], 7, 0, 7); x.fillStyle = ROJO; x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 3; x.stroke(); }
    if (atadas.length > 1) pastilla(x, `+${valeAbrazo(atadas.length) * (final ? 2 : 1)}`, punta[0], Math.max(180, punta[1] - 62), ROJO, '#FFFFFF', 15);
    for (const q of [...restos]) { q.t += dt; if (q.t > 0.6) { restos.splice(restos.indexOf(q), 1); continue; } const y = 420 * q.t * q.t, cx = (q.a[0] + q.b[0]) / 2, cj = (q.a[1] + q.b[1]) / 2, u = 1 - q.t * 0.7; for (const p of [q.a, q.b]) cuerda([[p[0], p[1] + y * 0.4], [p[0] + (cx - p[0]) * 0.8 * u, p[1] + (cj - p[1]) * 0.8 * u + y]], 1 - q.t / 0.6); }
    // el bocadillo de quien echa de menos a alguien
    if (anora) { const a = todos.find((i) => i.quien === anora!.quien && !i.junta), b = todos.find((i) => i.quien === anora!.por && !i.junta); if (a?.lista) { const X = Math.max(40, Math.min(360, a.x + 25)), Y = a.y - ALTO * a.e * 1.08 - 22 + 2 * Math.sin(vista * 4); x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(X, Y, 23, 0, 7); x.fill(); x.beginPath(); x.arc(X - 17, Y + 24, 4.5, 0, 7); x.fill(); const im = caras[anora.por], q = im.width; x.save(); x.beginPath(); x.arc(X, Y, 20, 0, 7); x.clip(); x.drawImage(im, q * 0.3, im.height * 0.1, q * 0.4, q * 0.4, X - 20, Y - 20, 40, 40); x.restore(); corazon(X + 18, Y - 15, 8 + Math.sin(vista * 6), ROJO); } if (a?.lista && b?.lista) { x.setLineDash([3, 9]); x.lineCap = 'round'; x.strokeStyle = 'rgba(217,54,43,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(...mano(a)); x.lineTo(...mano(b)); x.stroke(); x.setLineDash([]); } }
    for (const a of aviones) if (a.aviso > 0 && Math.sin(a.aviso * 18) > -0.3) { const l = Math.sign(a.b[0] - a.a[0]), X = l > 0 ? 22 : 378, Y = a.a[1] + ((a.b[1] - a.a[1]) * 0.14); x.fillStyle = '#F3C64C'; x.strokeStyle = TINTA; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(X + l * 15, Y); x.lineTo(X - l * 10, Y - 15); x.lineTo(X - l * 10, Y + 15); x.closePath(); x.fill(); x.stroke(); }
    for (const nu of nubes) { if (nu.carga) { x.strokeStyle = '#F3C64C'; x.lineWidth = 4; x.beginPath(); x.arc(nu.x, nu.y, 44, -1.57, -1.57 + (6.283 * nu.carga) / 0.55); x.stroke(); } if (nu.rayo) { x.globalAlpha = nu.rayo; x.fillStyle = '#FFE27A'; x.strokeStyle = TINTA; x.lineWidth = 2; x.beginPath(); for (const [a, b] of [[4, 14], [-12, 44], [0, 42], [-8, 72], [18, 34], [5, 36], [14, 14]]) x.lineTo(nu.x + a, nu.y + b); x.closePath(); x.fill(); x.stroke(); x.globalAlpha = 1; } }
    for (const q of [...motas]) { q.t += dt; if (q.t > 1) { motas.splice(motas.indexOf(q), 1); continue; } q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; x.globalAlpha = Math.min(1, (1 - q.t) * 2.5); if (q.f === 1) { x.strokeStyle = ROJO; x.lineWidth = 3; x.beginPath(); x.moveTo(q.x, q.y); x.lineTo(q.x + q.vx * 0.04, q.y + q.vy * 0.04); x.stroke(); } else corazon(q.x, q.y, q.f ? 8 : 6, q.f ? '#F3C64C' : ROJO); } x.globalAlpha = 1;
    for (const q of [...letras]) { q.t += dt; if (q.t > 1.1) { letras.splice(letras.indexOf(q), 1); continue; } const e = Math.min(1, q.t * 7); x.globalAlpha = Math.min(1, (1.1 - q.t) * 3); x.font = `800 ${q.g * (0.6 + 0.4 * e)}px ${LETRA}`; x.lineJoin = 'round'; x.strokeStyle = '#FFFFFF'; x.lineWidth = 7; const X = Math.max(60, Math.min(340, q.x)), Y = Math.max(172, q.y) - 34 * q.t; x.strokeText(q.s, X, Y); x.fillStyle = ROJO; x.fillText(q.s, X, Y); } x.globalAlpha = 1;

    x.textBaseline = 'alphabetic'; x.fillStyle = TINTA; x.font = `800 ${50 + 8 * bota}px ${LETRA}`; x.fillText(String(puntos), 200, 90);
    // el tiempo es un hilo que se va acabando
    const an = 190 * (queda / DURA); x.lineCap = 'round'; x.strokeStyle = 'rgba(29,31,34,.14)'; x.lineWidth = 7; x.beginPath(); x.moveTo(105, 111); x.lineTo(295, 111); x.stroke(); if (an > 1) { x.strokeStyle = final && Math.sin(reloj * 14) > 0 ? '#F3C64C' : ROJO; x.beginPath(); x.moveTo(105, 111); x.lineTo(105 + an, 111); x.stroke(); }
    x.font = `600 14px ${LETRA}`; x.fillStyle = TINTA; x.fillText(marcas[k] ? `${marcas[k].jugador.nombre} hizo ${marcas[k].puntos}` : '¡Vas en cabeza!', 200, 136);
    if (avisoT) { x.globalAlpha = Math.min(1, avisoT * 4); pastilla(x, avisado, 200, L.alto - 66, mal ? TINTA : '#FFFFFF', mal ? '#FFFFFF' : TINTA, 16); x.globalAlpha = 1; }
    if (!empezado) {
      // cómo se juega: un dedo une a tres y se levanta
      const l = todos.filter((a) => a.lista).sort((a, b) => a.x - b.x), t = [l[0], l[Math.floor(l.length / 2)], l.at(-1)].filter((a, i, z) => a && z.indexOf(a) === i).map((a) => mano(a!));
      if (t.length > 1) { const u = Math.min(1, (vista % 3.4) / 2.4) * (t.length - 1), i = Math.min(t.length - 2, Math.floor(u)), f = u - i, p: P2 = [t[i][0] + (t[i + 1][0] - t[i][0]) * f, t[i][1] + (t[i + 1][1] - t[i][1]) * f]; cuerda([...t.slice(0, i + 1), p], 0.75); x.beginPath(); x.arc(p[0], p[1], 17, 0, 7); x.fillStyle = 'rgba(255,255,255,.75)'; x.fill(); x.strokeStyle = TINTA; x.lineWidth = 3; x.stroke(); }
      pastilla(x, 'Une a la gente sin levantar el dedo', 200, L.alto - 84, TINTA, '#FFFFFF', 16); x.fillStyle = TINTA; x.font = `600 14px ${LETRA}`; x.textBaseline = 'alphabetic'; x.fillText('Al soltar, se abrazan', 200, L.alto - 46);
    }
    if (fin > 2.4 && !juntas.length) { para(); o.onFin({ puntos, abrazos, mayor, km }); }
  });
  if ((window as { __juntiPruebas?: boolean }).__juntiPruebas) (window as unknown as Record<string, unknown>).__hilo = { est: () => ({ reloj, puntos, abrazos, mayor, km, fin, dedo, atadas: atadas.length, anora, aviones: aviones.map((a) => a.aviso), gente: todos.filter((a) => a.lista && !atadas.includes(a)).map((a) => ({ q: a.quien, p: mano(a) })), alto: L.alto }), corre: (t: number) => { reloj = t; } };
  let quitado = false;
  return { parar: () => { if (quitado) return; quitado = true; vivo = false; para(); window.removeEventListener('pointermove', mueve); window.removeEventListener('pointerup', sube); window.removeEventListener('pointercancel', sube); trajes.flat().forEach((i) => { i.map?.dispose(); i.dispose(); }); [gLuz, gAvion, gNube, plano].forEach((g) => g.dispose()); mLuz.dispose(); mHalo.dispose(); aparte.dispose(); E.quitar(); L.quitar(); } };
}
