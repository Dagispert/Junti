// Las reglas de «Los pueblos» (estrategia por turnos), sin nada de dibujo: así
// se pueden probar solas y la partida se guarda tal cual en un texto.
// El mapa es un espejo en cuatro: nadie empieza mejor que nadie. No hay azar
// después de repartir, no se elimina a nadie y son doce turnos.

import { azarDe } from './comun';

export const COL = 9, FIL = 13, N = COL * FIL, TURNOS = 12;
export type Terreno = 0 | 1 | 2 | 3; // hierba, bosque, montaña, agua
export type Tipo = 0 | 1 | 2 | 3; // caminante, bici, paraguas, globos
export const TIPOS = [
  { nombre: 'Caminante', cuesta: 2, anda: 1, lejos: 1, moja: 6, aguanta: 1, vida: 10, que: 'Va a pie y sirve para todo' },
  { nombre: 'Bici', cuesta: 3, anda: 2, lejos: 1, moja: 5, aguanta: 0, vida: 8, que: 'Llega el doble de lejos' },
  { nombre: 'Paraguas', cuesta: 3, anda: 1, lejos: 1, moja: 4, aguanta: 3, vida: 14, que: 'Se moja muy poco: para defender' },
  { nombre: 'Lanzaglobos', cuesta: 4, anda: 1, lejos: 2, moja: 7, aguanta: 0, vida: 7, que: 'Moja desde dos casillas' },
] as const;
export const RECURSO = [{ nombre: 'fruta', cuesta: 2, da: 1 }, { nombre: 'setas', cuesta: 2, da: 1 }, { nombre: 'cristales', cuesta: 4, da: 2 }, { nombre: 'peces', cuesta: 2, da: 1 }] as const;
export type Carta = 'taller' | 'cesta' | 'campo' | 'visita' | 'fiesta' | 'feria';
export const CARTAS: Record<Carta, { nombre: string; que: string }> = {
  taller: { nombre: 'Un taller', que: 'Una estrella más en cada turno' }, cesta: { nombre: 'Una cesta', que: '5 estrellas ahora mismo' },
  campo: { nombre: 'Más campo', que: 'El pueblo llega una casilla más lejos' }, visita: { nombre: 'Una visita', que: 'Se te une un lanzaglobos, gratis' },
  fiesta: { nombre: 'Una fiesta', que: '100 puntos' }, feria: { nombre: 'Un gran mercado', que: 'Dos estrellas más en cada turno' },
};
export type Pueblo = { i: number; de: number; nivel: number; crece: number; capital: boolean; plaza: boolean; nombre: string; extra: number; radio: number };
export type Unidad = { id: number; de: number; tipo: Tipo; i: number; vida: number; movio: boolean; actuo: boolean };
export type Estado = {
  turno: number; toca: number; estrellas: number[]; T: Terreno[]; R: boolean[]; P: Pueblo[]; U: Unidad[]; visto: boolean[];
  /** quién se está secando y en qué turno vuelve */
  casa: { de: number; tipo: Tipo; vuelve: number }[];
  /** último turno en que uno mojó a otro */
  pique: number[][]; extra: number[]; elige: { p: number; ops: [Carta, Carta] } | null; id: number; fin: boolean;
};
export type Suceso = { t: 'mueve'; id: number; ruta: number[] } | { t: 'moja'; a: number; d: number; n: number; de: number; en: number } | { t: 'casa'; id: number; i: number } | { t: 'une'; p: number; de: number; antes: number } | { t: 'crece'; p: number } | { t: 'recoge'; i: number; p: number } | { t: 'llega'; id: number } | { t: 'ocupa'; p: number; de: number } | { t: 'ferias'; con: number[]; de: number } | { t: 'plaza'; de: number; n: number };

