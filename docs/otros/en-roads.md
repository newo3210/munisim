# En-ROADS: cuánto pesa cada palanca climática

[En-ROADS](https://en-roads.climateinteractive.org/scenario.html) es un simulador climático global de Climate Interactive y MIT Sloan. Movés deslizadores de políticas (impuestos a los combustibles, eficiencia, bosques, metano) y los gráficos muestran al instante qué pasa hasta 2100. No hay turnos, rivales ni una condición formal de victoria. El marcador es la temperatura en 2100 y las metas implícitas son las del Acuerdo de París: 2 °C y 1,5 °C.

Este análisis corresponde a la versión **26.12.0** (en pantalla, v26.12). Sale de **3.789 corridas del motor real** fuera del navegador. El modelo es determinista: la misma combinación da siempre el mismo resultado, así que cada escenario se corrió una vez.

**Cómo leer las fuentes.** El modelo viene compilado en WebAssembly, de modo que sus ecuaciones internas no se leen directamente. Las reglas y los umbrales de "Cómo funciona" salen de la configuración del cliente, de los textos de ayuda de cada control y de la guía incluida en la aplicación. Todos los resultados de temperatura, emisiones y precios salen de las simulaciones. Las interpretaciones propias están marcadas como inferencia.

"Enfriar 0,2 °C" significa terminar 2100 con 0,2 °C menos que el escenario base. "A fondo" significa llevar el deslizador al extremo que enfría.

## En una página

- **Sin hacer nada, 2100 llega a 3,31 °C.** Se cruzan 1,5 °C en 2027, 2 °C en 2047 y 3 °C en 2088.
- **Ninguna palanca alcanza sola.** La mejor, un precio del carbono de 250 USD/t, enfría 0,61 °C. Le siguen residuos y fugas (0,29), menor crecimiento (0,25), impuesto al carbón (0,24) y eficiencia en edificios (0,23).
- **Cinco palancas bajan de 2 °C por muy poco (1,999 °C) y seis lo hacen con margen (1,92 °C).** Son precio del carbono, residuos y fugas, remoción natural, impuesto a la bioenergía, remoción tecnológica y emisiones agrícolas.
- **Las 17 palancas de política juntas llegan a 1,66 °C.** Para terminar debajo de 1,5 °C hay que abrir los controles avanzados: el mejor conjunto encontrado usa 9 acciones y da 1,48 °C, después de un pico de 1,78 °C en 2047.
- **Los efectos energéticos se pisan.** Las 12 palancas de energía suman 1,70 °C por separado y 0,99 °C juntas. Las cinco que actúan fuera de la energía sí se suman enteras.
- **Esperar cuesta unos 0,025 °C por año.** Con las 17 palancas a fondo, 2040 es el último año de inicio que todavía termina debajo de 2 °C.
- **La temperatura responde décadas tarde.** El precio del carbono recorta 1 Gt de emisiones al segundo año, pero tarda 23 años en enfriar 0,1 °C.
- **La incertidumbre pesa más que cualquier palanca.** Mover la sensibilidad climática entre 2 y 5 lleva el escenario base de 2,37 a 4,94 °C. Con 4, ni las 17 palancas juntas bajan de 2 °C.

## Cómo funciona

El modelo simula de 1990 a 2100 y entrega un valor por año. Recibe 307 entradas (176 de políticas, 128 de supuestos y 3 internas) y produce 459 series. Las políticas empiezan por defecto en 2027.

### La cadena principal

La guía resume las emisiones de CO₂ de la energía con la identidad de Kaya:

`CO₂ = población × PBI por persona × energía por unidad de PBI × CO₂ por unidad de energía`

En el escenario base, entre 2025 y 2100, la población pasa de 8,2 a 10,2 mil millones y el PBI por persona de 21.800 a 61.600 USD. La energía por billón de dólares de PBI baja de 2,46 a 1,08 EJ y el CO₂ por EJ de 94 a 65 Mt. El producto de los cuatro queda casi igual: 41,5 Gt en 2025 y 44,0 Gt en 2100.

### Las 19 palancas principales

Los impuestos y subsidios a la energía se expresan como porcentaje del costo: positivo es impuesto y negativo es subsidio. Un impuesto de 200 % triplica el costo. Varias fuentes arrancan subsidiadas.

| Palanca | Id | Unidad | Mín. | Base | Máx. | A fondo | Etiqueta a fondo |
| --- | ---: | --- | ---: | ---: | ---: | ---: | --- |
| Carbón | 516 | % del precio en origen | −50 | −30 | 200 | 200 | highly discouraged |
| Petróleo | 517 | % del precio en origen | −50 | 15 | 200 | 200 | highly discouraged |
| Gas natural | 518 | % del precio en origen | −50 | −30 | 200 | 200 | highly discouraged |
| Bioenergía | 519 | % del precio en origen | −50 | −15 | 200 | 200 | highly discouraged |
| Renovables | 520 | % del costo nivelado | −100 | −25 | 50 | −100 | highly encouraged |
| Nuclear | 521 | % del costo nivelado | −100 | −30 | 50 | −100 | highly encouraged |
| Nueva tecnología sin carbono | 35 | nivel | 0 | 0 | 2 | 2 | huge breakthrough |
| Precio del carbono | 39 | USD/t CO₂ | 0 | 5 | 250 | 250 | very high |
| Eficiencia del transporte | 50 | %/año | 0 | 0,5 | 3 | 3 | highly increased |
| Electrificación del transporte | 373 | % del costo de compra | 0 | 7 | 50 | 50 | highly encouraged |
| Eficiencia de edificios e industria | 47 | %/año | 0 | 1,2 | 3 | 3 | highly increased |
| Electrificación de edificios e industria | 375 | % del costo de compra | 0 | 0 | 50 | 50 | highly encouraged |
| Población | 63 | miles de millones en 2100 | 9 | 10,2 | 11,4 | 9 | lowest growth |
| Crecimiento económico | 235 | %/año a largo plazo | 0,5 | 1,5 | 2,5 | 0,5 | low growth |
| Residuos y fugas | 61 | % de la reducción posible | 0 | 0 | 100 | 100 | highly reduced |
| Emisiones agrícolas | 60 | % de la reducción posible | 0 | 0 | 100 | 100 | highly reduced |
| Deforestación | 57 | %/año | −10 | 0 | 1 | −10 | highly reduced |
| Remoción natural de CO₂ | 417 | % del potencial | 0 | 0 | 100 | 100 | high growth |
| Remoción tecnológica de CO₂ | 67 | % del potencial | 0 | 0 | 100 | 100 | high growth |

En este documento, "las 17 palancas" excluye población y crecimiento, que la interfaz agrupa aparte. El nombre interno de cada entrada y todos los cortes de etiquetas están en `results/levers.csv`.

### Reglas y umbrales

| Tema | Regla según la configuración y la ayuda |
| --- | --- |
| Carbono de cada combustible | Carbón 90, petróleo 66 y gas 51 t CO₂ por TJ |
| Precio del carbono | Grava carbón, petróleo y gas. La bioenergía queda exenta salvo que se active una opción. El deslizador principal llega a 250 USD/t y una segunda fase avanzada, a 1.200 |
| Decisiones de infraestructura | El costo decide si se construye capacidad, cuánto se usa y cuándo se retira. La vida media es de unos 30 años |
| Aprendizaje | Cada vez que se duplica la capacidad acumulada, el costo se multiplica por 0,8 en renovables, 0,95 en gas y 0,98 en carbón y nuclear |
| Nueva tecnología | Nivel 1: cuesta el doble que el carbón. Nivel 2: cuesta lo mismo |
| Crecimiento | 2,5 % anual al inicio, convergiendo a 1,5 % en 75 años |
| Topes de reducción | Cultivos 62 %, ganado 51 %, metano de la energía 60 %, CO₂ de procesos industriales 80 %, gases F 50 % por prácticas y 50 % por reemplazo |
| Remoción natural | 550 millones de ha para bosques, 2 Gt/año en suelos agrícolas y 1,5 Gt/año en biocarbón |
| Captura directa del aire | Costo inicial de 500 USD/t sin energía. Pagando 1.000 USD/t se llega a unas 1,1 Gt/año en 2100 |
| Captura y almacenamiento | Captura el 80 % y el costo de almacenar se duplica al acumular 700 Gt |
| Sensibilidad climática | 3 °C por cada duplicación de CO₂ equivalente (rango 2 a 5) |
| Permafrost | Libera carbono desde 2 °C: 0,5 % por año por cada grado adicional |
| Otros forzantes | Aerosoles, albedo y ozono siguen una trayectoria fija y no dependen de lo que hagas |
| Gases | Cada gas se modela por separado. El CO₂ equivalente solo se usa para mostrarlos juntos |
| Presupuesto de carbono | 2.790 Gt acumuladas desde 1850 para 1,5 °C y 3.540 Gt para 2 °C, con 66 % de probabilidad |

El daño económico depende de una de cuatro curvas de la literatura. Reducción del PBI según la temperatura, leída de las curvas que trae el cliente:

| Curva | 1,5 °C | 2 °C | 3 °C | 4 °C | 5 °C |
| --- | ---: | ---: | ---: | ---: | ---: |
| Burke 2018 (por defecto) | 11,0 % | 16,9 % | 24,1 % | 28,5 % | 32,1 % |
| Burke 2015 | 21,3 % | 34,5 % | 55,3 % | 69,3 % | 78,6 % |
| Dietz y Stern | 1,6 % | 3,3 % | 16,2 % | 52,6 % | 83,2 % |
| Howard y Sterner | 2,6 % | 4,6 % | 10,3 % | 18,3 % | 28,6 % |

## Mapa de variables

Esquema simplificado a partir de la guía y los textos de ayuda. Las líneas punteadas son retroalimentaciones.

```mermaid
flowchart LR
  POP[Población] --> PBI[PBI mundial]
  CRE[Crecimiento por persona] --> PBI
  PBI --> DEM[Demanda de energía]
  EFI[Eficiencia] -->|reduce| DEM
  DEM --> MIX[Mezcla de fuentes]
  IMP[Impuestos, subsidios y precio del carbono] --> PRE[Precio de cada fuente]
  PRE --> MIX
  PRE -.->|más caro, menos consumo| DEM
  MIX --> CAP[Capacidad instalada acumulada]
  CAP -.->|aprendizaje abarata| PRE
  MIX --> CO2[Emisiones de CO2]
  PBI --> TIERRA[Demanda de tierra y alimentos]
  TIERRA --> DEF[Deforestación]
  DEF --> CO2
  TIERRA --> GAS[Metano, N2O y gases F]
  RES[Residuos, fugas e industria] --> GAS
  CO2 --> ATM[CO2 en la atmósfera]
  REM[Remoción natural y tecnológica] -->|resta| ATM
  ATM --> TEMP[Temperatura]
  GAS --> TEMP
  FOR[Otros forzantes fijos] --> TEMP
  TEMP -.->|daño económico| PBI
  TEMP -.->|permafrost, incendios, menos absorción| ATM
  TEMP -.->|menor rinde agrícola| TIERRA
  TEMP --> IMPAC[Mar, calor, cosechas]
```

## Memoria, demoras y retroalimentaciones

### Demoras fijadas en la configuración

| Proceso | Años |
| --- | ---: |
| Aplicación gradual de impuestos, subsidios, precio del carbono y eficiencia | 10 |
| Recorte de nueva infraestructura fósil | 10 |
| Recorte del uso de combustibles fósiles | 40 |
| Infraestructura de carga, residuos y fugas, prácticas agrícolas | 30 |
| Desarrollo y construcción de renovables | 1 + 2 |
| Desarrollo y construcción nuclear | 6 + 6 |
| Nueva tecnología: comercialización, desarrollo y construcción | 20 + 5 + 5 |
| Conseguir tierra y plantar bosques | 10 + 10 |
| Alcalinización del océano: obra y respuesta química | 15 + 15 |
| Captura y almacenamiento en plantas | 15 |

A eso se suma la rotación del parque: la eficiencia y la electrificación entran sobre todo por los equipos nuevos.

### Retroalimentaciones

La guía nombra estas dinámicas. Los números entre paréntesis son mediciones propias.

- **Apretar el globo.** Gravar un combustible empuja el consumo hacia otro. (Con impuesto al gas, en 2060 el gas cae 102 EJ y el carbón sube 43.)
- **Precio y demanda.** La energía cara reduce el consumo. (El precio del carbono recorta 78 EJ de consumo final en 2060.)
- **Desplazamiento entre limpias.** Las fuentes limpias compiten entre sí. (La nuclear suma 66 EJ y le quita 35 a las renovables.)
- **Aprendizaje.** Más instalación abarata y eso trae más instalación.
- **Sobrecalentamiento y sitios.** Crecer demasiado rápido encarece y los mejores lugares se ocupan primero.
- **La bañera de carbono.** La concentración sube mientras entre más de lo que sale.
- **Freno por daño.** El calor achica la economía y eso modera las emisiones. (Sin daño, el base sube de 3,31 a 3,47 °C.) El mismo lazo actúa al revés: enfriar con residuos y fugas suma 5 EJ de consumo en 2060.
- **Refuerzos del clima.** El calor aumenta la respiración de los suelos (1,5 % por grado), reduce la absorción del océano (0,3 % por grado), suma incendios y libera permafrost.

La memoria del sistema está en tres reservas: el CO₂ acumulado, la infraestructura instalada y la experiencia que abarató cada tecnología.

## Actores y territorio

Hay un solo decisor global. Los demás actores son agregados que reaccionan a precios: inversores en energía, consumidores y productores de alimentos. El Estado aparece como recaudador neto de impuestos menos subsidios. En los controles y gráficos revisados no hay oposición, elecciones ni un tope de presupuesto.

El territorio solo se ve en los resultados. Las políticas son siempre mundiales.

- **Seis regiones económicas.** Entre 2025 y 2100 el PBI por persona de China pasa de 24.800 a 155.400 USD y el de India de 10.400 a 59.200. Con el paquete de cinco palancas, las seis regiones terminan 10,4 % arriba del base. Inferencia: el daño se reparte en proporción uniforme.
- **Once regiones de muertes por calor** (por 100.000 habitantes al año). En 2100, el sudeste asiático llega a 51,8 en el base y a 20,7 con cinco palancas; Sudamérica, de 20,9 a 10,9. La ayuda aclara que faltan el sur de Asia, la península arábiga y casi toda África.
- **Seis mapas** de temperatura local, calor, calor húmedo, sequía, incendios y subida del mar. Reciben del modelo la temperatura global y necesitan conexión. Cuatro de ellos redondean esa temperatura a escalones de 0,5 °C con tope en 3.

## Qué se ve y qué queda oculto

### La pantalla

Arriba hay dos gráficos de 2000 a 2100 y un recuadro con la temperatura. Abajo, las 19 palancas en seis secciones.

- **Izquierda:** áreas apiladas de energía primaria por fuente, sin línea base. El color de cada fuente se repite en otros gráficos.
- **Derecha:** emisiones netas. Se puede activar un punto con los compromisos ante la ONU para 2030 (51 Gt, rango 48 a 53).
- **Temperatura:** "+3.3ºC" con un decimal y su equivalente en °F. Al pasar el cursor aparecen dos decimales. Muestra solo el valor de 2100, aunque el pico haya sido mayor.
- **Catálogo:** 202 gráficos configurados (197 sin contar duplicados en unidades imperiales). 132 incluyen la línea base. Hay además una vista de 12 miniaturas y otra con los 5 gráficos de Kaya.

### Base contra escenario

La línea base se calcula una sola vez al cargar, con todos los valores por defecto. En los gráficos de una serie es una línea negra fina y el escenario va en celeste (`#00b6f1`). En los de varias series, la base de cada una va punteada en su mismo color. Las metas de 1,5 y 2 °C son líneas grises punteadas. Otros gráficos usan referencias conocidas, como la superficie de India (329 millones de ha) o del Sahara (860).

### Los deslizadores

- El deslizador principal muestra solo una etiqueta cualitativa. Todas empiezan en "status quo".
- Una marca señala el valor por defecto y el tramo entre esa marca y la posición actual queda resaltado.
- Ocho deslizadores están invertidos, de modo que mover a la izquierda reduce el uso o las emisiones.
- El modelo se recalcula mientras arrastrás.
- Las etiquetas son tramos fijos. En el precio del carbono: menos de 6 es "status quo", desde 6 "low", 20 "medium", 60 "high" y 100 "very high".
- Cada palanca abre una vista avanzada con valores numéricos, fechas, controles extra, gráficos relacionados y ayuda. Si cambiaste algo ahí, el botón brilla. Si activaste el modo detallado, el deslizador principal se reemplaza por "detailed settings active".

### El escenario en la URL

`scenario.html?v=26.12.0&p39=250&g0=2&g1=62`

`v` es la versión, cada `p<id>` es una entrada distinta del valor por defecto y `g0` y `g1` son los gráficos elegidos. También puede guardar idioma, unidades, vista y posición del mapa. Un valor fuera de rango vuelve al defecto con un aviso, y los enlaces de versiones viejas se convierten con reglas escritas a mano.

Deshacer y rehacer usan el historial del navegador. "Replay last change" alterna entre el antes y el después cada 1,5 segundos. Un sonido opcional indica si la temperatura bajó o subió. El panel "Actions & Outcomes" lista los cambios y cinco resultados: temperatura, CO₂ en ppm, subida del mar, CO₂ evitado y daño acumulado.

### Lo que queda en segundo plano

- Los números detrás de cada etiqueta y los 128 supuestos, repartidos en 4 categorías y 28 grupos. Cambiar un supuesto afecta solo al escenario actual.
- Algunas de las acciones más fuertes, como prohibir ventas de equipos a combustible o exigir electricidad limpia.
- El costo de las políticas. No hay un indicador único: hay precio y gasto en energía, recaudación y gasto en captura. Las palancas de residuos, agricultura y remoción natural casi no mueven esos indicadores.
- El costo social del carbono, que se calcula aparte con dos corridas hasta 2300.
- Parte de la guía quedó desactualizada. Por ejemplo, menciona un tramo de −10 % en residuos y fugas que ya no existe.

## Simulaciones

| Experimento | Corridas nuevas |
| --- | ---: |
| Verificación y escenario base | 3 |
| Cada palanca sola | 32 |
| Curvas de respuesta | 187 |
| Año de inicio | 182 |
| Demoras | 4 |
| Políticas temporarias | 18 |
| Interacciones | 197 |
| Acciones avanzadas | 75 |
| Búsqueda de estrategia | 2.317 |
| Sensibilidad a supuestos | 761 |
| Escenarios clave | 13 |
| **Total** | **3.789** |

Las etapas reutilizan corridas anteriores, por eso "demoras" suma solo 4.

### Escenario base

| | 2025 | 2050 | 2100 |
| --- | ---: | ---: | ---: |
| Calentamiento (°C) | 1,47 | 2,10 | 3,31 |
| Emisiones netas (Gt CO₂e/año) | 59,9 | 61,0 | 66,9 |
| CO₂ en la atmósfera (ppm) | 427 | 488 | 625 |
| Subida del mar desde 2000 (m) | 0,11 | 0,27 | 0,73 |
| Carbón (EJ/año) | 173 | 147 | 220 |
| Renovables (EJ/año) | 40 | 162 | 347 |
| Electricidad de bajo carbono | 39 % | 67 % | 70 % |
| Ventas de transporte eléctrico | 10 % | 54 % | 71 % |
| Daño climático sobre el PBI | 10,6 % | 17,7 % | 25,7 % |

La transición ya avanza sola: las renovables se multiplican por más de ocho y el carbón toca un piso en 2046 antes de repuntar. Eso explica en parte por qué subsidiar más renovables o autos eléctricos rinde poco (inferencia, que coincide con la guía). Los presupuestos de carbono se agotan en 2032 y 2049.

### Cada palanca sola

Precio y gasto de energía y recaudación neta se miden en 2040 contra el base. La recaudación está en billones de USD por año. "Al revés" es cuánto calienta llevar la palanca al otro extremo.

| Palanca | °C en 2100 | Enfría | Enfría en 2050 | Al revés | Precio energía | Gasto energía | Recaudación |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Precio del carbono | 2,70 | 0,612 | 0,105 | +0,038 | +36,1 % | +20,7 % | +5,48 |
| Residuos y fugas | 3,02 | 0,287 | 0,064 | | +0,1 % | +0,2 % | 0 |
| Crecimiento económico | 3,06 | 0,253 | 0,008 | +0,309 | −1,5 % | −3,0 % | +0,01 |
| Carbón | 3,08 | 0,235 | 0,031 | +0,048 | +3,9 % | +3,2 % | +0,67 |
| Eficiencia de edificios | 3,09 | 0,226 | 0,011 | +0,245 | −3,0 % | −5,4 % | +0,03 |
| Remoción natural | 3,17 | 0,143 | 0,025 | | 0 % | +0,1 % | 0 |
| Nueva tecnología | 3,18 | 0,136 | 0,001 | | −0,9 % | −0,5 % | 0 |
| Nuclear | 3,19 | 0,122 | 0,009 | +0,027 | −0,6 % | −0,2 % | −0,94 |
| Renovables | 3,20 | 0,107 | 0,016 | +0,108 | −3,4 % | −2,6 % | −0,80 |
| Población | 3,21 | 0,099 | 0,008 | +0,094 | −0,5 % | −1,5 % | 0 |
| Deforestación | 3,22 | 0,092 | 0,013 | +0,025 | +0,2 % | +0,1 % | 0 |
| Eficiencia del transporte | 3,23 | 0,080 | 0,003 | +0,025 | −0,9 % | −1,7 % | 0 |
| Remoción tecnológica | 3,24 | 0,075 | 0,007 | | +0,3 % | +0,4 % | 0 |
| Emisiones agrícolas | 3,24 | 0,069 | 0,022 | | 0 % | +0,1 % | 0 |
| Petróleo | 3,24 | 0,067 | 0,017 | +0,080 | +14,4 % | +8,6 % | +3,09 |
| Bioenergía | 3,25 | 0,066 | 0,014 | +0,042 | +3,9 % | +1,8 % | +0,62 |
| Gas natural | 3,29 | 0,021 | 0,010 | +0,007 | +8,9 % | +6,4 % | +1,18 |
| Electrificación del transporte | 3,29 | 0,017 | 0,004 | +0,002 | +0,1 % | −1,5 % | −0,02 |
| Electrificación de edificios | 3,30 | 0,011 | 0,002 | | +0,5 % | −0,2 % | 0 |

- Entre las palancas de política que enfrían más de 0,2 °C, solo la eficiencia de edificios abarata la energía. En 2100 el gasto es 27,6 % menor.
- Bajar el crecimiento deja el PBI de 2100 un 37,9 % abajo. El precio del carbono lo sube 3,9 %, en línea con el menor daño climático.
- El precio del carbono reduce 58 % las partículas finas en 2050 y el impuesto al carbón, 46 %. Gravar el gas las aumenta 18 %.
- Llevar las 13 palancas reversibles al extremo contrario da 4,63 °C.

Adentro de las palancas compuestas el reparto es desparejo. En residuos y fugas, los gases F aportan 0,130 °C, el CO₂ industrial 0,057, los residuos 0,055 y las fugas de metano 0,031. En agricultura, cultivos 0,057 y ganado 0,011. En remoción natural, bosques 0,091, biocarbón 0,034 y suelos 0,018. Gravar solo la bioenergía de madera enfría 0,096, más que gravar toda la bioenergía (0,066).

### Rendimientos decrecientes

| Precio del carbono (USD/t) | °C en 2100 | Enfría | Enfría cada 100 USD | Precio energía 2040 | Carbón 2060 (EJ) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 3,21 | 0,10 | 0,65 | +4 % | 119 |
| 60 | 3,04 | 0,27 | 0,49 | +12 % | 72 |
| 100 | 2,90 | 0,42 | 0,44 | +19 % | 53 |
| 150 | 2,80 | 0,51 | 0,35 | +26 % | 40 |
| 250 | 2,70 | 0,61 | 0,25 | +36 % | 27 |
| 600 | 2,58 | 0,73 | 0,12 | +48 % | 18 |
| 1.200 | 2,50 | 0,82 | 0,07 | +65 % | 12 |

Por encima de 250 se usa la segunda fase, que sube entre 2037 y 2047. En el base, el carbón de 2060 es 161 EJ.

Qué parte del efecto total se logra a mitad de recorrido (50 % sería lineal):

| Forma | Palancas |
| --- | --- |
| Se agota pronto | Gas 93 %, nueva tecnología 90 % (en su primer nivel), bioenergía 85 % |
| Decreciente | Precio del carbono 77 %, deforestación 77 %, carbón 71 %, petróleo 69 % |
| Levemente decreciente | Eficiencia del transporte 62 %, residuos 60 %, remoción tecnológica 59 %, eficiencia de edificios 58 % |
| Casi lineal | Renovables 54 %; agricultura, remoción natural, población y crecimiento cerca de 50 % |
| Creciente | Nuclear 36 % |

Con las 17 palancas al mismo porcentaje, el primer 20 % enfría 0,64 °C y el último 20 %, 0,15 °C.

| Esfuerzo parejo | 10 % | 20 % | 30 % | 40 % | 50 % | 60 % | 80 % | 100 % |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| °C en 2100 | 2,95 | 2,67 | 2,39 | 2,23 | 2,10 | 1,99 | 1,81 | 1,66 |
| Precio energía 2040 | +11 % | +18 % | +24 % | +29 % | +34 % | +39 % | +48 % | +58 % |

### Cuándo empezar

| Inicio de las 17 palancas | 2027 | 2030 | 2035 | 2040 | 2045 | 2050 | 2060 | 2080 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| °C en 2100 | 1,66 | 1,73 | 1,86 | 1,99 | 2,12 | 2,26 | 2,54 | 3,09 |
| Pico (°C) | 1,80 | 1,87 | 1,99 | 2,10 | 2,22 | 2,35 | 2,60 | 3,09 |

Empezando en 2041 se termina en 2,01 °C. Entre 2027 y 2040 cada año de espera suma 0,025 °C. Para que el pico tampoco pase de 2 °C, el último inicio probado que sirve es 2035.

Parte del efecto que se conserva si se empieza más tarde:

| Palanca | 2035 | 2040 | 2050 | 2060 | 2080 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bioenergía | 97 % | 93 % | 80 % | 61 % | 20 % |
| Residuos y fugas | 93 % | 88 % | 76 % | 60 % | 19 % |
| Emisiones agrícolas | 93 % | 88 % | 76 % | 62 % | 23 % |
| Carbón | 91 % | 85 % | 70 % | 52 % | 15 % |
| Precio del carbono | 87 % | 79 % | 63 % | 47 % | 15 % |
| Renovables | 85 % | 77 % | 61 % | 42 % | 7 % |
| Remoción natural | 88 % | 79 % | 61 % | 43 % | 11 % |
| Eficiencia de edificios | 80 % | 68 % | 46 % | 27 % | 3 % |
| Eficiencia del transporte | 79 % | 66 % | 42 % | 22 % | 1 % |
| Nueva tecnología | 83 % | 70 % | 40 % | 14 % | 0 % |
| Las 17 juntas | 88 % | 80 % | 64 % | 47 % | 14 % |

La eficiencia y la nueva tecnología están entre las que peor toleran la espera. Residuos y fugas y agricultura están entre las que mejor la toleran.

### Cuánto tarda en notarse

Años desde 2027 hasta alcanzar cada umbral contra el base.

| Palanca | −1 Gt/año | Mitad del recorte máximo | −0,05 °C | −0,1 °C | Mitad del enfriamiento |
| --- | ---: | ---: | ---: | ---: | ---: |
| Las 17 juntas | 1 | 15 | 11 | 14 | 43 |
| Precio del carbono | 2 | 18 | 16 | 23 | 45 |
| Precio del carbono aplicado en 1 año | 1 | 17 | 13 | 20 | 44 |
| Residuos y fugas | 4 | 16 | 21 | 30 | 38 |
| Carbón | 4 | 26 | 30 | 43 | 47 |
| Remoción natural | 6 | 15 | 34 | 54 | 43 |
| Emisiones agrícolas | 9 | 11 | 43 | nunca | 31 |
| Renovables | 11 | 16 | 39 | 68 | 41 |
| Eficiencia de edificios | 13 | 36 | 38 | 50 | 52 |
| Nuclear | 14 | 25 | 43 | 64 | 48 |
| Crecimiento económico | 15 | 45 | 40 | 51 | 56 |
| Nueva tecnología | 28 | 38 | 51 | 64 | 55 |

Aplicar el precio del carbono de golpe adelanta apenas 3 años el enfriamiento de 0,1 °C. Inferencia: la mayor parte de la demora viene del propio sistema.

**Rotación del parque.** Si se prohíbe en 10 años vender equipos a combustible para edificios e industria, las ventas llegan a 0 en 2037. Ese año todavía un tercio de los equipos instalados usa combustible, y en 2050 queda el 11 %.

**Remoción.** Con las dos palancas de remoción a fondo, los bosques capturan 0,7 Gt en 2040, 2,1 en 2050 y 5,0 en 2080. La captura directa pasa de 0,06 a 1,1 Gt entre 2040 y 2100. En 2100 todo junto ocupa 970 millones de ha, casi tres veces India, y la captura directa y la del océano cuestan unos 970.000 millones de USD por año.

### Qué queda si se abandona una política

Políticas activas de 2027 a 2040.

| Palanca | Año de mayor recorte | Años hasta perder la mitad | Año de mayor enfriamiento | Queda en 2100 |
| --- | ---: | ---: | ---: | ---: |
| Precio del carbono | 2040 | 10 | 2058 | 11 % |
| Carbón | 2040 | 13 | 2061 | 8 % |
| Petróleo | 2040 | 10 | 2078 | 22 % |
| Gas natural | 2040 | 1 | 2050 | 10 % |
| Renovables | 2045 | 13 | 2100 | 30 % |
| Nuclear | 2061 | 18 | 2086 | 28 % |

"Queda en 2100" compara con mantener la política para siempre. Un subsidio temporario a renovables deja en 2100 un recorte de 1,4 Gt/año. Inferencia: las plantas construidas y el aprendizaje perduran más que un impuesto. Si el precio del carbono dura hasta 2050, conserva 18 %.

### Interacciones

Se probaron los 171 pares. En 46 el efecto conjunto queda más de 0,005 °C por debajo de la suma y en 19 por encima. La razón es el efecto conjunto dividido por la suma.

| Par | Suma | Juntas | Razón |
| --- | ---: | ---: | ---: |
| Carbón + precio del carbono | 0,847 | 0,624 | 0,74 |
| Bioenergía + deforestación | 0,157 | 0,104 | 0,66 |
| Nuclear + nueva tecnología | 0,258 | 0,203 | 0,79 |
| Precio del carbono + eficiencia de edificios | 0,838 | 0,716 | 0,85 |
| Renovables + precio del carbono | 0,719 | 0,641 | 0,89 |
| Precio del carbono + residuos y fugas | 0,899 | 0,893 | 0,99 |
| Renovables + electrificación del transporte | 0,124 | 0,125 | 1,01 |
| Precio del carbono + deforestación | 0,704 | 0,759 | 1,08 |
| Bioenergía + precio del carbono | 0,678 | 0,758 | 1,12 |
| Gas + nuclear | 0,142 | 0,173 | 1,22 |
| Carbón + gas | 0,255 | 0,334 | 1,31 |

Las sinergias aparecen cuando una palanca tapa la salida que abre la otra. El precio del carbono suma 32 EJ de bioenergía en 2060, así que gravarla vale el doble.

| Grupo | Palancas | Suma | Juntas | Razón | °C en 2100 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Impuestos a carbón, petróleo y gas | 3 | 0,32 | 0,45 | 1,39 | 2,86 |
| Renovables, nuclear y nueva tecnología | 3 | 0,37 | 0,27 | 0,74 | 3,04 |
| Toda la oferta de energía | 8 | 1,37 | 0,92 | 0,68 | 2,39 |
| Eficiencia y electrificación | 4 | 0,33 | 0,34 | 1,00 | 2,98 |
| Toda la energía | 12 | 1,70 | 0,99 | 0,58 | 2,32 |
| Fuera de la energía | 5 | 0,67 | 0,68 | 1,02 | 2,64 |
| Las 17 de política | 17 | 2,37 | 1,65 | 0,70 | 1,66 |
| Las 19 | 19 | 2,72 | 1,72 | 0,63 | 1,60 |

El valor de una palanca depende del contexto. "Dentro de las 17" es lo que se pierde al sacarla del paquete completo.

| Palanca | Sola | Sobre el precio del carbono | Dentro de las 17 |
| --- | ---: | ---: | ---: |
| Precio del carbono | 0,612 | | 0,170 |
| Residuos y fugas | 0,287 | 0,281 | 0,270 |
| Carbón | 0,235 | 0,012 | 0,014 |
| Eficiencia de edificios | 0,226 | 0,104 | 0,016 |
| Remoción natural | 0,143 | 0,152 | 0,163 |
| Nueva tecnología | 0,136 | 0,071 | 0,003 |
| Renovables | 0,107 | 0,029 | 0,004 |
| Deforestación | 0,092 | 0,147 | 0,030 |
| Remoción tecnológica | 0,075 | 0,100 | 0,114 |
| Emisiones agrícolas | 0,069 | 0,075 | 0,083 |
| Bioenergía | 0,066 | 0,146 | 0,048 |

### Acciones de la vista avanzada

Se armaron 22 acciones con controles avanzados. Algunas agrupan varios controles.

| Acción | Sola | Sobre las 17 | Precio energía 2040 |
| --- | ---: | ---: | ---: |
| Eliminar el uso de fósiles en 40 años | 0,709 | 0,134 | +36,5 % |
| 100 % de electricidad limpia en 5 años | 0,449 | 0,032 | −10,8 % |
| Frenar nueva infraestructura fósil | 0,418 | 0,004 | +13,3 % |
| Norma de 10 t CO₂/GWh para generación | 0,412 | 0,008 | −17,8 % |
| Subir el precio del carbono a 1.200 (extra) | 0,204 | 0,106 | +65,1 % |
| Prohibir en 10 años equipos a combustible | 0,140 | 0,058 | +10,4 % |
| Saltos tecnológicos en renovables, almacenamiento y nuclear | 0,139 | 0,003 | −2,8 % |
| Subsidios máximos al hidrógeno | 0,129 | 0,021 | −0,7 % |
| Prohibir en 10 años transporte a combustible | 0,109 | 0,045 | +2,1 % |
| Alimentos de origen animal al 10 % de la dieta | 0,091 | 0,076 | 0 % |
| Subsidio a la captura en fósiles | 0,069 | −0,005 | +0,5 % |
| Desperdicio de alimentos al 10 % | 0,051 | 0,033 | 0 % |
| Subsidio a bioenergía con captura | −0,014 | −0,002 | +0,2 % |

La sinergia entre electricidad limpia y electrificación que promete la guía casi no se ve con los subsidios principales. Sí aparece con mandatos: exigir 100 % de electricidad limpia y prohibir las ventas a combustible enfría 0,93 °C, un 33 % más que la suma.

### Sensibilidad a los supuestos

Se llevaron 120 supuestos a sus dos extremos, de a uno.

| Sensibilidad climática | Base | Precio del carbono | 5 palancas | 17 palancas | Paquete de 1,5 °C |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 2,37 | 1,92 | 1,40 | 1,15 | 1,02 |
| 2,5 | 2,85 | 2,32 | 1,71 | 1,41 | 1,26 |
| 3 (defecto) | 3,31 | 2,70 | 2,00 | 1,66 | 1,48 |
| 3,5 | 3,75 | 3,06 | 2,28 | 1,90 | 1,70 |
| 4 | 4,16 | 3,41 | 2,55 | 2,13 | 1,90 |
| 5 | 4,94 | 4,06 | 3,06 | 2,56 | 2,31 |

El rango probable que cita la ayuda es 2,5 a 4. Con 2,5 alcanzan 3 palancas para bajar de 2 °C. Con 4 no alcanzan las 17.

Cambio en °C al llevar cada supuesto a su mínimo y a su máximo:

| Supuesto (mín. / defecto / máx.) | Base | 5 palancas |
| --- | --- | --- |
| Otros forzantes (−1 / 0 / +1 W/m²) | −0,54 / +0,54 | −0,56 / +0,57 |
| Fertilización por CO₂ (0,2 / 0,3 / 0,7) | +0,19 / −0,54 | +0,18 / −0,47 |
| Tope de fertilización (1,1 / 1,31 / 3) | +0,31 / −0,18 | +0,22 / −0,09 |
| Mezcla oceánica (0,7 / 1,05 / 1,3) | +0,24 / −0,13 | +0,14 / −0,08 |
| Productividad extra por IA (0 / 0 / 25 %) | 0 / +0,25 | 0 / +0,10 |
| Mercado de alcalinización oceánica (0,1 / 0,3 / 2) | 0 / 0 | +0,02 / −0,21 |
| Mercado de captura directa (0,1 / 0,3 / 2) | 0 / 0 | +0,02 / −0,16 |
| Aprendizaje de renovables (0,6 / 0,8 / 1) | −0,05 / +0,10 | −0,01 / +0,02 |
| Tierra para bosques (100 / 550 / 900 Mha) | 0 / 0 | +0,08 / −0,06 |
| Liberación de permafrost (0 / 0,5 / 1) | −0,02 / +0,01 | 0 / 0 |

Los recursos fósiles y el potencial eólico y solar mueven menos de 0,03 °C. Para el nivel del mar, el deshielo de Groenlandia suma hasta 0,48 m y el de la Antártida hasta 0,45 m.

| Daño económico | Base (°C) | Daño en 2100 | Daño acumulado (billones USD) | Evitado con 5 palancas |
| --- | ---: | ---: | ---: | ---: |
| Burke 2018 | 3,31 | 25,7 % | 7.164 | 1.769 |
| Burke 2015 | 3,10 | 56,9 % | 15.293 | 4.506 |
| Dietz y Stern | 3,35 | 25,1 % | 3.372 | 2.791 |
| Howard y Sterner | 3,39 | 13,1 % | 2.777 | 1.343 |
| Sin daño | 3,47 | 0 % | 0 | 0 |

El costo social del carbono es 5.880 USD/t con la tasa de descuento por defecto (0 %), 1.504 con 1 %, 690 con 2 % y 258 con 5 %.

## La mejor estrategia

La búsqueda es voraz: en cada paso agrega la palanca que más enfría sobre lo ya elegido. Solo minimiza la cantidad de palancas y no pondera costos.

### Menos de 2 °C

| Paso | Se agrega | °C en 2100 |
| ---: | --- | ---: |
| 1 | Precio del carbono a 250 USD/t | 2,699 |
| 2 | Residuos y fugas | 2,418 |
| 3 | Remoción natural | 2,264 |
| 4 | Impuesto a la bioenergía | 2,105 |
| 5 | Remoción tecnológica | 1,999 |
| 6 | Emisiones agrícolas | 1,918 |

Se probaron las 560 combinaciones de precio del carbono con otras tres palancas y ninguna baja de 2,105 °C. Con cinco, la pantalla redondea a 2,0. **La recomendación práctica es usar las seis** ([abrir escenario](https://en-roads.climateinteractive.org/scenario.html?v=26.12.0&p519=200&p39=250&p60=100&p417=100&p61=100&p67=100)). Una búsqueda más amplia encontró otros cinco conjuntos de seis debajo de 1,95, todos con precio del carbono, residuos y las dos remociones.

| Restricción | Palancas para bajar de 2 °C | Mínimo posible |
| --- | ---: | ---: |
| Ninguna | 5 | 1,66 |
| Sin remoción de CO₂ | 8 | 1,94 |
| Sin precio del carbono | 10 | 1,83 |
| Todas a media fuerza | imposible | 2,10 |
| Incluyendo acciones avanzadas | 4 | 1,22 |

Más palancas permiten aflojar cada una: 6 al 90 %, 8 al 76 %, 10 al 68 % o 17 al 59 %.

### Cerca de 1,5 °C

Con las palancas principales no se llega, ni siquiera sumando población y crecimiento (1,60 °C). Abriendo la vista avanzada:

- **1,48 °C con 9 acciones** ([abrir](https://en-roads.climateinteractive.org/scenario.html?v=26.12.0&p196=100&p198=100&p200=100&p519=200&p39=250&p55=0&p260=10&p60=100&p287=10&p417=100&p61=100&p67=100)): las seis anteriores más eliminar el uso de fósiles en 40 años, bajar los alimentos animales al 10 % y prohibir equipos a combustible. Sin la prohibición queda en 1,53 °C.
- **1,47 °C sin el corte forzado de fósiles** ([abrir](https://en-roads.climateinteractive.org/scenario.html?v=26.12.0&p519=200&p39=250&p41=1&p42=1200&p43=2028&p44=1&p60=100&p287=10&p417=100&p61=100&p67=100)): las seis, menos alimentos animales y un precio del carbono que llega a 1.200 USD/t en 2029. En 2030 la energía cuesta casi el triple que en el base.

### Comparación

| Escenario | °C 2100 | Pico | CO₂ neto cero | Precio energía 2040 (USD/GJ) | Mar 2100 (m) |
| --- | ---: | --- | ---: | ---: | ---: |
| Base | 3,31 | 3,31 en 2100 | nunca | 31,8 | 0,73 |
| Precio del carbono 250 | 2,70 | 2,70 en 2100 | nunca | 43,3 | 0,67 |
| 5 palancas | 2,00 | 2,00 en 2100 | 2075 | 46,4 | 0,60 |
| 6 palancas | 1,92 | 1,92 en 2100 | 2075 | 46,4 | 0,59 |
| 17 palancas a media fuerza | 2,10 | 2,10 en 2100 | nunca | 42,6 | 0,61 |
| 17 palancas | 1,66 | 1,80 en 2049 | 2055 | 50,3 | 0,56 |
| 17 palancas desde 2040 | 1,99 | 2,10 en 2060 | 2067 | 31,8 | 0,62 |
| 9 acciones | 1,48 | 1,78 en 2047 | 2051 | 56,1 | 0,54 |
| Alternativa con 1.200 USD/t | 1,47 | 1,71 en 2046 | 2051 | 68,6 | 0,53 |
| Máximo extendido (24 acciones) | 1,22 | 1,63 en 2036 | 2040 | 60,6 | 0,49 |

Todos estos escenarios cruzan 1,5 °C. El de 9 acciones vuelve a bajar de ese valor en 2097 y el máximo extendido en 2054. El paquete de seis depende de remover unas 11 Gt por año y deja la energía cara hasta fin de siglo. Con las 17, el precio vuelve cerca del base hacia 2060 y el gasto total en 2100 es 45 % menor que en el base.

### Reglas para jugar

1. Empezá por el precio del carbono. Los primeros 100 USD dan dos tercios de su efecto.
2. Sumá lo que no compite con él: residuos y fugas, remoción y agricultura.
3. Tapá la fuga hacia la bioenergía o la deforestación.
4. No gastes en subsidiar oferta limpia ni en gravar el carbón si ya hay un precio alto del carbono.
5. Si querés energía más barata a largo plazo, agregá eficiencia, y hacelo temprano.
6. Para acercarte a 1,5 °C, abrí la vista avanzada y probá el resultado con otra sensibilidad climática.

## Ideas para otras aplicaciones

- **Un solo número como marcador** y una línea base fija detrás de cada curva. La comparación está siempre a la vista sin pedirla.
- **Etiquetas en palabras sobre valores numéricos**, con el número a un clic. Sirve para tasas, presupuestos o niveles de servicio.
- **Resaltar desde el valor por defecto** deja ver de un vistazo qué se tocó y hacia dónde.
- **Repetir el último cambio** alternando antes y después ayuda en gráficos apilados, donde no entra la línea base.
- **El estado completo en la URL**, versionado, permite compartir y deshacer sin servidor.
- **Descomponer un resultado en factores multiplicativos**, como la vista de Kaya: gasto = usuarios × uso por usuario × costo por uso.
- **Referencias tangibles** en el eje, como la superficie de un país conocido.
- **Mostrar el aporte marginal.** Un ranking que se reordene según lo ya elegido evitaría sumar medidas redundantes. En-ROADS no lo tiene.
- **Una matriz de interacciones** entre pares de políticas, con color divergente para sinergias y superposiciones.
- **Curvas de "cuánto queda si espero"** para comunicar urgencia sin alarmismo.
- **Marcar el pico y la fecha de regreso** además del valor final.
- **Separar decisiones de supuestos** y dejar que el usuario mueva ambos, con un gráfico de tornado que los compare en la misma escala.

## Alcance

**Método.** Se extrajeron del cliente el cargador del modelo (generado con sdeverywhere), las listas de entradas y salidas y la configuración de la interfaz. Un programa en Node ejecuta el mismo WebAssembly que usa el navegador, con hasta tres instancias en paralelo. La batería completa tarda unos dos minutos y medio.

**Verificación.** Dos corridas iguales dan resultados idénticos. El carbón, el petróleo y el gas de 1990 coinciden con los datos históricos de la AIE incluidos en el cliente. En 2025 el modelo da 1,471 °C frente a 1,473 de NASA y 1,405 de HadCRUT5. Las emisiones de 2024 sin bioenergía son 56,8 Gt frente a 56,3 de la serie histórica. El base se muestra como +3,3 °C. El escenario de seis palancas (1,92 °C) abierto en el sitio oficial muestra +1,9 °C, con los seis deslizadores en su extremo.

**Límites.**

- No se inspeccionaron las ecuaciones compiladas ni se consultó la referencia técnica externa.
- "A fondo" depende del rango que eligieron los autores para cada deslizador. Comparar palancas mezcla su potencia física con esa decisión de diseño.
- Tres palancas (nueva tecnología, remoción tecnológica y deforestación) solo tienen año de inicio en el modo detallado. Para las pruebas de año de inicio se usaron equivalentes aproximados, con diferencias de hasta 0,004 °C.
- La búsqueda voraz no garantiza el óptimo global. Solo se confirmó de forma exhaustiva que no hay un conjunto de cuatro con precio del carbono debajo de 2 °C. Las 22 acciones avanzadas son una selección propia.
- La sensibilidad se midió de a un supuesto por vez.
- No se evaluaron los mapas. La descripción de la interfaz sale del código; en el navegador solo se contrastó un escenario.
- Los resultados describen el comportamiento de este modelo.

**Para repetirlo**, con el cliente descargado en `_rea_otros/enroads/client/`:

```
cd _rea_otros/enroads/sim
node build.cjs
node experiments.mjs
```

Los detalles están en `_rea_otros/enroads/README.md`. Los resultados quedan en `_rea_otros/enroads/results/`: `summary.txt` resume todo, `scenarios.json` trae la URL de cada escenario clave y `timeseries.csv` guarda sus series cada cinco años.
