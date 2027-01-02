# Sistema digital de Epuyén: propuesta de unión

**1 ene 2027.** Propuesta de trabajo, no un plan de implementación aprobado. No autoriza despliegue, carga de datos reales ni cambios en los flujos actuales.

Este documento une tres piezas que hoy viven separadas:

- **Mesa de Entrada Digital** (`Epuyen Bot`): panel autenticado, WhatsApp e Inspectoría.
- **EpuyenSim**: tablero con mapa satelital, dock de seis pestañas y cifras públicas.
- **Datos y simulación**: series públicas de Epuyén y el diseño de un simulador de gestión.

La revisión contrastó el [estudio de integración](../../Epuyen%20Bot/docs/epuyensim-integration-study.md) con el código local. El estudio original está en inglés y describe factibilidad. Acá queda la propuesta en español, con los ajustes que salieron de esa revisión.

## Recomendación

Mesa de Entrada queda como el sistema que autentica al personal, recibe mensajes y registra decisiones. El mapa, el dock y las hojas de EpuyenSim entran a ese mismo panel.

La primera pestaña operativa es **Mesa de Entrada**. Un operador tiene que poder abrir un pedido, entenderlo, asignarlo y seguir el resultado sin perder la posición del mapa.

Una interfaz compartida no exige una base escribible compartida. Hay tres lecturas del municipio:

| Lectura | Qué muestra | Quién escribe |
| --- | --- | --- |
| **Operación** | Lo que el vecino avisó y lo que el área hizo | Personal autorizado, por organización, área y propósito |
| **Referencia** | Lo que publicó el municipio o la provincia, con fuente, período y revisión | Carga revisada; el origen público no habilita republicar cada campo |
| **Escenarios** | Lo que podría pasar bajo supuestos explícitos | Nadie modifica la operación; una proyección no se publica como resultado real |

Conviene portar las vistas al panel Next.js. Incrustar la app Vite dejaría dos sesiones y dos navegaciones, y haría más difícil verificar el permiso de cada capa. Llevar la mensajería al simulador duplicaría el worker, los controles de acceso y el historial.

## Qué hay hoy

### Mesa de Entrada Digital

El panel ya tiene login de operador, áreas, conversaciones por área y el circuito de Inspectoría: registro de mascotas por WhatsApp, actuaciones y un mapa Leaflet del padrón.

Las páginas generales de inbox, pobladores y tareas muestran un estado vacío. El worker de entrada está condicionado al registro de mascotas: si ese flujo está apagado, no procesa el mensaje. Todavía no hay un ciclo general de solicitud con dueño, plazo y resultado.

El roadmap marca las fases 1 a 7 como no iniciadas. En la rama revisada ya existen piezas de fundación, canal e Inspectoría. Esas casillas no describen el código actual.

### EpuyenSim

El HUD copia la disposición de MuniSim: indicadores arriba, mapa al centro, franja de reclamos abajo, seis teclas y hojas emergentes. El mapa es satelital, con OSM e híbrido. Se pueden marcar puntos y dibujar áreas.

La pestaña Reclamos dice `sin dato real`. Un dibujo en el mapa no es un incidente verificado. Obras muestra montos publicados y deja el avance físico como faltante.

Hay dos caminos de datos. El tablero público sale de `conjunto_publico`. Notas, avisos, capas, marcas y polígonos se leen y escriben desde el navegador con la clave anónima. Esa conexión compartida no equivale a un login individual.

La siembra (`sembrar.mjs`) lee `MuniSim/epuyen/datos/` y convierte un valor numérico vacío en cero. `exportar-tablero.ts` también publica constantes curadas, entre ellas normas y el presupuesto 2027. Reemplazar un CSV no garantiza que cambie la cifra en pantalla.

### Datos y simulación

`epuyen/recolectar.py` arma series públicas: ejecución fiscal, coparticipación, personal, censo, clima, focos de calor e índice del Concejo. Cinco archivos se transcribieron a mano: presupuesto 2027, Concejo 2026, tarifas, obras y turismo.

Hay una segunda copia en la carpeta suelta `epuyensim/`, junto al recolector y a `docs/diseno.md`. Esa copia no incluye el HUD. El repositorio GitHub `newo3210/epuyensim` respondió 404 en esta revisión; el estudio original había visto un repositorio vacío. En ambos casos la fuente usable es la copia local.

`MuniSim/epuyensim/` y `MuniSim/epuyen/` siguen fuera del historial de git. El HEAD del repositorio no las reproduce.

