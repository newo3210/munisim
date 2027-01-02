# En-ROADS: simulador por lotes

Corre el modelo real de En-ROADS (v26.12.0) desde Node, sin navegador ni conexión. El análisis está en [`docs/otros/en-roads.md`](../../docs/otros/en-roads.md).

## Conseguir el cliente

1. Abrí `https://en-roads.climateinteractive.org/scenario.html` y mirá el HTML.
2. Descargá en `client/` estos archivos, que el HTML enlaza desde el mismo dominio:
   - `scenario-*.js` (aplicación, configuración y cargador del modelo)
   - `lang-en-*.js` (textos en inglés)
   - `rolldown-runtime-*.js`
   - `enroads-*.wasm` (el modelo compilado)
3. Los nombres llevan un hash que cambia con cada versión. En la 26.12.0 eran `scenario-DfO_zG5L.js`, `lang-en-CdRshR2K.js`, `rolldown-runtime-C0FnF6B9.js` y `enroads-D9tkBgmb.wasm`.

`client/` y los archivos `*.gen.*` no se versionan.

## Volver a correr

Hace falta Node 24. No hay dependencias que instalar.

```
cd _rea_otros/enroads/sim
node build.cjs          # genera engine.gen.mjs y config.gen.json
node experiments.mjs    # corre toda la batería y reescribe ../results/
```

`ENROADS_WORKERS` limita los procesos en paralelo (máximo 3) y `ENROADS_MAX_RUNS` pone un tope de corridas. Cada corrida tiene un límite de 20 segundos.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `sim/build.cjs` | Extrae del cliente el cargador del modelo, las listas de entradas y salidas y la configuración de la interfaz |
| `sim/harness.mjs` | Ejecuta escenarios, valida rangos, guarda en caché y arma la URL del escenario |
| `sim/levers.mjs` | Mapea las 19 palancas principales y las acciones avanzadas a entradas del modelo |
| `sim/search.mjs` | Búsqueda voraz, búsqueda en haz, comprobación exhaustiva y poda |
| `sim/experiments.mjs` | Batería completa de experimentos |
| `results/summary.txt` | Resumen legible; el detalle está en los CSV y JSON de la misma carpeta |

Para probar un escenario suelto desde `sim/`:

```js
import { run, at, close } from './harness.mjs';
const r = await run({ 39: 250 }); // precio del carbono a 250 USD/t
console.log(at(r, 'temp'));       // calentamiento en 2100
await close();
```

El modelo es determinista, así que no usa semillas. `build.cjs` depende de la forma del código minificado de la 26.12.0 y puede necesitar ajustes en versiones futuras.