export const xy = (i: number): [number, number] => [i % COL, Math.floor(i / COL)];
export const lejos = (a: number, b: number) => { const [x, y] = xy(a), [u, v] = xy(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
const VEC = Array.from({ length: N }, (_, i) => { const [x, y] = xy(i), l: number[] = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && x + a >= 0 && x + a < COL && y + b >= 0 && y + b < FIL) l.push(x + a + (y + b) * COL); return l; });
const VEC2 = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => j).filter((j) => j !== i && lejos(i, j) < 3));
export const unidadEn = (S: Estado, i: number) => S.U.find((u) => u.i === i);
export const puebloEn = (S: Estado, i: number) => S.P.findIndex((p) => p.i === i);
const NOMBRES = ['Villaluz', 'Peñaclara', 'Riofresco', 'Sotolindo', 'Vallebrisa', 'Montecanto', 'Puertosol', 'Fuentenube', 'Campoalegre', 'Olmoviejo', 'Lagoquieto', 'Valdeluna', 'Rocamiel', 'Prados Altos', 'Arenales'];

export function repartirMapa(semilla: number): Estado {
  const az = azarDe(semilla ^ 0x9eb105);
  const espejo = (x: number, y: number) => [...new Set([[x, y], [COL - 1 - x, y], [x, FIL - 1 - y], [COL - 1 - x, FIL - 1 - y]].map(([a, b]) => a + b * COL))];
  const uno = (l: number[]) => l[Math.floor(az() * l.length)];
  for (;;) {
    const cap = [1, uno([1, 2])], sitios = [az() < 0.5 ? [3, uno([0, 1, 2])] : [uno([0, 1]), uno([4, 5])], [uno([2, 3]), 4], [4, 6]], pueblos = [...espejo(cap[0], cap[1]), ...sitios.flatMap(([x, y]) => espejo(x, y))];
    if (pueblos.some((a, i) => pueblos.some((b, j) => j > i && lejos(a, b) < 2))) continue;
    const T = new Array<Terreno>(N).fill(0), R = new Array<boolean>(N).fill(false);
    for (let y = 0; y <= 6; y++) for (let x = 0; x <= 4; x++) { const q = az(), t = (q < 0.5 ? 0 : q < 0.73 ? 1 : q < 0.86 ? 2 : 3) as Terreno, r = az() < [0.58, 0.68, 0.75, 0.75][t]; for (const i of espejo(x, y)) { T[i] = t; R[i] = r; } }
    for (const i of pueblos) { T[i] = 0; R[i] = false; } for (let i = 0; i < N; i++) if (!pueblos.some((p) => lejos(p, i) < 2)) R[i] = false;
    // se tiene que poder llegar a todas partes, y al empezar tiene que haber qué hacer
    const c0 = cap[0] + cap[1] * COL, va = new Set([c0]), cola = [c0]; while (cola.length) for (const j of VEC[cola.shift()!]) if (T[j] !== 3 && !va.has(j)) { va.add(j); cola.push(j); }
    const cerca = VEC[c0].filter((i) => R[i]), agua = VEC[c0].filter((i) => T[i] === 3).length;
    if (pueblos.some((p) => !va.has(p)) || cerca.filter((i) => T[i] !== 2).length < 3 || agua > 3) continue;
    // tú, abajo a la izquierda
    const caps = [cap[0] + (FIL - 1 - cap[1]) * COL, COL - 1 - cap[0] + (FIL - 1 - cap[1]) * COL, c0, COL - 1 - cap[0] + cap[1] * COL], nom = [...NOMBRES].sort(() => az() - 0.5);
    const P: Pueblo[] = pueblos.map((i, k) => ({ i, de: caps.indexOf(i), nivel: 1, crece: 0, capital: caps.includes(i), plaza: i === PLAZA, nombre: i === PLAZA ? 'La Plaza' : nom[k], extra: 0, radio: 1 }));
    const S: Estado = { turno: 1, toca: 0, estrellas: [5, 5, 5, 5], T, R, P, U: caps.map((i, de) => ({ id: de + 1, de, tipo: 0 as Tipo, i, vida: 10, movio: false, actuo: false })), visto: new Array(N).fill(false), casa: [], pique: [0, 1, 2, 3].map(() => [-9, -9, -9, -9]), extra: [0, 0, 0, 0], elige: null, id: 9, fin: false };
    descubre(S); return S;
  }
}
/** Lo que ves: dos casillas alrededor de tu gente y tus pueblos. Devuelve si hay algo nuevo. */
export function descubre(S: Estado) { let n = false; const ve = (i: number, d: number) => { for (let j = 0; j < N; j++) if (!S.visto[j] && lejos(i, j) <= d) { S.visto[j] = true; n = true; } }; for (const u of S.U) if (!u.de) ve(u.i, 2); for (const p of S.P) if (!p.de) ve(p.i, 2); return n; }
/** De qué pueblo es cada casilla (−1, de nadie). A igual distancia de dos personas, no es de ninguna: si no, saldría ganando siempre el mismo lado. */
export function tierras(S: Estado) { return Array.from({ length: N }, (_, i) => { let k = -1, d = 9; S.P.forEach((p, j) => { const l = lejos(p.i, i); if (p.de < 0 || l > p.radio) return; if (l < d) { d = l; k = j; } else if (l === d && k !== -1 && S.P[k].de !== p.de) k = -1; }); return k; }); }
export const enPaz = (S: Estado, a: number, b: number) => S.turno - Math.max(S.pique[a][b], S.pique[b][a]) > 3;
/** Con quién hay feria: tierras vecinas (como mucho, una casilla en medio), y llevar tres turnos sin mojarse. */
export function ferias(S: Estado, j: number, t = tierras(S)) { const l = new Set<number>(); for (let i = 0; i < N; i++) if (t[i] >= 0 && S.P[t[i]].de === j) for (const v of VEC2[i]) if (t[v] >= 0 && S.P[t[v]].de !== j && enPaz(S, j, S.P[t[v]].de)) l.add(S.P[t[v]].de); return [...l]; }
export function puntos(S: Estado, j: number, t = tierras(S)) { let n = S.extra[j]; for (const p of S.P) if (p.de === j) n += 60 + p.nivel * 40 ; for (const k of t) if (k >= 0 && S.P[k].de === j) n += 5; return n; }
export const PLAZA = 4 + 6 * COL;
/** La Plaza no es de nadie: quiénes tienen a alguien en ella o al lado. */
export const enPlaza = (S: Estado) => [0, 1, 2, 3].filter((j) => S.U.some((u) => u.de === j && lejos(u.i, PLAZA) < 2));
/** Puntos por estar: 10, y 5 más por cada otra persona del grupo que esté allí. */
export const valePlaza = (n: number) => 5 + 5 * n;
/** Quien va por detrás tiene el viento a favor: dos estrellas más. */
export const viento = (S: Estado, j: number) => { if (S.turno < 4) return 0; const l = [0, 1, 2, 3].map((i) => puntos(S, i)), m = Math.min(...l); return l[j] === m && l.filter((v) => v === m).length === 1 ? 2 : 0; };
export const gana = (S: Estado, j: number) => S.P.reduce((n, p) => n + (p.de === j ? p.nivel + p.extra + (p.capital ? 1 : 0) : 0), 0) + ferias(S, j).length + (enPlaza(S).includes(j) ? 1 : 0) + viento(S, j);
export const caben = (S: Estado, j: number) => 2 + S.P.filter((p) => p.de === j).length;
export const cuantos = (S: Estado, j: number) => S.U.filter((u) => u.de === j).length + S.casa.filter((c) => c.de === j).length;

