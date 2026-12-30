// El solitario de siempre (Klondike, de una en una), con las mismas cartas para
// todo el grupo. Las figuras son las personas del grupo. Solo se reparten
// barajas que se sabe que salen (REPARTOS, comprobadas jugándolas).

import { dibujarPersonaje, poseDe, QUIETO } from '@/personaje/marioneta';

import { azarDe, type Jugador, type Opciones, type Partida } from './comun';
import { REPARTOS } from './repartos';

// ───────── las reglas ─────────
/** palo = v / 13 (0 corazones, 1 picas, 2 diamantes, 3 tréboles); número = v % 13 */
type Carta = { v: number; abierta: boolean };
export type Mesa = { mazo: number[]; vistas: number[]; bases: number[][]; cols: Carta[][] };
type Origen = { de: 'vistas' } | { de: 'base'; i: number } | { de: 'col'; i: number; j: number };
type Destino = { a: 'base'; i: number } | { a: 'col'; i: number };
const palo = (v: number) => Math.floor(v / 13), num = (v: number) => v % 13, roja = (v: number) => palo(v) % 2 === 0;

export function repartir(semilla: number): Mesa {
  const r = azarDe(semilla), b = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  const cols = Array.from({ length: 7 }, (_, i) => Array.from({ length: i + 1 }, (_x, j) => ({ v: b.pop()!, abierta: j === i })));
  return { mazo: b, vistas: [], bases: [[], [], [], []], cols };
}
const copia = (m: Mesa): Mesa => ({ mazo: [...m.mazo], vistas: [...m.vistas], bases: m.bases.map((b) => [...b]), cols: m.cols.map((c) => c.map((k) => ({ ...k }))) });
const cartasDe = (m: Mesa, o: Origen): number[] => (o.de === 'vistas' ? m.vistas.slice(-1) : o.de === 'base' ? m.bases[o.i].slice(-1) : m.cols[o.i].slice(o.j).map((c) => c.v));
function cabe(m: Mesa, o: Origen, d: Destino) {
  const l = cartasDe(m, o), v = l[0];
  if (v == null) return false;
  if (d.a === 'base') return l.length === 1 && palo(v) === d.i && num(v) === m.bases[d.i].length;
  if (o.de === 'col' && o.i === d.i) return false;
  const c = m.cols[d.i], t = c[c.length - 1];
  return t ? t.abierta && roja(t.v) !== roja(v) && num(t.v) === num(v) + 1 : num(v) === 12;
}
function mueve(m: Mesa, o: Origen, d: Destino) {
  const l = o.de === 'vistas' ? [m.vistas.pop()!] : o.de === 'base' ? [m.bases[o.i].pop()!] : m.cols[o.i].splice(o.j).map((c) => c.v);
  if (o.de === 'col') { const t = m.cols[o.i][m.cols[o.i].length - 1]; if (t) t.abierta = true; }
  if (d.a === 'base') m.bases[d.i].push(l[0]); else m.cols[d.i].push(...l.map((v) => ({ v, abierta: true })));
}
const saca = (m: Mesa) => { if (m.mazo.length) m.vistas.push(m.mazo.pop()!); else { m.mazo = m.vistas.reverse(); m.vistas = []; } };
const subidas = (m: Mesa) => m.bases.reduce((s, b) => s + b.length, 0);
/** Las jugadas que sirven de algo, de mejor a peor. */
function jugadas(m: Mesa): [Origen, Destino][] {
  const l: [Origen, Destino][] = [];
  const os: Origen[] = [...m.cols.flatMap((c, i): Origen[] => c.map((k, j) => ({ k, j })).filter((q) => q.k.abierta).map((q) => ({ de: 'col' as const, i, j: q.j }))), { de: 'vistas' }];
  for (const o of os) for (let i = 0; i < 4; i++) if (cabe(m, o, { a: 'base', i })) l.push([o, { a: 'base', i }]);
  for (const o of os) for (let i = 0; i < 7; i++) if (cabe(m, o, { a: 'col', i })) {
    // mover por mover no: que destape una carta, vacíe una columna para algo, o baje la del mazo
    if (o.de === 'col' && !(o.j > 0 && !m.cols[o.i][o.j - 1].abierta)) continue;
    l.push([o, { a: 'col', i }]);
  }
  return l;
}
/** ¿Sale este reparto? Lo juega muchas veces, con algo de azar. (Solo para preparar REPARTOS.) */
export function sale(semilla: number, intentos = 60) {
  const r = azarDe(semilla + 99);
  for (let k = 0; k < intentos; k++) {
    const m = repartir(semilla); let vacias = 0;
    for (let n = 0; n < 500 && vacias < 60; n++) {
      const l = jugadas(m);
      if (l.length && r() < 0.92) { mueve(m, ...l[r() < 0.8 ? 0 : Math.floor(r() * l.length)]); vacias = 0; } else { if (!m.mazo.length && !m.vistas.length) break; saca(m); vacias++; }
      if (subidas(m) === 52) return true;
    }
  }
  return false;
}

