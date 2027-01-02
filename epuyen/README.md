# Datos públicos de Epuyén

Base para un simulador municipal de Epuyén (Chubut). El análisis y la propuesta están en [docs/epuyen-datos-y-simulacion.md](../docs/epuyen-datos-y-simulacion.md).

## Actualizar

```bash
cd epuyen
pip install -r requirements.txt
python recolectar.py                      # todas las etapas
python recolectar.py coparticipacion      # una sola etapa
```

Etapas: `fiscal`, `personal`, `coparticipacion`, `inflacion`, `censo`, `clima`, `incendios`, `concejo`. Usa `curl` para descargar. Los archivos originales quedan en `crudo/` (unos 250 MB, fuera de git) o en la carpeta que indique `EPUYEN_CRUDO`.

El script compara cada total contra sus componentes y anota las diferencias en `datos/avisos.txt`.

## Archivos

Los montos están en pesos corrientes. Las series fiscales, de personal y de coparticipación incluyen a El Hoyo, Cholila, El Maitén y Lago Puelo para comparar.

| Archivo | Contenido | Cobertura |
| --- | --- | --- |
| `fiscal_resumen.csv` | Esquema ahorro-inversión, una fila por corte | 2018 a junio 2026 |
| `fiscal_detalle.csv` | Todas las líneas de esas planillas | 2018 a junio 2026 |
| `coparticipacion.csv` | Cada pago semanal de la Provincia, con retenciones | 2018 a 29 dic 2026 |
| `personal.csv` | Planta, contratos y nómina informados | junio 2014 a junio 2026 |
| `ipc.csv` | IPC nacional (dic 2016 = 100) | dic 2016 a oct 2026 |
| `censo_2022.csv` | Censo 2022 de Epuyén, total y por radio censal | 2022 |
| `clima_mensual.csv` | Clima mensual de reanálisis (Open-Meteo) | 1996 a 24 dic 2026 |
| `focos_calor_mensual.csv` | Focos de calor VIIRS a 20 y 60 km | 2012 a 2025 |
| `presupuesto_2027.csv` | Partidas de la Ordenanza 1419/2026 | 2027 |
| `turismo.csv` | Ocupación y pernoctes en enero, febrero y julio | 2015 a 2023 |
| `digesto_indice.csv` | Índice de normas del Concejo, con tema y enlace | 1980 a 2026 |
| `sesiones_video.csv` | Videos de sesiones en el canal de YouTube del Concejo | nov 2024 a dic 2026 |
| `concejo_2026.csv` | Resumen y votos por bloque de cada norma | 2026 |
| `tarifas.csv` | Selección de impuestos y tasas | 2026 y 2027 |
| `obras_convenios.csv` | Obras con financiamiento provincial aprobadas por el Concejo | 2025 y 2026 |
| `fuentes.csv` | URL y fecha de extracción de cada fuente automática | |

Cinco archivos se transcribieron a mano y el script no los modifica. `presupuesto_2027.csv` sale de la [Ordenanza 1419/2026](https://economia.chubut.gov.ar/wp-content/uploads/2026/12/Ordenanza-presupuesto-2027.pdf) y `turismo.csv`, del [Anuario Estadístico de Turismo 2024-25](https://chubutpatagonia.gob.ar/wp-content/uploads/2025/06/AET-Chubut-2024-25.pdf). `concejo_2026.csv`, `tarifas.csv` (ordenanzas 1387/2025 y 1417/2026) y `obras_convenios.csv` salen del [digesto del Concejo](https://www.hcdepuyen.gob.ar/digesto/).

## Cómo leerlos

- **Fiscal.** Base devengado. `T1` a `T4` acumulan desde enero, así que el segundo trimestre es `T2 − T1`. `presupuesto` es lo aprobado al inicio del año. Faltan cortes intermedios en 2018, 2019, 2021 y 2022.
- **Reclasificaciones.** Algunas líneas bajan de un trimestre a otro. En 2025, por ejemplo, unos $1.975 M figuran como aporte nacional en junio y como provincial en septiembre.
- **Coparticipación.** `total_bruto` incluye el Consenso Fiscal, que en la ejecución fiscal va como ingreso de capital. Sin esa columna coincide con `coparticipacion` de `fiscal_resumen.csv`. Las retenciones solo se detallan en unas pocas hojas, así que un cero puede significar que no se informaron.
- **Personal.** Cada municipio clasifica distinto los contratos. Epuyén informa uno solo, aunque su presupuesto 2027 tiene $393 M en contratos de servicios.
- **Clima.** Es un modelo de reanálisis. Sirve para comparar años y estaciones, y conviene contrastarlo con una estación local.
- **Focos de calor.** Cuentan detecciones satelitales de vegetación con confianza nominal o alta. El archivo anual de 2026 todavía no estaba publicado.
- **Turismo.** Las celdas vacías son datos que el anuario no informa.
- **Digesto.** El índice omite los títulos porque muchos incluyen nombres de vecinos. `tema` se asigna por palabras clave y es orientativo. `sin_titulo` indica que el catálogo solo trae el número o un encabezado genérico, algo común en normas anteriores a 2006 y en las más nuevas. `duplicada` marca números repetidos en el catálogo.
- **Videos.** YouTube informa solo los últimos 15, así que el script conserva los anteriores. La duración y las fechas de los videos viejos se cargaron una vez. Hay grabaciones duplicadas, cortes de segundos y anuncios sin vistas. Tres transmisiones anteriores al 30 sep 2026 no tienen fecha.
- **Votos.** Se leyeron de la columna lateral de cada PDF, porque las firmas tapan parte del texto. `jxc` es Juntos por el Cambio, `arriba` es Arriba Chubut y `ptp` es Del Trabajo y del Pueblo. Desde el 25 nov 2026 las normas listan tres concejales de Juntos por el Cambio. `fecha_inferida` marca fechas tapadas por una firma, deducidas de las normas vecinas. `monto` es el importe principal de la norma.
- **Tarifas.** Los valores están en módulos municipales. Una celda vacía indica que la tarifa no existe ese año o que falta en el PDF publicado, según aclara `nota`.
- **Obras.** El anticipo de la 1365/2025 se calculó como el 20 % que fija el convenio. El plazo solo se leyó para la primera etapa de 2026.