El diseño de simulación pide caja semanal, reclamos por barrio, partes de calles y escenarios de regalías, aportes, paritaria e incendio. Faltan caja, deuda, recaudación y el registro interno de reclamos. El motor todavía no existe.

## Dónde se cruzan

El simulador reserva el lugar de los reclamos y no tiene el registro detrás. Mesa de Entrada tiene mensajes y todavía no tiene el ciclo municipal de un pedido. El HUD tiene la cáscara de gestión. Los datos públicos tienen la referencia histórica.

El piloto útil es el cruce de esas faltas: un aviso real o ficticio entra por WhatsApp, Mesa lo toma, el mapa muestra el lugar cuando hay permiso, y el resto de las pestañas espera datos propios.

## Experiencia del operador

Se conservan los indicadores superiores, el mapa central, la franja inferior, las seis teclas y las hojas que se cierran. Siempre visibles: área activa, modo, fecha y última actualización correcta. Abrir una hoja conserva zoom y filtros. La lista tiene que servir sin teselas, con teclado y en pantalla angosta. Hace falta un estado explícito para sin permiso, sin dato, dato viejo y cero resultados.

Mesa hoy usa barra lateral y páginas. El HUD usa mapa a pantalla completa. Antes de portar hay que decidir si esa cáscara reemplaza el panel actual o convive como vista de trabajo. Inspectoría ya tiene un mapa Leaflet con OSM. Conviene un solo componente de mapa, con capas distintas para el padrón y para los reclamos.

1. **Reclamos → Mesa de Entrada.** Primero los pedidos sin dueño, el más antiguo arriba; después los asignados y los vencidos. Cada fila muestra referencia, categoría, área, responsable y tiempo transcurrido. Elegir una fila o un marcador autorizado abre el mismo caso. Un pedido sin ubicación sigue en la cola. Identidad, historial y adjuntos se abren solo en el detalle autorizado.
2. **Acciones.** Tomar, transferir con motivo, crear tarea, pedir un dato y resolver con resultado. Una marca en el mapa puede abrir un borrador. Las acciones hipotéticas de política quedan en modo escenario.
3. **Obras.** Varios avisos pueden apuntar a una intervención. Aviso vecinal, orden de trabajo, convenio publicado y avance medido quedan separados. Cerrar una orden no cierra solo cada conversación.
4. **Concejo.** Se conservan el arco de bancas, el desglose de votos y la navegación de normas. Una decisión se enlaza a una página o artículo revisado, con fecha, vigencia y modificaciones. El conteo de votos no prueba por sí solo que la norma esté vigente.
5. **Gabinete.** Carga por área, transferencias pendientes y plazos. Los nombres visibles se atan a identificadores de área aprobados. Un título de gabinete o una capa dibujada no otorga acceso.
6. **Caja.** Separar presupuesto aprobado, ejecución devengada, caja confirmada y caja proyectada. Cada cifra lleva período y unidad. Una partida aprobada no es dinero disponible.

## Piloto: alcantarilla tapada

Un vecino manda foto y ubicación por WhatsApp. El operador ve el mensaje en la cola autorizada, confirma el lugar del problema y abre el pedido. Un segundo vecino avisa la misma obstrucción. El personal une ambos avisos a una intervención, sin fusionar personas y sin mostrar una conversación al otro vecino.

Mesa transfiere la intervención a Obras. Hasta la aceptación, el dueño anterior sigue a cargo. Un rechazo vuelve con motivo. La cuadrilla registra el resultado. Mesa revisa la evidencia, responde por separado y cierra cada pedido.

El tablero distingue **dos avisos, una intervención y dos resultados de notificación**. Un envío fallido queda visible y se puede reintentar sin repetir la orden de trabajo. Tomar un pedido no requiere IA, tesorería ni coordenada. Si falta la ubicación, el pedido sigue en la bandeja.

Para medir carga de cuadrilla se cuenta una intervención. Para medir atención se cuentan dos solicitudes.

## Permisos y dominio

Estas fronteras son de diseño. Todavía no son tablas ni rutas.