// ───────── la mesa ─────────
const SVG = [
  'M12 21C5 15.5 2.5 12 2.5 8.2 2.5 5.3 4.7 3.2 7.4 3.2c1.9 0 3.6 1 4.6 2.7 1-1.7 2.7-2.7 4.6-2.7 2.7 0 4.9 2.1 4.9 5C21.500 12 19 15.500 12 21z',
  'M12 2.500C15 7 21 10 21 14.500c0 2.700-2 4.500-4.400 4.500-1.400 0-2.600-.6-3.400-1.700.2 1.800.8 3.200 2 4.200H8.800c1.200-1 1.800-2.400 2-4.200C10 18.400 8.800 19 7.400 19 5 19 3 17.200 3 14.500 3 10 9 7 12 2.500z',
  'M12 1.800L20 12l-8 10.200L4 12z',
  'M12 2.400a4.500 4.500 0 0 1 3.900 6.700 4.500 4.500 0 1 1-2.800 7.700c.2 2 .8 3.600 2.100 4.700H8.800c1.300-1.100 1.900-2.700 2.100-4.700A4.500 4.500 0 1 1 8.100 9.100 4.500 4.500 0 0 1 12 2.400z',
];
const LETRAS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], TONO = ['#B4402F', '#1D1F22', '#C98A1E', '#1F6652'], FONDO = ['#F6DDD3', '#DDE1E6', '#FAE8BF', '#D5E8DE'];
const pinta = (i: number, t: number) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="currentColor" aria-hidden="true"><path d="${SVG[i]}"/></svg>`;
const NOMBRE = ['corazones', 'picas', 'diamantes', 'tréboles'];

/** El retrato de una figura (J, Q o K) sobre el color de su palo. */
function retrato(j: Jugador, fila: number, p: number) {
  const c = document.createElement('canvas'); c.width = 150; c.height = 156;
  const x = c.getContext('2d')!, q = [{ ...poseDe('guina', 1), giro: 0.12 }, { ...QUIETO, boca: 2 as const, giro: -0.14 }, { ...QUIETO, boca: 3 as const, ojos: 3 as const, inclina: 4 }][fila];
  x.fillStyle = FONDO[p]; x.fillRect(0, 0, 150, 156);
  x.save(); x.translate(75, 122); x.scale(0.3, 0.3); dibujarPersonaje(x, j.personaje, { ...q, bi: [4, 0], bd: [4, 0], zi: 0, zd: 0 }); x.restore();
  // el rey y la reina, con su corona
  if (fila) { x.save(); x.translate(75, fila === 2 ? 17 : 15); x.beginPath(); for (const [a, b] of [[-26, 13], [-30, -8], [-14, 3], [0, -13], [14, 3], [30, -8], [26, 13]]) x.lineTo(a, b); x.closePath(); x.fillStyle = '#F3C64C'; x.fill(); x.lineWidth = 3; x.lineJoin = 'round'; x.strokeStyle = '#4A3420'; x.stroke(); x.restore(); }
  return c.toDataURL('image/png');
}

const CSS = `.sol{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 70% at 50% 18%,#2C7867,#1B5548 70%,#154338);color:#fff;font-family:Inter,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
.sol-m{position:absolute;top:66px;left:0;right:0;text-align:center;font-weight:600;font-size:15px;font-variant-numeric:tabular-nums;opacity:.95}
.sol-h{position:absolute;border-radius:7px;border:1.5px solid rgba(255,255,255,.28);display:grid;place-items:center;color:rgba(255,255,255,.3)}
.sol-c{position:absolute;left:0;top:0;border-radius:7px;background:#FFFDF8;box-shadow:0 1px 0 rgba(0,0,0,.28),0 2px 5px rgba(0,0,0,.2);transition:transform .2s cubic-bezier(.2,.8,.3,1);will-change:transform;overflow:hidden;cursor:grab}
.sol-c.va{transition:none;box-shadow:0 10px 22px rgba(0,0,0,.35)}.sol-c b{position:absolute;left:4px;top:1px;font-weight:800;letter-spacing:-.04em;line-height:1.2}
.sol-c i{position:absolute;right:3px;top:3px;line-height:0}.sol-c u{position:absolute;left:0;right:0;bottom:7%;display:grid;place-items:center;line-height:0;text-decoration:none}
.sol-c img{position:absolute;left:0;right:0;bottom:0;width:100%;height:70%;object-fit:cover;object-position:50% 0;pointer-events:none}
.sol-c.no{background:#E9C46A;cursor:default}.sol-c.no>*{display:none}.sol-c.no::after{content:"";position:absolute;inset:3px;border-radius:5px;background:repeating-linear-gradient(45deg,#1F5F6B 0 5px,#27717E 5px 10px);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.55)}
.sol-c.pista{animation:solp .55s ease 3}@keyframes solp{50%{box-shadow:0 0 0 4px #F3C64C}}
.sol-b{position:absolute;left:14px;right:14px;bottom:max(16px,env(safe-area-inset-bottom));display:flex;gap:8px;justify-content:center}
.sol-b button{flex:1;max-width:150px;min-height:46px;border:0;border-radius:23px;font:600 15px Inter,system-ui,sans-serif;color:#fff;background:rgba(255,255,255,.17)}.sol-b button:disabled{opacity:.4}.sol-b .ya{background:#F3C64C;color:#1D1F22}
@media (prefers-reduced-motion:reduce){.sol-c{transition:none}}`;

export type FinSolitario = { puntos: number; acabado: boolean; segundos: number; cartas: number };
/** Acabarlo vale siempre más que no acabarlo; acabado, cuanto antes mejor. */
export const puntosSolitario = (acabado: boolean, segundos: number, cartas: number) => (acabado ? 1000 + Math.max(0, 3600 - segundos) : cartas);

export function solitario(o: Opciones<FinSolitario>): Partida {
  const el = document.createElement('div'); el.className = 'sol'; el.innerHTML = `<style>${CSS}</style><div class="sol-m"></div><div class="sol-b"><button type="button">Deshacer</button><button type="button">Pista</button><button type="button">Terminar</button></div>`;
  o.sitio.append(el);
  const marcador = el.querySelector<HTMLElement>('.sol-m')!, [bDeshacer, bPista, bFin] = [...el.querySelectorAll<HTMLButtonElement>('.sol-b button')];
  let m = repartir(REPARTOS[o.semilla % REPARTOS.length]), seg = 0, jug = 0, vivo = true, empezado = false, solo = false;
  const atras: Mesa[] = [], gente = [...o.marcas.map((q) => q.jugador), o.yo], W = () => el.clientWidth;
  // ── las 52 cartas, una sola vez
  const cartas = Array.from({ length: 52 }, (_, v) => {
    const d = document.createElement('div'); d.className = 'sol-c no'; d.style.color = TONO[palo(v)]; d.dataset.v = String(v);
    d.innerHTML = `<b>${LETRAS[num(v)]}</b><i>${pinta(palo(v), 13)}</i>${num(v) > 9 ? `<img alt="" src="${retrato(gente[(num(v) - 10) % gente.length], num(v) - 10, palo(v))}">` : `<u>${pinta(palo(v), 26)}</u>`}`;
    el.append(d); return d;
  });
  const huecos = Array.from({ length: 5 }, (_, i) => { const h = document.createElement('div'); h.className = 'sol-h'; h.innerHTML = i < 4 ? pinta(i, 22) : '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/></svg>'; el.insertBefore(h, cartas[0]); return h; });
  const g = { s: 6, w: 46, h: 66, x0: 0, y0: 100, y1: 180 };
  const mide = () => { const a = Math.min(W(), 520); g.s = Math.max(4, a * 0.014); g.w = (a - g.s * 8) / 7; g.h = g.w * 1.45; g.x0 = (W() - a) / 2 + g.s; g.y1 = g.y0 + g.h + 20; for (const c of [...cartas, ...huecos]) { c.style.width = `${g.w}px`; c.style.height = `${g.h}px`; } for (const c of cartas) c.style.fontSize = `${g.w * 0.37}px`; huecos.forEach((h, i) => { h.style.left = `${X(i < 4 ? i : 6)}px`; h.style.top = `${g.y0}px`; }); };
  const X = (i: number) => g.x0 + i * (g.w + g.s);
  const saltos = (i: number) => { const c = m.cols[i], cerradas = c.filter((k) => !k.abierta).length, sitio = el.clientHeight - 84 - g.y1 - g.h, ce = Math.min(10, g.h * 0.14), ab = Math.min(g.h * 0.4, (sitio - cerradas * ce) / Math.max(1, c.length - cerradas - 1)); return c.map((_, j) => c.slice(0, j).reduce((s, k) => s + (k.abierta ? Math.max(13, ab) : ce), 0)); };
  const pos = new Map<number, [number, number]>();
  const coloca = (salvo?: Set<number>) => {
    const p = (v: number, a: number, b: number, z: number, abierta: boolean) => { pos.set(v, [a, b]); const c = cartas[v]; c.classList.toggle('no', !abierta); if (salvo?.has(v)) return; c.style.zIndex = String(z); c.style.transform = `translate(${a}px,${b}px)`; };
    m.mazo.forEach((v, i) => p(v, X(6) - Math.min(2, i >> 3), g.y0 - Math.min(2, i >> 3), i + 1, false));
    m.vistas.forEach((v, i) => { const k = Math.max(0, i - Math.max(0, m.vistas.length - 3)); p(v, X(5) - (Math.min(2, m.vistas.length - 1) - k) * g.w * 0.3, g.y0, i + 1, true); });
    m.bases.forEach((b, i) => b.forEach((v, j) => p(v, X(i), g.y0, j + 1, true)));
    m.cols.forEach((c, i) => { const s = saltos(i); c.forEach((k, j) => p(k.v, X(i), g.y1 + s[j], j + 1, k.abierta)); });
    bDeshacer.disabled = !atras.length || solo;
    const facil = !m.mazo.length && m.vistas.length < 2 && m.cols.every((c) => c.every((k) => k.abierta)); bFin.textContent = facil ? 'Acabar sola' : 'Terminar'; bFin.classList.toggle('ya', facil);
    marca();
  };
  const marca = () => { marcador.textContent = `${Math.floor(seg / 60)}:${String(Math.floor(seg % 60)).padStart(2, '0')}  ·  ${jug} ${jug === 1 ? 'jugada' : 'jugadas'}  ·  ${subidas(m)} de 52`; };
  const reloj = setInterval(() => { if (empezado && vivo && !document.hidden && subidas(m) < 52) { seg++; marca(); } }, 1000);
  const fin = () => { if (!vivo) return; const n = subidas(m), acabado = n === 52; vivo = false; clearInterval(reloj); if (acabado) { o.audio.bien(); cartas.forEach((c, i) => { c.style.transition = 'transform 1s cubic-bezier(.3,-.3,.6,1)'; c.style.transitionDelay = `${(i % 13) * 45}ms`; c.style.zIndex = String(60 + (i % 13)); c.style.transform = `translate(${Math.random() * W()}px,${el.clientHeight + 90}px) rotate(${Math.random() * 500 - 250}deg)`; }); } setTimeout(() => o.onFin({ puntos: puntosSolitario(acabado, seg, n), acabado, segundos: seg, cartas: n }), acabado ? 1500 : 150); };
  const hecha = (f: () => void) => { atras.push(copia(m)); f(); jug++; empezado = true; coloca(); if (subidas(m) === 52) fin(); };
  const juega = (a: Origen, d: Destino) => { const v = cartasDe(m, a); hecha(() => mueve(m, a, d)); v.forEach((k, i) => { cartas[k].style.zIndex = String(80 + i); }); setTimeout(() => vivo && coloca(), 210); if (d.a === 'base') o.audio.nota(60 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 24][m.bases[d.i].length - 1], 0.35); else o.audio.golpe(1900, 0.06, 0.32); };
  /** De dónde es una carta que se puede coger. */
  const donde = (v: number): Origen | null => { if (m.vistas[m.vistas.length - 1] === v) return { de: 'vistas' }; for (let i = 0; i < 4; i++) if (m.bases[i][m.bases[i].length - 1] === v) return { de: 'base', i }; for (let i = 0; i < 7; i++) { const j = m.cols[i].findIndex((k) => k.v === v); if (j >= 0) return m.cols[i][j].abierta ? { de: 'col', i, j } : null; } return null; };
  const destinos: Destino[] = [...[0, 1, 2, 3].map((i): Destino => ({ a: 'base', i })), ...[0, 1, 2, 3, 4, 5, 6].map((i): Destino => ({ a: 'col', i }))];
  let coge: { o: Origen; l: number[]; x: number; y: number; movida: boolean; id: number } | null = null;
  const baja = (e: PointerEvent) => {
    if (!vivo || solo || coge || (e.target as HTMLElement).closest('button')) return;
    o.audio.despertar(); e.preventDefault();
    const b = el.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    if (px > X(6) - 6 && py > g.y0 - 8 && py < g.y0 + g.h + 8) { if (m.mazo.length || m.vistas.length) { o.audio.golpe(2600, 0.05, 0.3); hecha(() => saca(m)); } return; }
    const c = (e.target as HTMLElement).closest<HTMLElement>('.sol-c'), a = c ? donde(Number(c.dataset.v)) : null; if (!a) return;
    coge = { o: a, l: cartasDe(m, a), x: e.clientX, y: e.clientY, movida: false, id: e.pointerId };
  };
  const va = (e: PointerEvent) => {
    if (!coge || e.pointerId !== coge.id) return;
    const dx = e.clientX - coge.x, dy = e.clientY - coge.y;
    if (!coge.movida && Math.hypot(dx, dy) < 7) return;
    coge.movida = true; coge.l.forEach((v, i) => { const [a, b] = pos.get(v)!; cartas[v].classList.add('va'); cartas[v].style.zIndex = String(100 + i); cartas[v].style.transform = `translate(${a + dx}px,${b + dy}px)`; });
  };
  const sube = (e: PointerEvent) => {
    if (!coge || e.pointerId !== coge.id) return;
    const { o: a, l, movida } = coge, dx = e.clientX - coge.x, dy = e.clientY - coge.y; coge = null; l.forEach((v) => cartas[v].classList.remove('va'));
    if (!vivo) return;
    const validos = destinos.filter((d) => cabe(m, a, d)); let d: Destino | undefined;
    if (movida && e.type !== 'pointercancel') {
      const [x0, y0] = pos.get(l[0])!, cx = x0 + dx, cy = y0 + dy; let mejor = g.w * 1.15;
      for (const q of validos) { const c = q.a === 'col' ? m.cols[q.i] : [], tx = X(q.i), ty = q.a === 'base' ? g.y0 : g.y1 + (c.length ? saltos(q.i)[c.length - 1] + 18 : 0), s = Math.hypot(tx - cx, (ty - cy) * 0.6); if (s < mejor) { mejor = s; d = q; } }
    } else if (!movida && a.de !== 'base') d = validos.find((q) => q.a === 'base') ?? validos.find((q) => q.a === 'col' && m.cols[q.i].length) ?? validos[0];
    if (d) juega(a, d);
    else { coloca(); if (!movida) { const c = cartas[l[0]]; const [x1, y1] = pos.get(l[0])!; c.animate?.([0, -5, 5, -3, 0].map((k) => ({ transform: `translate(${x1 + k}px,${y1}px)` })), 220); } }
  };
  el.addEventListener('pointerdown', baja); window.addEventListener('pointermove', va); window.addEventListener('pointerup', sube); window.addEventListener('pointercancel', sube);
  bDeshacer.onclick = () => { const p = atras.pop(); if (p && vivo) { m = p; jug++; coloca(); o.audio.golpe(1500, 0.06, 0.25); } };
  bPista.onclick = () => { if (solo) return; const l = jugadas(m)[0], q = l ? cartasDe(m, l[0]).map((v) => cartas[v]) : m.mazo.length ? [cartas[m.mazo[m.mazo.length - 1]]] : [huecos[4]]; for (const c of q) { c.classList.remove('pista'); void c.offsetWidth; c.classList.add('pista'); setTimeout(() => c.classList.remove('pista'), 1700); } };
  bFin.onclick = () => { if (!bFin.classList.contains('ya')) return fin(); if (solo) return; solo = true; o.audio.despertar(); const paso = () => { if (!vivo) return; const l = jugadas(m).find(([, d]) => d.a === 'base'); if (l) { juega(...l); setTimeout(paso, 85); } else solo = false; }; paso(); };
  const ro = new ResizeObserver(() => { if (vivo) { mide(); coloca(); } }); ro.observe(el); mide(); coloca();
  if ((window as { __juntiPruebas?: boolean }).__juntiPruebas) (window as unknown as Record<string, unknown>).__sol = { mesa: () => m, pon: (q: Mesa) => { m = q; coloca(); }, pos };
  return { parar: () => { vivo = false; clearInterval(reloj); ro.disconnect(); window.removeEventListener('pointermove', va); window.removeEventListener('pointerup', sube); window.removeEventListener('pointercancel', sube); el.remove(); } };
}
