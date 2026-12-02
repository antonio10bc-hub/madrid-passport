# Replicar la app para otra ciudad

El código es genérico: **todo lo propio de una ciudad está en `tools/city.json`** (única fuente) más sus datos
(`tools/places.tsv`, `data/*.geojson`, `data/metro.json`). `python3 tools/build_city.py` lo aplica a los archivos que dependen de ella:
`js/city.js` (generado, no editar), cabecera SEO de `index.html` (bloque `<!-- city -->`), marca y título, `manifest.webmanifest`,
`privacy.html` (desde `tools/templates/privacy.html`), redirección de `vercel.json` y color de acento de `css/styles.css`.
`python3 tools/build_city.py --check` falla si algo no está al día.

Modelo: **un repo (fork) y un despliegue por ciudad**. Las mejoras del código se pasan entre ciudades con `git merge`
desde el repo de Madrid (los archivos de ciudad y datos son los únicos que difieren).

## Pasos

1. **Copia del repo**: fork o `git clone` + repo nuevo en GitHub. Desde la raíz de la copia:
   ```
   python3 tools/new_city.py --id sevilla --name Sevilla --site https://www.sevillapassport.com --confirm
   ```
   Escribe `tools/city.json` desde `tools/templates/city.json` y vacía el catálogo de Madrid (lugares, wiki, coords…).
2. **Rellenar `tools/city.json`** (campos más abajo) y ejecutar `python3 tools/build_city.py`.
3. **Límites** (GeoJSON, WGS84):
   - `data/distritos.geojson`: un `Feature` por distrito con `properties.id` (slug) y `properties.name`.
   - `data/barrios.geojson`: un `Feature` por barrio con `properties.name` y `properties.district` (= id del distrito).
   - Fuentes típicas: portal de datos abiertos del ayuntamiento, OpenStreetMap (`admin_level` 9/10) o click_that_hood.
4. **Lugares**: `tools/places.tsv` (id, nombre, tipo, zona, título de Wikipedia en español, `parent`). Tipos existentes
   en `js/icons.js` / `i18n.js` TYPES (Plaza, Calle, Barrio, Parque, Gastronomía, Mercado, Museo, Monumento, Iglesia, Cultura,
   Estadio, Mirador, Teatro). Luego, como con Madrid (ver `CLAUDE.md`):
   `python3 tools/wiki_fetch.py` → revisar «buscado …» y huecos (`coords.json`, `district_override.json`, `manual.json`) →
   `python3 tools/build_data.py` → `python3 tools/build_seo.py`.
5. **Metro** (opcional): rellenar `metro` y `metro_lines` en `city.json` y `python3 tools/metro_fetch.py`.
   Sin metro: `"metro": null` y `files.metro: null` (la ficha no muestra la fila de metro).
6. **Onboarding**: `iconic` = 2-3 ids de lugares muy conocidos (mejor si juntos completan un lugar con `parent`, para dar un logro al empezar).
7. **Imagen de marca**: `python3 tools/make_icons.py && node tools/render_icons.js` (iconos con el acento) y `node tools/render_og.js` (`icons/og.png`).
8. **Servicios** (cada ciudad los suyos):
   - Supabase: proyecto nuevo (la tabla `progress` es una fila por usuario: no compartir entre ciudades). Ejecutar
     `supabase/schema.sql`, configurar Google y rellenar `js/config.js` (ver README, «Cuentas»).
   - Vercel: proyecto nuevo conectado al repo y dominio; `vercel_host` = su `*.vercel.app`. Quitar de `vercel.json` las redirecciones de lugares de Madrid.
   - PostHog: puede ser el mismo proyecto; los eventos llevan `app=<id>-passport` y `city=<id>`.
   - Google Search Console: `seo.google_verification` (vacío = sin meta) y el archivo `google*.html` de verificación.
9. **Textos y tests**: README, `CLAUDE.md` y `tests/e2e.spec.js` usan lugares y textos de Madrid (Plaza Mayor, «Explora Madrid»…):
   adaptarlos a la nueva ciudad. Subir la versión de `sw.js`. `cd tests && npm install && npm test`.

## Campos de `tools/city.json`

| Campo | Para qué |
|---|---|
| `id`, `name`, `app`, `site` | Slug, nombre visible, nombre de la app y URL pública (enlaces, SEO, compartir, analítica) |
| `vercel_host`, `contact`, `country` | Dominio `*.vercel.app` que redirige al propio, email de privacidad, país (JSON-LD de las páginas SEO) |
| `theme.accent`, `theme.accent_dark` | Color de acento (claro/oscuro): CSS, manifest, iconos, imagen para compartir, páginas SEO |
| `map` | Centro `[lng, lat]`, zoom inicial/mínimo, límites `[[oeste, sur], [este, norte]]`, atribución de los límites y etiqueta del mapa base a ocultar |
| `files` | Rutas de distritos, barrios y metro (`null` si no hay) |
| `iconic` | Lugares del último paso del onboarding |
| `wiki` | Sufijo para buscar artículos (`" Sevilla"`) y regex que limpia «(Sevilla)» de los títulos en inglés |
| `metro`, `metro_lines` | Búsqueda en Wikipedia de las estaciones y colores de las líneas |
| `seo` | Título, descripciones (web, Open Graph, JSON-LD, manifest), texto `<noscript>`, verificación de Google |
| `text.es`, `text.en` | Textos con el nombre o el tono local; mandan sobre `js/app/i18n.js` (cualquier clave sirve). Los niveles `lvl.*` conservan sus claves aunque cambie el nombre |
| `badges` | Renombrar logros por id: `{ "madrid-entero": { "es": [nombre, desc], "en": [...] } }`. Los logros genéricos usan `{city}`. No cambiar los id (se guardan en el progreso) |

Los nombres «distrito» / «barrio» están en `i18n.js`; si la ciudad usa otros (arrondissement, quartier…), sobrescribe esas claves en `text`.
