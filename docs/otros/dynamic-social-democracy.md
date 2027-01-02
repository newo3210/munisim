# Dynamic Social Democracy: desempleo, coaliciones y una ventana de un año

[Dynamic Social Democracy](https://originn0.github.io/dynamic_social_democracy/) es una expansión hecha por fans de *Social Democracy: An Alternate History*, el juego de Autumn Chen. La firma u/originalperson0 (originn0 en GitHub) y corre sobre el motor Dendry. Dirigís al Partido Socialdemócrata alemán (SPD) entre enero de 1928 y agosto de 1934. Cada mes jugás una carta: hacés campaña, negociás con otros partidos, calmás a tus facciones internas y, si gobernás, manejás ministerios y presupuesto. El objetivo principal que declara el autor es salvar la democracia; salvar al SPD viene después.

Este análisis usa el `core.js` publicado (3.442 escenas, 354 eventos y 26 asesores) y el repositorio en el commit `6fdbb30`. La pantalla de información del mod dice "Last Updated 2026/08/04". Se apoya en **1.982 simulaciones con el motor real** del juego, todas en modo dinámico, que el autor recomienda.

**Cómo leer las fuentes.** Las fórmulas, los umbrales y los calendarios salen del código del juego. Los resultados de las simulaciones se presentan como tales. Las explicaciones que no se midieron directamente están marcadas como inferencia.

## En una página

- **El plan de empleo es la decisión que más pesa.** Quitarlo le cuesta al SPD 14,2 puntos de voto, sube el pico del nazismo de 15,3 % a 26,1 % y deja en cero las victorias claras.
- **Hay tiempo hasta comienzos de 1931.** Aplicar el plan en enero de 1931 cuesta solo 1,7 puntos. Esperar a julio de 1931 cuesta 9,9 y baja las victorias claras de 100 % a 29 %. En enero de 1932 ya casi nunca se llega a aplicar.
- **Improvisar o mirar solo el voto inmediato termina mal.** Jugando al azar, la república sobrevive en 5 de 100 partidas. Un jugador que maximiza votos del turno pierde las 24.
- **Las acciones de los asesores valen casi tanto como el plan.** Sin ellas el SPD pierde 13,5 puntos, aunque conserva a los mismos asesores.
- **El Ministerio de Relaciones Exteriores vale 7,3 puntos.** Permite pausar y cerrar las reparaciones de guerra y esquiva el camino habitual hacia la crisis bancaria de 1931.
- **Desde la oposición, tolerar a Brüning salva la república.** Si el gobierno se rompe en 1930, tolerarlo da 100 % de supervivencia y negarse da 29 %.
- **El plan WTB es más potente y más frágil.** En las 23 partidas en que se aplicó, el SPD terminó con 40,6 %. En las otras 25 terminó con 22,1 %, casi siempre porque el gobierno cayó antes.
- **La mejor estrategia encontrada ganó 24 de 24 partidas** con un canciller del SPD y 41,7 % de los votos. Combina asesores de tres facciones, plan reformista temprano, diplomacia y a Otto Braun como presidente.

## Cómo funciona

### El turno mensual

Tenés una mano de cuatro cartas y elegís de qué mazo robar: asuntos del partido (31 cartas), asuntos de gobierno (37) o política económica. Jugar una carta avanza un mes. Después del llamado "Rubicón", la etapa de gabinetes presidenciales que sigue a la caída de Brüning en 1932, cada mes tiene cuatro acciones semanales.

Al cerrar cada mes el motor actualiza desempleo, crecimiento, apoyo a la república, descontento interno, enojo de Hindenburg y las derivas de voto de ese año. Luego dispara los eventos cuyas condiciones se cumplen. Según el autor, el único azar es el reparto de cartas.

### Recursos y asesores

Empezás con 3 recursos del partido y 2 de presupuesto estatal. Cada enero cobrás las cuotas, que arrancan en 3, con un recurso extra si el descontento interno es menor a 5 y uno menos si supera 30.

La carta de recaudación vuelve cada 12 meses. Subir las cuotas da +1 anual y cuesta 3 puntos entre obreros y desocupados, más otros 10 si el desempleo llega a 15 %. Cada punto de cuota por encima de la base recorta un 10 % las ganancias de voto. Bajarlas resta 8 de descontento a todas las facciones.

Tenés tres asesores (al inicio Müller, Hilferding y Wels) entre 26 posibles. Usar a uno no consume el mes, pero los tres comparten una espera de 6 meses. "Shuffle Leadership" permite cambiarlos cada 10 meses: sacar a uno suma entre 7 y 10 de descontento a su facción, y sumar a otro le da 5 de fuerza y le quita 7 de descontento.

| Asesor | Facción | Qué aporta |
| --- | --- | --- |
| Marie Juchacz | Reformista | Organiza mujeres gratis (+4 obreros, +3 rurales, +3 clase media tradicional) o junta 2 recursos, con costo desde la segunda vez |
| Rudolf Breitscheid | Centro | Saltea la espera de relaciones internacionales (12 meses) o de política exterior (8), o resta 10 de descontento (5 a la izquierda) |
| Siegfried Aufhäuser | Sindical | Impulsa el plan reformista apenas llega la crisis |
| Woytinsky | Sindical | Acelera el plan WTB (+15 puntos de avance, +10 de descontento del centro) y lo adopta con 160 |

### El voto por clase social

Cada clase guarda puntos de apoyo para cada partido. El voto nacional es un promedio ponderado:

```
voto del partido = Σ (peso de la clase × puntos del partido / puntos totales de la clase) / Σ pesos
```

| Clase | Peso | SPD | KPD | Z | DDP | DVP | DNVP | NSDAP | Otros |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Obreros | 48 | 55 | 22 | 5 | 2 | 0 | 6 | 0 | 10 |
| Católicos | 30 | 21 | 2 | 50 | 0 | 5 | 5 | 0 | 16 |
| Rurales | 25 | 9 | 0 | 5 | 4 | 15 | 47 | 3 | 16 |
| Nueva clase media | 14 | 8 | 1 | 10 | 23 | 22 | 10 | 4 | 22 |
| Clase media tradicional | 13 | 4 | 0 | 6 | 10 | 27 | 24 | 9 | 20 |
| Desocupados | 8,6 | 22 | 52 | 1 | 0 | 0 | 4 | 14 | 7 |
| **Total inicial** | | **27,9** | **11,4** | **15,1** | **4,7** | **8,6** | **15,2** | **2,6** | **14,5** |

El peso de los desocupados es la tasa de desempleo, así que la crisis agranda justo al grupo donde el SPD es más débil. Las ganancias de campaña se multiplican por `(1 − descontento)`. Una campaña cuesta 1 recurso y suma 6 puntos entre obreros. Entre la nueva clase media suma 6 y resta 4 mientras el partido no amplíe su base, y entre rurales suma 5 y resta 3. Si tolerás un gobierno ajeno, perdés un tercio de cada ganancia.

Hay elecciones cada 48 meses, desde mayo de 1928. Al convertir votos en bancas se aplica un ajuste por partido; el factor base de "otros" es 0,75.

### Facciones y descontento

| Facción | Fuerza inicial | Descontento | Beneficio mensual desde fuerza 25 | Costo si se va (descontento 60) |
| --- | --- | --- | --- | --- |
| Izquierda | 15,8 | 20 | +0,5 a +1 de relación con el KPD, si no pesa menos que los reformistas | 3 a 8 puntos obreros; +5 de relación con los partidos burgueses |
| Centro | 31,6 | 0 | Sus asesores frenan el descontento de todos | 3 a 8 puntos obreros y +1 de descontento mensual al resto |
| Sindicalistas | 26,3 | 5 | +0,5 a +1 punto obrero si el SPD tiene menos de 45 % ahí | 16 a 26 puntos obreros |
| Reformistas | 26,3 | 5 | Recupera relaciones bajas con el Centro y el DDP | 4 a 10 puntos obreros |

El descontento del partido es el promedio ponderado por fuerza. Cada facción suma 1 por mes, y 1 más si pesa menos de 10. Cada asesor centrista reduce ese avance un 30 %. Con un asesor propio la facción deja de acumular, y con dos o tres baja 0,25 o 0,5 por mes.

La carta de ideología se juega hasta tres veces, cada 18 meses, y da 8 de fuerza a una facción. La opción reformista suma 5 de relación con los partidos burgueses, resta 8 con el KPD y aporta un punto de apoyo al plan moderado.

### Coaliciones

En las partidas observadas, mayo de 1928 ofrece dos salidas: la gran coalición (SPD, DDP, Centro y DVP) o un gobierno de derecha, que cae en noviembre cuando el DNVP se radicaliza. En una partida de ejemplo la coalición de Weimar (sin el DVP) sumaba 47,9 % y la gran coalición 60,3 %.

Desde la segunda elección, el SPD encabeza la gran coalición si es el primer partido y tiene al menos 30 % de las bancas, o 35 % si el Centro llega a 15 %. Con un presidente de izquierda ese requisito desaparece.

Los ministerios se compran con puntos que parten del porcentaje de bancas del SPD. Trabajo e Interior cuestan 5, Finanzas, Economía y Relaciones Exteriores 10, y Defensa 15.

Cada socio acumula descontento. El DVP rompe con 3, el Centro con 3 en la gran coalición y 4 en la de Weimar, y el DDP con 4. Mejorar relaciones cuesta 1 recurso cada 6 meses; con los liberales da hasta +5 con el DDP y +6 con el DVP.

**La crisis del seguro de desempleo** es la prueba central de la gran coalición. En octubre de 1929 el mejor acuerdo exige un DVP de ala izquierda y relación de 40. Desde marzo de 1930 puede repetirse hasta dos veces, cuando el desempleo sube 3,5 puntos sobre el nivel anterior o llega a 20 %. Para cerrar un acuerdo, reformistas y centro deben sumar al menos lo mismo que izquierda y sindicalistas, y el DVP debe ser de ala izquierda o moderado con relación de 55. Si no hay acuerdo, el gobierno cae y asume Brüning.

### Hindenburg

Su enojo arranca en 60. Con 115 destituye al gabinete (125 si el canciller es Brüning). Algunos de sus cambios mensuales:

| Condición | Enojo por mes |
| --- | --- |
| Entre 6 y 11 meses de gobierno | −2 |
| Desde 12, 24 o 36 meses | +1, +2, +3 |
| Antes / después del Plan Young (marzo de 1930) | −2 / +2 |
| Sin descontento en la coalición / 3 o más | −2 / +3 |
| Desempleo de 15 % o más tras la crisis | +desempleo / 5 |
| Desempleo menor a 15 % desde 1930 | cerca de −1,7 |
| NSDAP con 18 % o más | +voto nazi / 10 |
| Déficit | +1 por punto |
| Reparaciones pausadas / cerradas | −3 / −3 más |
| Plan reformista adoptado | −1 |

### Economía y desempleo

La economía empieza con 4,4 % de crecimiento, 2,9 % de inflación y 8,6 % de desempleo. La crisis llega por calendario:

| Momento | Golpe | Alivio con obras públicas |
| --- | --- | --- |
| Enero de 1929 | Crecimiento −4 | |
| Durante 1929 | Desempleo +3 | |
| Octubre de 1929 | Desempleo +2, presupuesto −1, crecimiento −1 | |
| Enero de 1930 | Presupuesto −2, crecimiento −1 | |
| Durante 1930 | Desempleo +4 | |
| Enero de 1931 | Crecimiento −4,3 | +3,5, y +1,5 más con dos programas |
| Durante 1931 | Desempleo +5 | −4, y −1,5 más con dos programas |
| Durante 1932 | Desempleo +3 sin obras | Se evita |

La austeridad de Brüning agrega 3 puntos en 1931, o 1,5 con las reparaciones pausadas. El crecimiento negativo suma 0,1 de desempleo por mes hasta 16 %, y otro 0,1 hasta 24 % si cae por debajo de −5 %. Desde 2, 4, 6 y 8 % de crecimiento, cada escalón resta 0,1. La deflación también suma desempleo. Desde 1933, si el desempleo es de 20 % o más, baja solo un 1 % mensual.

Subir impuestos a los ricos da +2 de presupuesto, +1 de desempleo y +1 de descontento del DVP, y acerca una huelga de capitales. Esa huelga llega con 10 puntos de presión o con presupuesto de −5: desempleo +5, 30 % menos de apoyo obrero y +100 de enojo. Subir impuestos al consumo también da +2, resta 4 puntos obreros y anula las metas de gobierno del semestre. Esas metas piden dos logros cada seis meses; fallar recorta 10 % del apoyo obrero y suma 5 de descontento a izquierda y sindicalistas.

### Los tres planes económicos

Para aplicarlos hace falta Finanzas o Economía, y se puede actuar una vez por año. En noviembre de 1929 Schacht desplaza a Hilferding de Finanzas, salvo que hayas investigado a la extrema derecha; a cambio el SPD recibe Economía.

| Plan | Requisito | Costo | Efecto inmediato | Particularidad |
| --- | --- | --- | --- | --- |
| Reformista | 3 de apoyo; reformistas al menos iguales a izquierda y a centro | 2 | Desempleo −3, crecimiento +1,6 | Versión parcial por 1 (desempleo −1); calma a Hindenburg |
| WTB | 200 puntos de avance (160 con Woytinsky) y sindicalistas fuertes | 4, o 3 con políticas laborales | Desempleo −4, crecimiento +2,8 | Adoptarlo enoja al centro; dos continuaciones gratis bajan 3 a 5 puntos en seis meses |
| Izquierda | 5 de apoyo; izquierda como facción mayor | 4 | Desempleo −3,5 | +2 de presión hacia la huelga de capitales |

### Reparaciones y crisis bancaria

Pausar las reparaciones exige 3 puntos de negociación, relación de 4 con Occidente y el Plan Young ratificado. Da +2 de presupuesto, +8 de apoyo a la república y −20 de enojo. Cerrarlas desde mayo de 1932, con relación de 6, da +15 de apoyo, −3 de desempleo, +2,5 de crecimiento y −100 de enojo.

Si en marzo de 1931 Relaciones Exteriores no es del SPD (ni del KPD), se plantea la unión aduanera con Austria. Cuando se concreta, cuatro meses después estalla la crisis bancaria: desempleo +3 y enojo +40.

### El ascenso del NSDAP

El nazismo crece por calendario entre la nueva clase media: 8, 6, 4 y 3 puntos por año de 1929 a 1932, más 4 por año entre 1930 y 1932 si no hay obras públicas. Sin obras y con desempleo efectivo de 15 % o más, entre 2 y 10 puntos por año pasan del SPD al NSDAP entre los desocupados. Desde 1930, el bando paramilitar dominante en la calle también mueve votos.

El apoyo a la república empieza en 59. Pierde 1 por mes con desempleo mayor a 15 % (hasta bajar a 50), otro con más de 30 % (hasta 35) y otro con inflación de 8 % o más (hasta 40). Además se acerca al peso de los bloques de voto.

El nazismo tiene un techo oculto:

```
techo = 25 + desempleo efectivo / 3 + (100 − apoyo a la república) / 10 + fuerza de las SA / 10
```

Desde 1932, entre abril y diciembre, se le resta la mitad del voto de liberales, derecha nacionalista y otros. En 1933 baja 10 y desde 1934 baja 15. Si el NSDAP lo alcanza con al menos 22 %, empieza una caída de hasta 10 puntos durante 24 meses y el riesgo de golpe sube 4. Con riesgo de golpe de 10 desde 1930 puede llegar la marcha sobre Berlín.

### Cómo termina

El cierre previsto llega con la muerte de Hindenburg en agosto de 1934, aunque el juego deja seguir. Puede terminar antes si cae la república. Desde agosto de 1933 llega el "regreso a la normalidad" con apoyo a la república de 50 o más, desempleo de 13 % o menos, inflación menor a 7 % y riesgo de golpe menor a 9. En la guerra civil contra Papen, por ejemplo, se gana con más de 1,1 veces la fuerza rival, y entre 0,6 y 1,1 el conflicto se prolonga. Un gabinete de Hitler puede ser transitorio y caer.

### Mapa de variables

```mermaid
flowchart LR
  A[Asesores] --> F[Fuerza de las facciones]
  A --> D[Descontento interno]
  F --> P[Plan económico]
  B[Presupuesto] --> P
  R[Relaciones Exteriores] --> RP[Reparaciones]
  RP --> B
  P -->|baja| U[Desempleo]
  RP -->|baja| U
  U -->|sube| N[Voto NSDAP]
  U -->|baja| S[Apoyo a la república]
  U -->|sube| H[Enojo de Hindenburg]
  N -->|baja| S
  N -->|sube| H
  S -->|baja| H
  RP -->|baja| H
  C[Descontento de la coalición] -->|sube| H
  H -->|cae con 115| G[Gobierno del SPD]
  F --> I[Acuerdo por el seguro]
  L[Relación con el DVP] --> I
  I --> G
  C -->|lo rompe| G
  G --> P
  D -->|reduce| V[Voto SPD]
  P -->|sube| V
  V --> G
  S --> E[Final]
  N --> E
  U --> E
```

## Memoria, demoras y ciclos

Para medir cuánto dura un golpe, se jugó igual hasta enero de 1930, se alteró una sola variable y después el jugador quedó pasivo. Para entonces el plan ya estaba aplicado en 17 de las 20 partidas. Cada fila muestra la diferencia media contra la misma partida sin golpe.

| Golpe en enero de 1930 | Variable medida | Al instante | 6 meses | 12 meses | 18 meses |
| --- | --- | --- | --- | --- | --- |
| +10 puntos obreros al SPD | Voto SPD | +1,4 | +1,0 | +0,9 | +0,8 |
| +5 de desempleo | Desempleo | +5,0 | +4,8 | +4,7 | +5,9 |
| +5 de desempleo | Apoyo a la república | 0 | −5,1 | −7,9 | −8,8 |
| +5 de desempleo | Enojo de Hindenburg | 0 | +31,5 | +46,6 | +43,0 |
| +5 de desempleo | Voto NSDAP | +0,5 | +1,2 | +0,8 | +2,7 |
| +20 de descontento | Descontento | +19,9 | +19,3 | +19,0 | +17,4 |
| +20 de descontento | Voto SPD | 0 | −0,5 | −1,2 | −3,4 |
| +40 de enojo | Enojo de Hindenburg | +40 | +37,3 | +25,3 | +15,8 |
| +3 de presupuesto | Enojo de Hindenburg | 0 | −9,0 | −15,1 | −9,6 |
| +10 puntos nazis en cada clase | Voto NSDAP | +7,4 | +6,8 | +6,4 | +6,4 |
| +10 puntos nazis en cada clase | Apoyo a la república | 0 | −1,6 | −3,0 | −4,9 |
| −15 de apoyo a la república | Apoyo a la república | −15 | −13,6 | −10,4 | −5,5 |

- **El desempleo y el descontento cobran tarde.** Ninguno mueve mucho el día del golpe. El desempleo extra se acumula en el enojo de Hindenburg, y a los 18 meses el SPD estaba en el gobierno en 40 puntos porcentuales menos de partidas. El descontento extra terminó costando 3,4 puntos de voto.
- **Los votos ganados duran.** Más de la mitad sigue ahí a los 18 meses. El desgaste general solo encoge los puntos de una clase cuando suman 100 o más (1 % mensual, y más desde 150, 200 y 250).
- **El apoyo a la república se recupera solo.** A los 18 meses queda poco más de un tercio del golpe.
- **Hay un círculo vicioso.** Más desempleo alimenta al NSDAP, ambos bajan el apoyo a la república, los tres enojan a Hindenburg, y perder el gobierno impide aplicar el plan que bajaría el desempleo.
- **Muchas decisiones de 1928 se cobran en 1930.** Los contactos con socialistas franceses y británicos y las negociaciones tempranas habilitan la pausa de las reparaciones. Dentro de la gran coalición, sumar al DVP al gobierno de Prusia y mantenerlo tranquilo hasta noviembre de 1928 habilita su congreso de diciembre.

## Actores y territorio

| Actor | Relación inicial | Papel |
| --- | --- | --- |
| DDP (liberales de izquierda) | 55 | Socio más cercano y más chico |
| Centro (Z, católicos) | 41 | Socio imprescindible. En diciembre de 1928 podés impulsar a Joos con relación 70, o 60 y un recurso |
| DVP (liberales de derecha) | 31 | Socio más difícil. Desde 1930, dentro de la gran coalición, tiende a derivar a la derecha. Puede fusionarse con el DDP en el LVP |
| KPD (comunistas) | 21 | Rival por el voto obrero y aliado posible en un camino muy estrecho |
| DNVP y NSDAP | | Oposición de derecha. Según el autor, la orientación del DNVP depende mucho del apoyo a la república |

Un frente de izquierda pide relación de 50 con el KPD (40 si lo dirigen los conciliadores) y 3 pasos de acercamiento. El frente popular suma al Centro: con un Centro de derecha pide 65 con ambos, o 45 con el KPD y 55 con el Centro si mandan los conciliadores. Para que lleguen los conciliadores hay que intervenir en el caso Wittorf entre agosto y octubre de 1928, conseguir ayuda soviética y tener relación de 50 entre junio y agosto de 1929.

En 1932 Hindenburg se presenta a la reelección solo si acumula 7 puntos de motivos; una economía sana y una república firme los restan. Postular a Braun cuesta 2 recursos. Eckener cuesta 1 y exige reformistas fuertes y relación de 40 con el Centro.

El territorio pesa sobre todo a través de Prusia, con su propio gobierno y su policía. Hay elecciones regionales en Sajonia, Turingia y otros estados. El voto nacional se calcula por clase, sin desagregar regiones.

## Información visible y oculta

| Cómo se muestra | Qué incluye |
| --- | --- |
| Número exacto | Encuestas totales y por clase, bancas, apoyo a la república, crecimiento, inflación, presupuesto, recursos, metas de gobierno. El desempleo aparece recién tras la crisis |
| Palabras | Relaciones (8 niveles, de "hostile" a "very friendly"), descontento y fuerza de facciones (5 cada uno), descontento de la coalición, humor de Hindenburg ("crashing out" desde 100) |
| Sin cifra visible encontrada | Riesgo de golpe, presión hacia la huelga de capitales, avance del plan WTB, apoyo al plan reformista, techo nazi, alas internas de los liberales, relación con Occidente y avance de la negociación |

La biblioteca del juego agrega gráficos históricos. Muchas opciones bloqueadas indican el requisito, de modo que parte de lo oculto se deduce. Algunos umbrales caen dentro de una banda: el descontento se muestra como "very high" desde 50 y la ruptura llega en 60.

## Simulaciones

### Qué se midió

- **Supervivencia:** la partida no termina con gobierno nazi, dictadura, derrota total ni guerra civil prolongada.
- **Victoria clara:** aproximación al final "The Weimar Republic Marches On". Exige sobrevivir sin Rubicón y cumplir al menos una condición: normalidad, SPD con 50 %, apoyo a la república de 80 o NSDAP por debajo de 8 %.
- **Canciller SPD:** supervivencia con el SPD al frente del gobierno.
- **SPD:** voto al final. **Pico NSDAP:** máximo alcanzado, sumando el frente DNF si existe. **Pico de desempleo:** máximo alcanzado.
- Para ordenar estrategias se usó `20 × supervivencia + 10 × victoria clara + 10 × canciller SPD + SPD − 0,5 × pico NSDAP`.

### Jugadores y tandas

El jugador **al azar** elige cualquier opción válida. El **cortoplacista** prueba cada opción y elige la que más mejora votos, recursos y presencia en el gobierno. El **planificador** también simula cada opción dentro del turno, valora economía, relaciones, descontento y riesgos, y sigue reglas fijas para coaliciones, plan, impuestos y diplomacia.

| Tanda | Partidas | Propósito |
| --- | --- | --- |
| Búsqueda (tres rondas) | 510 | 50 configuraciones, con 6 o 12 partidas cada una |
| Desempate | 60 | Tres finalistas, 20 partidas cada una |
| Principal | 964 | 100 al azar y 36 configuraciones de 24 |
| Confirmación | 288 | 12 configuraciones de 24 con semillas nuevas |
| Golpes aislados | 160 | Control y 7 golpes, 20 partidas cada uno |

En el desempate, cambiar a Braun por Juchacz como asesor sumó 3,3 ± 0,6 puntos. Esa configuración es la **referencia** de las tablas siguientes. La columna Δ es la diferencia pareada contra ella, con su error estándar. Con 24 partidas, una sola equivale a 4,2 puntos porcentuales.

### Referencias y caminos alternativos

| Estrategia | Superv. | Victoria clara | Canciller SPD | SPD | Pico NSDAP | Pico desempl. |
| --- | --- | --- | --- | --- | --- | --- |
| Al azar (100) | 5 % | 0 % | 0 % | 4,5 | 31,8 | 26,6 |
| Cortoplacista | 0 % | 0 % | 0 % | 13,2 | 30,0 | 29,0 |
| Referencia (plan reformista) | 100 % | 100 % | 67 % | 37,8 | 15,3 | 16,0 |
| WTB, canciller del Centro | 96 % | 54 % | 0 % | 31,8 | 19,9 | 24,9 |
| WTB, canciller del SPD | 100 % | 42 % | 42 % | 30,1 | 19,4 | 27,0 |
| Plan de izquierda | 58 % | 0 % | 0 % | 15,5 | 26,2 | 36,7 |
| Frente con el KPD | 21 % | 0 % | 4 % | 9,7 | 35,0 | 34,7 |

Al azar, 86 partidas terminaron con gobierno nazi y la duración media fue de 46 meses. El cortoplacista fue destituido en 23 de 24 y perdió a los sindicatos en todas.

El promedio del WTB esconde dos resultados. En las 23 partidas con plan aplicado hubo 100 % de victorias claras, 40,6 % para el SPD y 4,1 % de desempleo final. En las 25 restantes no hubo ninguna, el SPD sacó 22,1 % y en 24 el gobierno había caído por el seguro de desempleo. La inferencia es que fortalecer a los sindicalistas para adoptar el WTB deja sin mayoría interna al acuerdo que salva al gobierno. Prohibir el déficit no cambió nada, porque el jugador nunca llegó a usarlo.

El plan de izquierda se adoptó siempre y no se aplicó nunca: el gobierno cayó en las 24 partidas. El frente con el KPD instaló a los conciliadores en 20 de 24, pero solo formó gobierno una vez. Esto coincide con lo que dice el autor, que el único camino realmente viable es el reformista.

### Evolución con y sin plan

| Enero de | SPD con plan | SPD sin plan | NSDAP con plan | NSDAP sin plan | Desempleo con plan | Desempleo sin plan |
| --- | --- | --- | --- | --- | --- | --- |
| 1929 | 27,9 | 30,0 | 3,1 | 2,9 | 9,3 | 8,5 |
| 1930 | 23,4 | 24,9 | 13,5 | 14,3 | 12,0 | 13,9 |
| 1931 | 25,0 | 24,2 | 14,5 | 17,8 | 15,1 | 18,4 |
| 1932 | 26,0 | 22,3 | 14,4 | 23,0 | 15,4 | 24,8 |
| 1933 | 35,0 | 22,2 | 8,5 | 23,2 | 9,6 | 27,4 |
| 1934 | 37,7 | 22,6 | 4,6 | 20,6 | 7,1 | 23,3 |

Preparar el plan cuesta votos al principio. La ventaja aparece durante 1930 y se agranda desde 1932. Sin plan, las dos últimas filas promedian solo las 23 y 22 partidas que seguían en curso.

### Cambios de a uno

Salvo que se indique, cada fila cambia una sola cosa de la referencia.

| Cambio | Superv. | Victoria clara | Canciller SPD | SPD | Δ SPD | Pico NSDAP | Pico desempl. |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Referencia | 100 % | 100 % | 67 % | 37,8 | | 15,3 | 16,0 |
| *Coalición* | | | | | | | |
| Preferir siempre la gran coalición | 100 % | 100 % | 54 % | 37,7 | −0,1 ± 0,3 | 15,3 | 16,0 |
| Ceder la cancillería al Centro | 100 % | 100 % | 0 % | 37,4 | −0,5 ± 0,8 | 14,9 | 15,6 |
| Oposición en 1928 (entra en noviembre) | 100 % | 58 % | 0 % | 36,6 | −1,2 ± 0,9 | 16,1 | 17,5 |
| Sin el DVP en Prusia | 100 % | 92 % | 58 % | 37,0 | −0,9 ± 0,8 | 17,2 | 17,2 |
| Cortejar al Centro para imponer a Joos | 100 % | 96 % | 54 % | 36,6 | −1,2 ± 0,9 | 16,3 | 16,4 |
| *Economía y ministerios* | | | | | | | |
| Sin plan económico | 92 % | 0 % | 4 % | 23,6 | −14,2 ± 1,4 | 26,1 | 28,3 |
| Sin subir impuestos | 100 % | 96 % | 58 % | 38,1 | +0,3 ± 1,0 | 18,4 | 18,1 |
| Sin negociar reparaciones | 100 % | 29 % | 58 % | 34,0 | −3,8 ± 0,7 | 15,0 | 16,3 |
| Sin ahorrar para el plan | 100 % | 100 % | 75 % | 39,2 | +1,3 ± 0,8 | 16,2 | 17,2 |
| Sin Relaciones Exteriores | 100 % | 58 % | 29 % | 30,5 | −7,3 ± 0,9 | 17,1 | 20,3 |
| Sin Interior | 100 % | 100 % | 71 % | 38,1 | +0,3 ± 0,6 | 15,3 | 16,0 |
| *Facciones* | | | | | | | |
| Favorecer a sindicalistas | 100 % | 100 % | 67 % | 38,9 | +1,1 ± 0,9 | 15,2 | 15,9 |
| Favorecer al centro | 100 % | 100 % | 83 % | 39,0 | +1,2 ± 0,6 | 15,8 | 16,2 |
| Favorecer a la izquierda | 100 % | 79 % | 25 % | 31,0 | −6,8 ± 1,8 | 17,1 | 19,3 |
| Equilibrar las cuatro | 100 % | 100 % | 67 % | 37,4 | −0,4 ± 0,7 | 15,2 | 16,1 |
| Ignorar el descontento | 100 % | 100 % | 58 % | 33,4 | −4,4 ± 1,3 | 15,1 | 15,7 |
| Evitar la salida de la izquierda | 100 % | 100 % | 63 % | 37,4 | −0,5 ± 0,6 | 15,2 | 15,9 |
| *Asesores y presidente* | | | | | | | |
| Sin acciones de asesores | 96 % | 25 % | 0 % | 24,3 | −13,5 ± 1,5 | 20,5 | 26,9 |
| Sin reservar la acción para la crisis | 100 % | 100 % | 67 % | 37,6 | −0,2 ± 0,5 | 17,2 | 17,8 |
| Braun en lugar de Juchacz | 100 % | 100 % | 63 % | 35,1 | −2,7 ± 0,5 | 15,4 | 16,0 |
| Wels en lugar de Breitscheid, sin ahorrar | 100 % | 92 % | 75 % | 37,5 | −0,3 ± 0,9 | 16,0 | 17,4 |
| Braun presidente | 100 % | 100 % | 100 % | 39,4 | +1,6 ± 0,4 | 15,4 | 16,1 |

- Quién encabeza la coalición importa poco para el voto. Dejar gobernar a la derecha en 1928 fue una prueba débil, porque en la partida registrada el jugador entró al gabinete de Brüning seis meses después. Joos seguía al frente del Centro al final en solo 7 de 24 partidas.
- Sin impuestos el plan se demora unos seis meses y el pico nazi sube 3 puntos, sin costo en votos del SPD.
- Sin reparaciones el pico nazi no cambia, pero el desempleo final casi se duplica (13,5 % contra 7 %) y rara vez llega la normalidad.
- Las variantes de facción mueven poco el reparto: aun con otra preferencia, los reformistas terminan entre 42 y 49. Ignorar el descontento hizo que los sindicatos se fueran en 14 partidas. La izquierda se va en 23 de 24 partidas de referencia, y tratar de retenerla solo lo evitó en tres más.
- Sin acciones de asesores, el plan se adopta unos ocho meses más tarde y las reparaciones se pausan dos años después.
- La referencia solo postula a Braun si el SPD tiene 30 % o más, y por eso suele terminar con Eckener. Postularlo siempre asegura la cancillería. Preferir a Hindenburg no tuvo efecto porque nunca se presentó.

### Cuándo aplicar el plan

| Plan aplicado desde | Se aplicó | Elección anticipada | Victoria clara | Canciller SPD | SPD | Δ SPD | Pico NSDAP | Pico desempl. |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fines de 1929 | 100 % | 0 % | 100 % | 67 % | 37,8 | | 15,3 | 16,0 |
| Julio de 1930 | 100 % | 0 % | 100 % | 63 % | 37,8 | 0,0 ± 0,5 | 17,8 | 17,3 |
| Enero de 1931 | 100 % | 0 % | 96 % | 50 % | 36,1 | −1,7 ± 0,8 | 19,1 | 19,4 |
| Julio de 1931 | 83 % | 71 % | 29 % | 17 % | 27,9 | −9,9 ± 1,0 | 23,3 | 26,6 |
| Enero de 1932 | 4 % | 88 % | 0 % | 0 % | 19,8 | −18,0 ± 1,3 | 27,8 | 34,2 |

Cada semestre de demora sube el pico nazi. El quiebre llega en la primera mitad de 1931, cuando el gobierno empieza a caer antes de poder actuar. Encaja con el código: el golpe de enero de 1931 al crecimiento se amortigua solo si ya hay obras, y en ese año las obras compensan casi todo el aumento del desempleo.

### Romper el gobierno y tolerar

| Sin plan propio | Superv. | SPD | Δ SPD | Pico NSDAP | Pico desempl. | Elecciones |
| --- | --- | --- | --- | --- | --- | --- |
| Seguir en el gobierno | 92 % | 23,6 | | 26,1 | 28,3 | 3,1 |
| Romper en 1930 y tolerar a Brüning | 100 % | 23,7 | +0,1 ± 1,5 | 21,4 | 34,9 | 2,7 |
| Romper en 1930 y no tolerar | 29 % | 15,9 | −7,8 ± 1,1 | 35,3 | 33,4 | 8,7 |

Cada Δ compara con la fila anterior. Ninguna de las tres logró victorias claras. Salir del gobierno sin plan no cuesta votos y baja 4,7 puntos el pico nazi, aunque el desempleo sube más; en 20 de 24 partidas hubo obras públicas impulsadas por otro gobierno. Negar la tolerancia encadena elecciones y termina 11 veces en guerra prolongada y 6 con gobierno nazi.

### Confirmación con semillas nuevas

| Estrategia | Superv. | Victoria clara | Canciller SPD | SPD | Δ SPD | Pico NSDAP |
| --- | --- | --- | --- | --- | --- | --- |
| Referencia | 100 % | 100 % | 79 % | 38,5 | | 15,5 |
| Braun presidente | 100 % | 100 % | 96 % | 39,1 | +0,6 ± 0,3 | 15,5 |
| Favorecer al centro | 100 % | 100 % | 88 % | 39,1 | +0,6 ± 0,9 | 15,4 |
| Favorecer a sindicalistas | 100 % | 100 % | 71 % | 38,2 | −0,3 ± 0,7 | 15,0 |
| Sin ahorrar | 100 % | 100 % | 83 % | 40,8 | +2,3 ± 0,9 | 15,4 |
| Braun + centro | 100 % | 100 % | 96 % | 39,9 | +1,4 ± 0,9 | 15,4 |
| Braun + sindicalistas | 100 % | 100 % | 100 % | 39,1 | +0,6 ± 0,6 | 15,0 |
| **Braun + sin ahorrar** | **100 %** | **100 %** | **100 %** | **41,7** | **+3,2 ± 0,9** | **15,4** |
| Braun + centro + sin ahorrar | 100 % | 100 % | 100 % | 40,9 | +2,4 ± 0,9 | 15,8 |
| Fuera del gobierno toda la partida | 100 % | 8 % | 0 % | 23,3 | −15,2 ± 1,8 | 25,3 |
| Sin plan | 92 % | 0 % | 4 % | 23,6 | −14,9 ± 1,7 | 26,1 |
| Sin plan, Braun presidente | 83 % | 0 % | 33 % | 23,9 | +0,3 ± 0,4 | 25,9 |

La ventaja de favorecer al centro o a los sindicalistas no se sostuvo. Gastar antes del plan sí, con un costo de casi 2 puntos más de desempleo final (9,5 % contra 7,7 %). Quedarse afuera toda la partida conserva la república, pero débil: el apoyo final es 41 contra 83. Sin plan, apostar por Braun (comparado con la fila anterior) consigue más cancillerías y pierde dos repúblicas más.

## La mejor estrategia encontrada

1. **Enero de 1928.** Cambiá a los tres asesores por Marie Juchacz, Rudolf Breitscheid y Siegfried Aufhäuser. Usá a Breitscheid para tender lazos con los socialistas franceses y británicos, y repetilo con la carta de relaciones internacionales.
2. **Antes de mayo.** Hacé campaña contra el acorazado. En la partida registrada también convino acercarse a los liberales, lo que empuja al DVP hacia su ala izquierda.
3. **Mayo de 1928.** Formá la gran coalición en Prusia y en el Reich, con Müller de canciller. Tomá Trabajo, Finanzas y Relaciones Exteriores; si sobran puntos, Interior.
4. **1928 y 1929.** Elegí la ideología reformista de Bernstein. Con eso y los dos contactos internacionales ya tenés los 3 puntos del plan. Negociá las obligaciones de Versalles con Breitscheid y mejorá la relación con Occidente hasta tener margen.
5. **Gastá en políticas sociales y laborales** para cumplir metas. Subí impuestos a los ricos solo si falta presupuesto y el DVP está tranquilo.
6. **De mayo a septiembre de 1929** no uses asesores.
7. **Octubre de 1929.** Aceptá el acuerdo por el seguro, respondé a la crisis con "We must do something" y adoptá el plan con Aufhäuser.
8. **Aplicá el plan apenas puedas**, aunque sea la versión parcial. En promedio quedó aplicado hacia comienzos de 1930.
9. **Desde marzo de 1930** pausá las reparaciones con Breitscheid. En las crisis del seguro, aceptá el acuerdo.
10. **1930 y 1931.** Usá a Juchacz para organizar mujeres, hacé campaña y mantené bajo el descontento de los sindicalistas. La salida de la izquierda es tolerable.
11. **Febrero de 1932.** Guardá 2 recursos, postulá a Otto Braun y buscá el apoyo de los otros partidos.
12. **Desde mayo de 1932** cerrá las reparaciones, preferí la coalición de Weimar si alcanza la mayoría y repetí el plan completo mientras el desempleo sea de 8 % o más y la inflación esté por debajo de 5 %.

Las demás cartas se eligen según la situación. El resultado fue 24 de 24 victorias claras con canciller del SPD, 41,7 % de los votos, un pico nazi de 15,4 % y 9,5 % de desempleo final.

## Ideas para otras aplicaciones

- **Mostrar el efecto diferido junto al inmediato.** Un panel con la proyección a 6, 12 y 18 meses haría visible que un golpe de desempleo casi no se nota hoy y domina el año siguiente.
- **Marcar umbrales sobre las series.** Una línea en 15 % de desempleo o en 115 de enojo explica saltos que un promedio esconde.
- **Separar resultados bimodales.** El promedio del WTB no describe a ningún grupo. Dos barras, según se haya cumplido o no una condición, cuentan mejor la historia.
- **Graficar el costo de esperar.** La curva de resultado según la fecha de una decisión muestra dónde termina el margen.
- **Usar varias métricas de éxito.** Supervivencia, victoria clara y voto ordenan distinto las mismas estrategias. Quedarse afuera aprueba la primera y reprueba las otras.
- **Representar el voto como mosaico.** Ancho según el peso del grupo y alto según el reparto interno deja ver cómo un grupo que crece cambia el total.
- **Comparar en pares.** Medir cada variante contra la misma semilla permite detectar diferencias de uno o dos puntos con pocas corridas.

## Alcance

El simulador carga el motor Dendry y el juego compilado de `core.js` en Node, con una interfaz vacía. Se verificó que el cálculo de votos coincide con el del motor, que una misma semilla repite la partida y que repetir una partida guardada da el mismo resultado.

En el navegador, enero de 1928 en modo dinámico mostró 3 recursos, 4,4 % de crecimiento, 2,9 % de inflación y el desempleo oculto. Las encuestas de los ocho partidos y el apoyo a la república (59) coincidieron con los valores calculados. Al sumar a Juchacz y usar su recaudación de emergencia, los recursos pasaron a 5 sin que avanzara el mes. Solo se revisó ese primer mes.

- Solo se estudió el modo dinámico, cortando la partida en agosto de 1934.
- El planificador ve variables ocultas y prueba opciones antes de elegir, así que un jugador humano puede obtener resultados algo menores.
- Las reglas de largo plazo se escribieron a mano. Se probaron 18 variantes del WTB, 3 del plan de izquierda y 9 del frente con el KPD. Otras reglas podrían mejorarlos. No se exploraron el neorrevisionismo ni el partido popular. Que hayan fallado acá no prueba que sean imposibles.
- Con 24 partidas por variante, las diferencias menores a unos 2 puntos de voto o de una o dos partidas son ruido. La mejor estrategia se eligió entre las 12 de la tanda de confirmación, lo que puede inflar un poco su ventaja.
- La métrica de victoria clara omite la condición de que no haya habido guerra civil. En las partidas que terminan antes, los valores finales son los del último mes jugado.
- Ninguna simulación ganó una guerra civil.
- Las fórmulas omiten muchas excepciones del código. Algunos errores internos del propio juego aparecieron durante las corridas sin interrumpirlas.

Para repetir, desde `_rea_otros/dsd` con Node 24 (`--fresh` reemplaza los resultados guardados de esa tanda):

```powershell
node sim/check.cjs
node sim/run.cjs main --fresh
node sim/run.cjs confirm --fresh
node sim/summarize.cjs
```

Los resultados están en `_rea_otros/dsd/results/` (`resumen.txt`, `summary.csv`, `series.csv`).
