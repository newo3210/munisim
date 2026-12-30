# Mecánicas y relaciones

## Qué organiza el juego

No hay árbol de habilidades. El mandato se organiza así:

- **Distrito y zonas.** Mapa isométrico. En Hurlingham la partida usó tres zonas: `0640801001` (Hurlingham), `0640801002` (Villa Santos Tesei), `0640801003` (William C. Morris). Los referentes al cierre de diciembre eran Valeria Paz, Graciela Silva y Javier Toledo.
- **Secretarías.** Obras y Servicios, Hacienda, Seguridad, Desarrollo Social, Salud y Educación. Cada una tiene asignación de gasto y un secretario.
- **Tres números del HUD.** Aprobación, presupuesto y control político.
- **Dock.** Reclamos, Acciones, Obras, Rosca, Gabinete, Caja.
- **Mandato.** 48 meses, metas anuales y trimestrales, elección al final.

Secretarías del catálogo, asignación de referencia:

| Id | Nombre | Asignación inicial | Sensibilidad |
| --- | --- | --- | --- |
| obras | Obras y Servicios | $3.040 M | 1 |
| hacienda | Hacienda | $855 M | 0,3 |
| seguridad | Seguridad | $1.330 M | 1 |
| desarrolloSocial | Desarrollo Social | $1.425 M | 1,2 |
| saludEducacion | Salud y Educación | $2.280 M | 1,3 |

En la partida, al cerrar diciembre, esas asignaciones ya estaban escaladas: obras $3.388 M, hacienda $962 M, seguridad $1.497 M, desarrollo social $1.604 M, salud y educación $2.566 M.

## Gabinete

Doce atributos: capacidad, honestidad, lealtad, ambición, carisma, conexiones, eficiencia, velocidad, resiliencia, ideología, territorialidad, visibilidad mediática.

La gestión visible del secretario pondera capacidad 0,35, eficiencia 0,35, velocidad 0,15 y resiliencia 0,15. Al cerrar diciembre:

| Secretario | Área | Gestión |
| --- | --- | --- |
| Rubén Vega | Obras | 51,8 |
| Rubén Acosta | Hacienda | 41,0 |
| Gustavo Ayala | Seguridad | 54,1 |
| Raúl Martínez | Desarrollo Social | 52,1 |
| Claudia Pérez | Salud y Educación | 54,8 |

Delegar pasa el reclamo al secretario. En enero, Rubén Vega figuraba con gestión 52 y varios reclamos encima.

Motor 0.1.109:

- La gestión avanza cada mes un 30 % hacia el valor de los atributos, con ruido de ±10. Un secretario nuevo arranca en 50.
- Despedir resta control (conexiones + territorialidad) × 0,05 y aprobación visibilidad × 0,025. Ambos se multiplican por 1 + (50 − lealtad) / 100.
- Hay tres candidatos por área y la terna se renueva cada mes. Sus rasgos tienen un error de hasta ±28.
- Reunión de gabinete: +8 de lealtad a todos, gratis, cada 20 días. Auditoría: $40 M de referencia y 10 días.
- Los reclamos delegados a quien se va vuelven a la mesa.

El entorno son seis personajes: jefe de gabinete, sociedad de fomento, sindicato, cámara empresaria, periodista y líder opositor. En esta partida: Fernando Molina, Graciela Díaz, Ricardo Medina. El periodista del diario es Ricardo Rodríguez, de *El Mirador de Hurlingham*.

## Origen político

Catálogo: Peronista, Radical, Libertario, Republicano, Izquierda, Independiente. Esta partida fue Radical: aprobación inicial +4 y control −2, más honestidad y capacidad, menos territorio.

La dificultad publicada quedó solo en Normal. Tranquilo y Exigente se sacaron en dic 2026.

## Eventos

Hay 160 plantillas.

| Grupo | Cantidad |
| --- | --- |
| Obras | 53 |
| Hacienda | 34 |
| Seguridad | 27 |
| Desarrollo Social | 19 |
| Salud y Educación | 14 |
| Ligados a un sujeto | 5 |
| Sin secretaría | 8 |
| Rutina | 10 |
| Peso 0 (no salen al azar) | 78 |
| Historias | 9 plantillas, 3 historias |

Las 10 de rutina son: `bache-avenida`, `luminarias-apagadas`, `arbol-caido`, `perros-sueltos`, `semaforo-apagado`, `arbol-riesgo`, `pedido-poda`, `autos-abandonados`, `microbasural`, `juegos-plaza`. El secretario las resuelve solo y el resultado entra al resumen del mes.

