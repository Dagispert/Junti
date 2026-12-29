// El personaje de cada persona: solo se guardan sus elecciones (unos cientos de
// bytes en profiles.personaje). El dibujo lo hace el móvil (ver marioneta.ts),
// así que el estilo se puede cambiar sin tocar lo que cada cual eligió.

// base y sombra
export const PIELES = [['#FBE4D6', '#E8C3AF'], ['#F6D7C3', '#DFB49B'], ['#EBC2A4', '#CF9E7D'], ['#D9A47E', '#B8815B'], ['#C58B63', '#A16944'], ['#A66E4B', '#825033'], ['#845338', '#633B25'], ['#613C2A', '#45281B'], ['#452A1F', '#2E1A13']];
// base, sombra y brillo
export const PELOS = [['#2E2524', '#1B1514', '#5E4F4D'], ['#5C4033', '#3D2920', '#8C6958'], ['#8E5B3E', '#633D28', '#BC8463'], ['#C98A4B', '#99622E', '#EBB478'], ['#E3C17B', '#B59352', '#F7E2AC'], ['#9C423A', '#6E2A24', '#CC7068'], ['#B8B8BC', '#8A8A90', '#E3E3E7'], ['#ECE8E1', '#C4BDB3', '#FFFFFF'], ['#3B5B7A', '#243A52', '#6B8FB3'], ['#C9718F', '#9A4C69', '#EDA5BC'], ['#3F6E58', '#284A3A', '#6FA189'], ['#7A5A96', '#553C6E', '#A888C4'], ['#D9693A', '#A64A26', '#F2996E']];
export const OJOS = ['#4A2A1A', '#7A4A2A', '#A9762F', '#7C8B45', '#4F8A6B', '#5C86A8', '#7C8894', '#2B2423', '#8A6BA8'];
export const TELAS = ['#F4F0E6', '#C9543A', '#E2764F', '#D9A23F', '#6F8A5B', '#4F9C98', '#54799C', '#3C4E70', '#9E5A78', '#D98BA5', '#B88B5E', '#77797E', '#33343A', '#A9D3DE', '#B7CFA0', '#7A4A3A'];
export const BAJOS = ['#54799C', '#3C4E70', '#33343A', '#77797E', '#B88B5E', '#7A5A44', '#5E6E50', '#C9543A', '#9E5A78', '#F4F0E6'];
export const MONTURAS = ['#33343A', '#B4503C', '#7A4A2A', '#C79A4A', '#54799C', '#D98BA5', '#F4F0E6'];
export const LABIOS = ['#C4574E', '#A83244', '#D9708A', '#8A3B4C', '#B56A4E'];
export const JOYAS = ['#E8B84A', '#E6E8EE', '#C9543A', '#4F9C98'];

export const FORMAS = ['ovalada', 'redonda', 'cuadrada', 'fina', 'corazon', 'larga'] as const;
export const NARICES = ['pequena', 'media', 'ancha', 'chata', 'larga'] as const;
export const FORMAS_OJOS = ['grandes', 'medios', 'rasgados', 'almendra', 'redondos'] as const;
export const CEJAS = ['arqueadas', 'rectas', 'gruesas', 'finas', 'pobladas'] as const;
export const BARBAS = ['no', 'dias', 'bigote', 'perilla', 'barba', 'larga'] as const;
export const PEINADOS = ['largo', 'flequillo', 'melena', 'rizos', 'afro', 'tupe', 'raya', 'rizado', 'coleta', 'mono', 'monitos', 'trenzas', 'cresta', 'panuelo', 'rapado', 'calvo'] as const;
export const ARRIBAS = ['camiseta', 'tirantes', 'polo', 'jersey', 'cisne', 'sudadera', 'camisa', 'cazadora', 'americana', 'vestido'] as const;
/** las que van abiertas, con una camiseta debajo */
export const ABIERTAS: readonly string[] = ['camisa', 'cazadora', 'americana'];
export const ESTAMPADOS = ['liso', 'rayas', 'cuadros', 'lunares', 'corazon', 'estrella', 'rayo', 'flor', 'sonrisa'] as const;
export const ABAJOS = ['vaquero', 'ancho', 'pitillo', 'chandal', 'peto', 'corto', 'falda', 'faldaLarga'] as const;
export const CALZADOS = ['zapatilla', 'bota', 'mocasin'] as const;
export const GAFAS = ['no', 'redondas', 'cuadradas', 'gato', 'aviador', 'sol'] as const;
export const GORROS = ['no', 'lana', 'gorra', 'sombrero', 'diadema', 'lazo', 'cascos'] as const;
export const CUELLOS = ['no', 'collar', 'bufanda', 'pajarita'] as const;
export const ESPALDAS = ['no', 'mochila', 'bandolera', 'capa'] as const;