/** Adónde puede ir, y por dónde. El bosque y la montaña frenan. */
export function alcance(S: Estado, u: Unidad) {
  const r = new Map<number, number[]>([[u.i, []]]), ocupa = new Map(S.U.map((v) => [v.i, v])); if (u.movio || u.actuo) { r.delete(u.i); return r; }
  let borde = [u.i]; for (let d = 0; d < TIPOS[u.tipo].anda; d++) { const sig: number[] = []; for (const i of borde) { if (i !== u.i && (S.T[i] === 1 || S.T[i] === 2)) continue; for (const j of VEC[i]) { if (r.has(j) || S.T[j] === 3) continue; const v = ocupa.get(j), p = puebloEn(S, j); if ((v && v.de !== u.de) || (p >= 0 && S.P[p].capital && S.P[p].de !== u.de)) continue; r.set(j, [...r.get(i)!, j]); sig.push(j); } } borde = sig; }
  for (const i of [...r.keys()]) if (ocupa.has(i)) r.delete(i); return r;
}
export const blancos = (S: Estado, u: Unidad) => (u.actuo ? [] : S.U.filter((v) => v.de !== u.de && lejos(v.i, u.i) <= TIPOS[u.tipo].lejos));
const abrigo = (S: Estado, d: Unidad) => TIPOS[d.tipo].aguanta + (S.T[d.i] === 1 || S.T[d.i] === 2 ? 1 : 0) + (S.P.some((p) => p.i === d.i && p.de === d.de) ? 2 : 0);
const fuerza = (S: Estado, a: Unidad, d: Unidad, vida = a.vida) => Math.max(1, Math.round(TIPOS[a.tipo].moja * (0.5 + (0.5 * vida) / TIPOS[a.tipo].vida)) - abrigo(S, d));
/** Lo que va a pasar, exacto: aquí no hay suerte. */
export function cuenta(S: Estado, a: Unidad, d: Unidad) { const hace = Math.min(d.vida, fuerza(S, a, d)), queda = d.vida - hace; return { hace, recibe: queda > 0 && lejos(a.i, d.i) === 1 ? Math.min(a.vida, Math.max(1, Math.round(fuerza(S, d, a, queda) * 0.6))) : 0, fuera: queda <= 0 }; }

