// El creador de personaje: arriba, el personaje vivo (se gira con el dedo y te
// sigue con la mirada); abajo, las opciones, cada una dibujada con tu propio
// personaje. La cámara se acerca a lo que estás cambiando.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import type { CreadorProps } from './creador-personaje';
import { cargarPiezas, dibujarPersonaje, poseDe, QUIETO, SUELO, type Gesto, type Pose } from '@/personaje/marioneta';
import { ABAJOS, alAzar, ARRIBAS, BAJOS, BARBAS, CEJAS, ESTAMPADOS, FORMAS, FORMAS_OJOS, GAFAS, JOYAS, MONTURAS, NARICES, OJOS, PEINADOS, PELOS, PIELES, TELAS, type Personaje } from '@/personaje/tipos';

type Seccion = 'cuerpo' | 'cara' | 'ojos' | 'pelo' | 'ropa' | 'extras';
type Vista = { y: number; alto: number };
// centro (en medidas del personaje) y cuánto se ve de alto
const VISTAS: Record<Seccion | 'fin', Vista> = {
  cuerpo: { y: 330, alto: 1480 }, cara: { y: -125, alto: 500 }, ojos: { y: -140, alto: 420 }, pelo: { y: -90, alto: 660 }, ropa: { y: 330, alto: 1480 }, extras: { y: -165, alto: 560 }, fin: { y: 330, alto: 1560 },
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
  ovalada: 'Ovalada', redonda: 'Redonda', cuadrada: 'Cuadrada', fina: 'Fina', pequena: 'Pequeña', media: 'Media', ancha: 'Ancha', grandes: 'Grandes', medios: 'Medianos', rasgados: 'Rasgados', arqueadas: 'Arqueadas', rectas: 'Rectas', gruesas: 'Gruesas',
  no: 'Sin nada', dias: 'De unos días', bigote: 'Bigote', perilla: 'Perilla', barba: 'Barba', largo: 'Largo', melena: 'Melena', rizos: 'Rizos', tupe: 'Tupé', rapado: 'Rapado', calvo: 'Sin pelo', camiseta: 'Camiseta', jersey: 'Jersey', sudadera: 'Sudadera', camisa: 'Camisa',
  liso: 'Liso', rayas: 'Rayas', corazon: 'Corazón', vaquero: 'Largo', corto: 'Corto', falda: 'Falda', redondas: 'Redondas', cuadradas: 'Cuadradas', sol: 'De sol',
};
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

