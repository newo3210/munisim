# Epuyén: datos y diseño de un simulador municipal

Propuesta para llevar la estructura de [MuniSim](mecanicas.md) a un simulador de uso interno en la Municipalidad de Epuyén (Chubut): qué dicen los datos públicos, cómo capturar los que faltan y cómo automatizar las simulaciones.

Los datos están en [`epuyen/datos/`](../epuyen/README.md) y se actualizan con `epuyen/recolectar.py`. Extracción del 30 dic 2026. Los montos están en millones de pesos corrientes salvo que se indique otra cosa.

## 1. Qué muestran los datos

### Dependencia y peso de los sueldos

Fuente: [ejecución presupuestaria municipal](https://economia.chubut.gov.ar/infopresmuni/), base devengado. "Ingresos estables" suma tributos propios y coparticipación.

| Año | Ingresos | Tributos propios | Coparticipación | Aportes corrientes | Personal / gasto | Personal / ingresos estables | Inversión / gasto |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2018 | 45 | 12 % | 63 % | 7 % | 47 % | 60 % | 25 % |
| 2019 | 72 | 8 % | 57 % | 9 % | 49 % | 76 % | 23 % |
| 2020 | 88 | 12 % | 58 % | 11 % | 61 % | 85 % | 15 % |
| 2021 | 212 | 10 % | 41 % | 13 % | 37 % | 64 % | 41 % |
| 2022 | 386 | 7 % | 40 % | 5 % | 36 % | 76 % | 47 % |
| 2023 | 731 | 8 % | 47 % | 12 % | 49 % | 87 % | 34 % |
| 2024 | 1.565 | 10 % | 66 % | 8 % | 66 % | 84 % | 10 % |
| 2025 | 4.357 | 7 % | 30 % | 54 % | 36 % | 96 % | 4 % |
| 1.er sem. 2026 | 2.041 | 12 % | 37 % | 45 % | 55 % | 102 % | 6 % |

- **Los sueldos ya consumen todos los ingresos estables.** En el primer semestre de 2026 el gasto en personal fue de 1.032 y los ingresos estables sumaron 1.014.
- **La brecha viene de los dos lados.** En pesos de octubre de 2026, entre 2018 y 2025 el gasto en personal subió 30 % (de 1.733 a 2.248), la coparticipación bajó 23 % (de 2.419 a 1.870) y los tributos propios quedaron iguales (unos 465). El inmobiliario perdió dos tercios de su valor real.
- **La inversión depende de fondos externos.** Entre 2021 y 2023 hubo obra financiada en buena parte por Nación. Desde 2024 la inversión cayó al 10 % del gasto o menos.
- **2025 es un año atípico.** Entraron 2.342 en aportes corrientes y salieron 2.233 en transferencias, 1.944 de ellas al sector privado. Coinciden con el incendio de enero y parecen fondos de asistencia que pasaron por el municipio. Es una inferencia a confirmar.
- **Los aportes discrecionales se volvieron habituales.** En todos los años desde 2018 superaron lo presupuestado. Hay decretos por desequilibrio financiero al menos desde [2021](https://sistemas.chubut.gov.ar/digesto/sistema/consulta.php?idile1=79064). Según un [relevamiento periodístico](http://riomayo1935.com.ar/desequilibrios-financieros-madryn-epuyen-puerto-piramides-y-paso-del-sapo-fueron-los-mayores-beneficiarios-de-atp-en-sus-categorias/), entre enero y octubre de 2026 Epuyén recibió 594 en aportes del Tesoro provincial, el monto más alto entre los municipios de segunda categoría.

### Deuda y caja

Las cuentas públicas muestran resultados cercanos al equilibrio y poca deuda formal. La amortización ronda el 1 % de los ingresos y el único endeudamiento nuevo registrado es de 2020.

Eso puede convivir con una caja en rojo, por tres motivos:

1. La ejecución es en base devengado: registra el gasto cuando se genera la obligación, aunque no se haya pagado. Tampoco publica el saldo bancario ni el stock de deuda.
2. El resultado corriente fue negativo en 2024 (−32) y 2025 (−155). El superávit total de esos años se explica porque entraron más fondos de capital de los que se gastaron.
3. Hubo señales concretas de falta de liquidez. En enero de 2026 los empleados [pararon por sueldos atrasados](https://canal4esquel.com.ar/municipales-de-epuyen-reclaman-el-pago-de-sueldos-y-advierten-que-no-levantaran-la-medida/) mientras se esperaban fondos provinciales, y el gremio habló de atrasos de meses anteriores.

El tamaño real de la deuda, incluidos sueldos, aportes y proveedores impagos, solo puede salir de la tesorería municipal.

### Comparación con los vecinos

| Municipio | Personal / ingresos estables 2025 | Personal + servicios / ingresos estables 2025 | Tributos propios por habitante 2025 | Planta + contratos (jun 2026) |
| --- | ---: | ---: | ---: | ---: |
| Epuyén | 96 % | 115 % | $135 mil | 85 + 1 |
| Cholila | 79 % | 97 % | $118 mil | 88 + 69 |
| El Hoyo | 60 % | 85 % | $231 mil | 89 + 159 |
| El Maitén | 46 % | 60 % | $99 mil | 63 + 173 |
| Lago Puelo | 41 % | 63 % | $266 mil | 124 + 203 |

Los vecinos registran muchos contratos, que pueden ir a otras partidas. Aun sumando servicios, Epuyén tiene la menor holgura. El Maitén además registra ingresos importantes como rentas de la propiedad. Si Epuyén recaudara por habitante lo mismo que El Hoyo, sumaría unos 230 al año en valores de 2025.

### Estacionalidad de la caja

- **Recaudación propia:** entre el 45 % y el 49 % del año entra en el primer trimestre, en los cuatro años con datos completos.
- **Coparticipación:** llega en cuatro pagos por mes y oscila bastante. En 2026 fue de 106 en enero, 222 en octubre y 122 en noviembre.
- **Regalías:** petróleo y gas aportaron el 39 % de lo transferido en 2026 (1.887 en total). En 2018 eran el 51 %.
- **Sueldos:** según el gremio [deben pagarse a más tardar el día 10](https://ate.org.ar/260114-epuyen-chubut/), y el aguinaldo cae en junio y diciembre. En octubre de 2026 se acordó un [aumento del 10 %](https://www.infochucao.com/epuyen-acordo-un-aumento-salarial-del-10-para-los-empleados-municipales/) y la próxima negociación es en febrero. Sueldos y tributos están atados por el módulo municipal, con un año de retraso (ver [Tarifas 2027](#tarifas-2027)).

### Presupuesto 2027

La [Ordenanza 1419/2026](https://economia.chubut.gov.ar/wp-content/uploads/2026/12/Ordenanza-presupuesto-2027.pdf) aprueba 5.181.

| Ingresos | Monto | Gastos | Monto |
| --- | ---: | --- | ---: |
| Propios corrientes | 1.004 | Personal | 2.716 |
| Coparticipación | 2.098 | Contratos de servicios | 393 |
| Subsidio por desequilibrio | 264 | Concejo Deliberante | 234 |
| Otros aportes corrientes | 127 | Resto del gasto corriente | 748 |
| Obras financiadas por Provincia | 1.047 | Obras y equipamiento | 1.057 |
| Capital propio | 85 | Amortización de deuda | 31 |
| Excedentes de años anteriores | 556 | | |

- El gasto corriente (4.092) supera en 599 al ingreso corriente. Contra los ingresos estables, la diferencia es de 990.
- Personal, personal del Concejo y contratos de servicios suman 3.304, el 81 % del gasto corriente.
- Un 10 % de aumento salarial cuesta unos 270 al año. Una caída del 20 % en regalías resta unos 170.
- El acceso a Puerto Bonito y Cerro Coihue pasa de 33 en el presupuesto 2026 a 165. En 2027 se cobra por persona y equivale a unos 30.000 a 37.000 ingresos de adultos (ver [Tarifas 2027](#tarifas-2027)).
- Las obras de agua suman 423, y en diciembre se aprobaron otras 680 por fuera de este presupuesto. La logística para incendios tiene 1,9 y el desarrollo productivo, 5.
- La mitad de lo cobrado por multas en operativos con la Provincia se le transfiere a ella (Ordenanza 1393/2026). Eso puede explicar los 50 de control vial frente a 106 de infracciones.
- La planta ejecutiva tiene 98 cargos. En el anexo figuran vacantes la Dirección de Obras Públicas y la Coordinación de Tierras y Catastro. En septiembre de 2026 el Concejo pidió cubrir la conducción de Catastro en 30 días hábiles.
- Mover crédito entre partidas principales o cambiar el total de cargos requiere autorización del Concejo. Las áreas presentan su presupuesto antes del 31 de agosto y el Ejecutivo lo eleva antes del 31 de octubre (Ordenanza 1161/2017).

### Tarifas 2027

La [Ordenanza 1417/2026](https://drive.google.com/file/d/1QYwdV4eOYGAHPkca7WUQUXt8cpC_j0f6/view) fija la mayoría de los valores en módulos municipales.

| Concepto | 2026 | 2027 |
| --- | --- | --- |
| Inmobiliario urbano | 150 a 1.625 módulos | Igual |
| Cuotas de inmobiliario y comercio | 6 | 12 |
| Interés por mora | 1 % mensual | 3 % mensual |
| Descuento por pago anual en comercio | 25 % | 30 % |
| Residuos, zona urbana | 540 módulos al año | 1.080 |
| Residuos, zona rural | 300 módulos al año | 1.080 |
| Hora de maquinaria municipal | 600 a 1.600 módulos | 900 a 2.000 |
| Hora de salón municipal | 50 módulos | 200 |
| Puerto Bonito, no residentes | 30 a 35 por auto | 30 por persona mayor de 12 |
| Cerro Coihue, no residentes | 25 por persona | 30 |

- **El módulo sigue a los sueldos con un año de retraso.** La Ordenanza 1130/2015 lo actualiza una vez al año según el aumento salarial del año anterior. Una suba en febrero encarece el gasto enseguida y recién llega a las tasas en enero siguiente. Además, solo una parte de los ingresos propios está en módulos: automotor e ingresos brutos son porcentajes.
- **El valor en pesos del módulo no está publicado.** En enero de 2026 el estacionamiento costaba [$4.500 por vehículo](https://enesquel.com/epuyen-habilito-las-playas-de-puerto-bonito-pero-con-fuertes-restricciones-y-zonas-totalmente-cerradas/) y la tarifa era de 30 módulos, lo que sugiere unos $150. Es una estimación a confirmar con Recaudaciones.
- **Puerto Bonito.** La meta equivale a 5,5 millones de módulos: unos 36.700 ingresos de adultos con el módulo a $150, o 30.500 si sube 20 %. En 2026 hubo un cupo de 120 autos. Con ese cupo y tres adultos por auto harían falta entre 85 y 100 días llenos. El reglamento (Ordenanza 1412/2026) permite el ingreso de 9 a 22 en verano y prohíbe pernoctar.
- **Residuos.** La tasa se duplica en la zona urbana y se multiplica por 3,6 en la rural. La meta de 85 equivale a entre 440 y 525 cuentas que paguen todo el año.
- **Calendario de cobro.** Pasar de 6 a 12 cuotas reparte mejor la recaudación. El descuento por pago anual, que vence el 31 de marzo, la sigue concentrando en el primer trimestre.
- **Al PDF publicado le faltan páginas.** Salta del artículo 81 al 85, donde deberían estar el descuento de residuos y la tasa de cloacas, y repite otra página. Conviene pedir la versión completa.

### Moratoria y obras aprobadas en diciembre

- **Moratoria 2027** (Ordenanza 1422/2026). Reconoce un "alto índice de morosidad" y ofrece quitas del 30 % o del 20 %, más 5 % por pago contado, o hasta seis cuotas. La adhesión va del 1 de enero al 30 de abril. Espera recaudar 168, más del doble de lo previsto por impuestos y tasas atrasados, y asigna todo ese monto a útiles de oficina. El total del presupuesto quedó escrito en 5.013, como si el monto se hubiera restado. Sumándolo da 5.349. El error pasó también a la promulgación.
- **Obras del Plan GALINA** (ordenanzas 1424 a 1430/2026). Son siete aportes provinciales no reintegrables por 793, aprobados dos semanas después del presupuesto. De ese total, 680 van a un sistema de captación de agua en tres etapas, con 1,5 km de cañería y 50 m³ de almacenamiento. La primera etapa tiene un plazo de 240 días. El resto cubre el cementerio, la calefacción del gimnasio, el molino harinero y el centro cultural de Puerto Bonito.
- **Condiciones de esas obras.** La Provincia adelanta el 80 %, puede ajustar los montos y recupera lo que no se use. El municipio ejecuta con personal y equipos propios, así que compiten con el mantenimiento de calles. Los fondos solo sirven para cada obra y se rinden dentro de los 60 días.
- **Obras demoradas.** Tres convenios de 2025 por 389, dos de ellos de agua con 20 % de anticipo, reaparecen con el mismo monto en los presupuestos 2026 y 2027. Puede indicar que no avanzaron. También hay convenios que se ratifican tarde: uno con Vialidad se firmó en agosto de 2025 y se aprobó en noviembre de 2026.

### Población y servicios

[Censo 2022](https://datos.gob.ar/es/dataset/censo-nacional-de-poblacion-hogares-y-viviendas-2022): 2.413 personas, 969 hogares y 1.245 viviendas en seis radios censales. Es anterior a los incendios de 2025 y 2026.

| Tema | Dato | Uso en el simulador |
| --- | --- | --- |
| Agua | 83 % de hogares con red; 94 con cisterna, lluvia o arroyo | Demanda de red y reparto |
| Cloacas | 24 % con red pública | Alcance de la tasa cloacal |
| Gas | 61 % con red; 330 hogares cocinan con garrafa o leña | Base para el Plan Calor |
| Tenencia | 212 de 669 hogares propietarios sin escritura | Límite para cobrar el inmobiliario |
| Trabajo | 1.235 ocupados; 40 % cuentapropistas y 44 % sin aportes | Base de comercio e ingresos brutos |
| Conectividad | 63 % con internet en casa; 81 % con celular conectado | Canal para reclamos y encuestas |
| Movilidad | 17 % vivía en otro lugar cinco años antes | Crecimiento de la demanda |

### Clima, fuego y turismo

- Llueven unos 960 mm al año según el reanálisis: 155 en junio y 31 en febrero. Julio tiene unos 20 días de helada.
- El 90 % de los focos de calor a menos de 60 km ocurrió entre enero y marzo.
- Las cinco temporadas con más de 50 focos a menos de 20 km (2015, 2019, 2021, 2023 y 2025) tuvieron veranos más secos que el promedio. La sequía es una condición frecuente pero insuficiente: el verano de 2024 fue muy seco y casi no tuvo focos cercanos.
- Según el digesto, el incendio de 2025 afectó unas 3.350 ha, destruyó 62 viviendas y dañó otras 20. El de 2026 alcanzó más de la mitad del ejido. Entre ambos se perdieron más de cien viviendas.
- Durante la catástrofe de 2026 (enero a junio) el Ejecutivo pudo hacer compras directas y adecuar el presupuesto, y el Concejo eximió de tributos a damnificados y prestadores turísticos. La Ordenanza 1410/2026 pide un mapa de riesgo de incendios en cuatro meses y fija multas de 1.000 a 5.000 módulos, destinadas a inspección.
- La ocupación turística de enero estuvo entre 68 % y 97 % en los años con datos. En 2019, con el brote de hantavirus, cayó a 1,7 %. Faltan datos desde 2024.

## 2. De MuniSim a Epuyén

| Mecánica de MuniSim | Versión para Epuyén | Con qué se alimenta |
| --- | --- | --- |
| Caja mensual | Caja semanal, separando fondos libres y afectados a obras | Tesorería y coparticipación |
| Transferencias | Coparticipación automática, aportes discrecionales y anticipos a devolver | Pagos provinciales y decretos |
| Tasa y cobrabilidad | Módulo municipal, emisión y cobro por tributo y zona | Padrón y recaudación |
| Secretarías | Áreas reales con cuadrillas, máquinas y combustible | Partes diarios |
| Reclamos que escalan | Reclamos por barrio con tiempo de respuesta | Registro único de reclamos |
| Calles que se desgastan | Kilómetros de ripio, días desde el último repaso, lluvia | Partes de la motoniveladora |
| Obras | Cartera con financiamiento, anticipo, avance y mantenimiento | Convenios del digesto y certificados |
| Amenazas que crecen | Fuego, agua, deuda flotante, dependencia de aportes | Clima, caudales y tesorería |
| Aprobación | Índice de conformidad por barrio | Encuesta breve y reclamos |
| Concejo | Siete bancas, mayorías legales y calendario de sesiones | Digesto, actas y videos |
| Entorno | Gremio, Provincia, bomberos, juntas vecinales, prestadores | Calendario de paritarias y reuniones |

### Conformidad de los vecinos

Se puede medir con una encuesta corta y repetida, de cinco preguntas fijas: cómo ve el pueblo, cómo evalúa calles, agua y residuos, y cuál es el problema más urgente. Con menos de 2.000 adultos, 150 respuestas bien repartidas por trimestre dan un margen cercano a ±8 puntos para el total. Por barrio sirve como orientación.

Conviene combinarla con señales que ya se generan: reclamos abiertos hace más de 15 días, reclamos repetidos y cobrabilidad. El índice se publica por barrio y nunca por persona. Hasta tener varias mediciones, el efecto de cada decisión sobre la conformidad se trata como supuesto y se muestra en rangos.

### Concejo Deliberante

El ganador de la elección obtiene cuatro de las siete bancas. Las mayorías salen de la [Ley XVI N.º 46](https://cpachubut.org.ar/wp-content/uploads/2024/02/LEY-XVI-%E2%80%93-No-46.pdf):

| Decisión | Mayoría | Artículo |
| --- | --- | --- |
| Presupuesto | Simple, de los presentes | 36 |
| Crear o aumentar impuestos y tasas | Absoluta del total (4) | 35 |
| Convenios y adhesión a leyes | Absoluta de los presentes | 44 |
| Consorcios y cooperativas | Dos tercios (5) | 44 |
| Empréstitos | Dos tercios de los miembros en ejercicio | 50 |
| Venta, donación o permuta de inmuebles | Dos tercios del total (5) | 53 y 54 |

La misma ley condiciona varias políticas de autonomía. Las tasas de servicios deben destinarse primero a financiarlos (art. 37). Las utilidades de cooperativas que correspondan al municipio se reinvierten en ellas (art. 47). En los consorcios con vecinos, lo que exceda el 15 % de beneficio va a obras de interés general (art. 45). El servicio de la deuda no puede superar el 25 % de los recursos ordinarios afectables (art. 50). Conviene validar estas lecturas con la asesoría legal.

Desde 2020 (Ordenanza 1223) cada norma registra el voto de cada concejal. Hoy hay cuatro bancas de Juntos por el Cambio, dos de Arriba Chubut y una del Partido del Trabajo y del Pueblo.

| Bloque | A favor | En contra | Abstenciones | Ausencias |
| --- | ---: | ---: | ---: | ---: |
| Juntos por el Cambio | 241 | 0 | 7 | 26 |
| Arriba Chubut | 113 | 0 | 6 | 25 |
| Del Trabajo y del Pueblo | 62 | 0 | 7 | 3 |

Son las 72 normas aprobadas en 2026. El presupuesto y las tarifas de 2027 salieron por unanimidad, y 11 de las 15 normas con abstenciones fueron resoluciones, en su mayoría sobre el funcionamiento del propio Concejo.

- **Las votaciones publicadas muestran poco conflicto.** El digesto solo contiene lo aprobado. Lo que se frena queda en comisión o se retira, y eso aparece en actas, despachos y videos. En 2024 y 2025 hubo al menos dos ordenanzas con votos en contra, sobre compra de leña y reciclado de aceite.
- **Las ausencias pesan.** Hubo al menos una en 41 de las 72 normas, y 23 de las 43 ordenanzas reunieron cinco votos o menos. Con dos ausentes, una venta de tierras o un consorcio necesitan unanimidad.
- **El año fue agitado.** En febrero el Concejo abrió un procedimiento de juzgamiento institucional del intendente, con imputaciones provisorias. En mayo renunciaron dos concejales del bloque mayoritario, incluido el presidente. El digesto no informa cómo terminó el procedimiento. Desde el 25 de noviembre las normas listan seis concejales, aunque la web muestra siete.
- **Calendario.** Se sesiona miércoles por medio a las 19 y los otros miércoles y todos los jueves hay comisión. Las notas entran hasta el lunes a las 12. Hay receso en julio y en verano. Este esquema rige hasta diciembre de 2027.

Para cada proyecto, el usuario marca los votos como seguros, dudosos o en contra, y el simulador sortea ausencias y calcula en qué sesión podría tratarse.

## 3. Cómo automatizar la captura

```mermaid
flowchart LR
    A[Fuentes públicas] --> V[Validación]
    B[Exportaciones del sistema contable] --> V
    C[Formularios de las áreas] --> V
    D[Encuesta y reclamos] --> V
    V --> H[(Base histórica)]
    H --> E[Estado inicial y parámetros]
    E --> S[Motor de simulación]
    S --> P[Panel y alertas]
    P --> R[Decisiones registradas]
    R --> H
```

### Cuatro canales

| Canal | Datos | Frecuencia | Cómo |
| --- | --- | --- | --- |
| Público automático | Coparticipación, ejecución, inflación, clima, focos, índice del digesto y de sesiones | Diaria a trimestral | Tarea programada, como `recolectar.py` |
| Público asistido | Decretos de aportes, contenido de ordenanzas, votaciones | Semanal | Búsqueda en boletines y digesto, extracción con OCR o IA y revisión humana |
| Sistema contable | Caja, ejecución, recaudación, sueldos, deuda | Semanal | Exportación fija a una carpeta compartida |
| Áreas | Reclamos, calles, agua, residuos, obras, ingresos al parque | Diaria o semanal | Formulario en el celular, de menos de un minuto |

Para los formularios alcanza con KoboToolbox u ODK, que funcionan sin señal. Para la base, SQLite o DuckDB cubren este volumen.

### Captura desde el Concejo

La [web del Concejo](https://www.hcdepuyen.gob.ar) publica un [catálogo en JSON](https://www.hcdepuyen.gob.ar/digesto/data/catalog.json) con 2.046 normas y el enlace a cada PDF en Google Drive. Las sesiones están en su [canal de YouTube](https://www.youtube.com/@HCD-Epuyen/streams), unas 40 horas entre noviembre de 2024, fines de 2025 y el último trimestre de 2026.

1. **Detectar novedades.** `recolectar.py concejo` ya actualiza el índice del catálogo y suma los videos nuevos. Conviene correrlo cada semana.
2. **Bajar y leer.** Cada PDF nuevo se descarga una vez. La mayoría de los publicados desde junio de 2026 traen texto; los anteriores necesitan OCR.
3. **Extraer campos.** Un modelo de lenguaje propone fecha, tema, montos, plazos y votos por bloque. Para los votos conviene leer la imagen de la columna lateral, porque las firmas tapan el texto.
4. **Validar.** Que los votos sumen las bancas, que el anticipo sea una fracción del monto, que los totales del presupuesto cierren y que no falten artículos.
5. **Revisar.** Una persona confirma las propuestas antes de cargarlas. Son unas 70 normas al año.

Los videos sirven para lo que el digesto no muestra: proyectos postergados, argumentos de cada bloque y pedidos en la Banca del Vecino (hasta dos por sesión). Se pueden transcribir y resumir por tema. YouTube limita las descargas automáticas, así que lo más estable es acordar con el Concejo el acceso a las grabaciones o a las actas.

Faltan en línea las actas, los despachos de comisión y el orden del día, que se difunde por Facebook. El recuadro de vigencia de cada norma está en blanco y las normas nuevas llegan sin título. Desde diciembre de 2026 los PDF incluyen la resolución que las promulga. Lo más simple a futuro es que el Concejo exporte una planilla con estos campos junto con cada norma.

Dos normas ayudan a capturar datos internos. La Ordenanza 1420/2026 autoriza subcuentas bancarias para recaudación general, turismo, cultura, parques y eventos, producción y deportes. La 1421/2026 crea notificaciones electrónicas voluntarias para deudas y trámites.

### Reglas para que los datos sirvan

1. **Un solo formato.** Cada observación guarda fecha, zona, indicador, valor, unidad, fuente y tipo (medido, calculado o supuesto).
2. **Zonas y categorías fijas.** La misma lista de barrios y de tipos de reclamo en todas las áreas.
3. **Guardar el original.** Cada archivo recibido se archiva con su fecha, para poder auditar y reprocesar.
4. **Validar antes de cargar.** Totales que cierran, valores dentro de rango, acumulados que no bajan y aviso si un dato no llega.
5. **Un responsable por dato.** Cada área carga lo suyo y recibe algo útil a cambio, como su reporte semanal armado.
6. **Solo agregados.** El simulador no necesita nombres, DNI ni sueldos individuales.

### Registros mínimos

| Registro | Campos |
| --- | --- |
| Caja | fecha, cuenta, libre o afectada, saldo |
| Movimientos | fecha, partida, concepto, devengado, pagado o cobrado |
| Deuda | acreedor por tipo, origen, monto, vencimiento, cuota |
| Recaudación | mes, tributo, zona, cuentas, emitido, cobrado, deuda acumulada |
| Personal | mes, área, modalidad, cantidad, costo total, fecha de pago |
| Reclamos | apertura, cierre, zona, tipo, área, estado |
| Calles | tramo, zona, km, fecha de repaso, horas de máquina, combustible, estado |
| Obras | nombre, zona, financiamiento, monto, anticipo, recibido, certificado, avance, fin previsto |
| Agua | fecha, zona, caudal o nivel, horas de corte, viajes de camión |
| Parque | fecha, acceso, adultos pagos, jubilados, residentes, vehículos, recaudado |
| Votaciones | fecha, norma, tema, bloque, votos a favor, en contra, abstenciones y ausentes |

## 4. Cómo automatizar las simulaciones

### El ciclo

1. **Actualizar.** Cada semana entran los datos nuevos y se arma el estado inicial.
2. **Recalibrar.** Se recalculan estacionalidad, cobrabilidad, costo por kilómetro repasado y tiempos de respuesta.
3. **Proyectar la base.** El motor simula los próximos 12 a 24 meses sin cambios de política.
4. **Correr escenarios.** Una batería fija (caída de regalías, atraso de aportes, aumento salarial, incendio, temporada floja) más las políticas en estudio.
5. **Medir incertidumbre.** Cientos de corridas que sortean años históricos de coparticipación, clima y turismo. El resultado es una mediana y un rango.
6. **Avisar.** Alertas cuando la probabilidad de no llegar a pagar sueldos supera un umbral o se acerca una fecha límite.
7. **Comparar con lo real.** Al mes siguiente se mide el error de la proyección y se ajusta.

### Cada política es una ficha

```yaml
id: actualizacion-catastro
nombre: Actualizar el catastro y regularizar partidas
area: tierras-y-catastro
inicio: 2027-03
costo_inicial: 0        # a completar con el municipio
costo_mensual: 0
demora_meses: 6
requiere:
  concejo: mayoria_absoluta
  personal: [coordinacion-catastro]
efectos:
  - variable: emision_inmobiliario
    cambio: [0.10, 0.25]   # rango supuesto
    tipo: supuesto
  - variable: conformidad
    cambio: [-3, 0]
    tipo: supuesto
```

Los valores del ejemplo son ilustrativos. Con este formato se agregan políticas sin tocar el motor, y cada corrida guarda la versión de los datos y de los supuestos.

### Primeras preguntas para simular

- ¿Alcanza la caja para pagar sueldos el día 10 de cada uno de los próximos seis meses?
- ¿Qué aumento salarial es sostenible en la paritaria de febrero, si el módulo recién lo acompaña en 2028?
- ¿Qué adhesión necesita la moratoria para juntar los 168 previstos?
- ¿Cuántas horas de personal y maquinaria quedan para las calles mientras se ejecutan las obras de agua?
- ¿Cuántos años y qué medidas hacen falta para dejar de depender del subsidio por desequilibrio?
- ¿Qué tarifa y qué esquema de cobro hacen viable la meta de Puerto Bonito?
- ¿Cuánto cuesta repasar las calles de cada barrio con una frecuencia dada?
- ¿Qué pasa con la caja y los servicios si se repite un verano como el de 2025?

Como indicador central de autonomía propongo la **cobertura propia del gasto corriente**: ingresos estables divididos por gasto corriente. En el presupuesto 2027 es 76 %.

## 5. Orden de trabajo

1. Pedir a tesorería los últimos 24 meses de caja, deuda y recaudación, el valor del módulo, la deuda de los contribuyentes y saber qué sistema contable usan.
2. Construir el módulo de caja semanal y comprobar que reproduce 2025 y 2026.
3. Sumar el registro de reclamos, los partes de calles y la primera encuesta.
4. Agregar obras, Concejo y el catálogo de políticas.
5. Automatizar la corrida semanal y las alertas.

Los datos internos y los escenarios políticos tienen que vivir en un entorno privado del municipio, con acceso por usuario. Este repositorio contiene solo información pública agregada.
