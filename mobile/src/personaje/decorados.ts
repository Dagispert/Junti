// Los decorados del corto: maquetas hechas con código, redondeadas y de
// colores suaves, con su cielo, su luz y algo que se mueve.

import * as THREE from 'three';

const { sin, cos, PI } = Math;

export type Decorado = {
  grupo: THREE.Group;
  /** cielo: arriba y abajo (el horizonte, que también es la niebla) */
  cielo: [string, string];
  sol: string;
  luz: number;
  ambiente: number;
  /** interior o de noche: la luz viene de otro sitio */
  mover?: (t: number) => void;
};
export type TipoDecorado =
  | 'parque' | 'playa' | 'montana' | 'nieve' | 'ciudad' | 'noche' | 'lluvia'
  | 'cafe' | 'escenario' | 'fiesta' | 'salon' | 'viaje' | 'biblioteca' | 'taller';

export function crearDecorado(tipo: TipoDecorado, acento: string): Decorado {
  const g = new THREE.Group();
  let semilla = 11;
  const az = () => ((semilla = (semilla * 1664525 + 1013904223) >>> 0) / 4294967296);
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (c: string, rough = 0.85, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const k = c + rough + JSON.stringify(extra);
    if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough, ...extra }));
    return mats.get(k)!;
  };
  const pon = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, padre: THREE.Object3D = g) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    padre.add(o);
    return o;
  };
  /** Caja con las esquinas redondeadas (todo aquí es de juguete). */
  const caja = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.04, padre: THREE.Object3D = g) => {
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const s = new THREE.Shape();
    const a = w / 2 - r, b = h / 2 - r;
    s.absarc(a, b, r, 0, PI / 2, false);
    s.absarc(-a, b, r, PI / 2, PI, false);
    s.absarc(-a, -b, r, PI, PI * 1.5, false);
    s.absarc(a, -b, r, PI * 1.5, PI * 2, false);
    const bi = Math.min(r * 0.6, d * 0.3);
    const e = new THREE.ExtrudeGeometry(s, { depth: d - bi * 2, bevelEnabled: true, bevelSize: 0.0001 + bi * 0.5, bevelThickness: bi, bevelSegments: 3, curveSegments: 5 });
    e.translate(0, 0, -(d - bi * 2) / 2);
    return pon(e, m, x, y, z, padre);
  };
  const suelo = (c: string, r = 26) => {
    const s = pon(new THREE.CircleGeometry(r, 48), mat(c, 0.95));
    s.rotation.x = -PI / 2;
    s.castShadow = false;
    return s;
  };
  const cil = (r1: number, r2: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, n = 18, padre: THREE.Object3D = g) =>
    pon(new THREE.CylinderGeometry(r1, r2, h, n), m, x, y, z, padre);
  const bola = (r: number, m: THREE.Material, x = 0, y = 0, z = 0, padre: THREE.Object3D = g) =>
    pon(new THREE.SphereGeometry(r, 20, 14), m, x, y, z, padre);
  const arbol = (x: number, z: number, e = 1, hoja = '#6FA85C') => {
    const a = new THREE.Group();
    a.position.set(x, 0, z);
    a.scale.setScalar(e);
    g.add(a);
    cil(0.09, 0.13, 1.2, mat('#8A6547'), 0, 0.6, 0, 12, a);
    bola(0.62, mat(hoja), 0, 1.65, 0, a);
    bola(0.45, mat(hoja), 0.42, 1.4, 0.12, a);
    bola(0.42, mat(hoja), -0.4, 1.45, -0.05, a);
    bola(0.42, mat(hoja), 0.05, 2.1, 0.05, a);
    return a;
  };
  const pino = (x: number, z: number, e = 1, nieve = false) => {
    const a = new THREE.Group();
    a.position.set(x, 0, z);
    a.scale.setScalar(e);
    g.add(a);
    cil(0.08, 0.1, 0.5, mat('#7A5940'), 0, 0.25, 0, 10, a);
    for (let i = 0; i < 3; i++) {
      pon(new THREE.ConeGeometry(0.72 - i * 0.17, 0.95, 18), mat('#4F8463'), 0, 0.85 + i * 0.52, 0, a);
      if (nieve) pon(new THREE.ConeGeometry(0.46 - i * 0.1, 0.56, 18), mat('#F6F9FC'), 0, 1.09 + i * 0.52, 0, a);
    }
  };
  const nubes: THREE.Group[] = [];
  const nube = (x: number, y: number, z: number, e = 1, c = '#FFFFFF') => {
    const n = new THREE.Group();
    n.position.set(x, y, z);
    n.scale.setScalar(e);
    const m = mat(c, 1, { emissive: new THREE.Color(c), emissiveIntensity: 0.25 });
    for (const [a, b, r] of [[0, 0, 0.6], [0.62, -0.08, 0.45], [-0.6, -0.1, 0.42], [0.2, 0.28, 0.42]])
      bola(r, m, a, b, 0, n).castShadow = false;
    g.add(n);
    nubes.push(n);
  };
  const vagar = (t: number) => nubes.forEach((n, i) => (n.position.x += sin(t * 0.1 + i) * 0.0006));
  const bombillas = (x0: number, x1: number, y: number, z: number, n = 11, colores = ['#FFE3A0']) => {
    const lista: THREE.Mesh[] = [];
    const pts = Array.from({ length: n }, (_, i) => {
      const k = i / (n - 1);
      return new THREE.Vector3(x0 + (x1 - x0) * k, y - sin(k * PI) * 0.45, z);
    });
    pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 6), mat('#3A3A40')).castShadow = false;
    pts.forEach((p, i) => {
      const c = colores[i % colores.length];
      const b = bola(0.06, mat(c, 0.4, { emissive: new THREE.Color(c), emissiveIntensity: 1.6 }), p.x, p.y - 0.07, p.z);
      b.castShadow = false;
      lista.push(b);
    });
    return lista;
  };
  /** Lluvia o nieve: puntos que caen en bucle. */
  const caer = (n: number, c: string, talla: number, vel: number, vaiven: number) => {
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([(az() - 0.5) * 9, az() * 6, (az() - 0.7) * 9], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const l = document.createElement('canvas');
    l.width = l.height = 32;
    const x = l.getContext('2d')!;
    x.fillStyle = '#fff';
    x.beginPath();
    if (vel > 3) x.roundRect(14, 0, 3, 32, 2);
    else x.arc(16, 16, 13, 0, 7);
    x.fill();
    const o = new THREE.Points(geo, new THREE.PointsMaterial({ color: c, size: talla, map: new THREE.CanvasTexture(l), transparent: true, opacity: 0.85, depthWrite: false }));
    o.frustumCulled = false;
    g.add(o);
    const base = p.slice();
    return (t: number) => {
      for (let i = 0; i < n; i++) {
        const y = base[i * 3 + 1] - t * vel * (0.8 + (i % 5) * 0.09);
        p[i * 3 + 1] = ((y % 6) + 6) % 6;
        p[i * 3] = base[i * 3] + sin(t * 0.9 + i) * vaiven;
      }
      geo.attributes.position.needsUpdate = true;
    };
  };
  const pared = (c: string, zocalo: string, z = -2.3) => {
    pon(new THREE.PlaneGeometry(14, 8), mat(c, 0.95), 0, 4, z).castShadow = false;
    caja(14, 0.16, 0.05, mat(zocalo), 0, 0.08, z + 0.03, 0.02).castShadow = false;
  };
  const ventana = (x: number, y: number, z: number, cielo: string) => {
    caja(1.15, 1.45, 0.08, mat('#FBF8F1'), x, y, z, 0.05);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        pon(new THREE.PlaneGeometry(0.46, 0.6), mat(cielo, 0.5, { emissive: new THREE.Color(cielo), emissiveIntensity: 0.7 }), x + a * 0.255, y + b * 0.33, z + 0.05).castShadow = false;
  };
  const planta = (x: number, z: number, e = 1) => {
    const a = new THREE.Group();
    a.position.set(x, 0, z);
    a.scale.setScalar(e);
    g.add(a);
    cil(0.2, 0.15, 0.34, mat('#D98A62'), 0, 0.17, 0, 22, a);
    for (let i = 0; i < 9; i++) {
      const h = bola(0.12, mat(i % 2 ? '#5C9463' : '#78AE72'), 0, 0, 0, a);
      const an = i * 2.4, r = 0.1 + (i % 3) * 0.08;
      h.scale.set(0.55, 2.3, 0.28);
      h.position.set(cos(an) * r, 0.6 + (i % 4) * 0.12, sin(an) * r);
      h.rotation.set(sin(an) * 0.5, -an, -cos(an) * 0.5);
    }
  };
  const lampara = (x: number, z: number) => {
    cil(0.16, 0.18, 0.05, mat('#4A4038'), x, 0.025, z);
    cil(0.018, 0.018, 1.6, mat('#4A4038'), x, 0.8, z, 10);
    pon(new THREE.CylinderGeometry(0.17, 0.29, 0.36, 26, 1, true), mat('#FFE9BE', 0.8, { emissive: new THREE.Color('#FFD583'), emissiveIntensity: 0.85, side: THREE.DoubleSide }), x, 1.66, z).castShadow = false;
  };
  const libros = (x: number, y: number, z: number, ancho: number) => {
    const cs = ['#C8493F', '#2F7F86', '#EDC04F', '#4B78C2', '#F4F2EC', '#5E9B62', '#E58A3C'];
    for (let u = 0; u < ancho - 0.08; ) {
      const w = 0.05 + az() * 0.05, h = 0.26 + az() * 0.12;
      caja(w, h, 0.2, mat(cs[Math.floor(az() * cs.length)]), x + u + w / 2, y + h / 2, z, 0.012);
      u += w + 0.006;
    }
  };

  switch (tipo) {
    case 'playa': {
      suelo('#F1DDB0');
      const mar = pon(new THREE.PlaneGeometry(60, 22, 60, 10), mat('#4FB4C9', 0.25), 0, 0.02, -14.5);
      mar.rotation.x = -PI / 2;
      mar.castShadow = false;
      const esp = caja(40, 0.03, 0.16, mat('#FFFFFF'), 0, 0.03, -3.5, 0.01);
      bola(1.25, new THREE.MeshBasicMaterial({ color: '#FFF1B8' }), 3.2, 5.0, -24).castShadow = false;
      const pal = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.75, 0, -1.7), new THREE.Vector3(-1.6, 1.4, -1.7), new THREE.Vector3(-1.1, 2.9, -1.6)]);
      pon(new THREE.TubeGeometry(pal, 24, 0.09, 12), mat('#A9835B'));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2;
        const h = bola(0.2, mat(i % 2 ? '#5C9F5B' : '#74B56A'), -1.1 + cos(a) * 0.55, 2.86 - 0.05, -1.6 + sin(a) * 0.55);
        h.scale.set(3.4, 0.2, 0.85);
        h.rotation.set(0, -a, -0.42);
      }
      const som = new THREE.Group();
      som.position.set(1.75, 0, -1.8);
      som.rotation.z = -0.12;
      g.add(som);
      cil(0.025, 0.025, 2, mat('#F4F2EC'), 0, 1, 0, 10, som);
      for (let i = 0; i < 8; i++)
        pon(new THREE.ConeGeometry(0.95, 0.42, 5, 1, true, (i * PI) / 4, PI / 4 + 0.005), mat(i % 2 ? '#FFFFFF' : '#E5644E', 0.8, { side: THREE.DoubleSide }), 0, 2.05, 0, som);
      nube(-2.6, 5.2, -14, 1.3);
      nube(2.2, 6.6, -16, 1);
      const p = mar.geometry.attributes.position as THREE.BufferAttribute;
      return { grupo: g, cielo: ['#5FB9E6', '#DDF3F6'], sol: '#FFF0CF', luz: 2.7, ambiente: 0.75, mover: (t) => {
        for (let i = 0; i < p.count; i++) p.setZ(i, sin(p.getX(i) * 0.8 + t * 1.1) * 0.05 + sin(p.getY(i) * 1.4 + t * 1.6) * 0.05);
        p.needsUpdate = true;
        mar.geometry.computeVertexNormals();
        esp.position.z = -3.4 + sin(t * 0.9) * 0.22;
        vagar(t);
      } };
    }
    case 'montana':
    case 'nieve': {
      const n = tipo === 'nieve';
      suelo(n ? '#EEF4F9' : '#8DBB6E');
      for (const [x, z, r, h] of [[-4.6, -13, 4.6, 7.2], [1.2, -16, 5.6, 9.4], [6.6, -13, 4.4, 6.4]]) {
        pon(new THREE.ConeGeometry(r, h, 7), mat(n ? '#A9BACB' : '#8397A3', 0.95, { flatShading: true }), x, h / 2 - 0.3, z);
        pon(new THREE.ConeGeometry(r * 0.4, h * 0.4, 7), mat('#FFFFFF', 0.95, { flatShading: true }), x, h * 0.8 - 0.26, z);
      }
      for (const [x, z, e] of [[-1.8, -2.4, 1.15], [1.95, -2.9, 1.3], [-3, -4.6, 1.5], [3.2, -5.2, 1.4], [0.4, -6, 1.2]]) pino(x, z, e, n);
      if (n) {
        for (const [y, r] of [[0.3, 0.34], [0.78, 0.24], [1.12, 0.17]]) bola(r, mat('#FFFFFF'), -1.45, y, -1.15);
        const za = pon(new THREE.ConeGeometry(0.03, 0.18, 10), mat('#E58A3C'), -1.42, 1.13, -0.93);
        za.rotation.x = PI / 2;
        for (const s of [-1, 1]) bola(0.02, mat('#222'), -1.43 + s * 0.06, 1.18, -1.0);
      } else {
        for (let i = 0; i < 26; i++) bola(0.035, mat(['#FFFFFF', '#F2C94C', '#E5806A'][i % 3]), (az() - 0.5) * 5, 0.05, -0.8 - az() * 3.5);
        nube(-2.4, 6, -11, 1.1);
        nube(2.8, 7.2, -12, 1.2);
      }
      const cae = n ? caer(260, '#FFFFFF', 0.075, 0.7, 0.18) : null;
      return { grupo: g, cielo: n ? ['#A9C6E2', '#EEF5FA'] : ['#6FB6E8', '#E3F1EC'], sol: '#FFF3DD', luz: n ? 1.9 : 2.5, ambiente: n ? 0.85 : 0.7, mover: (t) => { cae?.(t); vagar(t); } };
    }
    case 'ciudad':
    case 'noche':
    case 'lluvia': {
      const de = tipo === 'noche', ll = tipo === 'lluvia';
      suelo(de ? '#3A4157' : ll ? '#707A86' : '#C9C6BE');
      caja(9, 0.09, 2.6, mat(de ? '#4C546E' : ll ? '#8A939E' : '#DEDAD0', ll ? 0.35 : 0.9), 0, -0.03, 0, 0.03);
      const cs = de ? ['#39415F', '#454D70', '#31385A'] : ll ? ['#8E98A8', '#A3AAB4', '#7F8B9B'] : ['#E7B797', '#DCD3C2', '#A9C2C4', '#E9CF95', '#C99B85'];
      for (let i = 0; i < 9; i++) {
        const w = 1.2 + az() * 0.6, h = 2.6 + az() * 4, x = -5.2 + i * 1.32, z = -4.2 - (i % 3) * 1.1;
        caja(w, h, 1.2, mat(cs[i % cs.length]), x, h / 2, z, 0.05);
        const on = mat('#FFD98A', 0.5, { emissive: new THREE.Color('#FFC96B'), emissiveIntensity: 1.1 }), off = mat(de ? '#2A3048' : '#6F8796', 0.3);
        const vs = new THREE.PlaneGeometry(0.2, 0.27);
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < Math.floor(h / 0.52) - 1; b++)
            pon(vs, (de ? az() < 0.6 : ll && az() < 0.35) ? on : off, x + (a - 1) * w * 0.29, 0.75 + b * 0.52, z + 0.62).castShadow = false;
      }
      const x = 1.75;
      cil(0.03, 0.045, 2.7, mat('#33363E'), x, 1.35, -1.3, 12);
      bola(0.14, mat('#FFE9B8', 0.4, { emissive: new THREE.Color('#FFD98A'), emissiveIntensity: de || ll ? 2 : 0.3 }), x, 2.78, -1.3);
      if (de || ll) {
        const l = new THREE.PointLight('#FFD08A', 7, 8, 1.6);
        l.position.set(x - 0.2, 2.6, -0.8);
        g.add(l);
      } else {
        arbol(-1.95, -1.9, 0.95);
        nube(-1.5, 7.2, -11, 1.1);
        nube(2.6, 6.4, -12, 1);
      }
      if (de) {
        bola(0.62, new THREE.MeshBasicMaterial({ color: '#FFF6DC' }), -1.8, 7.0, -14);
        const p = new Float32Array(270);
        for (let i = 0; i < 90; i++) p.set([(az() - 0.5) * 20, 4 + az() * 9, -15], i * 3);
        const ge = new THREE.BufferGeometry();
        ge.setAttribute('position', new THREE.BufferAttribute(p, 3));
        g.add(new THREE.Points(ge, new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.06 })));
        bombillas(-2.8, 2.4, 3.6, -1.6, 13);
      }
      const cae = ll ? caer(420, '#DCE8F5', 0.17, 6, 0) : null;
      return { grupo: g, cielo: de ? ['#141A38', '#4A4C7C'] : ll ? ['#6E7D90', '#B4BFCA'] : ['#7EBFE6', '#F6E9D2'], sol: de ? '#A9BBFF' : ll ? '#DCE6F0' : '#FFEFD0', luz: de ? 1.25 : ll ? 1.3 : 2.5, ambiente: de ? 0.5 : 0.7, mover: (t) => { cae?.(t); vagar(t); } };
    }
    case 'cafe': {
      suelo('#B98E68');
      pared('#E9D3B4', '#8A6547');
      ventana(-0.95, 2.35, -2.26, '#BFE3F0');
      caja(1.7, 0.06, 0.24, mat('#8A6547'), 1.05, 2.35, -2.15, 0.02);
      for (let i = 0; i < 5; i++) cil(0.07, 0.055, 0.13, mat(['#F4F2EC', acento, '#EDC04F'][i % 3]), 0.42 + i * 0.3, 2.45, -2.12, 20);
      const c = mat('#2F3A36');
      caja(1.2, 0.72, 0.05, c, 1.05, 3.2, -2.24, 0.04);
      for (const x of [-0.7, 0.75]) {
        cil(0.01, 0.01, 2.2, mat('#333'), x, 4.1, -0.9, 6);
        pon(new THREE.ConeGeometry(0.24, 0.22, 26, 1, true), mat('#2F7F86', 0.6, { side: THREE.DoubleSide }), x, 3.02, -0.9);
        bola(0.075, mat('#FFE9B8', 0.4, { emissive: new THREE.Color('#FFD98A'), emissiveIntensity: 2 }), x, 2.93, -0.9).castShadow = false;
      }
      // la mesa, delante
      const me = new THREE.Group();
      me.position.set(0, 0, 0.62);
      g.add(me);
      cil(0.52, 0.52, 0.045, mat('#F6EFE2', 0.5), 0, 0.56, 0, 40, me);
      cil(0.035, 0.035, 0.55, mat('#4A4038'), 0, 0.28, 0, 12, me);
      cil(0.24, 0.27, 0.035, mat('#4A4038'), 0, 0.02, 0, 28, me);
      const vapor: THREE.Mesh[] = [];
      for (const s of [-1, 1]) {
        cil(0.11, 0.08, 0.018, mat('#FFFFFF', 0.4), s * 0.27, 0.592, 0.08, 26, me);
        cil(0.062, 0.045, 0.09, mat('#FFFFFF', 0.4), s * 0.27, 0.645, 0.08, 24, me);
        cil(0.054, 0.054, 0.01, mat('#6B4128', 0.3), s * 0.27, 0.688, 0.08, 24, me);
        for (let i = 0; i < 4; i++) {
          const v = bola(0.022, new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.4, depthWrite: false }), s * 0.27, 0.7, 0.08, me);
          v.castShadow = false;
          vapor.push(v);
        }
      }
      cil(0.13, 0.11, 0.02, mat('#FFFFFF', 0.4), 0, 0.592, -0.14, 26, me);
      cil(0.085, 0.085, 0.075, mat('#E9B565'), 0, 0.64, -0.14, 24, me);
      cil(0.087, 0.087, 0.022, mat('#FFF6E6'), 0, 0.685, -0.14, 24, me);
      bola(0.022, mat('#C8493F', 0.3), 0, 0.71, -0.14, me);
      planta(-1.9, -1.5, 1.1);
      return { grupo: g, cielo: ['#E9D3B4', '#E9D3B4'], sol: '#FFE3B8', luz: 2.1, ambiente: 0.65, mover: (t) => vapor.forEach((v, i) => {
        const k = (t * 0.45 + i * 0.27) % 1;
        v.position.y = 0.7 + k * 0.34;
        v.position.x = Math.sign(v.position.x) * 0.27 + sin(t * 2 + i) * 0.016;
        v.scale.setScalar(0.7 + k * 1.5);
        (v.material as THREE.MeshBasicMaterial).opacity = 0.34 * (1 - k);
      }) };
    }
    case 'escenario': {
      suelo('#2A2430');
      caja(5.6, 0.2, 3.2, mat('#8A5E3E', 0.5), 0, -0.1, -0.2, 0.03);
      const te = new THREE.PlaneGeometry(9, 6, 160, 1), p = te.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) p.setZ(i, sin(p.getX(i) * 9) * 0.11);
      te.computeVertexNormals();
      pon(te, mat('#A8322F', 0.75), 0, 2.9, -2.1);
      for (const s of [-1, 1]) {
        caja(0.62, 1.15, 0.5, mat('#1E1D22', 0.6), s * 1.75, 0.58, -1.1, 0.04);
        for (const [y, r] of [[0.36, 0.2], [0.84, 0.13]]) {
          const c = cil(r, r, 0.03, mat('#4A4852', 0.5), s * 1.75, y, -0.84, 28);
          c.rotation.x = PI / 2;
        }
      }
      const luces = bombillas(-2.6, 2.6, 3.9, -1.7, 13, ['#FFD98A', '#8FD3E8', '#F5A08B']);
      const focos = [-1, 1].map((s) => {
        const c = pon(new THREE.ConeGeometry(0.85, 4.6, 30, 1, true), new THREE.MeshBasicMaterial({ color: s > 0 ? '#FFE2A8' : '#A9DDF0', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }), s * 0.75, 2.5, -0.5);
        c.castShadow = c.receiveShadow = false;
        return c;
      });
      const l = new THREE.SpotLight('#FFE6BE', 38, 9, 0.55, 0.6, 1.5);
      l.position.set(0, 4.6, 2.4);
      l.target.position.set(0, 0.8, 0);
      g.add(l, l.target);
      return { grupo: g, cielo: ['#17131D', '#3A2028'], sol: '#FFD9B0', luz: 1.0, ambiente: 0.35, mover: (t) => {
        focos.forEach((f, i) => (f.rotation.z = sin(t * 0.9 + i * 2) * 0.2));
        luces.forEach((b, i) => ((b.material as THREE.MeshStandardMaterial).emissiveIntensity = 1 + sin(t * 5 + (i % 3) * 2) * 0.8));
      } };
    }
    case 'fiesta': {
      suelo('#D8B78E');
      pared('#BFDCD5', '#F4F2EC');
      const cs = ['#E5644E', '#EDC04F', '#4B9FC2', '#F4F2EC', '#5E9B62'];
      for (let f = 0; f < 2; f++)
        for (let i = 0; i < 13; i++) {
          const k = i / 12, t = pon(new THREE.CircleGeometry(0.17, 3), mat(cs[(i + f) % 5], 0.8, { side: THREE.DoubleSide }), -2.5 + k * 5, 3.75 + f * 0.5 - sin(k * PI) * 0.5, -1.9 + f * 0.2);
          t.rotation.z = -PI / 2;
        }
      const globos = Array.from({ length: 9 }, (_, i) => {
        const b = new THREE.Group(), s = i % 2 ? 1 : -1;
        b.position.set(s * (1.35 + az() * 0.85), 1.7 + az() * 1.7, -1.5 + az() * 0.7);
        const e = bola(0.25, mat(cs[i % 5], 0.25), 0, 0, 0, b);
        e.scale.y = 1.2;
        cil(0.005, 0.005, 1.2, mat('#FFFFFF'), 0, -0.9, 0, 5, b);
        g.add(b);
        return { b, y: b.position.y };
      });
      caja(0.95, 0.5, 0.6, mat('#F4F2EC'), 1.3, 0.25, -0.75, 0.05);
      cil(0.25, 0.25, 0.17, mat('#F3D9C4'), 1.3, 0.59, -0.72, 34);
      cil(0.255, 0.255, 0.05, mat('#C8493F'), 1.3, 0.69, -0.72, 34);
      const fu = [-1, 0, 1].map((s) => {
        cil(0.012, 0.012, 0.12, mat('#4B78C2'), 1.3 + s * 0.1, 0.77, -0.72, 8);
        const f = bola(0.02, new THREE.MeshBasicMaterial({ color: '#FFC24D' }), 1.3 + s * 0.1, 0.86, -0.72);
        f.castShadow = false;
        return f;
      });
      // confeti
      const n = 130, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.075), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n);
      const base = Array.from({ length: n }, () => [(az() - 0.5) * 5, az() * 5, -1.6 + az() * 2.6, az() * 6]);
      const c = new THREE.Color(), o = new THREE.Object3D();
      base.forEach((_, i) => im.setColorAt(i, c.set(cs[i % 5])));
      im.frustumCulled = false;
      g.add(im);
      return { grupo: g, cielo: ['#BFDCD5', '#BFDCD5'], sol: '#FFF2D8', luz: 2.4, ambiente: 0.75, mover: (t) => {
        globos.forEach(({ b, y }, i) => { b.position.y = y + sin(t * 0.9 + i) * 0.07; b.rotation.z = sin(t * 0.7 + i * 2) * 0.06; });
        fu.forEach((f, i) => f.scale.set(1, 1.5 + sin(t * 13 + i) * 0.35, 1));
        base.forEach(([x, y, z, r], i) => {
          o.position.set(x + sin(t + r) * 0.2, (((y - t * 0.6) % 5) + 5) % 5, z);
          o.rotation.set(t * 2 + r, t * 1.4 + r, r);
          o.updateMatrix();
          im.setMatrixAt(i, o.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
      } };
    }
    case 'viaje': {
      suelo('#D9DDE0');
      const c = mat('#F4F2EC', 0.6);
      for (let i = 0; i < 5; i++) {
        const x = -4 + i * 2;
        caja(0.09, 5, 0.12, c, x, 2.5, -2.4, 0.02);
        pon(new THREE.PlaneGeometry(1.95, 4.6), mat('#CFE9F5', 0.1, { transparent: true, opacity: 0.25 }), x + 1, 2.7, -2.42).castShadow = false;
      }
      caja(9, 0.12, 0.16, c, 0, 0.35, -2.4, 0.02);
      caja(9, 0.1, 0.14, c, 0, 3.1, -2.4, 0.02);
      const av = new THREE.Group();
      g.add(av);
      const bl = mat('#FFFFFF', 0.35), co = mat(acento, 0.45);
      const fu = pon(new THREE.CapsuleGeometry(0.42, 3, 10, 22), bl, 0, 0, 0, av);
      fu.rotation.z = PI / 2;
      for (const s of [-1, 1]) {
        const a = caja(0.75, 0.06, 2, bl, -0.1, -0.05, s * 1.15, 0.03, av);
        a.rotation.y = s * -0.35;
        const t2 = caja(0.36, 0.05, 0.8, co, -1.65, 0.12, s * 0.45, 0.02, av);
        t2.rotation.y = s * -0.35;
      }
      const ti = caja(0.5, 0.95, 0.07, co, -1.75, 0.65, 0, 0.05, av);
      ti.rotation.z = 0.35;
      for (let i = 0; i < 9; i++) bola(0.06, mat('#3D5A73', 0.2), -1.05 + i * 0.28, 0.1, 0.39, av).castShadow = false;
      const ma = (x: number, z: number, col: string, e: number) => {
        const m = new THREE.Group();
        m.position.set(x, 0, z);
        m.scale.setScalar(e);
        g.add(m);
        caja(0.42, 0.62, 0.24, mat(col, 0.5), 0, 0.38, 0, 0.07, m);
        for (const s of [-1, 1]) {
          cil(0.01, 0.01, 0.3, mat('#555'), s * 0.09, 0.82, -0.06, 8, m);
          bola(0.035, mat('#222'), s * 0.14, 0.035, 0, m);
        }
        caja(0.22, 0.035, 0.035, mat('#333'), 0, 0.97, -0.06, 0.012, m);
      };
      ma(-1.15, -0.5, '#E5644E', 1);
      ma(1.25, -0.7, '#2F7F86', 0.85);
      nube(-3, 3.2, -9, 1.3);
      nube(2.5, 5, -11, 1.5);
      return { grupo: g, cielo: ['#74BCEB', '#E9F4F7'], sol: '#FFF1D6', luz: 2.3, ambiente: 0.8, mover: (t) => {
        const k = ((t * 0.09 + 0.25) % 1) * 2 - 1;
        av.position.set(k * 9, 3.1 + k * 1.7, -7.5);
        av.rotation.z = 0.19;
      } };
    }
    case 'biblioteca':
    case 'taller':
    case 'salon': {
      const bi = tipo === 'biblioteca', ta = tipo === 'taller';
      suelo(bi ? '#8A6547' : ta ? '#D9CDB8' : '#C49A72');
      const pa = bi ? '#4F6B62' : ta ? '#F1E9DA' : '#C5D3C4';
      pared(pa, bi ? '#3B2F27' : '#FBF8F1');
      const al = pon(new THREE.CircleGeometry(1.5, 48), mat(bi ? '#B4554A' : ta ? '#8FB7C4' : '#F0E3C8', 1), 0, 0.008, 0.1);
      al.rotation.x = -PI / 2;
      al.castShadow = false;
      if (bi) {
        for (let e = 0; e < 5; e++) {
          caja(3.9, 0.05, 0.32, mat('#6B4A33'), 0, 0.5 + e * 0.62, -2.1, 0.01);
          libros(-1.9, 0.53 + e * 0.62, -2.08, 3.75);
        }
        for (const s of [-1, 1]) caja(0.07, 3.3, 0.34, mat('#6B4A33'), s * 1.95, 1.65, -2.1, 0.01);
        lampara(1.45, -1.2);
      } else if (ta) {
        ventana(-1.05, 2.5, -2.26, '#CDE9F2');
        const ca = new THREE.Group();
        ca.position.set(1.15, 0, -1.05);
        ca.rotation.y = -0.4;
        g.add(ca);
        const ma2 = mat('#A9764A');
        for (const s of [-1, 1]) caja(0.05, 1.9, 0.05, ma2, s * 0.32, 0.95, 0, 0.01, ca).rotation.z = s * -0.1;
        caja(0.95, 0.05, 0.12, ma2, 0, 0.72, 0.07, 0.01, ca);
        caja(0.92, 1.0, 0.04, mat('#FFFFFF'), 0, 1.26, 0.06, 0.01, ca);
        const mm = (x: number, y: number, r: number, c: string) => { const b = bola(r, mat(c), x, y, 0.085, ca); b.scale.z = 0.12; b.castShadow = false; };
        mm(-0.18, 1.42, 0.13, '#EDC04F');
        mm(0.14, 1.18, 0.18, '#4B9FC2');
        mm(-0.12, 1.05, 0.12, '#E5644E');
        for (let i = 0; i < 4; i++) cil(0.07, 0.07, 0.14, mat(['#E5644E', '#EDC04F', '#4B9FC2', '#5E9B62'][i], 0.4), -1.6 + i * 0.19, 0.07, -1.0 + (i % 2) * 0.2, 20);
      } else {
        const so = mat('#D08A5B', 0.95);
        caja(2.2, 0.34, 0.85, so, 0, 0.3, -1.35, 0.1);
        caja(2.2, 0.72, 0.26, so, 0, 0.66, -1.72, 0.1);
        for (const s of [-1, 1]) {
          caja(0.24, 0.56, 0.85, so, s * 1.12, 0.42, -1.35, 0.1);
          const co = caja(0.42, 0.42, 0.14, mat(s > 0 ? acento : '#F4F2EC', 0.95), s * 0.72, 0.68, -1.46, 0.09);
          co.rotation.set(-0.25, 0, s * 0.18);
        }
        lampara(-1.72, -1.4);
        planta(1.85, -1.4, 1.2);
        ventana(0.95, 2.6, -2.26, '#BFE3F0');
        caja(0.75, 0.95, 0.05, mat('#8A6547'), -0.75, 2.6, -2.26, 0.02);
        pon(new THREE.PlaneGeometry(0.62, 0.82), mat(acento), -0.75, 2.6, -2.225);
      }
      return { grupo: g, cielo: [pa, pa], sol: '#FFE6C2', luz: bi ? 1.7 : 2.2, ambiente: bi ? 0.5 : 0.7 };
    }
    default: {
      suelo('#9CC67B');
      const ca = pon(new THREE.RingGeometry(3.2, 4.4, 60), mat('#EAD9B5', 1), 0, 0.006, 3.4);
      ca.rotation.x = -PI / 2;
      for (const [x, z, e, h] of [[-1.9, -2.2, 1.2, '#74AC5E'], [2.0, -2.7, 1.35, '#5F9C5A'], [-3.8, -5, 1.5, '#86B863'], [3.8, -6, 1.6, '#74AC5E'], [0.3, -7, 1.3, '#5F9C5A']] as const) arbol(x, z, e, h);
      const m = mat('#A9764A');
      for (let i = 0; i < 3; i++) caja(1.5, 0.035, 0.11, m, 0.2, 0.42, -1.75 + i * 0.13, 0.01);
      for (let i = 0; i < 2; i++) caja(1.5, 0.11, 0.035, m, 0.2, 0.62 + i * 0.16, -1.82, 0.01);
      for (const s of [-1, 1]) caja(0.05, 0.75, 0.4, mat('#4A4D55'), 0.2 + s * 0.6, 0.36, -1.65, 0.01);
      for (let i = 0; i < 40; i++) bola(0.035, mat(['#FFFFFF', '#F2C94C', '#E5806A'][i % 3]), (az() - 0.5) * 7, 0.05, -0.8 - az() * 4.5);
      nube(-2.2, 5.6, -11, 1.2);
      nube(2.4, 6.8, -12, 1.3);
      return { grupo: g, cielo: ['#6CBBE8', '#EAF4E2'], sol: '#FFF0CE', luz: 2.6, ambiente: 0.72, mover: vagar };
    }
  }
}
