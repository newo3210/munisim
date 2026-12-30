# Relaciones: gabinete, equipo, alianzas y origen

Estas notas cubren lo que mueve el mes además de las cadenas de reclamos. Los números de catálogo salen del bundle 0.1.82. Al retomar la partida, el cliente público ya estaba en Beta 0.1.83 (`jugar-CThfPA4h.js`). Se contrastaron los literales de piso de aprobación, delegación, referentes, Concejo, oposición, caja, pluviales y origen Radical: coinciden con 0.1.82. El resto de esta página sigue siendo catálogo y motor de 0.1.82, más lo observado en la partida.

## Qué fija el mes

La aprobación y el control no quedan donde los deja una decisión. Cada mes se acercan un 12 % a un nivel de fondo:

- aprobación de fondo = 50 + (gestión ponderada − 50) × 0,8 − 6 si hay déficit
- control de fondo = 50 + (peso político − 50) × 0,8

La gestión ponderada promedia la gestión de los cinco secretarios con la sensibilidad de cada área: Obras 1, Hacienda 0,3, Seguridad 1, Desarrollo Social 1,2, Salud y Educación 1,3.

El peso político promedia, en partes iguales, conexiones, territorialidad y lealtad del gabinete.

Las subas de aprobación de una decisión rinden la mitad. Las bajas pegan enteras. Arriba de 60, cada suba rinde menos.

En el cierre de diciembre el resumen mostró “Aprobación por gestión del gabinete: +1,1” y “Control acomodado al gabinete: +0,4”. Con las gestiones guardadas, el promedio ponderado da cerca de 52,5 y un piso de aprobación cercano a 52. La aprobación global estaba en 55,5: el fondo empuja despacio.

## Decisiones del equipo

Hay 10 reclamos de rutina. El catálogo sortea de 4 a 6 por mes. Al aparecer, el motor los delega al secretario del área.

El secretario tarda de 2 a 8 días según su velocidad. La calidad usa gestión 0,5, capacidad 0,25 y eficiencia 0,25. Resta 5 por cada reclamo por encima de 2. En rutina suma 12. El ruido es ±15.

- 58 o más: elige la opción de más valor y queda “bien”
- 42 o menos: elige la de menos valor y queda “mal”
- en el medio: elige una intermedia y queda “a medias”

Un mal resultado resta 1,5 de aprobación. Si la honestidad está bajo 35, hay 35 % de chance de sobreprecio del 50 % sobre el gasto, y 40 % de que a los 20 días salga `denuncia-corrupcion`.

En el guardado de diciembre, Claudia Pérez (Salud y Educación) tenía honestidad 27. Eso la deja dentro del umbral de sobreprecio. No se observó un sobreprecio suyo en ese mes.

El valor con el que el secretario ordena las opciones suma aprobación, control × 0,6 y el gasto dividido por 100 millones × 0,8. Por eso puede preferir una opción cara si sube mucho la aprobación, o una barata si el premio es chico.

Delegar un reclamo de mesa usa la misma fórmula. Mientras está delegado, el reclamo no vence y no dispara derivados por pendiente.

En diciembre la jugadora decidió 2 reclamos y el equipo resolvió 7. Obras: 6 rutinas, 5 bien y 1 a medias. Seguridad: 1, bien. La de a medias fue atender árboles por orden de reclamo, sin gasto, y restó aprobación en William C. Morris.

## Atributos del gabinete

La gestión visible pondera capacidad 0,35, eficiencia 0,35, velocidad 0,15 y resiliencia 0,15. Cada mes se recalcula con esos atributos, con el financiamiento del área y con ruido ±10. La gestión nueva es 70 % la anterior y 30 % ese cálculo.

Si la gestión de Obras, Seguridad o Salud y Educación baja de 45, sube el peso de baches, paro de recolectores, robos o guardia colapsada.

La cobrabilidad de las tasas parte de 0,6, suma 0,004 por punto de aprobación sobre 50 y 0,001 por punto de gestión de Hacienda sobre 50. Queda entre 0,3 y 0,85. Con Hacienda en 41, ese ajuste es chico.

Echar a un secretario cuesta control según conexiones y territorialidad, y aprobación según visibilidad mediática. Una lealtad baja agranda ese costo.

