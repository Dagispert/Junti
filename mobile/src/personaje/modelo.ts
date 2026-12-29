// El personaje en 3D, construido con código (sin archivos): cuerpo alto y de
// corte limpio, manos con sus dedos articulados, cara de rasgos sencillos y el
// pelo esculpido en mechones. Medidas en «metros»: mide alrededor de 1,8.

import * as THREE from 'three';

import type { Personaje } from './tipos';

const { sin, cos, PI, abs, max, min, hypot } = Math;
const suave = (a: number, b: number, x: number) => {
  const k = max(0, min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export type Boca = 'normal' | 'abierta' | 'risa' | 'o' | 'triste';
/** Una postura: giros de cada articulación (radianes), sitio del cuerpo y gesto. */
export type Postura = {
  x: number; y: number; z: number; giro: number;
  cadX: number; cadZ: number; pechoX: number; pechoY: number; pechoZ: number;
  cabX: number; cabY: number; cabZ: number;
  /** brazos: adelante (X), hacia fuera (Z), sobre sí mismo (Y), codo y muñeca; I = su izquierda, D = su derecha */
  hIX: number; hIZ: number; hIY: number; cI: number; mI: number; gI: number;
  hDX: number; hDZ: number; hDY: number; cD: number; mD: number; gD: number;
  /** dedos: 0 estirados, 1 puño; el índice aparte (para señalar) */
  dI: number; dD: number; iI: number; iD: number;
  pIX: number; pIZ: number; rI: number; pDX: number; pDZ: number; rD: number;
  parpado: number; mirarX: number; mirarY: number; cejas: number; enfado: number; abrir: number;
  boca: Boca;
};
export const QUIETO: Postura = {
  x: 0, y: 0, z: 0, giro: 0, cadX: 0, cadZ: 0, pechoX: 0, pechoY: 0, pechoZ: 0,
  cabX: 0, cabY: 0, cabZ: 0,
  hIX: 0, hIZ: 0.17, hIY: 0, cI: 0.22, mI: 0, gI: 0, hDX: 0, hDZ: 0.17, hDY: 0, cD: 0.22, mD: 0, gD: 0,
  dI: 0.28, dD: 0.28, iI: 0, iD: 0,
  pIX: 0, pIZ: 0.045, rI: 0, pDX: 0, pDZ: 0.045, rD: 0,
  parpado: 0, mirarX: 0, mirarY: 0, cejas: 0, enfado: 0, abrir: 0, boca: 'normal',
};
export function mezclar(a: Postura, b: Postura, k: number): Postura {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const o = { ...a } as Record<string, unknown>;
  for (const c in a) {
    const x = (a as Record<string, unknown>)[c];
    if (typeof x === 'number') o[c] = mix(x, (b as Record<string, unknown>)[c] as number, k);
  }
  o.boca = k < 0.5 ? a.boca : b.boca;
  return o as Postura;
}

// ── Medidas (las mismas para todos; la altura cambia la escala) ──
const PIERNA = 0.76, PIE = 0.095, TRONCO = 0.5, PECHO = 0.2;
const L1 = 0.27, L2 = 0.245, HX = 0.176, HY = 0.232;
const R = 0.15; // la medida de la cara: x, y de los rasgos van en estas unidades

/**
 * Lleva una mano a un sitio (en el espacio del pecho: x hacia su izquierda, y
 * desde la cintura, z hacia delante) y dice cómo poner hombro y codo. `codo`:
 * hacia dónde apunta el codo.
 */
export function llevar(
  o: Postura, lado: 'I' | 'D', a: [number, number, number], codo: [number, number, number] = [0.5, -1, -0.3],
) {
  // se calcula como brazo izquierdo y el derecho es su espejo
  const s = lado === 'I' ? 1 : -1;
  const t = new THREE.Vector3(a[0] * s - HX, a[1] - HY, a[2]);
  const d = min(t.length(), (L1 + L2) * 0.995);
  const c = PI - Math.acos(max(-1, min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))));
  const base = (u: THREE.Vector3, v: THREE.Vector3) => {
    const x = u.clone().normalize(), y = v.clone().addScaledVector(x, -v.dot(x)).normalize();
    return new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y));
  };
  const local = base(new THREE.Vector3(0, -(L1 + L2 * cos(c)), L2 * sin(c)), new THREE.Vector3(0, -1, -0.0001));
  const m = base(t, new THREE.Vector3(...codo)).multiply(local.transpose());
  const e = new THREE.Euler().setFromRotationMatrix(m, 'XZY');
  const k = o as unknown as Record<string, number>;
  k[`h${lado}X`] = -e.x;
  k[`h${lado}Z`] = e.z;
  k[`h${lado}Y`] = e.y;
  k[`c${lado}`] = c;
}

export type Objeto =
  | 'micro' | 'camara' | 'libro' | 'lupa' | 'lapiz' | 'movil' | 'mochila' | 'corazon';

export type Muneco = {
  raiz: THREE.Group;
  alto: number;
  cabeza: THREE.Object3D;
  poner: (p: Postura) => void;
  objeto: (o: Objeto | null) => void;
  soltar: () => void;
};

/** La cabeza: una caja muy redondeada. Medias medidas y cuánto se estrecha la mandíbula. */
const FORMAS = {
  redonda: { a: 0.139, b: 0.152, c: 0.139, n: 2.5, j: -0.02 },
  ovalada: { a: 0.131, b: 0.166, c: 0.138, n: 2.5, j: 0.06 },
  cuadrada: { a: 0.137, b: 0.158, c: 0.139, n: 3.5, j: -0.03 },
  corazon: { a: 0.139, b: 0.158, c: 0.138, n: 2.5, j: 0.17 },
};
const estrecha = (f: (typeof FORMAS)['redonda'], y: number) => 1 - f.j * suave(0.2, -1, y / f.b);
function cabezaEn(forma: Personaje['forma'], d: THREE.Vector3, out = new THREE.Vector3()) {
  const f = FORMAS[forma];
  const k = Math.pow(
    Math.pow(abs(d.x) / f.a, f.n) + Math.pow(abs(d.y) / f.b, f.n) + Math.pow(abs(d.z) / f.c, f.n), -1 / f.n,
  );
  out.set(d.x * k, d.y * k, d.z * k);
  out.x *= estrecha(f, out.y);
  return out;
}

/** Una bola de direcciones con muchos puntos, para dar forma a la cabeza y al pelo. */
function bola(n: number, m: number, f: (d: THREE.Vector3, out: THREE.Vector3) => void) {
  const g = new THREE.SphereGeometry(1, n, m);
  const p = g.attributes.position as THREE.BufferAttribute;
  const d = new THREE.Vector3(),
    o = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    f(d, o);
    p.setXYZ(i, o.x, o.y, o.z);
  }
  g.computeVertexNormals();
  // la costura de la bola: las dos orillas con la misma normal
  const nn = g.attributes.normal as THREE.BufferAttribute;
  for (let j = 0; j <= m; j++) {
    const a = j * (n + 1),
      b = a + n;
    const v = new THREE.Vector3(
      nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b),
    ).normalize();
    nn.setXYZ(a, v.x, v.y, v.z);
    nn.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/** Un tubo que se afina, por una curva (mechones, coletas, cejas, boca). */