- Un canal de contacto no prueba identidad. Un hilo puede tener varios pedidos; un pedido puede citar varios mensajes. El contacto queda provisional hasta que el personal verifica. Nombre, teléfono o una lectura automática no alcanzan para fusionar fichas.
- Un **pedido** tiene área, responsable, estado, plazo, geometría opcional del incidente e historial. Una **intervención** agrupa pedidos relacionados. Una **tarea** registra trabajo asignado y evidencia. Los vínculos usan identificadores estables. La referencia pública es distinta del identificador interno. Esto no constituye un expediente electrónico legal.
- El ruteo mira línea y servicio antes de entrar al registro de mascotas. Inspectoría conserva su sesión. Un mensaje dudoso va a Mesa humana. Los eventos del proveedor se deduplican. Crear una tarea y reintentar un envío tienen que ser idempotentes. Tomar, transferir y cerrar son transiciones SQL atómicas, con estado esperado, bloqueo e historial de solo alta. Dos tomas simultáneas dejan un dueño y un conflicto visible.
- Hay un solo login de personal. Servidor y base comprueban organización, membresía activa, rol y área en listas, detalles, conteos, archivos y avisos en vivo. Mesa ve la entrada autorizada. El área receptora ve el resumen de la transferencia hasta aceptar, y después solo el detalle necesario. La gestión ve agregados por defecto. Un título de administrador no implica acceso irrestricto a datos de vecinos.
- Teléfono, DNI, nombre, domicilio exacto y adjuntos quedan fuera de marcadores compartidos, URLs, analítica, logs y entradas de escenario. La coordenada exacta del incidente queda para personal autorizado. En mapas agregados se suprimen los grupos chicos. Los archivos van a almacenamiento privado con enlaces de vida corta. Retención, corrección y revisión de acceso se definen con el municipio según la Ley 25.326 antes de usar envíos reales.

El tablero compartido actual de EpuyenSim no puede recibir fichas privadas. Ocultar un dato en la pantalla no alcanza.

## Datos públicos reutilizables

La fuente de partida es `MuniSim/epuyen/datos/`, la que usa la siembra del HUD. Hay que compararla con la copia suelta y elegir una versión canónica.

