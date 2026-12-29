import type { Theme } from '@/constants/theme';
import type { Personaje } from '@/personaje/tipos';

// El creador solo existe en la web (se dibuja en un canvas).
export type CreadorProps = {
  inicial: Personaje;
  tema: Theme;
  /** de dónde salen las piezas del dibujo */
  ruta: (pieza: string) => string;
  sonido?: (n: 'pop' | 'obturador' | 'destello') => void;
  onCambio?: (p: Personaje) => void;
  onGuardar: (p: Personaje) => void | Promise<void>;
  onCerrar?: () => void;
};
export function CreadorPersonaje(_props: CreadorProps) {
  return null;
}
