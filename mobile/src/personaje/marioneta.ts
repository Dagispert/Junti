// El personaje de cada persona, de cuerpo entero. La cabeza, el pelo, los
// rasgos y las manos son piezas ilustradas (public/personajes) que se colorean
// aquí; el resto se dibuja con el mismo acabado y con volumen, para que doble
// sin costuras y se pueda girar entero. Todo depende solo de la pose, así que
// sirve igual para la app, los juegos y las historias.
//
// Medidas: el origen es la barbilla; la cara mide unos 190 de ancho y los pies
// quedan en y = SUELO.

import { cabeza } from './cabeza';
import { cuerpo, SUELO } from './cuerpo';
import type { Pose } from './movimientos';
import { mz, PI, sin } from './pintura';
import { PELOS, PIELES, type Personaje } from './tipos';

export { SUELO } from './cuerpo';
export { cargarPiezas } from './pintura';
export { entrePoses, GESTOS, poseDe, QUIETO, type Gesto, type Mano, type Pose } from './movimientos';

/** Dibuja al personaje con la barbilla en el origen del contexto (ya colocado y escalado). */
export function dibujarPersonaje(x: CanvasRenderingContext2D, p: Personaje, q: Pose, soloCabeza = false) {
  const [piel, sP] = PIELES[p.piel], [pb, pd, pl] = PELOS[p.colorPelo], H = 0.9 + p.alto * 0.2, tP = mz(sP, '#22110F', 0.78);
  const tono: [number, string][] = [[0.13, tP], [0.4, sP], [0.5, piel], [0.62, mz(piel, '#FFE9D2', 0.4)]];
  const tonoPelo: [number, string][] = [[0.12, mz(pd, '#0E0809', 0.62)], [0.4, pd], [0.5, pb], [0.56, pl]];
  x.save();
  x.lineJoin = x.lineCap = 'round';
  x.translate(0, SUELO); x.scale(H * (1 - q.estira * 0.6), H * (1 + q.estira)); x.translate(0, q.salto - SUELO);
  const alCuello = () => { x.translate(q.cadera * 0.35 + q.torso * 0.6 + sin(q.giro) * 13, q.respira * -3 + 20); x.rotate((q.inclina * PI) / 180); x.translate(0, -20); };
  const c = cabeza(x, p, q, { piel, sP, tP, tono, pb, pd, pl, tonoPelo });
  const capa = (f: () => void) => { x.save(); alCuello(); f(); x.restore(); };
  capa(c.detras);
  const brazosDelante = soloCabeza ? undefined : cuerpo(x, p, q, { piel, sP, tP, tono });
  capa(c.delante);
  brazosDelante?.();
  x.restore();
}