Ritmo de catálogo: 3 a 5 reclamos de mesa por mes, 4 a 6 de rutina, 1 a 4 días por decisión. Los dos primeros meses llegan con factor 0,6. Tope de pendientes de mesa: 3. Probabilidad mensual de sorteo extra: 0,7. Enfriamiento general: 3 meses.

Una decisión mueve el reloj unos días. Si no queda nada abierto, el mes cierra solo. Si quedan reclamos, se puede cerrar igual y pasan al mes siguiente.

## Cómo se conectan

Hay cuatro enlaces distintos.

### 1. Derivado por opción

Al resolver, si la plantilla tiene `derivados` con `si: "opcion:X"`, el motor agenda el evento hijo a `día actual + dias`. En el guardado queda `si: "siempre"` porque la opción ya se eligió.

### 2. Derivado por abandono

Si el reclamo sigue pendiente, o cajoneado, a los N días aparece el hijo. El padre puede seguir abierto. El hijo no se duplica en la misma zona.

### 3. Follow-up probabilístico

45 consecuencias `followUp` en 35 eventos. Al elegir, el motor tira `chance`. Si sale, agenda el evento para dentro de `inMonths`. Si falla y hay `latente`, reintenta al mes siguiente con esa probabilidad mensual. Varias opciones turbias apuntan a `escandalo-coima` o `escandalo-pauta`. En esta partida `followUps` quedó vacío: no se eligió ninguna de esas ramas.

### 4. Historias

Tres historias de catálogo, cada una con etapas:

| Historia | Etapa 1 | Continuación observada o de catálogo |
| --- | --- | --- |
| La calle que se inunda | `historia-inunda-1` | sumideros → etapa 2 a los 30 días; obra de pluviales corta la cadena |
| El club del barrio | `historia-club-1` | convenio o subsidio → invitación al torneo a los 35 días; negarse → el club cierra a los 20 |
| La plaza a oscuras | `historia-plaza-1` | no salió en esta partida |

La etapa 1 de una historia pide `vars.historiasActivas < 2`.

Además, 26 plantillas tienen derivados y hay 34 enlaces derivados. 18 de ellos son `si: "pendiente"`.

## Urgencia

Catálogo de pendientes:

- Amarillo a los 8 días, rojo a los 15.
- En verde y amarillo un reclamo abierto no resta aprobación.
- En rojo, cada día resta 0,03 en su zona.
- Cajoneado resta desde el primer día, multiplicado por 1,2.
- A los 2 meses sin atender ni delegar, vence y resta 2 de aprobación zonal.

## Aprobación

Catálogo:

- Subas de decisión rinden la mitad (`rindeDecisiones = 0.5`).
- Arriba de 60, cada suba rinde menos.
- Cada mes la aprobación y el control se acercan un 12 % a su nivel de fondo.
- El “humo” de publicidad y actos pierde 40 % de lo que queda cada mes.

Por eso un `+1` zonal no se ve como `+1` en el HUD global.

## Caja

Catálogo de referencia: saldo inicial $6.000 M, inflación mensual 2 %, coparticipación $5.500 M. La partida arrancó con $6.628 M por el escala del distrito.

Al cerrar un mes entran tasas, coparticipación y transferencias, y salen sueldos y gastos de las secretarías. Las decisiones del mes quedan como ajustes aparte.

Cierre de diciembre observado, con el historial guardado:

- Saldo al abrir el mes: $6.627.663.735
- Ingresos: tasas $2.758 M, coparticipación $6.197 M, transferencias $1.223 M. El resumen mostró +$10.178 M.
- Gasto de secretarías: −$10.018 M
- Otros pagos del cierre: −$335 M
- Resultado: −$242 M
- Caja final: $6.386 M
- Índice de precios: 1,02

Derrotas de catálogo: revuelta si la aprobación queda bajo 15 % dos meses; quiebra si la deuda supera la mitad de la caja inicial; intervención con caja en rojo tres meses; destitución si el control baja de 10.

Elección, literales del bundle 0.1.83:

- Salud de caja = clamp(0, 100, 50 + caja / (ingreso del mes siguiente × 2) × 50). Caja igual a dos meses de ingreso da 100. Caja en cero da 50. Caja negativa baja de 50.
- Índice = 0,5 × aprobación + 0,3 × control + 0,2 × salud.
- Votos = clamp(15, 85, 50 + (índice − 50) × 0,9 − (fuerza opositora − 50) × 0,2 − 2 por cada reelección + ajuste de votos).
- Categorías: paliza desde +15, cómodo desde +6, ajustado desde 0, derrota debajo de 0.

El bundle 0.1.109 conserva esa fórmula, y la encuesta en pantalla coincide con ella. El margen de cada categoría es votos propios menos votos del rival, y se gana con margen mayor que 0.

Ajuste de votos en 0.1.109:

