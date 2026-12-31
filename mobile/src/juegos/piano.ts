// El piano: caen las teclas negras y hay que tocarlas en orden. Cada una es la
// siguiente nota de la melodía, así que la canción la tocas tú. Cada vez más
// rápido; se acaba al dejar escapar una, tocar donde no es o soltar antes de
// tiempo una larga (las que duran más de un tiempo hay que mantenerlas).
// Solo melodías de dominio público.

import * as THREE from 'three';

import { poseDe } from '@/personaje/marioneta';

import { azarDe, LETRA, lienzo, TINTA, tira, type Opciones, type Partida } from './comun';
import { COLORES, curvado, curvar, enPantalla, escena, Recorte, Taller } from './tres';

type Nota = [number, number];
const N: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** «e5 f#5:2» → notas con lo que duran (1 si no se dice). */
const lee = (s: string): Nota[] => s.trim().split(/\s+/).map((p) => { const m = /^([a-g])(#?)(\d)(?::(\d))?$/.exec(p)!; return [12 * (Number(m[3]) + 1) + N[m[1]] + (m[2] ? 1 : 0), Number(m[4] ?? 1)]; });
const ELISA = 'e5 d#5 e5 d#5 e5 b4 d5 c5 a4:2 c4 e4 a4 b4:2 e4 g#4 b4 c5:2 e4 e5 d#5 e5 d#5 e5 b4 d5 c5 a4:2 c4 e4 a4 b4:2 e4 c5 b4 a4:2';
const PIEZAS = [
  { nombre: 'Himno a la alegría', autor: 'Beethoven', papel: '#FFF9EC', cielo: ['#7CC3BE', '#DDF0E6'], luz: '#2F8F8A', notas: lee('e4 e4 f4 g4 g4 f4 e4 d4 c4 c4 d4 e4 e4 d4 d4:2 e4 e4 f4 g4 g4 f4 e4 d4 c4 c4 d4 e4 d4 c4 c4:2 d4 d4 e4 c4 d4 e4 f4 e4 c4 d4 e4 f4 e4 d4 c4 d4 g3:2 e4 e4 f4 g4 g4 f4 e4 d4 c4 c4 d4 e4 d4 c4 c4:2') },
  { nombre: 'Para Elisa', autor: 'Beethoven', papel: '#F6FAFC', cielo: ['#7FA9CB', '#E4EEF4'], luz: '#3C6E94', notas: lee(`${ELISA} b4 c5 d5 e5:2 g4 f5 e5 d5:2 f4 e5 d5 c5:2 e4 d5 c5 b4:2 e4 e5 ${ELISA}`) },
  { nombre: 'Minueto en sol', autor: 'Petzold', papel: '#FBFBEF', cielo: ['#9CBF86', '#EDF3DC'], luz: '#5C8246', notas: lee('d5:2 g4 a4 b4 c5 d5:2 g4 g4 e5:2 c5 d5 e5 f#5 g5:2 g4 g4 c5:2 d5 c5 b4 a4 b4:2 c5 b4 a4 g4 f#4:2 g4 a4 b4 g4 a4:3 d5:2 g4 a4 b4 c5 d5:2 g4 g4 e5:2 c5 d5 e5 f#5 g5:2 g4 g4 c5:2 d5 c5 b4 a4 b4:2 c5 b4 a4 g4 a4:2 b4 a4 g4 f#4 g4:3') },
  { nombre: 'Cascabeles', autor: 'Pierpont', papel: '#FFFAEA', cielo: ['#F0C869', '#FCF0CB'], luz: '#B07A17', notas: lee('e5 e5 e5:2 e5 e5 e5:2 e5 g5 c5 d5 e5:3 f5 f5 f5 f5 f5 e5 e5 e5 e5 d5 d5 e5 d5:2 g5:2 e5 e5 e5:2 e5 e5 e5:2 e5 g5 c5 d5 e5:3 f5 f5 f5 f5 f5 e5 e5 e5 g5 g5 f5 d5 c5:3') },
];

type Tecla = { y: number; alto: number; carril: number; midi: number; pieza: number; tocada: number };
/** Teclas por segundo según las que llevas. */
const ritmo = (n: number) => Math.min(7.4, 2.7 + n * 0.0205);
/** Lo que mide de largo una tecla. */
const F = 172;
const bloque = (d: number) => { const w = 90, l = d * F - 12, r = 12, s = new THREE.Shape(); s.moveTo(-w / 2 + r, 0); s.lineTo(w / 2 - r, 0); s.quadraticCurveTo(w / 2, 0, w / 2, r); s.lineTo(w / 2, l - r); s.quadraticCurveTo(w / 2, l, w / 2 - r, l); s.lineTo(-w / 2 + r, l); s.quadraticCurveTo(-w / 2, l, -w / 2, l - r); s.lineTo(-w / 2, r); s.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 20, bevelEnabled: true, bevelSize: 3, bevelThickness: 5, bevelSegments: 2, curveSegments: 4 }); g.rotateX(-Math.PI / 2); return g; };

export type FinPiano = { puntos: number; pieza: string };

export function piano(o: Opciones<FinPiano>): Partida {
  const E = escena(o.sitio, 40), L = lienzo(o.sitio, 400), { c, x } = L, az = azarDe(o.semilla), teclas: Tecla[] = [], marcas = [...o.marcas].sort((a, b) => a.puntos - b.puntos);
  if (!E) { x.font = `600 16px ${LETRA}`; x.textAlign = 'center'; x.fillText('Este móvil no puede con los juegos en 3D', 200 * L.esc, 300); return { parar: L.quitar }; }
  // cada día empieza por una melodía
  let y = 0, carril = 1, vuelta = 0;
  const mas = () => {
    const pz = (o.semilla + vuelta++) % PIEZAS.length; let antes = 0;
    PIEZAS[pz].notas.forEach(([midi, d]) => {
      // la tecla sigue a la melodía: si sube va a la derecha, si baja a la izquierda
      const s = midi === antes ? (az() < 0.55 ? 0 : az() < 0.5 ? 1 : -1) : midi > antes ? 1 : -1, salto = az() < 0.22 ? 2 : 1; antes = midi;
      carril += s * salto; if (carril > 3) carril = 6 - carril; if (carril < 0) carril = -carril;
      teclas.push({ y, alto: d, carril, midi, pieza: pz, tocada: 0 }); y += d;
    });
    y += 1;
  };
  mas(); mas();
  let vivo = true, id = 0, antes = 0, reloj = 0, pos = -1.1, n = 0, fallo: { carril: number; f: number; t: number; pronto: boolean } | null = null, k = 0, baile = 0, bota = 0;
  const ondas: { x: number; f: number; t: number; c: string }[] = [], { r, s: mundo, c: cam } = E, X = (i: number) => (i - 1.5) * 100;

  // la cámara: el teclado llena el ancho por abajo y se va enrollando a lo lejos, como el rodillo de una pianola
  E.alMedir(() => { const t = Math.tan((20 * Math.PI) / 180), D = 212 / (t * Math.min(cam.aspect, 0.75)), e = (48 * Math.PI) / 180, m = e - Math.atan(0.7 * t); cam.position.set(0, D * Math.sin(e), D * Math.cos(e)); cam.lookAt(0, cam.position.y - Math.sin(m) * 1000, cam.position.z - Math.cos(m) * 1000); curvar(0, 0.0009, D + 330); });
  r.setClearColor(0, 0);
  const sol = new THREE.DirectionalLight('#FFFFFF', 2.2); sol.position.set(-0.6, 1, 0.5); mundo.add(new THREE.HemisphereLight('#FFFFFF', '#A8A294', 1.9), sol);
  const mPapel = curvado(new THREE.MeshLambertMaterial({ color: '#FFFFFF' })), mMadera = COLORES(), mNegra = curvado(new THREE.MeshLambertMaterial({ color: '#2B2F36' })), mRaya = curvado(new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.16 })), mMal = curvado(new THREE.MeshLambertMaterial({ color: '#C4573F' }));
  const mLuz = PIEZAS.map((p) => curvado(new THREE.MeshLambertMaterial({ color: p.luz, emissive: p.luz, emissiveIntensity: 0.25 }))), mClara = PIEZAS.map((p) => curvado(new THREE.MeshBasicMaterial({ color: p.luz })));
  const suelo = new THREE.PlaneGeometry(404, 2800, 1, 60); suelo.rotateX(-Math.PI / 2); suelo.translate(0, 0, -1100); mundo.add(new THREE.Mesh(suelo, mPapel));
  const T = new Taller();
  for (let i = 0; i < 40; i++) { for (const a of [-1, 1]) { T.caja('#B07A45', a * 219, -20, 300 - i * 70, 34, 52, 70.5); T.caja('#C9935A', a * 219, 32, 300 - i * 70, 26, 4, 70.5); } for (const a of [-100, 0, 100]) T.caja('#C9C3B4', a, 0, 300 - i * 70, 2.5, 1.5, 70.5); }
  const marco = new THREE.Mesh(T.fin(), mMadera); marco.frustumCulled = false; mundo.add(marco);
  // las chinchetas de latón de los lados: con ellas se ve que rueda
  const nCl = 34, clavos = new THREE.InstancedMesh(new THREE.SphereGeometry(8, 10, 6), curvado(new THREE.MeshLambertMaterial({ color: '#F0C75E' })), nCl), M4 = new THREE.Matrix4(); clavos.frustumCulled = false; mundo.add(clavos);
  const gT = [1, 2, 3].map(bloque), gR = new THREE.PlaneGeometry(70, 1); gR.rotateX(-Math.PI / 2);
  // tu personaje, bailando detrás del rodillo al ritmo de lo que tocas
  const quien = new Recorte(tira(o.yo.personaje, Array.from({ length: 16 }, (_, i) => ({ ...poseDe('baila', i * 0.11), boca: 2 as const })), 150, L.esc * 2.2, 0.55), r, 1, false); mundo.add(quien.malla);
  /** Lo pone detrás del rodillo, asomando algo más de medio cuerpo, siempre con sus proporciones. */
  const coloca = (sube: number) => {
    let cresta = 1; for (let z = -200; z > -1500; z -= 50) cresta = Math.min(cresta, enPantalla(cam, 0, 0, z)[1]);
    // en medidas de la pantalla (400 de ancho): la cabeza justo debajo del título
    const techo = 174, alto = Math.min(400, (cresta * L.alto - techo) / 0.6), lejos = cam.position.length() + 900, u = (2 * lejos * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) / 400;
    quien.malla.quaternion.copy(cam.quaternion);
    quien.malla.position.set(0, (L.alto / 2 - techo - alto + sube) * u, -lejos).applyMatrix4(cam.matrixWorld);
    quien.malla.scale.setScalar((alto * u) / 150);
  };

  /** la larga que se está apretando: con qué dedo, desde dónde y cuánto tiene que correr */
  let larga: { t: Tecla; dedo: number | string; desde: number; pide: number; onda: number } | null = null, espera: { ca: number; dedo: number | string } | null = null;
  const dedos = new Set<number | string>();
  const acaba = (ca: number, f: number, pronto = false) => { larga = null; fallo = { carril: ca, f, t: reloj, pronto }; o.audio.nota(38, 0.5); o.audio.nota(39, 0.5); o.audio.golpe(300, 0.25, 0.4); };
  const cuenta = (t: Tecla) => {
    t.tocada = reloj || 0.001; n++; bota = 1; baile++;
    while (k < marcas.length && n > marcas[k].puntos) { const q = marcas[k++]; o.onSuperar?.(q.jugador); }
    if (teclas.length - n < 40) mas();
  };
  const suena = (t: Tecla) => { o.audio.nota(t.midi, 0.55); ondas.push({ x: X(t.carril), f: Math.max(pos + 0.1, t.y + 0.4), t: 0, c: PIEZAS[t.pieza].luz }); };
  /** La larga ya está: cuenta, y entra la siguiente si ya la habías tocado. */
  const completa = () => { if (!larga) return; cuenta(larga.t); larga = null; const e = espera; espera = null; if (e && (dedos.has(e.dedo) || teclas[n].alto === 1)) toca(e.ca, pos, e.dedo); };
  const toca = (ca: number, f: number, dedo: number | string) => {
    if (fallo || !vivo) return;
    if (larga) {
      if (ca === larga.t.carril) return;
      if (ca !== teclas[n + 1]?.carril) return acaba(ca, f);
      // la siguiente, con otro dedo: si la larga ya casi estaba, vale; si no, se guarda para cuando acabe
      espera = { ca, dedo }; if ((pos - larga.desde) / larga.pide > 0.7) completa();
      return;
    }
    const t = teclas[n]; if (!t || t.y - pos > 5.6) return;
    if (ca !== t.carril) {
      // con los dedos rápidos, un toque doble en la que acabas de dar no cuenta como fallo; y antes de empezar, tampoco
      if (!n || (teclas[n - 1].carril === ca && reloj - teclas[n - 1].tocada < 0.12)) return;
      return acaba(ca, f);
    }
    suena(t);
    if (t.alto > 1) { larga = { t, dedo, desde: pos, pide: t.alto - 0.6, onda: reloj }; bota = 1; } else cuenta(t);
  };
  const rayo = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -12), pt = new THREE.Vector3();
  const abajo = (e: PointerEvent) => {
    e.preventDefault(); o.audio.despertar(); dedos.add(e.pointerId); const b = c.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, w = (e.clientY - b.top) / b.height;
    rayo.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - w * 2), cam);
    // dónde cae el dedo sobre el teclado; muy arriba, vale con la columna de la pantalla
    const q = rayo.ray.intersectPlane(plano, pt), cerca = q && q.z > -900, col = cerca ? (pt.x + 200) / 100 : u * 4;
    toca(Math.max(0, Math.min(3, Math.floor(col))), pos + (cerca ? -pt.z / F : 2) - 0.5, e.pointerId);
  };
  const suelta = (dedo: number | string) => { dedos.delete(dedo); if (!larga || larga.dedo !== dedo || fallo) return; if ((pos - larga.desde) / larga.pide > 0.7) completa(); else acaba(larga.t.carril, larga.t.y, true); };
  const arriba = (e: PointerEvent) => suelta(e.pointerId);
  const tecla = (e: KeyboardEvent) => { const i = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'].indexOf(e.code); if (i < 0 || e.repeat) return; if (e.type === 'keyup') return suelta(e.code); o.audio.despertar(); dedos.add(e.code); toca(i, pos + 0.6, e.code); };
  c.addEventListener('pointerdown', abajo); window.addEventListener('pointerup', arriba); window.addEventListener('pointercancel', arriba); window.addEventListener('keydown', tecla); window.addEventListener('keyup', tecla);
  const vuelve = () => { antes = 0; }; document.addEventListener('visibilitychange', vuelve);

  const puestas = new Map<string, THREE.Mesh>();
  let color = -1;
  const pinta = (dt: number) => {
    const pz = (teclas[n] ?? teclas[0]).pieza, act = PIEZAS[pz], usa = new Set<string>();
    if (color !== pz) { color = pz; r.domElement.style.background = `linear-gradient(${act.cielo[0]}, ${act.cielo[1]} 46%)`; mPapel.color.set(act.papel); }
    const mete = (q: string, g: THREE.BufferGeometry, m: THREE.Material) => { usa.add(q); let z = puestas.get(q); if (!z) { z = new THREE.Mesh(g, m); z.frustumCulled = false; puestas.set(q, z); mundo.add(z); } z.material = m; return z; };
    for (let i = Math.max(0, n - 14); i < teclas.length; i++) {
      const t = teclas[i], a = t.y - pos; if (a > 11) break; if (a + t.alto < -1.2) continue;
      const aprieta = larga?.t === t, va = aprieta ? Math.min(1, (pos - larga!.desde) / larga!.pide) : 0, u = aprieta || (t.tocada && t.alto > 1) ? 1 : t.tocada ? Math.min(1, (reloj - t.tocada) / 0.09) : 0, mal = fallo && !t.tocada && t.carril === fallo.carril && i === n && Math.sin((reloj - fallo.t) * 24) > -0.2, z = mete(`t${i}`, gT[t.alto - 1], mal ? mMal : t.tocada ? mLuz[t.pieza] : mNegra);
      z.position.set(X(t.carril), 5 - 21 * u, -a * F - 6);
      if (!t.tocada) { const b = mete(`r${i}`, gR, t.alto > 1 ? mClara[t.pieza] : mRaya); b.scale.set(t.alto > 1 ? 0.12 : 1, 1, t.alto > 1 ? t.alto * F - 70 : F - 48); b.position.set(X(t.carril), 31 - 21 * u, -(a + t.alto / 2) * F); }
      // la larga se va llenando mientras la aprietas
      if (aprieta) { const l = (t.alto * F - 20) * va, b = mete(`l${i}`, gR, mClara[t.pieza]); b.scale.set(1.2, 1, Math.max(1, l)); b.position.set(X(t.carril), 12, -a * F - 10 - l / 2); }
    }
    if (fallo && (!teclas[n] || teclas[n].carril !== fallo.carril)) { const z = mete('mal', gT[0], mMal); z.position.set(X(fallo.carril), 5 + 4 * Math.sin((reloj - fallo.t) * 30), -(fallo.f - pos) * F); }
    marcas.forEach((m, i) => { const t = teclas[m.puntos], a = t ? t.y - pos : 99; if (a < 9 && a > -1) { const b = mete(`m${i}`, gR, mClara[pz]); b.scale.set(5.76, 1, 9); b.position.set(0, 2.4, -a * F); } });
    for (const [q, z] of puestas) if (!usa.has(q)) { mundo.remove(z); puestas.delete(q); }
    for (let i = 0; i < nCl; i++) for (const lado of [i % 2 ? 1 : -1]) clavos.setMatrixAt(i, M4.makeTranslation(lado * 219, 37, 260 - (((Math.floor(i / 2) - pos * 1) % 17) + 17) % 17 * F)); clavos.instanceMatrix.needsUpdate = true;
    bota = Math.max(0, bota - dt * 5); quien.dibujo(n ? baile % 16 : Math.floor(reloj * 5) % 16); coloca(9 * Math.sin(Math.PI * bota));
    r.render(mundo, cam);

    x.setTransform(L.esc, 0, 0, L.esc, 0, 0); x.clearRect(0, 0, 400, L.alto);
    const P = (a: number, b: number, z: number) => { const [u, w] = enPantalla(cam, a, b, z); return [u * 400, w * L.alto]; };
    for (const q of ondas) { const [a, b] = P(q.x, 6, -(q.f - pos) * F), e = 20 + 110 * q.t; x.globalAlpha = 1 - q.t / 0.45; x.strokeStyle = '#FFFFFF'; x.lineWidth = 5; x.beginPath(); x.ellipse(a, b, e, e * 0.6, 0, 0, 7); x.stroke(); } x.globalAlpha = 1;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const m of marcas) { const t = teclas[m.puntos]; if (!t) continue; const f = t.y - pos; if (f < -0.7 || f > 8.5) continue; const [a, b] = P(0, 4, -f * F), s = `${m.jugador.nombre} llegó aquí · ${m.puntos}`; x.font = `600 13px ${LETRA}`; const w = x.measureText(s).width + 22; x.beginPath(); x.roundRect(a - w / 2, b - 13, w, 26, 13); x.fillStyle = act.luz; x.fill(); x.fillStyle = '#FFFFFF'; x.fillText(s, a, b + 0.5); }
    if (!n && !fallo) { const t = teclas[0], [a, b] = P(X(t.carril), 34, -(t.y - pos + 0.5) * F); x.fillStyle = '#FFFFFF'; x.font = `700 17px ${LETRA}`; x.fillText('Empieza', a, b); }
    // las primeras largas avisan de que hay que mantenerlas
    let av = 0; for (let i = 0; i < teclas.length && av < 3; i++) { const t = teclas[i]; if (t.alto < 2) continue; av++; const f = t.y - pos; if (t.tocada || larga?.t === t || f > 3.6) continue; const [a, b] = P(X(t.carril), 32, -(f + 0.42) * F); x.fillStyle = '#FFFFFF'; x.font = `700 15px ${LETRA}`; x.fillText('Mantén', a, b); }
    if (fallo?.pronto) { x.font = `700 16px ${LETRA}`; const s = 'La has soltado antes de tiempo', w = x.measureText(s).width + 32; x.beginPath(); x.roundRect(200 - w / 2, L.alto * 0.56 - 21, w, 42, 21); x.fillStyle = '#1D1F22'; x.fill(); x.fillStyle = '#FFFFFF'; x.fillText(s, 200, L.alto * 0.56); }
    x.fillStyle = TINTA; x.textBaseline = 'alphabetic'; x.font = `800 ${48 + 7 * bota}px ${LETRA}`; x.fillText(String(n), 200, 116); x.font = `600 14px ${LETRA}`; x.fillText(`${act.nombre} · ${act.autor}`, 200, 139);
  };
  const bucle = (ms: number) => {
    if (!vivo) return;
    const real = antes ? (ms - antes) / 1000 : 0, dt = Math.min(0.05, real); antes = ms; reloj += dt; if (real) E.vigila(real);
    if ((n || larga) && !fallo) {
      // baja a su ritmo y, si vas por delante, un poco más deprisa para que siempre haya teclas a mano
      const t = teclas[n], adelanto = t ? Math.max(0, t.y - pos - 1.6) : 0;
      pos += (ritmo(n) + adelanto * 1.6) * dt;
      if (larga) {
        if (reloj - larga.onda > 0.17) { larga.onda = reloj; ondas.push({ x: X(larga.t.carril), f: Math.max(pos + 0.1, larga.t.y + 0.4), t: 0, c: '' }); }
        if (pos - larga.desde >= larga.pide) completa();
      } else if (t && t.y + t.alto - pos < -0.42) acaba(t.carril, t.y);
    }
    for (const q of ondas) q.t += dt; while (ondas.length && ondas[0].t > 0.45) ondas.shift();
    pinta(dt);
    if (fallo && reloj - fallo.t > (fallo.pronto ? 1.7 : 1.1)) { parar(false); o.onFin({ puntos: n, pieza: PIEZAS[(teclas[n] ?? teclas[0]).pieza].nombre }); return; }
    id = requestAnimationFrame(bucle);
  };
  let quitado = false;
  const parar = (quitar = true) => { vivo = false; cancelAnimationFrame(id); window.removeEventListener('pointerup', arriba); window.removeEventListener('pointercancel', arriba); window.removeEventListener('keydown', tecla); window.removeEventListener('keyup', tecla); document.removeEventListener('visibilitychange', vuelve); if (quitar && !quitado) { quitado = true; quien.quitar(); gT.forEach((g) => g.dispose()); E.quitar(); L.quitar(); } };
  id = requestAnimationFrame(bucle);
  if ((window as { __juntiPruebas?: boolean }).__juntiPruebas) (window as unknown as Record<string, unknown>).__piano = { sig: (d = 0) => { const t = teclas[n + d]; if (!t || fallo) return null; const f = Math.max(0.1, t.y - pos + 0.4), [u, w] = enPantalla(cam, X(t.carril), 20, -f * F); return { u, w, n, f: t.y - pos, alto: t.alto, larga: !!larga }; } };
  return { parar };
}
