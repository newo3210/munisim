# Ingobernable: dólares, expectativas y seis meses de campaña

[Ingobernable](https://ingobernable.aidev-gg.ar/) es un juego satírico de Estío Devs, creado por Gisella González. Gobernás la Argentina durante 45 meses en tiempo real con pausa: repartís el presupuesto, hacés obras, cuidás las reservas y negociás con gobernadores y facciones. Hay ocho presidentes inspirados en la historia reciente. Acá se usan los nombres que les da el juego.

Este análisis corresponde a la versión **1.3.8+e255fbd** para navegador y se apoya en **13.234 simulaciones con el motor real** del juego. Salvo que se indique otra cosa, los números son de dificultad Medio.

**Cómo leer las fuentes.** Las fórmulas y los umbrales salen de los catálogos del juego y del código compilado de su motor. Los resultados medidos se presentan como tales. Las interpretaciones propias están marcadas como inferencia.

## En una página

- **Sobrevivir es más difícil que ganar.** Con una gestión ordenada, quien llega a la elección y hace campaña gana casi siempre. De 160 partidas, 105 terminaron en reelección y 55 cayeron antes de votar.
- **Quedarse quieto no alcanza nunca.** Ninguna de las 336 partidas sin gestión ni campaña terminó en reelección. Las importaciones crecen solas y las expectativas suben más rápido cuando no hacés nada.
- **La campaña vale unos 18 puntos de voto.** Son seis meses con actos baratos en cada distrito. Con Domingo Fuenton alcanza para ganar el 65 % de las partidas sin haber gestionado nada.
- **La inflación y la brecha se retroalimentan.** Un salto de 30 puntos de brecha no mueve el voto ese día y cuesta 22,8 puntos a los 18 meses.
- **En Medio, los aplausos se olvidan y los golpes quedan.** De 10 puntos extra de aprobación quedan 1,2 al año. De 10 puntos perdidos siguen faltando 8,4.
- **Recaudar más rinde.** Subir los impuestos de 25 a 35 llevó la reelección del 80 % al 97 %. Eliminar las retenciones al agro la hundió al 23 %.
- **El agro y el turismo pagan las cuentas.** Sin obras, la reelección baja 29 puntos. Invertir solo en industria la deja en 2 %.
- **La mejor estrategia general ganó 150 de 150 partidas nuevas** con seis presidentes. Con estrategias propias, Alfinsín pasó de 0 % a 77,5 % y De la Rea de 0 % a 45 %.
- **Cada mandato extra es más duro.** En 48 partidas largas, la gestión ordenada ganó cuatro elecciones seguidas 2 veces y la mejor estrategia, 27.

## Cómo funciona

### Calendario y dificultades

Un mes dura 12 segundos a velocidad normal. Las legislativas son en el mes 22, la campaña empieza en el 39 y la elección es en el 45. El motor es determinista: la misma semilla y las mismas decisiones repiten la partida.

| Dificultad | Territorio | Qué agrega | Obras |
| --- | --- | --- | --- |
| Fácil | 6 regiones | Coparticipación automática | Plazo ×0,75 |
| Medio | 7 zonas (Buenos Aires y CABA separadas) | Coparticipación manual y cajas provinciales | Base |
| Realista | 24 distritos | Seis sectores sociales, jubilaciones, cuasimonedas, ATN e intervención federal | Costo ×1,3, plazo ×1,25 |

### La elección

```
voto local = 0,5 × aprobación local + 0,5 × satisfacción local + efecto del gobernador
voto nacional = promedio ponderado por población − 4 − 5 × mandatos extra
```

Se gana con 50 o más. Un gobernador oficialista con lealtad de 60 o más suma 4 puntos locales. Un opositor con rencor de 50 o más resta 5, y una lista propia del gobernador resta 4. La provincia de Buenos Aires concentra el 38 % del padrón y, junto con CABA, el 45 %.

### Aprobación y expectativas

Cada mes la aprobación cambia así:

```
+ 0,045 × (gasto social − expectativas)      acotado entre −25 y +10
− 0,06  × (inflación − 25)                   solo por encima de 25
+ 0,02  × (desarrollo − 50)
− 0,025 × brecha
+ 0,03  × (satisfacción − 50)                en cada distrito
+ 0,03  × (coparticipación − exigida)
```

El gasto social suma educación, salud y trabajo (y jubilaciones en Realista). El tope es asimétrico: gastar de más da como mucho 0,45 por mes y gastar de menos puede quitar 1,1.

Las **expectativas** son el gasto social que la gente reclama. El glosario del juego las describe como expectativas de inflación, pero en el motor no intervienen en los precios. Cada mes suman 0,1, más el 6 % de la distancia hasta el promedio entre el desarrollo máximo alcanzado y la educación, más 0,15 si la aprobación es 70 o más. Nunca bajan por sí solas y tienen techo en 95. Después de tres meses sin ninguna acción suman 0,2 extra por cada mes de inactividad, hasta 1,5. En una prueba de 18 meses llegaron a 71,4 sin actuar y a 56,4 actuando.

Durante el primer mandato y antes de la campaña, la aprobación que supera 52 pierde cada mes una parte del excedente: 0 % en Fácil, **26 % en Medio** y 3 % en Realista.

### Satisfacción del pueblo

En Fácil y Medio cada distrito tiene tres clases. La satisfacción objetivo es `50 + Σ peso × (valor − referencia)` y cada mes recorre el 20 % de la distancia.

| Clase | Qué la mueve (peso por punto, referencia) |
| --- | --- |
| Baja | Trabajo +2 (5), inflación −0,6 (30), desarrollo +0,3 (45), empleo +0,25 |
| Media | Seguridad +1 (15), inflación −0,5 (30), brecha −0,4 (10), impuestos −0,3 (25), empleo +0,1 |
| Alta | Presión de clase −2, impuestos −1,2 (25), retenciones promedio −0,8 (10), estabilidad +0,4 (60) |

La clase alta pesa entre el 5 % y el 20 % según la provincia, y la baja entre el 25 % en CABA y el 63 % en Formosa. Por eso subir impuestos cuesta poco en votos. Si un grupo pasa 4 meses debajo de 35, el reclamo escala a un corte de ruta o un cacerolazo y el grupo recupera 10 puntos de desahogo.

En Realista hay seis sectores. Los jubilados cuentan 2,5 veces su peso y los estudiantes 1,5. La jubilación real pierde medio punto porcentual por cada punto de inflación.

La **presión de clase** es el gasto social por encima de 48 más la mitad del desarrollo por encima de 58. Enoja a la clase alta y desgasta cada mes al campo, la derecha y los medios. Desde 7 habilita el evento "Con la mía".

### Dólares, inflación y estabilidad

**Dólares.** Entran por exportaciones y salen por importaciones, mantenimiento y fuga. Las importaciones crecen con el desarrollo y suman un 0,8 % por cada mes transcurrido. La brecha retiene hasta el 45 % de las exportaciones (0,25 puntos por punto de brecha). La corrupción se lleva una parte de lo generado, y la inflación, la brecha y las reservas abundantes alimentan la fuga del superávit.

| Variable | Cambio mensual |
| --- | --- |
| Inflación | +1,2 con balance de dólares negativo; −0,8 con estabilidad mayor a 60; +0,02 × brecha; +0,02 × deuda interna; −0,03 por punto de presupuesto de importaciones |
| Brecha | +2,5 con cepo; +1,5 con balance negativo; +0,06 × (inflación − 30); +2 en el mes de una emisión; −0,5 siempre; −1,5 más con balance positivo y reservas mayores a 60 |
| Estabilidad | +0,03 × (educación − 50); −0,03 × (inflación − 25); −0,035 × (corrupción − 30); −(0,4 + 0,35 × déficit de dólares), hasta −3; +0,02 por punto de salud; +0,015 por punto de seguridad; −0,06 × (30 − aprobación) |
| Corrupción | +0,1 siempre; +1 con cepo; −0,25 si desarrollo y educación llegan a 60 |
| Medios | +0,8 − 0,035 × corrupción; −2 con cepo |

La producción en pesos se divide por `1 + inflación/200`: con inflación 100 rinde dos tercios.

### Pesos

- Recaudación = PBI × impuestos efectivos × 2,4. Gasto = PBI × (presupuesto + coparticipación) × 0,8. Un punto de impuestos paga tres de presupuesto.
- Hasta 35 los impuestos rinden completos. Después crece la evasión: 40 rinde 37,6 y 50 rinde 41.
- Las retenciones convierten esa parte de las exportaciones en pesos, a 900 por dólar. Por encima de 35 aparece evasión. Arrancan en 10 para el agro.
- Lo que se gasta por encima de los ingresos se vuelve deuda interna, aunque haya pesos ahorrados. La ley de presupuesto amplía ese techo y permite cubrir parte del exceso con la caja.
- Presupuesto inicial: salud 22, infraestructura 20, educación 18, seguridad 15, trabajo 5, importaciones 0.

### Acciones

| Acción | Efecto | Espera |
| --- | --- | --- |
| Emitir | +5.000 pesos, +6 inflación, −4 estabilidad, +3 aprobación | 3 meses |
| Devaluar | +8 dólares, +10 inflación, −8 estabilidad, −8 aprobación. Cierra el 75 % de la brecha y suma 0,08 dólares y 0,12 de inflación por punto cerrado | 5 meses |
| Cepo | Consumo de dólares ×0,6 y fuga a la mitad. Cada mes +1 corrupción, −0,5 estabilidad, −2 medios | — |
| Auditar | −9 corrupción, −6 causas, −2 estabilidad. Cuesta 1,2 veces el PBI mensual (mínimo 4.000) | 6 meses |
| Mesa de diálogo | +12 estabilidad, −3 inflación. Cuesta 1,5 veces el PBI (mínimo 5.000) | Una por mandato |
| Deuda chica / media / grande | Recibís 5 / 10 / 45 y devolvés 10 / 25 / 100 a los 12 meses. La grande resta 10 de estabilidad, suma 8 de corrupción y recorta un 33 % la producción | — |
| Precios congelados (decreto) | −8 inflación y −2 por mes durante 3 meses; al terminar +6 | 12 meses |
| Intervenir el INDEC (decreto) | +2 aprobación y +0,5 por mes durante 6 meses; al terminar −6 y +3 causas | 24 meses |

Refinanciar una deuda la multiplica por 1,5. El FMI revisa cada 6 meses: pide reservas de al menos 25 y que presupuesto más coparticipación no pasen de 106. Aprobar da 14 dólares, +2 de estabilidad y −3 de aprobación. Fallar da −4 de estabilidad, +15 de brecha y +2 de aprobación. Después de cada revisión las metas se endurecen. A la tercera falla el Fondo cobra todo junto.

### Obras

Se paga el 20 % al firmar y el resto en cuotas. Cada nivel siguiente cuesta `(nivel + 1)^1,5` veces el primero.

| Rubro | Costo | Meses | Dólares/mes | Costo en dólares/mes | Neto | Empleo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Agro | 2.000 | 4 | 3 | 0,3 | 2,7 | 1 |
| Turismo | 1.500 | 6 | 1,5 | 0,2 | 1,3 | 2 |
| Conocimiento | 1.500 | 8 | 0,8 | 0,1 | 0,7 | 3 |
| Industria | 5.000 | 10 | 0 | 1,8 | −1,8 | 4 |
| Petróleo | 8.750 | 18 | 4 | 1,2 | 2,8 | 1,5 |
| Minería | 6.250 | 24 | 2,5 | 0,8 | 1,7 | 1,5 |

Son valores base; el rendimiento real depende de la lealtad, la brecha y el clima. La industria suma 30 % de producción en pesos. Las sinergias la abaratan: con energía propia en el mismo distrito su consumo de dólares cae 75 %, y con agro exporta algo. Ningún distrito arranca con Conocimiento: en los catálogos, solo lo habilita el evento "Nace un unicornio", que pide educación de 70 o más y al menos 25 de presupuesto educativo. Una obra sin fondos para la cuota se paraliza y a los 6 meses se abandona.

### Cómo se pierde

| Final | Condición |
| --- | --- |
| Colapso social | Estabilidad en 0 |
| Estallido social | Aprobación de 5 o menos durante 3 meses |
| Colapso económico | Reservas en 0 y 3 meses de balance negativo |
| Default | No pagar una deuda o el cobro del FMI |
| Golpe militar | Militares con 15 o menos durante 3 meses |
| Crisis federal | 3 distritos en rebeldía (lealtad 10 o menos) durante 3 meses |
| Juicio político | Causas judiciales en 100 |
| Colapso educativo | Educación menor a 20, o mayor a 90 con medios hostiles, durante 3 meses |

### Mapa de variables

```mermaid
flowchart LR
    O[Obras exportadoras] -->|+| D[Balance de dólares]
    DV[Desarrollo] -->|-| D
    D -->|-| B[Brecha]
    D -->|-| I[Inflación]
    D -->|+| E[Estabilidad]
    B -->|+| I
    I -->|+| B
    I -->|-| E
    E -->|-| I
    T[Impuestos y retenciones] -->|+| C[Caja en pesos]
    C --> O
    G[Gasto social] -->|-| C
    C -->|-| DI[Deuda interna]
    DI -->|+| I
    K[Corrupción] -->|-| E
    K -->|-| M[Medios]
    M -->|+| E
    G -->|+| A[Aprobación]
    X[Expectativas] -->|-| A
    DV -->|+| X
    I -->|-| A
    I -->|-| S[Satisfacción]
    G -->|+| S
    S -->|+| A
    CA[Campaña] -->|+| A
    GV[Gobernadores] --> V[Voto]
    A --> V
    S --> V
```

## Memoria, demoras y ciclos

### Cuánto dura cada golpe

Prueba controlada con Domingo Fuenton en Medio, sin eventos al azar. Cada caso se compara con una partida gemela sin tocar (6 semillas). Los valores son puntos de intención de voto.

| Intervención | Al instante | 3 meses | 6 meses | 12 meses | 18 meses |
| --- | ---: | ---: | ---: | ---: | ---: |
| Aprobación +10 | +5,0 | +2,0 | +0,9 | +0,6 | +0,6 |
| Aprobación −10 | −5,0 | −4,4 | −4,2 | −4,2 | −4,2 |
| Inflación +15 | 0 | −3,1 | −5,7 | −11,1 | −17,0 |
| Inflación −15 | 0 | +2,0 | +3,2 | +5,0 | +7,3 |
| Brecha +30 | 0 | −2,8 | −6,1 | −13,9 | −22,8 |
| Estabilidad −15 | 0 | −0,4 | −1,1 | −3,5 | −7,3 |
| Corrupción +15 | 0 | −0,2 | −0,5 | −2,2 | −5,0 |
| Medios −20 | 0 | 0 | 0 | −1,5 | −3,3 |
| Emitir | +1,5 | −0,9 | −2,4 | −5,8 | −9,9 |
| Cepo | +1,0 | +0,2 | −0,3 | −3,5 | −10,0 |
| Devaluar (brecha 10) | −4,0 | −5,3 | −6,4 | −8,4 | −10,3 |
| Deuda grande | 0 | −0,7 | −2,5 | −8,5 | −15,7 |
| Impuestos de 25 a 15 | 0 | +0,6 | +1,0 | +0,9 | −0,4 |
| Trabajo +10 | 0 | +2,2 | +3,4 | +5,2 | +6,0 |
| Salud +10 | 0 | −0,1 | −0,2 | +0,5 | +0,8 |
| Importaciones +10 | 0 | +0,2 | +0,9 | +2,6 | +5,2 |
| Obra de agro | 0 | 0 | +0,2 | +1,6 | +5,6 |

Hay tres formas de memoria. La aprobación alta se disuelve. La aprobación baja, la inflación y la corrupción se acumulan. Los daños económicos se amplifican: a los 18 meses, 15 puntos extra de corrupción cuestan 33 de estabilidad y 20 puntos menos de medios cuestan 34.

El cepo muestra el intercambio completo: a los 6 meses guarda 27 dólares más, y a los 18 solo 9, con 50 puntos menos de estabilidad.

### Cuándo conviene hacer cada cosa

Efecto sobre el voto final según el mes en que se toma la decisión (Medio, 6 semillas).

| Decisión | Mes 6 | 18 | 24 | 30 | 36 | 40 | 43 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Aprobación +10 | +0,2 | +0,5 | +1,8 | +3,2 | +3,9 | +3,3 | +3,3 |
| Inflación −10 | +9,8 | +10,1 | +9,1 | +6,8 | +3,8 | +2,0 | +0,6 |
| Obra de turismo | +6,5 | +1,8 | +1,8 | +1,7 | +0,1 | 0 | 0 |
| Trabajo +10 | +4,7 | +2,6 | +4,7 | +6,5 | +3,9 | +2,4 | +0,8 |
| Impuestos de 25 a 20 | −3,3 | −3,3 | −2,3 | +1,5 | +0,5 | +0,3 | +0,1 |
| Emitir | −4,0 | −6,4 | −6,2 | −4,1 | −2,1 | −0,5 | +0,6 |
| Devaluar | −6,5 | −5,5 | −4,5 | −2,8 | −2,1 | −1,4 | −2,2 |

Lo estructural rinde temprano y lo simbólico rinde tarde. En Fácil, donde la aprobación no se desgasta, los mismos 10 puntos valen entre 2 y 3 sin importar el mes.

### Ciclos de retroalimentación

- **Espiral cambiaria.** Más brecha trae más inflación, y la inflación por encima de 30 abre más brecha. Ambas empujan la fuga y pueden volver negativo el balance, que suma a las dos.
- **Estabilidad e inflación.** Con estabilidad mayor a 60 la inflación baja 0,8 por mes. Al cruzar ese umbral hacia abajo se apaga el freno. Un golpe de −15 a la estabilidad creció a −19 en 18 meses.
- **Corrupción y medios.** Con corrupción mayor a 23 los medios caen solos. Con 40 o menos restan 0,6 de estabilidad por mes, multiplican por 1,5 las pérdidas por inflación, corrupción y déficit, y contagian 0,25 por mes al resto de las facciones.
- **El costo de crecer.** El desarrollo y la educación suben las expectativas, las importaciones, la coparticipación exigida y la presión de clase. Diez puntos extra de educación dieron 5,2 de desarrollo y restaron 0,8 de voto a los 18 meses.
- **Las crisis llaman a más crisis.** La probabilidad mensual de un evento es 40 %. Sube 15 puntos con crisis cambiaria y 10 por corrupción alta, educación baja o medios hostiles, con tope de 50 %. Nunca pasan más de 4 meses sin uno.

### Demoras programadas

De 424 opciones en 136 eventos, 29 tienen un efecto diferido, casi siempre a entre 2 y 6 meses. El más largo es la carta "Uno a uno": −40 de inflación hoy y, 18 meses después, −40 dólares, +30 de brecha y +15 de inflación. Otros 18 eventos imponen un régimen temporal de entre 2 y 12 meses, y dos encadenan su reverso al terminar, como una guerra en Medio Oriente seguida de un yacimiento que hunde el petróleo.

## Actores y territorio

**Siete facciones.** Cada punto que gana una le quita 0,4 a su antagonista. Cuando el antagonismo es mutuo (izquierda y derecha, industria y ecologistas) se aplica dos veces y llega a 0,8. Con 85 o más dan un beneficio. Con 15 o menos son hostiles, y cinco pares arman un frente si ambos están en 25 o menos.

| Facción | Exige | Pérdida mensual si no se cumple |
| --- | --- | --- |
| Militares | Seguridad 15 o más | 0,6 |
| Campo | Retenciones al agro de 15 o menos | 0,6 |
| Industria | Infraestructura 20 o más | 0,5 |
| Izquierda | Salud + educación 40 o más | 0,5 |
| Derecha | Presupuesto + coparticipación 100 o menos | 0,8 |

El presupuesto inicial cumple las cinco y suma exactamente 100. Cualquier aumento sin recorte enoja a la derecha.

**Gobernadores.** Exigen una coparticipación de `14 + 0,12 × desarrollo`. Cada punto de diferencia mueve 0,12 de lealtad por mes, y la lealtad escala la producción del distrito entre 70 % y 100 %. El rencor sube 0,3 por punto faltante y 15 por pedido rechazado, y baja solo 0,5 por mes. Un dialoguista se vuelve opositor con lealtad menor a 20 y vuelve recién por encima de 85. Hay 19 tipos de pedido, que vencen a los 3 meses. El Congreso se calcula a partir de la alineación y la lealtad de los gobernadores.

**Legislativas.** Ganarlas permite elegir una carta entre tres (cuatro si cumpliste el compromiso inicial). Perderlas obliga a elegir un castigo, como un techo de 60 a la aprobación. Hay 13 cartas y 8 castigos.

**Campaña.** El discurso inicial tiene tres partes: una promesa (+3 a +5 de aprobación), un elogio (+8 a una facción o +2 de aprobación) y un culpable. La combinación que más aprobación da suma 13 puntos. Después, un acto por distrito y por mes suma 6 puntos locales y cuesta el 4 % del PBI mensual. Una promesa extra da +3 de aprobación y +4 de expectativas. El gasto electoral da +5 y cobra +8 de inflación después de votar. Culpar a la herencia da +6 y la mitad en cada uso siguiente. Una promesa incumplida resta 10 de aprobación y suma 10 de expectativas en el mandato siguiente.

**Clima.** Sequías, inundaciones, olas de calor y nevadas dependen de la zona y la estación. Se anuncian con 1 o 2 meses y una probabilidad de entre 30 % y 80 %. Una sequía deja las exportaciones del agro de esa zona en 55 %.

## Información visible y oculta

- **Siempre a la vista:** pesos, reservas, estabilidad, aprobación, inflación y brecha. La inflación aparece en la barra como una palabra ("BAJA" con 25), aunque el motor usa un número de 0 a 100.
- **Efectos resumidos:** en los eventos, las consecuencias se muestran con flechas. La guía del juego indica que también se avisa en cuántos meses llega un efecto diferido.
- **Causas explicadas:** "Últimos movimientos" atribuye cada cambio a una causa en lenguaje llano. El motor registra esas causas mes a mes.
- **Mapa por capas:** lealtad, caja, aprobación, votos, clima y contaminación, según la guía.
- **Cuentas regresivas:** los riesgos de derrota por racha avisan cuántos meses faltan, y al perder un diario señala la decisión que más pesó.
- **Dentro del motor:** los coeficientes, el desgaste de la aprobación por encima de 52, la regla de crecimiento de las expectativas, los pesos de cada clase y las probabilidades de los eventos. Un evento raro suma 12 puntos de voto ocultos.

## Simulaciones

### El jugador automático

La estrategia base, "ordenada", elige en cada evento la opción que más valora según la urgencia del momento. Invierte en agro, turismo, petróleo y minería entre los meses 1 y 30, sube trabajo para acompañar las expectativas, ajusta impuestos entre 25 y 35 para evitar déficit, gira 2 puntos más de coparticipación que lo exigido, audita con corrupción mayor a 45, presenta el blanqueo y hace campaña completa. Agrega un ajuste por presidente, como devaluar al asumir con Dudalde.

### Presidentes

Reelección en 20 partidas por celda en Medio, 12 en Fácil y 10 en Realista.

| Presidente | Dificultad | Aprobación inicial | Expectativas | Inflación | Meses sin gestión | Solo campaña | Ordenado sin campaña | Ordenado | Ordenado en Fácil | Ordenado en Realista |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Domingo Fuenton | 1 | 80 | 45 | 25 | 41,0 | 65 % | 100 % | 100 % | 100 % | 100 % |
| Cefelina Keshner | 2 | 55 | 50 | 36 | 19,2 | 0 % | 60 % | 85 % | 83 % | 20 % |
| Néstor Keshner | 3 | 30 | 32 | 24 | 26,0 | 20 % | 90 % | 100 % | 100 % | 80 % |
| Nemem Carlos | 3 | 55 | 55 | 20 | 24,7 | 0 % | 40 % | 70 % | 50 % | 0 % |
| Dudalde Eduardo | 4 | 55 | 40 | 28 | 18,4 | 0 % | 90 % | 100 % | 100 % | 100 % |
| Javier Milanga | 4 | 70 | 50 | 40 | 22,8 | 5 % | 55 % | 70 % | 100 % | 70 % |
| Ricardo Alfinsín | 4 | 70 | 68 | 80 | 10,6 | 0 % | 0 % | 0 % | 0 % | 0 % |
| Francisco De la Rea | 5 | 25 | 64 | 15 | 5,5 | 0 % | 0 % | 0 % | 0 % | 0 % |

Las expectativas iniciales anticipan mejor el resultado que la aprobación. Néstor Keshner arranca con 30 de aprobación y gana siempre; Alfinsín arranca con 70 y cae. Dudalde, marcado con dificultad 4, resulta de los más fáciles si se devalúa enseguida y se mantiene la coparticipación en 30, que le da +2 de estabilidad por mes. En los archivos del juego figura como oculto.

Evolución media con Fuenton: la aprobación cae de 80 a 57 en seis meses y queda cerca de 53 hasta la campaña, mientras la satisfacción sube de 56 a 76. En tres meses de campaña la aprobación pasa de 54 a 95.

### Peso de cada decisión

Se cambió una sola cosa por vez sobre la estrategia ordenada, con 48 partidas por variante (8 semillas en cada uno de los seis presidentes viables). La base gana el 83,3 %. Cada partida vale unos 2 puntos, así que las diferencias menores a 10 son poco concluyentes.

| Cambio | Reelección | Diferencia | Voto antes de campaña |
| --- | ---: | ---: | ---: |
| Emitir siempre que se pueda | 0 % | −83,3 | −27,6 |
| Obras solo de industria | 2,1 % | −81,2 | −16,9 |
| Juego sucio (sobornos, carpetazos, carteles) | 10,4 % | −72,9 | +2,7 |
| Retenciones al agro en 0 | 27,1 % | −56,2 | −7,2 |
| Cepo permanente | 39,6 % | −43,7 | −5,6 |
| Deuda grande al inicio | 41,7 % | −41,6 | −4,7 |
| Obras solo de petróleo y minería | 47,9 % | −35,4 | −4,7 |
| Sin obras | 54,2 % | −29,1 | −4,5 |
| Impuestos fijos en 18 | 58,3 % | −25,0 | −3,9 |
| Coparticipación 5 puntos debajo de lo exigido | 66,7 % | −16,6 | −1,9 |
| Vender todas las empresas | 68,8 % | −14,5 | −2,2 |
| Sin campaña | 68,8 % | −14,5 | 0 |
| Eventos al azar | 70,8 % | −12,5 | −3,3 |
| Obras desde el mes 15 | 72,9 % | −10,4 | +0,1 |
| Presupuesto congelado | 81,3 % | −2,0 | −6,7 |
| Gasto social 10 puntos sobre las expectativas | 83,3 % | 0 | +7,3 |
| Retenciones al agro en 30 | 87,5 % | +4,2 | +2,2 |
| Auditar desde corrupción 30 | 89,6 % | +6,3 | +2,8 |
| Doble ritmo de obras | 91,7 % | +8,4 | +1,3 |
| Presentar las tres leyes | 91,7 % | +8,4 | +3,3 |
| Impuestos fijos en 35 | 95,8 % | +12,5 | +3,0 |

El voto previo solo promedia a quienes llegaron al mes 38. Con juego sucio, los pocos sobrevivientes llegan bien parados y el resto cae por colapso social (36) o juicio político (6). Recortar la coparticipación provocó 9 crisis federales.

Las retenciones en 30 restaron 9,3 puntos de voto en la prueba controlada y ayudaron en partidas completas, donde las reservas finales pasaron de 235 a 603. La lectura más probable (inferencia) es que los pesos extra financian más obras exportadoras.

### Curvas de respuesta

30 partidas por punto.

| Impuestos fijos | 15 | 20 | 25 | 30 | 35 | 45 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reelección | 53 % | 67 % | 80 % | 93 % | 97 % | 97 % |
| Inflación final | 62,5 | 38,9 | 26,8 | 8,4 | 9,2 | 11,2 |

| Retenciones al agro | 0 | 10 | 15 | 25 | 35 | 50 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reelección | 23 % | 80 % | 87 % | 87 % | 90 % | 70 % |
| Reservas finales | 123 | 218 | 296 | 540 | 653 | 537 |

| Presupuesto de trabajo | 0 | 5 | 10 | 15 | 20 | 25 | 30 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Voto antes de campaña | 41,6 | 45,6 | 51,0 | 54,4 | 57,2 | 62,1 | 59,2 |
| Reelección | 93 % | 83 % | 87 % | 87 % | 90 % | 80 % | 80 % |
| Inflación final | 12,2 | 17,2 | 18,4 | 22,5 | 20,2 | 25,9 | 36,6 |

| Coparticipación sobre lo exigido | −8 | −4 | 0 | +4 | +8 | +12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reelección | 3 % | 87 % | 90 % | 90 % | 87 % | 83 % |

| Distritos con actos | 0 | 1 | 2 | 3 | 5 | 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Voto final | 59,3 | 65,9 | 68,8 | 70,4 | 72,0 | 72,8 |

Hacer actos solo en Buenos Aires aporta la mitad de todo lo que dan los actos. El gasto en trabajo compra votos de forma casi lineal hasta 25, pero la campaña tapa esa diferencia en el resultado.

## La mejor estrategia encontrada

Una búsqueda automática probó 42 variantes en la primera ronda y 37 en la segunda, con 30 partidas cada una, y combinó las mejores. Sobre la estrategia ordenada cambia cinco cosas:

1. Impuestos desde 30, con margen para subirlos hasta 35 si hay déficit.
2. Pasar 10 puntos de infraestructura a trabajo.
3. Auditar cuando la corrupción supera 35.
4. Presentar la ley de presupuesto (+6 de estabilidad y más margen de gasto) en lugar del blanqueo (+30 dólares y +4 de corrupción).
5. Retenciones al agro en 15, el máximo que tolera el campo.

Validación con semillas nuevas:

| Caso | Partidas | Reelección | Voto antes de campaña | Inflación final | Estabilidad final | Corrupción final |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordenada | 150 | 90,7 % | 52,5 | 19,8 | 65,1 | 45,5 |
| Mejor | 150 | 100 % | 60,2 | 6,3 | 94,0 | 30,2 |
| Ordenada sin campaña | 90 | 74,4 % | 52,3 | 18,4 | 65,6 | 44,7 |
| Mejor sin campaña | 90 | 98,9 % | 60,4 | 6,0 | 93,7 | 30,3 |
| Ordenada en Realista | 30 | 63,3 % | 46,1 | 33,2 | 53,2 | 49,1 |
| Mejor en Realista | 30 | 70,0 % | 55,7 | 26,7 | 73,5 | 32,2 |

En Realista la mejora es chica: 21 victorias contra 19. La búsqueda se hizo solo en Medio.

### Qué aporta cada pieza

Otras 90 partidas por variante, sin campaña para que no tape las diferencias. La base gana el 80 % y la estrategia completa el 97,8 %.

| Pieza | Reelección con esa pieza sola | Reelección con las otras cuatro | Voto previo sola | Voto previo sin ella |
| --- | ---: | ---: | ---: | ---: |
| Impuestos desde 30 | 92,2 % | 96,7 % | 55,0 | 60,6 |
| Auditar desde 35 | 88,9 % | 97,8 % | 54,8 | 58,2 |
| Retenciones en 15 | 88,9 % | 100 % | 54,5 | 60,2 |
| De infraestructura a trabajo | 85,6 % | 98,9 % | 57,3 | 56,5 |
| Ley de presupuesto | 84,4 % | 97,8 % | 53,5 | 59,7 |
| Referencia | 80 % (ninguna) | 97,8 % (todas) | 52,8 (ninguna) | 59,9 (todas) |

Cualquier pieza sola ayuda y ninguna es imprescindible. Las piezas se reemplazan entre sí. Sin el piso de impuestos, por ejemplo, el ajuste automático puede subirlos igual cuando hay déficit. El traslado a trabajo es lo que más votos suma y lo único que, aplicado solo, empeora la supervivencia.

Tres pruebas adicionales sobre la estrategia completa:

- **Sin obras** cae al 35,6 %, con 19 colapsos económicos. Recaudar más sirve porque financia inversiones exportadoras.
- **Con impuestos en 35** gana 90 de 90. Esa opción no estaba entre las que probó la búsqueda.
- **Con retenciones en 25** baja al 92,2 % aunque acumula más reservas. Por encima de 15 el campo se desgasta cada mes.

### Los presidentes difíciles

La estrategia general casi no sirve para los dos presidentes más difíciles: en 30 partidas gana el 6,7 % con Alfinsín y el 10 % con De la Rea. Para ellos y para Nemem se hizo una búsqueda propia, con 8 partidas por variante, y se validó en 40 partidas nuevas.

| Presidente | Reelección antes | Después | Meses antes | Después |
| --- | ---: | ---: | ---: | ---: |
| Alfinsín | 0 % | 77,5 % | 16,6 | 43,0 |
| De la Rea | 0 % | 45 % | 23,3 | 39,8 |
| Nemem | 77,5 % | 97,5 % | 42,8 | 44,7 |

- **Alfinsín:** devaluar al asumir y cada vez que la brecha pase 30 antes del mes 36, no usar cepo, conseguir reservas antes de cada revisión del FMI aunque haya que vender empresas o endeudarse, vender las empresas estatales, sumar 15 puntos a trabajo, impuestos desde 30, coparticipación 6 puntos sobre lo exigido y usar los decretos de precios congelados e intervención del INDEC.
- **De la Rea:** devaluar al asumir, vender la única empresa estatal, sumar 15 a trabajo y 10 a importaciones recortando 15 de infraestructura y 8 de educación, congelar precios, presentar blanqueo y presupuesto, impuestos desde 30 y coparticipación 6 puntos arriba.
- **Nemem:** sumar 10 a seguridad y 10 a salud recortando 15 de infraestructura, impuestos desde 30, cumplir con el FMI y cancelar la deuda apenas alcancen las reservas, convocar la mesa de diálogo con estabilidad menor a 80 y usar los dos decretos.

Con Alfinsín y De la Rea el gobierno sobrevive al límite: la estabilidad final promedio es 22 y 8,6. De la Rea cae por colapso social en 21 de 40 partidas. Con Nemem la receta deja un país más firme, con inflación de 10,5 contra 45 y estabilidad de 72,6 contra 30,1.

Vender las empresas, que en los presidentes fáciles restaba 14,5 puntos, forma parte de las dos estrategias de rescate.

### Varios mandatos seguidos

Cada reelección multiplica la producción por 0,9 y resta 5 puntos más de voto. El catálogo también prevé un multiplicador de 1,25 sobre la presión y ajustes de medios, corrupción, aprobación y estabilidad al asumir de nuevo. Algunas cartas y castigos pasan al mandato siguiente.

Porcentaje de partidas que ganaron cada elección, sobre 12 por fila:

| Presidente | Estrategia | 1.ª | 2.ª | 3.ª | 4.ª | Meses en el poder |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Fuenton | Ordenada | 100 % | 83 % | 42 % | 8 % | 128 |
| Fuenton | Mejor | 100 % | 100 % | 100 % | 58 % | 174 |
| Néstor Keshner | Ordenada | 100 % | 33 % | 0 % | 0 % | 79 |
| Néstor Keshner | Mejor | 100 % | 100 % | 92 % | 83 % | 176 |
| Milanga | Ordenada | 58 % | 0 % | 0 % | 0 % | 48 |
| Milanga | Mejor | 100 % | 83 % | 58 % | 42 % | 139 |
| Cefelina Keshner | Ordenada | 83 % | 25 % | 25 % | 8 % | 88 |
| Cefelina Keshner | Mejor | 92 % | 83 % | 67 % | 42 % | 148 |

En el primer mandato la diferencia entre ambas estrategias era de 9 puntos. En el cuarto es de 52. De las 46 caídas de la gestión ordenada, 38 fueron colapsos sociales. Con la mejor estrategia, 5 de las 21 caídas fueron derrotas electorales.

Una campaña moderada (solo actos en los dos distritos más poblados) dio resultados mezclados: ayudó con Fuenton y Cefelina y perjudicó con Néstor. Con 12 partidas por caso no alcanza para sacar una conclusión.

## Ideas para otras aplicaciones

- **Dos monedas que no se compensan.** Separar recursos que no se pueden convertir entre sí (dinero y tiempo, por ejemplo) muestra restricciones que un saldo único esconde.
- **Una meta que sube con el éxito.** Graficar el resultado junto a la expectativa que genera explica por qué mejorar no siempre conforma.
- **Mostrar la trayectoria de un efecto.** Una curva de "qué pasa en 3, 6 y 18 meses" revela decisiones que cambian de signo.
- **Umbrales dibujados sobre la serie.** Marcar el 60 de estabilidad o el 40 de medios anticipa cambios de régimen.
- **Causas en una frase.** Acompañar cada variación con su motivo es más útil que otro gráfico.
- **Cuenta regresiva antes de la falla.** "Van 2 de 3 meses" convierte un riesgo abstracto en una tarea.
- **Autopsia de la partida.** Señalar desde cuándo empeoró algo y qué decisión pesó más sirve para cualquier tablero de seguimiento.
- **Revisar que la ayuda coincida con el modelo.** El glosario describe las expectativas de una forma y el motor las usa de otra.

## Alcance

**Método.** El juego está hecho en Unity y compilado a WebAssembly. REA no admite la versión 108 de los metadatos IL2CPP, así que se leyeron con un script propio para ubicar los métodos del motor (`Arg.Sim.dll`) y se extrajeron los 20 catálogos JSON. Las fórmulas salen de esos catálogos y de una traducción aproximada del código compilado. Las simulaciones ejecutan el motor original en un Chrome sin ventana, sin conexión a internet.

**Verificación.** Los valores iniciales de Fuenton en Fácil coinciden con los vistos en el navegador: 12.000 pesos, 15 millones de dólares, estabilidad 85, aprobación 80, inflación baja y brecha 0 %. Dos corridas con la misma semilla dan resultados idénticos.

**Límites.**

- El jugador automático conoce los efectos exactos de cada evento y actúa todos los meses. Una persona juega con menos información y menos tiempo.
- No usa microdecisiones, bonos, preparación climática, estatizaciones ni la mayoría de las herramientas exclusivas de Realista.
- Las pruebas controladas parten de un único escenario. Los eventos forzados por el estado del país siguen activos y agregan saltos en los horizontes largos.
- Con 12 a 90 partidas por variante, solo las diferencias grandes son confiables. La búsqueda no garantiza el óptimo.
- Algunas fórmulas se reconstruyeron desde código compilado y pueden omitir casos particulares.
- En el navegador solo se revisó el comienzo de una partida. El resto de la descripción de la interfaz sale de la guía y el glosario del juego.
- Los resultados describen un juego satírico y no dicen nada sobre la economía real.

**Para repetirlo:**

```
cd _rea_otros/ingobernable/sim
node fetch.cjs
python setup.py
node experiments.cjs
node summary.cjs
```

Los detalles están en `_rea_otros/ingobernable/README.md` y el resumen completo en `_rea_otros/ingobernable/results/summary.txt`.
