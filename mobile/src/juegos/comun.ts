// Lo que comparten los juegos (carrera, piano, solitario): el azar con semilla
// (para que a todo el grupo le toque lo mismo), el lienzo, los personajes ya
// dibujados y los sonidos hechos al vuelo.

import { actor } from '@/pelicula/reparto';
import type { Pose } from '@/personaje/marioneta';
import type { Personaje } from '@/personaje/tipos';

export type Jugador = { id: string; nombre: string; personaje: Personaje };
/** La marca de otra persona. «saltos» solo en la carrera: [paso en que toca, paso en que suelta]; «rastro» solo en el circuito: x, y y giro cada 0,2 s. */
export type Marca = { jugador: Jugador; puntos: number; saltos?: [number, number][]; rastro?: number[] };
export type Opciones<F> = {
  sitio: HTMLElement;
  semilla: number;
  yo: Jugador;
  marcas: Marca[];
  audio: Audio;
  /** al pasar a alguien */
  onSuperar?: (j: Jugador) => void;
  onFin: (r: F) => void;
};
export type Partida = { parar: () => void };

export function azarDe(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Un lienzo que llena su sitio. Dentro se trabaja siempre con «ancho» medidas de ancho. */
export function lienzo(sitio: HTMLElement, ancho: number) {
  const c = document.createElement('canvas');
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none';
  // al dejar el dedo quieto, el iPhone saca la lupa: aquí no
  c.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  sitio.append(c);
  const x = c.getContext('2d')!;
  const v = { c, x, alto: 1, esc: 1, quitar: () => {} };
  const medir = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = sitio.clientWidth || 1, h = sitio.clientHeight || 1;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    v.esc = c.width / ancho; v.alto = c.height / v.esc;
  };
  medir();
  const ro = new ResizeObserver(medir);
  ro.observe(sitio);
  v.quitar = () => { ro.disconnect(); c.remove(); };
  return v;
}

export type Tira = { w: number; h: number; img: HTMLCanvasElement[] };
/** El personaje en varias posturas, ya dibujado (con su borde de pegatina): así cada fotograma es gratis. Pies en (w/2, h − 8). */
export function tira(p: Personaje, poses: Pose[], alto: number, esc: number, borde = 0.42): Tira {
  const w = alto * 1.2, h = alto * 1.24;
  return {
    w, h,
    img: poses.map((q) => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(w * esc); c.height = Math.ceil(h * esc);
      c.dataset.esc = String(esc * borde);
      const x = c.getContext('2d')!;
      x.setTransform(esc, 0, 0, esc, 0, 0);
      actor(x, p, q, w / 2, h - 8, alto / 1290);
      return c;
    }),
  };
}

/** Sonidos hechos al vuelo: el piano y los golpecitos de los juegos. */
export class Audio {
  callado = false;
  private c: AudioContext | null = null;
  private sala: AudioNode | null = null;
  private notas = new Map<number, AudioBuffer>();
  /** (hay que llamarlo dentro de un toque: el iPhone no deja sonar nada hasta entonces) */
  despertar() {
    try {
      this.c ??= new AudioContext();
      if (this.c.state !== 'running') this.c.resume().catch(() => {});
    } catch { /* sin sonido */ }
  }
  private salida() {
    const c = this.c!;
    if (!this.sala) {
      const suma = c.createGain(), eco = c.createConvolver(), g = c.createGain(), n = c.sampleRate * 1.3, b = c.createBuffer(2, n, c.sampleRate);
      for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
      eco.buffer = b; g.gain.value = 0.16; suma.connect(c.destination); suma.connect(eco); eco.connect(g); g.connect(c.destination);
      this.sala = suma;
    }
    return this.sala;
  }
  /** Una nota de piano (60 = do central). */
  nota(m: number, vol = 0.5) {
    const c = this.c;
    if (!c || this.callado) return;
    let b = this.notas.get(m);
    if (!b) {
      const s = c.sampleRate, f = 440 * 2 ** ((m - 69) / 12), n = Math.round(s * 1.7), d = (b = c.createBuffer(1, n, s)).getChannelData(0);
      [1, 0.55, 0.32, 0.17, 0.1, 0.06].forEach((a, i) => {
        const w = (2 * Math.PI * f * (i + 1) * (1 + 0.0004 * i * i)) / s, cae = (2.4 + i * 1.5) * (f / 440) ** 0.45 / s;
        if (f * (i + 1) < s / 2) for (let j = 0; j < n; j++) d[j] += a * Math.sin(w * j) * Math.exp(-cae * j);
      });
      // el golpe del macillo, el ataque y el final
      for (let j = 0; j < n; j++) d[j] = (d[j] * 0.42 + (j < 500 ? (Math.random() - 0.5) * 0.12 * (1 - j / 500) : 0)) * Math.min(1, j / 90) * Math.min(1, (n - j) / 3000);
      this.notas.set(m, b);
    }
    const o = c.createBufferSource(), g = c.createGain();
    o.buffer = b; g.gain.value = vol; o.connect(g); g.connect(this.salida()); o.start();
  }
  /** Un tono que sube o baja (saltos, monedas…). */
  tono(de: number, a: number, dura: number, vol = 0.12, tipo: OscillatorType = 'triangle', espera = 0) {
    const c = this.c;
    if (!c || this.callado) return;
    const t = c.currentTime + espera, o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(a, t + dura);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dura);
    o.connect(g); g.connect(this.salida()); o.start(t); o.stop(t + dura + 0.02);
  }
  /** Un golpe sordo o el roce de una carta. */
  golpe(corte = 500, dura = 0.16, vol = 0.4) {
    const c = this.c;
    if (!c || this.callado) return;
    const n = Math.round(c.sampleRate * dura), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const o = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    o.buffer = b; f.type = 'lowpass'; f.frequency.value = corte; g.gain.value = vol; o.connect(f); f.connect(g); g.connect(this.salida()); o.start();
  }
  /** El motor de un coche: suena seguido, y se le va diciendo lo deprisa que va (0–1). */
  motor() {
    const c = this.c; if (!c) return { pon: (_: number) => {}, fin: () => {} };
    const a = c.createOscillator(), b = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g); g.connect(c.destination); a.start(); b.start();
    return {
      pon: (v: number) => { const t = c.currentTime; a.frequency.setTargetAtTime(48 + 92 * v, t, 0.06); b.frequency.setTargetAtTime(24.3 + 46 * v, t, 0.06); f.frequency.setTargetAtTime(220 + 520 * v, t, 0.06); g.gain.setTargetAtTime(this.callado ? 0 : 0.035 + 0.03 * v, t, 0.06); },
      fin: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.08); a.stop(c.currentTime + 0.5); b.stop(c.currentTime + 0.5); },
    };
  }
  bien() { [72, 76, 79, 84].forEach((n, i) => setTimeout(() => this.nota(n, 0.35), i * 85)); }
}

