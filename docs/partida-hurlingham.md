# Partida: Hurlingham, diciembre 2026 a enero 2027

Partida observada en https://www.munisim.com.ar/jugar/. Intendenta Ana, origen Radical, promesas “Calles sin pozos”, “Ni un basural” y “Luz en todas las cuadras”.

## Arranque, 1 dic 2026

HUD observado:

- Aprobación 54,0 %
- Presupuesto $6.628 M
- Control político 48,0 %
- Amenaza Relleno 25
- Año 1, trimestre “Ordenar la casa”
- Elección en 48 meses

Caja, hoja observada antes de decidir: recaudar unos $10.121 M y gastar unos $10.052 M. Concejo 10/20, mayoría 11.

## Decisiones de la jugadora

| Fecha HUD | Reclamo | Opción | Efecto visto |
| --- | --- | --- | --- |
| 1 dic → 4 dic | Calle inundable en William C. Morris (`historia-inunda-1`) | Destapar sumideros y limpiar zanjas | Caja −$31 M, aprobación 54,0 → 54,1, control igual |
| 4 dic | Club de Villa Santos Tesei por cerrar (`historia-club-1`) | Convenio: escuelas deportivas | El botón mostró −$36 M. Tras la animación el mes cerró solo |
| 1 ene → 3 ene | Tormenta en William C. Morris | Todas las cuadrillas a la calle | Caja $6.386 M → $6.159 M, aprobación 55,5 → 55,8, 2 días |
| 3 ene → 6 ene | Otra vez bajo el agua (`historia-inunda-2`) | Obra de desagües pluviales | Caja $6.159 M → $5.579 M, aprobación 55,8 → 58,0. El botón había mostrado −$441 M |
| 6 ene → 8 ene | Antena en Villa Santos Tesei | La opción no quedó registrada en pantalla | El reclamo salió de la bandeja. Caja $5.579 M → $5.575 M, aprobación 58,0 → 58,2 |
| 8 ene → 11 ene | Invitación del club (`historia-club-2`) | Ir y entregar las medallas | Aprobación 58,2 → 58,6, caja igual, 3 días |

La baja de $580 M al lanzar pluviales no coincide con el −$441 M del botón. En la retoma de enero la misma obra volvió a cobrar unos $441 M, y la diferencia de caja coincidió con rutinas del equipo resueltas esos días. La diferencia de la primera corrida queda como observación de ese tramo, que no se pudo repetir porque el avance no estaba guardado.

## Cierre de diciembre

El mes cerró solo al no quedar reclamos de mesa. Resumen observado:

- Fecha siguiente: 1 ene 2027
- Aprobación 55,5 % (+1,5 en el mes)
- Control 49,4 % (+1,4)
- Caja $6.386 M (−$242 M)
- Recaudación, coparticipación y fondos: +$10.178 M
- Sueldos y gastos: −$10.018 M
- Otros pagos: −$335 M
- Aprobación por gestión del gabinete: +1,1
- Control acomodado al gabinete: +0,4
- “Decidiste 2 · tu equipo resolvió 7”
- Quedaban 2 reclamos abiertos
- William C. Morris estaba a 3 puntos de ponerse verde

Diario *El Mirador de Hurlingham*, diciembre 2026, firma Ricardo Rodríguez:

- Titular: “Tormenta fuerte en William C. Morris: viento y granizo”
- “En William C. Morris mejora el humor: la gestión suma 3,9 puntos en el barrio”
- “Nuevo capítulo en William C. Morris: La calle que se inunda”

Aprobación por zona al guardar: Hurlingham 54,55, Villa Santos Tesei 54,58, William C. Morris 57,94. Las tres habían empezado en 54.

## Lo que resolvió el equipo

El guardado de diciembre registra estas rutinas, con montos ya indexados:

| Día | Reclamo | Quién | Opción | Caja |
| --- | --- | --- | --- | --- |
| 5 | Microbasural en Hurlingham | Rubén Vega | Limpiar, contenedores y cartel | −$22,4 M |
| 5 | Árbol con riesgo en William C. Morris | Rubén Vega | Extraer y plantar | −$12,2 M |
| 5 | Bache gigante en la avenida | Rubén Vega | Arreglo de urgencia | −$107,0 M |
| 5 | Tormenta: árboles caídos | Rubén Vega | Todas las cuadrillas | −$40,8 M |
| 6 | Autos abandonados en Villa Santos Tesei | Gustavo Ayala | Acarreo | −$10,2 M |
| 11 | Cuadras enteras sin luz | Rubén Vega | Cambiar todo a LED | −$142,7 M |
| dic | Tormenta: árboles caídos | Rubén Vega | Atender por orden de reclamo | sin gasto; aprobación zonal −1 |

