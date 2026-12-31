// La conga: la serpiente de toda la vida, pero la fila es de gente. Tú vas
// delante, y cada persona que recoges se pone a la cola. Se acaba si te sales de
// la plaza o te cruzas con la fila. La música la llevan los pasos.

import * as THREE from 'three';

import { poseDe, QUIETO, type Pose } from '@/personaje/marioneta';
import { alAzar, type Personaje } from '@/personaje/tipos';
import { azarDe, bucle, deslizar, LETRA, lienzo, pastilla, tira, type Lado, type Opciones, type Partida } from './comun';
import { COLORES, curvar, enPantalla, escena, mancha, Taller } from './tres';

export type FinConga = { puntos: number };
const COL = 10, FIL = 13, C = 60, X = (i: number) => (i - (COL - 1) / 2) * C, Z = (j: number) => (j - (FIL - 1) / 2) * C;
const VA: Record<Lado, [number, number]> = { izq: [-1, 0], der: [1, 0], arr: [0, -1], aba: [0, 1] };
/** Los brazos en los hombros de delante y una pierna fuera: un, dos, tres… ¡hey! */
const paso = (s: number, patada = false): Pose => ({ ...QUIETO, giro: 0.75, boca: 2, cejas: 0.7, ai: 0.4 * s, ad: -0.4 * s, pi: s > 0 ? 0.75 : 0.1, pd: s < 0 ? 0.75 : 0.1, bi: [78, 12], bd: [70, 22], mi: 'palma', md: 'palma', vaiven: 5 * s, inclina: patada ? -7 : 3, salto: patada ? -40 : 0, v: 0.3 });
const DELANTE = (s: number, patada = false): Pose => ({ ...paso(s, patada), giro: 0.35, bi: patada ? [120, 30] : [58, 88], bd: patada ? [120, 30] : [58, 88], mi: 'puno', md: 'puno' });
// el ritmo: bajo en cada paso, y una melodía de ocho pasos
const BAJO = [36, 43, 36, 43, 41, 48, 43, 47], TUMBAO = [64, 67, 72, 0, 65, 69, 71, 74];

