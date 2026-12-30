# Investigación sobre juegos de simulación de gobernanza

Este repositorio reúne una investigación sobre juegos de simulación de gobernanza, basada en las mecánicas del popular juego argentino [MuniSim](https://www.munisim.com.ar/).

La idea central es estudiar cómo funcionan por dentro los juegos de simulación política. Desde la mirada de un *data visualist*, entender sus variables, relaciones y ciclos de retroalimentación puede servir de inspiración para diseñar otras aplicaciones.

## Qué se estudia

MuniSim pone al jugador a cargo de un municipio durante un mandato de 48 meses. La investigación reconstruye las reglas que hay detrás de esa experiencia:

- **Indicadores:** aprobación, control político, caja y fuerza de la oposición, y cómo se combinan para decidir una elección.
- **Memoria del sistema:** cuánto dura el efecto de una decisión y qué variables vuelven con el tiempo a su nivel de fondo.
- **Cadenas de consecuencias:** reclamos que escalan a protestas, promesas, favores y efectos demorados.
- **Actores:** gabinete, Concejo Deliberante, referentes barriales, medios y oposición.
- **Territorio:** cómo la población, el presupuesto y la cantidad de zonas cambian la dificultad de cada municipio.
- **Información visible y oculta:** qué muestra la interfaz y qué queda dentro del motor.

## Documentación

| Documento | Contenido |
| --- | --- |
| [Índice y método](docs/README.md) | Cómo se hizo la investigación y cuáles son sus límites |
| [Mecánicas](docs/mecanicas.md) | Presupuesto, aprobación, eventos, obras y fórmula electoral |
| [Relaciones](docs/relaciones.md) | Gabinete, Concejo, referentes, oposición y origen político |
| [Dificultad de cada municipio](docs/dificultad-municipios.md) | Cálculo de las estrellas y comparación de los 25 distritos |
| [Catálogos](docs/catalogos.md) | Entrevistas, diario, vecinos, campaña y amenazas |
| [Persistencia](docs/persistencia.md) | Dónde y cómo se guarda el estado de una partida |
| [Partida en Hurlingham](docs/partida-hurlingham.md) | Primera partida observada |
| [Partida en Ituzaingó](docs/partida-ituzaingo.md) | Un año completo, con las fórmulas contrastadas en juego |
| [La partida ideal](docs/partida-ideal.md) | Peso de cada decisión, medido en unas 4.000 partidas simuladas |
| [Otros simuladores](docs/otros-simuladores.md) | Juegos comparables y qué aprender de cada uno |

## Cómo se relacionan las variables

```mermaid
flowchart LR
    G[Gabinete] --> A[Aprobación]
    G --> C[Control político]
    O[Obras] --> A
    R[Reclamos] --> A
    R --> C
    R --> P[Oposición]
    F[Referentes] --> A
    F --> P
    C --> K[Concejo]
    K --> B[Caja]
    A --> B
    B --> A
    A --> V[Votos]
    C --> V
    B --> V
    P --> V
```

## Ideas para otras aplicaciones

- **Mostrar causas.** Explicar al cierre de cada período qué movió cada indicador ayuda a entender un sistema complejo.
- **Separar lo pasajero de lo estructural.** Distinguir un pico momentáneo del nivel de fondo cambia la lectura de una serie.
- **Hacer visible el riesgo.** Los avisos previos a un umbral crítico dan tiempo para corregir.
- **Comparar escenarios.** Simular la misma situación cambiando una sola variable permite medir su peso real.
- **Resumir sin perder precisión.** Las flechas y los semáforos agilizan la lectura, y conviene dejar acceso al detalle.

## Estructura

```
docs/                    Documentación de la investigación
_rea_munisim/            Scripts de extracción
_rea_munisim/extract/    Catálogos extraídos y estados de partidas
_rea_munisim/sim/        Simulador por lotes y resultados
```

### Simulaciones

`_rea_munisim/sim/` contiene un jugador automático que ejecuta el motor del juego fuera del navegador. Cada estrategia cambia una sola decisión y se compara contra una base con las mismas semillas de azar.

- `bot.cjs` y `valuer.cjs`: el jugador automático y la conversión de cada efecto a votos.
- `final.cjs`, `best.cjs` y `best2.cjs`: estrategias probadas.
- `final.json`, `best.json` y `best2.json`: resultado de cada partida. Los `.txt` del mismo nombre traen el resumen.

En los resultados, `raw` es el porcentaje de votos sin el tope de 15 a 85, y `parts` lo desglosa en aprobación (`ap`), control (`ct`), caja, oposición (`op`), promesas (`prom`), debate (`deb`) y amenaza (`am`).

Para volver a correr las simulaciones hacen falta los archivos `jugar-C4kqwak3.js` y `municipios-DadzXt31.js` del cliente 0.1.109 en `_rea_munisim/v0109/`. El código original del juego no se incluye en este repositorio.

```bash
cd _rea_munisim/sim
node build.cjs
node run.cjs best2.cjs 22 salida 101
```

## Nota

Investigación independiente, sin relación con los autores de MuniSim. El juego, sus textos y sus datos pertenecen a sus creadores. Las cifras describen el modelo del juego en sus versiones beta de diciembre de 2026 y no representan a ningún gobierno real.
