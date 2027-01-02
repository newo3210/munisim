# Half-Earth Socialism: simulador por lotes

Corre el motor real de [Half-Earth Socialism](https://play.half.earth/) (`hes-engine` 1.0.6, juego 1.0.20) sin navegador. El ciclo de turnos y el cálculo de capital político están reimplementados en `sim/src/game.rs`. El análisis está en [`docs/otros/half-earth-socialism.md`](../../docs/otros/half-earth-socialism.md).

## Conseguir el cliente

Desde esta carpeta:

```
git clone --depth 1 --branch v1.0.20 https://github.com/frnsys/half_earth client/src
```

Para comparar el código con la versión publicada, guardá además en `client/` el `index.html` de `https://play.half.earth/` y los archivos `hes-game-*.js` y `hes-game-*_bg.wasm` que enlaza. Solo `verify.py` los necesita.

`client/` no se versiona. Ahí quedan también la compilación (`client/target`) y la copia de Hector para Node (`client/hector-node`).

## Volver a correr

Hacen falta Rust (edición 2024), Node y Python 3. Ejecutá todo desde `sim/`:

```
cd sim
powershell -ExecutionPolicy Bypass -File build.ps1
$h = '..\client\target\release\hessim.exe'

& $h inspect                        # estado inicial e impacto de cada proyecto
& $h check                          # control: quitar textos no altera partidas
& $h run 100                        # batería principal de experimentos
& $h extra 50                       # pruebas complementarias
& $h validate 6                     # comparación con el Hector real (lento)
python verify.py                    # código fuente contra binario publicado
python summarize.py                 # genera ../results/summary.txt
```

En otros sistemas: `CARGO_TARGET_DIR=../client/target cargo build --release`.

Pasos opcionales, que sobrescriben archivos de `sim/`:

```
& $h fit                            # reajusta emulator.json con el Hector real
& $h search 20                      # busca la estrategia fuerte -> best.json
& $h search_nosrm 15 best.json      # variante sin geoingeniería solar
& $h search_free 10 best.json       # variante sin proyectos excluidos
```

`& $h try` corre una prueba rápida de los arquetipos. Cada comando se corta solo a la hora.

## Archivos

- `sim/src/bot.rs` y `sim/src/plans.rs`: jugador automático y estrategias.
- `sim/src/suite.rs` y `sim/src/extra.rs`: experimentos y búsqueda.
- `sim/hector.mjs`: puente para ejecutar el Hector del juego en Node.
- `sim/best*.json`: estrategias encontradas.
- `results/`: resultados en JSON y resumen legible.
