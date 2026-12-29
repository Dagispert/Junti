// El plató: un solo dibujante WebGL para todos los personajes que hay a la
// vista (el navegador admite pocos a la vez). Cada uno se pinta en su lienzo 2D.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

import { animar } from './animaciones';
import { crearMuneco, type Muneco, type Objeto, type Postura } from './modelo';
import type { Personaje } from './tipos';

let compartido: { r: THREE.WebGLRenderer; env: THREE.Texture } | null = null;
export function dibujante() {
  // (si el móvil recupera memoria y se pierde, se hace otro)
  if (compartido?.r.getContext().isContextLost()) compartido = null;
  if (!compartido) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.setClearColor(0x000000, 0);
    const pm = new THREE.PMREMGenerator(r);
    const env = pm.fromScene(new RoomEnvironment(), 0.05).texture;
    pm.dispose();
    compartido = { r, env };
  }
  return compartido;
}

/** Sombra suave de contacto, bajo los pies. */
let sombraTex: THREE.Texture | null = null;
export function sombra(radio = 0.34) {
  if (!sombraTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(25,18,14,.5)');
    g.addColorStop(0.5, 'rgba(25,18,14,.2)');
    g.addColorStop(1, 'rgba(25,18,14,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    sombraTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radio * 2.6, radio * 2),
    new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false, toneMapped: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  return m;
}

export type Plano = 'cuerpo' | 'busto' | 'cara';

export class Plato {
  private escena = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
  private muneco: Muneco | null = null;
  private suelo = sombra();
  private clave = '';
  private mira = { y: 0.9, d: 5 };

  constructor() {
    const sol = new THREE.DirectionalLight('#fff2e2', 2.0);
    sol.position.set(1.6, 3.2, 3.2);
    sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024);
    sol.shadow.radius = 5;
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.012;
    Object.assign(sol.shadow.camera, { left: -1.1, right: 1.1, top: 2.2, bottom: -0.6, near: 0.5, far: 9 });
    const contra = new THREE.DirectionalLight('#cfe0ff', 1.5);
    contra.position.set(-2.4, 2.6, -2.6);
    this.escena.add(sol, contra, new THREE.HemisphereLight('#ffffff', '#cdb8a6', 0.5), this.suelo);
    this.escena.environmentIntensity = 0.55;
  }

  vestir(p: Personaje) {
    const c = JSON.stringify({ ...p, cara: 0 });
    if (c === this.clave) return;
    this.clave = c;
    const nuevo = crearMuneco(p);
    this.muneco?.soltar();
    this.muneco = nuevo;
    this.escena.add(nuevo.raiz);
  }

  /** Pinta la postura en el lienzo. `giro` gira el personaje; `k` acerca poco a poco al plano. */
  pintar(
    lienzo: HTMLCanvasElement, ancho: number, alto: number, postura: Postura,
    o: { plano: Plano; giro?: number; objeto?: Objeto | null; k?: number },
  ) {
    if (!this.muneco) return;
    const { r, env } = dibujante();
    this.escena.environment = env;
    const H = this.muneco.alto;
    const meta =
      o.plano === 'cuerpo' ? { y: H * 0.5, d: (H * 0.63) / Math.tan(0.2094) }
      : o.plano === 'busto' ? { y: H - 0.31, d: 1.85 }
      : { y: H - 0.225, d: 1.18 };
    const k = o.k ?? 1;
    this.mira.y += (meta.y - this.mira.y) * k;
    this.mira.d += (meta.d - this.mira.d) * k;
    // si el hueco es estrecho, se aleja para que quepan los brazos
    const asp = ancho / alto;
    const d = this.mira.d * Math.max(1, (o.plano === 'cuerpo' ? 0.56 : 0.94) / asp);
    this.camara.aspect = asp;
    this.camara.position.set(0, this.mira.y + d * 0.035, d);
    this.camara.lookAt(0, this.mira.y, 0);
    this.camara.updateProjectionMatrix();
    this.muneco.raiz.rotation.y = o.giro ?? 0;
    this.muneco.objeto(o.objeto ?? null);
    this.muneco.poner(postura);
    this.suelo.position.x = postura.x;
    (this.suelo.material as THREE.Material).opacity = 1 - Math.min(0.7, postura.y * 2.4);
    if (lienzo.width !== ancho) lienzo.width = ancho;
    if (lienzo.height !== alto) lienzo.height = alto;
    r.setPixelRatio(1);
    r.setSize(ancho, alto, false);
    r.render(this.escena, this.camara);
    const x = lienzo.getContext('2d')!;
    x.clearRect(0, 0, ancho, alto);
    x.drawImage(r.domElement, 0, 0);
  }

  soltar() {
    this.muneco?.soltar();
    this.muneco = null;
    this.clave = '';
  }
}

// ── El retrato (para el círculo del perfil): se hace una vez y se guarda ──
let deRetratos: Plato | null = null;
const retratos = new Map<string, string>();
export const claveRetrato = (p: Personaje) => JSON.stringify({ ...p, cara: 0 });
export function retrato(p: Personaje, px = 224): string {
  const c = claveRetrato(p);
  const ya = retratos.get(c);
  if (ya) return ya;
  deRetratos ??= new Plato();
  deRetratos.vestir(p);
  const l = document.createElement('canvas');
  const po = { ...animar('quieto', 1.2), parpado: 0, mirarX: 0, cabZ: 0.05, cabY: 0, cejas: 0.25 };
  deRetratos.pintar(l, px, px, po, { plano: 'cara', giro: 0.14 });
  const u = l.toDataURL('image/webp', 0.9);
  retratos.set(c, u);
  return u;
}