const entra = (S: Estado, u: Unidad, ev: Suceso[]) => { const p = puebloEn(S, u.i); if (p < 0 || S.P[p].de === u.de || S.P[p].plaza) return; if (S.P[p].de < 0) { ev.push({ t: 'une', p, de: u.de, antes: -1 }); S.P[p].de = u.de; u.actuo = u.movio = true; } else { u.actuo = u.movio = true; ev.push({ t: 'ocupa', p, de: u.de }); } };
export function mover(S: Estado, u: Unidad, i: number): Suceso[] { const ruta = alcance(S, u).get(i); if (!ruta) return []; const ev: Suceso[] = [{ t: 'mueve', id: u.id, ruta: [u.i, ...ruta] }]; u.i = i; u.movio = true; entra(S, u, ev); if (!u.de) descubre(S); return ev; }
const aCasa = (S: Estado, u: Unidad, ev: Suceso[]) => { ev.push({ t: 'casa', id: u.id, i: u.i }); S.U = S.U.filter((v) => v !== u); S.casa.push({ de: u.de, tipo: u.tipo, vuelve: S.turno + 3 }); };
export function mojar(S: Estado, a: Unidad, d: Unidad): Suceso[] {
  const c = cuenta(S, a, d), ev: Suceso[] = [{ t: 'moja', a: a.id, d: d.id, n: c.hace, de: a.i, en: d.i }]; a.actuo = a.movio = true; S.pique[a.de][d.de] = S.turno; d.vida -= c.hace; const era = d.i, cerca = lejos(a.i, d.i) === 1;
  if (d.vida <= 0) { aCasa(S, d, ev); const p = puebloEn(S, era); if (cerca && TIPOS[a.tipo].lejos === 1 && !(p >= 0 && S.P[p].capital && S.P[p].de !== a.de)) { ev.push({ t: 'mueve', id: a.id, ruta: [a.i, era] }); a.i = era; entra(S, a, ev); if (!a.de) descubre(S); } }
  else if (c.recibe) { ev.push({ t: 'moja', a: d.id, d: a.id, n: c.recibe, de: d.i, en: a.i }); a.vida -= c.recibe; if (a.vida <= 0) aCasa(S, a, ev); }
  return ev;
}
export const sePuedeRecoger = (S: Estado, j: number, i: number, t = tierras(S)) => S.R[i] && t[i] >= 0 && S.P[t[i]].de === j && S.P[t[i]].nivel < 5;
export function recoger(S: Estado, i: number): Suceso[] {
  const k = tierras(S)[i], p = S.P[k], r = RECURSO[S.T[i]]; S.estrellas[p.de] -= r.cuesta; S.R[i] = false; S.extra[p.de] += 5; p.crece += r.da; const ev: Suceso[] = [{ t: 'recoge', i, p: k }];
  if (p.crece > p.nivel) { p.crece -= p.nivel + 1; p.nivel++; S.elige = { p: k, ops: ([['taller', 'cesta'], ['campo', 'visita'], ['fiesta', 'feria'], ['fiesta', 'cesta']] as [Carta, Carta][])[p.nivel - 2] }; ev.push({ t: 'crece', p: k }); } return ev;
}
const nueva = (S: Estado, de: number, tipo: Tipo, cerca: number): Suceso[] => { const i = [cerca, ...VEC[cerca]].find((j) => !unidadEn(S, j) && S.T[j] !== 3 && (j === cerca || puebloEn(S, j) < 0)); if (i === undefined) return []; const u: Unidad = { id: S.id++, de, tipo, i, vida: TIPOS[tipo].vida, movio: true, actuo: true }; S.U.push(u); if (!de) descubre(S); return [{ t: 'llega', id: u.id }]; };
export function elegir(S: Estado, c: Carta): Suceso[] { const p = S.P[S.elige!.p]; S.elige = null; if (c === 'taller') p.extra++; if (c === 'feria') p.extra += 2; if (c === 'cesta') S.estrellas[p.de] += 5; if (c === 'fiesta') S.extra[p.de] += 100; if (c === 'campo') { p.radio = 2; if (!p.de) descubre(S); } return c === 'visita' ? nueva(S, p.de, 3, p.i) : []; }
export const sePuedeLlamar = (S: Estado, p: Pueblo, t: Tipo) => S.estrellas[p.de] >= TIPOS[t].cuesta && !unidadEn(S, p.i) && cuantos(S, p.de) < caben(S, p.de);
export function llamar(S: Estado, p: Pueblo, t: Tipo): Suceso[] { S.estrellas[p.de] -= TIPOS[t].cuesta; return nueva(S, p.de, t, p.i); }