export type Personaje = {
  v: 2;
  /** que salga en vez de la foto de perfil */
  cara: boolean;
  /** posiciones en PIELES y PELOS */
  piel: number;
  colorPelo: number;
  forma: (typeof FORMAS)[number];
  nariz: (typeof NARICES)[number];
  ojos: (typeof FORMAS_OJOS)[number];
  iris: string;
  cejas: (typeof CEJAS)[number];
  barba: (typeof BARBAS)[number];
  pecas: boolean;
  arrugas: boolean;
  lunar: boolean;
  labios: string | null;
  pelo: (typeof PEINADOS)[number];
  arriba: (typeof ARRIBAS)[number];
  color: string;
  /** cuello, cordones, rayas o la camiseta de debajo */
  color2: string;
  estampado: (typeof ESTAMPADOS)[number];
  abajo: (typeof ABAJOS)[number];
  colorAbajo: string;
  calzado: (typeof CALZADOS)[number];
  zapatos: string;
  gafas: (typeof GAFAS)[number];
  montura: string;
  pendientes: string | null;
  gorro: (typeof GORROS)[number];
  /** también el del pañuelo */
  colorGorro: string;
  cuello: (typeof CUELLOS)[number];
  colorCuello: string;
  espalda: (typeof ESPALDAS)[number];
  colorEspalda: string;
  /** 0–1: de menos a más */
  ancho: number;
  alto: number;
};

export const BASE: Personaje = {
  v: 2, cara: true, piel: 3, colorPelo: 1, forma: 'ovalada', nariz: 'media', ojos: 'grandes', iris: OJOS[1], cejas: 'arqueadas', barba: 'no', pecas: false, arrugas: false, lunar: false, labios: null,
  pelo: 'melena', arriba: 'camiseta', color: TELAS[5], color2: TELAS[0], estampado: 'liso', abajo: 'vaquero', colorAbajo: BAJOS[0], calzado: 'zapatilla', zapatos: TELAS[0],
  gafas: 'no', montura: MONTURAS[1], pendientes: null, gorro: 'no', colorGorro: TELAS[3], cuello: 'no', colorCuello: TELAS[1], espalda: 'no', colorEspalda: TELAS[1], ancho: 0.3, alto: 0.5,
};

