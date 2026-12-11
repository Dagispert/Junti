# Voces Gemini para el vídeo de Zamora

- Modelo: `gemini-2.5-flash-preview-tts`, voz `Leda` (la misma para todo). Salida: WAV 24 kHz, mono, 16 bits.
- Estilo: prefijo mínimo «Dilo con alegría: » en el texto. Con el prefijo largo pedido (y también con `gemini-3.8-flash-tts`) el modelo lee la instrucción en voz alta; con el prefijo mínimo no se oye.
- Generado por bloques (una petición por bloque) y partido en líneas: cortes elegidos entre los silencios (silencedetect, -35 dB, 0,25 s) ajustando a la duración proporcional al número de palabras; recorte de silencio inicial/final y 0,35 s de silencio al final.
- Líneas hechas: 29 de 51. Duración total: 191.4 s.
- **Faltan (22):** 07-1, 07-2, 07-3, 08a-1, 08a-2, 08b-1, 08b-2, 08b-3, 08b-4, 08b-5, 08b-6, 08b-7, 09a-1, 09a-2, 09a-3, 09b-1, 09b-2, 09b-3, 09b-4, 10-1, 10-2, 10-3. Se agotó la cuota diaria gratuita (10 peticiones/día/modelo) tras los bloques 01–06b. Faltan los bloques 07, 08a, 08b, 09a, 09b y 10.
- `gemini-3.8-flash-tts` también agotó su cuota (se usó en pruebas: sirvió solo para descubrir que lee la instrucción).
- Incidencias: 06a-1 sale algo rápida (≈3,7 palabras/s); el resto entre 1,7 y 3,4. No se pudo escuchar el resultado, solo comprobar duraciones y silencios.
- `bloques/` = audio original de cada bloque; `prueba/` = prueba con la línea 01-1.