Al cerrar diciembre:

| Secretario | Área | Gestión | Honestidad | Velocidad |
| --- | --- | --- | --- | --- |
| Rubén Vega | Obras | 51,8 | 58 | 73 |
| Rubén Acosta | Hacienda | 41,0 | 40 | 47 |
| Gustavo Ayala | Seguridad | 54,1 | 36 | 58 |
| Raúl Martínez | Desarrollo Social | 52,1 | 63 | 43 |
| Claudia Pérez | Salud y Educación | 54,8 | 27 | 57 |

## Alianzas

### Concejo

Hurlingham usa 20 bancas y mayoría 11. El voto de un concejal es:

lealtad + (control − 50) × 0,4 + dificultad × 40

Vota a favor si eso llega a 50. En la votación real hay ruido ±6. Cada mes la lealtad vuelve un 12 % hacia la lealtad base de su bloque.

Negociaciones de catálogo: obra en su barrio ($90 M, +22 lealtad), cargo para un familiar ($8 M, +26 lealtad, −0,5 aprobación) y “te debo una” (+16). El cargo y el favor pueden generar una deuda. Esa deuda espera al menos 20 días y después tiene 2,5 % diario de cobrarse; se multiplica por 2,5 si la aprobación está bajo 40, y por 2 en año electoral.

Si no hay mayoría, se triplica el peso de “Un concejal traba una obra”.

Al 1 de enero el guardado tenía 20 concejales. La pantalla del 11 de enero, en la observación anterior, mostró oficialismo 8/8, aliados 2/3, vecinalistas 0/2 y oposición 0/7.

### Referentes

Arrancan con lealtad entre 38 y 72. Cada mes pierden 3. Desde 70 movilizan y suman 1,2 de aprobación en su zona. Debajo de 25, con probabilidad 0,4, pueden pasar a la oposición: −1,2 zonal y +4 de fuerza opositora. Vuelven desde 60.

Atenciones: mate (+6, gratis, 15 días), plata para el comedor ($25 M, +14, +1 zonal, 15 días) y puestos ($15 M, +22, +1 control, 30 días, con deuda).

En el guardado del 1 de enero: Valeria Paz 41, Graciela Silva 55, Javier Toledo 37. Ninguno llegaba a movilizar ni estaba en oposición.

Al cerrar enero, Valeria quedó en 38 y Toledo en 34: los 3 puntos de deriva mensual. Graciela siguió en 55. Ese mismo mes se eligió sumar cupos de colonia con los clubes en Villa Santos Tesei, y el catálogo de esa opción suma 3 de lealtad al referente de la zona. 55 − 3 + 3 = 55.

### Entorno

Seis personajes con relación inicial: jefe 65, vecina 50, delegado 45, empresario 50, periodista 45, opositor 25. Al retomar el 1 de enero la pantalla mostró Fernando Molina, Graciela Díaz, Ricardo Medina, Patricia Castro, Ricardo Rodríguez y Marcela Vera. En el guardado de diciembre el delegado, el periodista y el opositor todavía no tenían nombre propio.

Hacer caso a un consejo suma 9 de relación. Ignorarlo resta 9. Cada mes la relación vuelve un 5 % hacia la inicial.

En enero la opción de cuadrillas por la tormenta mostraba el consejo de Ricardo. Se eligió esa opción. Al cerrar el mes, el delegado pasó de 45 a 53,55: 45 + 9, y después el 5 % de vuelta hacia 45. La opción de chapas mostraba a Graciela y no se eligió. La vecina pasó de 50 a 41,45: 50 − 9, y después el 5 % de vuelta hacia 50.

Efecto mensual, según (relación − 50) / 50:

- vecina: hasta 0,8 de aprobación en su barrio
- periodista: hasta 0,4 en todo el distrito
- jefe: hasta 0,4 de control
- opositor: hasta 0,6 de fuerza, en contra

Si el delegado o el empresario bajan de 25, hay 25 % mensual de disparar `paro-recoleccion` o `medio-ataca`.

### Gremio

La bronca arranca en 0. Recortar gasto suma 3 por punto; aumentar resta 1. Cada mes se calma 6. En 25 el recorte se marca tenso. En 45 sale `gremio-asamblea`. En 70 sale `gremio-paro-recortes`. En diciembre la bronca estaba en 0, sin asamblea ni paro.

