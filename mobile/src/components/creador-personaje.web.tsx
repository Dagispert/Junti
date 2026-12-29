// El creador de personaje: arriba, el personaje vivo (se gira con el dedo y te
// sigue con la mirada); abajo, las opciones, cada una dibujada con tu propio
// personaje. La cámara se acerca a lo que estás cambiando.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import type { CreadorProps } from './creador-personaje';
import { cargarPiezas, dibujarPersonaje, entrePoses, poseDe, QUIETO, SUELO, type Gesto, type Pose } from '@/personaje/marioneta';
import { ABAJOS, ABIERTAS, alAzar, ARRIBAS, BAJOS, BARBAS, CALZADOS, CEJAS, CUELLOS, ESPALDAS, ESTAMPADOS, FORMAS, FORMAS_OJOS, GAFAS, GORROS, JOYAS, LABIOS, MONTURAS, NARICES, OJOS, PEINADOS, PELOS, PIELES, TELAS, type Personaje } from '@/personaje/tipos';

type Seccion = 'cuerpo' | 'cara' | 'ojos' | 'pelo' | 'ropa' | 'extras';
type Vista = { y: number; alto: number };
// centro (en medidas del personaje) y cuánto se ve de alto
const VISTAS: Record<Seccion | 'fin', Vista> = {
  cuerpo: { y: 330, alto: 1480 }, cara: { y: -125, alto: 500 }, ojos: { y: -140, alto: 420 }, pelo: { y: -90, alto: 660 }, ropa: { y: 330, alto: 1480 }, extras: { y: -165, alto: 560 }, fin: { y: 285, alto: 1740 },
};
const SECCIONES: [Seccion, string, ReactNode][] = [
  ['cuerpo', 'Cuerpo', <><circle key="a" cx="12" cy="5" r="2.6" /><path key="b" d="M6.5 11.5c3.5-1.6 7.5-1.6 11 0M12 10.5v5M12 15.5l-3 6M12 15.5l3 6" /></>],
  ['cara', 'Cara', <><path key="a" d="M5 10a7 7 0 0 1 14 0c0 6-3.6 11-7 11S5 16 5 10Z" /><path key="b" d="M9.5 15.5c1.5 1.2 3.5 1.2 5 0M9.5 10.5v.01M14.5 10.5v.01" /></>],
  ['ojos', 'Ojos', <><path key="a" d="M2.5 12.5S6 6.5 12 6.5s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle key="b" cx="12" cy="12.5" r="3" /></>],
  ['pelo', 'Pelo', <><path key="a" d="M5 20c-2-9 0-17 7-17s9 8 7 17" /><path key="b" d="M8.5 20c-1-5-.5-9 3.5-10.5 1 2 2.5 3 4 3.5.500 2.5.300 4.5-.500 7" /></>],
  ['ropa', 'Ropa', <path key="a" d="M8.5 3.5 3 7l2 4 2.5-1V20.5h9V10l2.5 1 2-4-5.5-3.5a3.5 3.5 0 0 1-7 0Z" />],
  ['extras', 'Extras', <><circle key="a" cx="6.5" cy="13.5" r="3.8" /><circle key="b" cx="17.5" cy="13.5" r="3.8" /><path key="c" d="M10.3 13c1-1 2.4-1 3.4 0" /></>],
];
const NOMBRES: Record<string, string> = {
  no: 'Sin nada', ovalada: 'Ovalada', redonda: 'Redonda', cuadrada: 'Cuadrada', fina: 'Fina', corazon: 'Corazón', larga: 'Larga', pequena: 'Pequeña', media: 'Media', ancha: 'Ancha', chata: 'Chata',
  grandes: 'Grandes', medios: 'Medianos', rasgados: 'Rasgados', almendra: 'Almendra', redondos: 'Redondos', arqueadas: 'Arqueadas', rectas: 'Rectas', gruesas: 'Gruesas', finas: 'Finas', pobladas: 'Pobladas',
  dias: 'De días', bigote: 'Bigote', perilla: 'Perilla', barba: 'Barba', largo: 'Largo', flequillo: 'Con flequillo', melena: 'Melena', rizos: 'Rizos', afro: 'Afro', tupe: 'Tupé', raya: 'Raya al lado', rizado: 'Rizado corto', coleta: 'Coleta', mono: 'Moño', monitos: 'Dos moños', trenzas: 'Trenzas', cresta: 'Cresta', panuelo: 'Pañuelo', rapado: 'Rapado', calvo: 'Sin pelo',
  camiseta: 'Camiseta', tirantes: 'Tirantes', polo: 'Polo', jersey: 'Jersey', cisne: 'Cuello alto', sudadera: 'Sudadera', camisa: 'Camisa', cazadora: 'Cazadora', americana: 'Americana', vestido: 'Vestido',
  liso: 'Liso', rayas: 'Rayas', cuadros: 'Cuadros', lunares: 'Lunares', estrella: 'Estrella', rayo: 'Rayo', flor: 'Flor', sonrisa: 'Sonrisa',
  vaquero: 'Vaquero', ancho: 'Ancho', pitillo: 'Pitillo', chandal: 'Chándal', peto: 'Peto', corto: 'Corto', falda: 'Falda', faldaLarga: 'Falda larga', zapatilla: 'Zapatillas', bota: 'Botas', mocasin: 'Mocasines',
  redondas: 'Redondas', cuadradas: 'Cuadradas', gato: 'De gato', aviador: 'Aviador', sol: 'De sol', lana: 'Gorro', gorra: 'Gorra', sombrero: 'Sombrero', diadema: 'Diadema', lazo: 'Lazo', cascos: 'Cascos',
  collar: 'Collar', bufanda: 'Bufanda', pajarita: 'Pajarita', mochila: 'Mochila', bandolera: 'Bandolera', capa: 'Capa',
};
const MOVIMIENTOS: [Gesto, string][] = [['celebra', 'Celebra'], ['saluda', 'Saluda'], ['baila', 'Baila'], ['anda', 'Anda'], ['gira', 'Da una vuelta'], ['rie', 'Se ríe'], ['habla', 'Habla'], ['piensa', 'Piensa'], ['aplaude', 'Aplaude'], ['guina', 'Guiña un ojo'], ['sorpresa', 'Se sorprende'], ['estira', 'Se estira'], ['espera', 'Descansa']];
/** lo que hace al tocarlo, y cuánto dura */
const TOQUES: [Gesto, number][] = [['saluda', 2.2], ['rie', 1.9], ['guina', 2.1], ['celebra', 1.9], ['sorpresa', 2.4], ['baila', 3.3], ['gira', 3.2]];
const FONDOS = ['#F6C98F', '#F2B8A0', '#A9D6CF', '#B5CDEB', '#F3D77E', '#C5D9A4'];
const mezcla = (a: Vista, b: Vista, k: number): Vista => ({ y: a.y + (b.y - a.y) * k, alto: a.alto + (b.alto - a.alto) * k });

/** Las miniaturas se pintan de una en una para no parar la pantalla. */
const cola = new Map<HTMLCanvasElement, () => void>();
let andando = false;
function encolar(c: HTMLCanvasElement, f: () => void) {
  cola.set(c, f);
  if (andando) return;
  andando = true;
  const paso = () => {
    const ini = performance.now();
    for (const [k, g] of cola) { cola.delete(k); g(); if (performance.now() - ini > 9) break; }
    if (cola.size) requestAnimationFrame(paso); else andando = false;
  };
  requestAnimationFrame(paso);
}

function Mini({ p, vista, ancho = 76, alto = 76, giro = 0 }: { p: Personaje; vista: Vista; ancho?: number; alto?: number; giro?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), clave = JSON.stringify(p);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    encolar(c, () => {
      const d = 2, x = c.getContext('2d')!, e = (alto * d) / vista.alto;
      c.width = ancho * d; c.height = alto * d; x.imageSmoothingQuality = 'high';
      x.setTransform(e, 0, 0, e, (ancho * d) / 2, (alto * d) / 2 - vista.y * e);
      dibujarPersonaje(x, { ...p, alto: 0.5 }, { ...QUIETO, giro }, vista.y < 0);
    });
    return () => { cola.delete(c); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, vista.y, vista.alto, ancho, alto, giro]);
  return <canvas ref={ref} style={{ width: ancho, height: alto, display: 'block' }} aria-hidden />;
}

