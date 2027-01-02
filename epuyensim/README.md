# EpuyenSim

Interfaz de gestión municipal para Epuyén (Chubut). Copia la disposición de MuniSim —HUD arriba, mapa al centro, reclamo abajo, dock de seis pestañas y hojas emergentes— con estética CUI / terminal inspirada en [sacred.computer](https://www.sacred.computer).

El mapa es satelital real (Esri World Imagery) con opción OSM e híbrido. Se pueden marcar puntos y dibujar áreas; la geometría, las capas y las notas subidas quedan en la base online compartida.

Las cifras salen de fuentes públicas. Lo que no está en la base se muestra como `sin dato real`. El botón `!` abre las notas de datos faltantes.

## Arranque

Hace falta `epuyensim/.env.local` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. El script de siembra también usa `SUPABASE_SERVICE_ROLE_KEY`.

```bash
cd epuyensim
npm install
npm run sembrar
npm run dev
```

Abrir http://localhost:5174

## Controles

- `1`–`6`: Reclamos, Acciones, Obras, Concejo, Gabinete, Caja
- `7`: Notas de datos faltantes
- `Esc`: cierra hojas y menú
- Botones derechos: notas, capas, marcar, área, centrar

## Datos

El tablero lee las cifras públicas desde la base online. Esas cifras se siembran con `npm run sembrar` a partir de [`../epuyen/datos/`](../epuyen/datos/) y el diseño de [`../docs/epuyen-datos-y-simulacion.md`](../docs/epuyen-datos-y-simulacion.md). Las notas subidas, los avisos manuales, las capas y los dibujos del mapa se guardan en esa misma base y se ven al mismo tiempo en cada sesión abierta. La semana y el año se cierran solos y dejan un resumen en Caja. El saldo de tesorería sigue en `sin dato real` mientras no exista ese registro.