const HEX = /^#[0-9a-f]{6}$/i;
/** Lo que llega de la base de datos, revisado: lo que no valga se queda como en BASE. */
export function leerPersonaje(x: unknown): Personaje | undefined {
  if (!x || typeof x !== 'object' || (x as { v?: unknown }).v !== 2) return undefined;
  const o = x as Record<string, unknown>;
  const de = <T extends string>(k: string, lista: readonly T[], b: T): T => (lista.includes(o[k] as T) ? (o[k] as T) : b);
  const color = (k: string, b: string) => (HEX.test(String(o[k])) ? String(o[k]) : b);
  const nada = (k: string) => (HEX.test(String(o[k])) ? String(o[k]) : null);
  const pos = (k: string, n: number, b: number) => (Number.isInteger(o[k]) && (o[k] as number) >= 0 && (o[k] as number) < n ? (o[k] as number) : b);
  const num = (k: string, b: number) => (typeof o[k] === 'number' && Number.isFinite(o[k]) ? Math.max(0, Math.min(1, o[k] as number)) : b);
  return {
    v: 2, cara: o.cara !== false, piel: pos('piel', PIELES.length, BASE.piel), colorPelo: pos('colorPelo', PELOS.length, BASE.colorPelo),
    forma: de('forma', FORMAS, BASE.forma), nariz: de('nariz', NARICES, BASE.nariz), ojos: de('ojos', FORMAS_OJOS, BASE.ojos), iris: color('iris', BASE.iris),
    cejas: de('cejas', CEJAS, BASE.cejas), barba: de('barba', BARBAS, BASE.barba), pecas: o.pecas === true, arrugas: o.arrugas === true, lunar: o.lunar === true, labios: nada('labios'), pelo: de('pelo', PEINADOS, BASE.pelo),
    arriba: de('arriba', ARRIBAS, BASE.arriba), color: color('color', BASE.color), color2: color('color2', BASE.color2), estampado: de('estampado', ESTAMPADOS, BASE.estampado),
    abajo: de('abajo', ABAJOS, BASE.abajo), colorAbajo: color('colorAbajo', BASE.colorAbajo), calzado: de('calzado', CALZADOS, BASE.calzado), zapatos: color('zapatos', BASE.zapatos),
    gafas: de('gafas', GAFAS, BASE.gafas), montura: color('montura', BASE.montura), pendientes: nada('pendientes'), gorro: de('gorro', GORROS, BASE.gorro), colorGorro: color('colorGorro', BASE.colorGorro),
    cuello: de('cuello', CUELLOS, BASE.cuello), colorCuello: color('colorCuello', BASE.colorCuello), espalda: de('espalda', ESPALDAS, BASE.espalda), colorEspalda: color('colorEspalda', BASE.colorEspalda), ancho: num('ancho', BASE.ancho), alto: num('alto', BASE.alto),
  };
}

const uno = <T,>(l: readonly T[], r: () => number) => l[Math.floor(r() * l.length)];
/** Uno al azar (para empezar por algún sitio). */
export function alAzar(r: () => number = Math.random): Personaje {
  const color = uno(TELAS, r);
  return {
    ...BASE, piel: Math.floor(r() * PIELES.length), colorPelo: Math.floor(r() * (r() < 0.85 ? 7 : PELOS.length)), forma: uno(FORMAS, r), nariz: uno(NARICES, r), ojos: uno(FORMAS_OJOS, r), iris: uno(OJOS, r), cejas: uno(CEJAS, r),
    barba: r() < 0.25 ? uno(BARBAS, r) : 'no', pecas: r() < 0.25, arrugas: r() < 0.12, lunar: r() < 0.12, labios: r() < 0.2 ? uno(LABIOS, r) : null, pelo: uno(PEINADOS.slice(0, 15), r), arriba: uno(ARRIBAS, r), color, color2: color === TELAS[0] ? uno(TELAS.slice(1), r) : TELAS[0],
    estampado: r() < 0.65 ? 'liso' : uno(ESTAMPADOS, r), abajo: uno(ABAJOS, r), colorAbajo: uno(BAJOS.filter((c) => c !== color), r), calzado: r() < 0.6 ? 'zapatilla' : uno(CALZADOS, r), zapatos: uno(TELAS, r), gafas: r() < 0.3 ? uno(GAFAS.slice(1), r) : 'no', montura: uno(MONTURAS, r),
    pendientes: r() < 0.25 ? uno(JOYAS, r) : null, gorro: r() < 0.22 ? uno(GORROS, r) : 'no', colorGorro: uno(TELAS, r), cuello: r() < 0.18 ? uno(CUELLOS, r) : 'no', colorCuello: uno(TELAS, r), espalda: r() < 0.18 ? uno(ESPALDAS, r) : 'no', colorEspalda: uno(TELAS, r), ancho: r(), alto: r(),
  };
}

/** Quien aún no ha hecho el suyo sale en las historias con uno sencillo, siempre el mismo. */
export function provisional(id: string): Personaje {
  let s = 7;
  for (const c of id) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  return { ...alAzar(r), cara: false, barba: 'no', arrugas: false, gorro: 'no', espalda: 'no', cuello: 'no', gafas: 'no', pendientes: null };
}