Avisos del mes: Obras resolvió 6 rutinas, 5 bien y 1 a medias. Seguridad resolvió 1, bien.

Las dos decisiones de la jugadora, también en el historial:

- 1 dic, sumideros: −$30.582.188
- 4 dic, convenio del club: −$35.679.219

## Cadenas que sí se vieron

### Inundación

1. El 1 de diciembre llegó `historia-inunda-1` en William C. Morris. Se eligió sumideros, no la obra.
2. El catálogo agenda `historia-inunda-2` a los 30 días si se elige sumideros.
3. El guardado del 1 de enero ya tenía pendiente `historia-inunda-2`, `parentId` `ev6`, creada el día 30 del reloj.
4. El diario ya anunciaba el nuevo capítulo.
5. El 3 de enero la etapa 2 estaba en la bandeja: “Otra vez bajo el agua”, 3 días, en plazo.
6. La obra de pluviales no agenda etapa 3. La etapa 3 solo sale si se elige ayuda o esperar.
7. El 11 de enero Obras mostraba “Desagües pluviales · William C. Morris”, 8/75 días, 11 %, “Por el reclamo «Otra vez bajo el agua…»”.

Elegir sumideros alivió la caja y subió un poco la aprobación, y el problema volvió al mes siguiente. La obra cara cortó esa historia y dejó un frente de 75 días.

### Club

1. El 4 de diciembre se firmó el convenio.
2. El guardado dejó `historia-club-2` con `dueDay` 38.
3. El 8 de enero el juego avisó “Escaló: El club de Villa Santos Tesei te invita a su torneo”.
4. La bandeja lo mostró el mismo día, en Villa Santos Tesei, Desarrollo Social.
5. El panel decía “El club se salvó y te invita a entregar medallas.” Opciones: ir y entregar medallas, o mandar a un secretario.
6. Se eligió ir. El catálogo da +2 zonal y +4 al referente; el HUD global subió 0,4.

En pantalla la historia figuraba como 2/2. En el catálogo, `historia-club-2` es la etapa 3 de 3. Se informa el rótulo visto y el dato del catálogo.

### Corte de agua que escaló

1. En enero apareció `corte-agua`, “Corte de agua en pleno calor”, solo posible de noviembre a marzo según el catálogo.
2. El catálogo dice que si sigue pendiente 2 días, deriva `protesta-agua`.
3. El 11 de enero la bandeja tenía las dos cosas a la vez: el corte, urgente, 10 días, y “Cortan la avenida por el agua”, reciente, 2 días.
4. El aviso en el mapa fue “Escaló: Cortan la avenida por el agua”.

El padre no se cerró al aparecer el hijo. Si la protesta sigue pendiente 4 días, el catálogo agenda `nota-diario`. Esa nota no llegó a verse: la observación se cortó el 11 de enero.

### Tormenta y rutina

La tormenta nació el día 3 de diciembre y seguía abierta al cerrar el mes. El 1 de enero el panel la marcaba emergencia, 28 días, “ya te cuesta”. Resolverla con cuadrillas bajó la caja y subió un poco la aprobación.

Las rutinas no pidieron decisión. El secretario eligió y el mes cobró esas obras. Una respuesta a medias, atender árboles por orden de reclamo, restó aprobación en Morris.

## Retoma del 1 de enero, cliente 0.1.83

Al volver a abrir `/jugar/`, el cliente público ya era Beta 0.1.83. El avance del 1 al 11 de enero de la primera observación no estaba guardado: la partida retomó el cierre de diciembre. Se volvió a jugar enero desde ese guardado. Los reclamos de enero no repitieron la corrida anterior.

HUD al cargar: 1 ene 2027, aprobación 55,5 %, caja $6.386 M, control 49,4 %. El aviso de arranque decía 2 reclamos nuevos, 2 arrastrados y 5 de rutina.

