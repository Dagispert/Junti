// El personaje de cada persona: solo se guardan sus elecciones (unos bytes en
// profiles.personaje); el modelo 3D se construye en el móvil (ver modelo.ts),
// así que no gasta descargas.

export const PIELES = ['#FBE0CE', '#F3C9A9', '#E3AC85', '#C98B62', '#A0683F', '#74472B', '#4B2D1E'];
export const PELOS = [
  '#1E1A1B', '#3B2620', '#5E3B26', '#8C5A34', '#C08A4B', '#E7C079',
  '#B4482A', '#8F9298', '#E9E6E1', '#4C7FC4', '#D77A9B', '#4E9A7B',
];
export const OJOS = ['#4A2E1F', '#7A5230', '#7C8B45', '#3F8F6B', '#4A86C5', '#7C8894'];
export const TELAS = [
  '#F4F2EC', '#24262B', '#8C9199', '#C8493F', '#E58A3C', '#EDC04F',
  '#5E9B62', '#2F7F86', '#4B78C2', '#2E3F66', '#D98BA5', '#8A6A4F',
];

export const CARAS = ['redonda', 'ovalada', 'cuadrada', 'corazon'] as const;
export const PEINADOS = [
  'corto', 'tupe', 'raya', 'rizado', 'afro', 'melena', 'largo',
  'capas', 'coletas', 'coleta', 'mono', 'trenzas', 'rapado', 'calvo',
] as const;
export const TIPOS_OJOS = ['puntos', 'redondos', 'pestanas', 'rasgados'] as const;
export const CEJAS = ['finas', 'normales', 'gruesas'] as const;
export const NARICES = ['boton', 'recta', 'ancha'] as const;
export const BOCAS = ['sonrisa', 'fina', 'labios', 'picara'] as const;
export const BARBAS = ['no', 'bigote', 'perilla', 'barba'] as const;
export const ARRIBAS = [
  'camiseta', 'polo', 'camisa', 'sudadera', 'chaqueta', 'cuelloalto', 'tirantes', 'vestido',
] as const;
export const ABAJOS = ['pantalon', 'corto', 'falda'] as const;
export const CALZADOS = ['zapatillas', 'botas'] as const;
export const GAFAS = ['no', 'redondas', 'cuadradas', 'sol'] as const;
export const JOYAS = ['no', 'cadena', 'perlas', 'aros'] as const;
export const CABEZAS = ['no', 'gorra', 'gorro', 'cascos'] as const;

export type Personaje = {
  v: 1;
  /** que salga en vez de la foto de perfil */
  cara: boolean;
  piel: string;
  forma: (typeof CARAS)[number];
  peinado: (typeof PEINADOS)[number];
  pelo: string;
  ojos: (typeof TIPOS_OJOS)[number];
  iris: string;
  cejas: (typeof CEJAS)[number];
  nariz: (typeof NARICES)[number];
  boca: (typeof BOCAS)[number];
  barba: (typeof BARBAS)[number];
  pecas: boolean;
  arriba: (typeof ARRIBAS)[number];
  colorArriba: string;
  abajo: (typeof ABAJOS)[number];
  colorAbajo: string;
  calzado: (typeof CALZADOS)[number];
  colorCalzado: string;
  gafas: (typeof GAFAS)[number];
  cabeza: (typeof CABEZAS)[number];
  colorCabeza: string;
  joyas: (typeof JOYAS)[number];
  /** 0–1: de menos a más */
  altura: number;
  cuerpo: number;
  /** de hombros anchos a caderas anchas */
  silueta: number;
};

export const BASE: Personaje = {
  v: 1,
  cara: true,
  piel: PIELES[1],
  forma: 'redonda',
  peinado: 'raya',
  pelo: PELOS[1],
  ojos: 'puntos',
  iris: OJOS[0],
  cejas: 'normales',
  nariz: 'boton',
  boca: 'sonrisa',
  barba: 'no',
  pecas: false,
  arriba: 'sudadera',
  colorArriba: TELAS[5],
  abajo: 'pantalon',
  colorAbajo: TELAS[9],
  calzado: 'zapatillas',
  colorCalzado: TELAS[0],
  gafas: 'no',
  cabeza: 'no',
  colorCabeza: TELAS[3],
  altura: 0.5,
  cuerpo: 0.4,
  joyas: 'no',
  silueta: 0.3,
};