export const TINTA = '#1D1F22';
export const LETRA = 'Inter, system-ui, -apple-system, sans-serif';
export const MANO = 'Caveat_700Bold, Caveat, cursive';

/** El bucle de dibujo: dt recortado (para no dar saltos) y el tiempo real, para vigilar la fluidez. */
export function bucle(cada: (dt: number, real: number) => void) {
  let id = 0, antes = 0, vivo = true;
  const paso = (ms: number) => { if (!vivo) return; const real = antes ? (ms - antes) / 1000 : 0; antes = ms; id = requestAnimationFrame(paso); cada(Math.min(0.05, real), real); };
  const vuelve = () => { antes = 0; };
  document.addEventListener('visibilitychange', vuelve);
  id = requestAnimationFrame(paso);
  return () => { vivo = false; cancelAnimationFrame(id); document.removeEventListener('visibilitychange', vuelve); };
}

export type Lado = 'izq' | 'der' | 'arr' | 'aba';
/** Deslizar el dedo (o las flechas). «seguido»: sin levantar el dedo se puede volver a girar. */
export function deslizar(c: HTMLElement, a: Audio, f: (l: Lado) => void, seguido = false) {
  let x = 0, y = 0, dedo = -1;
  const baja = (e: PointerEvent) => { e.preventDefault(); a.despertar(); x = e.clientX; y = e.clientY; dedo = e.pointerId; };
  const mueve = (e: PointerEvent) => {
    if (e.pointerId !== dedo) return;
    const dx = e.clientX - x, dy = e.clientY - y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    x = e.clientX; y = e.clientY; if (!seguido) dedo = -1;
    f(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'der' : 'izq') : dy > 0 ? 'aba' : 'arr');
  };
  const sube = (e: PointerEvent) => { if (e.pointerId === dedo) dedo = -1; };
  const tecla = (e: KeyboardEvent) => { const l = ({ ArrowLeft: 'izq', ArrowRight: 'der', ArrowUp: 'arr', ArrowDown: 'aba' } as Record<string, Lado>)[e.key]; if (l) { e.preventDefault(); a.despertar(); f(l); } };
  c.addEventListener('pointerdown', baja); window.addEventListener('pointermove', mueve); window.addEventListener('pointerup', sube); window.addEventListener('pointercancel', sube); window.addEventListener('keydown', tecla);
  return () => { window.removeEventListener('pointermove', mueve); window.removeEventListener('pointerup', sube); window.removeEventListener('pointercancel', sube); window.removeEventListener('keydown', tecla); };
}

/** Un aviso en una pastilla, centrado. */
export function pastilla(x: CanvasRenderingContext2D, s: string, cx: number, cy: number, fondo = '#1D1F22', tinta = '#FFFFFF', px = 14) {
  x.font = `700 ${px}px ${LETRA}`; const w = x.measureText(s).width + px * 1.7, h = px * 2;
  x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); x.fillStyle = fondo; x.fill();
  x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, cx, cy + 0.5);
}