/** Acaba el turno de quien toca y empieza el siguiente: cobra, se secan, vuelven y se unen los pueblos ocupados. */
export function pasar(S: Estado): Suceso[] {
  const ev: Suceso[] = []; for (const u of S.U) if (u.de === S.toca && !u.movio && !u.actuo) u.vida = Math.min(TIPOS[u.tipo].vida, u.vida + 3);
  S.toca = (S.toca + 1) % 4; if (!S.toca) { if (S.turno >= TURNOS) { S.fin = true; return ev; } S.turno++; }
  const j = S.toca; for (const u of S.U) if (u.de === j) { u.movio = u.actuo = false; const p = puebloEn(S, u.i); if (p >= 0 && S.P[p].de !== j && !S.P[p].plaza) { ev.push({ t: 'une', p, de: j, antes: S.P[p].de }); S.P[p].de = j; } }
  if (S.turno > 1) { S.estrellas[j] += gana(S, j); const f = ferias(S, j); S.extra[j] += f.length * 5; if (f.length) ev.push({ t: 'ferias', con: f, de: j }); const z = enPlaza(S); if (z.includes(j)) { S.extra[j] += valePlaza(z.length); ev.push({ t: 'plaza', de: j, n: z.length }); } }
  for (const c of S.casa.filter((q) => q.de === j && q.vuelve <= S.turno)) { const e = nueva(S, j, c.tipo, S.P.find((p) => p.capital && p.de === j)!.i); if (e.length) { S.casa.splice(S.casa.indexOf(c), 1); ev.push(...e); } }
  if (!j) descubre(S); return ev;
}