export function conga(o: Opciones<FinConga>): Partida {
  const E = escena(o.sitio, 32);
  if (!E) { o.sitio.textContent = 'Este móvil no puede abrir el juego.'; return { parar: () => { o.sitio.textContent = ''; } }; }
  const L = lienzo(o.sitio, 400), { x, c } = L, { r, s: mundo, c: cam } = E, az = azarDe(o.semilla ^ 0xc0a6), m = COLORES();
  const marcas = [...o.marcas].sort((a, b) => a.puntos - b.puntos);
  curvar(0, 0, 0); r.setClearColor(0, 0); r.domElement.style.background = 'linear-gradient(#17384A, #2C6470)';
  const sol = new THREE.DirectionalLight('#FFF1D6', 1.9); sol.position.set(-0.5, 1, 0.6); mundo.add(new THREE.HemisphereLight('#FFF6E4', '#6E7F86', 1.9), sol);
  // la plaza entera a lo ancho, y centrada en el hueco que queda bajo los números
  E.alMedir(() => { const e = 0.98, w = COL * C + 110, d = w / (2 * Math.tan((cam.fov * Math.PI) / 360) * Math.min(cam.aspect, 0.62)); cam.position.set(0, d * Math.sin(e), d * Math.cos(e) - 45); cam.lookAt(0, 0, -45); });

  // ───────── la plaza ─────────
  const T = new Taller(), W = COL * C, F = FIL * C;
  T.caja('#3A7A66', 0, -26, 0, W + 1200, 10, F + 2600); T.caja('#D8B98A', 0, -15, 0, W + 96, 9, F + 96);
  for (let i = 0; i < COL; i++) for (let j = 0; j < FIL; j++) T.caja((i + j) % 2 ? '#F0DDB6' : '#E7CC9B', X(i), -8, Z(j), C, 8, C);
  for (const a of [-1, 1]) { T.caja('#2F6B57', a * (W / 2 + 16), -6, 0, 24, 22, F + 56); T.caja('#2F6B57', 0, -6, a * (F / 2 + 16), W + 56, 22, 24); }
  for (let i = 0; i < 9; i++) for (const a of [-1, 1]) if (i % 2) T.bola(i % 4 === 1 ? '#D9654A' : '#F3C64C', a * (W / 2 + 16), 18, (i - 4) * 90, 6);
  // casas al fondo, árboles a los lados y farolillos
  for (let i = 0; i < 6; i++) { const w = 104 + az() * 26, h = 90 + az() * 70, q = (i - 2.5) * 132, col = ['#E8A65B', '#F4EBDA', '#D9775A', '#C9DCE0', '#E9D08A', '#8FBFAE'][i]; T.caja(col, q, -16, -F / 2 - 150, w, h, 90); T.caja('#7A4A34', q, h - 16, -F / 2 - 150, w + 10, 8, 98); for (let a = 0; a < 2; a++) for (let b = 0; b < Math.floor(h / 46); b++) T.caja('#FFD774', q + (a - 0.5) * 46, 12 + b * 42, -F / 2 - 104, 18, 24, 3); }
  for (let i = 0; i < 12; i++) { const q = (i % 2 ? 1 : -1) * (W / 2 + 92 + az() * 40), w = -300 + Math.floor(i / 2) * 135; T.tubo('#7A4A34', q, -20, w, 5, 30); T.bola('#3F8566', q, 34, w, 30); T.bola('#57A07C', q - 8, 50, w + 6, 20); }
  for (let i = 0; i < 9; i++) { const q = (i - 4) * 92 + az() * 30, w = F / 2 + 120 + (i % 3) * 62; if (i % 3 === 1) { T.caja('#B07A45', q, -12, w, 70, 6, 22); T.caja('#B07A45', q, 2, w - 12, 70, 14, 4); } else { T.tubo('#7A4A34', q, -20, w, 5, 26); T.bola('#3F8566', q, 26, w, 28); T.bola('#57A07C', q - 8, 42, w + 5, 18); } }
  for (const a of [-1, 1]) for (const b of [-1]) T.tubo('#4A3A30', a * (W / 2 + 34), -10, b * (F / 2 + 34), 4, 150);
  for (let i = 0; i <= 18; i++) for (const b of [-1, 1]) { if (b > 0) continue; const u = i / 18, y = 138 - 46 * Math.sin(Math.PI * u); T.bola(['#F3C64C', '#D9654A', '#FFFFFF', '#5FB0A0'][i % 4], (u - 0.5) * (W + 68), y, b * (F / 2 + 34), 7, 1.2); }
  mundo.add(new THREE.Mesh(T.fin(), m));

  // ───────── la gente ─────────
  const vecinos = Array.from({ length: 7 }, () => alAzar(az)), gente: Personaje[] = [o.yo.personaje, ...marcas.map((q) => q.jugador.personaje), ...vecinos];
  const ALTO = 126, plano = new THREE.PlaneGeometry(ALTO * 1.2, ALTO * 1.24); plano.translate(0, (ALTO * 1.24) / 2 - 8, 0);
  const papel = (p: Personaje, poses: Pose[]) => tira(p, poses, ALTO, L.esc * 0.62, 0.6).img.map((img) => { const t = new THREE.CanvasTexture(img); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; r.initTexture(t); return new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, depthTest: false, toneMapped: false }); });
  const trajes = gente.map((p, i) => papel(p, i ? [paso(-1), paso(1), paso(1, true), poseDe('saluda', 0.35), poseDe('rie', 0.3)] : [DELANTE(-1), DELANTE(1), DELANTE(1, true), poseDe('saluda', 0.35), { ...QUIETO, boca: 4, ojos: 3, cejas: 1.4, bi: [22, -150], mi: 'palma' }]));
  type Ser = { quien: number; m: THREE.Mesh; s: THREE.Mesh; i: number; j: number; ai: number; aj: number; mira: number };
  const ser = (quien: number, i: number, j: number, mira = 1): Ser => { const z = new THREE.Mesh(plano, trajes[quien][3]), s = mancha(54, 24, 0.22); z.rotation.x = -0.5; mundo.add(z, s); return { quien, m: z, s, i, j, ai: i, aj: j, mira }; };
  const fila: Ser[] = [ser(0, 4, 8)];
  let ve: Lado = 'arr', cola: Lado[] = [], n = 0, k = 0, t = 0, compas = 0, reloj = 0, fin = 0, bota = 0, choca = 0, empezado = false;
  const libre = (i: number, j: number) => i >= 0 && j >= 0 && i < COL && j < FIL;
  const nueva = () => { let i = 0, j = 0; for (let q = 0; q < 400; q++) { i = Math.floor(az() * COL); j = Math.floor(az() * FIL); if (!fila.some((s) => (s.i === i && s.j === j) || (s.ai === i && s.aj === j)) && Math.abs(i - fila[0].i) + Math.abs(j - fila[0].j) > 2) break; } return ser(1 + (n % (gente.length - 1)), i, j, az() > 0.5 ? 1 : -1); };
  let espera = nueva();
  /** segundos por casilla */
  const dura = () => 0.29 - Math.min(0.145, n * 0.0036);
  const gira = (l: Lado) => { if (fin) return; if (!empezado) { empezado = true; t = 1; } const u = cola.at(-1) ?? ve, [a, b] = VA[u], [p, q] = VA[l]; if (l === u || (a === -p && b === -q && fila.length > 1)) return; if (a === -p && b === -q) { cola = [l]; return; } if (cola.length < 2) cola.push(l); };
  const quita = deslizar(c, o.audio, gira, true);
  const avanza = () => {
    if (cola.length) ve = cola.shift()!;
    const [a, b] = VA[ve], cab = fila[0], i = cab.i + a, j = cab.j + b, da = !libre(i, j) || fila.some((s, q) => q > 0 && q < fila.length - 1 && s.i === i && s.j === j);
    // un instante de margen: si vas a chocar, tienes un paso más para girar
    if (da) { if (!choca) { choca = 1; for (const s of fila) { s.ai = s.i; s.aj = s.j; } return; } fin = reloj; o.audio.tono(300, 70, 0.5, 0.18); o.audio.golpe(300, 0.3, 0.5); return; }
    choca = 0; compas++;
    let pi = i, pj = j; const ult = fila.at(-1)!, ui = ult.i, uj = ult.j;
    for (const s of fila) { s.ai = s.i; s.aj = s.j; s.i = pi; s.j = pj; if (s.i !== s.ai) s.mira = s.i > s.ai ? 1 : -1; pi = s.ai; pj = s.aj; }
    const p = compas % 8; o.audio.nota(BAJO[p], 0.3); if (TUMBAO[p]) o.audio.nota(TUMBAO[p], 0.13); o.audio.golpe(p % 4 === 3 ? 2600 : 900, p % 4 === 3 ? 0.13 : 0.05, p % 4 === 3 ? 0.3 : 0.14);
    if (espera.i === i && espera.j === j) {
      n++; bota = 1; const s = espera; s.i = s.ai = ui; s.j = s.aj = uj; s.mira = ult.mira; fila.push(s);
      o.audio.tono(620, 1240, 0.14, 0.14); o.audio.nota(76 + [0, 3, 7][n % 3], 0.3);
      while (k < marcas.length && n > marcas[k].puntos) { const q = marcas[k++]; o.onSuperar?.(q.jugador); }
      espera = nueva();
    }
  };
  const para = bucle((dt, real) => {
    reloj += dt; if (real) E.vigila(real);
    if (empezado && !fin) { t += dt / dura(); while (t >= 1 && !fin) { t -= 1; avanza(); } }
    bota = Math.max(0, bota - dt * 4);
    const u = fin ? 1 : empezado ? Math.min(1, t) : 1, patada = compas % 4 === 3;
    fila.forEach((s, q) => {
      const cae = fin ? Math.max(0, Math.min(1, (reloj - fin - 0.12 - q * 0.05) * 5)) : 0, px = X(s.ai) + (X(s.i) - X(s.ai)) * u, pz = Z(s.aj) + (Z(s.j) - Z(s.aj)) * u, bote = empezado && !fin ? Math.sin(Math.PI * u) * (patada ? 12 : 7) : 0;
      s.m.position.set(px, bote, pz + 6); s.s.position.set(px, 1, pz + 4); s.m.scale.set(s.mira * (q ? 1 : 1.12) * (1 + 0.1 * cae), (q ? 1 : 1.12) * (1 - 0.12 * cae), 1); s.m.renderOrder = 10 + pz / 10; s.s.renderOrder = 1;
      s.m.material = trajes[s.quien][cae ? 4 : !empezado ? 3 : patada ? 2 : (compas + q) % 2];
    });
    const s = espera, px = X(s.i), pz = Z(s.j); s.m.position.set(px, 9 * Math.abs(Math.sin(reloj * 5)), pz + 6); s.s.position.set(px, 1, pz + 4); s.m.scale.set(s.mira, 1, 1); s.m.renderOrder = 10 + pz / 10; s.m.material = trajes[s.quien][3];
    r.render(mundo, cam);

    x.setTransform(L.esc, 0, 0, L.esc, 0, 0); x.clearRect(0, 0, 400, L.alto);
    const P = (a: number, b: number, z: number) => { const [q, w] = enPantalla(cam, a, b, z); return [q * 400, w * L.alto]; };
    // quien espera, bien señalado
    const [a, b] = P(px, 146 + 9 * Math.abs(Math.sin(reloj * 5)), pz - 50); x.fillStyle = '#D9452F'; x.strokeStyle = '#FFFFFF'; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(a - 9, b - 8); x.lineTo(a + 9, b - 8); x.lineTo(a, b + 5); x.closePath(); x.stroke(); x.fill();
    x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 ${50 + 8 * bota}px ${LETRA}`; x.fillText(String(n), 200, 92); x.font = `600 14px ${LETRA}`; x.fillText(marcas[k] ? `${marcas[k].jugador.nombre} llegó a ${marcas[k].puntos}` : '¡Vas en cabeza!', 200, 114);
    if (!empezado) { pastilla(x, 'Desliza el dedo para empezar', 200, L.alto - 66, '#FFFFFF', '#1D1F22', 16); }
    if (fin && reloj - fin > 1.5 + Math.min(1, fila.length * 0.05)) { para(); o.onFin({ puntos: n }); }
  });
  if ((window as { __juntiPruebas?: boolean }).__juntiPruebas) (window as unknown as Record<string, unknown>).__conga = { est: () => ({ n, fin, ve, COL, FIL, cab: [fila[0].i, fila[0].j], cuerpo: fila.map((s) => [s.i, s.j]), meta: [espera.i, espera.j] }), gira };
  let quitado = false;
  return { parar: () => { if (quitado) return; quitado = true; para(); quita(); trajes.flat().forEach((q) => { q.map?.dispose(); q.dispose(); }); E.quitar(); L.quitar(); } };
}
