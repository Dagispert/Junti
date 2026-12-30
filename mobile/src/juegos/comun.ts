// Lo que comparten los juegos (carrera, piano, solitario): el azar con semilla
// (para que a todo el grupo le toque lo mismo), el lienzo, los personajes ya
// dibujados y los sonidos hechos al vuelo.

import { actor } from '@/pelicula/reparto';
import type { Pose } from '@/personaje/marioneta';
import type { Personaje } from '@/personaje/tipos';

export type Jugador = { id: string; nombre: string; personaje: Personaje };
/** La marca de otra persona. «saltos» solo en la carrera: [paso en que toca, paso en que suelta]. */
export type Marca = { jugador: Jugador; puntos: number; saltos?: [number, number][] };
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
  bien() { [72, 76, 79, 84].forEach((n, i) => setTimeout(() => this.nota(n, 0.35), i * 85)); }
}

export const TINTA = '#1D1F22';
export const LETRA = 'Inter, system-ui, -apple-system, sans-serif';
export const MANO = 'Caveat_700Bold, Caveat, cursive';
