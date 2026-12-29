// El corto: la misma historia (la semana, el mes o vuestra historia), con el
// mismo guion y la misma voz, pero interpretada por vuestros personajes en
// decorados 3D, con planos de cámara. Se usa igual que `Pelicula`.

import * as THREE from 'three';

import { Hand, HandBold } from '@/constants/theme';
import { moodOf } from '@/lib/film';
import { type DatosPelicula, type Pieza, type Plan, planificar } from '@/pelicula/guion';

import { type Animacion, animar, OBJETO } from './animaciones';
import { crearDecorado, type Decorado, type TipoDecorado } from './decorados';
import { dibujante, sombra } from './estudio';
import { crearMuneco, mezclar, type Muneco } from './modelo';
import { provisional } from './tipos';

const W = 720, H = 1280;
const { sin, cos, min, max, PI, floor } = Math;
const clamp = (x: number) => max(0, min(1, x));
const sua = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const muelle = (x: number) => (x <= 0 ? 0 : 1 - Math.exp(-7 * x) * cos(9 * x));
const corta = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

type Actor = { id: string; x: number; z?: number; giro?: number; que: Animacion; desde?: number };
type Camara = { x: number; y: number; z: number; mx: number; my: number; mz?: number };
type Toma = {
  a: number;
  b: number;
  decorado: TipoDecorado | 'mundo';
  /** t: segundos desde que empieza la toma; k: 0–1 */
  hacer: (t: number, k: number) => { actores: Actor[]; cam: Camara; cuadro?: number };
  cuadro?: { fotos: string[]; pie?: string };
  /** los rótulos de la toma */
  letras?: (t: number, k: number) => void;
  corte?: boolean;
};

/** Qué hace cada uno según lo que se compartió. */
function actuacion(p: Pieza): [Animacion, Animacion] {
  const j = p.extra?.juego?.tipo;
  if (j === 'karaoke') return ['cantar', 'bailar'];
  if (j === 'cuento') return ['leer', 'sorpresa'];
  if (j === 'zoom') return ['buscar', 'pensar'];
  if (j === 'dibujo') return ['dibujar', 'reir'];
  const m = moodOf(p.text, p.extra?.titulo);
  switch (p.tipo) {
    case 'foto':
    case 'fotos':
      return [m === 'fiesta' || m === 'alegria' ? 'celebrar' : m === 'amor' ? 'corazon' : 'foto', 'saludar'];
    case 'video':
      return ['movil', 'celebrar'];
    case 'voz':
      return ['hablar', 'reir'];
    case 'recuerdo':
      return ['corazon', 'reir'];
    case 'reto':
    case 'retoNuevo':
      return ['celebrar', 'aplaudir'];
    case 'karaoke':
      return ['cantar', 'bailar'];
    case 'cancion':
      return ['bailar', 'bailar'];
    case 'plan':
      return ['saludar', 'celebrar'];
    case 'encuesta':
    case 'pregunta':
      return ['hablar', 'pensar'];
    case 'quiz':
      return ['pensar', 'pensar'];
  }
  return [m === 'nostalgia' ? 'triste' : m === 'amor' ? 'corazon' : m === 'fiesta' || m === 'alegria' ? 'celebrar' : 'hablar', 'reir'];
}

function lugar(p: Pieza, i: number): TipoDecorado {
  const j = p.extra?.juego?.tipo;
  if (j === 'karaoke' || p.tipo === 'karaoke' || p.tipo === 'cancion') return 'escenario';
  if (j === 'cuento') return 'biblioteca';
  if (j === 'zoom' || j === 'dibujo' || p.tipo === 'quiz' || p.tipo === 'encuesta') return 'taller';
  switch (moodOf(p.text, p.extra?.titulo)) {
    case 'viaje':
      return 'viaje';
    case 'lluvia':
      return 'lluvia';
    case 'nieve':
      return 'nieve';
    case 'mar':
      return 'playa';
    case 'comida':
      return 'cafe';
    case 'fiesta':
      return 'fiesta';
    case 'musica':
      return 'escenario';
    case 'naturaleza':
      return 'montana';
    case 'noche':
      return 'noche';
    case 'nostalgia':
      return 'salon';
  }
  let h = 12;
  try {
    h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: p.tz }).format(p.at));
  } catch {
    // sin zona horaria válida: de día
  }
  if (h >= 21 || h < 6) return 'noche';
  return (['parque', 'ciudad', 'salon', 'cafe'] as const)[i % 4];
}
const DEL_ESCENARIO: Partial<Record<string, TipoDecorado>> = {
  nubes: 'viaje', lluvia: 'lluvia', nieve: 'nieve', playa: 'playa', montana: 'montana', ciudad_noche: 'noche',
  ciudad: 'ciudad', fiesta: 'fiesta', cena: 'cafe', cafe: 'cafe', musica: 'escenario', estrellas: 'noche',
  tormenta: 'lluvia', mar: 'playa', casa: 'salon', anden: 'viaje',
};