| Fecha HUD | Reclamo | Opción | Efecto visto |
| --- | --- | --- | --- |
| 1 ene → 3 ene | Tormenta en William C. Morris | Todas las cuadrillas a la calle | Caja $6.386 M → $6.159 M, aprobación 55,5 → 55,8. El botón y el guardado coinciden en −$227 M |
| 3 ene → 6 ene | Otra vez bajo el agua | Obra de desagües pluviales | El botón mostró −$441 M. El aviso posterior mostró −$511 M y la caja quedó en $5.648 M. Aprobación 55,8 → 57,0 |
| 6 ene → 7 ene | Un puntero pide un favor, Villa Santos Tesei | Darle los planes | Caja $5.648 M → $5.617 M, aprobación 57,0 → 57,2, control 49,4 → 53,4 |
| 7 ene | Cupos de la colonia de verano | Sumar cupos con los clubes del barrio | El botón mostró −$52 M. Después de esta decisión el mes cerró solo |

La diferencia entre −$441 M del botón y −$511 M de la caja no es un segundo cobro de la obra. El guardado de enero registra la obra en −$441.256.849 y, en los mismos días, cinco rutinas del equipo: cerco, poda, dos semáforos y zoonosis. Esas rutinas suman unos $70 M. 441 + 70 ≈ 511.

El mes cerró solo el 7 de enero, al no quedar reclamos de mesa en ese momento. El resumen del cierre:

- Fecha siguiente: 1 feb 2027
- Aprobación 56,7 % (+1,2)
- Control 53,2 % (+3,9)
- Caja $5.750 M (−$636 M)
- Recaudación, coparticipación y fondos: +$10.393 M
- Sueldos y gastos: −$10.208 M
- “Aprobación: la gente se acostumbra a lo bueno” −0,9
- “Control político: se te escapa de las manos” −0,1

Diario: “La calle que se inunda: el municipio eligió «Ahora sí: obra de desagües pluviales»”.

Rutinas de enero, según avisos y guardado:

| Día | Reclamo | Quién | Opción | Caja |
| --- | --- | --- | --- | --- |
| 5 | Juegos rotos en una plaza de Morris | Rubén Vega | Cercar el juego roto | −$2,1 M |
| 5 | Poda del arbolado en Morris | Rubén Vega | Poda con hidrogrúa y cuadrilla | −$9,4 M |
| 6 | Semáforo en Hurlingham | Gustavo Ayala | Grúa hoy mismo y agentes | −$18,7 M |
| 6 | Jauría suelta en la plaza | Claudia Pérez | Operativo de zoonosis y castración | −$20,8 M |
| 6 | Semáforo en Morris | Gustavo Ayala | Grúa hoy mismo y agentes | −$18,7 M |

Avisos: Obras resolvió 2, 1 bien y 1 a medias. Seguridad resolvió 2, bien. Salud y Educación resolvió 1, a medias. Claudia Pérez seguía con honestidad 27. En este mes no apareció un sobreprecio suyo.

Al guardar el 1 de febrero:

- Aprobación zonal: Hurlingham 55,05, Villa Santos Tesei 56,05, William C. Morris 59,60
- Referentes: Valeria Paz 38, Graciela Silva 55, Javier Toledo 34
- Oposición de Marcela Vera: fuerza 41,6, mediática
- Obra de pluviales en Morris: 29 de 75 días
- Seguimiento agendado: `escandalo-planes` para el mes 4, por haber dado los planes
- Pendiente: `historia-club-2`. Al entrar a febrero el panel la marcaba con 24 días y “ya te cuesta”
- Bronca del gremio: 0

La primera observación de enero, en 0.1.82, había visto el corte de agua y la protesta. Esa cadena no volvió a salir en esta retoma. Queda como hecho de aquella corrida, no de esta.

## Estado al cortar la primera observación, 11 ene 2027

Este corte es de la primera corrida, en el cliente 0.1.82. Ese avance no quedó guardado.

HUD:

- Aprobación 58,6 %
- Presupuesto $5.575 M
- Control 49,4 %
- Relleno 27
- Elección en 47 meses
- Reclamos abiertos: corte de agua y corte de avenida
- Obras en curso: 1, pluviales en Morris, día 8 de 75

El `localStorage` todavía no reflejaba este tramo. Seguía el cierre del 1 de enero.

## Jugabilidad que dejó la partida

El mes no es una lista suelta de dilemas. Una decisión barata puede comprar tiempo y devolver el mismo problema. Dejar un corte de agua quieto fabrica una protesta, y la protesta puede fabricar una nota. La rutina la banca el gabinete, con costo de caja y con resultados desparejos. El cierre junta diario, plata, gabinete y lo que quedó abierto. La obra es la salida larga: gasta mucho, ocupa un cupo y avanza sola día a día.

Los números globales se mueven poco por decisión. El barrio sí se mueve: Morris pasó de 54 a casi 58 en diciembre, y el diario lo contó.
