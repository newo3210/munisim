# Dynamic Social Democracy: simulador

Simulador sin navegador que ejecuta el motor Dendry real del juego. El análisis está en [`docs/otros/dynamic-social-democracy.md`](../../docs/otros/dynamic-social-democracy.md).

## Obtener el cliente

Solo hace falta `core.js` (unos 10,8 MB). Va en `client/`, que git ignora.

```powershell
mkdir client
curl.exe -o client/core.js https://originn0.github.io/dynamic_social_democracy/core.js
```

Para leer las fuentes, opcional: `git clone --depth 1 https://github.com/originn0/dynamic_social_democracy client/src`.

## Correr

Requiere Node 24, sin dependencias. Los comandos se ejecutan desde esta carpeta.

```powershell
node sim/check.cjs                  # controles de cordura -> results/check.txt
node sim/run.cjs main               # retoma donde quedó; --fresh empieza de cero
node sim/run.cjs main --n 4 --only best,eco_none --jobs 2
node sim/summarize.cjs              # summary.json, summary.csv, series.csv, resumen.txt
```

Tandas: `search`, `search2`, `search3`, `tiebreak`, `main`, `confirm`, `impulse`. El máximo es de 3 procesos. `main` (964 partidas) tarda unos 8 minutos.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `sim/extract.cjs` | Separa el juego compilado y el motor de `core.js` |
| `sim/engine.cjs` | Carga el motor con una interfaz vacía y permite copiar el estado |
| `sim/metrics.cjs` | Votos, facciones y clasificación del final |
| `sim/bot.cjs` | Jugadores automáticos y parámetros de estrategia |
| `sim/play.cjs` | Juega una partida y registra el resultado |
| `sim/experiments.cjs` | Configuraciones de cada tanda |
| `sim/run.cjs`, `sim/summarize.cjs` | Ejecución en paralelo y resumen |

## Cómo leer los resultados

- `survived`, `strong`, `spdWin`, `own`, `sacked`: porcentaje de partidas.
- `spd`: voto del SPD al final. `peakN`: máximo del NSDAP (más el DNF). `spd32`, `nsdap32`: julio de 1932.
- `d_spd`, `se_spd`, `d_peakN`: diferencia pareada contra la referencia y su error estándar.
- `ownAt`, `endM`, `m`: meses desde enero de 1928 (0). `ownAt` es el primer mes en que se ve aplicado el plan propio.
- `fac`: peso final de izquierda, centro, sindicalistas y reformistas.
