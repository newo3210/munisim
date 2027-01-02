# Simuladores de políticas públicas con datos reales

Relevamiento de diciembre de 2026 de herramientas que estiman el efecto de una decisión pública sobre datos observados. Surge de una limitación de los [juegos analizados](otros-simuladores.md): sus reglas están ajustadas para que la partida funcione, así que sus resultados no sirven para evaluar una política real.

## Qué cambia respecto de un juego

| | Juego de gobierno | Simulador de políticas |
| --- | --- | --- |
| Alcance | Un país o una ciudad completos | Un área: impuestos, transporte, energía |
| Origen de las reglas | Diseño del autor | Leyes vigentes, datos medidos y estimaciones publicadas |
| Validación | Que sea jugable | Reproducir cifras oficiales o históricas |
| Resultado | Ganar o perder | Costo, quién gana y quién pierde, efectos medibles |
| Política | Negociación, facciones y opinión pública | Casi siempre queda afuera |

[En-ROADS](otros/en-roads.md) queda en el medio. Está calibrado con datos históricos, pero solo trabaja a escala global.

## Impuestos, transferencias y pobreza

La técnica habitual es la microsimulación: se aplican las reglas vigentes y las de una reforma a cada hogar de una encuesta representativa, y se comparan los resultados.

| Herramienta | Cobertura | Qué permite | Acceso |
| --- | --- | --- | --- |
| [PolicyEngine](https://www.policyengine.org/us/model) | Estados Unidos y Reino Unido | Costo fiscal e impacto por nivel de ingreso de una reforma. Incluye respuestas de comportamiento | Web y [paquete de Python](https://github.com/PolicyEngine/policyengine.py), AGPL-3.0. Los datos poblacionales del Reino Unido piden acceso |
| [OpenFisca](https://github.com/openfisca/openfisca-core) | Francia y otros países | Escribir leyes como código, separar parámetros de fórmulas y probar reformas | Libre, AGPL-3.0, con API web |
| [LexImpact](https://socio-fiscal.leximpact.an.fr/accueil) | Francia | Simulador de la Asamblea Nacional sobre OpenFisca. Muestra el efecto en hogares tipo y en el presupuesto | Código libre. El cálculo presupuestario tiene acceso parcial |
| [EUROMOD](https://web.jrc.ec.europa.eu/policy-model-inventory/explore/models/model-euromod/quality-transparency/) | Unión Europea | Modelo de referencia, validado contra estadísticas oficiales | Código abierto. Los microdatos requieren un proyecto aprobado |
| [SOUTHMOD](https://www.wider.unu.edu/about/accessing-southmod-models) | Bolivia, Colombia, Ecuador, Perú y otros diez casos | Modelos sobre EUROMOD para países en desarrollo | Gratis para investigación no comercial, con solicitud previa. Para Bolivia y Perú los datos de entrada hay que prepararlos aparte |
| [Tax-Simulator](https://github.com/Budget-Lab-Yale/Tax-Simulator/) | Estados Unidos | Recaudación y distribución de reformas impositivas, con o sin respuesta de los contribuyentes | Código en GitHub (Yale Budget Lab) |

### Para Argentina

- **[eph](https://github.com/ropensci/eph)** es un paquete de R que descarga la Encuesta Permanente de Hogares del INDEC y [calcula pobreza e indigencia](https://docs.ropensci.org/eph/articles/estimacion_pobreza.html). Las reformas hay que programarlas aparte. Sirve como base para estimar el costo y el efecto de una transferencia.
- **[MISSAR](https://github.com/leonardo-calcagno/MISSAR)** proyecta la sostenibilidad y el efecto redistributivo del sistema previsional. Nació como tesis doctoral y su código, publicado en 2019, es libre.
- **LATINMOD-Argentina** figura en el [listado de modelos basados en EUROMOD](https://www.microsimulation.ac.uk/euromod/models/). No se encontró una descarga pública.
- **[openfisca-ar](https://github.com/paulrm/openfisca-ar)** y [openfisca-argentina](https://github.com/ramons03/openfisca-argentina) describen reglas de ejemplo heredadas de la plantilla de OpenFisca, como un impuesto plano. Todavía no representan la legislación argentina.

## Presupuesto y macroeconomía

| Herramienta | Cobertura | Qué permite | Límite |
| --- | --- | --- | --- |
| [Elige tu propio presupuesto](https://bondterminal.com/elige-tu-presupuesto) | Argentina, noviembre de 2025 a octubre de 2026 | Mover cada rubro de ingresos y gastos y ver el saldo fiscal. Descarga de datos en CSV y versión sin conexión | Suma los cambios sin estimar reacciones de la economía |
| [FINARG LAB](https://finarg.ar/lab) | Argentina | Parte de datos observados y simula 20 trimestres de tasas, régimen cambiario, política fiscal y refinanciamiento | Se presenta como educativo e independiente de los modelos oficiales |
| [Small Macro Model](https://interactives.budgetlab.yale.edu/tools/blsmm/) | Estados Unidos, a 10 años | Nueve ecuaciones que conectan actividad, desempleo, inflación, tasas y deuda. [Código MIT](https://github.com/Budget-Lab-Yale/Budget-Lab-Small-Macro-Model) en R y JavaScript | [Sus autores](https://budgetlab.yale.edu/research/budget-lab-small-macro-model-blsmm) lo describen como preliminar e ilustrativo |

Como fuentes de datos argentinos sirven [Presupuesto Abierto](https://www.presupuestoabierto.gob.ar/sici/datos-abiertos), el [Monitor Presupuestario de ACIJ](https://monitorpresupuestario.acij.org.ar/comousar.html), con series desde 1995, y los [monitores de la Oficina de Presupuesto del Congreso](https://opc.gob.ar/monitores-fiscales/).

## Decisiones colectivas y elecciones

| Herramienta | Qué permite | Límite |
| --- | --- | --- |
| [Pabulib](https://pabulib.org/) y [Pabutools](https://comsoc-community.github.io/pabutools/reference/rules/index.html) | Recalcular votaciones reales de presupuesto participativo con otra regla de reparto u otro monto | Supone que la gente votaría igual con la regla nueva |
| [Equal Shares](https://equalshares.net/tools/compute/) | Calcula en el navegador un reparto proporcional de obras | Solo votos de aprobación |
| [cuantasbancas](https://github.com/rusosnith/cuantasbancas) | Reparto D'Hondt de la Legislatura porteña de 2025, con umbral y total de bancas editables | Acotado a esa elección |
| [polAr](https://github.com/electorArg/polAr/) | Datos electorales argentinos y cálculo de bancas nacionales en R | Archivado, sin mantenimiento |

## Energía y clima

| Herramienta | Qué permite | Límite |
| --- | --- | --- |
| [Energy Policy Simulator](https://docs.energypolicy.solutions/) | Emisiones, empleo, PBI, costos por actor y efectos en salud de paquetes de políticas. Los datos de entrada están en archivos aparte y citan su fuente | Para corridas por lotes hay que descargarlo. En la región se encontraron [México](https://docs.energypolicy.solutions/models/mexico) (2022) y [Brasil](https://docs.energypolicy.solutions/models/brazil) (2021), y ninguna versión argentina |
| [GCAM](https://github.com/JGCRI/gcam-core) | Modelo global de energía, agua, tierra y clima. Se usó en 2022 para [escenarios argentinos](https://www.energy.gov/sites/default/files/2024-10/NZW08%20Preliminary%20Analysis%20of%20Decarbonization%20Pathways%20for%20Five%20Countries%20The%20Net%20Zero%20World%20Initiative%20Report%20Series.pdf) | Herramienta de investigación, exigente de operar |

## Ciudad y transporte

| Herramienta | Qué permite | Límite |
| --- | --- | --- |
| [A/B Street](https://a-b-street.github.io/docs/software/abstreet.html) | Cambiar carriles, semáforos y velocidades sobre mapas de OpenStreetMap | Simplifica el tránsito y necesita datos externos de viajes |
| [MATSim](https://www.matsim.org/) | Simula los viajes diarios de cada persona en una ciudad entera | Preparar un caso lleva mucho trabajo |
| [SUMO](https://eclipse.dev/sumo/) | Tránsito detallado por calle y cruce | Pensado para usuarios avanzados |
| [UrbanSim](https://cloud.urbansim.com/docs/general/documentation/urbansim.html) | Proyecta a 10–40 años dónde se construye y dónde se ubican hogares y empresas | Requiere muchos datos locales |

## Qué se puede reutilizar de los juegos

- **Comparar contra una base.** Cada escenario se lee como diferencia respecto de no cambiar nada.
- **Mover una medida por vez** y después probar combinaciones, porque los efectos se superponen.
- **Medir el costo de demorar** una decisión.
- **Mostrar la incertidumbre.** En En-ROADS, un solo supuesto movía el resultado más que cualquier medida.
- **Explicar causas** y marcar umbrales sobre las series.

La búsqueda de una "mejor estrategia" se traslada con cuidado. En una política real hay varios objetivos en tensión, y conviene mostrar el intercambio entre ellos, por ejemplo costo fiscal frente a reducción de la pobreza.

## Ideas de visualización tomadas de estas herramientas

- **Rango histórico junto a cada control.** Elige tu propio presupuesto muestra el mínimo y el máximo de cada rubro, lo que da escala a la propuesta.
- **Corte visible entre lo observado y lo simulado**, como hace FINARG LAB.
- **Un hogar concreto y el total del país** en la misma herramienta, como en LexImpact y PolicyEngine.
- **Aporte y costo por unidad de cada medida** dentro de un paquete, como en Energy Policy Simulator.
- **Una sección explícita de "qué queda afuera"**, como la de Elige tu propio presupuesto.

## Por dónde seguir

1. **Transferencias y pobreza con la EPH.** Datos públicos argentinos, validación directa contra la tasa oficial y resultados por región y nivel de ingreso. La encuesta cubre los principales aglomerados urbanos, y un primer cálculo sería estático.
2. **Presupuesto participativo con Pabulib.** Es el más rápido de armar y el más cercano a la escala municipal. En la parte del catálogo revisada no aparecieron casos latinoamericanos.
3. **Small Macro Model.** Sirve para estudiar cómo se construye un modelo macroeconómico chico y documentado antes de pensar uno argentino.

## Alcance

Relevamiento hecho a partir de la documentación pública de cada proyecto. Ninguna de estas herramientas se ejecutó. La lista no es exhaustiva, y que no se haya encontrado un modelo argentino abierto en algún área no prueba que no exista.
