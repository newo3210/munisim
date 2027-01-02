# Ingobernable: simulador por lotes

Ejecuta el motor real de [Ingobernable](https://ingobernable.aidev-gg.ar/) 1.3.8+e255fbd en un Chrome sin ventana y sin acceso a internet. El análisis está en [docs/otros/ingobernable.md](../../docs/otros/ingobernable.md).

## Requisitos

Node 22 o superior, Python 3.11 con `UnityPy` y Chrome o Edge. Si el navegador está en otra ruta, indicala con la variable `CHROME`.

## Cómo correrlo

```bash
cd _rea_otros/ingobernable/sim
node fetch.cjs            # descarga el build público en ../client/
pip install UnityPy
python setup.py           # extrae los catálogos y ubica los métodos del motor
node experiments.cjs      # todas las fases, o solo algunas: node experiments.cjs lab ablation
node summary.cjs          # escribe ../results/summary.txt
```

`WORKERS` fija cuántos motores corren en paralelo (3 por defecto) y `SCALE` multiplica la cantidad de partidas. La batería completa lleva unos 25 minutos con 5 motores.

## Archivos

- `sim/host.cjs`: servidor local y grupo de motores.
- `sim/bridge.js`: llamadas a los métodos del motor y lectura del estado.
- `sim/bot.js`: jugador automático. `BASE` es la estrategia "ordenada".
- `sim/lab.js`: pruebas controladas de impulsos y de momento de cada decisión.
- `sim/experiments.cjs`: fases `lab`, `presidents`, `ablation`, `sweeps`, `search`, `components`, `hard` y `longrun`.
- `results/`: tablas CSV y JSON. `summary.txt` las reúne.

En las tablas, `voto_pre` es la intención de voto del mes 38, antes de la campaña, y `voto` el resultado final. Ambos promedian solo las partidas que llegaron a ese punto.

## Límites

`bridge.js` lee posiciones de memoria de la versión 1.3.8+e255fbd. Si el sitio publica otra versión, hay que actualizarlas. El código y los catálogos del juego quedan en `client/`, fuera del repositorio.
