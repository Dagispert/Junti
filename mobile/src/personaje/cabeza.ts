// La cabeza y la cara. De frente y de lado se monta con las piezas ilustradas
// (de lado no pasa de tres cuartos: así conserva los rasgos suaves); la nuca se dibuja aquí.

import type { Pose } from './movimientos';
import { abs, al, asin, azar, cos, curva, hechas, lapiz, max, min, mz, PI, piezas, sign, sin, sua, tenir, type XY } from './pintura';
import { gorro, pelo, RAPADOS, tapa, type Cabeza, type Vista } from './pelo';
import type { Personaje } from './tipos';

let taller: HTMLCanvasElement | null = null, globo: HTMLCanvasElement | null = null;

/** La cabeza ilustrada con la mandíbula elegida, y las orejas por separado. */
function cabezaDe(forma: Personaje['forma'], im: HTMLCanvasElement) {
  const k = `cabeza-${forma}-${im.dataset.k}`, kc = k + '-c', ko = k + '-o';
  if (!hechas.get(kc) || !hechas.get(ko)) {
    const c = document.createElement('canvas'), o = document.createElement('canvas'), o2 = document.createElement('canvas'), v = o2.getContext('2d')!;
    for (const l of [c, o, o2]) { l.width = 280; l.height = 302; }
    const y = c.getContext('2d')!, z = o.getContext('2d')!;
    for (let f = 0; f < 302; f++) {
      const e = forma === 'redonda' ? 1 + 0.15 * sua(170, 272, f) : forma === 'cuadrada' ? 1 + 0.23 * sua(170, 266, f) - 0.03 * sua(268, 292, f) : forma === 'fina' ? 1 - 0.11 * sua(180, 250, f) : forma === 'corazon' ? 1 - 0.17 * sua(176, 262, f) + 0.03 * (1 - sua(60, 170, f)) : forma === 'larga' ? 0.955 + 0.08 * sua(190, 270, f) : 1;
      const corta = f > 134 && f < 216 ? 27.5 + (f - 138) * 0.2 : f > 262 ? 79 + (f - 266) * 1.45 : 0, w = 248 - corta * 2;
      y.drawImage(im, corta, f, w, 1, 140 - (w * e) / 2, f, w * e, 1.4);
      if (corta && f < 216) { z.drawImage(im, 0, f, corta + 5, 1, 0, f, corta + 5, 1.2); const k = corta - 1; v.drawImage(im, 0, f, k, 1, 0, f, k, 1.2); const g = v.createLinearGradient(k - 14, 0, k, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); v.globalCompositeOperation = 'destination-out'; v.fillStyle = g; v.fillRect(k - 14, f, 15, 1); v.globalCompositeOperation = 'source-over'; }
    }
    hechas.set(kc, c); hechas.set(ko, o); hechas.set(ko + '2', o2);
  }
  return [hechas.get(kc)!, hechas.get(ko)!, hechas.get(ko + '2')!] as const;
}