export function CreadorPersonaje({ inicial, tema: t, ruta, sonido, onCambio, onGuardar, onCerrar }: CreadorProps) {
  const [p, setP] = useState(inicial);
  const [antes, setAntes] = useState<Personaje[]>([]);
  const [sec, setSec] = useState<Seccion>('cuerpo');
  const [fin, setFin] = useState(false);
  const [gesto, setGesto] = useState<Gesto>('celebra');
  const [listas, setListas] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [intento, setIntento] = useState(0);
  const [pista, setPista] = useState(true);
  const lienzo = useRef<HTMLCanvasElement>(null), panel = useRef<HTMLDivElement>(null);
  const vivo = useRef({ p, sec, fin, gesto, campo: '' as string, cambio: -9, giro: 0, meta: 0, inercia: 0, toque: -99, mueve: 0, gestoToque: null as null | [Gesto, number, number], ultima: null as null | Pose, desde: null as null | Pose, corte: -9, clave: '', mira: [0, 0] as [number, number], vista: VISTAS.cuerpo, fiesta: -9, desliza: null as null | { x: number; m: number; ux: number; ut: number; lejos: boolean } });
  useEffect(() => { Object.assign(vivo.current, { p, sec, fin, gesto }); }, [p, sec, fin, gesto]);

  useEffect(() => {
    let sigue = true;
    cargarPiezas(ruta).then(() => sigue && setListas(true), () => sigue && setFallo(true));
    return () => { sigue = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intento]);

  const ahora = () => performance.now() / 1000;
  /** la vuelta entera más cercana: mirando de frente */
  const frente = (g: number) => Math.round(g / (2 * Math.PI)) * 2 * Math.PI;
  /** Cambia algo; los deslizadores no llenan el «deshacer» a cada paso. */
  const pon = useCallback((q: Partial<Personaje>, suave = false) => {
    const nuevo = { ...vivo.current.p, ...q };
    if (JSON.stringify(nuevo) === JSON.stringify(vivo.current.p)) return;
    if (!suave) { const viejo = vivo.current.p; setAntes((a) => [...a.slice(-30), viejo]); const s = vivo.current; s.cambio = ahora(); s.campo = Object.keys(q).length > 1 ? 'todo' : Object.keys(q)[0]; s.gestoToque = null; sonido?.('pop');
      if (s.campo === 'espalda' && q.espalda !== 'no' || s.campo === 'todo') { s.meta = frente(s.meta) + 2 * Math.PI; s.inercia = 0; s.toque = s.cambio; } else if (s.sec === 'cara' || s.sec === 'ojos') s.meta = frente(s.meta); }
    vivo.current.p = nuevo;
    setP(nuevo);
    onCambio?.(nuevo);
  }, [onCambio, sonido]);
  const deshacer = () => {
    const u = antes[antes.length - 1];
    if (!u) return;
    setAntes(antes.slice(0, -1)); vivo.current.p = u; vivo.current.cambio = ahora(); setP(u); onCambio?.(u); sonido?.('pop');
  };

  // el personaje vivo
  useEffect(() => {
    const c = lienzo.current;
    if (!c || !listas) return;
    const x = c.getContext('2d')!, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let id = 0, ultimo = 0;
    const cuadro = (ms: number) => {
      id = requestAnimationFrame(cuadro);
      if (ms - ultimo < 30 || document.hidden) return;
      ultimo = ms;
      const s = vivo.current, W = c.clientWidth, H = c.clientHeight, d = Math.min(2, devicePixelRatio || 1), T = ms / 1000;
      if (!W || !H) return;
      if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
      s.vista = mezcla(s.vista, VISTAS[s.fin ? 'fin' : s.sec], quieto ? 1 : 0.16);
      // el giro: con el dedo, con un poco de impulso al soltar, y al rato vuelve solo de frente
      if (!s.desliza) { s.meta += s.inercia; s.inercia *= 0.93; if (T - s.toque > 6 && !s.fin) s.meta += (frente(s.meta) - s.meta) * 0.08; }
      const antes = s.giro; s.giro += (s.meta - s.giro) * (quieto ? 1 : s.desliza ? 0.35 : 0.13);
      const gt = s.gestoToque, enToque = !!gt && T - gt[1] < gt[2];
      const clave = s.fin ? s.gesto : enToque ? gt![0] + gt![1] : 'espera';
      if (clave !== s.clave) { s.desde = s.ultima; s.corte = T; s.clave = clave; }
      const cerca = !s.fin && !enToque && s.vista.alto < 900;
      let q: Pose = quieto ? { ...QUIETO } : enToque && !s.fin ? poseDe(gt![0], T - gt![1] + 0.12) : poseDe(s.fin ? s.gesto : 'espera', T);
      if (!quieto && !s.fin && !enToque) {
        if (cerca) { q.g *= 0.5; q.inclina *= 0.6; }
        const k = (T - s.cambio) / 1.5; // reacciona a lo que se acaba de probar
        if (k > 0 && k < 1) {
          const v = Math.min(1, k * 7) * Math.min(1, (1 - k) * 4), b = Math.max(0, Math.sin(Math.PI * Math.min(1, k * 3)));
          const mira: Partial<Pose> = cerca ? { v: 0.45 * b, cejas: 0.9, boca: 2, inclina: 4 * Math.sin(k * 9) } :
            ['arriba', 'color', 'color2', 'estampado', 'cuello', 'colorCuello'].includes(s.campo) ? { v: -0.7, mirarY: 1, bi: [44, -98], bd: [44, -98], mi: 'puno', md: 'puno', zi: 1, zd: 1, torso: 6 * Math.sin(k * 12), cadera: -8 * Math.sin(k * 12), boca: 2, cejas: 0.6 } :
            ['calzado', 'zapatos'].includes(s.campo) ? { v: -0.9, mirarY: 1, mirarX: 0.4, pd: 0.42, ad: 0.3 + 0.2 * Math.sin(k * 20), bi: [40, 10], bd: [34, 10], cadera: -14, boca: 2 } :
            ['abajo', 'colorAbajo'].includes(s.campo) ? { cadera: 20 * Math.sin(k * 14), torso: -12 * Math.sin(k * 14), v: -0.4, bi: [38, 10], bd: [38, 10], pi: 0.14 * Math.max(0, Math.sin(k * 14)), pd: 0.14 * Math.max(0, -Math.sin(k * 14)), boca: 2 } :
            { salto: -40 * b, estira: 0.03 * b, pi: 0.18 * b, pd: 0.18 * b, bi: [13 + 50 * b, 12], bd: [13 + 50 * b, 12], boca: 2, cejas: 0.8 };
          q = entrePoses(q, { ...q, ...mira, vaiven: q.vaiven + 1.6 * Math.sin(k * 14) * (1 - k) }, v);
        } else if (Math.cos(s.giro) > 0.5 && s.mira[0] + s.mira[1]) { q.mirarX = s.mira[0]; q.mirarY = s.mira[1]; }
      }
      const k0 = (T - s.corte) / 0.32;
      if (s.desde && k0 < 1) q = entrePoses(s.desde, q, k0 * k0 * (3 - 2 * k0));
      s.ultima = { ...q };
      const vel = s.giro - antes;
      q.giro += s.giro; q.giroCabeza += Math.max(-0.5, Math.min(0.5, (s.meta - s.giro) * 0.4)); q.vaiven += Math.max(-2.4, Math.min(2.4, -vel * 9)); q.vuelo = Math.max(q.vuelo, Math.min(1, Math.abs(vel) * 5));
      const e = (H * d) / s.vista.alto, cx = (W * d) / 2, cy = (H * d) / 2 - s.vista.y * e;
      x.setTransform(1, 0, 0, 1, 0, 0);
      const fo = FONDOS[s.p.piel % 2 === 0 ? 2 : 0];
      const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#FBE7C6'); g.addColorStop(1, fo); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
      x.setTransform(e, 0, 0, e, cx, cy); x.imageSmoothingQuality = 'high';
      // la luz de detrás y la tarima
      const l = x.createRadialGradient(0, -20, 40, 0, -20, 620); l.addColorStop(0, 'rgba(255,255,255,.75)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(-900, -900, 1800, 1700);
      x.fillStyle = '#D98E5F'; x.beginPath(); x.ellipse(0, SUELO + 34, 330, 62, 0, 0, 7); x.fill();
      x.fillStyle = '#F7D9B0'; x.beginPath(); x.ellipse(0, SUELO + 12, 330, 62, 0, 0, 7); x.fill();
      // unas marcas en el borde, para que se note que gira
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI + q.giro, z = Math.cos(a); x.globalAlpha = 0.35 + 0.35 * z; x.fillStyle = '#E3B47E'; x.beginPath(); x.ellipse(Math.sin(a) * 292, SUELO + 12 + z * 52, 13, 5, 0, 0, 7); x.fill(); } x.globalAlpha = 1;
      x.fillStyle = 'rgba(110,60,40,.22)'; x.beginPath(); x.ellipse(0, SUELO + 6, 165 + q.salto * 0.5, 20, 0, 0, 7); x.fill();
      dibujarPersonaje(x, s.p, q, s.vista.y + s.vista.alto / 2 < 30);
      // confeti
      const f = T - s.fiesta;
      if (f < 3.6 && !quieto) for (let i = 0; i < 70; i++) {
        const r = (n: number) => { const v = Math.sin(i * 91.7 + n * 37.3) * 43758.5; return v - Math.floor(v); }, a = f * (0.7 + r(1) * 0.6);
        x.save(); x.translate((r(2) - 0.5) * 900 + Math.sin(a * 4 + i) * 30, 260 - Math.sin(Math.min(1, a * 1.6) * Math.PI * 0.5) * (500 + 380 * r(3)) + 620 * Math.max(0, a - 0.4) ** 1.6); x.rotate(a * 5 + i); x.scale(1, Math.cos(a * 7 + i)); x.globalAlpha = Math.max(0, Math.min(1, 3.4 - f));
        x.fillStyle = ['#C9543A', '#D9A23F', '#4F9C98', '#54799C', '#F4F0E6'][i % 5]; x.fillRect(-10, -6, 20, 12); x.restore();
      }
    };
    id = requestAnimationFrame(cuadro);
    return () => cancelAnimationFrame(id);
  }, [listas]);

  const mover = (ev: React.PointerEvent) => {
    const c = lienzo.current!.getBoundingClientRect(), s = vivo.current;
    s.mira = [Math.max(-1, Math.min(1, ((ev.clientX - c.left) / c.width - 0.5) * 2.4)), Math.max(-1, Math.min(1, ((ev.clientY - c.top) / c.height - 0.45) * 2))];
    const a = s.desliza;
    if (!a) return;
    const T = ahora(), dx = ev.clientX - a.x; s.toque = T;
    if (Math.abs(dx) > 6) a.lejos = true;
    if (a.lejos) { s.meta = a.m + dx / 62; if (T > a.ut) s.inercia = Math.max(-0.35, Math.min(0.35, ((ev.clientX - a.ux) / 62 / (T - a.ut)) * 0.022)); }
    a.ux = ev.clientX; a.ut = T;
  };
  const soltar = () => {
    const s = vivo.current, a = s.desliza, T = ahora();
    if (a && !a.lejos && !s.fin) { const [g, d] = TOQUES[s.mueve++ % TOQUES.length]; s.gestoToque = [g, T, d]; s.meta = frente(s.meta); sonido?.('pop'); }
    if (a && T - a.ut > 0.08) s.inercia = 0;
    s.desliza = null; s.mira = [0, 0];
  };
  const vuelta = () => { const s = vivo.current; s.meta = frente(s.meta) + 2 * Math.PI; s.inercia = 0; s.toque = ahora(); };
  const ir = (n: Seccion) => { setSec(n); vivo.current.meta = frente(vivo.current.meta); vivo.current.gestoToque = null; panel.current?.scrollTo({ top: 0 }); };

  const terminar = async () => {
    setGuardando(true);
    try { await onGuardar(p); setGesto('celebra'); setFin(true); vivo.current.meta = frente(vivo.current.meta); vivo.current.fiesta = ahora(); sonido?.('destello'); } catch { /* lo cuenta la pantalla */ } finally { setGuardando(false); }
  };

  // ───────── piezas de la interfaz ─────────
  const grupo = (titulo: string, hijos: ReactNode) => <section className="cp-g" key={titulo}><h3>{titulo}</h3>{hijos}</section>;
  const opciones = <K extends keyof Personaje>(campo: K, lista: readonly Personaje[K][], vista: Vista, mini?: Partial<Personaje>, giro = 0) => (
    <div className="cp-f" role="radiogroup">
      {lista.map((v) => { const n = NOMBRES[String(v)]; return (
        <button key={String(v)} type="button" role="radio" aria-checked={p[campo] === v} className="cp-o" onClick={() => pon({ [campo]: v } as Partial<Personaje>)}>
          <Mini p={{ ...p, ...mini, [campo]: v }} vista={vista} giro={giro} /><span>{n}</span>
        </button>); })}
    </div>
  );
  const colores = (campo: keyof Personaje, lista: readonly (string | null)[], nombre: string, valor: (i: number) => string | number | null = (i) => lista[i]) => (
    <div className="cp-c" role="radiogroup" aria-label={nombre}>
      {lista.map((c, i) => <button key={i} type="button" role="radio" aria-checked={p[campo] === valor(i)} aria-label={c === null ? 'Sin nada' : `Color ${i + 1}`} className={c === null ? 'cp-k cp-nada' : 'cp-k'} style={c === null ? undefined : { background: c }} onClick={() => pon({ [campo]: valor(i) } as Partial<Personaje>)} />)}
    </div>
  );
  const interruptor = (campo: 'pecas' | 'arrugas' | 'lunar' | 'cara', texto: string) => <button type="button" role="switch" aria-checked={p[campo]} className="cp-s" onClick={() => pon({ [campo]: !p[campo] })}><span>{texto}</span><i /></button>;
  const barra = (campo: 'ancho' | 'alto', a: string, b: string, nombre: string) => (
    <label className="cp-b"><span>{a}</span><input type="range" min={0} max={1} step={0.02} value={p[campo]} aria-label={nombre} onPointerDown={() => { const v = vivo.current.p; setAntes((l) => [...l.slice(-30), v]); }} onChange={(e) => pon({ [campo]: +e.target.value }, true)} /><span>{b}</span></label>
  );
  const CARA: Vista = { y: -118, alto: 400 }, OJO: Vista = { y: -152, alto: 200 }, NARIZ: Vista = { y: -88, alto: 150 }, BOCA: Vista = { y: -62, alto: 190 }, CAB: Vista = { y: -90, alto: 610 }, TORSO: Vista = { y: 200, alto: 470 }, PIERNAS: Vista = { y: 690, alto: 700 }, GORRO: Vista = { y: -170, alto: 480 };

  // en las miniaturas de la cara, nada que la tape
  const limpia: Partial<Personaje> = { gorro: 'no', gafas: 'no', pelo: p.pelo === 'rapado' || p.pelo === 'calvo' ? p.pelo : 'tupe' };

  const abierta = ABIERTAS.includes(p.arriba), segundo = abierta ? 'Camiseta de debajo' : p.estampado !== 'liso' ? 'Color del dibujo' : p.arriba === 'sudadera' ? 'Cordones' : p.arriba === 'vestido' ? 'Cinturón' : p.arriba === 'camiseta' || p.arriba === 'polo' ? 'Cuello' : null;

  const contenido: Record<Seccion, () => ReactNode> = {
    cuerpo: () => <>{grupo('Tono de piel', colores('piel', PIELES.map((a) => a[0]), 'Tono de piel', (i) => i))}{grupo('Complexión', barra('ancho', 'Delgada', 'Ancha', 'Complexión'))}{grupo('Altura', barra('alto', 'Baja', 'Alta', 'Altura'))}</>,
    cara: () => <>{grupo('Forma', opciones('forma', FORMAS, CARA, limpia))}{grupo('Nariz', opciones('nariz', NARICES, NARIZ, limpia))}{grupo('Barba', opciones('barba', BARBAS, BOCA, limpia))}{grupo('Detalles', <>{interruptor('pecas', 'Pecas')}{interruptor('lunar', 'Lunar')}{interruptor('arrugas', 'Arruguitas')}</>)}{grupo('Labios', colores('labios', [null, ...LABIOS], 'Color de labios'))}</>,
    ojos: () => <>{grupo('Forma', opciones('ojos', FORMAS_OJOS, OJO, limpia))}{grupo('Color', colores('iris', OJOS, 'Color de ojos'))}{grupo('Cejas', opciones('cejas', CEJAS, OJO, limpia))}</>,
    pelo: () => <>{grupo('Peinado', opciones('pelo', PEINADOS, CAB, { gorro: 'no' }))}{p.pelo === 'panuelo' ? grupo('Color del pañuelo', colores('colorGorro', TELAS, 'Color del pañuelo')) : grupo('Color', colores('colorPelo', PELOS.map((a) => a[0]), 'Color de pelo', (i) => i))}</>,
    ropa: () => <>
      {grupo('Arriba', opciones('arriba', ARRIBAS, p.arriba === 'vestido' ? { y: 330, alto: 720 } : TORSO, { cuello: 'no', espalda: 'no' }))}{grupo('Color', colores('color', TELAS, 'Color de arriba'))}
      {!abierta && grupo('Dibujo', opciones('estampado', ESTAMPADOS, TORSO, { cuello: 'no', espalda: 'no' }))}
      {segundo && grupo(segundo, colores('color2', TELAS, 'Segundo color'))}
      {p.arriba !== 'vestido' && <>{grupo('Abajo', opciones('abajo', ABAJOS, PIERNAS, { espalda: 'no' }))}{grupo('Color de abajo', colores('colorAbajo', BAJOS, 'Color de abajo'))}</>}
      {grupo('Calzado', opciones('calzado', CALZADOS, { y: 890, alto: 330 }, p.abajo === 'ancho' || p.abajo === 'faldaLarga' ? { abajo: 'corto' } : undefined, 0.75))}{grupo('Color del calzado', colores('zapatos', TELAS, 'Color del calzado'))}
    </>,
    extras: () => <>
      {grupo('Gafas', opciones('gafas', GAFAS, OJO, { gorro: 'no' }))}{p.gafas !== 'no' && grupo('Montura', colores('montura', MONTURAS, 'Color de la montura'))}
      {grupo('En la cabeza', opciones('gorro', GORROS, GORRO))}{p.gorro !== 'no' && grupo(`Color: ${NOMBRES[p.gorro].toLowerCase()}`, colores('colorGorro', TELAS, 'Color de lo de la cabeza'))}
      {grupo('Al cuello', opciones('cuello', CUELLOS, { y: 60, alto: 440 }))}{p.cuello !== 'no' && grupo(`Color: ${NOMBRES[p.cuello].toLowerCase()}`, colores('colorCuello', p.cuello === 'collar' ? JOYAS : TELAS, 'Color de lo del cuello'))}
      {grupo('A la espalda', opciones('espalda', ESPALDAS, { y: 300, alto: 1000 }, { cuello: 'no' }, 2.6))}{p.espalda !== 'no' && grupo(`Color: ${NOMBRES[p.espalda].toLowerCase()}`, colores('colorEspalda', TELAS, 'Color de lo de la espalda'))}
      {p.pelo !== 'panuelo' && grupo('Pendientes', colores('pendientes', [null, ...JOYAS], 'Pendientes'))}
    </>,
  };
  const svg = (d: ReactNode) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;

  return (
    <div className="cp" style={{ '--t': t.text, '--t2': t.textSecondary, '--f': t.background, '--c': t.card, '--s': t.soft, '--b': t.border, '--a': t.accent, '--oa': t.onAccent } as React.CSSProperties}>
      <style>{ESTILO}</style>
      <div className="cp-e">
        <canvas ref={lienzo} role="img" aria-label="Tu personaje" onPointerDown={(e) => { setPista(false); e.currentTarget.setPointerCapture(e.pointerId); const s = vivo.current; s.inercia = 0; s.toque = ahora(); s.meta = s.giro; s.desliza = { x: e.clientX, m: s.giro, ux: e.clientX, ut: ahora(), lejos: false }; mover(e); }} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} onPointerLeave={soltar} />
        {!listas && <p className="cp-w">{fallo ? <button type="button" className="cp-p" onClick={() => { setFallo(false); setIntento(intento + 1); }}>No ha cargado. Reintentar</button> : 'Preparando el probador…'}</p>}
        {!fin && <div className="cp-h">
          {onCerrar ? <button type="button" aria-label="Cerrar" onClick={onCerrar}>{svg(<path d="M6 6l12 12M18 6 6 18" />)}</button> : <i />}
          <div><button type="button" aria-label="Deshacer" disabled={!antes.length} onClick={deshacer}>{svg(<path d="M8 5 4 9l4 4M4 9h9a6 6 0 0 1 0 12h-3" />)}</button>
            <button type="button" aria-label="Dar la vuelta" onClick={vuelta}>{svg(<><path d="M20 12c0 2.2-3.600 4-8 4s-8-1.800-8-4 3.600-4 8-4c1.800 0 3.500.300 4.800.800" /><path d="m14.500 5.500 3 3.300-3.700 2.200" /></>)}</button>
            <button type="button" aria-label="Al azar" onClick={() => pon({ ...alAzar(), cara: p.cara })}>{svg(<><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8.5 8.5v.01M15.5 8.5v.01M12 12v.01M8.5 15.5v.01M15.5 15.5v.01" strokeWidth="2.6" /></>)}</button></div>
        </div>}
        {listas && !fin && pista && <p className="cp-pista">Arrástralo para girarlo, tócalo para saludar</p>}
      </div>
      {fin ? (
        <div className="cp-n cp-z">
          <h2>¡Aquí estás!</h2>
          <div className="cp-t">{MOVIMIENTOS.map(([g, n]) => <button key={g} type="button" aria-pressed={gesto === g} onClick={() => setGesto(g)}>{n}</button>)}</div>
          <div className="cp-m"><div className="cp-av"><Mini p={p} vista={{ y: -105, alto: 440 }} ancho={52} alto={52} /></div><p><b>Tú</b>Así saldrás en las historias de la semana, del mes y de vuestro grupo</p></div>
          {onCerrar && <button type="button" className="cp-p cp-hecho" onClick={onCerrar}>Hecho</button>}
          <button type="button" className="cp-p cp-q" onClick={() => setFin(false)}>Seguir cambiando</button>
        </div>
      ) : (
        <>
          <nav className="cp-t" role="tablist">{SECCIONES.map(([k, n, d]) => <button key={k} type="button" role="tab" aria-selected={sec === k} onClick={() => ir(k)}>{svg(d)}<span>{n}</span></button>)}</nav>
          <div className="cp-n" ref={panel}>{listas && contenido[sec]()}</div>
          <footer><button type="button" className="cp-p" disabled={!listas || guardando} onClick={terminar}>{guardando ? 'Guardando…' : 'Listo'}</button></footer>
        </>
      )}
    </div>
  );
}

const ESTILO = `
.cp{position:relative;display:flex;flex-direction:column;height:100%;background:var(--f);color:var(--t);font:15px/1.35 var(--font-display,Inter,system-ui,sans-serif);overflow:hidden;-webkit-tap-highlight-color:transparent}
.cp *{box-sizing:border-box}.cp button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;padding:0;touch-action:manipulation}
.cp button:focus-visible,.cp input:focus-visible{outline:3px solid var(--a);outline-offset:2px}
.cp-e{position:relative;flex:0 0 44%;min-height:220px;overflow:hidden}.cp-e canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
.cp-w{position:absolute;inset:0;display:grid;place-items:center;margin:0;color:var(--t2);background:var(--s)}
.cp-h{position:absolute;inset:12px 12px auto;display:flex;justify-content:space-between;pointer-events:none}.cp-h div{display:flex;gap:8px}
.cp-h button{pointer-events:auto;width:44px;height:44px;border-radius:22px;display:grid;place-items:center;background:rgba(255,255,255,.86);color:#1D1F22;transition:transform .15s}.cp-h button:active{transform:scale(.9)}.cp-h button:disabled{opacity:.4}
nav.cp-t{display:flex;justify-content:space-between;gap:2px;padding:8px 10px 6px;background:var(--c);border-bottom:1px solid var(--b)}
nav.cp-t button{flex:1 1 0;min-width:0;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:16px;color:var(--t2);font-size:12.5px;transition:background .2s,color .2s}
nav.cp-t button[aria-selected=true]{background:var(--a);color:var(--oa)}
.cp-pista{position:absolute;left:0;right:0;bottom:10px;margin:0 auto;width:max-content;max-width:92%;padding:7px 14px;border-radius:18px;background:rgba(255,255,255,.86);color:#1D1F22;font-size:13px;pointer-events:none}
.cp-n{flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 16px 20px}
.cp-g h3{margin:16px 0 8px;font-size:14px;font-weight:600}
.cp-f{display:flex;gap:10px;overflow-x:auto;margin:0 -16px;padding:3px 16px 6px;scrollbar-width:none}.cp-f::-webkit-scrollbar{display:none}
.cp-o{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:5px;font-size:12.5px!important;color:var(--t2)!important}
.cp-o canvas{border-radius:20px;background:var(--s);box-shadow:0 0 0 1px var(--b);transition:box-shadow .15s,transform .15s}.cp-o:active canvas{transform:scale(.94)}
.cp-o[aria-checked=true]{color:var(--t)!important;font-weight:600!important}.cp-o[aria-checked=true] canvas{box-shadow:0 0 0 3px var(--a)}
.cp-c{display:flex;flex-wrap:wrap;gap:4px;padding:2px 0;margin-left:-4px}
.cp-k{width:44px;height:44px;border-radius:22px!important;background-clip:content-box!important;padding:5px!important;position:relative;border-radius:50%}
.cp-k::after{content:'';position:absolute;inset:5px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.14);background:inherit}
.cp-k[aria-checked=true]::before{content:'';position:absolute;inset:1px;border-radius:50%;border:3px solid var(--a)}
.cp-nada::after{background:linear-gradient(45deg,transparent 46%,#C9543A 46% 54%,transparent 54%),var(--s)}
.cp-s{width:100%;min-height:50px;display:flex;align-items:center;justify-content:space-between;text-align:left}
.cp-s i{width:50px;height:30px;border-radius:15px;background:var(--b);position:relative;transition:background .2s;box-shadow:inset 0 0 0 1px rgba(128,128,128,.25)}.cp-s i::after{content:'';position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:12px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.3);transition:transform .2s}
.cp-s[aria-checked=true] i{background:var(--a)}.cp-s[aria-checked=true] i::after{transform:translateX(20px);background:var(--oa)}
.cp-b{display:flex;align-items:center;gap:12px;color:var(--t2);font-size:13.5px}.cp-b input{flex:1;min-width:0;height:44px;accent-color:var(--a);margin:0}
.cp footer{padding:10px 16px max(12px,env(safe-area-inset-bottom));background:var(--c);border-top:1px solid var(--b)}
.cp .cp-p{width:100%;min-height:52px;border-radius:26px;background:var(--a);color:var(--oa);font-weight:600;font-size:16px;transition:transform .15s}.cp .cp-p:active{transform:scale(.98)}.cp .cp-p:disabled{opacity:.5}
.cp .cp-w .cp-p{width:auto;padding:0 24px}.cp .cp-q{background:var(--s);color:var(--t);margin-top:10px}
.cp .cp-hecho{margin-top:14px}.cp-z{padding-top:16px}.cp-z h2{margin:0 0 12px;font-size:26px;line-height:1.1}
.cp-z .cp-t{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.cp-z .cp-t button{min-height:44px;padding:0 16px;border-radius:22px;background:var(--s)}.cp-z .cp-t button[aria-pressed=true]{background:var(--a);color:var(--oa)}
.cp-m{display:flex;gap:12px;align-items:center;background:var(--c);border:1px solid var(--b);border-radius:20px;padding:12px}.cp-m p{margin:0;color:var(--t2)}.cp-m b{display:block;color:var(--t)}
.cp-av{width:52px;height:52px;border-radius:26px;overflow:hidden;background:#F6C98F;flex:none}
@media(min-width:820px){.cp{display:grid;grid-template-columns:minmax(0,1fr) 420px;grid-template-rows:auto minmax(0,1fr) auto}.cp-e{grid-row:1/4}.cp-z{grid-row:1/4;grid-column:2;padding:32px 24px}.cp>nav,.cp>footer,.cp>.cp-n{grid-column:2}}
@media(prefers-reduced-motion:reduce){.cp *{transition:none!important}}
`;
