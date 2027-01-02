# Half-Earth Socialism: planificar el planeta contra el reloj

[Half-Earth Socialism](https://play.half.earth/) es un juego de planificación mundial diseñado y programado por Francis Tseng y Son La Pham. Dirigís Gosplant, un gobierno global que acaba de llegar al poder en 2022. Cada cinco años decidís cómo se producen la energía y los alimentos, aprobás políticas y financiás obras e investigaciones. Para ganar tenés que llevar las emisiones a cero, bajar la presión sobre la biodiversidad y enfriar el planeta antes de morir de viejo.

Este análisis corresponde a la versión **1.0.20** del juego y a la 1.0.6 de su motor, ambas de código abierto. Se apoya en **20.262 partidas simuladas con el motor real**. El ciclo de turnos y el cálculo del capital político, que viven en la interfaz, se reescribieron para correr sin pantalla.

**Cómo leer las fuentes.** Las fórmulas, los umbrales y los efectos de cada proyecto salen del código y de los datos del juego. Lo medido en partidas se presenta como resultado de simulación. Las interpretaciones propias están marcadas como inferencia. Los nombres de proyectos, facciones y eventos quedan en inglés, como en el juego.

## En una página

- **Sin hacer nada caés hacia 2035.** En 100 partidas pasivas, 92 terminaron en un golpe y 8 en un levantamiento popular. El primer informe, en 2025, ya te quita 11 puntos de capital político.
- **El capital político se gana recortando emisiones.** Cada gigatonelada anual menos vale 10 puntos y cada una más cuesta 10. En la mejor estrategia, ese rubro aportó 532 de los 1.019 puntos cobrados.
- **La comida decide la biodiversidad.** La ganadería y los cultivos industriales explican 89,5 de los 90,2 puntos iniciales de extinción. Un mandato vegano inmediato resta 37,3.
- **Enfriar el planeta lleva décadas.** Si todas las emisiones cayeran a cero en 2022, el modelo climático llegaría a 1 °C recién en 2058. Sin geoingeniería solar, la mejor estrategia gana el 97 % de las veces, con mediana en 2080.
- **La geoingeniería solar adelanta la victoria 40 años.** Con ella, la mejor estrategia gana 100 de 100 partidas y la mediana es 2040, aunque el clima de fondo sigue en 1,58 °C.
- **Ninguna receta de un solo tema funciona.** Decrecimiento, dieta vegana, geoingeniería, tecnología nuclear y conservación, cada una por separado, ganaron entre 0 % y 3 %. Las pocas victorias coincidieron con escasez y una erupción volcánica.
- **Muchos efectos anunciados no actúan.** 32 proyectos y 29 eventos declaran un cambio directo en la extinción que el motor guarda y nunca aplica. Otros 11 proyectos prometen mover la demanda de energía sin efecto.
- **Esperar un ciclo sale caro.** Arrancar en 2025 en vez de 2022 baja la victoria del 100 % al 90 % y la atrasa 15 años. Arrancar en 2030 la deja en 36 %.
- **El colapso productivo parece un éxito ambiental.** Si falta un 3 % de tierra, la producción eléctrica cae al 45 %. Lo que no se produce no emite ni extingue, y el juego te paga por esa baja.

## Cómo funciona

### Calendario, victoria y derrota

Empezás en 2022 con 100 puntos de capital político (CP), 1,1 °C de calentamiento, ánimo 30 y el 10 % de la tierra protegida. Los ciclos de planificación cierran en años múltiplos de 5, así que el primero dura tres años. En pantalla, cada año pasa en 2,5 segundos.

| Resultado | Condición al cerrar un ciclo |
| --- | --- |
| Victoria | Emisiones ≤ 0 Gt, extinción ≤ 20 y temperatura ≤ 1 °C, las tres a la vez |
| Rescate | CP ≤ 0 por primera vez: el saldo vuelve a 50 |
| Golpe | CP ≤ 0 después de haber usado el rescate |
| Levantamiento | Ánimo ≤ 0 |
| Asesinato | Con The Authoritarian como aliado no hay levantamiento. Con ánimo ≤ 0 hay 50 % de chance de un intento frustrado, y en el ciclo siguiente te asesinan |
| Vejez | Tu personaje muere en 2082 y la partida termina en el informe de 2085 |

La victoria se evalúa antes que la derrota. No hay elecciones ni puntaje final. La pantalla de cierre muestra hasta 11 insignias (extinción ≤ 15 o ≥ 60, al menos la mitad de la electricidad nuclear o renovable, dieta vegana o carnívora, electrificación, uso de fósiles, secesión, tres proyectos espaciales, contacto extraterrestre) y una imagen elegida según la facción con la que tenés mejor relación.

### Capital político

El CP es la única moneda. Cada informe de fin de ciclo suma estos rubros:

| Rubro | Cálculo |
| --- | --- |
| Emisiones | 5 CP por cada media Gt/año que bajan en el ciclo, y −5 por cada media que suben |
| Temperatura | 2 CP por cada 0,1 °C que baja y −2 por cada 0,1 que sube. Se multiplica por 2 desde 1,5 °C y por 4 desde 2,5 °C |
| Ánimo | 0 por debajo de 11,25; luego 5, 10, 20 y 30 al cruzar 11,25, 18,75, 26,25 y 33,75 |
| Extinción, nivel | +20, +10, 0, −5, −5 y −10 en tramos de 25 puntos centrados en 0, 25, 50, 75, 100 y 125 |
| Extinción, cambio | +2 CP por cada punto que baja. Las subas no se cobran |
| Proyectos | +5 CP por cada proyecto terminado |
| Pedidos | Entre 5 y 100 CP por cumplir encargos que dejan algunos eventos |
| Luna de miel | +15 CP solo en el primer informe ("Post-Revolution Optimism") |

Pasar de 51,6 Gt a cero vale unos 516 CP en total. Como se premia el cambio, un mundo que ya emite poco deja de generar ingresos por ese lado.

### Ánimo

El ánimo (*contentedness*) tiene tres partes:

```
ánimo = base global + promedio simple de las 20 regiones − penalidad por escasez
```

- **Base global.** Arranca en 20. Los efectos de proyectos y eventos se acumulan para siempre.
- **Regiones.** Arrancan en 10 y recuperan 0,1 por año hasta ese techo. Con The Fanonist aliado, las de ingreso bajo y medio bajo recuperan 0,3; con The Consumerist, las de ingreso medio alto y alto.
- **Temperatura.** Cada año, `(T anterior − T actual) × 6 × T²` se suma a la base global, y el 40 % de ese valor a cada región. A 2 °C, subir 0,1 °C cuesta 2,4 puntos de base.
- **Escasez.** `60 × (1 − promedio de la demanda cubierta en los cuatro sectores)`. Desaparece cuando vuelve el abastecimiento. Un sector totalmente cortado resta 15.

El mandato vegano resta 3,35 al promedio regional. El vegetariano resta 1,8 regional y 1 global.

### Proyectos

Hay 123 proyectos: 44 políticas, 52 iniciativas y 27 investigaciones. 64 empiezan bloqueados y se habilitan con otros proyectos.

- **Políticas.** Se pagan de una vez y entran en vigor un año antes de la siguiente sesión. Algunas tienen costo variable: en 2022, Degrowth in Developed Regions cuesta 117 CP, Vegan Mandate 58 y Vegetarian Mandate 29.
- **Iniciativas e investigaciones.** Se financian con 1 a 12 puntos de 3 CP cada uno. Duran `redondeo(costo / puntos^(1/2,75))` años. Una obra de 20 años baja a 13 con 3 puntos, a 10 con 6 y a 8 con 12.
- **Mejoras.** Algunos proyectos admiten niveles extra, uno por ciclo. En iniciativas se aplican al cierre del ciclo.
- **Mayoría.** Si un proyecto tiene más facciones en contra que a favor, necesitás una coalición con el 50 % de las bancas. Al empezar les pasa a 12 proyectos. Los opositores que se vuelven aliados dejan de contar.

Efecto inmediato de algunos proyectos aplicados en 2022, medido con el motor:

| Proyecto | Emisiones (Gt/año) | Extinción |
| --- | --- | --- |
| Co-Generation | −10,3 | −0,1 |
| Expand Recycling | −4,6 | −0,4 |
| Vegan Mandate | −5,0 | −37,3 |
| Vegetarian Mandate | −4,2 | −31,1 |
| Direct Air Capture | +1,2 | +0,2 |
| Mass Electrification | +16,7 | +1,6 |
| Factory Farming Reform | +1,4 | +12,3 |

La captura directa de aire (DAC) y la electrificación empeoran las emisiones mientras la red eléctrica siga siendo fósil.

### Energía y alimentos

Hay cuatro sectores: combustibles, electricidad, calorías vegetales y calorías animales. Cada uno se reparte en 20 fichas de 5 % entre 29 procesos de producción, 9 de ellos bloqueados al inicio. Mover fichas es gratis. Podés mover hasta 5 por sector y por ciclo, y el cambio rige desde el cierre del ciclo. Reemplazar una matriz entera lleva cuatro ciclos.

En 2022 el mundo emite 51,6 Gt de CO₂ equivalente por año: 29,3 de combustibles, 14,9 de electricidad, 5,4 de ganadería y 1,9 de cultivos. Consume 88,5 PWh de combustibles y 26 PWh de electricidad.

| Electricidad | Matriz 2022 | g CO₂e/kWh |
| --- | --- | --- |
| Carbón | 35 % | 1.042 |
| Gas natural | 25 % | 557 |
| Hidroeléctrica | 15 % | 9 |
| Nuclear | 10 % | 115 |
| Solar fotovoltaica | 5 % | 50 |
| Eólica terrestre | 5 % | 34 |
| Petróleo | 5 % | 1.027 |

El promedio de la red ronda los 570 g/kWh. Entre los combustibles, el petróleo (55 % de la matriz) emite 269 g/kWh, el gas 297, el carbón 426 y los biocombustibles 541. El hidrógeno verde no emite directamente, pero cubrir todo el combustible con él exigiría 123 PWh de electricidad. Las reservas iniciales de petróleo alcanzan para 54 años al ritmo de 2022.

Para los alimentos, la tabla muestra qué pasaría si cada proceso cubriera el 100 % de la demanda de su sector en 2022.

| Proceso | Matriz 2022 | Tope | Gt/año | Extinción | Tierra | Electricidad |
| --- | --- | --- | --- | --- | --- | --- |
| Ganadería industrial | 100 % | — | 5,4 | 49,2 | 34,6 % | 0,4 PWh |
| Ganadería orgánica | 0 % | — | 8,2 | 91,4 | 86,6 % | 0,6 PWh |
| Carne cultivada | 0 % | — | 0,7 | 0,9 | 0,9 % | 292 PWh |
| Cultivo industrial | 70 % | — | 2,3 | 57,5 | 12,0 % | 0,2 PWh |
| Cultivo orgánico | 0 % | — | 2,2 | 29,5 | 18,1 % | 0,4 PWh |
| Pequeños productores | 30 % | 45 % | 1,2 | −12,9 | 9,9 % | 0,2 PWh |
| Granjas verticales | 0 % | 15 % | 0,3 | 0,5 | 0,5 % | 684 PWh |

Tres cambios de régimen reordenan la demanda:

- **Vegan Mandate** pasa el 90 % de las calorías animales a vegetales. **Vegetarian Mandate** pasa el 75 %.
- **Mass Electrification** convierte el 80 % del combustible industrial en electricidad, uno a uno. Dura 44 años con un punto. Figura como obra gradual, pero el cambio de régimen se activa entero en el primer año de obra.
- **Reconcile Town and Country** amplía en un tercio el tope de los pequeños productores y sube 10 % el rinde de los alimentos.

### Demanda y desarrollo

La demanda de energía sale de nueve industrias y crece con el consumo material. Una persona de una región rica consume 11,5 veces lo que una de una región pobre. Las calorías animales por persona varían 5,1 veces entre esos extremos.

Cada región tarda 40 años en subir un nivel de ingreso y su consumo avanza de forma gradual. El crecimiento poblacional en 2022 es de 2,46 %, 1,54 %, 0,69 % y 0,49 % anual, de menor a mayor ingreso.

**Degrowth in Developed Regions** congela a las regiones de ingreso medio alto y deja avanzar a las más pobres. Las ricas pasan formalmente a medio alto, pero quedan con un avance de 1,025, que equivale a conservar el consumo alto. Por eso su efecto principal es frenar a las que venían subiendo.

### Tierra y extinción

```
extinción = T² + (subida del mar en metros)²
          + Σ por proceso: (presión biológica / 3e16 + tierra / tierra total) × 100 × producción
```

En 2022 vale 90,2. La ganadería aporta 49,2, el cultivo industrial 40,3, los pequeños productores restan 3,9 y el clima suma 1,2. La producción usa el 49 % de la tierra y el 47 % del agua.

La tierra protegida no entra en la fórmula. Solo reduce la tierra disponible para producir. **Remediate and Protect Ecosystems** protege entre 10 % y 25 % y absorbe entre 2 y 5 Gt/año. **Expand Nature Preserves** protege 30 % sin otro efecto directo.

Los sectores se turnan para tomar recursos en orden fijo: combustible, electricidad, vegetales y animales. En cada turno un proceso produce todo lo que puede, y los que quedan últimos absorben el faltante. La energía disponible para producir es la que se generó el año anterior. Esa combinación produce cortes bruscos, medidos más abajo.

### El clima: cómo se conecta Hector

Hector es un modelo climático científico simplificado que el juego ejecuta en el navegador.

1. Hector arranca con emisiones históricas desde 1765 y una sensibilidad climática de 3 °C.
2. Cada año el juego le entrega solo tres gases: CO₂, metano y óxido nitroso. El resto queda fijo en valores del escenario RCP 2.6. Si el total supera 200 Gt en valor absoluto, se escala a ese tope.
3. Hector devuelve la temperatura global (`tgav`).
4. La temperatura del juego es `tgav + modificador`. La geoingeniería, los volcanes y algunos eventos actúan sobre el modificador.
5. El mar sube `0,0025 × T^1,5` metros por año.

Para el marcador, el juego suma `CO₂ + 36 × metano + 298 × óxido nitroso`. La victoria, el ánimo, la extinción y los eventos usan la temperatura con modificador. El clima de cada región usa la salida cruda de Hector.

### Geoingeniería y captura

| Herramienta | Efecto | Costo y condiciones |
| --- | --- | --- |
| Cloud Brightening | −0,25 °C durante unos 50 años. Habilita SRM | Obra de 10 años |
| Solar Radiation Management (SRM) | −0,5 °C en el nivel base y hasta −4 °C con mejoras | Requiere mayoría. −10 % de rinde solar. Cada mejora cuesta 5 CP. Varias restan ánimo y, desde −2 °C, bajan el rinde agrícola |
| Direct Air Capture | −1,5 Gt/año y +4,7 PWh por nivel, hasta −32,5 Gt | 5 CP por mejora, una por ciclo |

SRM abre una cadena de eventos adversos. El debilitamiento del monzón (5 % anual) provoca, seis años después, que derriben la flota y se pierda todo el enfriamiento.

### Eventos

El catálogo tiene 238 eventos: 148 ocurren mientras corren los años, 22 son desastres sobre el mapa y el resto acompaña sesiones, informes y finales. 75 empiezan desactivados y 35 arcos narrativos los agrupan.

Cada evento tiene una lista de condiciones y usa la primera que se cumple. Las probabilidades por tirada son 0,05 %, 0,5 %, 5 %, 25 %, 50 % y 100 %. Los eventos narrativos ocurren una sola vez y la mayoría espera a 2026.

| Evento | Disparador | Efecto |
| --- | --- | --- |
| Volcanic Eruption | 0,5 % anual desde 2026 | −1 °C permanente |
| Blue Ocean Event | 0,05 % anual por encima de 1,5 °C; 50 % por encima de 2 °C | +0,2 °C |
| Cinco puntos de no retorno | Desde 2 °C (el metano ártico, con 0,05 % desde 1,5 °C) | +24,5 Gt/año entre todos; 10 vienen del Amazonas |
| Thwaites Glacier Collapses | 25 % anual desde 2 °C | +0,65 m de mar |
| Day Zero | Estrés hídrico ≥ 95 % | −20 % de rinde vegetal y −60 % animal |
| Unrest | Ánimo regional ≤ 4 | Protesta, disturbios, revuelta y secesión (−100 CP) |
| The Realm of Freedom | Desde 2060, con automatización o menos trabajo, ánimo ≥ 20 y T ≤ 2 °C | +20 de ánimo |

### Reglas que no hacen lo que dicen

Estas diferencias salen de leer el código. Las dos primeras y la de los autos eléctricos también se comprobaron con el motor.

- **Extinción declarada.** 32 proyectos y 29 eventos suman o restan extinción de forma directa. El motor guarda ese valor y no lo usa. La interfaz sí lo muestra. Afecta, por ejemplo, a Ban Outdoor Cats y a las penalidades ecológicas de SRM.
- **Demanda de energía.** 11 proyectos modifican un porcentaje de demanda de combustible o electricidad que el cálculo ignora. Entre ellos están Energy Quotas, Energy Conservation Campaign y Luxury for All.
- **Desastres.** El juego aplica `−redondeo(intensidad × 0,1)` a la habitabilidad. Solo Famine llega a 1, y por el doble signo negativo **suma** un punto.
- **Modificadores invertidos.** La escasez de metales promete obras 20 % más lentas y las abarata 20 %. Advances in Ecosystem Modelling promete 10 % menos de tiempo y lo aumenta 10 %.
- **Autos eléctricos.** Mientras Electrify Road Vehicles está en obra, la demanda eléctrica crece de más. Con un punto llega a 156 PWh y 131 Gt en 2041, y cae a 52 PWh al terminar.
- **Desertification.** Su primera condición se cumple siempre, así que las demás, incluidas las que deberían bloquearla, nunca se evalúan.
- **Mejoras impagas.** La función que cobra una mejora la aplica igual si no te alcanza el CP. No se comprobó en pantalla. Permitirlo en la simulación no cambió los resultados.

## Mapa de variables

```mermaid
flowchart LR
    POB["Población"] --> DEM["Demanda de energía y alimentos"]
    DEV["Desarrollo regional"] --> DEM
    DIETA["Dieta y electrificación"] --> DEM
    DEM --> PROD["Producción"]
    MIX["Matriz de cada sector"] --> PROD
    PROD --> GEI["Emisiones"]
    PROD --> TIERRA["Tierra usada"]
    PROT["Tierra protegida"] -->|limita| PROD
    SUM["Sumideros y captura"] -->|restan| GEI
    GEI --> HECTOR["Hector"]
    HECTOR --> T["Temperatura"]
    GEO["Geoingeniería solar y volcanes"] --> T
    T --> MAR["Nivel del mar"]
    T --> EV["Eventos climáticos"]
    EV -->|puntos de no retorno| GEI
    EV --> ANIMO["Ánimo"]
    PROD --> EXT["Extinción"]
    TIERRA --> EXT
    T --> EXT
    MAR --> EXT
    PROD -->|si no alcanza| ESC["Escasez"]
    ESC --> ANIMO
    T -->|cambio anual| ANIMO
    GEI -->|cambio por ciclo| CP["Capital político"]
    T --> CP
    EXT --> CP
    ANIMO --> CP
    CP --> PROY["Proyectos"]
    PROY --> DIETA
    PROY --> SUM
    PROY --> GEO
    PROY --> PROT
    PROY --> FAC["Facciones"]
    FAC -->|descuentos y mayoría| PROY
    HECTOR --> HAB["Habitabilidad regional"]
```

## Memoria, demoras y retroalimentaciones

### Demoras

- Una política aprobada en 2025 entra en vigor al final del ciclo, un año antes de la sesión de 2030.
- Un cambio de matriz decidido en 2025 se aplica en 2030. Las emisiones se actualizan en ese informe; la extinción, la escasez y los modificadores de temperatura, un año después.
- Las obras tardan años y acelerarlas rinde cada vez menos.
- La cadena de electrificación exige tres proyectos seguidos: High-Density Batteries, Continental Smart Grid y Mass Electrification.
- Algunos eventos quedan agendados: Cloud Brightening se revierte 10 ciclos después y la flota de SRM cae 6 años después del aviso.

### La inercia del clima

Trayectorias fijas corridas con el Hector real. La primera respuesta ya es 1,36 °C, contra el 1,1 °C que muestra el juego al empezar.

| Trayectoria desde 2022 | Pico | 2050 | 2085 | Llega a 1 °C |
| --- | --- | --- | --- | --- |
| Emisiones constantes | 2,56 | 1,96 | 2,56 | — |
| Emisiones ×1,5 | 3,28 | 2,34 | 3,28 | — |
| Cero inmediato, los tres gases | 1,36 | 1,07 | 0,84 | 2058 |
| Cero inmediato, solo CO₂ | 1,46 | 1,45 | 1,43 | — |
| Cero inmediato, solo metano | 2,11 | 1,64 | 2,11 | — |
| Baja lineal a cero en 10 años | 1,46 | 1,21 | 0,95 | 2076 |
| Baja lineal en 20 años | 1,54 | 1,39 | 1,07 | — |
| Baja en 20 años y luego −10 Gt/año | 1,54 | 1,35 | 0,83 | 2072 |
| Baja en 20 años y luego −20 Gt/año | 1,54 | 1,32 | 0,58 | 2064 |
| Baja en 30 años y luego −20 Gt/año | 1,61 | 1,56 | 0,83 | 2077 |
| Baja en 40 años y luego −20 Gt/año | 1,67 | 1,67 | 1,09 | — |

El metano pesa mucho en este modelo. Sin recortarlo, la temperatura se estanca cerca de 1,43 °C.

### Qué recuerda el sistema

Impulsos aplicados en 2030 sobre el mundo pasivo y sin eventos. Los valores son diferencias contra ese mismo mundo.

| Impulso | En 2035 | Después |
| --- | --- | --- |
| −10 de ánimo global | −10 | −10 para siempre |
| +0,5 °C durante 5 años | −20,8 de ánimo | −8,1 para siempre |
| −0,5 °C durante 5 años | +6,7 de ánimo | −6,1 para siempre |
| +20 Gt/año durante 5 años | +0,02 °C | +0,06 °C en 2045 y +0,04 °C en 2085 |
| −20 % de rinde durante 5 años | +10,5 de extinción | Vuelve a cero |

Los dos impulsos de temperatura dejan saldo negativo porque el golpe se calcula con la temperatura más alta del salto. Inferencia: una geoingeniería que se apaga de golpe castiga el ánimo aunque el clima vuelva al mismo punto.

El golpe regional del mandato vegano tarda unos 40 años en curarse si el clima se queda quieto. En un mundo que se calienta no se recupera.

La extinción no tiene memoria: depende solo de lo que se produce ese año. El nivel del mar y las reservas fósiles, en cambio, se acumulan.

### Retroalimentaciones

- **Éxito que financia éxito.** Recortar emisiones da CP, que paga más recortes.
- **Calor que genera calor.** Desde 2 °C, cinco eventos agregan hasta 24,5 Gt/año.
- **Malestar que frena la transición.** Con ánimo ≤ 15 puede aparecer NIMBYs, que resta 10 % de rinde a la solar y la eólica.
- **Desarrollo y población.** Las regiones que se enriquecen consumen más por persona y crecen menos.
- **Apagón en cadena.** La producción de este año depende de la energía del anterior.

## Actores y territorio

### Facciones

El parlamento tiene nueve facciones activas y una décima bloqueada, The Posadist. Todas empiezan con relación 3 y el mismo peso. Cada proyecto terminado suma 0,5 con quienes lo apoyan y resta 0,5 con quienes se oponen. Llevar un proceso al 25 % de su sector o eliminarlo también mueve la relación. Con 5 o más son aliadas; con 1 o menos, enemigas.

| Facción | Apoya / se opone | Beneficio de la alianza |
| --- | --- | --- |
| The Environmentalist | 49 / 11 | Hempcrete gratis; obras de protección a mitad de costo |
| The Accelerationist | 28 / 15 | Investigación 1 CP más barata por punto |
| The Utopian | 24 / 20 | +8 de ánimo; obras de límites, protección y restauración 25 % más baratas |
| The Authoritarian | 18 / 6 | Habilita Psyop y evita el levantamiento |
| The Fanonist | 17 / 15 | Habilita el decrecimiento a mitad de costo; recupera más rápido el ánimo de regiones pobres |
| The Consumerist | 16 / 33 | +50 CP; recupera más rápido el ánimo de regiones ricas |
| The Animal Liberationist | 14 / 3 | Obras de alimentos a mitad de costo |
| The Ecofeminist | 11 / 4 | +10 de ánimo; obras de alimentos, agricultura y protección 25 % más baratas |
| The Malthusian | 10 / 10 | −1 % de crecimiento poblacional; obras de población a mitad de costo |

En el tutorial elegís un aliado inicial entre The Utopian, The Authoritarian y The Accelerationist. Las bancas se mueven un poco según cómo cambió el ánimo en el ciclo. En una partida larga de la mejor estrategia quedaron entre 10,4 % y 11,7 % por facción. Lo que define la mayoría es cuántos aliados tenés: cinco de nueve.

### Regiones

Hay 20 regiones: 3 de ingreso bajo, 6 medio bajo, 6 medio alto y 5 alto. Sin intervención, en 2080 hay 12 ricas. Con decrecimiento desde 2022 hay 18 de ingreso medio alto y ninguna rica.

La producción es un único pozo mundial. Las regiones aportan demanda, ánimo y habitabilidad.

```
habitabilidad = base (10) − 10 × máx(0, temperatura máxima local − 35)²
```

Con 2,4 °C de calentamiento global, el norte y el centro de África llegan a habitabilidad cero. Asia occidental llega con 3,1 °C y Asia oriental con 4,3 °C. Como se usa la salida cruda de Hector, la geoingeniería no las protege.

La habitabilidad solo influye a través de eventos. Una ola migratoria mueve el 10 % de la población de la región afectada, o el 5 % con fronteras cerradas, y únicamente ocurre en eventos regionales. Las lluvias y la secesión no tienen otros efectos en el cálculo.

## Qué se ve y qué queda oculto

**A la vista.** La barra superior muestra el año y el CP, que se pone rojo con 20 o menos. Ánimo, extinción y temperatura aparecen como barras de pocos niveles, y las emisiones como una flecha. Los números exactos están en las ayudas emergentes.

**En el informe.** Cada ciclo muestra el antes y el después de temperatura y emisiones con cifras, y de ánimo y extinción con barras, junto al CP que dio cada rubro. Antes de cada sesión, tres frases resumen el estado del clima, la biodiversidad y la gente.

**En las pestañas.** Plan, Govt, Stats y World. Stats desglosa cada variable en un gráfico de áreas y una tabla, con la aclaración "Only direct impacts are shown". En el resumen de Stats, la extinción y el ánimo aparecen como palabras ("Very High", "Moderate"). El código los escala sobre 120 y 40, aunque ambos pueden superar esos valores. El uso de tierra que se muestra (59 % al inicio) incluye el 10 % protegido. Las relaciones se ven como corazones, hasta 6.

**Oculto.**

- Los eventos que un proyecto o un evento habilitan o agendan (18 proyectos y 52 eventos).
- Los cambios directos de relación con facciones, las migraciones y los pedidos con recompensa.
- Los resultados inciertos de una política antes de que entre en vigor. En obras e investigaciones se marcan como inciertos.
- La temperatura cruda de Hector cuando hay modificadores.
- Las probabilidades numéricas de los eventos.

La versión web acepta opciones de prueba en la URL, como `?debug=SKIP_TUTORIAL,SKIP_EVENTS`.

## Simulaciones

### Cómo se midió

Un jugador automático sigue un plan: una lista de proyectos por prioridad y una matriz objetivo por sector. Compra lo que puede pagar, guarda 10 CP de reserva y, si el ánimo baja de 22, compra proyectos que lo levantan. Los arquetipos usan 3 puntos por obra.

Las 20.262 partidas se reparten en 9.560 de búsqueda de estrategia y 10.702 de experimentos y verificación. Las comparaciones comparten semillas. Los años de victoria son medianas y los valores finales son promedios en el último informe de cada partida. "Escasez" es la penalidad de ánimo por demanda insatisfecha.

### Sin hacer nada

El informe de 2025 da 1,42 °C y 54,3 Gt. El saldo es −11 CP: −6 por temperatura, +10 por ánimo, −5 por extinción, −25 por emisiones y +15 de luna de miel. Quedan 89. En 2030 llega el rescate y el final promedio es 2035,3.

Para ver el resto del siglo se repitió la partida sin derrota posible.

| Año | T sin eventos | Gt sin eventos | Extinción sin eventos | T con eventos | Gt con eventos | Extinción con eventos | Escasez con eventos |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2030 | 1,57 | 61,3 | 103,2 | 1,55 | 62,6 | 116,2 | 0 |
| 2040 | 1,87 | 76,1 | 121,6 | 1,82 | 78,2 | 146,8 | 0 |
| 2050 | 2,22 | 90,6 | 138,6 | 2,38 | 88,9 | 170,7 | 9,5 |
| 2060 | 2,61 | 74,5 | 152,9 | 2,71 | 70,1 | 57,3 | 37,3 |
| 2070 | 2,94 | 80,2 | 161,4 | 2,90 | 73,0 | 58,9 | 39,0 |
| 2085 | 3,35 | 72,9 | 18,8 | 3,19 | 78,0 | 61,1 | 39,4 |

Las columnas con eventos promedian 50 partidas. Ahí la producción se quiebra hacia 2055, casi tres décadas antes, y el CP sube de −276 en 2050 a +119 en 2060. Inferencia: lo adelantan los eventos que reducen el rinde agrícola.

### El colapso por falta de tierra

En el mundo sin eventos, el petróleo se agota en 2058. La oferta de combustible cae al 45 % y el informe de 2060 paga +235 CP por la baja de emisiones. En 2083, con una demanda de tierra apenas 3 % mayor que la disponible, la electricidad cae a cero. Al año siguiente la extinción pasa de 165 a 18 y en 2085 se corta toda la comida. El informe de 2085 paga +302 CP por extinción y +120 por emisiones. Liberar 10 % de tierra o reemplazar los biocombustibles devuelve la electricidad al 95 %.

La misma fragilidad aparece en el estado inicial:

| Tierra disponible frente a la necesaria | Combustible cubierto | Electricidad cubierta | Emisiones |
| --- | --- | --- | --- |
| Justa | 100 % | 99 % | 51,6 |
| −1 % | 100 % | 92 % | 51,6 |
| −2 % | 100 % | 86 % | 51,6 |
| −3 % | 96 % | 45 % | 44,6 |
| −5 % | 87 % | 45 % | 40,3 |

### Estrategias arquetípicas

Cada arquetipo insiste en una idea. Son 100 partidas por fila.

- **Solo matriz:** eólica, cultivo orgánico y combustibles fósiles, sin proyectos.
- **Decrecimiento:** decrecimiento, cuotas, límites a viajes y autos, eficiencia. Mantiene la carne.
- **Tecno-nuclear:** nuclear y eólica, hidrógeno, electrificación, cultivo industrial, 20 % de carne cultivada y DAC.
- **Geoingeniería:** SRM, DAC y captura de carbono sin tocar la matriz. Arma coalición para poder aprobar SRM. La variante sin veto arranca con el parlamento suspendido.
- **Vegana:** solo políticas de dieta y cultivo orgánico.
- **Conservación:** protección y restauración de ecosistemas, eólica y cultivo orgánico. Mantiene la carne.
- **Verde moderada:** dieta, eficiencia, sumideros e hidrógeno, sin electrificación masiva, DAC ni SRM.

| Estrategia | Victorias | Fin promedio | T | T Hector | Gt/año | Extinción | Escasez |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Nada | 0 % | 2035 | 1,71 | 1,73 | 71,1 | 133,5 | 0 |
| Solo matriz | 0 % | 2055 | 1,88 | 2,02 | 55,9 | 72,0 | 17,6 |
| Decrecimiento | 0 % | 2085 | 1,67 | 1,93 | 29,6 | 77,9 | 1,8 |
| Tecno-nuclear | 3 % | 2085 | 1,58 | 1,88 | 22,9 | 120,5 | 6,5 |
| Geoingeniería | 0 % | 2063 | 1,32 | 2,25 | 42,4 | 90,9 | 27,3 |
| Geoingeniería sin veto | 0 % | 2055 | 1,21 | 2,12 | 48,9 | 83,6 | 23,9 |
| Vegana | 0 % | 2051 | 2,16 | 2,12 | 86,9 | 44,0 | 0,1 |
| Conservación | 2 % | 2058 | 1,89 | 1,93 | 43,0 | 40,2 | 30,2 |
| Verde moderada | 0 % | 2085 | 0,75 | 1,07 | −2,2 | 36,5 | 0 |
| Fuerte inicial | 100 % | 2050 | 0,70 | 1,51 | −3,4 | 14,0 | 0 |
| Fuerte | 100 % | 2041 | 0,79 | 1,58 | −1,7 | 17,9 | 0,1 |
| Fuerte sin SRM | 97 % | 2075 | 0,83 | 1,04 | −14,6 | 15,2 | 0 |

- Las cinco victorias de tecno-nuclear y conservación tuvieron escasez y erupción volcánica.
- La estrategia vegana cae por golpe en 94 partidas: pierde 353 CP por el aumento de emisiones.
- La geoingeniería baja de 1 °C en el 99 % de las partidas, pero 72 terminan en levantamiento.
- La verde moderada cumple emisiones en todas y se queda en extinción 36,5. Su promedio de 0,75 °C lo empujan los volcanes: sin ellos termina en 1,07 °C.
- Decrecimiento y tecno-nuclear suelen llegar hasta el final con ánimo alto. En la partida de ejemplo de decrecimiento, la ganadería todavía aporta 57,6 puntos de extinción.

### Una palanca por vez

Cada efecto se inyecta gratis en 2022 sobre el mundo pasivo. Las primeras columnas miden la diferencia en 2050 sin eventos (base: 2,22 °C, 90,6 Gt, extinción 138,6). La última es el año final promedio en 30 partidas con reglas normales.

| Palanca | ΔT | ΔGt | ΔExtinción | ΔÁnimo | Fin |
| --- | --- | --- | --- | --- | --- |
| Ninguna | — | — | — | — | 2035,2 |
| Decrecimiento | −0,07 | −11,3 | −7,1 | +2,6 | 2037,8 |
| Congelar todo desarrollo | −0,18 | −29,2 | −23,7 | +7,0 | 2038,7 |
| Desarrollo 25 % más rápido | +0,04 | +7,6 | +5,3 | −1,8 | 2035,0 |
| Dieta vegana | −0,12 | −8,2 | −60,9 | +4,3 | 2040,7 |
| Dieta vegetariana | −0,10 | −6,8 | −50,9 | +3,7 | 2039,2 |
| Electrificación con red fósil | +0,19 | +28,0 | +0,7 | −11,2 | 2035,0 |
| −0,5 °C | −0,50 | 0 | −2,0 | +15,9 | 2040,3 |
| +0,5 °C | +0,50 | 0 | +2,5 | −32,9 | 2030,0 |
| −10 Gt/año | −0,12 | −10,0 | −0,5 | +4,8 | 2035,7 |
| −20 % de demanda industrial | −0,17 | −15,6 | −1,9 | +6,6 | 2038,0 |
| −35 % de crecimiento poblacional | −0,04 | −5,9 | −10,2 | +1,5 | 2036,2 |
| +20 % de rinde vegetal | −0,01 | −0,4 | −8,0 | +0,2 | 2036,2 |
| −20 % de demanda animal | −0,03 | −2,0 | −16,2 | +1,1 | 2037,7 |
| +30 % de tierra protegida | −0,25 | −11,4 | −128,7 | −20,8 | 2032,7 |
| −20 de extinción declarada | 0 | 0 | 0 | 0 | 2035,2 |
| −20 % de demanda de energía declarada | 0 | 0 | 0 | 0 | 2035,2 |

La protección de 30 % de tierra solo mejora los indicadores porque provoca una escasez de 30 puntos. Las palancas se inyectan antes de tomar la foto inicial del ciclo, así que su efecto inmediato sobre el CP no se cuenta.

### Qué sostiene a la mejor estrategia

Se quita o cambia una pieza por vez, con 50 partidas por variante.

| Cambio sobre la estrategia fuerte | Victorias | Año |
| --- | --- | --- |
| Ninguno | 100 % | 2040 |
| Mantener cultivo industrial | 0 % | — |
| Mover 1 ficha por ciclo | 0 % | — |
| Sin los cinco proyectos de rinde y desperdicio | 2 % | 2060 |
| Sin Reconcile Town and Country | 8 % | 2040 |
| Sin mandato vegano | 22 % | 2080 |
| Red solar en vez de eólica | 76 % | 2055 |
| Sin electrificación masiva | 90 % | 2050 |
| Sin SRM | 94 % | 2080 |
| Sin sumideros naturales | 96 % | 2060 |
| Mover 3 fichas por ciclo | 98 % | 2055 |
| Sin planificación familiar | 98 % | 2045 |
| Solo los 21 proyectos centrales | 98 % | 2045 |
| Sin DAC | 100 % | 2050 |
| Sin Remediate and Protect Ecosystems | 100 % | 2050 |
| 1 punto en todas las obras | 100 % | 2050 |
| 12 puntos en todas las obras | 100 % | 2050 |
| Mandato vegetariano en vez de vegano | 100 % | 2045 |
| Sin hidrógeno verde | 100 % | 2045 |
| Sin granjas verticales | 100 % | 2045 |
| Usar procesos eléctricos sin esperar una red limpia | 100 % | 2045 |
| Flexitarian en vez de carne cultivada | 100 % | 2040 |
| Agregar decrecimiento | 100 % | 2040 |

Las 11 victorias sin mandato vegano ocurrieron con escasez. La carne cultivada importa porque habilita el mandato: reemplazarla por Flexitarian da el mismo resultado.

Sin geoingeniería, el margen es mucho menor:

| Cambio sobre la estrategia sin SRM | Victorias |
| --- | --- |
| Ninguno | 96 % |
| Sin DAC | 20 % (todas con volcán) |
| Sin hidrógeno verde | 22 % (todas con volcán) |
| Sin sumideros naturales | 32 % (todas con volcán) |
| Agregar decrecimiento | 34 % |
| Sin electrificación masiva | 42 % |
| Sin planificación familiar | 90 % |
| Sin granjas verticales | 90 % |
| Agregar Co-Generation | 100 % |
| Fusión nuclear regalada en 2022 | 100 %, en 2070 |

Inferencia: el decrecimiento perjudica aquí porque su costo desplaza inversiones tempranas. La fusión real tiene 0,05 % de probabilidad de éxito.

### Cuándo empezar

| Inicio de todo el plan | Victorias | Año | Victorias con colchón | T Hector en 2085 |
| --- | --- | --- | --- | --- |
| 2022 | 100 % | 2040 | — | 0,88 |
| 2025 | 90 % | 2055 | 100 % | 1,18 |
| 2030 | 36 % | 2065 | 96 % | 1,93 |
| 2035 | 0 % | — | 40 % | 2,50 |
| 2040 | 0 % | — | 10 % | 2,67 |
| 2050 | 0 % | — | 6 % | 2,81 |

El colchón regala 400 CP y 40 de ánimo en 2022 para separar el costo político del físico. La última columna viene de 15 partidas por fila sin derrota ni victoria. Sin SRM, empezar en 2025 deja 26 % de victorias, todas con volcán, y empezar en 2030 deja 4 %.

Demorando una sola pieza (victorias y año):

| Empieza en | Red eléctrica | Cultivos | Mandato vegano | SRM |
| --- | --- | --- | --- | --- |
| 2030 | 94 %, 2055 | 100 %, 2050 | 100 %, 2040 | 100 %, 2040 |
| 2040 | 78 %, 2065 | 100 %, 2060 | 100 %, 2050 | 100 %, 2045 |
| 2050 | 40 %, 2075 | 100 %, 2070 | 100 %, 2060 | 100 %, 2055 |
| 2060 | 8 %, 2085 | 100 %, 2080 | 70 %, 2070 | 100 %, 2065 |

Efecto sobre la temperatura de 2085 de una palanca aislada según el año en que se aplica:

| Palanca | 2022 | 2030 | 2040 | 2050 | 2060 |
| --- | --- | --- | --- | --- | --- |
| Decrecimiento | −0,24 | −0,19 | −0,14 | −0,07 | −0,03 |
| Dieta vegana | −0,25 | −0,23 | −0,20 | −0,16 | −0,11 |
| −10 Gt/año | −0,23 | −0,20 | −0,17 | −0,13 | −0,08 |
| −0,5 °C directo | −0,50 | −0,50 | −0,50 | −0,50 | −0,50 |

### Variantes de reglas

En 50 partidas por caso, quitar el volcán no cambia la tasa de victoria de las estrategias fuertes. Si los efectos de extinción declarada se aplicaran, la verde moderada pasaría de 0 % a 8 %. Ignorar los diálogos de eventos o jugar una segunda partida casi no altera los resultados.

## La mejor estrategia

Una búsqueda automática partió de un plan armado a mano que ganaba en 2050 y lo adelantó a 2040. Probó 9 variantes por generación durante 20 generaciones, con 20 semillas, y reevaluó las finalistas con 100 semillas nuevas. Puntuó 1.000 por ganar, 10 más por cada año ganado antes de 2085 y una multa por ganar con escasez. Quedaron excluidos 13 proyectos coercitivos o que aprovechan efectos inertes. Una búsqueda posterior sin esas exclusiones no encontró nada mejor.

El plan final ganó 100 de 100 partidas nuevas: 76 en 2040 y 24 en 2045.

### La secuencia

Esta es la partida de ejemplo. Los años indican cuándo se aprueba o se empieza cada cosa.

| Sesión | Qué hacer |
| --- | --- |
| 2022 | Elegir a The Utopian en el tutorial. Aprobar los programas educativos Utopian, Fanonist, Ecofeminist y Animal Liberationist, y Universal Family Planning. Acelerar (Mostly) Full Automation, Cellular Meat y Compost. Empezar Cloud Brightening y Sewage Treatment Plants |
| 2025 | Feminist Science and Technology Studies (20 puntos de investigación gratis). Acelerar Reconcile Town and Country, High-Density Batteries, Biochar, Food Waste Campaign, transporte público, ciudades caminables y DAC. Empezar Green Hydrogen, reciclaje y hornos eléctricos |
| 2030 | Vegan Mandate. Continental Smart Grid, Battery Storage Network, Reintroduce Apex Predators, Marine Protected Areas, Remediate and Protect Ecosystems y eficiencia en edificios, barcos y construcción |
| 2035 | SRM en su nivel base, Mass Electrification, una mejora de DAC y Agricultural Robotics |

### La matriz

- **Electricidad:** 100 % eólica terrestre, moviendo 5 fichas por ciclo desde el primer turno.
- **Cultivos:** granjas verticales hasta su tope, luego pequeños productores hasta su tope y el resto orgánico.
- **Combustible y carne:** reemplazar primero los combustibles más dañinos y pasar a hidrógeno verde y carne cultivada.
- **Esperar la red limpia:** granjas verticales, hidrógeno y carne cultivada entran cuando la red baja de 150 g/kWh. La carne cultivada espera además al cambio de dieta.

### El gasto

Un punto en la mayoría de las obras y hasta 6 en las trece prioritarias. El CP sobrante acelera lo que ya está en marcha. SRM se inicia solo cuando la extinción está en 45 o menos.

### Cómo evoluciona

| Año | T | T Hector | Gt/año | Extinción | Ánimo | CP | Tierra usada |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2025 | 1,43 | 1,43 | 42,6 | 87,5 | 26,1 | 145 | 46 % |
| 2030 | 1,52 | 1,53 | 38,6 | 75,8 | 32,0 | 115 | 52 % |
| 2035 | 1,33 | 1,60 | 24,7 | 24,8 | 42,8 | 384 | 22 % |
| 2040 | 0,82 | 1,60 | −1,0 | 19,2 | 55,0 | 548 | 20 % |

La coalición termina con cinco aliados. Al ganar todavía queda combustible fósil, y la demanda eléctrica ronda los 200 PWh. Si la partida sigue hasta 2085, el 74 % conserva las tres metas; en 12 de los 13 casos restantes la extinción volvió a superar 20.

### Sin geoingeniería solar

La variante sin SRM ni Cloud Brightening usa casi los mismos proyectos, pone 6 puntos en todos, empieza el reciclaje en 2022 y compra una mejora de DAC en cada ciclo desde 2040. Llega a unas −16 Gt/año y gana el 97 %: 75 partidas en 2080 y 22 antes, ayudadas por un volcán. Las 3 derrotas son por vejez. Blue Ocean Event apareció en 3 de las 100 partidas y las perdedoras terminan 0,2 °C por encima de Hector, así que todo indica que ese evento las explica (inferencia). Si sigue hasta 2085, el 96 % conserva las metas.

## Ideas para otras aplicaciones

- **Premiar el cambio o el nivel.** Pagar por la mejora de cada período genera una economía que se agota al llegar a la meta. Un tablero de gestión puede mostrar ambos criterios lado a lado.
- **Separar el indicador visible del de fondo.** Graficar juntas la temperatura con y sin geoingeniería muestra cuánto riesgo queda tapado. Sirve para cualquier métrica con parches temporales, como deuda refinanciada o subsidios.
- **Marcar mejoras causadas por colapso.** Una caída de emisiones o de costos por falta de actividad debería verse distinta de una mejora real.
- **Auditar efectos declarados contra efectos reales.** Comparar lo que promete cada regla con lo que mide una simulación detecta reglas muertas.
- **Curvas de costo de la demora.** Una matriz de "qué se demora" por "hasta cuándo" comunica prioridades mejor que un ranking fijo.
- **Mostrar la cicatriz de un impulso.** Un gráfico de respuesta a un golpe transitorio revela qué variables perdonan y cuáles acumulan.
- **Presupuesto en fichas con límite de velocidad.** Veinte fichas por sector y cinco movimientos por turno hacen tangible la inercia de una transición.
- **Desglose con aviso de alcance.** La leyenda "solo impactos directos" es honesta. Se puede completar con una segunda vista de impactos simulados.
- **Umbrales abruptos.** Cuando un 3 % de faltante corta media red, conviene graficar el margen disponible además del consumo.

## Alcance

**Fuente.** Se usó el repositorio público `frnsys/half_earth` en la etiqueta v1.0.20 (commit `6ee55f87`, del 10 de diciembre de 2026). Los cuatro archivos de datos del motor están idénticos dentro del binario publicado, las 107 cadenas de interfaz revisadas aparecen en él y coincide la firma del script de audio. El binario no incluye el hash del commit, así que no se puede descartar alguna diferencia menor de código.

**Motor y verificación.** La simulación del mundo, la producción, los eventos y las facciones corren en el motor original. El repositorio no trae jugadores automáticos. El bucle de turnos, el cobro de CP y los límites de la interfaz se reimplementaron a partir del código. Los valores iniciales coinciden con las pruebas del propio repositorio (51,6 Gt, extinción 90, ánimo 30, 59 % de tierra). Quitar los textos para acelerar no cambió ninguna de 30 partidas de control.

En el navegador, la pestaña Stats mostró al empezar 1,1 °C, 51,6 Gt, 59 % de tierra y 47 % de agua. Tras un primer ciclo sin acciones, el informe de 2025 coincidió en cada rubro con el simulado: 1,4 °C, 54,3 Gt y −11 CP (−6, +10, −5, −25 y +15).

**Clima.** Para las corridas masivas se ajustó un emulador de Hector con 400 trayectorias. Su error típico en partidas fue de 0,0037 °C y el máximo de 0,009 °C. En 18 partidas repetidas con el Hector real coincidieron todos los desenlaces, aunque en una estrategia de decrecimiento divergieron algunos eventos.

**Límites.**

- El jugador automático elige siempre la primera respuesta en los diálogos, nunca cancela proyectos ni baja mejoras, y no persigue pedidos.
- Los arquetipos son interpretaciones propias de cada idea. Otro armado podría rendir distinto.
- La búsqueda es local y parte de un plan manual. Puede haber estrategias mejores.
- En el navegador solo se jugó el primer ciclo. El orden exacto de algunos eventos de interfaz puede diferir más adelante.
- Con 50 partidas, diferencias de pocos puntos porcentuales son ruido.

**Cómo repetirlo.** Desde `_rea_otros/halfearth/sim`, con el código del juego en `../client/src`:

```
powershell -ExecutionPolicy Bypass -File build.ps1
..\client\target\release\hessim.exe run 100
..\client\target\release\hessim.exe extra 50
python summarize.py
```

Los resultados completos están en `_rea_otros/halfearth/results/summary.txt` y las instrucciones en `_rea_otros/halfearth/README.md`.
