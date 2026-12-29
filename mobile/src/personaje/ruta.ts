const BASE = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');
/** Dónde está cada pieza del dibujo de los personajes. */
export const rutaPieza = (n: string) => `${BASE}/personajes/${n}.webp`;
