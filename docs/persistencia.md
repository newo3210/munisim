# Persistencia: no hay una base local del juego

## Respuesta corta

MuniSim no usa SQLite ni IndexedDB para la partida. El estado vive en memoria mientras se juega y se serializa como JSON en `localStorage`. Si el jugador entra con Google, el mismo JSON se puede subir a `/api/partidas`.

En la sesión observada, `indexedDB.databases()` devolvió una lista vacía.

## Clave de la partida

Catálogo / motor:

- Versión de guardado: `Hd = 2`.
- Prefijo: `munisim.partida.`.
- Clave observada: `munisim.partida.hurlingham`.
- Otras claves posibles: `sala-<codigo>` o `desafio-<id>`; si hay localidad y delegado, `.<localidad>`; si asumió, `.intendente-<asumio>`.

Forma del JSON, confirmada en el volcado de diciembre:

```json
{
  "version": 2,
  "guardado": "2026-12-29T15:07:34.951Z",
  "setup": {},
  "resumen": {},
  "state": {},
  "preferencias": { "moneda": "ARS" }
}
```

`setup` de esta partida:

- nombre `Ana`
- municipio `hurlingham`
- sesgo `radical`
- duración 48 meses
- inicio 1 dic 2026
- uid `9f8zugl4cb6ycerr`

`state` serializa cada sistema con `saveState()`:

`engine`, `budget`, `npcs`, `events`, `approval`, `works`, `clock`, `actions`, `politics`, `mandate`, `cronica`, `catastrofes`, `calles`, `alumbrado`, `servicios`, `basurales`, `entrevistas`, `elenco`, `amenaza`, `gremio`, `campana`, `buenasNoticias`, `logros`, `operativos`.

El sistema de eventos guarda `pending`, `resolved`, `followUps`, `derived`, `ctx`, `day`, `nextId`, `forced`, `lastResolved` y `prevenciones`. Ahí está la memoria de las cadenas: qué reclamo quedó abierto, qué derivado vence y qué plantilla se resolvió.

## Cuándo se escribe

Observado:

- Antes de la primera decisión no había clave `munisim.partida.*`.
- Después de destapar sumideros y del convenio del club, la clave seguía ausente.
- Al cerrar diciembre apareció `munisim.partida.hurlingham` (68.422 bytes), con fecha de resumen 1 ene 2027.
- El 11 ene 2027 el HUD ya iba por enero, pero el JSON guardado seguía siendo el del cierre de diciembre: pendientes `catastrofe-tormenta` e `historia-inunda-2`, obras vacías, derivado `historia-club-2`.
- Al recargar, ese tramo de enero no estaba. La retoma volvió al 1 ene 2027. Al cerrar enero, el 29 dic 2026 a las 20:20 UTC, el guardado pasó a `2026-12-29T20:20:41.462Z`, con resumen del 1 feb 2027.
- Al dejar Hurlingham y abrir la lista de partidas, `munisim.partida.hurlingham` pasó a `2026-12-29T20:26:33.489Z`. El reloj guardado quedó en el día 1 del mes abierto, con aprobación de arranque de mes 56,65 y saldo 5.750.303.216. El texto del menú dice que se guarda solo al cerrar cada mes; esta escritura ocurrió al cambiar de partida.
- La lista de partidas dice que cada distrito guarda la suya y que empezar en otro no pisa esta. Al abrir Ituzaingó, la clave de Hurlingham siguió presente.

Motor / textos del cliente: el guardado se dispara al asumir, al avanzar de mes, con “Guardar partida”, al reiniciar la escena y en `beforeunload`. El texto de la nube dice que las partidas se guardan en el dispositivo y en la nube al cerrar cada mes.

## Otras claves locales vistas

En la partida:

- `munisim.cotizacion`
- `munisim.tutorial`
- `munisim.anon`
- `munisim.partida.hurlingham`

El bundle también nombra, entre otras, `munisim.nube`, `munisim.logros`, `munisim.opinion`, `munisim.voto`, `munisim.seguirPartida` (sessionStorage) y preferencias de audio. No todas estaban presentes en esta sesión.

## Servidor

El cliente llama rutas bajo `/api/`:

| Ruta | Uso visto en el código |
| --- | --- |
| `/api/uso` | telemetría. En 0.1.82 el archivo era `uso-Bc4yHDQV.js`. En 0.1.83 el cliente carga `uso-DtDiPDSK.js` |
| `/api/opinion` | encuesta |
| `/api/sesion` | alta y baja de sesión Google |
| `/api/partidas` | `GET` lista, `PUT` sube, `DELETE` borra |
| `/api/cuenta` | borrado de datos de nube |
| `/api/salas` | salas multijugador |
| `/api/traspaso` | mudanza de `munisim.pages.dev` a `www.munisim.com.ar` |

Sin login, `Yd()` no sube la partida. El texto de la UI dice que solo se guarda un identificador de la cuenta, no el correo ni el nombre.

Un `HEAD` a `/api/*` devolvió el HTML de la SPA. La existencia de las rutas sale del JavaScript, no de esa respuesta.

## Otras formas de extraer mecánicas

Sí. Jugar es útil para ver el encadenamiento, y hay caminos más completos:

1. **Catálogos del bundle.** Eventos, obras, presupuesto, aprobación, amenazas y mandato están embebidos como literales. De ahí salen las 160 plantillas y las condiciones de cada derivado.
2. **Estado en memoria y `localStorage`.** El JSON muestra consecuencias ya indexadas, derivados con `dueDay`, prevenciones y el historial del mes. Hay que esperar un guardado, o leer la partida justo después del cierre.
3. **Cierre de mes.** El resumen expone recaudación, gasto, pagos sueltos, deriva del gabinete, rutinas resueltas por el equipo y el diario.
4. **Nube, solo con cuenta.** `/api/partidas` replica el mismo JSON. No agrega reglas nuevas de simulación.

La partida confirma el orden y los números. El catálogo explica qué otras ramas existían y no se eligieron.