export function cabeza(x0: CanvasRenderingContext2D, p: Personaje, q: Pose, tonos: Omit<Cabeza, 'x' | 'p' | 'q' | 'vista' | 'th' | 'tb' | 'gira' | 'sinCara'> & { tono: [number, string][] }) {
  let x = x0;
  const { piel, sP, tP, pb, pd, pl, tono } = tonos;
  let an = (q.giro + q.giroCabeza) % (2 * PI); if (an > PI) an -= 2 * PI; if (an < -PI) an += 2 * PI;
  const vista: Vista = abs(an) < 1.95 ? 'frente' : 'nuca', dir = sign(an) || 1;
  // de frente, la cara se corre por la cabeza hasta quedar a tres cuartos
  const e = vista === 'frente' ? sign(q.g * 0.158 + an * 0.46) * 0.58 * Math.tanh(abs(q.g * 0.158 + an * 0.46) / 0.58) : 0;
  const th = vista === 'frente' ? e : PI + (an - dir * PI) * 0.45;
  const X = (a: number, r = 95) => r * sin(asin(max(-1, min(1, a / r))) + e), Es = (a: number, r = 95) => { const f = asin(a / r); return max(0.3, min(1.12, cos(f + e) / cos(f))); };
  const [cab, ore, ore2] = cabezaDe(p.forma, tenir('cabeza', tono)), menton = sin(e) * 26;
  // al pasar de tres cuartos, la nuca asoma por el lado de acá y el de allá se recoge, con su ceja y su pómulo
  const gira = sua(0.3, 0.6, abs(e)), corre = (m: number) => m * 36 + max(0, m - 0.3) * 100, bulto = (y: number, c0: number, w: number) => Math.exp(-(((y - c0) / w) ** 2));
  const pintaCab = (y: CanvasRenderingContext2D) => {
    if (gira > 0) { for (let f = 0; f < 302; f++) { const c0 = menton * sua(168, 285, f), aca = 1 + 0.12 * gira * (1 - sua(120, 215, f)), alla = 1 - gira * (0.1 + 0.05 * bulto(f, 150, 16) - 0.05 * bulto(f, 112, 24) - 0.05 * bulto(f, 196, 26)), [l, r] = e > 0 ? [aca, alla] : [alla, aca]; y.drawImage(cab, 0, f, 140, 1, c0 - 140 * l, -289 + f, 140 * l + 0.6, 1.3); y.drawImage(cab, 140, f, 140, 1, c0, -289 + f, 140 * r, 1.3); } return; }
    y.drawImage(cab, 0, 0, 280, 172, -140, -289, 280, 172); for (let f = 172; f < 302; f += 3) y.drawImage(cab, 0, f, 280, 3, -140 + menton * sua(168, 285, f), -289 + f, 280, 3.4); };
  const sinCara = (y: CanvasRenderingContext2D) => {
    let c = hechas.get('baja'); if (!c) { c = document.createElement('canvas'); c.width = 280; c.height = 302; hechas.set('baja', c); }
    const z = c.getContext('2d')!, g = z.createLinearGradient(0, 178, 0, 200); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
    z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, 280, 302); z.setTransform(1, 0, 0, 1, 140, 289); pintaCab(z); for (const s of [-1, 1]) oreja(z, s);
    z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'destination-in'; z.fillStyle = g; z.fillRect(0, 0, 280, 302);
    y.globalCompositeOperation = 'destination-out'; y.drawImage(c, -140, -289); y.globalCompositeOperation = 'source-over';
  };
  // la pieza guardada es la oreja izquierda: se dibuja en su sitio, y la derecha en espejo
  const oreja = (y: CanvasRenderingContext2D, s: number) => { const m = s < 0 ? max(0, e) : max(0, -e), l = s < 0 ? max(0, -e) : max(0, e); y.save(); y.scale(-s, 1); y.drawImage(m > 0.12 ? ore2 : ore, 0, 134, 48, 82, -124 + corre(m) + l * 60, -155, 48, 82); y.restore(); };
  const c: Cabeza = { ...tonos, x, p, q, vista, th, tb: vista === 'frente' ? e + dir * 0.75 * sua(0.5, 1.7, abs(an)) : th, gira, sinCara }, pe = pelo(c);

  const barbaT = p.colorPelo > 5 && p.colorPelo < 8 ? pd : mz(pb, '#120C0C', 0.1);
  const rapa = RAPADOS.includes(p.pelo) || (tapa(p) && p.pelo !== 'calvo' && p.pelo !== 'panuelo');
  const cejaT: [number, string][] = [[0.2, mz(pd, '#120A0A', 0.45)], [0.5, p.colorPelo === 6 || p.colorPelo === 7 ? '#77747A' : mz(pb, '#2A1712', 0.45)]];
  const cejaAlto = { arqueadas: 0.8, rectas: 0.7, gruesas: 1.15, finas: 0.48, pobladas: 1.4 }[p.cejas], cejaN = p.cejas === 'rectas' || p.cejas === 'pobladas' ? 'ceja2' : 'ceja1';
  const talla: Record<Personaje['ojos'], [number, number]> = { grandes: [0.78, 0.82], medios: [0.7, 0.68], rasgados: [0.78, 0.58], almendra: [0.82, 0.7], redondos: [0.76, 0.96] };

  /** la barba larga: el borde de arriba se funde con la de la cara */
  const larga = (L: ReturnType<typeof lapiz>, l: XY[], c1: string, f: () => void, w: number) => { const y = L.x, n = l.length; y.save(); L.camino(l); y.fillStyle = c1; y.fill(); y.clip(); f(); y.restore(); L.camino(l.slice(0, Math.round(n * 0.665)), false); y.lineWidth = w; y.strokeStyle = mz(pd, '#0E0809', 0.62); y.stroke(); };

  const frente = () => {
    if (!taller) { taller = document.createElement('canvas'); taller.width = 620; taller.height = 720; }
    for (const s of [-1, 1]) if ((s < 0 ? e : -e) <= 0.12) oreja(x0, s);
    x = taller.getContext('2d')!; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 620, 720); x.fillStyle = tP; x.fillRect(0, 0, 620, 720); x.setTransform(2, 0, 0, 2, 310, 650); x.lineJoin = x.lineCap = 'round';
    const { camino, raya, mancha, pon } = lapiz(x);
    pintaCab(x); x.globalCompositeOperation = 'source-atop';
    const G = X(0), V = -q.v * 8, m = (a: number, b: number): XY => [X(a), b + V], en = (l: XY[]) => l.map(([a, b]) => m(a, b));
    const soplo = (cx: number, cy: number, r: number, c1: string, a: number) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, al(c1, a)); g.addColorStop(0.5, al(c1, a * 0.55)); g.addColorStop(1, al(c1, 0)); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };
    if (rapa) { // el pelo cortísimo y la sombra bajo el gorro
      const l = curva(([[-90, -136], [-84, -184], [-66, -212], [0, -224], [66, -212], [84, -184], [90, -136]] as XY[]).map(([a, b]): XY => [X(a) + (abs(a) > 80 ? sign(a) * 6 : 0), b]), 7);
      mancha([...l, [130, -136], [130, -330], [-130, -330], [-130, -136]], mz(pb, piel, 0.18), 0.9);
      for (let i = 0; i < 170; i++) { const a = (azar(i) - 0.5) * 200, b = -290 + azar(i + 200) * 150; if (abs(a) > 96 || (abs(a) < 80 && b > -222)) continue; x.beginPath(); x.moveTo(a, b); x.lineTo(a * 1.02, b + 4); x.lineWidth = 1.5; x.strokeStyle = al(pd, 0.55); x.stroke(); }
      x.lineWidth = 2; x.strokeStyle = al(pd, 0.7); camino(l, false); x.stroke();
    }
    if (p.pelo !== 'calvo' && !RAPADOS.includes(p.pelo) || tapa(p)) { const fr = x.createLinearGradient(0, -250, 0, p.pelo === 'tupe' ? -196 : -176); fr.addColorStop(0, al(sP, 0.95)); fr.addColorStop(0.7, al(sP, 0.7)); fr.addColorStop(1, al(sP, 0)); x.fillStyle = fr; x.fillRect(-140, -300, 280, 150); }
    for (const s of [-1, 1]) soplo(X(s * 62), -88 + V, 36, p.piel > 4 ? '#B8412E' : '#EE6A5C', 0.31);
    if (p.pecas) for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, n = (i >> 1) + 0.6, f = n * 2.4 + s, d = Math.sqrt(n / 11), a = m(s * 54 + cos(f) * d * 27, -92 + sin(f) * d * 12); x.beginPath(); x.arc(a[0], a[1], 1.3 + azar(i + 9) * 0.8, 0, 7); x.fillStyle = al(mz(sP, '#7A2F14', 0.5), 0.6); x.fill(); }
    if (p.barba !== 'no') {
      const toda = p.barba === 'barba' || p.barba === 'larga', dias = p.barba === 'dias';
      const alta: XY[] = [[-91, -134], [-86, -106], [-77, -82], [-58, -68], [-32, -71], [0, -76], [32, -71], [58, -68], [77, -82], [86, -106], [91, -134]];
      const l = [...curva(alta, 6).map(([a, b]): XY => [X(a), b + V * (1 - min(1, abs(a) / 100))]), [98, -76], [124, -60], [110, 20], [-110, 20], [-124, -60], [-98, -76]] as XY[];
      const zona = p.barba === 'perilla' ? en(curva([[-44, -62], [-24, -74], [0, -72], [24, -74], [44, -62], [46, -34], [34, 20], [-34, 20], [-46, -34], [-44, -62]], 6)) : p.barba === 'bigote' ? en(curva([[-46, -50], [-34, -66], [-8, -75], [0, -71], [8, -75], [34, -66], [46, -50], [24, -56], [0, -60], [-24, -56], [-46, -50]], 6)) : l;
      mancha(zona, barbaT, dias ? 0.24 : 1); x.save(); camino(zona); x.clip();
      for (let i = 0; i < (dias ? 260 : 90); i++) { const a = (azar(i) - 0.5) * 220, b = -104 + azar(i + 70) * 104; if (dias) { x.beginPath(); x.moveTo(a, b); x.lineTo(a, b + 3); x.lineWidth = 1.3; x.strokeStyle = al(pd, 0.5); x.stroke(); } else raya([[a, b], [a * 0.98, b + 9], [a * 0.94, b + 18]], 2, i % 3 ? al(pd, 0.9) : al(pl, 0.6)); }
      x.restore();
      if (toda) for (let i = 3; i < 57; i++) { const [a, b] = l[i], g = a < G ? 1 : -1; if (abs(a - G) > 34) raya([[a, b + 6], [a + g * 1.5, b], [a + g * (2 + 2 * azar(i)), b - 3 - 5 * azar(i + 9)]], 2.6, barbaT); }
      if (!dias && p.barba !== 'bigote') { camino(en(curva([[-46, -53], [-30, -58], [0, -61], [30, -58], [46, -53], [38, -36], [20, -26], [0, -24], [-20, -26], [-38, -36], [-46, -53]], 6))); x.fillStyle = piel; x.fill(); }
    }
    if (p.arrugas) {
      const c1 = al(mz(sP, '#4A2014', 0.45), 0.75);
      for (const s of [-1, 1]) { raya(en([[s * 27, -88], [s * 44, -74], [s * 50, -54]]), 2.6, c1); raya(en([[s * 30, -113], [s * 52, -105], [s * 74, -114]]), 2.2, c1); if (s * e < 0.1) for (const d of [0, 1, 2]) raya([[X(s * 86), -138 + d * 7 + V], [X(s * 90) + s * 4, -140 + d * 10 + V], [X(s * 92) + s * 7, -140 + d * 13 + V]], 2, c1); }
      for (const b of [-206, -217]) raya(en([[-34, b + 3], [0, b], [34, b + 3]]), 2, c1);
    }
    // rasgos
    const capa = (n: string, cx: number, cy: number, sx: number, sy: number) => { const i = piezas[n]; x.globalCompositeOperation = 'multiply'; pon(i, cx, cy, sx, sy); x.globalCompositeOperation = 'source-atop'; };
    const encima = (n: string, cx: number, cy: number, sx: number, sy: number) => { if (piezas[n]) pon(piezas[n], cx, cy, sx, sy); };
    const nz = { pequena: [0.92, 0.95], media: [1.12, 1.1], ancha: [1.45, 1.22], chata: [1.3, 0.85], larga: [1.08, 1.4] }[p.nariz]; capa('nariz_m', 128 * sin(e), -86 + V * 1.3 - (p.nariz === 'larga' ? 4 : 0), nz[0] * cos(e), nz[1]);
    if (abs(e) > 0.2) raya([[X(4) + sign(e) * 14, -138 + V], [128 * sin(e) + sign(e) * 7, -112 + V], [128 * sin(e) + sign(e) * 13, -96 + V]], 2.4, al(tP, 0.45));
    const nb = `boca${q.boca}`, bx = 100 * sin(e);
    if (p.labios) { x.globalCompositeOperation = 'multiply'; const w = { 1: 24, 2: 27, 3: 26, 4: 19, 5: 21 }[q.boca], h = { 1: 9, 2: 14, 3: 20, 4: 22, 5: 7 }[q.boca]; mancha(curva([[-w, -3], [-w * 0.35, -h * 0.75], [0, -h * 0.55], [w * 0.35, -h * 0.75], [w, -3], [w * 0.5, h * 0.8], [0, h], [-w * 0.5, h * 0.8], [-w, -3]], 6).map(([a, b]): XY => [bx + a * cos(e), b - 44 + V + (q.boca === 1 ? 2 : q.boca === 2 ? 3 : 0)]), mz(p.labios, '#FFFFFF', 0.18), 0.62); x.globalCompositeOperation = 'source-atop'; }
    capa(nb + '_m', bx, -43 + V, 1.02 * cos(e), 1); encima(nb + '_p', bx, -43 + V, 1.02 * cos(e), 1);
    if (p.lunar) { const a = m(34, -58); x.beginPath(); x.arc(a[0], a[1], 2.7, 0, 7); x.fillStyle = mz(tP, '#1A0E0E', 0.3); x.fill(); }
    // cada ojo por su lado, para que el que se aleja se estreche
    const [sx0, sy] = talla[p.ojos], oy = -140 + V;
    if (!globo) { globo = document.createElement('canvas'); globo.width = 468; globo.height = 216; }
    for (const s of [-1, 1]) {
      const cerrado = q.ojos === 3 || (q.guino && s > 0), no = cerrado ? 'ojos3' : `ojos${q.ojos}`, k = Es(s * 46), sx = sx0 * k, cx = X(s * 46);
      const medio = (i: HTMLImageElement | HTMLCanvasElement) => { const w = 234 * sx, mm = (59 / 234) * w; x.save(); if (p.ojos === 'almendra' || p.ojos === 'rasgados') { x.translate(cx, oy); x.rotate(-s * 0.07); x.translate(-cx, -oy); } x.drawImage(i, s < 0 ? 0 : i.width / 2, 0, i.width / 2, i.height, s < 0 ? cx + mm - w / 2 : cx - mm, oy - 54 * sy, w / 2, 108 * sy); x.restore(); };
      x.globalCompositeOperation = 'multiply'; medio(piezas[no + '_m']); x.globalCompositeOperation = 'source-atop';
      if (!cerrado) {
        medio(piezas[no + '_b']);
        const y = globo.getContext('2d')!, cx0 = s < 0 ? 58 : 177; y.globalCompositeOperation = 'source-over'; y.setTransform(2, 0, 0, 2, 0, 0); y.clearRect(0, 0, 234, 108);
        const ix = cx0 + q.mirarX * 9, iy = 68 + q.mirarY * 5, R = 20.5 * (p.ojos === 'redondos' ? 0.94 : 1);
        const sm = y.createLinearGradient(0, 46, 0, 64); sm.addColorStop(0, 'rgba(120,100,110,.55)'); sm.addColorStop(1, 'rgba(120,100,110,0)'); y.fillStyle = sm; y.fillRect(cx0 - 50, 40, 100, 30);
        const g = y.createLinearGradient(0, iy - R, 0, iy + R); g.addColorStop(0, mz(p.iris, '#120A0A', 0.55)); g.addColorStop(0.5, p.iris); g.addColorStop(1, mz(p.iris, '#FFE7B8', 0.38));
        y.beginPath(); y.arc(ix, iy, R, 0, 7); y.fillStyle = g; y.fill(); y.lineWidth = 3; y.strokeStyle = mz(p.iris, '#120A0A', 0.8); y.stroke();
        y.beginPath(); y.arc(ix, iy - 1, 10.5, 0, 7); y.fillStyle = '#170D0D'; y.fill();
        y.beginPath(); y.arc(ix - 7.5, iy - 7, 5, 0, 7); y.fillStyle = '#FFF'; y.fill(); y.beginPath(); y.arc(ix + 7, iy + 7, 2.2, 0, 7); y.fillStyle = 'rgba(255,255,255,.7)'; y.fill();
        y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'destination-in'; y.drawImage(piezas[no + '_b'], 0, 0, 468, 216);
        medio(globo); medio(piezas[no + '_p']);
      }
      x.save(); x.translate(X(s * 55), (p.pelo === 'rizos' ? -179 : -183) + V - q.cejas * 9 - (p.ojos === 'redondos' ? 4 : 0)); x.scale(s * Es(s * 50), 1); x.rotate(-q.cejas * 0.06); pon(tenir(cejaN, cejaT), 0, 0, 0.74, cejaAlto); x.restore();
    }
    x.globalCompositeOperation = 'destination-in'; { const z = hechas.get('sil') ?? document.createElement('canvas'); z.width = 280; z.height = 302; hechas.set('sil', z); const y = z.getContext('2d')!; y.setTransform(1, 0, 0, 1, 140, 289); pintaCab(y); x.drawImage(z, -140, -289); }
    x.globalCompositeOperation = 'source-over';
    gafas();
    x = x0;
    x.drawImage(taller, -155, -325, 310, 360);
    for (const s of [-1, 1]) if ((s < 0 ? e : -e) > 0.12) oreja(x0, s);
    if (p.barba === 'larga') { const L = lapiz(x), d = menton; larga(L, curva([[-84 + d * 0.6, -62], [-76 + d * 0.8, -20], [-60 + d, 26], [-30 + d + q.vaiven * 2, 64], [d + q.vaiven * 4, 80], [30 + d + q.vaiven * 2, 64], [60 + d, 26], [76 + d * 0.8, -20], [84 + d * 0.6, -62], [54 + d, -34], [d, -14], [-54 + d, -34], [-84 + d * 0.6, -62]], 7), barbaT, () => { for (let i = 0; i < 26; i++) { const a = (azar(i) - 0.5) * 100, b = -6 + azar(i + 50) * 60; L.raya([[a + d, b], [a * 0.92 + d, b + 12], [a * 0.8 + d, b + 24]], 2.4, i % 3 ? al(pd, 0.9) : al(pl, 0.6)); } }, 4.2); }
  };

  /** las gafas, sobre la cara */
  function gafas() {
    if (p.gafas === 'no') return;
    const { camino, mancha } = lapiz(x), V = -q.v * 8, mo = p.montura, osc = mz(mo, '#1A0E0E', 0.75), sol = p.gafas === 'sol' || p.gafas === 'aviador', cu = p.gafas === 'redondas' ? 1 : p.gafas === 'aviador' ? 0.8 : 0.55, rw = p.gafas === 'redondas' ? 35 : 37, rh = p.gafas === 'redondas' ? 33 : p.gafas === 'aviador' ? 32 : 27;
    const ln = (s: number) => Array.from({ length: 41 }, (_, i): XY => { const f = (2 * PI * i) / 40, a = cos(f), b = sin(f), z = (v: number) => sign(v) * abs(v) ** cu, u = z(a), v = z(b), fuera = s * u; let px = rw * u, py = rh * v; if (p.gafas === 'gato') { py -= max(0, fuera) * max(0, -v) * 15; px += s * max(0, fuera) * max(0, -v) * 7; } if (p.gafas === 'aviador') { px *= v > 0 ? 1 - 0.18 * v : 1; py += v > 0 ? 4 : 0; px += v > 0 ? s * v * 4 : 0; } return [X(s * 51) + px * Es(s * 46), -134 + py + V]; });
    const trazo = (l: XY[]) => { for (const [w, c1] of [[7.8, osc], [4.4, mo]] as const) { x.lineWidth = w; x.strokeStyle = c1; camino(l, false); x.stroke(); } };
    for (const s of [-1, 1]) { const l = ln(s), cx = X(s * 51); camino(l); x.fillStyle = sol ? 'rgba(32,24,34,.82)' : 'rgba(255,255,255,.12)'; x.fill(); if (sol) { x.save(); x.clip(); mancha([[cx - 26, -96], [cx - 2, -174], [cx + 10, -174], [cx - 14, -96]], '#FFFFFF', 0.16); x.restore(); camino(l); } x.lineWidth = 8; x.strokeStyle = osc; x.stroke(); x.lineWidth = 4.6; x.strokeStyle = mo; x.stroke(); }
    trazo(curva([[-15, -141], [0, -147], [15, -141]], 6).map(([a, b]): XY => [X(a), b + V])); if (p.gafas === 'aviador') trazo([[X(-18), -156 + V], [X(18), -156 + V]]); for (const s of [-1, 1]) if (s * e < 0.3) trazo([[X(s * 51) + s * 37 * Es(s * 46), -141 + V], [s * (s * e > 0.1 ? 92 : 98 - corre(max(0, -s * e))), -140]]);
  }

  const nuca = () => {
    // el cráneo acaba abierto por abajo y sus dos líneas siguen por las del cuello: es una sola pieza
    const { camino, raya, mancha } = lapiz(x), d = -sin(q.giro) * 3;
    for (const s of [-1, 1]) oreja(x, s);
    const l = curva([[-36 + d * 1.6, 8], [-37 + d, -22], [-48 + d * 0.5, -44], [-72, -68], [-92, -110], [-98, -180], [-86, -242], [-50, -282], [0, -292], [50, -282], [86, -242], [98, -180], [92, -110], [72, -68], [48 + d * 0.5, -44], [37 + d, -22], [36 + d * 1.6, 8]], 7);
    x.save(); camino(l); x.fillStyle = piel; x.fill(); x.clip();
    mancha([[50, -300], [68, -180], [58, -90], [30, -40], [120, 0], [120, -300]], sP, 0.7);
    if (rapa) { mancha([...curva([[-120, -112], [-84, -92], [-52, -66], [0, -56], [52, -66], [84, -92], [120, -112]], 6), [120, -320], [-120, -320]], mz(pb, piel, 0.18), 0.9); for (let i = 0; i < 200; i++) { const a = (azar(i) - 0.5) * 190, b = -290 + azar(i + 200) * 220; x.beginPath(); x.moveTo(a, b); x.lineTo(a, b + 4); x.lineWidth = 1.5; x.strokeStyle = al(pd, 0.5); x.stroke(); } }
    mancha([...curva([[-80 + d, -62], [-40 + d, -36], [d, -28], [40 + d, -36], [80 + d, -62]], 7), [80, 20], [-80, 20]], sP, 0.95);
        if (!rapa) raya([[-22 + d, -34], [d, -29], [22 + d, -34]], 2.4, al(tP, 0.45));
    x.restore(); mancha([[-34 + d, -2], [34 + d, -2], [33 + d * 1.6, 13], [-33 + d * 1.6, 13]], mz(piel, sP, 0.95)); camino(l, false); x.lineWidth = 4.6; x.strokeStyle = tP; x.stroke();
  };

  const aretes = () => {
    if (!p.pendientes) return;
    const v = [-1, 1].filter((s) => vista === 'nuca' || s * e < 0.14).map((s) => s * (104 - abs(e) * 34));
    for (const a of v) { x.beginPath(); x.arc(a + q.vaiven, -74, 7, 0, 7); x.fillStyle = p.pendientes; x.fill(); x.lineWidth = 2.6; x.strokeStyle = mz(p.pendientes, '#1A0E0E', 0.7); x.stroke(); }
  };
  return {
    vista,
    detras: () => { pe.detras(); },
    delante: () => { x0.save(); ({ frente, nuca })[vista](); x = x0; if (p.pelo !== 'panuelo') aretes(); pe.delante(); gorro(c); x0.restore(); },
  };
}
