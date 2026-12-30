// Lo que comparten los juegos en 3D. Todo ligero a propósito: sin sombras
// calculadas, sin texturas grandes, y cada trozo de mundo en una sola malla con
// los colores en los vértices (una orden de dibujo por trozo).
// La identidad: el mundo se curva hacia abajo, como un planeta pequeño, y los
// personajes son recortes de papel de pie sobre él.

import * as THREE from 'three';

import type { Tira } from './comun';

/** Cuánto se curva: x hacia los lados, z hacia el fondo. */
const curva = { value: new THREE.Vector2(0, 0) };
const CURVAR = `mvPosition = modelViewMatrix * mvPosition;
mvPosition.y -= mvPosition.x * mvPosition.x * uCurva.x + max(0.0, -mvPosition.z - uLejos) * max(0.0, -mvPosition.z - uLejos) * uCurva.y;`;
const lejos = { value: 0 };
export const curvar = (x: number, z: number, desde: number) => { curva.value.set(x, z); lejos.value = desde; };
export function curvado<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = (s) => {
    s.uniforms.uCurva = curva; s.uniforms.uLejos = lejos;
    s.vertexShader = 'uniform vec2 uCurva;\nuniform float uLejos;\n' + s.vertexShader.replace('#include <project_vertex>', THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', CURVAR));
  };
  m.customProgramCacheKey = () => 'curvado';
  return m;
}
const v = new THREE.Vector3();
/** Dónde queda en pantalla (0–1) un punto del mundo ya curvado. */
export function enPantalla(c: THREE.PerspectiveCamera, x: number, y: number, z: number): [number, number] {
  v.set(x, y, z).applyMatrix4(c.matrixWorldInverse);
  const d = Math.max(0, -v.z - lejos.value);
  v.y -= v.x * v.x * curva.value.x + d * d * curva.value.y;
  v.applyMatrix4(c.projectionMatrix);
  return [(v.x + 1) / 2, (1 - v.y) / 2];
}

/** Junta piezas de colores en una sola geometría. */
export class Taller {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = [];
  private c = new THREE.Color(); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler();
  pieza(g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, [rx, ry, rz]: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) {
    const n = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(this.m.compose(new THREE.Vector3(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), new THREE.Vector3(...s)));
    this.c.set(color);
    const p = n.attributes.position.array, o = n.attributes.normal.array;
    for (let i = 0; i < p.length; i++) { this.pos.push(p[i]); this.nor.push(o[i]); }
    for (let i = 0; i < p.length / 3; i++) this.col.push(this.c.r, this.c.g, this.c.b);
    n.dispose(); return this;
  }
  /** caja con la base en y */
  caja(color: string, x: number, y: number, z: number, w: number, h: number, d: number, giro = 0) { return this.pieza(CUBO, color, x, y + h / 2, z, [0, giro, 0], [w, h, d]); }
  bola(color: string, x: number, y: number, z: number, r: number, alto = 1) { return this.pieza(BOLA, color, x, y, z, [0, 0, 0], [r, r * alto, r]); }
  cono(color: string, x: number, y: number, z: number, r: number, h: number, giro = 0) { return this.pieza(CONO, color, x, y + h / 2, z, [0, giro, 0], [r, h, r]); }
  tubo(color: string, x: number, y: number, z: number, r: number, h: number, inclina = 0) { return this.pieza(TUBO, color, x, y + h / 2, z, [0, 0, inclina], [r, h, r]); }
  fin() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}
const CUBO = new THREE.BoxGeometry(1, 1, 1), BOLA = new THREE.IcosahedronGeometry(1, 2), CONO = new THREE.ConeGeometry(1, 1, 7), TUBO = new THREE.CylinderGeometry(1, 1, 1, 10);
export const COLORES = () => curvado(new THREE.MeshLambertMaterial({ vertexColors: true }));

/** El recorte de papel de un personaje: un plano por persona, y cambia de dibujo. Pies en y = 0. */
export class Recorte {
  malla: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private tex: THREE.CanvasTexture[];
  n = -1;
  constructor(t: Tira, r: THREE.WebGLRenderer, opaco = 1, conCurva = true) {
    this.tex = t.img.map((c) => { const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; r.initTexture(x); return x; });
    const g = new THREE.PlaneGeometry(t.w, t.h); g.translate(0, t.h / 2 - 8, 0);
    this.malla = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: opaco, alphaTest: 0.02, side: THREE.DoubleSide, toneMapped: false, fog: false, premultipliedAlpha: false }));
    // (lejos de la cámara la curva lo deformaría: ahí va sin ella y de cara a la cámara)
    if (conCurva) curvado(this.malla.material);
    this.dibujo(0);
  }
  dibujo(i: number) { if (i !== this.n) { this.n = i; this.malla.material.map = this.tex[i]; if (!this.malla.material.userData.ya) { this.malla.material.needsUpdate = true; this.malla.material.userData.ya = true; } } }
  quitar() { this.tex.forEach((t) => t.dispose()); this.malla.geometry.dispose(); this.malla.material.dispose(); }
}

/** Mancha de sombra bajo las cosas. */
export function mancha(w: number, d: number, alfa = 0.2) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), curvado(new THREE.MeshBasicMaterial({ color: '#10202A', transparent: true, opacity: alfa, depthWrite: false })));
  m.rotation.x = -Math.PI / 2; m.scale.set(w / 2, d / 2, 1); return m;
}

/** La escena, ajustada a su sitio. null si el móvil no puede con WebGL. */
export function escena(sitio: HTMLElement, fov: number) {
  let r: THREE.WebGLRenderer;
  try { r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  sitio.append(r.domElement);
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(fov, 1, 10, 6000);
  let fino = Math.min(2, window.devicePixelRatio || 1), al = () => {};
  const medir = () => { const w = sitio.clientWidth || 1, h = sitio.clientHeight || 1; r.setPixelRatio(fino); r.setSize(w, h, false); c.aspect = w / h; al(); c.updateProjectionMatrix(); c.updateMatrixWorld(); };
  const ro = new ResizeObserver(medir); ro.observe(sitio);
  // si el móvil va justo, se baja la resolución (una o dos veces) en vez de ir a tirones
  let lento = 0, cuenta = 0;
  const vigila = (dt: number) => { if (++cuenta < 40) return; lento = lento * 0.95 + (dt > 0.026 ? 0.05 : 0); if (lento > 0.6 && fino > 1) { fino = Math.max(1, fino - 0.5); lento = 0; cuenta = 0; medir(); } };
  return {
    r, s, c, vigila,
    alMedir: (f: () => void) => { al = f; medir(); },
    quitar: () => { ro.disconnect(); s.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const t = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(t) ? t : t ? [t] : []).forEach((q) => { (q as THREE.MeshBasicMaterial).map?.dispose(); q.dispose(); }); }); r.dispose(); r.forceContextLoss(); r.domElement.remove(); },
  };
}