- `fuentes.csv` guarda URL y fecha de extracción. `fiscal_resumen.csv`, `fiscal_detalle.csv`, `coparticipacion.csv` y `personal.csv` sirven para comparar años. Primero se filtra el municipio. Los cortes fiscales acumulan desde enero: el segundo trimestre es T2 menos T1, solo con clasificaciones y períodos compatibles. Un corte faltante no es cero. Transferencia bruta, retención e ingreso devengado son medidas distintas.
- `presupuesto_2027.csv`, `concejo_2026.csv`, `tarifas.csv`, `obras_convenios.csv` y `turismo.csv` son transcripciones manuales. En `concejo_2026.csv`, línea 62, la Ordenanza 1419/2026 figura con el presupuesto 2027, fecha 2026-11-25 y ARS 5.181.277.036,37. Eso es un candidato de conciliación. Hay que contrastar cada lado del presupuesto con la [ordenanza publicada](https://economia.chubut.gov.ar/wp-content/uploads/2026/12/Ordenanza-presupuesto-2027.pdf).
- El recolector lee el [catálogo del digesto](https://www.hcdepuyen.gob.ar/digesto/), marca números repetidos, omite títulos y rechaza un catálogo por debajo del 90 % del conteo anterior. Esas comprobaciones se conservan. El tema es indicativo, algunas fechas se infieren y un número duplicado se desambigua en la fuente. Una entrada de catálogo no es el texto de la ordenanza.
- Censo, clima, focos de calor y turismo dan contexto de demanda. Una detección satelital no es un incidente municipal confirmado. La geografía censal no es un padrón de vecinos. Pocos reclamos no equivalen a conformidad alta.

**Regla de importación.** Cada fuente entra en espera con URL, fecha de obtención, huella del contenido, municipio, período, unidad, método de extracción y revisión. Se validan esquema, duplicados, totales y cobertura. Un valor desconocido queda nulo. La publicación es atómica, después de revisión, y conserva la última versión buena si falla. Reimportar la misma fuente no duplica filas. Cada serie tiene un responsable municipal.

Antes de portar el HUD hace falta un snapshot revisado, sin `.env.local`, sin descargas crudas y sin registros internos.

## Documentos, OCR y asistencia

Hay dos tuberías distintas. El registro de mascotas y el catálogo buscable no son un asistente general.

**Documentos públicos.** Primero se extrae el texto nativo del PDF. El OCR entra solo en páginas o zonas sin texto confiable. Se conservan original, página, región, texto crudo y confianza. Los votos del margen se leen aparte de las firmas. Se revisan separadores decimales, totales, moneda, ejercicio, fechas inferidas y bancas de esa sesión. Una persona nombrada revisa montos, votos e interpretaciones antes de publicar. El índice usa solo versiones aprobadas, con vigencia y cita de página.

**Documentos de vecinos.** Se procesan dentro del pedido autorizado. Original y campos extraídos quedan privados. Un domicilio o un DNI sugerido no pisa un campo ya verificado. Un adjunto ciudadano no entra a la base de conocimiento del Concejo. Un escaneo ilegible deja el pedido abierto para carga manual.

**Asistente.** Puede sugerir categoría, área, resumen y un borrador de respuesta. Recupera solo fuentes autorizadas y vigentes. La salida es estructurada: valor candidato, identificador de fuente, página, incertidumbre y motivo de revisión. Si falta evidencia, hay versiones en conflicto, vence el tiempo o hay límite de tasa, la atención sigue a mano. El texto de un documento es evidencia. Cuando un humano toma el caso, se detienen las respuestas automáticas. El modelo no autoriza gasto, no aplica sanciones, no fusiona identidades y no cierra casos.

Sacar el proveedor de IA no puede detener la atención.

## De la operación a la simulación

La primera pregunta que Mesa puede responder es si una cuadrilla más bajaría el atraso de arreglos de calle. Se usan conteos semanales de intervenciones distintas, horas de cuadrilla, equipos y tiempos observados de cierre. La base y la alternativa se comparan con las mismas llegadas. El atraso de la semana siguiente es el atraso inicial más las intervenciones nuevas menos las cerradas, con piso en cero. Lo no terminado pasa a la semana siguiente. Se informa espera y trabajo abierto por zona.

En tesorería, primero se reponen semanas históricas. La caja de cierre es caja inicial más cobros netos confirmados menos pagos. Un escenario de estrés atrasa una transferencia contra el sueldo del día 10. El diseño pide reponer 2025 y 2026. Hasta tener saldos de apertura, fechas de pago, deuda y recaudación de Tesorería, la solvencia se muestra como dato insuficiente.

Cada corrida guarda versión de insumos, supuestos, horizonte y versión del modelo. El pronóstico se compara después con lo observado. Un escenario puede informar una propuesta.

Los datos internos y los escenarios políticos viven en un entorno privado del municipio, con acceso por usuario. Este repositorio de investigación contiene información pública agregada.

## Orden de trabajo

1. **Preservar la evidencia.** Confirmar qué HUD y qué series son autoritativos, registrar versiones y derechos de reuso, y nombrar dueños de cada dato. Confirmar si Mesa crea el pedido de servicio o se integra a un sistema oficial de expedientes.
2. **Piloto de solo lectura.** Con registros ficticios, abrir un hilo de área autorizado desde el HUD y volver sin perder filtros. Mostrar en la lista un aviso sin ubicación. Otra área no ve detalles ni conteos ajenos. Si el mapa falla, el panel actual sigue disponible.
3. **Mesa operativa.** Validar tomas concurrentes, transferencias rechazadas, avisos duplicados, notificaciones separadas, envío fallido y reapertura. Comprobar que el registro de Inspectoría sigue andando solo. Medir tiempo hasta el primer dueño, trabajo vencido y resolución.
4. **Referencia y asistencia.** Conciliar un presupuesto y una votación con las páginas originales. Probar una página escaneada, una fecha inferida, una norma modificada y un archivo privado ilegible.
5. **Planificación.** Contrastar un escenario de servicio y uno de tesorería con períodos reservados. Los responsables de área aprueban tolerancias de error y supuestos antes de usar proyecciones para decidir.

El primer piloto deja afuera la carga a producción, un mapa público para vecinos, decisiones legales automáticas, el reemplazo del sistema contable y un motor completo de simulación.

## Decisiones abiertas

| Decisión | Por qué importa |
| --- | --- |
| Cáscara visual | El panel actual y el HUD resuelven distinto la navegación diaria |
| Un mapa o dos | Inspectoría ya plotea el padrón; el HUD plotea satélite, marcas y polígonos |
| Copia canónica de CSV | Hay dos recolecciones locales y el HUD además publica constantes curadas |
| Snapshot del HUD | El código de `epuyensim/` todavía no está en git |
| Pedido propio o expediente oficial | Cambia el alcance de Mesa y la referencia pública de cada caso |
| Dueños de cada serie | Sin responsable, la referencia se desactualiza o se pisa |

## Límites de esta revisión

Análisis estático de código, documentación y filas de CSV. No hubo comparación visual en ejecución, validación independiente de los PDF originales, verificación de políticas desplegadas ni medición de acierto de pronósticos.

Cada paso de implementación requiere un cambio OpenSpec aprobado en Mesa de Entrada. Este documento no modifica el roadmap de ese proyecto.