/** Cómo juega el ordenador, paso a paso. «brio»: 0 tranquilo, 1 peleón. */
export function* juega(S: Estado, brio: number): Generator<Suceso[]> {
  const j = S.toca, guerra = (o: number) => !enPaz(S, j, o) || (brio > 0.6 && S.turno > 4 && S.turno % 3 === 0), decide = function* () { while (S.elige) { const o = S.elige.ops; yield elegir(S, o.includes('taller') ? (S.turno < 9 ? 'taller' : 'cesta') : o.includes('campo') ? (brio > 0.6 ? 'visita' : 'campo') : 'fiesta'); } };
  const gasta = function* () { for (let v = 0; v < 12; v++) { const t = tierras(S), l = S.R.map((_, i) => i).filter((i) => sePuedeRecoger(S, j, i, t) && RECURSO[S.T[i]].cuesta <= S.estrellas[j]); if (!l.length) break; const q = (i: number) => { const p = S.P[t[i]]; return (p.nivel + 1 - p.crece) * 2 + RECURSO[S.T[i]].cuesta / RECURSO[S.T[i]].da + p.nivel; }; l.sort((a, b) => q(a) - q(b)); yield recoger(S, l[0]); yield* decide(); } };
  const llama = function* (max: number) { for (const p of S.P) { if (p.de !== j || cuantos(S, j) >= max) continue; const riesgo = S.U.some((u) => u.de !== j && lejos(u.i, p.i) < 3 && !enPaz(S, j, u.de)), t: Tipo = riesgo ? 2 : S.turno < 5 && S.estrellas[j] >= 3 ? 1 : brio > 0.6 && S.estrellas[j] > 4 ? 3 : 0; if (sePuedeLlamar(S, p, t)) yield llamar(S, p, t); } };
  const libres = () => S.P.filter((p) => p.de < 0 && !p.plaza).length;
  for (const id of S.U.filter((u) => u.de === j).map((u) => u.id)) {
    for (let v = 0; v < 2; v++) {
      const u = S.U.find((q) => q.id === id); if (!u) break; let mejor = 0.5, haz: (() => Suceso[]) | null = null;
      for (const d of blancos(S, u)) { const c = cuenta(S, u, d), en = S.P.some((p) => p.de === j && lejos(p.i, d.i) < 2), vale = (c.fuera ? 9 : 0) + c.hace - c.recibe * 1.1 + (en ? 3 : 0); if ((guerra(d.de) || (S.P.some((p) => p.de === j && p.i === d.i))) && c.recibe < u.vida && vale > mejor) { mejor = vale; haz = () => mojar(S, u, d); } }
      const metas = S.P.filter((p) => (p.plaza ? !S.U.some((q) => q.de === j && q !== u && lejos(q.i, PLAZA) < 2) : p.de < 0) || (p.de !== j && !p.plaza && !p.capital && guerra(p.de))), ya = new Set(S.U.filter((q) => q.de === j && q !== u).map((q) => q.i)), dist = (a: number) => Math.min(9, ...metas.map((m) => pasos(S, a, m.i) + (m.plaza ? 3 : m.de < 0 ? 0 : 2.5) + ([...ya].some((q) => lejos(q, m.i) < lejos(a, m.i)) ? 2 : 0))), d0 = metas.length ? dist(u.i) : 0;
      if (!u.movio) for (const i of alcance(S, u).keys()) { const p = puebloEn(S, i); let q = metas.length ? (d0 - dist(i)) * 2 : 0; if (p >= 0 && S.P[p].de < 0 && !S.P[p].plaza) q = 40; else if (p >= 0 && S.P[p].de !== j && !S.P[p].plaza) { if (!guerra(S.P[p].de)) continue; q = 14; } if (q > mejor) { mejor = q; haz = () => mover(S, u, i); } }
      if (!haz) break; yield haz();
    }
  }
  yield* decide(); if (libres() && S.turno < 8) yield* llama(Math.min(caben(S, j), 4)); yield* gasta(); yield* llama(brio > 0.6 ? caben(S, j) : 3 + (S.U.some((u) => u.de !== j && !enPaz(S, j, u.de)) ? 2 : 0));
}
const camino = new Map<string, number[]>();
/** Pasos por tierra entre dos casillas (se recuerda, el mapa no cambia). */
function pasos(S: Estado, a: number, b: number) { const k = S.T.join('') + b; let d = camino.get(k); if (!d) { d = new Array(N).fill(99); d[b] = 0; const q = [b]; while (q.length) { const i = q.shift()!; for (const v of VEC[i]) if (S.T[v] !== 3 && d[v] === 99) { d[v] = d[i] + 1; q.push(v); } } if (camino.size > 60) camino.clear(); camino.set(k, d); } return d[a]; }
export const BRIOS = [0.5, 0.8, 0.2, 0.5];