const HEX = /^#[0-9a-f]{6}$/i;
/** Lo que llega de la base de datos, revisado: lo que no valga se queda como en BASE. */
export function leerPersonaje(x: unknown): Personaje | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const o = x as Record<string, unknown>;
  const de = <T extends string>(k: string, lista: readonly T[], b: T): T =>
    lista.includes(o[k] as T) ? (o[k] as T) : b;
  const color = (k: string, b: string) => (HEX.test(String(o[k])) ? String(o[k]) : b);
  const num = (k: string, b: number) =>
    typeof o[k] === 'number' && Number.isFinite(o[k])
      ? Math.max(0, Math.min(1, o[k] as number))
      : b;
  return {
    v: 1,
    cara: o.cara !== false,
    piel: color('piel', BASE.piel),
    forma: de('forma', CARAS, BASE.forma),
    peinado: de('peinado', PEINADOS, BASE.peinado),
    pelo: color('pelo', BASE.pelo),
    ojos: de('ojos', TIPOS_OJOS, BASE.ojos),
    iris: color('iris', BASE.iris),
    cejas: de('cejas', CEJAS, BASE.cejas),
    nariz: de('nariz', NARICES, BASE.nariz),
    boca: de('boca', BOCAS, BASE.boca),
    barba: de('barba', BARBAS, BASE.barba),
    pecas: o.pecas === true,
    arriba: de('arriba', ARRIBAS, BASE.arriba),
    colorArriba: color('colorArriba', BASE.colorArriba),
    abajo: de('abajo', ABAJOS, BASE.abajo),
    colorAbajo: color('colorAbajo', BASE.colorAbajo),
    calzado: de('calzado', CALZADOS, BASE.calzado),
    colorCalzado: color('colorCalzado', BASE.colorCalzado),
    gafas: de('gafas', GAFAS, BASE.gafas),
    cabeza: de('cabeza', CABEZAS, BASE.cabeza),
    colorCabeza: color('colorCabeza', BASE.colorCabeza),
    altura: num('altura', BASE.altura),
    cuerpo: num('cuerpo', BASE.cuerpo),
    joyas: de('joyas', JOYAS, BASE.joyas),
    silueta: num('silueta', BASE.silueta),
  };
}

const uno = <T,>(l: readonly T[], r: () => number) => l[Math.floor(r() * l.length)];
/** Uno al azar (para empezar por algún sitio). */
export function alAzar(r: () => number = Math.random): Personaje {
  return {
    ...BASE,
    piel: uno(PIELES, r),
    forma: uno(CARAS, r),
    peinado: uno(PEINADOS.slice(0, 13), r),
    pelo: uno(PELOS.slice(0, r() < 0.8 ? 7 : 12), r),
    ojos: uno(TIPOS_OJOS, r),
    iris: uno(OJOS, r),
    cejas: uno(CEJAS, r),
    nariz: uno(NARICES, r),
    boca: uno(BOCAS, r),
    barba: r() < 0.2 ? uno(BARBAS, r) : 'no',
    pecas: r() < 0.25,
    arriba: uno(ARRIBAS, r),
    colorArriba: uno(TELAS, r),
    abajo: uno(ABAJOS, r),
    colorAbajo: uno(TELAS, r),
    calzado: uno(CALZADOS, r),
    colorCalzado: uno(TELAS, r),
    gafas: r() < 0.3 ? uno(GAFAS, r) : 'no',
    cabeza: r() < 0.2 ? uno(CABEZAS, r) : 'no',
    colorCabeza: uno(TELAS, r),
    altura: r(),
    cuerpo: r(),
    joyas: r() < 0.35 ? uno(JOYAS, r) : 'no',
    silueta: r(),
  };
}

/** Quien aún no ha hecho el suyo sale en las historias con uno sencillo, siempre el mismo. */
export function provisional(id: string): Personaje {
  let s = 7;
  for (const c of id) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  return { ...alAzar(r), cara: false, barba: 'no', cabeza: 'no', gafas: 'no', joyas: 'no' };
}
