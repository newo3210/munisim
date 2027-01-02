# MuniSim — notas de la investigación

Análisis del juego público en https://www.munisim.com.ar/. La primera pasada usó el cliente Beta 0.1.82. Al retomar la partida, el cliente público ya era Beta 0.1.83, y el 30 dic 2026 era Beta 0.1.109. El juego vive en `/jugar/`.

Estas notas separan tres tipos de hecho:

- **Observado en la partida**: HUD, bandeja de reclamos, cierre de mes y `localStorage` de las partidas jugadas en Hurlingham y en Ituzaingó.
- **Catálogo o motor**: literales extraídos del bundle `jugar-Dfv5aqPm.js` (0.1.82) y, para los catálogos que habían quedado a medias, del bundle `jugar-CThfPA4h.js` (0.1.83). Las reglas de elección, tasa, Concejo, gabinete y promesas salen de `jugar-C4kqwak3.js` (0.1.109).
- **Inferencia**: lectura que todavía no se contrastó con otra ejecución.

No hay árbol de habilidades. La mecánica es un simulador de mandato por turnos: reclamos, caja, gabinete, Concejo, obras y elección.

## Documentos

- [Persistencia y “base de datos”](persistencia.md): dónde se guarda la partida y qué hay del lado del servidor.
- [Mecánicas y cadenas](mecanicas.md): secretarías, eventos, derivados, follow-ups, historias y amenazas.
- [Relaciones](relaciones.md): gabinete, rutinas, alianzas, origen político y escalada a protesta o diario.
- [Partida de Hurlingham](partida-hurlingham.md): resultados de la simulación jugada el 29 dic 2026, incluida la retoma de enero.
- [Partida de Ituzaingó](partida-ituzaingo.md): arranque Libertario y primer año completo, con caja, metas, tasa, Concejo, gabinete y la fórmula de la elección contrastada.
- [La partida ideal](partida-ideal.md): plan para ganar la reelección, armado con unas 4.000 partidas simuladas en el motor 0.1.109.
- [Dificultad de cada municipio](dificultad-municipios.md): cómo se calculan las estrellas y qué cambia entre distritos.
- [Otros simuladores de gobernanza](otros-simuladores.md): juegos comparables y qué estudiar de cada uno.
- [Simuladores de políticas públicas con datos reales](simuladores-politicas-reales.md): relevamiento de herramientas aplicadas.
- [Epuyén: datos y simulación](epuyen-datos-y-simulacion.md): datos públicos del municipio y propuesta para capturar datos y simular políticas.
- [Sistema digital de Epuyén](epuyen-sistema-digital.md): propuesta para unir Mesa de Entrada, el tablero con mapa y las series públicas.
- [EpuyenSim](../epuyensim/README.md): interfaz de gestión con mapa satélite, HUD y hojas emergentes.
- [Catálogos rearmados](catalogos.md): entrevistas, diario, vecinos, tutorial, campaña, delegado y nombres, extraídos del cliente 0.1.83.

### Otros juegos analizados

Cada uno tiene su propio método y alcance. Los simuladores están en `_rea_otros/`.

- [Ingobernable](otros/ingobernable.md): reservas, inflación, expectativas y campaña.
- [Dynamic Social Democracy](otros/dynamic-social-democracy.md): desempleo, coaliciones y facciones en la República de Weimar.
- [Half-Earth Socialism](otros/half-earth-socialism.md): capital político y planificación global de energía y alimentos.
- [En-ROADS](otros/en-roads.md): peso y demora de cada palanca climática.

## Cómo se extrajo

1. Descarga del cliente público (`/jugar/`, bundles Vite, Phaser 3.90.0).
2. Extracción de catálogos embebidos en el bundle principal.
3. Partida real: Ana, Hurlingham, origen Radical, del 1 dic 2026 al 11 ene 2027.
4. Volcado de `localStorage` al cerrar diciembre.
5. Retoma del mismo guardado en el cliente 0.1.83, juego de enero y volcado al cerrar ese mes.
6. Segunda partida: Luis, Ituzaingó, origen Libertario, del 1 dic 2026 al 1 sep 2027. El resumen del guardado quedó en `extract/partida_ituzaingo_septiembre.json`.
7. Rearmado de los catálogos que la primera extracción no había podido evaluar.
8. Cierre del primer año de Ituzaingó en 0.1.109, con lectura del estado del motor en vivo. Resumen en `extract/partida_ituzaingo_t4.json`.
9. Ejecución del motor 0.1.109 fuera del navegador, verificada contra 36 meses jugados en el cliente, y 4.071 partidas simuladas en `_rea_munisim/sim/`.

El análisis estructural del bundle con REA quedó parcial: el archivo principal es grande y el grafo semántico no cubrió los catálogos. Los números de catálogo de estas notas salen de literales del JavaScript enviado, contrastados con la partida.

## Límites

- No hubo sesión de Google, así que no se leyó `/api/partidas` en la nube.
- El guardado local se escribe al cerrar el mes. El avance del 1 al 11 de enero de la primera corrida quedó en memoria y se perdió al recargar. La retoma partió otra vez del cierre de diciembre y sí dejó guardado el cierre de enero.
- Al salir de Hurlingham hacia otra partida, el cliente también escribió el estado del 1 de febrero. El volcado del cierre de enero sigue en `extract/partida_hurlingham_enero.json`.
- Al mirar el arranque de Ituzaingó, antes de decidir un reclamo, `munisim.partida.ituzaingo` todavía no estaba escrito. El guardado del 1 sep 2027 sí quedó, con fecha anterior a la inauguración de ese mismo día. El actual es el del 1 dic 2027.
- IndexedDB estaba vacío en esa sesión.
- Los montos del HUD ya vienen escalados al distrito y a la inflación. El catálogo suele estar en valores de referencia. En Ituzaingó Libertario la caja mostró $8.100 M, que coincide con 6.000 × 1,35. En Hurlingham Radical el saldo guardado de diciembre era 6.627.663.735, así que el distrito también mueve ese número.