export class Corto {
  plan: Plan;
  /** los subtítulos los pone el reproductor */
  subtitulos = false;
  private lienzo = document.createElement('canvas');
  private capa = document.createElement('div');
  private escena = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(30, W / H, 0.1, 60);
  private sol = new THREE.DirectionalLight('#fff', 2);
  private contra = new THREE.DirectionalLight('#cfe0ff', 0.9);
  private cielo = new THREE.HemisphereLight('#fff', '#ccc', 0.5);
  private decorados = new Map<string, Decorado & { fondo: THREE.Texture }>();
  private elenco = new Map<string, { m: Muneco; s: number; som: THREE.Mesh }>();
  private tomas: Toma[] = [];
  private cuadro = new THREE.Group();
  private hoja: THREE.Mesh;
  private foto: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private imagenes = new Map<string, THREE.Texture>();
  private vivas = new Map<string, { el: HTMLElement; visto: number }>();
  private fotograma = 0;
  private escala = 1;
  private lentas = 0;
  private acento: string;

  constructor(private host: HTMLElement, private d: DatosPelicula) {
    this.plan = planificar(d);
    this.acento = d.accent ?? '#4B78C2';
    host.replaceChildren();
    this.lienzo.width = W;
    this.lienzo.height = H;
    Object.assign(this.lienzo.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' });
    Object.assign(this.capa.style, { position: 'absolute', inset: '0', overflow: 'hidden', pointerEvents: 'none', colorScheme: 'only light' });
    host.append(this.lienzo, this.capa);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(1024, 1024);
    this.sol.shadow.radius = 4;
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.02;
    Object.assign(this.sol.shadow.camera, { left: -3.2, right: 3.2, top: 4.2, bottom: -2.2, near: 0.5, far: 16 });
    this.contra.position.set(-3, 4, -4);
    this.escena.add(this.sol, this.sol.target, this.contra, this.cielo, this.cuadro);
    this.hoja = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.03), new THREE.MeshStandardMaterial({ color: '#FBFAF6', roughness: 0.8 }));
    this.hoja.castShadow = true;
    this.foto = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }));
    this.foto.position.z = 0.018;
    this.cuadro.add(this.hoja, this.foto);
    d.people.forEach((p, i) => this.elenco.set(p.id, { m: null as never, s: i + 1, som: null as never }));
    this.montar();
  }

  /** Se construye la primera vez que sale. */
  private actor(id: string) {
    const e = this.elenco.get(id)!;
    if (!e.m) {
      const p = this.d.people.find((x) => x.id === id)!;
      e.m = crearMuneco(p.personaje ?? provisional(id));
      e.som = sombra(0.4);
      this.escena.add(e.m.raiz, e.som);
    }
    return e;
  }

  private decorado(tipo: Toma['decorado']) {
    let x = this.decorados.get(tipo);
    if (!x) {
      const dd = tipo === 'mundo' ? this.mundo() : crearDecorado(tipo, this.acento);
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 256;
      const g = c.getContext('2d')!, l = g.createLinearGradient(0, 0, 0, 256);
      l.addColorStop(0, dd.cielo[0]);
      l.addColorStop(0.58, dd.cielo[1]);
      g.fillStyle = l;
      g.fillRect(0, 0, 4, 256);
      const fondo = new THREE.CanvasTexture(c);
      fondo.colorSpace = THREE.SRGBColorSpace;
      x = { ...dd, fondo };
      this.decorados.set(tipo, x);
      this.escena.add(dd.grupo);
    }
    return x;
  }

  /** Un planeta pequeño donde vive cada uno en su sitio. */
  private mundo(): Decorado {
    const g = new THREE.Group();
    const m = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
    const mar = new THREE.Mesh(new THREE.SphereGeometry(1.5, 64, 48), m('#4FA9C8'));
    mar.receiveShadow = true;
    g.add(mar);
    const verde = m('#8DBB6E'), arena = m('#EAD9A8'), copa = m('#5F9C5A'), tronco = m('#8A6547'), pared = m('#F4F2EC'), teja = m('#D9704E');
    const pon = (geo: THREE.BufferGeometry, mm: THREE.Material, dir: THREE.Vector3, alto: number, e = 1) => {
      const o = new THREE.Mesh(geo, mm);
      o.position.copy(dir).multiplyScalar(1.5 + alto);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      o.scale.setScalar(e);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
      return o;
    };
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, z = 0.95 - (i / 12) * 1.5, r = Math.sqrt(max(0, 1 - z * z));
      const v = new THREE.Vector3(cos(a) * r, sin(a) * r, z).normalize();
      for (const [mm, rr, h] of [[arena, 0.52, -0.055], [verde, 0.47, -0.035]] as const) {
        const o = pon(new THREE.SphereGeometry(rr, 26, 14), mm, v, h);
        o.scale.y = 0.16;
      }
      for (let k = 0; k < 3; k++) {
        const w = v.clone().add(new THREE.Vector3(sin(i * 3 + k * 2) * 0.17, cos(i * 5 + k * 2) * 0.17, 0)).normalize();
        if ((i + k) % 4 === 0) {
          pon(new THREE.BoxGeometry(0.13, 0.12, 0.13), pared, w, 0.09);
          const t = pon(new THREE.ConeGeometry(0.12, 0.09, 4), teja, w, 0.195);
          t.rotateY(PI / 4);
        } else {
          pon(new THREE.CylinderGeometry(0.012, 0.016, 0.1, 8), tronco, w, 0.08);
          pon(new THREE.SphereGeometry(0.065, 14, 10), copa, w, 0.17);
        }
      }
    }
    const p = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) p.set([sin(i * 12.99) * 14, cos(i * 78.2) * 16 + 2, -14 - (i % 7)], i * 3);
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const est = new THREE.Points(ge, new THREE.PointsMaterial({ color: '#fff', size: 0.07, fog: false }));
    const todo = new THREE.Group();
    todo.add(g, est);
    this.planeta = g;
    return { grupo: todo, cielo: ['#131A3C', '#33407A'], sol: '#FFF0D6', luz: 2.6, ambiente: 0.55 };
  }
  private planeta: THREE.Group | null = null;

  // ── El guion, en tomas ──
  private montar() {
    const { d, plan } = this;
    const gente = d.people.map((p) => p.id).slice(0, 5);
    const porNombre = new Map(d.people.map((p) => [norm(p.name), p.id]));
    const quien = (n: string) => porNombre.get(norm(n));
    const fila = (n: number, i: number, ancho = 0.62) => (i - (n - 1) / 2) * min(ancho, 1.75 / max(1, n - 1));
    /** Todos juntos: si son muchos, en dos filas. */
    const juntos = (que: (i: number) => Animacion): Actor[] =>
      gente.map((id, i) => ({ id, x: fila(gente.length, i), z: gente.length > 3 && i % 2 ? -0.45 : 0, giro: -fila(gente.length, i) * 0.22, que: que(i) }));
    const apertura = DEL_ESCENARIO[d.scenario] ?? 'parque';

    // 1. Los títulos: vienen andando hacia la cámara.
    this.tomas.push({
      a: 0, b: plan.ventanilla[0], decorado: apertura,
      hacer: (t, k) => ({
        actores: juntos(() => 'andar').map((x) => ({ ...x, z: (x.z ?? 0) - 1.5 + k * 1.6 })),
        cam: { x: mix(-0.5, 0.25, k), y: mix(0.7, 1.15, k), z: mix(7.4, 6.4, k), mx: 0, my: mix(1.75, 1.5, k) },
      }),
      letras: (t, k) => {
        this.letra('grupo', d.group, { y: 13, talla: 4.6, o: sua(0.2, 0.8, t) * (1 - sua(0.93, 1, k)), sombra: true });
        this.letra('titulo', d.title, { y: 17, talla: 11.5, negrita: true, o: sua(0.5, 1.2, t) * (1 - sua(0.93, 1, k)), sube: 1 - muelle((t - 0.5) * 0.7), sombra: true });
        this.letra('fechas', d.range, { y: 17 + (d.title.length > 18 ? 15 : 8), talla: 5, o: sua(1.1, 1.8, t) * (1 - sua(0.93, 1, k)), sombra: true });
      },
    });

    // 2. El reparto: un primer plano de cada uno.
    const r0 = plan.ventanilla[0], r1 = max(r0 + 1, plan.libreta[0] + 0.6);
    const n = max(1, min(gente.length, floor((r1 - r0) / 1.15)));
    const saludos: Animacion[] = ['saludar', 'posar', 'reir', 'aplaudir', 'corazon'];
    for (let i = 0; i < n; i++) {
      const id = gente[i], persona = d.people.find((p) => p.id === id)!, s = i % 2 ? 1 : -1;
      if (!id) break;
      this.tomas.push({
        a: mix(r0, r1, i / n), b: mix(r0, r1, (i + 1) / n), decorado: apertura, corte: i === 0,
        hacer: (t, k) => ({
          actores: [{ id, x: 0, giro: s * 0.12, que: saludos[i % 5] }],
          cam: { x: s * mix(0.75, 0.35, k), y: 1.5, z: mix(3.3, 2.75, k), mx: s * -0.02, my: 1.42 },
        }),
        letras: (t, k) => {
          const o = sua(0.12, 0.4, t) * (1 - sua(0.9, 1, k));
          this.letra('nombre', persona.name, { y: 13, talla: 12, negrita: true, o, sube: 1 - muelle((t - 0.1) * 0.9), sombra: true });
          if (persona.city) this.letra('ciudad', persona.city, { y: 21.5, talla: 5, o, sombra: true });
        },
      });
    }

    // 3. Cada uno en su lado del mundo.
    const w0 = r1, w1 = plan.piezas[0]?.a ?? plan.recuerdos[0];
    this.tomas.push({
      a: w0, b: w1, decorado: 'mundo', corte: true,
      hacer: (t, k) => ({
        actores: gente.map((id, i) => ({ id, x: 0, que: (['saludar', 'movil', 'saludar', 'celebrar', 'corazon'] as const)[i % 5] })),
        cam: { x: 0, y: 1.2, z: mix(8.6, 7.4, k), mx: 0, my: 0.75 },
      }),
      letras: (t, k) => {
        const o = sua(0.2, 0.7, t) * (1 - sua(0.92, 1, k)), km = d.stats.maxKm;
        this.letra('mundo', km > 30 ? `${Math.round(km).toLocaleString('es-ES')} km entre vosotros` : 'todos cerca', { y: 14, talla: 7.6, negrita: true, o, sombra: true });
        if (km > 30) this.letra('mundo2', 'y aun así, juntos', { y: 20, talla: 5.2, o: o * sua(1, 1.6, t), sombra: true });
      },
    });

    // 4. Los momentos.
    let antes: TipoDecorado | null = null;
    d.pieces.forEach((p, i) => {
      const seg = plan.piezas[i];
      if (!seg) return;
      const [hace, acompana] = actuacion(p);
      let sitio = lugar(p, i);
      if (sitio === antes && (sitio === 'parque' || sitio === 'ciudad' || sitio === 'salon' || sitio === 'cafe'))
        sitio = sitio === 'parque' ? 'ciudad' : 'parque';
      antes = sitio;
      const ex = p.extra, j = ex?.juego;
      const autor = quien(p.author) ?? gente[i % max(1, gente.length)];
      if (!autor) return;
      const nombres = [
        ...(j?.tipo === 'karaoke' || j?.tipo === 'cuento' ? j.voces : j?.tipo === 'zoom' ? j.aciertos : j?.tipo === 'dibujo' ? j.pasos.map((x) => x.quien) : []),
        ...(ex?.quienes ?? []), ...(ex?.respuestas ?? []).map((x) => x.who), ...p.comments.map((c) => c.who),
      ];
      const otros = [...new Set(nombres.map(quien).filter((x): x is string => !!x && x !== autor))].slice(0, 2);
      // sin nadie más, a veces se asoma alguien del grupo (en lo que es de todos)
      if (!otros.length && (p.tipo === 'cancion' || p.tipo === 'encuesta' || p.tipo === 'quiz' || !p.author)) {
        const o = gente.find((x) => x !== autor);
        if (o) otros.push(o);
      }
      // las imágenes: nada que destripe un juego abierto
      const fotos: string[] = [];
      if (j?.tipo === 'zoom') {
        if (j.foto && !j.abierto) fotos.push(j.foto);
      } else if (j?.tipo === 'dibujo') {
        if (!j.abierto) fotos.push(...j.pasos.map((x) => x.img).filter((x): x is string => !!x));
      } else if (j?.tipo === 'karaoke') {
        if (j.portada) fotos.push(j.portada);
      } else {
        if (p.photo) fotos.push(p.photo);
        fotos.push(...(ex?.fotos ?? []));
        if (ex?.portada) fotos.push(ex.portada);
      }
      const cuadro = fotos.length ? { fotos: [...new Set(fotos)].slice(0, 6) } : undefined;
      const titulo = j?.tipo === 'karaoke' ? j.cancion : j?.tipo === 'cuento' ? j.inicio
        : j?.tipo === 'zoom' ? (j.abierto ? '¿Qué será?' : j.solucion ?? '') : j?.tipo === 'dibujo' ? (j.abierto ? 'Un dibujo a ciegas en marcha…' : '') : ex?.titulo ?? '';
      const dice = titulo || p.text || '';
      const dur = seg.b - seg.a, s = i % 2 ? 1 : -1;
      const partir = dur > 4.2 ? min(2.6, dur * 0.4) : 0;
      const hablado = !!d.voices.pieces[p.id];
      const chip = (t: number, k: number) => this.chip(`${p.when}${p.place ? ` · ${p.place}` : ''}`, sua(0.15, 0.5, t) * (1 - sua(0.94, 1, k)));
      if (partir) {
        const planos: ((k: number) => Camara)[] = [
          (k) => ({ x: s * mix(1.0, 0.55, k), y: 1.5, z: mix(3.6, 3.0, k), mx: 0, my: 1.36 }),
          (k) => ({ x: s * 0.3, y: mix(0.75, 1.0, k), z: mix(4.5, 3.9, k), mx: 0, my: 1.22 }),
          (k) => ({ x: s * mix(-1.3, -0.4, k), y: 1.75, z: 3.4, mx: 0, my: 1.34 }),
        ];
        this.tomas.push({
          a: seg.a, b: seg.a + partir, decorado: sitio, corte: true,
          hacer: (t, k) => ({ actores: [{ id: autor, x: 0, giro: s * 0.16, que: hace }], cam: planos[i % 3](k) }),
          letras: (t, k) => {
            chip(t, 0);
            if (p.author) this.letra('nombre', p.author, { y: 17, talla: 8.5, negrita: true, o: sua(0.2, 0.5, t) * (1 - sua(0.92, 1, k)), sube: 1 - muelle((t - 0.2) * 0.9), sombra: true });
          },
        });
      }
      const todos = [autor, ...otros], ancho = todos.length === 2 ? 0.84 : 0.72;
      this.tomas.push({
        a: seg.a + partir, b: seg.b, decorado: sitio, corte: !partir, cuadro,
        hacer: (t, k) => {
          const actores: Actor[] = todos.map((id, q) => {
            const x = todos.length === 1 ? 0 : fila(todos.length, todos.length === 3 ? [1, 0, 2][q] : q, ancho);
            // los demás entran andando
            const llega = q === 0 ? 1 : sua(0.1 + q * 0.25, 1.2 + q * 0.25, t);
            return { id, x: mix(Math.sign(x || 1) * 2.4, x, llega), z: q === 0 ? 0.1 : -0.1, giro: llega < 1 ? -Math.sign(x || 1) * (PI / 2) * (1 - sua(0.8, 1, llega)) : -x * 0.45, que: llega < 0.97 ? 'andar' : q === 0 ? hace : acompana, desde: 1.2 + q * 0.25 };
          });
          const cam: Camara = cuadro
            ? { x: s * mix(0.5, -0.15, k), y: mix(1.6, 1.9, sua(0, 0.5, k)), z: mix(6.9, 7.5, sua(0, 0.4, k)), mx: 0, my: 1.76 }
            : { x: s * mix(0.9, -0.1, k), y: 1.45, z: mix(5.8, 5.1, k), mx: 0, my: 1.42 };
          return { actores, cam, cuadro: cuadro ? muelle((t - 0.25) * 0.62) : undefined };
        },
        letras: (t, k) => {
          chip(partir ? 1 : t, k);
          const fin = 1 - sua(0.95, 1, k);
          const op = ex?.opciones;
          if (op?.length) this.panel(dice, op, !!ex?.abierta, sua(0.3, 0.8, t) * fin);
          else if (!cuadro && dice && (!hablado || titulo)) this.bocadillo('dice', corta(dice, 110), 0, 23, sua(0.25, 0.6, t) * fin, muelle((t - 0.25) * 0.9), true);
          else if (cuadro && titulo) this.letra('pie', corta(titulo, 46) + (ex?.artista ? ` · ${ex.artista}` : ''), { y: 51, talla: 5.4, negrita: true, o: sua(0.8, 1.2, t) * fin, sombra: true });
          // los comentarios, de uno en uno, sobre quien los dijo
          const com = [...(ex?.respuestas ?? []), ...p.comments].filter((c) => c.text).slice(0, 4);
          if (com.length && !op?.length && dur > 3) {
            const t0 = 1.4, cada = max(1.3, (dur - partir - t0 - 0.2) / com.length), q = floor((t - t0) / cada);
            const c = com[q];
            if (c && t > t0) {
              const id = quien(c.who), dentro = (t - t0) - q * cada;
              const x = id && todos.includes(id) ? this.donde(id) : null;
              this.bocadillo('com', corta(c.text, 60), x ? x.x - 50 : 22 * (q % 2 ? 1 : -1), x ? max(20, x.y - 3) : 52, sua(0, 0.2, dentro) * (1 - sua(cada - 0.2, cada, dentro)) * fin, muelle(dentro * 1.1), false, x ? undefined : c.who);
            }
          }
          p.reactions.slice(0, 7).forEach((e, q) => {
            const u = (t - 0.9 - q * 0.32) / 2.3;
            if (u > 0 && u < 1) this.letra(`r${q}`, e, { x: 50 + sin(q * 2.4 + u * 4) * 5 + (q % 2 ? 26 : -26), y: 66 - u * 32, talla: 7.5, o: sua(0, 0.12, u) * (1 - sua(0.7, 1, u)) });
          });
        },
      });
    });

    // 5. Las cifras, celebrándolo.
    this.tomas.push({
      a: plan.recuerdos[0], b: plan.recuerdos[1], decorado: 'fiesta', corte: true,
      hacer: (t, k) => ({
        actores: juntos((i) => (['celebrar', 'bailar', 'aplaudir'] as const)[i % 3]),
        cam: { x: sin(k * PI) * 0.8 - 0.4, y: 1.5, z: mix(7.4, 6.7, k), mx: 0, my: 1.72 },
      }),
      letras: (t, k) => {
        const l = d.stats.numbers.filter((x) => x.n > 0).slice(0, 4);
        l.forEach((x, i) => {
          const u = t - 0.3 - i * 0.35, o = sua(0, 0.25, u) * (1 - sua(0.94, 1, k)), px = l.length === 1 ? 50 : i % 2 ? 73 : 27, y = 13 + floor(i / 2) * 15;
          this.letra(`n${i}`, String(Math.round(x.n * sua(0, 0.9, u))), { x: px, y, talla: 17, negrita: true, o, sube: 1 - muelle(u), color: '#1D1F22' });
          this.letra(`l${i}`, x.label, { x: px, y: y + 9, talla: 5, o, color: '#1D1F22' });
        });
      },
    });

    // 6. La foto de grupo.
    const f0 = plan.final[0], clic = 2.6;
    const pose = (['posar', 'saludar', 'corazon', 'reir', 'celebrar'] as const);
    this.tomas.push({
      a: f0, b: plan.total + 1, decorado: apertura, corte: true,
      hacer: (t) => ({
        // tras el clic, quietos: es la foto
        actores: juntos((i) => pose[i % 5]).map((x) => ({ ...x, desde: t > clic ? t - clic : 0 })),
        cam: { x: 0, y: 1.35, z: t < clic ? mix(8.2, 6.5, sua(0, clic, t)) : 6.5 - min(0.35, (t - clic) * 0.05), mx: 0, my: 1.5 },
      }),
      letras: (t) => {
        this.marco(sua(clic, clic + 0.25, t));
        if (t > clic - 0.03) this.destello(1 - sua(clic, clic + 0.7, t));
        this.letra('fin', d.closing, { y: 14, talla: 8.6, negrita: true, o: sua(clic + 0.6, clic + 1.2, t), sombra: true });
        this.letra('firma', 'Junti', { y: 87.5, talla: 7, negrita: true, o: sua(clic + 1, clic + 1.6, t), color: '#1D1F22' });
      },
    });
  }

  // ── Rótulos ──
  private pieza(id: string, crea: () => HTMLElement) {
    let v = this.vivas.get(id);
    if (!v) {
      v = { el: crea(), visto: 0 };
      this.vivas.set(id, v);
      this.capa.append(v.el);
    }
    v.visto = this.fotograma;
    v.el.style.display = 'block';
    return v.el;
  }
  private caja(css: Partial<CSSStyleDeclaration>) {
    const e = document.createElement('div');
    Object.assign(e.style, { position: 'absolute', ...css });
    return e;
  }
  private letra(id: string, texto: string, o: { x?: number; y: number; talla: number; o: number; negrita?: boolean; sube?: number; color?: string; sombra?: boolean }) {
    if (o.o <= 0.01 || !texto) return;
    const suelta = o.x != null;
    const e = this.pieza(id, () => this.caja({ textAlign: 'center', lineHeight: '1.02', fontFamily: o.negrita ? HandBold : Hand }));
    if (e.textContent !== texto) e.textContent = texto;
    const s = e.style;
    s.left = suelta ? `${o.x! - 24}%` : '6%';
    s.width = suelta ? '48%' : '88%';
    s.top = `${o.y + (o.sube ?? 0) * 2.4}%`;
    s.fontSize = `${o.talla}cqw`;
    s.opacity = String(o.o);
    s.color = o.color ?? '#FFFFFF';
    s.textShadow = o.sombra ? '0 2px 14px rgba(15,18,28,.55)' : 'none';
  }
  private chip(texto: string, o: number) {
    if (o <= 0.01) return;
    const e = this.pieza('chip', () => {
      const c = this.caja({ left: '0', right: '0', top: '11.2%', textAlign: 'center' });
      const s = document.createElement('span');
      Object.assign(s.style, { display: 'inline-block', background: 'rgba(255,255,255,.92)', color: '#1D1F22', fontFamily: Hand, fontSize: '4.2cqw', lineHeight: '1.2', padding: '0.8cqw 3.4cqw', borderRadius: '5cqw' });
      c.append(s);
      return c;
    });
    if (e.firstChild!.textContent !== texto) e.firstChild!.textContent = texto;
    e.style.opacity = String(o);
  }
  /** Un bocadillo: `x`, desplazado del centro; `y`, su borde de abajo (%). */
  private bocadillo(id: string, texto: string, x: number, y: number, o: number, k: number, grande: boolean, de?: string) {
    if (o <= 0.01) return;
    const e = this.pieza(id, () => {
      const c = this.caja({ textAlign: 'center' });
      const b = document.createElement('div'), p = document.createElement('div');
      Object.assign(b.style, { display: 'inline-block', maxWidth: '100%', boxSizing: 'border-box', background: '#FFFFFF', color: '#1D1F22', fontFamily: Hand, lineHeight: '1.12', boxShadow: '0 8px 26px rgba(20,22,30,.18)' });
      Object.assign(p.style, { width: '4cqw', height: '4cqw', background: '#FFFFFF', transform: 'rotate(45deg)', margin: '-2.2cqw auto 0', borderRadius: '0.6cqw' });
      c.append(b, p);
      return c;
    });
    const b = e.firstChild as HTMLElement, t = de ? `${de}: ${texto}` : texto;
    if (b.textContent !== t) b.textContent = t;
    b.style.fontSize = grande ? '6cqw' : '4.8cqw';
    b.style.padding = grande ? '3.4cqw 5cqw' : '2cqw 3.6cqw';
    b.style.borderRadius = grande ? '5cqw' : '4cqw';
    const w = grande ? 84 : 46;
    e.style.width = `${w}%`;
    e.style.left = `${max(3, min(97 - w, 50 + x - w / 2))}%`;
    e.style.top = grande ? '16%' : 'auto';
    e.style.bottom = grande ? 'auto' : `${100 - y}%`;
    e.style.opacity = String(o);
    e.style.transform = `scale(${0.75 + 0.25 * k})`;
    e.style.transformOrigin = '50% 100%';
  }
  private panel(titulo: string, op: { texto: string; votos: number; correcta?: boolean }[], abierta: boolean, o: number) {
    if (o <= 0.01) return;
    const total = max(1, op.reduce((a, b) => a + b.votos, 0)), clave = titulo + op.map((x) => x.texto).join();
    const e = this.pieza('panel', () => this.caja({ left: '8%', right: '8%', top: '15.5%', background: '#FFFFFF', borderRadius: '5cqw', padding: '4cqw 4.6cqw', boxSizing: 'border-box', boxShadow: '0 8px 26px rgba(20,22,30,.18)', color: '#1D1F22' }));
    if (e.dataset.clave !== clave) {
      e.dataset.clave = clave;
      e.replaceChildren();
      const h = document.createElement('div');
      Object.assign(h.style, { fontFamily: HandBold, fontSize: '6cqw', lineHeight: '1.1', marginBottom: '2.4cqw' });
      h.textContent = corta(titulo, 80);
      e.append(h);
      for (const x of op.slice(0, 4)) {
        const f = document.createElement('div'), b = document.createElement('div'), t = document.createElement('div');
        Object.assign(f.style, { position: 'relative', height: '8.4cqw', borderRadius: '2.6cqw', background: '#EFEFF1', marginTop: '1.6cqw', overflow: 'hidden' });
        Object.assign(b.style, { position: 'absolute', left: '0', top: '0', bottom: '0', width: `${(x.votos / total) * 100}%`, background: !abierta && x.correcta ? '#8CCB8F' : this.acento, opacity: '0.45' });
        Object.assign(t.style, { position: 'absolute', left: '3cqw', right: '3cqw', top: '0', lineHeight: '8.4cqw', fontFamily: Hand, fontSize: '4.8cqw', whiteSpace: 'nowrap', overflow: 'hidden' });
        t.textContent = `${corta(x.texto, 30)}${x.votos ? `  ·  ${x.votos}` : ''}`;
        f.append(b, t);
        e.append(f);
      }
    }
    e.style.opacity = String(o);
  }
  private marco(o: number) {
    if (o <= 0.01) return;
    for (const [id, css] of [['m1', { left: '0', top: '0', width: '4%', height: '100%' }], ['m2', { right: '0', top: '0', width: '4%', height: '100%' }], ['m3', { left: '0', top: '0', width: '100%', height: '9%' }], ['m4', { left: '0', bottom: '0', width: '100%', height: '15%' }]] as const)
      this.pieza(id, () => this.caja({ background: '#FBFAF6', ...css })).style.opacity = String(o);
  }
  private destello(o: number) {
    if (o > 0.01) this.pieza('flash', () => this.caja({ inset: '0', background: '#FFFFFF' })).style.opacity = String(o);
  }
  /** Dónde cae la cabeza de alguien en la pantalla (%). */
  private donde(id: string) {
    const e = this.elenco.get(id);
    if (!e?.m) return null;
    const v = new THREE.Vector3(e.m.raiz.position.x, e.m.raiz.position.y + e.m.alto, e.m.raiz.position.z).project(this.camara);
    return { x: (v.x * 0.5 + 0.5) * 100, y: (0.5 - v.y * 0.5) * 100 };
  }

  private textura(uri: string) {
    let t = this.imagenes.get(uri);
    if (!t) {
      t = new THREE.Texture();
      t.colorSpace = THREE.SRGBColorSpace;
      this.imagenes.set(uri, t);
      const tex = t, i = new Image();
      if (!uri.startsWith('data:')) i.crossOrigin = 'anonymous';
      i.onload = () => {
        tex.image = i;
        tex.needsUpdate = true;
      };
      i.src = uri;
    }
    return t;
  }

  pintar(t: number) {
    const toma = this.tomas.find((x) => t >= x.a && t < x.b) ?? this.tomas[this.tomas.length - 1];
    const dentro = t - toma.a, k = clamp(dentro / (toma.b - toma.a));
    this.fotograma++;
    const t0 = performance.now();
    const dec = this.decorado(toma.decorado);
    for (const x of this.decorados.values()) x.grupo.visible = x === dec;
    dec.mover?.(t);
    this.escena.background = dec.fondo;
    this.escena.fog ??= new THREE.Fog('#fff', 11, 30);
    (this.escena.fog as THREE.Fog).color.set(dec.cielo[1]);
    this.sol.color.set(dec.sol);
    this.sol.intensity = dec.luz * 0.92;
    this.sol.position.set(2.4, 5.2, 4.4);
    this.cielo.color.set(dec.cielo[0]).lerp(new THREE.Color('#fff'), 0.6);
    this.cielo.groundColor.set(dec.cielo[1]);
    this.cielo.intensity = dec.ambiente;
    const { r, env } = dibujante();
    this.escena.environment = env;
    this.escena.environmentIntensity = dec.ambiente * 0.6;

    const { actores, cam, cuadro } = toma.hacer(dentro, k);
    for (const e of this.elenco.values()) if (e.m) e.m.raiz.visible = e.som.visible = false;
    const mundo = toma.decorado === 'mundo';
    actores.forEach((a, i) => {
      const e = this.actor(a.id), m = e.m.raiz;
      m.visible = true;
      e.som.visible = !mundo;
      const reloj = a.desde && toma.b > this.plan.total ? t - a.desde : t;
      let po = animar(a.que, reloj, e.s);
      // al llegar, deja de andar poco a poco
      if (a.desde && a.que !== 'andar' && toma.b <= this.plan.total) po = mezclar(animar('quieto', t, e.s), po, sua(a.desde - 0.1, a.desde + 0.35, dentro));
      e.m.objeto(OBJETO[a.que] ?? null);
      e.m.poner(po);
      if (mundo) {
        // de pie en su trozo de planeta, que va girando
        const nn = actores.length, ang = (i / nn) * PI * 2 - k * PI * 2 * ((nn - 1) / nn) * 0.9 + 0.12;
        m.position.set(sin(ang) * 1.5, cos(ang) * 1.5, 0.12);
        m.rotation.set(0, 0, -ang);
        m.scale.setScalar(0.72);
      } else {
        m.position.set(a.x, 0, a.z ?? 0);
        m.rotation.set(0, a.giro ?? 0, 0);
        m.scale.setScalar(1);
        e.som.position.set(a.x, 0.012, a.z ?? 0);
        (e.som.material as THREE.Material).opacity = 0.9 - min(0.6, po.y * 2);
      }
    });
    if (mundo && this.planeta) this.planeta.rotation.z = k * PI * 2 * ((actores.length - 1) / actores.length) * 0.9;

    // la foto, como una lámina grande detrás de ellos
    this.cuadro.visible = !!toma.cuadro && cuadro != null && cuadro > 0.01;
    if (this.cuadro.visible) {
      const l = toma.cuadro!.fotos, cada = max(1.2, (toma.b - toma.a - 0.6) / l.length);
      l.forEach((u) => this.textura(u));
      const tex = this.textura(l[min(l.length - 1, floor(dentro / cada))]);
      const im = tex.image as HTMLImageElement | undefined;
      const asp = im?.naturalWidth ? im.naturalWidth / im.naturalHeight : 1;
      const w = min(1.86, 1.62 * asp), h = w / asp;
      this.foto.scale.set(w, h, 1);
      if (this.foto.material.map !== tex) {
        this.foto.material.map = tex;
        this.foto.material.needsUpdate = true;
      }
      this.foto.visible = !!im?.naturalWidth;
      this.hoja.scale.set(w + 0.13, h + 0.13, 1);
      this.cuadro.position.set(0, 1.98 + (h + 0.13) / 2 + (1 - cuadro!) * 3, -0.55);
      this.cuadro.rotation.set(-0.05, 0, sin(t * 0.8) * 0.012 - 0.015 + (1 - cuadro!) * 0.2);
    }

    // la cámara, siempre con un poco de vida
    this.camara.position.set(cam.x + sin(t * 0.7) * 0.02, cam.y + sin(t * 0.53) * 0.014, cam.z);
    this.camara.lookAt(cam.mx, cam.my, cam.mz ?? 0);
    this.camara.updateMatrixWorld();

    const w = Math.round(W * this.escala), h = Math.round(H * this.escala);
    r.setPixelRatio(1);
    r.setSize(w, h, false);
    r.render(this.escena, this.camara);
    const x = this.lienzo.getContext('2d')!;
    x.globalAlpha = 1;
    x.drawImage(r.domElement, 0, 0, W, H);
    // viñeta y sombra para los subtítulos
    const g = x.createLinearGradient(0, H * 0.74, 0, H);
    g.addColorStop(0, 'rgba(16,18,28,0)');
    g.addColorStop(1, 'rgba(16,18,28,.55)');
    x.fillStyle = g;
    x.fillRect(0, H * 0.74, W, H * 0.26);
    // el cambio de escena: un círculo del color del grupo que se cierra y se abre
    const sig = this.tomas.find((q) => q.a > t);
    const d1 = toma.corte ? dentro : 9, d2 = sig?.corte ? sig.a - t : 9, u = min(d1 / 0.34, d2 / 0.24);
    if (u < 1) {
      x.fillStyle = this.acento;
      x.beginPath();
      x.rect(0, 0, W, H);
      x.arc(W / 2, H * 0.5, max(0.1, 760 * u * u * (3 - 2 * u)), 0, PI * 2, true);
      x.fill();
    }
    toma.letras?.(dentro, k);
    for (const v of this.vivas.values()) if (v.visto !== this.fotograma) v.el.style.display = 'none';

    // en un móvil justo, se pinta con menos detalle en vez de ir a tirones
    if (performance.now() - t0 > 30) {
      if (++this.lentas > 20 && this.escala > 0.55) {
        this.escala -= 0.15;
        this.lentas = 0;
      }
    } else this.lentas = max(0, this.lentas - 0.5);
  }

  soltar() {
    this.elenco.forEach((e) => e.m?.soltar());
    this.decorados.forEach((d) => {
      d.fondo.dispose();
      d.grupo.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of m.material ? [m.material].flat() : []) x.dispose();
      });
    });
    this.imagenes.forEach((t) => t.dispose());
    this.host.replaceChildren();
  }
}
