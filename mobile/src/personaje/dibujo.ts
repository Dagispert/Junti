// El personaje, dibujado: línea gruesa y colores planos, en SVG. Tiene sensación
// de volumen porque cada punto lleva su profundidad: al girar la cabeza (`g`),
// lo de delante (nariz, flequillo) se mueve más que el cráneo, y la nuca al revés.
// Todo es función de la postura, así que las animaciones se pueden exportar.

export const TINTA = '#211C1D';

export type PeloDibujo =
  | 'corto' | 'tupe' | 'raya' | 'rizado' | 'afro' | 'bob' | 'largo' | 'rizos'
  | 'mono' | 'coleta' | 'trenzas' | 'rapado' | 'calvo' | 'panuelo';
export type RopaDibujo =
  | 'camiseta' | 'rayas' | 'flores' | 'camisa' | 'chaqueta' | 'sudadera' | 'peto' | 'rebeca' | 'cuelloalto';
export type Dibujo = {
  piel: string; pelo: PeloDibujo; colorPelo: string;
  ropa: RopaDibujo; color: string; color2?: string;
  ojos?: 'puntos' | 'pestanas' | 'redondos'; cejas?: 'no' | 'finas' | 'gruesas';
  barba?: 'no' | 'bigote' | 'barba'; pecas?: boolean; canas?: boolean;
  gafas?: 'no' | 'redondas' | 'cuadradas' | 'sol';
  cabeza?: 'no' | 'gorra' | 'gorro' | 'cinta'; colorCabeza?: string;
  joyas?: 'no' | 'aros' | 'bolitas' | 'perlas' | 'cadena';
  fondo?: string;
};
export type Gesto = {
  /** giro de la cabeza (−1 a 1), arriba/abajo, inclinación en grados */
  g: number; v: number; inclina: number;
  parpado: number; guino?: boolean; mirarX?: number;
  boca: 'sonrisa' | 'risa' | 'recta' | 'o' | 'picara'; abrir?: number;
  cejas?: number; respira?: number; vaiven?: number;
  /** la mano que saluda: 0 abajo, 1 arriba */
  mano?: number; agita?: number;
};
export const SERENO: Gesto = { g: 0.35, v: 0, inclina: 0, parpado: 0, boca: 'sonrisa' };

