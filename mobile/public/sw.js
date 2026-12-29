// Junti · recibe los avisos cuando la app está cerrada y abre el grupo al tocarlos.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    // Aviso sin contenido legible: se muestra uno genérico.
  }
  const scope = self.registration.scope; // p. ej. https://…/Junti/
  event.waitUntil(
    self.registration.showNotification(data.title || 'Junti', {
      body: data.body || 'Hay una propuesta nueva en tu grupo.',
      icon: scope + 'icon-192.png',
      badge: scope + 'icon-192.png',
      tag: data.groupId || 'junti',
      data: { url: data.groupId ? scope + 'group/' + data.groupId : scope },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if ('focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});

// ── «Compartir» desde otras apps (Android, con la web instalada) ──
// El menú de compartir manda las fotos y el texto aquí (ver share_target en el
// manifiesto). Se guardan en el almacén del navegador y se abre la pantalla
// «Guardar en Junti», que los recoge.
function guardarCompartido(value) {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('junti-compartir', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pendiente');
    r.onerror = () => ko(r.error);
    r.onsuccess = () => {
      const tx = r.result.transaction('pendiente', 'readwrite');
      tx.objectStore('pendiente').put(value, 'ultimo');
      tx.oncomplete = () => {
        r.result.close();
        ok();
      };
      tx.onerror = () => ko(tx.error);
    };
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'POST') return;
  const url = new URL(req.url);
  if (!url.pathname.endsWith('/compartir')) return;
  event.respondWith(
    (async () => {
      try {
        const form = await req.formData();
        const files = form.getAll('media').filter((f) => typeof f !== 'string');
        const text = ['title', 'text', 'url']
          .map((k) => form.get(k))
          .filter((v) => typeof v === 'string' && v.trim())
          .join('\n');
        await guardarCompartido({ files, text });
      } catch (e) {
        // si algo falla, se abre igualmente la pantalla (dirá que no hay nada)
      }
      return Response.redirect(self.registration.scope + 'compartir?recibido=1', 303);
    })(),
  );
});

// ── Fotos, vídeos y audios: cada móvil los descarga UNA sola vez ──
// El plan gratis de Supabase da unos 5 GB de descargas al mes. Aquí se guarda
// en el dispositivo cada archivo del almacén la primera vez que se ve, y desde
// entonces sale de ahí (aunque cambie el enlace: se reconoce por su ruta, que
// nunca se reutiliza para otro archivo). Al cerrar sesión se borra todo (ver
// lib/firmas.ts).
const ALMACEN = 'junti-archivos-1';
const MAX_ARCHIVOS = 1500;
const ES_ARCHIVO = /\/storage\/v1\/object\/sign\/(media|avatars)\//;
// Safari no lleva bien los vídeos que llegan «a trozos» desde aquí: se le dan enteros.
const SAFARI = /AppleWebKit/.test(self.navigator.userAgent) && !/Chrom/.test(self.navigator.userAgent);
const bajando = new Map();

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!url.hostname.endsWith('.supabase.co') || !ES_ARCHIVO.test(url.pathname)) return;
  event.respondWith(servirArchivo(event, url).catch(() => fetch(req)));
});

async function servirArchivo(event, url) {
  const clave = url.origin + url.pathname; // sin el token, que cambia
  const rango = /^bytes=(\d+)-(\d*)$/.exec(event.request.headers.get('range') || '');
  const guardado = await (await caches.open(ALMACEN)).match(clave);
  if (guardado) {
    if (!rango) return guardado;
    const blob = await guardado.blob();
    return trozo(blob, rango, blob.size, guardado.headers.get('content-type'));
  }
  let d = bajando.get(clave);
  if (!d) {
    d = empezarBajada(url.href, clave);
    bajando.set(clave, d);
    const quitar = () => bajando.delete(clave);
    d.fin.then(quitar, quitar);
  }
  // aunque se cierre la foto a medias, se termina de guardar
  event.waitUntil(d.fin.catch(() => {}));
  const tipo = await d.cabecera;
  if (rango && d.total) {
    const desde = Number(rango[1]);
    const hasta = Math.min(rango[2] ? Number(rango[2]) : d.total - 1, d.total - 1);
    if (desde > hasta) return trozo(null, rango, d.total, tipo);
    const cuerpo = SAFARI ? await d.esperar(desde, hasta) : d.flujo(desde, hasta);
    return new Response(cuerpo, { status: 206, headers: cabeceras(tipo, desde, hasta, d.total) });
  }
  if (!rango && d.total && !SAFARI)
    return new Response(d.flujo(0, d.total - 1), {
      headers: { 'content-type': tipo, 'content-length': String(d.total) },
    });
  const blob = await d.fin;
  return rango
    ? trozo(blob, rango, blob.size, tipo)
    : new Response(blob, { headers: { 'content-type': tipo } });
}