- Promesa de campaña cumplida: +2,5, también en las encuestas.
- Promesa rota: −3, solo en la elección final.
- Debate, un mes antes: 1,5 votos por punto de imagen. No ir resta 4.
- Amenaza de fondo, resuelta hacia el mes 34: superada (menos de 40) +3 votos, +4 aprobación y +3 control; media −1 voto y −3 aprobación; desastre (70 o más) −5 votos, −6 aprobación y −3 control.
- Las legislativas del mes 24 usan la encuesta, sin castigo por promesas rotas, y reparten la mitad del Concejo en proporción.

Equivalencias en votos: 1 de aprobación = 0,45; 1 de control = 0,27; 1 de fuerza opositora = −0,2; $1.000 M en caja ≈ 0,4 con un ingreso mensual de $11.000 M.

La mejor jugada que sale de esa cuenta, y del primer año de Ituzaingó, es esta. Las simulaciones hasta la elección la amplían y corrigen en [La partida ideal](partida-ideal.md): hacer obras baratas con regularidad rinde, la promesa de luz es alcanzable con mucha caja y la Rosca pesa más que cualquier otra acción.

1. Dejar la caja por encima de cero. El déficit baja 6 puntos el piso de aprobación, y tres meses en rojo terminan en intervención.
2. No gastar la caja para subir una aprobación que ya está arriba de 60. Ahí cada suba rinde menos, y cada mes la deriva del 12 % la acerca al piso del gabinete. Las bajas pegan enteras.
3. Subir el control cuando la opción no trae escándalo. En esta partida el control arrancó en 40 y fue el número más bajo durante meses. Pesa 0,3 en el índice.
4. Terminar al menos una obra en el trimestre de “Primera obra” e inaugurarla con la mesa todavía abierta. El fondo llega, recortado si Nación o Provincia son opositoras.
5. Preferir un gasto de una vez frente a un gasto fijo mensual cuando la aprobación es la misma. Las secretarías ya suben solas con la inflación.
6. Cumplir las promesas a los vecinos. En el guardado de Ituzaingó quedaron 1 cumplida y 2 rotas.
7. Si el Concejo da la mayoría, los proyectos de ingreso propio suben la recaudación todos los meses. Subir la tasa recupera el atraso y también resta aprobación y control.
8. Hacer la reunión de gabinete cada vez que esté disponible. Es gratis y cada una suma unos 2,1 al control de fondo.
9. Elegir promesas de campaña de obras contadas, como una salita, dos plazas o dos centros de monitoreo. En Ituzaingó, calles y luz costarían decenas de miles de millones.
10. Negociar los votos que falten antes de mandar la tasa o los proyectos difíciles, y despedir secretarios después de esas votaciones.
11. Recuperar a los referentes opositores. Cada uno suma 0,8 de fuerza opositora por mes y resta 1,2 de aprobación en su zona.

En el 1 sep 2027 la hoja de caja proyectaba ingreso $10.949 M. Dos meses de ese ingreso son unos $21.900 M. Con caja de $4.757 M la salud queda cerca de 61, no de 100.

### Tasa

- Cada punto de suba resta 0,25 de aprobación y 0,1 de control. Se puede cambiar una vez cada 6 meses.
- La vota el Concejo con dificultad −suba/100. Si la rechaza, no se paga el costo.
- Cobro = 0,6 + 0,004 × (aprobación − 50) + 0,001 × (gestión de Hacienda − 50), entre 0,3 y 0,85.
- Desde 10 % por encima de la inflación aparece morosidad. El tope es 30 % por encima.
- Transferencias × (1 + 0,015 × (control − 50)).
- La vista previa de Caja no descuenta esos dos efectos. En Ituzaingó, +20 % rindió $431 M por mes contra $567 M anunciados.
- El reclamo “Actualización de tasa” aplica la suba completa por −4 de aprobación y −2 de control, sin votación.

### Nivel de fondo

- Aprobación de fondo = 50 + (gestión ponderada − 50) × 0,8, menos 6 con caja negativa. Pondera por la sensibilidad de cada área.
- Cada zona suma el bonus de obras, que satura hacia 12, y resta 0,12 por cada punto de calles rotas arriba de 15 %, hasta −6.
- Control de fondo = 50 + (promedio de conexiones, territorialidad y lealtad − 50) × 0,8.
- Las subas de obras, inauguraciones, referentes y pauta no pasan por el ×0,5 de las decisiones.

## Obras

33 tipos en 11 rubros. Máximo 4 obras en curso. Una opción `kind: "obra"` lanza el tipo en esa zona.