function Mini({ p, vista, ancho = 76, alto = 76 }: { p: Personaje; vista: Vista; ancho?: number; alto?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), clave = JSON.stringify(p);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    encolar(c, () => {
      const d = 2, x = c.getContext('2d')!, e = (alto * d) / vista.alto;
      c.width = ancho * d; c.height = alto * d; x.imageSmoothingQuality = 'high';
      x.setTransform(e, 0, 0, e, (ancho * d) / 2, (alto * d) / 2 - vista.y * e);
      dibujarPersonaje(x, { ...p, alto: 0.5 }, QUIETO, vista.y < 0);
    });
    return () => { cola.delete(c); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, vista.y, vista.alto, ancho, alto]);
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
  const lienzo = useRef<HTMLCanvasElement>(null), panel = useRef<HTMLDivElement>(null);
  const vivo = useRef({ p, sec, fin, gesto, cambio: -9, giro: 0, giroA: 0, mira: [0, 0] as [number, number], vista: VISTAS.cuerpo, fiesta: -9, desliza: null as null | { x: number; g: number } });
  useEffect(() => { Object.assign(vivo.current, { p, sec, fin, gesto }); }, [p, sec, fin, gesto]);

  useEffect(() => {
    let sigue = true;
    cargarPiezas(ruta).then(() => sigue && setListas(true), () => sigue && setFallo(true));
    return () => { sigue = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intento]);

  const ahora = () => performance.now() / 1000;
  /** Cambia algo; los deslizadores no llenan el «deshacer» a cada paso. */
  const pon = useCallback((q: Partial<Personaje>, suave = false) => {
    const nuevo = { ...vivo.current.p, ...q };
    if (JSON.stringify(nuevo) === JSON.stringify(vivo.current.p)) return;
    if (!suave) { const viejo = vivo.current.p; setAntes((a) => [...a.slice(-30), viejo]); vivo.current.cambio = ahora(); sonido?.('pop'); }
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
      if (!s.desliza) s.giroA *= 0.94;
      s.giro += (s.giroA - s.giro) * 0.25;
      const q: Pose = quieto ? { ...QUIETO } : poseDe(s.fin ? s.gesto : 'espera', T);
      if (!s.fin && !quieto) {
        q.g *= 0.5; q.inclina *= 0.6;
        const k = (T - s.cambio) / 0.5; // un saltito al probarse algo
        if (k > 0 && k < 1) {
          const b = Math.sin(Math.PI * k);
          if (s.sec === 'ropa' || s.sec === 'cuerpo') { q.salto = -34 * b; q.pi = q.pd = 0.16 * b; q.bi = [13 + 40 * b, 12]; q.bd = [13 + 40 * b, 12]; } else q.v = 0.5 * b;
          q.vaiven += 1.6 * Math.sin(k * 9) * (1 - k); q.cejas = b; q.boca = 2;
        }
        q.mirarX = s.mira[0]; q.mirarY = s.mira[1];
      }
      q.g = Math.max(-1.1, Math.min(1.1, q.g + s.giro)); q.vaiven += (s.giroA - s.giro) * 2;
      const e = (H * d) / s.vista.alto, cx = (W * d) / 2, cy = (H * d) / 2 - s.vista.y * e;
      x.setTransform(1, 0, 0, 1, 0, 0);
      const fo = FONDOS[s.p.piel % 2 === 0 ? 2 : 0];
      const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#FBE7C6'); g.addColorStop(1, fo); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
      x.setTransform(e, 0, 0, e, cx, cy); x.imageSmoothingQuality = 'high';
      // la luz de detrás y la tarima
      const l = x.createRadialGradient(0, -20, 40, 0, -20, 620); l.addColorStop(0, 'rgba(255,255,255,.75)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(-900, -900, 1800, 1700);
      x.fillStyle = '#D98E5F'; x.beginPath(); x.ellipse(0, SUELO + 34, 330, 62, 0, 0, 7); x.fill();
      x.fillStyle = '#F7D9B0'; x.beginPath(); x.ellipse(0, SUELO + 12, 330, 62, 0, 0, 7); x.fill();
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
    if (s.desliza) s.giroA = Math.max(-1.4, Math.min(1.4, s.desliza.g + (ev.clientX - s.desliza.x) / 90));
  };
  const soltar = () => { vivo.current.desliza = null; vivo.current.mira = [0, 0]; };
  const ir = (n: Seccion) => { setSec(n); panel.current?.scrollTo({ top: 0 }); };

  const terminar = async () => {
    setGuardando(true);
    try { await onGuardar(p); setGesto('celebra'); setFin(true); vivo.current.fiesta = ahora(); sonido?.('destello'); } finally { setGuardando(false); }
  };

  // ───────── piezas de la interfaz ─────────
  const grupo = (titulo: string, hijos: ReactNode) => <section className="cp-g" key={titulo}><h3>{titulo}</h3>{hijos}</section>;
  const opciones = <K extends keyof Personaje>(campo: K, lista: readonly Personaje[K][], vista: Vista, mini?: Partial<Personaje>) => (
    <div className="cp-f" role="radiogroup">
      {lista.map((v) => { const n = NOMBRES[String(v)]; return (
        <button key={String(v)} type="button" role="radio" aria-checked={p[campo] === v} className="cp-o" onClick={() => pon({ [campo]: v } as Partial<Personaje>)}>
          <Mini p={{ ...p, ...mini, [campo]: v }} vista={vista} /><span>{n}</span>
        </button>); })}
    </div>
  );
  const colores = (campo: keyof Personaje, lista: readonly (string | null)[], nombre: string, valor: (i: number) => string | number | null = (i) => lista[i]) => (
    <div className="cp-c" role="radiogroup" aria-label={nombre}>
      {lista.map((c, i) => <button key={i} type="button" role="radio" aria-checked={p[campo] === valor(i)} aria-label={c === null ? 'Sin nada' : `Color ${i + 1}`} className={c === null ? 'cp-k cp-nada' : 'cp-k'} style={c === null ? undefined : { background: c }} onClick={() => pon({ [campo]: valor(i) } as Partial<Personaje>)} />)}
    </div>
  );
  const interruptor = (campo: 'pecas' | 'arrugas' | 'cara', texto: string) => <button type="button" role="switch" aria-checked={p[campo]} className="cp-s" onClick={() => pon({ [campo]: !p[campo] })}><span>{texto}</span><i /></button>;
  const barra = (campo: 'ancho' | 'alto', a: string, b: string, nombre: string) => (
    <label className="cp-b"><span>{a}</span><input type="range" min={0} max={1} step={0.02} value={p[campo]} aria-label={nombre} onPointerDown={() => { const v = vivo.current.p; setAntes((l) => [...l.slice(-30), v]); }} onChange={(e) => pon({ [campo]: +e.target.value }, true)} /><span>{b}</span></label>
  );
  const CARA: Vista = { y: -118, alto: 400 }, OJO: Vista = { y: -152, alto: 200 }, NARIZ: Vista = { y: -88, alto: 150 }, BOCA: Vista = { y: -62, alto: 190 }, CAB: Vista = { y: -90, alto: 610 }, TORSO: Vista = { y: 200, alto: 470 }, PIERNAS: Vista = { y: 690, alto: 700 }, GORRO: Vista = { y: -170, alto: 480 };

  // en las miniaturas de la cara, nada que la tape
  const limpia: Partial<Personaje> = { gorro: null, gafas: 'no', pelo: p.pelo === 'rapado' || p.pelo === 'calvo' ? p.pelo : 'tupe' };

  const contenido: Record<Seccion, () => ReactNode> = {
    cuerpo: () => <>{grupo('Tono de piel', colores('piel', PIELES.map((a) => a[0]), 'Tono de piel', (i) => i))}{grupo('Complexión', barra('ancho', 'Delgada', 'Ancha', 'Complexión'))}{grupo('Altura', barra('alto', 'Baja', 'Alta', 'Altura'))}</>,
    cara: () => <>{grupo('Forma', opciones('forma', FORMAS, CARA, limpia))}{grupo('Nariz', opciones('nariz', NARICES, NARIZ, limpia))}{grupo('Barba', opciones('barba', BARBAS, BOCA, limpia))}{grupo('Detalles', <>{interruptor('pecas', 'Pecas')}{interruptor('arrugas', 'Arruguitas')}</>)}</>,
    ojos: () => <>{grupo('Forma', opciones('ojos', FORMAS_OJOS, OJO, limpia))}{grupo('Color', colores('iris', OJOS, 'Color de ojos'))}{grupo('Cejas', opciones('cejas', CEJAS, OJO, limpia))}</>,
    pelo: () => <>{grupo('Peinado', opciones('pelo', PEINADOS, CAB))}{grupo('Color', colores('colorPelo', PELOS.map((a) => a[0]), 'Color de pelo', (i) => i))}</>,
    ropa: () => <>
      {grupo('Arriba', opciones('arriba', ARRIBAS, TORSO))}{grupo('Color', colores('color', TELAS, 'Color de arriba'))}
      {p.arriba !== 'camisa' && grupo('Dibujo', opciones('estampado', ESTAMPADOS, TORSO))}
      {(p.arriba !== 'jersey' || p.estampado !== 'liso') && grupo(p.arriba === 'camisa' ? 'Camiseta de debajo' : p.estampado === 'liso' ? (p.arriba === 'sudadera' ? 'Cordones' : 'Cuello') : 'Color del dibujo', colores('color2', TELAS, 'Segundo color'))}
      {grupo('Abajo', opciones('abajo', ABAJOS, PIERNAS))}{grupo('Color de abajo', colores('colorAbajo', BAJOS, 'Color de abajo'))}{grupo('Zapatillas', colores('zapatos', TELAS, 'Color de las zapatillas'))}
    </>,
    extras: () => <>
      {grupo('Gafas', opciones('gafas', GAFAS, OJO))}{p.gafas !== 'no' && grupo('Montura', colores('montura', MONTURAS, 'Color de la montura'))}
      {grupo('Pendientes', colores('pendientes', [null, ...JOYAS], 'Pendientes'))}{grupo('Gorro', <><div className="cp-f"><button type="button" className="cp-o" aria-checked={!p.gorro} role="radio" onClick={() => pon({ gorro: null })}><Mini p={{ ...p, gorro: null }} vista={GORRO} /><span>Sin gorro</span></button><button type="button" className="cp-o" aria-checked={!!p.gorro} role="radio" onClick={() => pon({ gorro: p.gorro ?? TELAS[3] })}><Mini p={{ ...p, gorro: p.gorro ?? TELAS[3] }} vista={GORRO} /><span>De lana</span></button></div>{p.gorro && colores('gorro', TELAS, 'Color del gorro')}</>)}
    </>,
  };
  const svg = (d: ReactNode) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;

  return (
    <div className="cp" style={{ '--t': t.text, '--t2': t.textSecondary, '--f': t.background, '--c': t.card, '--s': t.soft, '--b': t.border, '--a': t.accent, '--oa': t.onAccent } as React.CSSProperties}>
      <style>{ESTILO}</style>
      <div className="cp-e">
        <canvas ref={lienzo} role="img" aria-label="Tu personaje" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); vivo.current.desliza = { x: e.clientX, g: vivo.current.giroA }; mover(e); }} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} onPointerLeave={soltar} />
        {!listas && <p className="cp-w">{fallo ? <button type="button" className="cp-p" onClick={() => { setFallo(false); setIntento(intento + 1); }}>No ha cargado. Reintentar</button> : 'Preparando el probador…'}</p>}
        {!fin && <div className="cp-h">
          {onCerrar ? <button type="button" aria-label="Cerrar" onClick={onCerrar}>{svg(<path d="M6 6l12 12M18 6 6 18" />)}</button> : <i />}
          <div><button type="button" aria-label="Deshacer" disabled={!antes.length} onClick={deshacer}>{svg(<path d="M8 5 4 9l4 4M4 9h9a6 6 0 0 1 0 12h-3" />)}</button>
            <button type="button" aria-label="Al azar" onClick={() => pon({ ...alAzar(), cara: p.cara })}>{svg(<><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8.5 8.5v.01M15.5 8.5v.01M12 12v.01M8.5 15.5v.01M15.5 15.5v.01" strokeWidth="2.6" /></>)}</button></div>
        </div>}
      </div>
      {fin ? (
        <div className="cp-n cp-z">
          <h2>¡Aquí estás!</h2>
          <div className="cp-t">{([['celebra', 'Celebra'], ['saluda', 'Saluda'], ['baila', 'Baila'], ['habla', 'Habla'], ['espera', 'Descansa']] as const).map(([g, n]) => <button key={g} type="button" aria-pressed={gesto === g} onClick={() => setGesto(g)}>{n}</button>)}</div>
          <div className="cp-m"><div className="cp-av"><Mini p={p} vista={{ y: -105, alto: 440 }} ancho={52} alto={52} /></div><p><b>Tú</b>Así se te verá en los comentarios y en los juegos</p></div>
          {interruptor('cara', 'Usarlo en lugar de mi foto')}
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
.cp-z{padding-top:16px}.cp-z h2{margin:0 0 12px;font-size:26px;line-height:1.1}
.cp-z .cp-t{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.cp-z .cp-t button{min-height:44px;padding:0 16px;border-radius:22px;background:var(--s)}.cp-z .cp-t button[aria-pressed=true]{background:var(--a);color:var(--oa)}
.cp-m{display:flex;gap:12px;align-items:center;background:var(--c);border:1px solid var(--b);border-radius:20px;padding:12px}.cp-m p{margin:0;color:var(--t2)}.cp-m b{display:block;color:var(--t)}
.cp-av{width:52px;height:52px;border-radius:26px;overflow:hidden;background:#F6C98F;flex:none}
@media(min-width:820px){.cp{display:grid;grid-template-columns:minmax(0,1fr) 420px;grid-template-rows:auto minmax(0,1fr) auto}.cp-e{grid-row:1/4}.cp-z{grid-row:1/4;grid-column:2;padding:32px 24px}.cp>nav,.cp>footer,.cp>.cp-n{grid-column:2}}
@media(prefers-reduced-motion:reduce){.cp *{transition:none!important}}
`;