const cabeceras = (tipo, desde, hasta, total) => ({
  'content-type': tipo || 'application/octet-stream',
  'content-range': `bytes ${desde}-${hasta}/${total}`,
  'content-length': String(hasta - desde + 1),
  'accept-ranges': 'bytes',
});

/** Un trozo de un archivo que ya se tiene entero (los vídeos y audios los piden así). */
function trozo(blob, rango, total, tipo) {
  const desde = Number(rango[1]);
  const hasta = Math.min(rango[2] ? Number(rango[2]) : total - 1, total - 1);
  if (!blob || desde > hasta)
    return new Response(null, { status: 416, headers: { 'content-range': `bytes */${total}` } });
  return new Response(blob.slice(desde, hasta + 1), {
    status: 206,
    headers: cabeceras(tipo, desde, hasta, total),
  });
}

/** Baja el archivo entero una vez y va dando lo que ya ha llegado a quien lo pida. */
function empezarBajada(href, clave) {
  const partes = []; // { en, datos }
  let recibido = 0;
  let acabado = false;
  let error = null;
  let avisos = [];
  const avisar = () => {
    const a = avisos;
    avisos = [];
    a.forEach((f) => f());
  };
  const mas = () => new Promise((ok) => avisos.push(ok));
  const d = { total: 0 };
  let darCabecera, negarCabecera;
  d.cabecera = new Promise((ok, ko) => ((darCabecera = ok), (negarCabecera = ko)));
  d.cabecera.catch(() => {});

  d.fin = (async () => {
    try {
      const r = await fetch(href, { mode: 'cors', credentials: 'omit' });
      if (r.status !== 200 || !r.body) throw new Error('estado ' + r.status);
      const tipo = r.headers.get('content-type') || 'application/octet-stream';
      d.total = Number(r.headers.get('content-length')) || 0;
      darCabecera(tipo);
      const lector = r.body.getReader();
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        partes.push({ en: recibido, datos: value });
        recibido += value.length;
        avisar();
      }
      if (d.total && recibido !== d.total) throw new Error('incompleto');
      acabado = true;
      avisar();
      const blob = new Blob(
        partes.map((p) => p.datos),
        { type: tipo },
      );
      await guardarArchivo(clave, blob, tipo);
      return blob;
    } catch (e) {
      error = e;
      negarCabecera(e);
      avisar();
      throw e;
    }
  })();

  /** Lo que hay entre dos posiciones (los datos ya recibidos). */
  const entre = (desde, hasta) =>
    partes
      .filter((p) => p.en + p.datos.length > desde && p.en <= hasta)
      .map((p) => p.datos.subarray(Math.max(0, desde - p.en), hasta + 1 - p.en));
  d.esperar = async (desde, hasta) => {
    while (recibido <= hasta) {
      if (error) throw error;
      if (acabado) break;
      await mas();
    }
    return new Blob(entre(desde, hasta));
  };
  d.flujo = (desde, hasta) => {
    let pos = desde;
    return new ReadableStream({
      async pull(c) {
        while (recibido <= pos && !acabado && !error) await mas();
        if (error) return c.error(error);
        const tope = Math.min(hasta, recibido - 1);
        for (const x of entre(pos, tope)) c.enqueue(x);
        pos = tope + 1;
        if (pos > hasta || acabado) c.close();
      },
    });
  };
  return d;
}

async function guardarArchivo(clave, blob, tipo) {
  const guardar = async () => {
    const c = await caches.open(ALMACEN);
    await c.put(
      clave,
      new Response(blob, { headers: { 'content-type': tipo, 'content-length': String(blob.size) } }),
    );
    return c;
  };
  const aligerar = async (c, cuantos) => {
    // los primeros son los más antiguos
    for (const k of (await c.keys()).slice(0, cuantos)) await c.delete(k);
  };
  try {
    const c = await guardar();
    const n = (await c.keys()).length;
    if (n > MAX_ARCHIVOS) await aligerar(c, n - MAX_ARCHIVOS + 100);
  } catch {
    // sin sitio en el móvil: se quitan los más antiguos y se prueba otra vez
    try {
      await aligerar(await caches.open(ALMACEN), 150);
      await guardar();
    } catch {
      // no pasa nada: se ha visto igual, solo que no queda guardado
    }
  }
}