const { sin, cos, PI, abs, max, min } = Math;
const n1 = (x: number) => (Math.round(x * 10) / 10).toString();
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mezcla(a: string, b: string, k: number) {
  const x = hex(a), y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
const luz = (c: string) => { const [r, g, b] = hex(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };

/** El dibujo completo (busto), en un cuadro de 240 × 240. */
export function dibujar(p: Dibujo, q: Gesto, id = 'x'): string {
  const { g, v } = q, W = 4.6, YAW = g * 0.62;
  const vai = q.vaiven ?? 0;
  // un punto con profundidad (z: 1 la punta de la nariz, 0 el cráneo, −1 la nuca)
  const pt = (x: number, y: number, z: number) => {
    const cae = max(0, y - 10) * vai * 0.16;
    return [x + g * 13 * z + cae, y + v * 9 * z] as const;
  };
  /** «x,y,z» → coordenadas ya giradas */
  const tr = (d: string) =>
    d.replace(/(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)/g, (_, a, b, c) => pt(+a, +b, +c).map(n1).join(' '));
  const st = `stroke="${TINTA}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round"`;
  const F = (d: string, c: string, extra = '') => `<path d="${tr(d)}" fill="${c}" ${st} ${extra}/>`;
  const L = (d: string, c = TINTA, w = W, extra = '') =>
    `<path d="${tr(d)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const O = (x: number, y: number, rx: number, ry: number, c: string, borde = true, extra = '') =>
    `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${c}" ${borde ? st : ''} ${extra}/>`;
  // un punto pegado a la cara (longitud, latitud) y cuánto se estrecha de lado
  const cara = (lon: number, lat: number, r = 1) => ({
    x: 43 * r * sin(lon + YAW), y: 46 * r * sin(lat + v * 0.2), k: max(0.15, cos(lon + YAW)),
  });

  const piel = p.piel, sombra = mezcla(piel, '#C4342F', 0.24), rubor = mezcla(piel, '#FF4F5E', 0.42);
  const cp = p.colorPelo, oscuro = luz(cp) < 0.3;
  const mecha = oscuro ? mezcla(cp, '#FFFFFF', 0.22) : mezcla(cp, '#2A1206', 0.32);
  const hebra = (d: string, w = 3) => L(d, mecha, w);

  /** contorno de rizos alrededor de una serie de puntos */
  const nube = (pts: [number, number, number][], gordo = 1.0) => {
    const s = pts.map(([x, y, z]) => pt(x, y, z));
    let d = `M${s[0].map(n1).join(' ')}`;
    for (let i = 1; i <= s.length; i++) {
      const a = s[i - 1], b = s[i % s.length], r = (Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) * 1.12 * gordo;
      d += `A${n1(r)} ${n1(r)} 0 0 1 ${n1(b[0])} ${n1(b[1])}`;
    }
    return d + 'Z';
  };
  const anillo = (cx: number, cy: number, rx: number, ry: number, n: number, z: number, a0 = 0, a1 = 2 * PI) =>
    Array.from({ length: n }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / (a1 - a0 > 6.2 ? n : n - 1), m = i % 2 ? 1.03 : 0.98;
      return [cx + sin(a) * rx * m, cy - cos(a) * ry * m, z] as [number, number, number];
    });
  const Fr = (d: string, c: string) => `<path d="${d}" fill="${c}" ${st}/>`;

  // ── Pelo: detrás y delante ──
  let atras = '', delante = '', tapaOrejas = false;
  const flequillo = 'C 35,-4,.35 36,-10,.45 34,-16,.6 C 24,-9,.85 12,-8,1 2,-9,1 C -12,-8,1 -24,-9,.85 -34,-16,.6 C -36,-10,.45 -36,-4,.35 -37,4,.2';
  const cortes = L('M 14,-9,1 L 11,-22,.95') + L('M -10,-9,1 L -8,-20,.95') + L('M -25,-11,.8 L -22,-20,.8');
  switch (p.pelo) {
    case 'corto':
      atras = F('M -42,4,-.4 C -44,24,-.6 -30,34,-.8 0,34,-.8 C 30,34,-.8 44,24,-.6 42,4,-.4 Z', cp);
      delante = F('M -43,8,0 C -51,-22,0 -48,-61,0 2,-62,0 C 50,-61,0 51,-22,0 43,8,0 L 37,4,.2 C 38,-8,.3 37,-14,.45 33,-20,.6 C 24,-20,.8 18,-24,.9 14,-31,.9 C 6,-22,1 -14,-19,1 -33,-20,.6 C -37,-14,.45 -38,-6,.3 -37,4,.2 Z', cp)
        + hebra('M -30,-44,.4 C -22,-52,.4 -10,-55,.4 0,-54,.4') + hebra('M 14,-31,.9 C 18,-38,.8 18,-42,.7 16,-47,.6', 3);
      break;
    case 'tupe':
      atras = F('M -42,4,-.4 C -44,24,-.6 -30,34,-.8 0,34,-.8 C 30,34,-.8 44,24,-.6 42,4,-.4 Z', cp);
      delante = F('M -43,8,0 C -47,-6,0 -48,-22,.1 -45,-34,.2 C -56,-46,.3 -44,-60,.4 -34,-58,.5 C -36,-74,.5 -14,-78,.5 -6,-68,.5 C 4,-80,.4 26,-76,.4 26,-64,.3 C 42,-68,.2 54,-52,.1 46,-38,0 C 50,-22,0 47,-6,0 43,8,0 L 37,4,.2 C 38,-8,.3 38,-18,.4 34,-26,.6 C 26,-20,.9 16,-24,1 12,-32,1 C 4,-20,1 -16,-20,1 -22,-32,.9 C -28,-28,.7 -36,-18,.45 -37,4,.2 Z', cp)
        + hebra('M -22,-46,.7 C -20,-56,.6 -10,-58,.6 -4,-52,.7') + hebra('M 10,-48,.7 C 14,-58,.5 26,-58,.4 30,-50,.4');
      break;
    case 'raya':
      atras = F('M -42,4,-.4 C -44,26,-.6 -30,36,-.8 0,36,-.8 C 30,36,-.8 44,26,-.6 42,4,-.4 Z', cp);
      delante = F('M -43,10,0 C -51,-18,0 -52,-54,0 -20,-60,.2 C 4,-72,.3 54,-60,.1 48,-20,0 C 48,-6,0 46,2,0 43,10,0 L 37,4,.2 C 39,-12,.35 34,-22,.6 24,-28,.8 C 8,-24,1 -12,-30,1 -22,-44,.8 C -24,-28,.7 -36,-22,.45 -37,4,.2 Z', cp)
        + hebra('M -20,-46,.8 C -4,-38,.9 14,-38,.9 28,-36,.6') + hebra('M -12,-54,.5 C 4,-50,.6 22,-50,.5 34,-42,.3');
      break;
    case 'rizado':
    case 'afro': {
      const A = p.pelo === 'afro';
      atras = Fr(nube(anillo(0, A ? -18 : -14, A ? 66 : 52, A ? 58 : 48, A ? 17 : 15, -0.35)), cp);
      delante = Fr(nube([...anillo(0, -10, A ? 47 : 46, A ? 50 : 50, 9, 0.1, -PI / 2 - 0.1, PI / 2 + 0.1), [33, -14, 0.6], [22, -26, 0.8], [7, -28, 1], [-8, -28, 1], [-22, -26, 0.8], [-33, -14, 0.6]], 1), cp)
        + hebra('M -30,-46,.1 a 6 6 0 0 1 10 -5') + hebra('M 4,-52,.2 a 6 6 0 0 1 11 -2') + hebra('M 30,-38,.1 a 5 5 0 0 1 9 3')
        + (A ? hebra('M -48,-34,-.3 a 6 6 0 0 1 5 -10') + hebra('M 44,-54,-.3 a 6 6 0 0 1 8 6') : '');
      break;
    }
    case 'bob':
      tapaOrejas = true;
      atras = F('M -48,-10,-.4 C -54,20,-.5 -58,40,-.6 -54,54,-.6 C -30,62,-.8 30,62,-.8 54,54,-.6 C 58,40,-.6 54,20,-.5 48,-10,-.4 Z', cp)
        + hebra('M -30,56,-.7 L -28,40,-.7') + hebra('M 32,56,-.7 L 30,40,-.7');
      delante = F(`M -47,30,0 C -53,-8,0 -52,-63,0 0,-64,.1 C 52,-63,0 53,-8,0 47,30,0 C 44,36,.05 39,34,.1 37,28,.15 C 39,18,.2 38,10,.2 37,4,.2 ${flequillo} C -38,10,.2 -39,18,.2 -37,28,.15 C -39,34,.1 -44,36,.05 -47,30,0 Z`, cp)
        + cortes.replace(new RegExp(TINTA, 'g'), oscuro ? mecha : TINTA) + hebra('M -34,-36,.5 C -28,-48,.4 -16,-53,.4 -4,-53,.4');
      break;
    case 'largo':
      atras = F('M -46,-16,-.4 C -54,20,-.5 -50,60,-.6 -60,96,-.6 C -40,104,-.7 -20,98,-.8 0,100,-.8 C 20,98,-.8 40,104,-.7 60,96,-.6 C 50,60,-.6 54,20,-.5 46,-16,-.4 Z', cp)
        + hebra('M -46,88,-.6 C -40,66,-.6 -42,50,-.6 -42,40,-.6') + hebra('M 46,88,-.6 C 40,66,-.6 42,50,-.6 42,40,-.6');
      delante = F('M -45,14,0 C -53,-18,0 -48,-62,0 0,-63,.1 C 48,-62,0 53,-18,0 45,14,0 C 42,6,.2 42,-6,.3 36,-16,.5 C 26,-24,.8 10,-34,.9 0,-47,.9 C -10,-34,.9 -26,-24,.8 -36,-16,.5 C -42,-6,.3 -42,6,.2 -45,14,0 Z', cp)
        + hebra('M -8,-52,.7 C -20,-46,.6 -30,-38,.5 -36,-28,.4') + hebra('M 8,-52,.7 C 20,-46,.6 30,-38,.5 36,-28,.4');
      break;
    case 'rizos': {
      const lado = (s: number) => [[46, -34], [57, -20], [54, -4], [63, 12], [57, 28], [66, 44], [58, 60], [64, 76], [50, 88], [34, 82]].map(([x, y]) => [x * s, y, -0.45] as [number, number, number]);
      atras = Fr(nube([[-20, -60, -0.3], [0, -64, -0.3], [20, -60, -0.3], ...lado(1), [16, 78, -0.8], [0, 80, -0.8], [-16, 78, -0.8], ...lado(-1).reverse()], 1), cp)
        + hebra('M -50,60,-.45 C -42,48,-.4 -54,36,-.4 -46,24,-.4') + hebra('M 50,60,-.45 C 42,48,-.4 54,36,-.4 46,24,-.4');
      delante = Fr(nube([[-45, 14, 0.05], [-51, 0, 0], [-49, -16, 0], [-47, -32, 0], [-38, -48, 0.1], [-24, -59, 0.1], [-6, -64, 0.1], [12, -63, 0.1], [28, -57, 0.1], [41, -44, 0.1], [48, -28, 0], [50, -12, 0], [50, 3, 0], [44, 15, 0.05], [38, 0, 0.3], [34, -14, 0.6], [22, -24, 0.8], [10, -34, 0.9], [-2, -42, 0.9], [-14, -34, 0.9], [-26, -24, 0.8], [-36, -12, 0.55], [-39, 2, 0.3]]), cp)
        + hebra('M -30,-46,.3 C -22,-50,.4 -20,-42,.5 -12,-46,.6') + hebra('M 14,-48,.6 C 20,-52,.4 26,-44,.4 33,-46,.3');
      break;
    }
    case 'mono':
    case 'coleta':
      atras = (p.pelo === 'mono'
        ? F('M -19,-60,-.5 C -26,-90,-.5 24,-92,-.5 19,-60,-.5 Z', cp) + hebra('M -8,-72,-.5 C -4,-80,-.5 6,-80,-.5 9,-73,-.5')
        : F('M 26,-40,-1 C 62,-50,-1.1 78,-10,-1.1 66,22,-1.1 C 62,40,-1.1 68,50,-1.1 74,56,-1.1 C 52,62,-1.1 34,40,-1.1 38,14,-1 C 40,-6,-1 34,-16,-1 26,-20,-1 Z', cp) + hebra('M 50,-22,-1.1 C 58,-4,-1.1 50,16,-1.1 52,34,-1.1'))
        + F('M -42,0,-.4 C -44,22,-.6 -28,32,-.8 0,32,-.8 C 28,32,-.8 44,22,-.6 42,0,-.4 Z', cp);
      delante = F(`M -43,10,0 C -51,-18,0 -48,-61,0 0,-62,.05 C 48,-61,0 51,-18,0 43,10,0 C 40,12,.1 38,8,.15 37,4,.2 ${flequillo} C -38,8,.15 -40,12,.1 -43,10,0 Z`, cp)
        + cortes.replace(new RegExp(TINTA, 'g'), oscuro ? mecha : TINTA) + hebra('M -30,-34,.3 C -26,-46,.2 -18,-52,.1 -10,-56,.05') + hebra('M 28,-34,.3 C 24,-46,.2 18,-52,.1 10,-56,.05');
      break;
    case 'trenzas': {
      const tz = (s: number) => {
        let d = '';
        for (let i = 4; i >= 0; i--) {
          const [x, y] = pt((44 + sin(i * 0.9) * 2) * s, 26 + i * 15, -0.1);
          d += O(x, y, 10.5 - i * 0.7, 10, cp) + `<path d="M${n1(x - 5 * s)} ${n1(y - 3)}L${n1(x + 4 * s)} ${n1(y + 4)}" stroke="${mecha}" stroke-width="3" stroke-linecap="round"/>`;
        }
        const [x, y] = pt(47 * s, 99, -0.1);
        return `<path d="M${n1(x - 5)} ${n1(y - 4)}L${n1(x - 8)} ${n1(y + 12)}L${n1(x + 8)} ${n1(y + 12)}L${n1(x + 5)} ${n1(y - 4)}Z" fill="${cp}" ${st}/>` + d + O(x, y - 5, 7.5, 4.8, p.color2 ?? '#F2C230');
      };
      atras = F('M -42,0,-.4 C -44,26,-.6 -28,34,-.8 0,34,-.8 C 28,34,-.8 44,26,-.6 42,0,-.4 Z', cp);
      delante = 'TRENZAS' + tz(-1) + tz(1) + 'FIN'
        + F('M -44,14,0 C -52,-18,0 -47,-61,0 0,-62,.1 C 47,-61,0 52,-18,0 44,14,0 C 40,4,.2 42,-8,.3 35,-18,.5 C 24,-24,.8 10,-32,.9 0,-46,.9 C -10,-32,.9 -24,-24,.8 -35,-18,.5 C -42,-8,.3 -40,4,.2 -44,14,0 Z', cp)
        + L('M 0,-46,.9 L 0,-61,.15', mezcla(piel, cp, 0.35), 3) + hebra('M -10,-50,.6 C -22,-44,.5 -32,-34,.4 -38,-22,.3') + hebra('M 10,-50,.6 C 22,-44,.5 32,-34,.4 38,-22,.3');
      break;
    }
    case 'rapado':
      delante = F('M -41,4,0 C -47,-22,0 -42,-54,0 0,-55,0 C 42,-54,0 47,-22,0 41,4,0 L 38,2,.15 C 39,-10,.3 36,-18,.5 32,-24,.6 C 20,-30,.9 -20,-30,.9 -32,-24,.6 C -36,-18,.5 -39,-10,.3 -38,2,.15 Z', mezcla(cp, piel, 0.18));
      break;
  }

  // ── Ropa (sin girar; respira) ──
  const c = p.color, c2 = p.color2 ?? '#FFFFFF', re = (q.respira ?? 0) * 1.6;
  const torso = `M 26 246 C 26 ${n1(206 - re)} 56 ${n1(188 - re)} 96 ${n1(178 - re)} L 144 ${n1(178 - re)} C 184 ${n1(188 - re)} 214 ${n1(206 - re)} 214 246 Z`;
  const f = (d: string, col: string, borde = true) => `<path d="${d}" fill="${col}" ${borde ? st : ''}/>`;
  const l = (d: string, col = TINTA, w = W) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const Y = (y: number) => n1(y - re);
  const cs = mezcla(c, '#101035', 0.2);
  const mangas = l(`M 62 246 C 62 236 64 228 68 220`) + l(`M 178 246 C 178 236 176 228 172 220`);
  const bordes = l(`M 104 ${Y(160)} L 104 ${Y(180)}`) + l(`M 136 ${Y(160)} L 136 ${Y(180)}`);
  const escote = (prof: number, col: string, ribete?: string) =>
    f(`M 104 ${Y(172)} L 102 ${Y(180)} C 104 ${Y(180 + prof)} 136 ${Y(180 + prof)} 138 ${Y(180)} L 136 ${Y(172)} Z`, col, false) + bordes +
    (ribete ? l(`M 100 ${Y(178)} C 102 ${Y(183 + prof)} 138 ${Y(183 + prof)} 140 ${Y(178)}`, TINTA, 13) + l(`M 100 ${Y(178)} C 102 ${Y(183 + prof)} 138 ${Y(183 + prof)} 140 ${Y(178)}`, ribete, 5.5) : l(`M 100 ${Y(179)} C 102 ${Y(182 + prof)} 138 ${Y(182 + prof)} 140 ${Y(179)}`));
  let ropa = `<clipPath id="t${id}"><path d="${torso}"/></clipPath>`;
  const dentro = (s: string) => `<g clip-path="url(#t${id})">${s}</g>` + `<path d="${torso}" fill="none" ${st}/>`;
  const base = f(torso, c);
  switch (p.ropa) {
    case 'camiseta': ropa += base + mangas + escote(12, piel, c2); break;
    case 'rayas': {
      let r = '';
      for (let i = 0; i < 4; i++) r += l(`M 10 ${Y(204 + i * 17)} C 70 ${Y(196 + i * 17)} 170 ${Y(196 + i * 17)} 230 ${Y(204 + i * 17)}`, c2, 7.5);
      ropa += base + dentro(r) + mangas + escote(10, piel, mezcla(c, '#FFFFFF', 0.85));
      break;
    }
    case 'flores': {
      let r = '';
      for (const [x, y] of [[56, 214], [88, 232], [122, 214], [156, 232], [188, 214], [40, 238], [204, 240]])
        r += [0, 1, 2, 3, 4].map((i) => `<circle cx="${n1(x + cos(i * 1.257) * 5.6)}" cy="${Y(y + sin(i * 1.257) * 5.6)}" r="4.4" fill="${c2}"/>`).join('') + `<circle cx="${x}" cy="${Y(y)}" r="3.6" fill="#F2B632"/>`;
      ropa += base + dentro(r) + mangas + escote(12, piel, mezcla(c, '#FFFFFF', 0.15));
      break;
    }
    case 'camisa':
      ropa += base + mangas + f(`M 104 ${Y(172)} L 102 ${Y(180)} L 120 ${Y(204)} L 138 ${Y(180)} L 136 ${Y(172)} Z`, piel, false) + bordes + l(`M 120 ${Y(202)} L 120 246`)
        + `<circle cx="127" cy="${Y(222)}" r="2.6" fill="${TINTA}"/>`
        + f(`M 98 ${Y(168)} C 90 ${Y(174)} 84 ${Y(182)} 80 ${Y(190)} L 104 ${Y(212)} L 120 ${Y(200)} Z`, c2) + f(`M 142 ${Y(168)} C 150 ${Y(174)} 156 ${Y(182)} 160 ${Y(190)} L 136 ${Y(212)} L 120 ${Y(200)} Z`, c2);
      break;
    case 'chaqueta':
      ropa += f(torso, c2) + escote(9, piel) + l(`M 97 ${Y(188)} C 104 ${Y(196)} 136 ${Y(196)} 143 ${Y(188)}`, mezcla(c2, TINTA, 0.25), 2.6)
        + f(`M 26 250 C 26 ${Y(206)} 56 ${Y(188)} 96 ${Y(176)} C 96 ${Y(200)} 98 ${Y(224)} 94 250 Z`, c) + f(`M 214 250 C 214 ${Y(206)} 184 ${Y(188)} 144 ${Y(176)} C 144 ${Y(200)} 142 ${Y(224)} 146 250 Z`, c)
        + mangas + f(`M 97 ${Y(168)} C 88 ${Y(174)} 80 ${Y(184)} 74 ${Y(194)} L 92 ${Y(200)} L 90 ${Y(214)} C 98 ${Y(204)} 100 ${Y(190)} 97 ${Y(168)} Z`, cs) + f(`M 143 ${Y(168)} C 152 ${Y(174)} 160 ${Y(184)} 166 ${Y(194)} L 148 ${Y(200)} L 150 ${Y(214)} C 142 ${Y(204)} 140 ${Y(190)} 143 ${Y(168)} Z`, cs);
      break;
    case 'sudadera':
      ropa += base + mangas + escote(8, piel)
        + f(`M 98 ${Y(164)} C 72 ${Y(168)} 66 ${Y(190)} 84 ${Y(200)} C 98 ${Y(208)} 112 ${Y(208)} 120 ${Y(200)} C 128 ${Y(208)} 142 ${Y(208)} 156 ${Y(200)} C 174 ${Y(190)} 168 ${Y(168)} 142 ${Y(164)} C 146 ${Y(182)} 130 ${Y(192)} 120 ${Y(196)} C 110 ${Y(192)} 94 ${Y(182)} 98 ${Y(164)} Z`, cs)
        + l(`M 106 ${Y(206)} L 104 ${Y(230)}`, TINTA, 8.5) + l(`M 134 ${Y(206)} L 136 ${Y(228)}`, TINTA, 8.5) + l(`M 106 ${Y(206)} L 104 ${Y(230)}`, '#FFFFFF', 3.4) + l(`M 134 ${Y(206)} L 136 ${Y(228)}`, '#FFFFFF', 3.4);
      break;
    case 'peto':
      ropa += f(torso, c2) + mangas + escote(10, piel, mezcla(c2, TINTA, 0.12))
        + f(`M 72 ${Y(186)} L 84 ${Y(182)} L 92 ${Y(216)} L 148 ${Y(216)} L 156 ${Y(182)} L 168 ${Y(186)} L 160 250 L 80 250 Z`, c)
        + [88, 152].map((x) => `<circle cx="${x}" cy="${Y(222)}" r="4.6" fill="#F6D55C" ${st.replace(`"${W}"`, '"3.4"')}/>`).join('');
      break;
    case 'rebeca':
      ropa += f(torso, c2) + escote(12, piel) + f(`M 26 250 C 26 ${Y(206)} 56 ${Y(188)} 96 ${Y(176)} C 100 ${Y(206)} 112 ${Y(224)} 116 250 Z`, c) + f(`M 214 250 C 214 ${Y(206)} 184 ${Y(188)} 144 ${Y(176)} C 140 ${Y(206)} 128 ${Y(224)} 124 250 Z`, c)
        + [44, 56, 76, 88].map((x) => l(`M ${x} 246 L ${x + 5} ${Y(x < 60 ? 214 : 204)}`, cs, 2.8) + l(`M ${240 - x} 246 L ${235 - x} ${Y(x < 60 ? 214 : 204)}`, cs, 2.8)).join('') + mangas;
      break;
    case 'cuelloalto':
      ropa += base + mangas + f(`M 101 ${Y(156)} C 110 ${Y(161)} 130 ${Y(161)} 139 ${Y(156)} L 143 ${Y(182)} C 130 ${Y(189)} 110 ${Y(189)} 97 ${Y(182)} Z`, c) + l(`M 99 ${Y(170)} C 110 ${Y(176)} 130 ${Y(176)} 141 ${Y(170)}`, cs, 3);
      break;
  }

  // ── Cara ──
  const jaw = p.barba === 'barba' ? 1.03 : 1;
  const rostro = `M -42,-8,0 C -44,${n1(20 * jaw)},.05 -28,${n1(47 * jaw)},.28 0,${n1(47 * jaw)},.32 C 28,${n1(47 * jaw)},.28 44,${n1(20 * jaw)},.05 42,-8,0 C 42,-38,0 24,-50,0 0,-50,0 C -24,-50,0 -42,-38,0 -42,-8,0 Z`;
  const oreja = (s: number) => {
    // la de atrás se esconde tras la cara; la de delante se mete hacia dentro
    const cerca = s * g < 0, x = s * (43 - abs(g) * (cerca ? 9 : 6)) , y = 5 - v * 3;
    const ancho = 9.5 * (cerca ? 1 : 1 - abs(g) * 0.35);
    let o = O(x, y, ancho, 11.5, piel) + (cerca || abs(g) < 0.12 ? L(`M ${n1(x + s * 1)},${n1(y - 4)},0 C ${n1(x + s * 5)},${n1(y - 3)},0 ${n1(x + s * 3)},${n1(y + 3)},0 ${n1(x - s * 0.5)},${n1(y + 3)},0`, sombra, 3) : '');
    const balan = vai * 5;
    if (p.joyas === 'aros') o += `<ellipse cx="${n1(x + s * 1 + balan)}" cy="${n1(y + 19)}" rx="${n1(7 * (cerca ? 1 : 0.7))}" ry="8" fill="none" stroke="${TINTA}" stroke-width="8"/><ellipse cx="${n1(x + s + balan)}" cy="${n1(y + 19)}" rx="${n1(7 * (cerca ? 1 : 0.7))}" ry="8" fill="none" stroke="#F4C430" stroke-width="3.4"/>`;
    if (p.joyas === 'bolitas') o += `<circle cx="${n1(x + s)}" cy="${n1(y + 12)}" r="3.6" fill="#FFFFFF" stroke="${TINTA}" stroke-width="3"/>`;
    if (p.joyas === 'perlas') o += `<circle cx="${n1(x + s + balan * 0.6)}" cy="${n1(y + 16)}" r="5" fill="#FFFDF6" stroke="${TINTA}" stroke-width="3.2"/>`;
    return { o, cerca };
  };
  const oI = oreja(1), oD = oreja(-1), vacio = p.pelo === 'panuelo';
  const lejos = vacio ? '' : (oI.cerca ? '' : oI.o) + (oD.cerca ? '' : oD.o);
  const cercana = vacio ? '' : (oI.cerca ? oI.o : '') + (oD.cerca ? oD.o : '');

  let rasgos = '', coloretes = '';
  for (const s of [-1, 1]) {
    const m = cara(s * 0.68, 0.36, 0.98);
    coloretes += O(m.x, m.y, 14.5 * min(1, m.k + 0.18), 12.5, rubor, false, `clip-path="url(#c${id})"`);
    if (p.pecas) for (const [a, b] of [[-0.12, 0.24], [0, 0.3], [0.13, 0.24]]) { const e = cara(s * 0.62 + a, b); rasgos += `<circle cx="${n1(e.x)}" cy="${n1(e.y)}" r="1.5" fill="${mezcla(piel, '#6B2A16', 0.6)}"/>`; }
  }
  for (const s of [-1, 1]) {
    const e = cara(s * 0.4 + (q.mirarX ?? 0) * 0.05, 0.0), cierra = q.guino && s === 1 ? 1 : q.parpado;
    if (p.gafas !== 'sol') {
      if (cierra > 0.75) rasgos += L(`M ${n1(e.x - 6 * e.k)},${n1(e.y + 1)},0 Q ${n1(e.x)},${n1(e.y + (q.boca === 'risa' || q.guino ? -5 : 5))},0 ${n1(e.x + 6 * e.k)},${n1(e.y + 1)},0`, TINTA, 4);
      else if (p.ojos === 'redondos') rasgos += O(e.x, e.y, 8.2 * (0.35 + 0.65 * e.k), 8.6 * (1 - cierra), '#FFFFFF', true) + O(e.x + (q.mirarX ?? 0) * 2.4 + g * 2, e.y, 5.4 * (0.4 + 0.6 * e.k), 6.2 * (1 - cierra), TINTA, false);
      else rasgos += O(e.x, e.y, 4.9 * (0.4 + 0.6 * e.k), 6.3 * (1 - cierra) + 0.6, TINTA, false) + (cierra < 0.3 ? `<circle cx="${n1(e.x + 1.4)}" cy="${n1(e.y - 2.4)}" r="1.5" fill="#FFFFFF"/>` : '');
      if (p.ojos === 'pestanas') rasgos += L(`M ${n1(e.x + s * 3.5 * e.k)},${n1(e.y - 4)},0 L ${n1(e.x + s * 8.5 * e.k)},${n1(e.y - 8)},0`, TINTA, 2.8) + L(`M ${n1(e.x + s * 4.6 * e.k)},${n1(e.y - 1)},0 L ${n1(e.x + s * 10 * e.k)},${n1(e.y - 3)},0`, TINTA, 2.8);
    }
    if (p.cejas !== 'no') {
      const b = cara(s * 0.42, -0.29 - (q.cejas ?? 0) * 0.09), w = 7.5 * (0.4 + 0.6 * b.k);
      rasgos += L(`M ${n1(b.x - w)},${n1(b.y + (s < 0 ? 1.6 : 0.4))},0 Q ${n1(b.x)},${n1(b.y - 4)},0 ${n1(b.x + w)},${n1(b.y + (s > 0 ? 1.6 : 0.4))},0`, p.pelo === 'panuelo' ? '#4A2F26' : p.canas ? mezcla(cp, TINTA, 0.35) : luz(cp) > 0.5 ? mezcla(cp, '#5A3410', 0.55) : mezcla(cp, TINTA, 0.5), p.cejas === 'gruesas' ? 5.4 : 3.2);
    }
  }
  const na = cara(0.02, p.gafas && p.gafas !== 'no' ? 0.27 : 0.18, 1.1), sg = g >= 0 ? 1 : -1;
  const nariz = L(`M ${n1(na.x - sg * 1)},${n1(na.y - 6)},0 C ${n1(na.x + sg * 7)},${n1(na.y - 5)},0 ${n1(na.x + sg * 7)},${n1(na.y + 5)},0 ${n1(na.x - sg * 2)},${n1(na.y + 4)},0`, TINTA, 3.8);
  const bo = cara(0.02, 0.56, 1.0), bw = 11 * (0.55 + 0.45 * bo.k), bx = bo.x, by = bo.y - 2;
  let barba = '';
  if (p.barba === 'barba')
    barba = F('M -42,-2,.02 C -45,24,.05 -30,53,.28 0,53,.32 C 30,53,.28 45,24,.05 42,-2,.02 C 38,8,.15 34,14,.4 26,14,.6 C 14,10,.95 4,15,1.1 0,15,1.1 C -4,15,1.1 -14,10,.95 -26,14,.6 C -34,14,.4 -38,8,.15 -42,-2,.02 Z', cp);
  if (p.barba === 'bigote') barba = F('M 0,14,1.05 C 8,9,1 17,14,.9 20,22,.8 C 12,24,.9 4,23,1 0,20,1.05 C -4,23,1 -12,24,.9 -20,22,.8 C -17,14,.9 -8,9,1 0,14,1.05 Z', cp);
  const tb = p.barba === 'barba' && luz(cp) < 0.35 ? mezcla(piel, '#C4342F', 0.2) : TINTA, ab = q.abrir ?? 1;
  let boca = '';
  const yb = by + (p.barba === 'bigote' ? 4 : 0);
  if (q.boca === 'sonrisa') boca = L(`M ${n1(bx - bw)},${n1(yb - 2)},0 Q ${n1(bx)},${n1(yb + 8)},0 ${n1(bx + bw)},${n1(yb - 3)},0`, tb, 4) + L(`M ${n1(bx + bw + 1.5)},${n1(yb - 6)},0 Q ${n1(bx + bw + 1.5)},${n1(yb - 3)},0 ${n1(bx + bw - 1.5)},${n1(yb - 1)},0`, tb, 3.4);
  if (q.boca === 'picara') boca = L(`M ${n1(bx - bw * 0.7)},${n1(yb + 2)},0 Q ${n1(bx + 3)},${n1(yb + 5)},0 ${n1(bx + bw)},${n1(yb - 5)},0`, tb, 4);
  if (q.boca === 'recta') boca = L(`M ${n1(bx - bw * 0.7)},${n1(yb + 1)},0 L ${n1(bx + bw * 0.7)},${n1(yb)},0`, tb, 4);
  if (q.boca === 'o') boca = O(bx, yb + 1, 4.6 * (0.6 + 0.4 * bo.k), 6 * ab, '#7A1F22');
  if (q.boca === 'risa') {
    const h = 4 + 13 * ab, w = bw + 1.5, d = `M ${n1(bx - w)} ${n1(yb - 4)} Q ${n1(bx)} ${n1(yb - 1)} ${n1(bx + w)} ${n1(yb - 4)} C ${n1(bx + w - 1)} ${n1(yb + h)} ${n1(bx - w + 1)} ${n1(yb + h)} ${n1(bx - w)} ${n1(yb - 4)} Z`;
    boca = `<clipPath id="b${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#7A1F22"/><g clip-path="url(#b${id})">` + O(bx, yb + h * 0.86, w * 0.7, h * 0.42, '#F2747C', false) + `<rect x="${n1(bx - w)}" y="${n1(yb - 6)}" width="${n1(2 * w)}" height="6.4" fill="#FFFFFF"/></g><path d="${d}" fill="none" ${st.replace(`"${W}"`, '"4"')}/>`;
  }
  let gafas = '';
  if (p.gafas && p.gafas !== 'no') {
    const a = cara(-0.4, 0.04, 1.04), b = cara(0.4, 0.04, 1.04), ink = TINTA;
    const una = (e: typeof a) => {
      const rx = 13.5 * (0.45 + 0.55 * e.k), col = p.gafas === 'sol' ? '#2B2530' : 'rgba(255,255,255,.1)';
      return (p.gafas === 'redondas' ? O(e.x, e.y, rx, 13.5, col) : `<rect x="${n1(e.x - rx)}" y="${n1(e.y - 10.5)}" width="${n1(rx * 2)}" height="21" rx="6.5" fill="${col}" ${st}/>`)
        + (p.gafas === 'sol' ? `<path d="M${n1(e.x - rx * 0.4)} ${n1(e.y + 4)}L${n1(e.x + rx * 0.1)} ${n1(e.y - 6)}" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="3.4" stroke-linecap="round"/>` : '');
    };
    const ra = 13.5 * (0.45 + 0.55 * a.k), rb = 13.5 * (0.45 + 0.55 * b.k);
    gafas = L(`M ${n1(a.x + ra)},${n1(a.y - 1)},0 Q ${n1((a.x + b.x) / 2)},${n1(a.y - 6)},0 ${n1(b.x - rb)},${n1(a.y - 1)},0`, ink, 4)
      + (g >= -0.1 ? L(`M ${n1(a.x - ra)},${n1(a.y - 1)},0 L ${n1(-40 + g * 7)},${n1(a.y + 1)},0`, ink, 4) : '') + (g <= 0.1 ? L(`M ${n1(b.x + rb)},${n1(b.y - 1)},0 L ${n1(40 + g * 7)},${n1(b.y + 1)},0`, ink, 4) : '') + una(a) + una(b);
  }

  // ── En la cabeza ──
  const ch = p.colorCabeza ?? '#2F6FDE';
  let gorro = '';
  if (p.cabeza === 'gorro')
    gorro = F('M -47,-24,.1 C -54,-90,.05 54,-90,.05 47,-24,.1 Z', ch) + F('M -50,-20,.1 C -52,-32,.1 -50,-38,.15 -47,-41,.2 C -20,-48,.5 20,-48,.5 47,-41,.2 C 50,-38,.15 52,-32,.1 50,-20,.1 C 24,-29,.55 -24,-29,.55 -50,-20,.1 Z', mezcla(ch, '#101035', 0.16))
      + [-30, -15, 0, 15, 30].map((x) => L(`M ${x},${n1(-41 + abs(x) * 0.06)},.45 L ${x},${n1(-30 + abs(x) * 0.09)},.5`, mezcla(ch, '#101035', 0.36), 2.8)).join('');
  if (p.cabeza === 'gorra') {
    const s = g >= 0 ? 1 : -1;
    gorro = F('M -47,-22,.05 C -52,-78,.05 52,-78,.05 47,-22,.05 C 24,-32,.5 -24,-32,.5 -47,-22,.05 Z', ch) + L(`M ${s * 6},-63,.1 C ${s * 12},-50,.4 ${s * 12},-38,.6 ${s * 10},-29,.6`, mezcla(ch, '#FFFFFF', 0.3), 3)
      + F(`M ${s * -28},-29,.5 C ${s * 2},-40,.9 ${s * 40},-38,1 ${s * 52},-26,1.7 C ${s * 62},-16,1.9 ${s * 54},-10,1.9 ${s * 44},-13,1.7 C ${s * 20},-22,1.2 ${s * -8},-24,.8 ${s * -28},-22,.5 Z`, mezcla(ch, '#101035', 0.2))
      + `<circle cx="${n1(pt(s * -4, 0, 0.35)[0])}" cy="-65" r="3.6" fill="${ch}" ${st.replace(`"${W}"`, '"3.6"')}/>`;
  }
  if (p.cabeza === 'cinta') gorro = F('M -47,-22,.05 C -48,-30,.05 -47,-36,.1 -45,-40,.1 C -20,-50,.5 20,-50,.5 45,-40,.1 C 47,-36,.1 48,-30,.05 47,-22,.05 C 22,-33,.6 -22,-33,.6 -47,-22,.05 Z', ch);

  // el pañuelo: rodea la cara y cae sobre los hombros
  let caida = '';
  if (p.pelo === 'panuelo') {
    atras = F('M -50,-10,-.2 C -56,30,-.3 -50,60,-.4 -40,74,-.4 L 40,74,-.4 C 50,60,-.4 56,30,-.3 50,-10,-.2 Z', cp);
    const hueco = 'M 0,43,.38 C 24,42,.35 37,22,.35 37,-4,.35 C 36,-26,.5 20,-35,.6 0,-35,.6 C -20,-35,.6 -36,-26,.5 -37,-4,.35 C -37,22,.35 -24,42,.35 0,43,.38 Z';
    delante = `<path fill-rule="evenodd" d="${tr('M 0,-64,0 C 40,-64,0 54,-34,0 52,-2,0 C 52,28,0 46,52,.05 30,64,.1 C 10,70,.1 -10,70,.1 -30,64,.1 C -46,52,.05 -52,28,0 -52,-2,0 C -54,-34,0 -40,-64,0 0,-64,0 Z ' + hueco)}" fill="${cp}" ${st}/>`
      + hebra('M -30,-46,.2 C -20,-52,.2 -8,-54,.2 4,-53,.2') + hebra('M -38,30,.15 C -30,46,.2 -16,55,.2 0,57,.2') + hebra('M 44,8,.1 C 44,20,.1 41,32,.1 36,42,.1');
    caida = f(`M 84 ${Y(158)} C 60 ${Y(176)} 56 ${Y(200)} 70 ${Y(212)} C 100 ${Y(226)} 150 ${Y(224)} 172 ${Y(208)} C 182 ${Y(196)} 176 ${Y(174)} 156 ${Y(158)} Z`, cp) + l(`M 86 ${Y(186)} C 104 ${Y(202)} 130 ${Y(206)} 160 ${Y(196)}`, mecha, 3) + l(`M 96 ${Y(174)} C 112 ${Y(188)} 134 ${Y(190)} 152 ${Y(184)}`, mecha, 3);
  }

  let trenza = '';
  const m = /TRENZAS([\s\S]*)FIN/.exec(delante);
  if (m) { trenza = m[1]; delante = delante.replace(m[0], ''); }

  // ── Todo junto ──
  const giro = `translate(120 ${n1(103 - re * 0.8)}) rotate(${n1(q.inclina)} 0 52)`;
  const cuello = `<path d="M 104 130 L 104 ${Y(178)} C 108 ${Y(190)} 132 ${Y(190)} 136 ${Y(178)} L 136 130 Z" fill="${piel}" ${st}/>`
    + `<path d="M 106.4 134 L 133.6 134 L 133.6 ${Y(158 + g * 3)} C 126 ${Y(171)} 112 ${Y(170)} 106.4 ${Y(158 - g * 3)} Z" fill="${sombra}"/>`;
  let mano = '';
  if (q.mano) {
    const k = q.mano, a = (q.agita ?? 0) * 16, y0 = 246 - 82 * k;
    const br = `M 196 262 C 208 ${n1(y0 + 60)} 208 ${n1(y0 + 40)} 204 ${n1(y0 + 26)}`;
    const dedo = (x1: number, y1: number, x2: number, y2: number) => `M ${x1} ${y1} L ${x2} ${y2}`;
    const ds = dedo(-8, -8, -12, -25) + dedo(-1, -10, -2.5, -30) + dedo(6, -9, 7.5, -27) + dedo(12, -4, 16, -18) + dedo(-9, 4, -21, -5);
    mano = l(br, TINTA, 33) + l(br, p.ropa === 'peto' || p.ropa === 'chaqueta' && 0 ? c2 : c, 24)
      + `<g transform="translate(204 ${n1(y0 + 12)}) rotate(${n1(a)} 0 14)"><path d="${ds}" stroke="${TINTA}" stroke-width="14.6" stroke-linecap="round" fill="none"/><ellipse cx="1" cy="2" rx="17.2" ry="16.4" fill="${TINTA}"/><path d="${ds}" stroke="${piel}" stroke-width="6.4" stroke-linecap="round" fill="none"/><ellipse cx="1" cy="2" rx="13" ry="12.2" fill="${piel}"/><path d="M -4 6 C 0 9 5 9 8 5" stroke="${sombra}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
  }
  const cadena = p.joyas === 'cadena' ? l(`M 102 ${Y(184)} C 106 ${Y(222)} 134 ${Y(222)} 138 ${Y(184)}`, TINTA, 7) + l(`M 102 ${Y(184)} C 106 ${Y(222)} 134 ${Y(222)} 138 ${Y(184)}`, '#F4C430', 3) : '';
  const collar = p.joyas === 'perlas' ? Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return `<circle cx="${n1(120 - cos(a) * 17)}" cy="${Y(172 + sin(a) * 13)}" r="3.6" fill="#FFFDF6" stroke="${TINTA}" stroke-width="2.4"/>`; }).join('') : '';
  return (p.fondo ? `<rect width="240" height="240" fill="${p.fondo}"/>` : '')
    + `<g transform="${giro}">${atras}</g>` + cuello + ropa + cadena + collar + caida
    + `<g transform="${giro}">${lejos}<clipPath id="c${id}"><path d="${tr(rostro)}"/></clipPath><path d="${tr(rostro)}" fill="${piel}" ${st}/>${coloretes}${barba}<path d="${tr(rostro)}" fill="none" ${st}/>${rasgos}${boca}${nariz}`
    + `${trenza}${delante}${tapaOrejas ? '' : cercana}${gafas}${gorro}${tapaOrejas && p.joyas && p.joyas !== 'no' ? cercana.replace(/^[\s\S]*?(?=<(ellipse|circle)[^>]*(stroke-width="(8|3|3.2)"))/, '') : ''}</g>` + mano;
}

/** Un ratito de vida: respira, parpadea, mira a un lado y a otro. Bucle de `T` segundos. */
export function vivir(t: number, s = 0, T = 6): Partial<Gesto> {
  const w = (2 * PI) / T, tt = (((t + s * 1.7) % T) + T) % T;
  const par = [0.9, 3.4, 3.75].reduce((a, c0) => max(a, 1 - min(1, abs(tt - c0) / 0.11)), 0);
  return {
    g: 0.62 * sin(w * (t + s * 1.1)) + 0.12 * sin(2 * w * t + s), v: 0.25 * sin(2 * w * t + s * 2),
    inclina: 5 * sin(w * t + s * 1.9), parpado: par, respira: 0.5 + 0.5 * sin(2 * w * t + s),
    vaiven: 0.7 * cos(w * (t + s * 1.1)), cejas: max(0, sin(w * t + s * 3)),
  };
}