function mechon(
  pts: [number, number, number][],
  radio: (k: number) => number,
  aplastar = 1,
  n = 22,
  m = 10,
) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const fr = c.computeFrenetFrames(n, false);
  const pos: number[] = [],
    idx: number[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const k = i / n,
      o = c.getPointAt(k),
      r = radio(k);
    for (let j = 0; j < m; j++) {
      const a = (j / m) * PI * 2;
      v.copy(o)
        .addScaledVector(fr.normals[i], cos(a) * r * aplastar)
        .addScaledVector(fr.binormals[i], sin(a) * r);
      pos.push(v.x, v.y, v.z);
      if (i < n) {
        const p = i * m + j,
          q = i * m + ((j + 1) % m);
        idx.push(p, q, p + m, q, q + m, p + m);
      }
    }
  }
  const fin = (i: number, alreves: boolean) => {
    const o = c.getPointAt(i / n),
      k = pos.length / 3;
    pos.push(o.x, o.y, o.z);
    for (let j = 0; j < m; j++) {
      const p = i * m + j,
        q = i * m + ((j + 1) % m);
      if (alreves) idx.push(k, q, p);
      else idx.push(k, p, q);
    }
  };
  fin(0, true);
  fin(n, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Un mechón esculpido: ancho sobre la cabeza, con sus vetas, y acabado en
 * punta. Se aplana según lo que tiene detrás (el centro de la cabeza).
 */
function gajo(
  pts: THREE.Vector3[], ancho: number, grueso: number,
  o: { ini?: number; punta?: number; vetas?: number; n?: number } = {},
) {
  const { ini = 0.45, punta = 0.02, vetas = 0.07, n = 26 } = o, m = 18;
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const pos: number[] = [], idx: number[] = [];
  const fuera = new THREE.Vector3(), lado = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const k = i / n, p = c.getPointAt(k), t = c.getTangentAt(k);
    fuera.set(p.x, max(p.y, -0.04) * 0.85, p.z);
    fuera.addScaledVector(t, -fuera.dot(t)).normalize();
    lado.crossVectors(t, fuera).normalize();
    // más estrecho al nacer, lleno en medio y en punta al final
    const w = mix(ini, 1, suave(0, 0.35, k)) * mix(1, punta, Math.pow(suave(0.45, 1, k), 1.4));
    for (let j = 0; j < m; j++) {
      const a = (j / m) * PI * 2;
      const v = 1 + vetas * cos(a * 6) * (sin(a) > -0.2 ? 1 : 0);
      const x = cos(a) * ancho * w * v, y = sin(a) * grueso * Math.pow(w, 0.7) * v;
      pos.push(p.x + lado.x * x + fuera.x * y, p.y + lado.y * x + fuera.y * y, p.z + lado.z * x + fuera.z * y);
      if (i < n) {
        const q = i * m + j, r = i * m + ((j + 1) % m);
        idx.push(q, r, q + m, r, r + m, q + m);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Caja muy redondeada (n alto = más cuadrada). */
const taco = (x: number, y: number, z: number, n = 4, m = 26) =>
  bola(m, Math.round(m * 0.7), (d, o) => {
    const k = Math.pow(Math.pow(abs(d.x), n) + Math.pow(abs(d.y), n) + Math.pow(abs(d.z), n), -1 / n);
    o.set(d.x * k * x, d.y * k * y, d.z * k * z);
  });

type Anillo = { y: number; r: number; c: string; /** delante/detrás frente a los lados */ z?: number; dz?: number };
/**
 * Una pieza de cuerpo o ropa hecha de anillos, de arriba abajo, que se dobla
 * por sus articulaciones (piel de dos o tres huesos).
 */
function carne(
  anillos: Anillo[],
  huesos: THREE.Bone[],
  juntas: { y: number; ancho: number }[],
  mat: THREE.Material,
  m = 28,
  cuadrado = 2.5,
) {
  // entre anillos del mismo color se suaviza con puntos intermedios
  const filas: Anillo[] = [];
  anillos.forEach((a, i) => {
    const b = anillos[i + 1];
    filas.push(a);
    if (!b || b.c !== a.c || abs(b.y - a.y) < 0.012) return;
    const pre = anillos[i - 1]?.c === a.c ? anillos[i - 1] : a,
      pos = anillos[i + 2]?.c === b.c ? anillos[i + 2] : b;
    const n = max(1, Math.round(abs(b.y - a.y) / 0.022));
    for (let j = 1; j < n; j++) {
      const k = j / n;
      const cr = (p0: number, p1: number, p2: number, p3: number) =>
        0.5 * (2 * p1 + (p2 - p0) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k +
          (3 * p1 - p0 - 3 * p2 + p3) * k * k * k);
      filas.push({
        y: mix(a.y, b.y, k),
        r: max(0.001, cr(pre.r, a.r, b.r, pos.r)),
        z: mix(a.z ?? 1, b.z ?? 1, k),
        dz: mix(a.dz ?? 0, b.dz ?? 0, k),
        c: a.c,
      });
    }
  });
  const pos: number[] = [], col: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  filas.forEach((f, i) => {
    c.set(f.c);
    // qué hueso manda a esta altura
    let h = 0, w = 0;
    juntas.forEach((ju, k) => {
      const q = suave(ju.y + ju.ancho, ju.y - ju.ancho, f.y);
      if (q > 0) {
        h = k;
        w = q;
      }
    });
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * PI * 2;
      // el contorno, un poco cuadrado: corte de juguete, no de globo
      const e = Math.pow(Math.pow(abs(sin(a)), cuadrado) + Math.pow(abs(cos(a)), cuadrado), -1 / cuadrado);
      pos.push(sin(a) * f.r * e, f.y, cos(a) * f.r * e * (f.z ?? 1) + (f.dz ?? 0));
      col.push(c.r, c.g, c.b);
      si.push(h, min(h + 1, huesos.length - 1), 0, 0);
      sw.push(1 - w, w, 0, 0);
      if (i < filas.length - 1 && j < m) {
        const p = i * (m + 1) + j,
          q = p + m + 1;
        idx.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nn = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < filas.length; i++) {
    const a = i * (m + 1), b = a + m;
    const v = new THREE.Vector3(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize();
    nn.setXYZ(a, v.x, v.y, v.z);
    nn.setXYZ(b, v.x, v.y, v.z);
  }
  const malla = new THREE.SkinnedMesh(g, mat);
  malla.frustumCulled = false;
  return malla;
}

const tono = (hex: string, k: number) => {
  const c = new THREE.Color(hex), h = { h: 0, s: 0, l: 0 };
  c.getHSL(h);
  return '#' + c.setHSL(h.h, h.s, max(0, min(1, h.l * k))).getHexString();
};
const hacia = (hex: string, otro: string, k: number) =>
  '#' + new THREE.Color(hex).lerp(new THREE.Color(otro), k).getHexString();

/**
 * La mano entera en una sola pieza: palma y cinco dedos con tres falanges, con
 * nudillos marcados y uñas. Colgando: dedos hacia abajo, pulgar hacia delante.
 */
function hacerMano(muneca: THREE.Bone, lado: number, piel: string, mat: THREE.Material) {
  const huesos: THREE.Bone[] = [muneca];
  const dedos: { b: THREE.Bone[]; pulgar: boolean }[] = [];
  const pos: number[] = [], col: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  const cp = new THREE.Color(piel), cu = new THREE.Color(hacia(piel, '#ffe9df', 0.42)), ca = new THREE.Color(hacia(piel, '#d2543c', 0.16));
  const sumar = (g: THREE.BufferGeometry, m: THREE.Matrix4, peso: (v: THREE.Vector3) => [number, number, number], color: (v: THREE.Vector3) => THREE.Color) => {
    const b = pos.length / 3, p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const [h1, h2, w] = peso(v), c = color(v);
      v.applyMatrix4(m);
      pos.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
      si.push(h1, h2, 0, 0);
      sw.push(1 - w, w, 0, 0);
    }
    const ix = g.index!;
    for (let i = 0; i < ix.count; i++) idx.push(b + ix.getX(i));
    g.dispose();
  };
  // la palma: nace fina en la muñeca y se abre hacia los nudillos
  const palma = bola(26, 22, (d, o) => {
    const n = 3, k = Math.pow(Math.pow(abs(d.x), n) + Math.pow(abs(d.y), n) + Math.pow(abs(d.z), n), -1 / n);
    const y = d.y * k, ab = suave(1, -0.5, y);
    o.set(d.x * k * mix(0.021, 0.0185, ab), y * 0.05, d.z * k * mix(0.027, 0.046, ab));
  });
  sumar(palma, new THREE.Matrix4().makeTranslation(0, -0.045, 0.002), () => [0, 0, 0], () => cp);
  const dedo = (z: number, y: number, largo: number, r: number, base: THREE.Euler, pulgar = false) => {
    const raiz = new THREE.Bone();
    raiz.position.set(pulgar ? -lado * 0.004 : 0, y, z);
    raiz.rotation.copy(base);
    muneca.add(raiz);
    const f = [0.44, 0.31, 0.25].map((x) => x * largo);
    const h2 = new THREE.Bone(), h3 = new THREE.Bone();
    h2.position.y = -f[0];
    h3.position.y = -f[1];
    raiz.add(h2);
    h2.add(h3);
    const i0 = huesos.length;
    huesos.push(raiz, h2, h3);
    dedos.push({ b: [raiz, h2, h3], pulgar });
    const total = f[0] + f[1] + f[2];
    // tubo de ocho caras blandas, con los nudillos algo más anchos
    const m = 12, n = 22, p2: number[] = [], i2: number[] = [];
    for (let i = 0; i <= n; i++) {
      const y2 = mix(0.012, -total, i / n), k = -y2 / total;
      const nud = Math.exp(-Math.pow((-y2 - f[0]) / 0.0055, 2)) + Math.exp(-Math.pow((-y2 - f[0] - f[1]) / 0.005, 2));
      const punta = Math.sqrt(max(0, 1 - Math.pow(max(0, (k - 0.8) / 0.2), 2.6)));
      const rr = r * (mix(1.06, 0.88, k) + nud * 0.07) * max(0.02, punta);
      for (let j = 0; j < m; j++) {
        const a = (j / m) * PI * 2, e = Math.pow(Math.pow(abs(cos(a)), 3) + Math.pow(abs(sin(a)), 3), -1 / 3);
        p2.push(cos(a) * rr * e * 0.92, y2, sin(a) * rr * e);
        if (i < n) {
          const q = i * m + j, w = i * m + ((j + 1) % m);
          i2.push(q, w, q + m, w, w + m, q + m);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3));
    g.setIndex(i2);
    raiz.updateMatrix();
    const peso = (v: THREE.Vector3): [number, number, number] => {
      const q = -v.y;
      return q < f[0] + 0.006 ? [i0, i0 + 1, suave(f[0] - 0.006, f[0] + 0.006, q)] : [i0 + 1, i0 + 2, suave(f[0] + f[1] - 0.006, f[0] + f[1] + 0.006, q)];
    };
    const mezcla = new THREE.Color();
    sumar(g, raiz.matrix, peso, (v) => mezcla.copy(cp).lerp(ca, suave(0.72, 1, -v.y / total)));
    // la uña, por el dorso
    const u = bola(12, 8, (d, o) => {
      const k = Math.pow(Math.pow(abs(d.y), 3.4) + Math.pow(abs(d.z), 3.4) + Math.pow(abs(d.x), 2), -1 / 3);
      o.set(lado * (r * 0.8) + d.x * 0.0018, -total * 0.87 + d.y * k * r * 0.82, d.z * k * r * 0.62);
    });
    sumar(u, raiz.matrix, () => [i0 + 1, i0 + 2, 1], () => cu);
  };
  const L = 0.079;
  dedo(0.0345, -0.083, L * 0.94, 0.0112, new THREE.Euler(-0.07, 0, 0));
  dedo(0.0115, -0.089, L * 1.05, 0.0115, new THREE.Euler(-0.02, 0, 0));
  dedo(-0.0112, -0.087, L * 0.98, 0.0112, new THREE.Euler(0.03, 0, 0));
  dedo(-0.0325, -0.079, L * 0.78, 0.0101, new THREE.Euler(0.1, 0, 0));
  dedo(0.033, -0.026, 0.077, 0.0132, new THREE.Euler(-0.78, 0, -lado * 0.22), true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  const malla = new THREE.SkinnedMesh(g, mat);
  malla.frustumCulled = false;
  return {
    malla, huesos,
    /** 0 estirada … 1 puño */
    cerrar: (k: number, indice: number) => {
      dedos.forEach(({ b, pulgar }, i) => {
        if (pulgar) {
          b[0].rotation.set(-0.78 + k * 0.42, 0, -lado * (0.22 + k * 0.62));
          b[1].rotation.z = -lado * k * 0.5;
          b[2].rotation.z = -lado * k * 0.65;
          return;
        }
        const q = i === 0 ? k * (1 - indice) : k, x = 0.9 + i * 0.05;
        b[0].rotation.z = -lado * q * 1.35 * x;
        b[1].rotation.z = -lado * q * 1.65;
        b[2].rotation.z = -lado * q * 1.05;
        // abierta, los dedos se separan un poco
        b[0].rotation.x = [-0.07, -0.02, 0.03, 0.1][i] * (1 + (1 - min(1, q * 3)) * 0.9);
      });
    },
  };
}

export function crearMuneco(p: Personaje): Muneco {
  const usados: { dispose: () => void }[] = [];
  const mat = (color: string, rough = 0.7, extra: THREE.MeshPhysicalMaterialParameters = {}) => {
    const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, ...extra });
    usados.push(m);
    return m;
  };
  const calido = { sheen: 0.55, sheenRoughness: 0.45, sheenColor: new THREE.Color('#ff8f66') };
  const piel = mat(p.piel, 0.55, calido);
  const pielColores = mat('#ffffff', 0.55, { vertexColors: true, ...calido });
  const tela = mat('#ffffff', 0.82, { vertexColors: true, sheen: 0.3, sheenRoughness: 0.7 });
  const pelo = mat(p.pelo, 0.5, { sheen: 0.4, sheenRoughness: 0.4, sheenColor: new THREE.Color(tono(p.pelo, 1.7)) });
  pelo.side = THREE.DoubleSide;
  const malla = (g: THREE.BufferGeometry, m: THREE.Material, padre: THREE.Object3D) => {
    const x = new THREE.Mesh(g, m);
    x.castShadow = x.receiveShadow = true;
    padre.add(x);
    return x;
  };

  const raiz = new THREE.Group();
  const escala = mix(0.9, 1.06, p.altura);
  const g = mix(0.88, 1.3, p.cuerpo), sil = p.silueta;
  const hombro = HX * mix(1.03, 0.92, sil) * mix(0.98, 1.05, p.cuerpo);
  const cint = mix(0.142, 0.122, sil) * g, cade = mix(0.142, 0.16, sil) * mix(0.93, 1.2, p.cuerpo);
  const T = TRONCO, P = PIERNA;

  // ── El esqueleto ──
  const hueso = (padre: THREE.Object3D, x: number, y: number, z: number) => {
    const b = new THREE.Bone();
    b.position.set(x, y, z);
    padre.add(b);
    return b;
  };
  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);
  const cadera = hueso(cuerpo, 0, PIE + P, 0);
  const pecho = hueso(cadera, 0, PECHO, 0);
  const cuello = hueso(pecho, 0, T - PECHO + 0.035, -0.008);
  const hI = hueso(pecho, hombro, HY, -0.004), hD = hueso(pecho, -hombro, HY, -0.004);
  const cI = hueso(hI, 0, -L1, 0), cD = hueso(hD, 0, -L1, 0);
  const mI = hueso(cI, 0, -L2, 0), mD = hueso(cD, 0, -L2, 0);
  const pasoX = mix(0.083, 0.09, sil) * mix(0.94, 1.16, p.cuerpo);
  const pI = hueso(cadera, pasoX, 0, 0), pD = hueso(cadera, -pasoX, 0, 0);
  const rI = hueso(pI, 0, -P * 0.5, 0), rD = hueso(pD, 0, -P * 0.5, 0);
  const tI = hueso(rI, 0, -P * 0.5, 0), tD = hueso(rD, 0, -P * 0.5, 0);
  const enlazar = (m: THREE.SkinnedMesh, origen: THREE.Object3D, huesos: THREE.Bone[]) => {
    raiz.updateMatrixWorld(true);
    m.castShadow = m.receiveShadow = true;
    m.geometry.applyMatrix4(origen.matrixWorld);
    raiz.add(m);
    m.bind(new THREE.Skeleton(huesos), new THREE.Matrix4());
    usados.push(m.skeleton);
  };

  // ── Tronco ──
  const A = p.colorArriba, Ao = tono(A, 0.84), Ac = tono(A, 1.07);
  const vestido = p.arriba === 'vestido', aire = vestido || p.arriba === 'tirantes';
  const suelta = p.arriba === 'sudadera' || p.arriba === 'chaqueta';
  const B = vestido ? A : p.colorAbajo;
  const ho = suelta ? 1.07 : 1;
  const zc = 0.62 * mix(1, 1.12, p.cuerpo);
  // (el cuello, aparte: en su color)
  enlazar(carne([
    { y: T + 0.1, r: 0.05, c: p.piel }, { y: T + 0.05, r: 0.0485, c: p.piel }, { y: T - 0.005, r: 0.054, c: p.piel }, { y: T - 0.04, r: aire ? 0.11 : 0.07, c: p.piel, z: 0.75 },
    ...(aire ? [{ y: T - 0.075, r: 0.158 * mix(1, 0.93, sil), c: p.piel, z: 0.6 }, { y: T - 0.13, r: 0.15 * mix(1, 0.95, sil), c: p.piel, z: 0.64 }] : []),
  ], [pecho], [], pielColores, 26, 2.1), cadera, [pecho]);
  const torso: Anillo[] = aire
    ? [{ y: T - 0.112, r: 0.15 * mix(1, 0.94, sil), c: A, z: 0.65 }, { y: T - 0.108, r: 0.16 * mix(1, 0.94, sil), c: A, z: 0.66 }]
    : [
        { y: T + 0.008, r: 0.052, c: A, z: 0.95 }, { y: T + 0.01, r: 0.062 * ho, c: A, z: 0.95 }, { y: T - 0.012, r: 0.082 * ho, c: A, z: 0.8 },
        { y: T - 0.03, r: 0.13 * ho * mix(1, 0.95, sil), c: A, z: 0.64 }, { y: T - 0.052, r: 0.166 * ho * mix(1, 0.93, sil), c: A, z: 0.58 }, { y: T - 0.085, r: 0.182 * ho * mix(1, 0.92, sil) * mix(0.98, 1.05, p.cuerpo), c: A, z: 0.58 },
      ];
  torso.push(
    { y: T * 0.66, r: mix(0.172, 0.155, sil) * ho * mix(0.96, 1.12, p.cuerpo), c: A, z: zc + 0.03, dz: 0.004 },
    { y: T * 0.4, r: mix(cint, 0.15, 0.15) * ho, c: A, z: zc + 0.08, dz: 0.006 * p.cuerpo },
    { y: T * 0.22, r: mix(cint, cade, 0.45) * ho, c: A, z: zc + 0.12, dz: 0.012 * p.cuerpo },
  );
  const falda = vestido || p.abajo === 'falda';
  const cinturon = p.arriba === 'camisa' && !falda;
  const metida = cinturon || (falda && !suelta);
  if (vestido) torso.push({ y: 0.07, r: cade, c: A, z: 0.74 });
  else if (metida) torso.push({ y: 0.055, r: cade * (falda ? 0.93 : 1), c: A, z: 0.74 });
  else if (suelta && falda) torso.push({ y: 0.105, r: cade * 1.1, c: A, z: 0.76 }, { y: 0.105, r: cade * 1.09, c: Ao, z: 0.76 }, { y: 0.055, r: cade * 1.1, c: Ao, z: 0.76 }, { y: 0.052, r: cade * 0.8, c: Ao, z: 0.76 });
  else if (suelta) torso.push({ y: 0.035, r: cade * 1.1, c: A, z: 0.74 }, { y: 0.035, r: cade * 1.07, c: Ao, z: 0.74 }, { y: -0.025, r: cade * 1.06, c: Ao, z: 0.74 }, { y: -0.028, r: cade * 0.8, c: Ao, z: 0.74 });
  else torso.push({ y: 0.0, r: cade * 1.06, c: A, z: 0.74 }, { y: -0.015, r: cade * 1.07, c: A, z: 0.74 }, { y: -0.018, r: cade * 0.8, c: A, z: 0.74 });
  {
    const m = carne(torso, [cadera, pecho], [], tela, 44, 2.6);
    const po = m.geometry.attributes.position as THREE.BufferAttribute,
      w = m.geometry.attributes.skinWeight as THREE.BufferAttribute, ix = m.geometry.attributes.skinIndex as THREE.BufferAttribute;
    for (let i = 0; i < w.count; i++) {
      const k = suave(T * 0.12, T * 0.6, po.getY(i));
      ix.setXYZW(i, 0, 1, 0, 0);
      w.setXYZW(i, 1 - k, k, 0, 0);
    }
    enlazar(m, cadera, [cadera, pecho]);
  }
  /** El frente de la ropa a una altura (desde la cadera), para poner cosas encima. */
  const frente = (y: number, x = 0) => {
    const f = [...torso].sort((a, b) => b.y - a.y);
    let i = f.findIndex((a) => a.y <= y);
    if (i < 1) i = 1;
    const a = f[i - 1], b = f[i], k = max(0, min(1, (a.y - y) / max(0.0001, a.y - b.y)));
    const rr = mix(a.r, b.r, k), z = mix(a.z ?? 1, b.z ?? 1, k), n = 2.6;
    return rr * z * Math.pow(max(0, 1 - Math.pow(abs(x) / rr, n)), 1 / n) + mix(a.dz ?? 0, b.dz ?? 0, k);
  };
  const alPecho = (y: number) => y - PECHO;
  if (aire)
    for (const s of [-1, 1])
      malla(mechon([[s * 0.092, alPecho(T - 0.105), 0.093], [s * 0.098, alPecho(T - 0.045), 0.062], [s * 0.1, alPecho(T - 0.022), 0], [s * 0.096, alPecho(T - 0.05), -0.062], [s * 0.09, alPecho(T - 0.108), -0.09]], () => 0.0085, 2.2, 26, 10), mat(A, 0.8), pecho);

  // ── Detalles de la ropa ──
  /** El pico de un cuello de camisa. */
  const cuelloCamisa = (color: string) => {
    const m = mat(color, 0.78, { side: THREE.DoubleSide });
    const banda = malla(new THREE.CylinderGeometry(0.058, 0.066, 0.04, 30, 1, true), m, pecho);
    banda.position.set(0, alPecho(T + 0.02), -0.004);
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(s * 0.072, 0.012);
      sh.lineTo(s * 0.082, -0.03);
      sh.lineTo(s * 0.024, -0.062);
      sh.closePath();
      const e = new THREE.ExtrudeGeometry(sh, { depth: 0.005, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 });
      const x = malla(e, m, pecho);
      x.position.set(s * 0.004, alPecho(T + 0.034), 0.064);
      x.rotation.set(-0.62, s * 0.66, s * 0.1);
    }
  };
  const boton = (y: number, c: string) => {
    const b = malla(new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 16), mat(c, 0.4), y > PECHO ? pecho : cadera);
    b.rotation.x = PI / 2;
    b.position.set(0, y > PECHO ? alPecho(y) : y, frente(y) + 0.006);
  };
  const tira = (x: number, y0: number, y1: number, r: number, m: THREE.Material, plano = 0.35, sale = 0.002) => {
    // una tira que baja por el pecho; el trozo de abajo va con la cadera
    const pts = (a: number, b: number, resta: number) => Array.from({ length: 7 }, (_, i) => {
      const y = mix(a, b, i / 6);
      return [x, y - resta, frente(y, x) + sale] as [number, number, number];
    });
    malla(mechon(pts(y0, min(y0, max(y1, PECHO - 0.02)), PECHO), () => r, plano, 18, 10), m, pecho);
    if (y1 < PECHO) malla(mechon(pts(PECHO + 0.03, y1, 0), () => r, plano, 14, 10), m, cadera);
  };
  if (p.arriba === 'polo') {
    cuelloCamisa(Ac);
    tira(0, T - 0.02, T - 0.15, 0.013, mat(Ac, 0.8), 0.3);
    boton(T - 0.07, '#F4F2EC');
    boton(T - 0.115, '#F4F2EC');
  } else if (p.arriba === 'camisa') {
    cuelloCamisa(Ac);
    tira(0, T - 0.02, 0.07, 0.015, mat(Ac, 0.8), 0.28);
    for (let i = 0; i < 4; i++) boton(T - 0.075 - i * 0.085, tono(A, 0.72));
    // el bolsillo del pecho
    const y = T - 0.155, bo = malla(taco(0.034, 0.038, 0.004, 5, 22), mat(Ac, 0.8), pecho);
    bo.position.set(0.082, alPecho(y), frente(y, 0.082) + 0.001);
    bo.rotation.y = 0.24;
    const bt = malla(new THREE.SphereGeometry(0.005, 10, 8), mat(tono(A, 0.7), 0.4), pecho);
    bt.position.set(0.083, alPecho(y) + 0.02, frente(y, 0.082) + 0.006);
  } else if (p.arriba === 'sudadera') {
    const cg = new THREE.TorusGeometry(0.078, 0.03, 20, 48), cp = cg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      // un rollo blando, más gordo por detrás
      const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), a = Math.atan2(x, y), rr = hypot(x, y) - 0.078;
      const k = mix(0.75, 1.5, suave(0.6, 3, abs(a)));
      cp.setXYZ(i, sin(a) * (0.082 + rr * k) * 1.1, z * k * 1.1, cos(a) * (0.078 + rr * k));
    }
    cg.computeVertexNormals();
    const cap = malla(cg, mat(A, 0.85, { side: THREE.DoubleSide }), pecho);
    cap.position.set(0, alPecho(T + 0.012), -0.018);
    cap.rotation.x = 0.3;
    const y = falda ? 0.16 : 0.115, bol = malla(taco(0.098, 0.052, 0.009, 4, 30), mat(tono(A, 0.94), 0.85), cadera);
    bol.position.set(0, y, frente(y) - 0.001);
    for (const s of [-1, 1]) tira(s * 0.03, T - 0.03, T - 0.145, 0.0045, mat('#F4F2EC', 0.7), 1, 0.005);
  } else if (p.arriba === 'chaqueta') {
    // abierta: por dentro asoma una camiseta clara
    const cl = p.colorArriba === '#F4F2EC' ? '#2E3F66' : '#F4F2EC';
    const parche = (y0: number, y1: number, padre: THREE.Object3D, resta: number) => {
      const n = 12, m = 20, pos: number[] = [], idx: number[] = [];
      for (let j = 0; j <= m; j++)
        for (let i = 0; i <= n; i++) {
          const y = mix(y0, y1, j / m), x = (i / n - 0.5) * 2 * mix(0.045, 0.062, suave(T, 0, y));
          pos.push(x, y - resta, frente(y, x) + 0.0035);
          if (i < n && j < m) {
            const q = j * (n + 1) + i;
            idx.push(q, q + n + 1, q + 1, q + n + 1, q + n + 2, q + 1);
          }
        }
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g2.setIndex(idx);
      g2.computeVertexNormals();
      malla(g2, mat(cl, 0.85), padre);
    };
    parche(T + 0.006, PECHO - 0.02, pecho, PECHO);
    parche(PECHO + 0.03, -0.02, cadera, 0);
    for (const s of [-1, 1]) {
      const pts = (a: number, b: number, resta: number) => Array.from({ length: 8 }, (_, i) => {
        const y = mix(a, b, i / 7), x = s * mix(0.048, 0.066, suave(T, 0, y));
        return [x, y - resta, frente(y, x) + 0.004] as [number, number, number];
      });
      const m = mat(Ao, 0.8);
      malla(mechon(pts(T + 0.008, PECHO - 0.02, PECHO), (k) => mix(0.017, 0.01, k), 0.6, 24, 10), m, pecho);
      malla(mechon(pts(PECHO + 0.03, -0.024, 0), () => 0.01, 0.6, 18, 10), m, cadera);
    }
  } else if (p.arriba === 'cuelloalto') {
    const c = malla(new THREE.LatheGeometry([[0.05, 0.062], [0.061, 0.058], [0.065, 0.045], [0.0625, 0.034], [0.066, 0.022], [0.068, 0.0], [0.075, -0.012]].map(([x, y]) => new THREE.Vector2(x, y)), 34), mat(A, 0.88, { side: THREE.DoubleSide }), pecho);
    c.position.set(0, alPecho(T + 0.014), -0.004);
  } else if (p.arriba === 'camiseta') {
    const c = malla(new THREE.TorusGeometry(0.06, 0.0065, 10, 34), mat(Ao, 0.85), pecho);
    c.rotation.x = PI / 2 + 0.12;
    c.position.set(0, alPecho(T + 0.007), 0);
  }

  // ── Cadera, cinturón y falda ──
  enlazar(carne([
    { y: 0.08, r: cade * 0.9, c: B, z: 0.72 }, { y: 0.02, r: cade * 0.99, c: B, z: 0.74 }, { y: -0.03, r: cade * 1.0, c: B, z: 0.68 },
    { y: -0.065, r: cade * 0.8, c: B, z: 0.62 }, { y: -0.09, r: cade * 0.4, c: B, z: 0.7 }, { y: -0.093, r: 0.004, c: B },
  ], [cadera], [], tela, 40, 2.7), cadera, [cadera]);
  if (cinturon) {
    const m = mat('#26272C', 0.5);
    const pts = Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * PI * 2, e = Math.pow(Math.pow(abs(sin(a)), 2.6) + Math.pow(abs(cos(a)), 2.6), -1 / 2.6);
      return new THREE.Vector3(sin(a) * cade * 1.005 * e, 0, cos(a) * cade * 1.005 * 0.74 * e);
    });
    const cur = new THREE.CatmullRomCurve3(pts, true);
    const c = malla(new THREE.TubeGeometry(cur, 80, 0.007, 8, true), m, cadera);
    c.scale.y = 2.6;
    c.position.y = 0.064;
    const h = malla(taco(0.026, 0.019, 0.006, 5, 20), mat('#C9CCD2', 0.3, { metalness: 0.5 }), cadera);
    h.position.set(0, 0.064, cade * 0.75 + 0.005);
    for (const s of [-1, 1]) {
      const l = malla(taco(0.006, 0.022, 0.004, 4, 12), mat(tono(B, 0.92), 0.85), cadera);
      l.position.set(s * 0.066, 0.064, cade * 0.73 + 0.003);
    }
  }
  if (falda) {
    const largo = P * (vestido ? 0.52 : 0.46);
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      pts.push(new THREE.Vector2(mix(cade * 1.0, cade * 1.52 + 0.012, Math.pow(k, 0.85)), mix(vestido ? 0.075 : 0.085, -largo, k)));
    }
    pts.push(new THREE.Vector2(cade * 1.44, -largo + 0.004));
    const geo = new THREE.LatheGeometry(pts, 84), po = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < po.count; i++) {
      const x = po.getX(i), y = po.getY(i), z = po.getZ(i), a = Math.atan2(x, z);
      const f = 1 + sin(a * 12) * suave(0.03, -largo, y) * 0.03;
      po.setXYZ(i, x * f, y, z * f * mix(0.76, 0.86, suave(0.07, -largo, y)));
    }
    geo.computeVertexNormals();
    malla(geo, mat(B, 0.82, { side: THREE.DoubleSide }), cadera);
  }

  // ── Brazos y manos ──
  const manga = { camiseta: 0.3, polo: 0.31, camisa: 0.33, sudadera: 0.95, chaqueta: 0.95, cuelloalto: 0.95, tirantes: 0, vestido: 0 }[p.arriba];
  const LB = L1 + L2, ab = 0.0455 * mix(0.88, 1.24, p.cuerpo) * mix(1.04, 0.92, sil);
  const brazoDe = (h: THREE.Bone, c: THREE.Bone, m: THREE.Bone, lado: number) => {
    const an: Anillo[] = [];
    const radio = (y: number) => y < 0.5 ? mix(ab * 1.06, ab * 0.84, y / 0.5) : y < 0.66 ? mix(ab * 0.84, ab * 0.9, (y - 0.5) / 0.16) : mix(ab * 0.9, 0.0275, (y - 0.66) / 0.34);
    if (manga < 0.5) {
      const y0 = manga ? manga - 0.05 : -0.05;
      if (!manga) an.push({ y: 0.033, r: 0.003, c: p.piel }, { y: 0.029, r: ab * 0.5, c: p.piel }, { y: 0.012, r: ab * 0.92, c: p.piel });
      for (const y of [y0, 0.2, 0.42, 0.5, 0.64, 0.82, 0.95, 1.02]) if (y >= y0) an.push({ y: -LB * max(y, 0.02), r: radio(max(0, y)), c: p.piel });
      enlazar(carne(an, [h, c], [{ y: -L1, ancho: 0.045 }], pielColores, 24, 2.2), h, [h, c]);
    }
    if (manga) {
      const gr = suelta ? 1.36 : manga > 0.5 ? 1.16 : 1.2;
      const mg: Anillo[] = [
        { y: 0.03, r: 0.003, c: A }, { y: 0.026, r: ab * 0.55, c: A }, { y: 0.008, r: ab * 1.0 * ho, c: A }, { y: -0.045, r: ab * gr * 1.03, c: A },
      ];
      if (manga < 0.5) {
        // corta: se abre hacia el borde, como un cono
        mg.push({ y: -LB * manga, r: ab * 1.52, c: A }, { y: -LB * manga - 0.0005, r: ab * 1.52, c: p.arriba === 'polo' ? Ac : A }, { y: -LB * manga - 0.006, r: ab * 1.5, c: p.arriba === 'polo' ? Ac : A }, { y: -LB * manga - 0.004, r: ab * 1.0, c: Ao });
      } else {
        mg.push({ y: -LB * 0.3, r: ab * gr, c: A }, { y: -LB * 0.52, r: ab * gr * 0.94, c: A }, { y: -LB * 0.72, r: ab * gr * 0.93, c: A }, { y: -LB * (suelta ? 0.89 : 0.96), r: suelta ? 0.046 * mix(0.95, 1.1, p.cuerpo) : 0.035, c: A });
        if (suelta) mg.push({ y: -LB * 0.89, r: 0.041, c: Ao }, { y: -LB * 0.98, r: 0.038, c: Ao });
        mg.push({ y: -LB * (suelta ? 0.982 : 0.965), r: 0.024, c: Ao });
      }
      enlazar(carne(mg, [h, c], [{ y: -L1, ancho: 0.05 }], tela, 28, 2.4), h, [h, c]);
      if (manga > 0.5) enlazar(carne([{ y: -LB * 0.9, r: 0.0285, c: p.piel }, { y: -LB * 1.02, r: 0.0272, c: p.piel }], [c], [], pielColores, 20, 2.2), h, [c]);
    }
    const ma = hacerMano(m, lado, p.piel, pielColores);
    ma.malla.geometry.scale(1.2, 1.2, 1.2);
    ma.huesos.forEach((b, i) => i && b.position.multiplyScalar(1.2));
    enlazar(ma.malla, m, ma.huesos);
    return ma;
  };
  const manoI = brazoDe(hI, cI, mI, 1), manoD = brazoDe(hD, cD, mD, -1);

  // ── Piernas y calzado ──
  const mu = 0.077 * mix(0.9, 1.26, p.cuerpo) * mix(0.98, 1.05, sil);
  const cubre = vestido || p.abajo === 'falda' ? 0 : p.abajo === 'corto' ? 0.46 : 1;
  const bota = p.calzado === 'botas';
  const piernaDe = (h: THREE.Bone, r: THREE.Bone, t: THREE.Bone, lado: number) => {
    const ju = [{ y: -P * 0.5, ancho: 0.06 }];
    if (cubre < 1) {
      const y0 = cubre ? cubre - 0.08 : 0;
      const an: Anillo[] = [];
      for (const [y, q] of [[0, 1], [0.2, 0.96], [0.4, 0.8], [0.5, 0.72], [0.66, 0.74], [0.86, 0.5], [1.0, 0.47]] as const) if (y >= y0) an.push({ y: -P * y, r: mu * q, c: p.piel });
      if (cubre) an.unshift({ y: -P * y0, r: mu * 0.8, c: p.piel });
      enlazar(carne(an, [h, r], ju, pielColores, 26, 2.2), h, [h, r]);
      if (!bota) enlazar(carne([{ y: -P * 0.87, r: mu * 0.5 + 0.007, c: '#F4F2EC' }, { y: -P * 0.875, r: mu * 0.5 + 0.009, c: '#F4F2EC' }, { y: -P * 1.02, r: mu * 0.47 + 0.008, c: '#F4F2EC' }], [r], [], tela, 24, 2.2), h, [r]);
    }
    if (cubre) {
      const Bo = tono(B, 0.88);
      const an: Anillo[] = [{ y: 0.045, r: mu * 0.8, c: B }, { y: 0.0, r: mu * 1.02, c: B }, { y: -0.05, r: mu * 1.09, c: B }];
      if (cubre === 1) an.push({ y: -P * 0.3, r: mu * 1.02, c: B }, { y: -P * 0.5, r: mu * 0.93, c: B }, { y: -P * 0.75, r: mu * 0.93, c: B }, { y: -P * (bota ? 0.9 : 0.985), r: mu * 0.98, c: B }, { y: -P * (bota ? 0.9 : 0.985) - 0.001, r: mu * 0.7, c: Bo });
      else an.push({ y: -P * cubre, r: mu * 1.2, c: B }, { y: -P * cubre - 0.008, r: mu * 1.18, c: Bo }, { y: -P * cubre - 0.006, r: mu * 0.8, c: Bo });
      enlazar(carne(an, [h, r], ju, tela, 32, 3), h, [h, r]);
    }
    const zap = new THREE.Group();
    zap.rotation.y = lado * 0.16;
    t.add(zap);
    const claro = p.colorCalzado === '#F4F2EC';
    const cz = mat(p.colorCalzado, 0.6), suela = mat(bota ? tono(p.colorCalzado, 0.45) : claro ? '#C9C4B8' : '#F4F2EC', 0.7);
    // el zapato: macizo y de aristas blandas, con la puntera más baja
    malla(bola(34, 24, (d, o) => {
      const n = 3.6, k = Math.pow(Math.pow(abs(d.x), n) + Math.pow(abs(d.y), n) + Math.pow(abs(d.z), n), -1 / n);
      const z = d.z * k, y = d.y * k, del = suave(-0.15, 0.55, z);
      o.set(d.x * k * mix(0.05, 0.057, del), (y > 0 ? y * mix(0.066, 0.034, del) : y * 0.036) - 0.032, z * 0.128 + 0.042);
    }), cz, zap);
    malla(taco(0.06, 0.0135, 0.134, 4, 30), suela, zap).position.set(0, -0.081, 0.043);
    if (bota) {
      const rr = max(mu * 0.98, 0.066);
      malla(new THREE.CylinderGeometry(rr, 0.052, 0.17, 30), cz, zap).position.set(0, 0.06, -0.012);
      const bo = malla(new THREE.TorusGeometry(rr, 0.008, 10, 30), mat(tono(p.colorCalzado, 0.8), 0.6), zap);
      bo.rotation.x = PI / 2;
      bo.position.set(0, 0.144, -0.012);
    }
    if (!bota || true)
      for (let i = 0; i < 3; i++) {
        const z = 0.05 + i * 0.022, y = -0.0 - i * 0.0095;
        malla(mechon([[-0.027, y - 0.002, z], [0, y + 0.006, z + 0.002], [0.027, y - 0.002, z]], () => 0.0042, 1, 8, 6), suela, zap);
      }
  };
  piernaDe(pI, rI, tI, 1);
  piernaDe(pD, rD, tD, -1);

  // ── La cabeza ──
  const F = FORMAS[p.forma];
  const cab = new THREE.Group();
  cab.position.set(0, F.b * 0.9 + 0.035, 0.012);
  cuello.add(cab);
  const superficie = (d: THREE.Vector3, o: THREE.Vector3) => cabezaEn(p.forma, d, o);
  malla(bola(60, 48, superficie), piel, cab);
  /** El punto de la cara a una altura y ancho dados, un poco por fuera si se pide. */
  const cara = (x: number, y: number, fuera = 0) => {
    const X = x * R, Y = y * R;
    const z = (a: number, b: number) => F.c * Math.pow(max(0.02, 1 - Math.pow(abs(a / estrecha(F, b)) / F.a, F.n) - Math.pow(abs(b) / F.b, F.n)), 1 / F.n);
    const v = new THREE.Vector3(X, Y, z(X, Y));
    if (fuera) {
      const e = 0.004;
      v.addScaledVector(new THREE.Vector3((z(X - e, Y) - z(X + e, Y)) / (2 * e), (z(X, Y - e) - z(X, Y + e)) / (2 * e), 1).normalize(), fuera);
    }
    return v;
  };
  const q = (v: THREE.Vector3): [number, number, number] => [v.x, v.y, v.z];
  // orejas: grandes, con su hueco
  const tapadas = ['melena', 'largo', 'capas'].includes(p.peinado);
  const oreja = mat(hacia(p.piel, '#c9402c', 0.24), 0.6, calido);
  for (const s of [-1, 1]) {
    const o = new THREE.Group();
    const e = cabezaEn(p.forma, new THREE.Vector3(s, -0.13, -0.08).normalize());
    o.position.set(e.x * 1.1, e.y, e.z);
    o.rotation.set(0, s * -0.45, s * -0.08);
    cab.add(o);
    o.visible = !tapadas;
    malla(bola(28, 22, (d, v) => {
      // un disco con el centro hundido por delante
      const rr = hypot(d.x, d.y), hueco = d.z > 0 ? 0.011 * suave(0.75, 0.15, rr) : 0;
      v.set(d.x * 0.034, d.y * 0.043, d.z * 0.0145 - hueco * 1.2);
    }), piel, o);
    const d = malla(new THREE.SphereGeometry(1, 16, 12), oreja, o);
    d.scale.set(0.017, 0.024, 0.004);
    d.position.set(s * 0.002, 0, 0.0005);
    if (p.joyas === 'aros') {
      const a = malla(new THREE.TorusGeometry(0.019, 0.0036, 10, 28), mat('#E2B04A', 0.25, { metalness: 0.7 }), o);
      a.position.set(s * 0.006, -0.058, 0.004);
      a.rotation.y = 0.5;
    }
  }
  // nariz sonrosada
  const roja = mat(hacia(p.piel, '#D8442F', 0.3), 0.5, calido);
  {
    const n = cara(0, -0.17), m = malla(new THREE.SphereGeometry(1, 26, 20), roja, cab);
    const t = { boton: [0.0195, 0.0175, 0.02], recta: [0.0165, 0.028, 0.022], ancha: [0.028, 0.019, 0.02] }[p.nariz];
    m.scale.set(t[0], t[1], t[2]);
    m.position.set(0, n.y + (p.nariz === 'recta' ? 0.007 : 0), n.z + 0.005);
    m.rotation.x = p.nariz === 'recta' ? -0.3 : 0;
  }
  // colorete y pecas
  const parcheCara = (cx: number, cy: number, rr: number, fuera: number, m: THREE.Material) => {
    const geo = new THREE.RingGeometry(0.00001, rr, 28, 7), po = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < po.count; i++) {
      const v = cara(cx + po.getX(i) / R, cy + po.getY(i) / R, fuera);
      po.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const x = malla(geo, m, cab);
    x.castShadow = false;
    return x;
  };
  {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.45, '#8a8a8a');
    gr.addColorStop(1, '#000');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    usados.push(t);
    const rubor = mat('#E8502F', 1, { transparent: true, opacity: 0.34, depthWrite: false, alphaMap: t });
    for (const s of [-1, 1]) parcheCara(s * 0.53, -0.27, 0.036, 0.0009, rubor);
  }
  if (p.pecas) {
    const mp = mat(hacia(p.piel, '#7A2E17', 0.45), 0.8);
    for (const [x, y] of [[0.33, -0.2], [0.46, -0.15], [0.41, -0.29], [0.57, -0.22]])
      for (const s of [-1, 1]) parcheCara(s * x, y + (s > 0 ? 0.015 : 0), 0.0028, 0.0013, mp);
  }

  // ── Ojos: dos óvalos oscuros con su brillo ──
  const [ow, oh] = { puntos: [0.0125, 0.0175], redondos: [0.0165, 0.0185], pestanas: [0.0145, 0.0195], rasgados: [0.0175, 0.0125] }[p.ojos];
  const ojoMat = mat('#ffffff', 0.16, { clearcoat: 1, clearcoatRoughness: 0.06 });
  {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    x.fillStyle = '#1C1311';
    x.fillRect(0, 0, 128, 128);
    // el color del iris asoma por abajo, alrededor de la pupila
    const gr = x.createRadialGradient(64, 68, 20, 64, 68, 50);
    gr.addColorStop(0, '#140D0C');
    gr.addColorStop(0.28, tono(p.iris, 0.75));
    gr.addColorStop(0.72, p.iris);
    gr.addColorStop(1, '#1C1311');
    x.fillStyle = gr;
    x.beginPath();
    x.arc(64, 68, 50, 0, 7);
    x.fill();
    const so = x.createLinearGradient(0, 18, 0, 74);
    so.addColorStop(0, 'rgba(20,13,12,.95)');
    so.addColorStop(1, 'rgba(20,13,12,0)');
    x.fillStyle = so;
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(80, 42, 11, 0, 7);
    x.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    usados.push(t);
    ojoMat.map = t;
  }
  const oscuro = mat('#1C1311', 0.6);
  const ojos = [-1, 1].map((s) => {
    const o = new THREE.Group(), v = cara(s * 0.385, 0.03, 0.0);
    o.position.copy(v);
    o.rotation.y = s * 0.2;
    cab.add(o);
    const ab2 = new THREE.Group();
    o.add(ab2);
    const geo = new THREE.SphereGeometry(1, 30, 22), po = geo.attributes.position as THREE.BufferAttribute, uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < po.count; i++) uv.setXY(i, 0.5 + po.getX(i) * 0.47, 0.5 + po.getY(i) * 0.47);
    const m = malla(geo, ojoMat, ab2);
    m.scale.set(ow, oh, 0.0062);
    m.castShadow = false;
    if (p.ojos === 'pestanas')
      for (let i = 0; i < 3; i++) {
        const a = 0.55 + i * 0.38;
        malla(mechon([[s * cos(a) * ow * 0.9, sin(a) * oh * 0.9, 0.003], [s * cos(a - 0.12) * ow * 1.32, sin(a) * oh * 1.22, 0.005], [s * cos(a - 0.22) * ow * 1.75, sin(a + 0.1) * oh * 1.42, 0.004]], (k) => 0.0021 * (1 - k * 0.8), 1, 8, 6), oscuro, ab2).castShadow = false;
      }
    // cerrado: una curva contenta
    const arco = malla(mechon(Array.from({ length: 9 }, (_, i) => {
      const x = i / 4 - 1;
      return [x * ow * 1.35, (1 - x * x) * 0.011 - 0.005, 0.0025 - x * x * 0.001] as [number, number, number];
    }), (k) => 0.0034 * (0.55 + 0.45 * sin(k * PI)), 1, 20, 8), oscuro, o);
    arco.castShadow = false;
    return { o, ab: ab2, arco, x: v.x, y: v.y, z: v.z };
  });
  // ── Cejas gruesas, como dos tacos ──
  const cejaCol = new THREE.Color(p.pelo).getHSL({ h: 0, s: 0, l: 0 }).l > 0.72 ? tono(p.pelo, 0.82) : tono(p.pelo, 0.86);
  const cejaMat = mat(cejaCol, 0.7);
  const gr = { finas: 0.0046, normales: 0.0072, gruesas: 0.0098 }[p.cejas];
  const cejas = [-1, 1].map((s) => {
    const c = new THREE.Group();
    cab.add(c);
    const centro = cara(s * 0.4, 0.33, 0.003);
    const pts = [0.2, 0.31, 0.44, 0.59].map((x, i) => q(cara(s * x, [0.315, 0.345, 0.345, 0.285][i], 0.0035).sub(centro)));
    malla(mechon(pts, (k) => gr * mix(1.05, 0.75, k) * Math.pow(max(0.05, min(1, min(k, 1 - k) * 9)), 0.35), 0.62, 26, 10), cejaMat, c).castShadow = false;
    c.position.copy(centro);
    return { c, y: centro.y, s };
  });
  // ── Boca ──
  const labio = mat(p.boca === 'labios' ? '#C4524A' : hacia(p.piel, '#4A1A16', 0.68), 0.5);
  const dentro = mat('#4A1719', 0.8), diente = mat('#FFFFFF', 0.28, { clearcoat: 0.5 }), lengua = mat('#E8706B', 0.55);
  const raya = mat('#C9C2BE', 0.8);
  const boca = new THREE.Group();
  cab.add(boca);
  const yb = -0.5;
  const grosor = { sonrisa: 0.0034, fina: 0.0029, labios: 0.0062, picara: 0.0034 }[p.boca];
  const linea = (f: (k: number) => [number, number], gro = grosor) =>
    mechon(Array.from({ length: 11 }, (_, i) => {
      const [x, y] = f(i / 5 - 1);
      return q(cara(x, yb + y, 0.0012));
    }), (k) => gro * (p.boca === 'labios' ? 0.45 + 0.75 * sin(k * PI) : 0.75 + 0.25 * sin(k * PI)), 0.8, 28, 8);
  const bocas = {} as Record<Boca, THREE.Object3D>;
  const an = p.boca === 'fina' ? 0.15 : 0.2;
  bocas.normal = malla(linea((x) => p.boca === 'picara' ? [x * an + 0.03, 0.05 * x * x + 0.05 * x - 0.01] : [x * an, (p.boca === 'fina' ? 0.03 : 0.075) * x * x - 0.03]), labio, boca);
  bocas.triste = malla(linea((x) => [x * 0.15, -0.07 * x * x + 0.02]), labio, boca);
  type Fn = (x: number) => number;
  const abierta = (ancho: number, arr: Fn, aba: Fn, que: { dientes?: 'arriba' | 'todos'; lengua?: boolean }) => {
    const b = new THREE.Group();
    boca.add(b);
    const parche = (a: Fn, c: Fn, fuera: number, m: THREE.Material, w = ancho) => {
      const n = 36, fil = 6, pos: number[] = [], idx: number[] = [];
      for (let j = 0; j <= fil; j++)
        for (let i = 0; i <= n; i++) {
          const x = (i / n) * 2 - 1, v = cara(x * w, yb + mix(a(x), c(x), j / fil), fuera);
          pos.push(v.x, v.y, v.z);
          if (i < n && j < fil) {
            const k = j * (n + 1) + i;
            idx.push(k, k + n + 1, k + 1, k + n + 1, k + n + 2, k + 1);
          }
        }
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g2.setIndex(idx);
      g2.computeVertexNormals();
      malla(g2, m, b).castShadow = false;
    };
    parche(arr, aba, 0.0014, dentro);
    const al = arr(0) - aba(0);
    if (que.lengua) parche((x) => mix(aba(x), arr(x), 0.5 * Math.sqrt(max(0, 1 - x * x))), (x) => aba(x) + 0.012, 0.0021, lengua, ancho * 0.66);
    if (que.dientes === 'arriba') parche((x) => arr(x) - 0.012, (x) => max(aba(x) + 0.01, arr(x) - al * 0.34), 0.0026, diente, ancho * 0.9);
    if (que.dientes === 'todos') {
      parche((x) => mix(arr(x), aba(x), 0.1), (x) => mix(arr(x), aba(x), 0.9), 0.0024, diente, ancho * 0.93);
      parche((x) => mix(arr(x), aba(x), 0.54), (x) => mix(arr(x), aba(x), 0.58), 0.0029, raya, ancho * 0.9);
    }
    // el borde
    const l = (f: Fn) => malla(mechon(Array.from({ length: 13 }, (_, i) => { const x = i / 6 - 1; return q(cara(x * ancho, yb + f(x), 0.0018)); }), () => p.boca === 'labios' ? 0.0046 : 0.0021, 0.8, 30, 8), labio, b).castShadow = false;
    l(arr);
    l(aba);
    return b;
  };
  const lados = (x: number, e: number) => Math.pow(max(0, 1 - Math.pow(abs(x), e)), 1 / 2.2);
  bocas.risa = abierta(0.31, (x) => 0.055 * x * x + 0.055 * lados(x, 6) - 0.02, (x) => 0.055 * x * x - 0.12 * lados(x, 4) - 0.02, { dientes: 'todos' });
  bocas.abierta = abierta(0.21, (x) => 0.035 * x * x + 0.05 * lados(x, 5), (x) => 0.035 * x * x - 0.17 * lados(x, 2.4), { dientes: 'arriba', lengua: true });
  bocas.o = abierta(0.105, (x) => 0.085 * lados(x, 2), (x) => -0.115 * lados(x, 2), {});
  const centroBoca = yb * R;
  for (const b of ['abierta', 'risa', 'o'] as const) {
    bocas[b].children.forEach((m) => (m as THREE.Mesh).geometry.translate(0, -centroBoca, 0));
    bocas[b].position.y = centroBoca;
  }

  // ── Barba ──
  if (p.barba !== 'no') {
    for (const s of [-1, 1])
      malla(gajo([cara(s * 0.0, -0.3, 0.004), cara(s * 0.14, -0.31, 0.007), cara(s * 0.31, -0.4, 0.003)], 0.0115, 0.0075, { ini: 0.85, punta: 0.25 }), pelo, cab);
    if (p.barba === 'perilla')
      malla(bola(26, 18, (d, o) => {
        const v = cara(d.x * 0.17, -0.84 + d.y * 0.15, 0);
        o.copy(v).addScaledVector(v.clone().normalize(), d.z * 0.013);
      }), pelo, cab);
    if (p.barba === 'barba')
      malla(bola(84, 66, (d, o) => {
        superficie(d, o);
        const a = Math.atan2(abs(o.x), o.z), y = o.y / F.b;
        const techo = mix(-0.66, 0.02, suave(0.3, 1.25, a));
        const k = suave(techo + 0.04, techo - 0.1, y) * suave(1.72, 1.42, a);
        o.multiplyScalar(0.955 + k * (0.115 + 0.02 * suave(-0.5, -0.95, y) + sin(a * 26) * 0.006));
      }), pelo, cab);
  }

  ponerPelo();
  ponerComplementos();

  function ponerPelo() {
    const e = p.peinado, tapa = p.cabeza === 'gorra' || p.cabeza === 'gorro';
    if (e === 'calvo') return;
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    /** Un punto a cierta distancia de la cabeza: vuelta (0 = frente, + = su izquierda) y altura (−1…1). */
    const en = (az: number, y: number, fuera = 0.012) => {
      const c = Math.sqrt(max(0, 1 - y * y)), v = superficie(V(sin(az) * c, y, cos(az) * c), new THREE.Vector3());
      return v.multiplyScalar(1 + fuera / v.length());
    };
    /** La base: su grosor en cada sitio (0 = no hay). */
    const capa = (gruesa: (y: number, az: number, v: THREE.Vector3) => number) =>
      malla(bola(110, 84, (d, o) => {
        superficie(d, o);
        let h = gruesa(o.y / F.b, Math.atan2(o.x, o.z), o);
        if (tapa && o.y > F.b * 0.3) h = min(h, 0.004);
        o.multiplyScalar(1 + (h - 0.006) / o.length());
      }), pelo, cab);
    /** Dónde nace el pelo: frente, patilla y nuca. */
    const borde = (y: number, az: number, frente2: number, sien: number, nuca: number, blando = 0.07) => {
      const a = abs(az);
      const l = a < 0.95 ? frente2 : a < 1.3 ? mix(frente2, sien, suave(0.95, 1.22, a)) : a < 1.62 ? sien : mix(sien + 0.1, nuca, suave(1.62, 2.3, a));
      return suave(-0.015, blando, y - l);
    };
    const mech2 = (pts: THREE.Vector3[], a: number, gr2: number, o?: Parameters<typeof gajo>[3]) => malla(gajo(pts, a, gr2, o), pelo, cab);
    const rizos = (cuantos: number, radio: number, sale: number, donde: (y: number, az: number) => boolean) => {
      const l: [THREE.Vector3, number][] = [];
      for (let i = 0; i < cuantos; i++) {
        const y = 1 - (2 * (i + 0.5)) / cuantos, a = i * 2.39996, c = Math.sqrt(1 - y * y);
        const v = superficie(V(cos(a) * c, y, sin(a) * c), new THREE.Vector3());
        if (!donde(v.y / F.b, Math.atan2(v.x, v.z))) continue;
        const k = 0.5 + 0.5 * sin(i * 12.9898);
        l.push([v.multiplyScalar(1 + (sale * (0.8 + k * 0.4)) / v.length()), radio * (0.82 + k * 0.4)]);
      }
      const im = new THREE.InstancedMesh(new THREE.TorusKnotGeometry(0.62, 0.42, 18, 6, 1, 2), pelo, l.length);
      const o = new THREE.Object3D();
      l.forEach(([v, r], i) => {
        o.position.copy(v);
        o.rotation.set(i * 1.3, i * 2.1, i * 0.7);
        o.scale.setScalar(r);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      });
      im.castShadow = im.receiveShadow = true;
      im.frustumCulled = false;
      cab.add(im);
      usados.push(im);
    };
    /** Cortina: raya en medio y dos ondas que caen por las sienes. */
    const cortinas = (hasta: number, x0 = 0, abre = 0.016) => {
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const k = i / 3, sale = 0.017 - k * 0.003;
          mech2([
            V(x0 + s * 0.006, F.b * 1.05, F.c * (0.55 - k * 0.75)), en(s * (0.42 + k * 0.45), 0.8 - k * 0.02, 0.024),
            en(s * (0.9 + k * 0.32), 0.42 - k * 0.03, sale + 0.006), en(s * (1.16 + k * 0.28), 0.02 + k * 0.02, sale), en(s * (1.24 + k * 0.28), hasta, abre + k * 0.004),
          ], 0.034, 0.0135, { ini: 0.6, punta: 0.12 });
        }
    };
    /** Pelo que cae por detrás: una fila de mechones desde la coronilla. */
    const caida = (largo: number, vuelo: number, desde = 1.35, n = 13, onda = 0) => {
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5, az = PI + u * 2 * (PI - desde), sx = sin(az), cz = cos(az);
        const x = (r2: number) => sx * F.a * r2, z = (r2: number) => cz * F.c * r2;
        const l = largo * (1 - 0.1 * abs(u) + (i % 2) * 0.035), w = i % 2 ? 1 : 0.94;
        const on = (k: number) => onda * sin(k * 5 + i * 1.7);
        const pts = [
          ...(tapa ? [en(az, 0.32, -0.002)] : [V(x(0.12), F.b * 1.08, z(0.12) - 0.012), en(az, 0.72, 0.022)]),
          en(az, 0.18, 0.019 * w), V(x(1.16 + on(1)), -F.b * 0.45, z(1.13) * w),
        ];
        if (l > 0.12) pts.push(V(x(1.17 + vuelo * 0.4 + on(2)), -F.b * 0.45 - l * 0.55, z(1.1) - 0.006));
        pts.push(V(x(1.15 + vuelo + on(3)), -F.b * 0.45 - l, z(1.08 + vuelo)));
        mech2(pts, 0.04, 0.0145, { ini: 0.55, punta: vuelo > 0.1 ? 0.05 : 0.45, n: 34 });
      }
    };

    if (e === 'rapado') {
      capa((y, az) => 0.0115 * borde(y, az, 0.5, 0.0, -0.45, 0.035));
      return;
    }
    if (e === 'corto') {
      capa((y, az) => borde(y, az, 0.52, -0.08, -0.5) * mix(0.013, 0.021, suave(0.1, 0.8, y)));
      if (!tapa)
        // mechones cortos peinados hacia delante
        for (let f = 0; f < 3; f++)
          for (let i = 0; i < 7; i++) {
            const x = (i / 6 - 0.5) * 1.75, k = f / 2;
            mech2([en(x * 0.75 + PI * (f === 2 ? 0 : 0), 0.97 - k * 0.04, 0.026), en(x * 0.9 + 0.08, 0.86 - k * 0.04, 0.032 - k * 0.006), en(x * 0.92 + 0.16, 0.66 - k * 0.13 + (i % 2) * 0.05, 0.02 - k * 0.004)], 0.025, 0.0125, { ini: 0.7, punta: 0.12 });
          }
    } else if (e === 'tupe') {
      capa((y, az) => borde(y, az, 0.5, -0.1, -0.5) * mix(0.011, 0.024, suave(0.35, 0.8, y)));
      if (!tapa)
        // la ola: nace en la frente, sube y cae a un lado
        for (let i = 0; i < 6; i++) {
          const k = i / 5, x = mix(0.075, -0.075, k), z = F.c * (0.86 - abs(k - 0.4) * 0.12);
          mech2([V(x * 1.25 + 0.01, F.b * 0.62, z), V(x * 1.3 + 0.006, F.b * 1.0, z + 0.03), V(x * 0.9 - 0.022, F.b * (1.36 - k * 0.12), z * 0.78), V(x * 0.7 - 0.045, F.b * (1.27 - k * 0.12), z * 0.05), V(x * 0.5 - 0.05, F.b * 0.95, -F.c * 0.72)], 0.03, 0.019, { ini: 0.75, punta: 0.3 });
        }
    } else if (e === 'raya') {
      capa((y, az) => borde(y, az, 0.6, -0.12, -0.52) * mix(0.013, 0.022, suave(0.2, 0.8, y)));
      if (!tapa) {
        for (let i = 0; i < 6; i++) {
          const k = i / 5;
          mech2([V(0.058, F.b * (0.93 + k * 0.05), F.c * (0.72 - k * 1.15)), V(0.012, F.b * (1.2 - k * 0.04), F.c * (0.74 - k * 1.2)), en(-0.62 - k * 1.05, 0.78 - k * 0.02, 0.036 - k * 0.008), en(-1.12 - k * 0.72, 0.4 - k * 0.12, 0.018)], 0.035, 0.0175, { ini: 0.5, punta: 0.12 });
        }
        mech2([V(0.05, F.b * 0.96, F.c * 0.74), V(-0.012, F.b * 1.02, F.c * 0.98), en(-0.72, 0.6, 0.022), en(-1.0, 0.34, 0.012)], 0.025, 0.015, { ini: 0.4, punta: 0.05 });
        for (let i = 0; i < 3; i++) mech2([V(0.062, F.b * 0.97, F.c * (0.62 - i * 0.55)), en(0.82 + i * 0.55, 0.72, 0.02), en(1.16 + i * 0.42, 0.28, 0.013)], 0.03, 0.013, { ini: 0.5, punta: 0.15 });
      }
    } else if (e === 'rizado') {
      capa((y, az) => borde(y, az, 0.5, 0.0, -0.5) * 0.013);
      rizos(tapa ? 260 : 300, 0.0165, 0.019, (y, az) => borde(y, az, tapa ? 0.6 : 0.5, 0.06, -0.42) > 0.5 && (!tapa || y < 0.28));
    } else if (e === 'afro') {
      capa((y, az) => borde(y, az, 0.48, -0.12, -0.55, 0.16) * (tapa ? 0.045 : 0.066));
      rizos(tapa ? 400 : 460, 0.0185, 0.072, (y, az) => borde(y, az, 0.56, 0.0, -0.45) > 0.6 && (!tapa || y < 0.28));
    } else {
      const recogido = e === 'coleta' || e === 'mono' || e === 'trenzas' || e === 'coletas';
      capa((y, az, v) => {
        const vet = recogido ? sin(Math.atan2(v.x, e === 'coletas' || e === 'trenzas' ? v.y : -v.z + 0.05) * 26) * 0.0016 : 0;
        const ra = e === 'coletas' || e === 'trenzas' ? -0.012 * Math.exp(-Math.pow(v.x / 0.004, 2)) * suave(0.45, 0.6, y) : 0;
        return borde(y, az, recogido ? 0.54 : 0.68, recogido ? -0.1 : -0.3, recogido ? -0.55 : -0.7) * 0.017 + vet + ra;
      });
      if (e === 'melena') {
        caida(0.075, 0.02, 1.32, 13);
        if (!tapa) cortinas(-0.62, 0, 0.022);
        else for (const s of [-1, 1]) mech2([en(s * 0.95, 0.5, 0.004), en(s * 1.2, 0.05, 0.016), en(s * 1.28, -0.62, 0.02)], 0.034, 0.013, { ini: 0.8, punta: 0.3 });
      } else if (e === 'largo') {
        caida(0.3, 0.03, 1.3, 14);
        for (const s of [-1, 1])
          mech2([...(tapa ? [en(s * 0.95, 0.5, 0.004)] : [en(s * 0.9, 0.6, 0.018)]), en(s * 1.22, 0.0, 0.02), V(s * F.a * 1.13, -F.b * 0.95, 0.045), V(s * F.a * 1.06, -F.b * 1.7, 0.075), V(s * F.a * 0.92, -F.b * 2.2, 0.088)], 0.036, 0.0145, { ini: 0.7, punta: 0.12, n: 36 });
        if (!tapa) cortinas(-0.35, 0, 0.018);
      } else if (e === 'capas') {
        // a capas, con las puntas hacia fuera
        caida(0.16, 0.2, 1.3, 13, 0.02);
        caida(0.06, 0.24, 1.36, 11, 0.02);
        for (const s of [-1, 1]) {
          mech2([en(s * 1.05, 0.3, 0.014), en(s * 1.22, -0.25, 0.02), V(s * F.a * 1.1, -F.b * 0.95, 0.05), V(s * F.a * 1.42, -F.b * 1.18, 0.058)], 0.03, 0.013, { ini: 0.7, punta: 0.03 });
          mech2([en(s * 1.35, 0.2, 0.016), en(s * 1.45, -0.3, 0.022), V(s * F.a * 1.3, -F.b * 0.75, 0.0), V(s * F.a * 1.66, -F.b * 0.86, -0.004)], 0.03, 0.013, { ini: 0.7, punta: 0.03 });
        }
        if (!tapa) cortinas(-0.3, 0, 0.02);
      } else {
        if (!tapa) {
          // dos mechones sueltos a los lados de la frente
          for (const s of [-1, 1])
            mech2([V(s * 0.012, F.b * 1.0, F.c * 0.62), en(s * 0.62, 0.68, 0.02), en(s * 1.04, 0.2, 0.014), en(s * 1.12, -0.28, 0.01)], 0.017, 0.0095, { ini: 0.8, punta: 0.05 });
        }
        const goma = (v: THREE.Vector3, r: number, rx: number, rz = 0) => {
          const x = malla(new THREE.TorusGeometry(r, 0.0078, 10, 24), mat(p.colorArriba, 0.5), cab);
          x.position.copy(v);
          x.rotation.set(rx, 0, rz);
        };
        if (e === 'coletas')
          for (const s of [-1, 1]) {
            const o2 = V(s * F.a * 0.98, -F.b * 0.42, -0.055);
            goma(o2, 0.019, 0.3, s * 0.2);
            for (let i = 0; i < 5; i++) {
              const a = (i / 5) * PI * 2, w = 0.02;
              mech2([o2.clone(), V(o2.x + s * 0.034 + cos(a) * w, o2.y - 0.012, o2.z + sin(a) * w), V(o2.x + s * 0.044 + cos(a) * w * 1.3, o2.y - 0.07, o2.z + sin(a) * w * 1.3), V(o2.x + s * 0.02 + cos(a) * 0.006, o2.y - 0.135 - (i % 2) * 0.014, o2.z + sin(a) * 0.008)], 0.021, 0.015, { ini: 0.4, punta: 0.04 });
            }
          }
        else if (e === 'coleta') {
          const o2 = V(0, F.b * (tapa ? -0.05 : 0.62), -F.c * (tapa ? 1.08 : 0.98));
          goma(o2, 0.023, 0.55);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * PI * 2, w = 0.024;
            mech2([o2.clone(), V(cos(a) * w, o2.y + 0.022 + sin(a) * w * 0.6, o2.z - 0.045), V(cos(a) * w * 1.25, o2.y - 0.09 + sin(a) * 0.01, o2.z - 0.08 + sin(a) * w), V(cos(a) * 0.012, o2.y - 0.23 - (i % 2) * 0.018, o2.z - 0.045)], 0.026, 0.02, { ini: 0.4, punta: 0.04, n: 32 });
          }
        } else if (e === 'mono') {
          const o2 = V(0, F.b * (tapa ? -0.1 : 1.2), -F.c * (tapa ? 1.2 : 0.3));
          for (let i = 0; i < 6; i++) {
            // una rosca de mechones enrollados
            const a0 = i * 1.05, rr = 0.032;
            mech2(Array.from({ length: 6 }, (_, j) => { const a = a0 + j * 0.62; return V(o2.x + cos(a) * rr * (1 - j * 0.05), o2.y - 0.012 + j * 0.008 + (i % 2) * 0.012, o2.z + sin(a) * rr * (1 - j * 0.05)); }), 0.019, 0.02, { ini: 0.6, punta: 0.35, vetas: 0.05 });
          }
          malla(new THREE.SphereGeometry(0.036, 20, 16), pelo, cab).position.copy(o2);
          goma(V(0, o2.y - 0.028, o2.z + (tapa ? 0.02 : 0.004)), 0.031, PI / 2 - 0.25);
        } else {
          for (const s of [-1, 1]) {
            for (let i = 0; i < 9; i++) {
              const b = malla(gajo([V(-0.016 * (i % 2 ? 1 : -1), 0.013, 0.004), V(0, 0, 0.011), V(0.016 * (i % 2 ? 1 : -1), -0.015, 0.003)], 0.0125, 0.0125, { ini: 0.8, punta: 0.55, n: 12 }), pelo, cab);
              const c = malla(new THREE.SphereGeometry(0.0165 * (1 - i * 0.035), 14, 10), pelo, cab);
              b.position.set(s * (F.a * 1.03 + sin(i * 0.4) * 0.008), -F.b * 0.42 - i * 0.0235, 0.018 + i * 0.0045);
              b.scale.setScalar(1 - i * 0.03);
              c.position.copy(b.position);
            }
            const f = V(s * (F.a * 1.03 - 0.002), -F.b * 0.42 - 0.212, 0.057);
            goma(f, 0.0125, PI / 2);
            mech2([f.clone(), V(f.x, f.y - 0.022, f.z + 0.002), V(f.x, f.y - 0.048, f.z)], 0.013, 0.012, { ini: 0.7, punta: 0.05 });
          }
        }
      }
    }
  }

  function ponerComplementos() {
    if (p.gafas !== 'no') {
      const sol = p.gafas === 'sol', red = p.gafas === 'redondas';
      const marco = mat(red ? '#6B4528' : '#1F1B1C', 0.28, { clearcoat: 0.8 });
      const cristal = mat(sol ? '#1A1416' : '#E6F0F2', 0.06, { transparent: true, opacity: sol ? 0.9 : 0.13, clearcoat: 1 });
      const zz = cara(0.3, 0.02).z + 0.0185, a = red ? 0.0435 : 0.0475, b = red ? 0.0435 : 0.034, n = red ? 2 : 3.4;
      for (const s of [-1, 1]) {
        const pts = Array.from({ length: 44 }, (_, i) => {
          const t = (i / 44) * PI * 2, c = cos(t), e = sin(t);
          return new THREE.Vector3(Math.sign(c) * Math.pow(abs(c), 2 / n) * a, Math.sign(e) * Math.pow(abs(e), 2 / n) * b * (red ? 1 : e > 0 ? 1.05 : 0.95), 0);
        });
        const gg = new THREE.Group();
        gg.position.set(s * 0.0575, R * 0.02, zz);
        gg.rotation.y = s * 0.14;
        cab.add(gg);
        const f = malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 70, 0.0058, 8, true), marco, gg);
        f.scale.z = 1.25;
        malla(new THREE.ShapeGeometry(new THREE.Shape(pts.map((v) => new THREE.Vector2(v.x, v.y))), 2), cristal, gg).castShadow = false;
        const lado = cabezaEn(p.forma, new THREE.Vector3(s, 0.02, 0).normalize()).x;
        malla(mechon([[s * 0.1035, R * 0.09, zz - 0.012], [lado * 1.05, R * 0.09, F.c * 0.6], [lado * 1.05, R * 0.06, 0.01], [lado * 1.04, -R * 0.02, -0.02]], () => 0.0048, 1.1, 22, 8), marco, cab);
      }
      malla(mechon([[-0.0155, R * 0.055, zz + 0.002], [0, R * 0.1, zz + 0.0055], [0.0155, R * 0.055, zz + 0.002]], () => 0.0048, 1, 12, 8), marco, cab);
    }
    const oro = () => mat('#E2B04A', 0.25, { metalness: 0.7 });
    if (p.joyas === 'cadena' || p.joyas === 'perlas') {
      // sobre la ropa, si la hay; colgando un poco por delante
      const m = p.joyas === 'cadena' ? oro() : mat('#FBF6EC', 0.2, { clearcoat: 1 });
      const n = p.joyas === 'cadena' ? 44 : 30, alto2 = p.arriba === 'cuelloalto' ? 0.03 : 0.0;
      const im = new THREE.InstancedMesh(p.joyas === 'cadena' ? new THREE.TorusGeometry(0.0062, 0.0022, 6, 12) : new THREE.SphereGeometry(0.0075, 12, 9), m, n);
      const o = new THREE.Object3D();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2, del = suave(-0.2, 1, cos(a)), x = sin(a) * mix(0.068, 0.088, del), y = T + 0.022 + alto2 - del * (p.joyas === 'cadena' ? 0.078 : 0.052);
        const z = cos(a) > 0 ? mix(cos(a) * 0.07, max(frente(min(T - 0.02, y), x) + 0.017, 0.0), del) : cos(a) * 0.07;
        o.position.set(x, alPecho(y), z);
        o.rotation.set(i % 2 ? PI / 2 : 0.3, a, 0);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      }
      im.castShadow = true;
      im.frustumCulled = false;
      pecho.add(im);
      usados.push(im);
    }
    if (p.cabeza === 'gorra' || p.cabeza === 'gorro') {
      const esGorra = p.cabeza === 'gorra', t = mat(p.colorCabeza, esGorra ? 0.75 : 0.92);
      const corteDe = (az: number) => esGorra ? mix(0.56, 0.2, suave(0.5, 2.4, abs(az))) : mix(0.42, 0.12, suave(0.8, 2.3, abs(az)));
      malla(bola(120, 70, (d, o) => {
        superficie(d, o);
        const az = Math.atan2(o.x, o.z), y = o.y / F.b, c = corteDe(az);
        const k = suave(c - 0.02, c + 0.05, y), arr = suave(0.4, 1, y);
        const punto = esGorra ? 0 : (abs(sin(az * 22)) - 0.5) * 0.0032 * suave(1, 0.75, y);
        o.multiplyScalar(1 + (-0.008 + k * (0.028 + (esGorra ? 0.012 : 0.03) * arr + punto)) / o.length());
      }), t, cab);
      const vuelta = (sale: number, sube: number) => Array.from({ length: 60 }, (_, i) => {
        const az = (i / 60) * PI * 2, a2 = az > PI ? az - PI * 2 : az, y = corteDe(a2) + sube;
        // (se busca la dirección que cae justo a esa altura)
        const v = new THREE.Vector3();
        let lo = -0.5, hi = 1.4;
        for (let k = 0; k < 18; k++) {
          const e = (lo + hi) / 2;
          superficie(new THREE.Vector3(sin(az) * cos(e), sin(e), cos(az) * cos(e)), v);
          if (v.y / F.b < y) lo = e;
          else hi = e;
        }
        return v.multiplyScalar(1 + sale / v.length());
      });
      if (esGorra) {
        // puesta hacia atrás, como en las fotos buenas: la visera, por la nuca
        const vis = malla(bola(44, 16, (d, o) => {
          const l = hypot(d.x, d.z) || 1, rr = Math.pow(max(0.0001, 1 - d.y * d.y), 0.2), x = (d.x / l) * rr, z = (d.z / l) * rr;
          o.set(x * F.a * 0.86, d.y * 0.005 - x * x * 0.024, z * 0.072);
        }), t, cab);
        vis.position.set(0, F.b * 0.2, -F.c * 1.32);
        vis.rotation.x = -0.32;
        malla(new THREE.SphereGeometry(0.0095, 14, 10), t, cab).position.y = F.b + 0.036;
        malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vuelta(0.02, 0.05), true), 120, 0.0058, 8, true), mat(tono(p.colorCabeza, 0.86), 0.8), cab);
      } else {
        const d2 = malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vuelta(0.026, 0.07), true), 200, 0.0135, 12, true), mat(tono(p.colorCabeza, 0.94), 0.95), cab);
        // la vuelta del gorro, ancha y de canalé
        const po = d2.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < po.count; i++) {
          const a = Math.atan2(po.getX(i), po.getZ(i)), f = 1 + (abs(sin(a * 26)) - 0.5) * 0.018;
          po.setX(i, po.getX(i) * f);
          po.setZ(i, po.getZ(i) * f);
          po.setY(i, po.getY(i) + (po.getY(i) - (corteDe(a) + 0.07) * F.b) * 0.7);
        }
        d2.geometry.computeVertexNormals();
      }
    } else if (p.cabeza === 'cascos') {
      const t = mat(p.colorCabeza, 0.5), grande = p.peinado === 'afro' ? 1.42 : p.peinado === 'tupe' ? 1.32 : 1.2;
      malla(mechon(Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * PI;
        return [cos(a) * F.a * 1.24, sin(a) * F.b * grande - 0.004, -0.012] as [number, number, number];
      }), () => 0.0105, 1.5, 50, 12), t, cab);
      for (const s of [-1, 1]) {
        const c = malla(taco(0.017, 0.044, 0.041, 3, 24), t, cab);
        c.position.set(s * F.a * 1.31, -0.016, -0.012);
        const a = malla(taco(0.013, 0.038, 0.035, 2.6, 22), mat('#2A2B30', 0.85), cab);
        a.position.set(s * F.a * 1.17, -0.016, -0.012);
      }
    }
  }

  // ── Lo que lleva en las manos ──
  const cosas: Partial<Record<Objeto, THREE.Group>> = {};
  /** Dentro del puño derecho, asomando por el lado del pulgar. */
  const enPuno = (x: THREE.Group) => {
    x.position.set(0.034, -0.112, 0.01);
    x.rotation.x = PI / 2 + 0.85;
    mD.add(x);
  };
  const hacer = (o: Objeto) => {
    const gg = new THREE.Group();
    const negro = mat('#2A2B30', 0.4), metal = mat('#B9BDC4', 0.3, { metalness: 0.6 });
    const caja = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
      const b = malla(new THREE.BoxGeometry(w, h, d), m, gg);
      b.position.set(x, y, z);
      return b;
    };
    const cil = (r: number, r2: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
      const b = malla(new THREE.CylinderGeometry(r, r2, h, 24), m, gg);
      b.position.set(x, y, z);
      return b;
    };
    if (o === 'micro') {
      cil(0.0125, 0.0105, 0.15, negro, 0, 0.02, 0);
      malla(new THREE.SphereGeometry(0.028, 22, 16), metal, gg).position.set(0, 0.115, 0);
      enPuno(gg);
    } else if (o === 'corazon') {
      const sh = new THREE.Shape();
      sh.moveTo(0, -0.09);
      sh.bezierCurveTo(-0.13, 0.0, -0.1, 0.095, -0.045, 0.095);
      sh.bezierCurveTo(-0.018, 0.095, 0, 0.075, 0, 0.055);
      sh.bezierCurveTo(0, 0.075, 0.018, 0.095, 0.045, 0.095);
      sh.bezierCurveTo(0.1, 0.095, 0.13, 0.0, 0, -0.09);
      const e = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.028, bevelSegments: 8, curveSegments: 20 });
      e.center();
      malla(e, mat('#E2483D', 0.25, { clearcoat: 0.8 }), gg);
      pecho.add(gg);
      gg.position.set(0, 0.17, 0.27);
      gg.scale.setScalar(0.95);
    } else if (o === 'camara') {
      caja(0.16, 0.095, 0.055, negro);
      caja(0.055, 0.028, 0.045, negro, 0, 0.058);
      cil(0.04, 0.04, 0.05, metal, 0, 0, 0.045).rotation.x = PI / 2;
      cil(0.032, 0.032, 0.054, mat('#1C2B45', 0.1, { clearcoat: 1 }), 0, 0, 0.047).rotation.x = PI / 2;
      caja(0.022, 0.015, 0.02, mat('#F7E6A8', 0.3), 0.055, 0.032, 0.024);
      pecho.add(gg);
      gg.position.set(0, 0.5, 0.265);
      gg.scale.setScalar(0.82);
    } else if (o === 'movil') {
      // apoyado en la palma, con los dedos por detrás
      caja(0.076, 0.15, 0.01, negro);
      caja(0.068, 0.138, 0.002, mat('#A9D4F5', 0.3, { emissive: new THREE.Color('#7FB4E0'), emissiveIntensity: 0.5 }), 0, 0, 0.0055);
      gg.position.set(0.036, -0.145, 0.005);
      gg.rotation.y = PI / 2;
      mD.add(gg);
    } else if (o === 'libro') {
      const tapa = mat(p.colorArriba === '#C8493F' ? '#2F7F86' : '#C8493F', 0.6), hoja = mat('#FBF7EC', 0.9);
      for (const s of [-1, 1]) {
        const l = new THREE.Group();
        l.rotation.y = s * 0.28;
        gg.add(l);
        const b1 = malla(new THREE.BoxGeometry(0.15, 0.2, 0.012), tapa, l);
        b1.position.set(s * 0.076, 0, 0.012);
        const b2 = malla(new THREE.BoxGeometry(0.138, 0.186, 0.016), hoja, l);
        b2.position.set(s * 0.07, 0, -0.002);
      }
      pecho.add(gg);
      gg.position.set(0, 0.13, 0.3);
      gg.rotation.x = 0.65;
    } else if (o === 'lupa') {
      const a = malla(new THREE.TorusGeometry(0.055, 0.0085, 12, 40), mat('#C79A4B', 0.3, { metalness: 0.5 }), gg);
      const v = malla(new THREE.CircleGeometry(0.054, 32), mat('#DDF0F7', 0.05, { transparent: true, opacity: 0.3, side: THREE.DoubleSide, clearcoat: 1 }), gg);
      v.castShadow = false;
      a.position.set(0, 0.135, 0);
      v.position.copy(a.position);
      a.rotation.y = v.rotation.y = PI / 2;
      cil(0.009, 0.0115, 0.14, negro, 0, 0.01, 0);
      enPuno(gg);
    } else if (o === 'lapiz') {
      // cogido entre el pulgar y el índice, con la punta hacia delante
      cil(0.0065, 0.0065, 0.17, mat('#EDC04F', 0.5), 0, 0, 0);
      const pu = malla(new THREE.ConeGeometry(0.0065, 0.022, 16), mat('#2A2B30', 0.6), gg);
      pu.rotation.x = PI;
      pu.position.set(0, -0.096, 0);
      gg.position.set(0.034, -0.135, 0.062);
      gg.rotation.set(-0.35, 0, 0.12);
      mD.add(gg);
    } else {
      const m2 = mat(p.colorArriba === '#2F7F86' ? '#E58A3C' : '#2F7F86', 0.75);
      malla(bola(34, 24, (d, o2) => {
        const s2 = Math.pow(Math.pow(abs(d.x), 3) + Math.pow(abs(d.y), 3) + Math.pow(abs(d.z), 3), -1 / 3);
        o2.set(d.x * s2 * 0.13, d.y * s2 * 0.17, d.z * s2 * 0.075);
      }), m2, gg);
      const b = malla(new THREE.SphereGeometry(1, 20, 14), mat('#24262B', 0.8), gg);
      b.scale.set(0.09, 0.06, 0.04);
      b.position.set(0, -0.06, -0.07);
      for (const s of [-1, 1])
        malla(mechon([[s * 0.085, 0.13, 0.06], [s * 0.1, 0.2, 0.16], [s * 0.1, 0.1, 0.29 * ho], [s * 0.1, -0.09, 0.26 * ho], [s * 0.1, -0.14, 0.08]], () => 0.014, 1.6, 26, 8), m2, gg);
      pecho.add(gg);
      gg.position.set(0, 0.09, -0.175 * ho);
    }
    cosas[o] = gg;
    return gg;
  };

  const alto = (PIE + P + T + 0.05 + F.b * 2 + 0.05) * escala;
  raiz.scale.setScalar(1);
  // (la escala va en un grupo por dentro, para que quien lo use pueda mover la raíz)
  const fuera = new THREE.Group();
  raiz.scale.setScalar(escala);
  fuera.add(raiz);
  return {
    raiz: fuera,
    alto,
    cabeza: cab,
    poner: (o) => {
      cuerpo.position.set(o.x, o.y, o.z);
      cuerpo.rotation.y = o.giro;
      // la cadera baja sola si se doblan las piernas (los pies siguen en el suelo)
      const baja = (x: number, z: number, r2: number) => P * 0.5 * cos(z) * (cos(x) + cos(x - r2));
      cadera.position.y = PIE + max(baja(o.pIX, o.pIZ, o.rI), baja(o.pDX, o.pDZ, o.rD));
      cadera.rotation.set(o.cadX, 0, o.cadZ);
      pecho.rotation.set(o.pechoX, o.pechoY, o.pechoZ);
      cuello.rotation.set(o.cabX, o.cabY, o.cabZ);
      hI.rotation.set(-o.hIX, o.hIY, o.hIZ, 'XZY');
      hD.rotation.set(-o.hDX, -o.hDY, -o.hDZ, 'XZY');
      cI.rotation.x = -o.cI;
      cD.rotation.x = -o.cD;
      mI.rotation.set(0, o.gI, o.mI, 'YXZ');
      mD.rotation.set(0, -o.gD, -o.mD, 'YXZ');
      manoI.cerrar(o.dI, o.iI);
      manoD.cerrar(o.dD, o.iD);
      pI.rotation.set(-o.pIX, 0, o.pIZ - o.cadZ);
      pD.rotation.set(-o.pDX, 0, -o.pDZ - o.cadZ);
      rI.rotation.x = o.rI;
      rD.rotation.x = o.rD;
      tI.rotation.set(o.pIX - o.rI - o.cadX, 0, -o.pIZ);
      tD.rotation.set(o.pDX - o.rD - o.cadX, 0, o.pDZ);
      for (const e of ojos) {
        const cerrado = o.parpado > 0.72;
        e.ab.visible = !cerrado;
        e.arco.visible = cerrado;
        e.ab.scale.y = 1 - min(0.85, o.parpado);
        e.o.position.set(e.x + o.mirarX * 0.0075, e.y + o.mirarY * 0.0065, e.z - abs(o.mirarX) * 0.001);
      }
      for (const c of cejas) {
        c.c.position.y = c.y + o.cejas * 0.011;
        c.c.rotation.z = c.s * o.enfado * 0.36;
      }
      for (const b in bocas) bocas[b as Boca].visible = b === o.boca;
      if (o.boca === 'abierta' || o.boca === 'risa' || o.boca === 'o')
        bocas[o.boca].scale.y = (o.boca === 'risa' ? 0.72 : 0.35) + o.abrir * (o.boca === 'risa' ? 0.28 : 0.65);
    },
    objeto: (o) => {
      for (const k in cosas) cosas[k as Objeto]!.visible = false;
      if (o) (cosas[o] ?? hacer(o)).visible = true;
    },
    soltar: () => {
      fuera.removeFromParent();
      fuera.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
      usados.forEach((u) => u.dispose());
    },
  };
}
