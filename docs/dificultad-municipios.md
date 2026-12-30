# Dificultad de cada municipio

La dificultad de un municipio depende sobre todo de tres datos reales: cuánta plata tiene por habitante, cuánta gente vive ahí y en cuántas zonas está dividido. El juego calcula con eso las estrellas de complejidad y ajusta la partida, usando a Ituzaingó como referencia. Datos del cliente Beta 0.1.109.

## Cómo se calculan las estrellas

| Factor | Peso | Rango | Escala |
| --- | ---: | --- | --- |
| Presupuesto por habitante (menos plata, más difícil) | 55 % | $100.000 a $1.000.000 | logarítmica |
| Población | 30 % | 100.000 a 2.000.000 | logarítmica |
| Cantidad de zonas | 15 % | 1 a 50 | lineal |

El índice resultante va de 0 a 1 y se traduce en 1 a 5 estrellas. Hoy el máximo es 4 y el mínimo es 1.

## Qué cambia al jugar

Sea `p` la población dividida por 180.232 y `z` la cantidad de zonas dividida por 3.

- **Plata.** `margen = clamp(0,5; 2; raíz(presupuesto por habitante / 360.647))`. La caja inicial, los ingresos y el gasto fijo se multiplican por `p × margen`. Las obras, la pauta, la publicidad y los premios trimestrales se multiplican solo por `p`. En un municipio pobre, cada gasto se lleva una parte mayor de la caja.
- **Reclamos.** `escala = clamp(0,6; 2,5; p^0,35 × z^0,15)`. Multiplica las 3 a 5 decisiones y las 4 a 6 rutinas por mes. El costo de cada reclamo, su efecto sobre el gasto fijo y los días que consume se dividen por esa escala. El efecto sobre aprobación y control queda igual.
- **Referentes.** Hay uno por zona. Cada uno que se pasa a la oposición suma 4 de fuerza y 0,8 por mes, sin importar cuántas zonas haya. La meta del tercer año admite como mucho uno en contra.
- **Obras por cuadra.** El precio por cuadra de bacheo, veredas o postes no sube en municipios más grandes que Ituzaingó. Los topes de cuadras por obra y de cuatro obras simultáneas son fijos.

## Ajustes manuales

- Lomas de Zamora, General Pueyrredón y Córdoba tienen una estrella extra. San Martín tiene dos.
- Solo San Martín recibe además un castigo en la partida: margen × 0,55 y reclamos × 1,25.
- En CABA las estrellas se calcularon con 48 barrios, aunque se juega con 15 comunas.
- Merlo, Berazategui y San Miguel de Tucumán usan un presupuesto estimado con la mediana del conurbano. El de Moreno se dedujo del presupuesto 2026.

## Tabla por municipio

La columna "Plata" compara el margen con el de Ituzaingó.

| Municipio | Estrellas | Población | Zonas | Presupuesto por habitante | Plata | Decisiones por mes |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| La Matanza | ★★★★ | 1.841.247 | 16 | $162.118 | −33 % | 8 a 13 |
| San Martín | ★★★★ | 450.575 | 27 | $639.183 | −27 % | 7 a 12 |
| Moreno | ★★★ | 576.632 | 6 | $226.661 | −21 % | 5 a 8 |
| Ciudad de Buenos Aires | ★★★ | 3.121.707 | 15 | $4.464.395 | +100 % | 8 a 13 |
| Tres de Febrero | ★★★ | 364.176 | 15 | $334.731 | −4 % | 5 a 8 |
| Almirante Brown | ★★★ | 584.827 | 12 | $406.896 | +6 % | 6 a 9 |
| Quilmes | ★★★ | 633.391 | 9 | $410.612 | +7 % | 5 a 9 |
| Rosario | ★★★ | 1.037.710 | 51 | $887.251 | +57 % | 8 a 13 |
| La Plata | ★★★ | 768.547 | 27 | $601.134 | +29 % | 7 a 12 |
| Merlo | ★★★ | 582.486 | 2 | $414.779 | +7 % | 4 a 7 |
| Lanús | ★★★ | 461.267 | 6 | $401.069 | +5 % | 5 a 8 |
| General Pueyrredón | ★★★ | 667.082 | 13 | $550.879 | +24 % | 6 a 10 |
| Córdoba | ★★★ | 1.505.250 | 25 | $923.435 | +60 % | 8 a 13 |
| Lomas de Zamora | ★★★ | 690.323 | 7 | $542.315 | +23 % | 5 a 9 |
| Ezeiza | ★★ | 201.511 | 6 | $298.430 | −9 % | 3 a 6 |
| San Miguel de Tucumán | ★★ | 601.888 | 1 | $534.448 | +22 % | 4 a 6 |
| Ituzaingó | ★★ | 180.232 | 3 | $360.646 | 0 % | 3 a 5 |
| Berazategui | ★★ | 358.712 | 10 | $534.448 | +22 % | 5 a 8 |
| Morón | ★★ | 331.183 | 5 | $534.448 | +22 % | 4 a 7 |
| Hurlingham | ★★ | 185.641 | 3 | $414.779 | +7 % | 3 a 5 |
| Avellaneda | ★★ | 367.554 | 9 | $755.247 | +45 % | 5 a 8 |
| Tigre | ★★ | 446.949 | 10 | $921.805 | +60 % | 5 a 8 |
| San Isidro | ★★ | 297.282 | 6 | $898.137 | +58 % | 4 a 7 |
| Vicente López | ★★ | 274.082 | 9 | $1.085.279 | +73 % | 4 a 7 |
| San Fernando | ★ | 171.616 | 3 | $1.010.320 | +67 % | 3 a 5 |

## Otras diferencias

| Concejo | Bancas | Oficialistas + aliados | Mayoría |
| --- | ---: | ---: | ---: |
| Hasta 200.000 habitantes | 20 | 11 | 11 |
| Más de 200.000 habitantes | 24 | 13 | 13 |
| San Miguel de Tucumán | 18 | 9 | 10 |
| Rosario | 28 | 15 | 15 |
| Córdoba | 31 | 16 | 16 |
| CABA | 60 | 33 | 31 |

- **Emergencias.** La sudestada solo ocurre en municipios ribereños. CABA suma marchas y piquetes. En los distritos del interior no hay emergencias en junio ni julio.
- **Mapa.** El 88 % de las calles de tierra empieza sin alumbrado, contra el 1 % de las asfaltadas. La distancia a hospitales, escuelas y comisarías influye en qué reclamos aparecen.
- **Obras.** General Pueyrredón paga completo el costo de agua y cloacas, y CABA el de escuelas y viviendas. En el resto, otro organismo cubre entre el 65 % y el 75 %.
- **Operativos.** Hay 2 inspectores más uno cada 120.000 habitantes, hasta 6.

La aprobación y el control iniciales, la oposición, la amenaza de fondo y la fórmula de la elección son iguales en todos los municipios. El efecto de estos factores sobre la probabilidad de ganar todavía no se midió con simulaciones.