### Oposición

Fuerza inicial 40. En el guardado: Marcela Vera, 40,8, estrategia mediática. Cada mes crece 0,5, más 0,12 por cada punto de aprobación bajo 50, más 0,8 por referente opositor. Con probabilidad 0,8 × fuerza/100 actúa. Mediática pega en medios. Territorial resta 10 de lealtad a un referente y puede armar protesta. Institucional resta 6 de lealtad a tres concejales.

Negociar baja 10 de fuerza y 3 de control. Confrontar tiene éxito base 0,45 + 0,01 por punto de aprobación.

## Origen político

El origen modifica el arranque y suma o resta atributos del gabinete al generar secretarios. También fija un `eje` que solo se usa para la afinidad de los fondos.

| Origen | Arranque | Gabinete | Eje |
| --- | --- | --- | --- |
| Peronista | control +8, aprobación −3 | conexiones +10, territorio +12, lealtad +5 | −1 |
| Radical | aprobación +4, control −2 | honestidad +10, capacidad +6, territorio −8 | 0 |
| Libertario | caja ×1,35, aprobación +2, control −10, oposición +12 | eficiencia +10, redes +8, territorio −12, conexiones −6 | 2 |
| Republicano | caja ×1,6, control −5 | eficiencia +10, redes +6, territorio −5 | 1 |
| Izquierda | aprobación +5, control −6, caja ×0,75, deriva de referentes +2 | honestidad +8, territorio +8, ideología +10, eficiencia −6 | −2 |
| Independiente | aprobación +7, control −12 | carisma +8, honestidad +5, conexiones −8 | 0 |

La partida radical arrancó en 54,0 de aprobación y 48,0 de control, que es la base 50 más esos modificadores.

La partida Libertario de Ituzaingó, cliente 0.1.83, arrancó el 1 dic 2026 en 52,0 de aprobación y 40,0 de control. Eso es la base 50 más +2 y −10. La caja mostró $8.100 M. El catálogo de caja inicial es 6.000 millones y el origen multiplica por 1,35: 8.100. La oposición arrancó en fuerza 52, que es 40 + 12. Esos cuatro números del arranque coinciden con el catálogo. El gabinete visible no alcanza para comprobar los +10 de eficiencia: la pantalla del primer mes avisa que los rasgos pueden no ser exactos, y las gestiones de los cinco secretarios estaban en 50.

Nación y Provincia se sortean entre orígenes que pueden gobernar arriba. Independiente tiene `gobiernaArriba: false`, así que no sale en ese sorteo. Mismo id: fondo ×1,5. Distancia de eje 2 o más: ×0,5. Si no: ×1. El monto también se multiplica por 1 + (control − 50) / 100 × 0,5.

En esta partida Nación quedó Izquierda (eje −2) y Provincia Republicano (eje 1). Con Radical en eje 0, la distancia nacional es 2: opositor. La provincial es 1: neutral. Coincide con lo visto en la pantalla de Rosca.

En las plantillas con modificador de peso, el id del origen no aparece. El sorteo mira gestión, calles, control, mayoría, aprobación, estrategia opositora y lealtad media de referentes. El origen mueve esas variables al empezar.

## Protesta y diario

Esas plantillas tienen peso 0. Salen cuando otro reclamo queda abierto o cajoneado:

| Padre | Hijo | Días | Condición |
| --- | --- | --- | --- |
| `bache-avenida` | `protesta-bache` | 3 | pendiente |
| `protesta-bache` | `nota-diario` | 7 | pendiente |
| `corte-agua` | `protesta-agua` | 2 | pendiente |
| `protesta-agua` | `nota-diario` | 4 | pendiente |
| `marcha-inseguridad` | `nota-diario` | 5 | pendiente |
| `guardia-colapsada` | `nota-diario` | 4 | pendiente |
| `denuncia-corrupcion` | `nota-diario` | 5 | pendiente |
| `incendio-terreno` | `nota-diario` | 4 | cajoneado |

Ignorar la nota resta 4 de aprobación. Responder resta 1 y suma 1 de control. La pauta cuesta $55 M de referencia, suma 1 de aprobación y puede traer `escandalo-pauta`.
