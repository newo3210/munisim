# Catálogos rearmados del cliente 0.1.83

La primera extracción dejó a medias entrevistas, diario, vecinos, tutorial, campaña, delegado y nombres. Esos literales se volvieron a leer del bundle `jugar-CThfPA4h.js`, buscando el comentario de cada módulo y el objeto que lo usa. Los JSON están en `_rea_munisim/extract/v083/`.

Los números de esta página son catálogo. No se contrastaron uno por uno en la partida, salvo donde se indica.

## Entrevistas

Archivo: `entrevistas.json`.

- Entre entrevistas: 3 meses
- 20 segundos por pregunta
- La imagen final es puntaje × multiplicador del medio × 0,3, con tope 5
- Rechazar la llamada: aprobación −1
- Quedarse en silencio: efecto −2
- Chance de oyente: 0,7
- Hasta 2 temas sorpresa
- Medios ficticios: Radio Conurbano 99.3, multiplicador 1, y Canal Metropolitano, multiplicador 2,5
- 12 temas, entre ellos inundación, sobreprecios, coima, ñoquis, recolección, sueldos, calles, dengue, calor, incendio, acusaciones y debate
- Si el intendente dice que no hay plata y la caja está holgada, se agrega la repregunta `mentiraPlata`

## Diario

Archivo: `diario.json`.

Al cerrar el mes se elige un medio ficticio: El Farol, El Mirador, Nuevo Rumbo o El Despertar de `{{municipio}}`. Hay 24 tipos de titular. El de más prioridad, más su magnitud, va de tapa. Debajo van 2 secundarios.

Prioridades vistas: obra insignia 12, catástrofe 10, promesa rota 9. El resto baja hasta prioridad 0.

En la partida de Hurlingham el diario de enero tituló la obra de desagües. Eso es observación, no una prueba de estas prioridades.

## Vecinos

Archivo: `vecinos.json`.

Al tocar un barrio salen 3 frases. Primero lo concreto: promesa, historia, reclamo, obra o referente. Siempre hay una del humor general. Aprobación alta: desde 60. Baja: hasta 35. Hay 16 grupos de frases.

## Tutorial

Archivo: `tutorial.json`.

El recorrido de la primera partida tiene 6 pasos: los tres números, la meta, el primer reclamo, lo que cambió, las acciones y el cierre de mes. Hay 15 consejos que aparecen una sola vez. En la segunda partida el tutorial no volvió a salir: `munisim.tutorial` ya estaba en el almacenamiento local.

## Campaña

Archivo: `campana.json`.

- Se eligen 3 promesas
- Cada cumplida suma 2,5 votos
- Cada rota resta 3 votos, solo en la elección
- Los últimos 6 meses son de campaña
- El aviso llega 12 meses antes
- El debate es 1 mes antes de la elección: 1,5 votos por punto de imagen, y no ir resta 4

Las 9 promesas del primer mandato son calles, basurales, luz, salud, plazas, cámaras, legado, caja y gestión limpia. La pantalla de Ituzaingó mostró esas mismas promesas.

## Delegado

Archivo: `delegado.json`.

Si se elige una localidad, el cargo es delegado municipal. No hay caja propia: el municipio gira una partida. La partida va de 0,6 a 1,3. Las obras grandes se piden al intendente. El día de la elección municipal se evalúa la gestión: aprobación 0,55, imagen del intendente 0,30 y control 0,15. Si el intendente baja de 45, el sucesor mantiene al delegado solo si la relación con el opositor llega a 55. Desde 68 el delegado puede quedar candidato a intendente.

En comunas de la Ciudad el mismo modo cambia los textos: jefe comunal, comuna y jefe de Gobierno.

Esta investigación no jugó el modo delegado. La pantalla de Ituzaingó sí ofreció “Todo Ituzaingó” como intendente, o una localidad como delegado.

## Nombres y elenco

Archivo: `nombres.json`. 15 nombres de mujer, 15 de varón y 60 apellidos, para personajes ficticios.

El elenco, `elenco.json`, confirma lo ya usado en las relaciones: seguir un consejo suma 9, ignorarlo resta 9, y cada mes la relación vuelve un 5 % hacia la inicial. La vecina mueve hasta 0,8 de aprobación zonal, el periodista hasta 0,4 global, el jefe hasta 0,4 de control y el opositor hasta 0,6 de fuerza.

## Amenaza y catástrofes

`amenaza.json`: inicial 25, superada bajo 40, desastre desde 70. Superarla suma 4 de aprobación, 3 de control y 3 de votos. Las cuatro amenazas siguen siendo relleno, cuenca, deuda y dengue.

`catastrofes.json`: probabilidad mensual 0,2, al menos 3 meses entre una y otra, día entre 3 y 18. Los desagües terminados bajan a la mitad el costo de temporal y sudestada. Siguen las 9 catástrofes ya anotadas.

## Lo que sigue abierto

- El modo delegado no se jugó.
- Nación y Provincia del arranque Libertario no se leyeron en pantalla.
- Los rasgos del gabinete del primer mes se muestran incompletos, así que el +10 de eficiencia del origen Libertario no quedó comprobado en la ficha.
- Estos JSON son del cliente 0.1.83. Los números de balance contrastados antes entre 0.1.82 y 0.1.83 seguían iguales; esta pasada no volvió a diffar cada catálogo rearmado contra el bundle viejo.