Desagües pluviales, catálogo: rubro agua, costo de referencia $420 M, 75 días, mantenimiento $4 M, obra grande. En la primera corrida el botón mostró −$441 M y la caja bajó $580 M. En la retoma de enero el botón volvió a mostrar −$441 M, el guardado cobró −$441.256.849 por la obra, y la caja bajó $511 M porque en esos mismos días el equipo resolvió rutinas. Al cerrar enero la obra iba 29 de 75 días.

Inaugurar cuesta $20 M de referencia y da +5 zonal, +1 global y +1 de control, sin el ×0,5. Por eso conviene lanzar obras chicas que terminen dentro del mes.

Calles y luz en 0.1.109:

- Cada cuadra pierde por mes 0,9 (calle) o 1,8 (avenida) más un azar de hasta 0,8. Está rota debajo de 30.
- El bacheo deja la cuadra en 75 y acelera el desgaste ×1,3. Cuesta $15,8 M por cuadra, hasta 30 por obra o 200 en modo masivo, uno a la vez.
- La promesa de luz cuenta solo cuadras sin alumbrado. Las luces quemadas no cuentan. Los postes cuestan $19 M por cuadra y se instalan en el acto.
- Un basural se limpia en el acto por $30 M, con 50 % de que vuelva. Intimar al dueño tarda 60 días.

## Rosca

Observado el 11 ene 2027: Concejo 10/20, mayoría 11, falta 1. Oficialismo 8/8, aliados 2/3, vecinalistas 0/2, oposición 0/7. Oposición de Marcela Vera, fuerza 41, estrategia mediática. Gobierno nacional de Izquierda y provincial Republicano.

En el arranque Libertario de Ituzaingó, el 1 dic 2026, el Concejo ya estaba 11/20, con mayoría. Oficialismo 8/8, aliados 3/3, vecinalistas 0/2, oposición 0/7. La oposición era Florencia Gómez, fuerza 52, mediática. Ese 52 coincide con la fuerza inicial 40 más el +12 del origen. La mayoría de arranque no se puede atribuir solo al partido: es otro distrito.

Proyectos de Concejo en catálogo: presupuesto participativo, endeudamiento, tasa de seguridad, arbolado, fotomultas, estacionamiento medido, seguridad e higiene, publicidad en vía pública, alquiler de predios. Son 9 proyectos.

Motor 0.1.109, montos de referencia:

- Un concejal vota a favor si lealtad + (control − 50) × 0,4 + dificultad × 40 llega a 50, con ruido de ±6. Su lealtad vuelve 12 % por mes a la base.
- Máximo 2 proyectos en trámite. La votación ocurre 15 a 25 días después de enviarlos.
- Negociar: obra en su barrio $90 M y +22; cargo $8 M, +26, −0,5 aprobación y un favor; “te debo una” +16 y un favor.
- Referentes: −3 por mes. Desde 70 suman 1,2 zonal; debajo de 25 pueden pasarse a la oposición y vuelven desde 60. Mate +6, comedor $25 M y +14 (cada 15 días), puestos $15 M, +22, +1 control y un favor (cada 30 días).
- Oposición: crece 0,5 por mes. Negociar da −10 de fuerza por −3 de control. Confrontar tiene probabilidad 0,45 + 0,01 × (aprobación − 50) + 0,005 × (50 − fuerza): si sale bien −14 de fuerza y +3 de control; si sale mal +8 y −3 de aprobación.
- Pauta: $70 M, +2 aprobación y −2 de fuerza, cada 15 días.

## Amenazas y catástrofes

Cuatro amenazas de fondo: relleno, cuenca, deuda, dengue. Cada una crece, tiene etapas y un colapso. El catálogo 0.1.83 marca nivel inicial 25, etapas en 0,12 y 0,42 del mandato, y límite en 0,7. En Hurlingham el HUD mostró Relleno 25 al empezar diciembre y 27 en enero. El guardado de diciembre dejó el nivel en 26,9. En Ituzaingó el HUD de arranque mostró Deuda 35. En 0.1.109 la amenaza se sortea y la deuda tiene su propio inicio en 35. Sube 1,2 por mes, baja 0,6 neto si la caja supera el 60 % de la inicial y sube 2,7 con caja negativa.

Catástrofes de catálogo: temporal, sudestada, tormenta, calor, dengue, incendio, marcha de jubilados, piquete, marcha de estudiantes. La tormenta puede dejar secuelas de árboles caídos y luminarias. En diciembre salió `catastrofe-tormenta` en William C. Morris y el diario la puso de titular.

## Acciones del dock

Vistas al inicio: lanzar obra, operativos, acto político, campaña publicitaria, proyecto al Concejo. Operativos de catálogo: tránsito, grúa, comercios, bromatología, obras, baldíos. Publicidad: redes $250 M, vía pública $600 M, TV y radio $1.500 M, valores de referencia.
