# Bodega Tablado

App web instalable (PWA) para llevar el inventario de la bodega desde el móvil y el ordenador.
Sin build ni dependencias: HTML, CSS y JavaScript que se sirven tal cual (por ejemplo, con GitHub Pages).

## Qué hace

- Lista los vinos agrupados por tipo, con bodega, añada, uvas, puntuación y cuándo beberlos.
- Botones − y + para sumar o restar botellas; los vinos con 0 botellas pasan a "Agotados".
- Añadir, editar y borrar vinos; buscar; filtrar; ordenar por tipo, urgencia, añada o nombre.
- Exportar e importar una copia en JSON.
- Se instala en la pantalla de inicio y abre sin conexión (los cambios necesitan conexión).

## Archivos

| Archivo | Para qué |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | La app |
| `store.js` | Guarda los datos en Supabase o, si no está configurado, en el navegador (modo demo) |
| `config.js` | URL y clave pública de Supabase |
| `vinos-iniciales.json` | Los 37 vinos del artefacto original, para la primera carga |
| `supabase/schema.sql` | Tabla `vinos` con seguridad por usuario (RLS) |
| `sw.js`, `manifest.webmanifest`, `icon*` | Lo que la convierte en app instalable |

## Puesta en marcha

1. **Supabase**: crea un proyecto en supabase.com. En *SQL Editor* pega `supabase/schema.sql` y pulsa *Run*.
2. En *Project Settings → API* copia la *Project URL* y la clave *anon public* en `config.js`.
3. En *Authentication → URL Configuration* pon como *Site URL* la dirección de GitHub Pages
   (por ejemplo `https://usuario.github.io/bodega/`).
4. **GitHub Pages**: en el repositorio, *Settings → Pages*, origen *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
5. Abre la app, entra con tu correo y pulsa *Cargar mis 37 vinos del artefacto*.
   Después ajusta el número de botellas de cada uno (todos empiezan en 1).

## Fotos automáticas

La función `supabase/functions/buscar-imagen` busca fotos de cada vino con
[Brave Image Search](https://brave.com/search/api/) (5 $ de crédito gratis al mes, unas 1.000 búsquedas)
y guarda la elegida en la carpeta pública `fotos` de Supabase Storage.

1. Crea una clave en https://api-dashboard.search.brave.com (plan *Search*, gratis con verificación por tarjeta).
2. En Supabase, *SQL Editor*: pega `supabase/fotos.sql` y pulsa *Run*.
3. *Edge Functions → Deploy a new function → Via Editor*: nombre `buscar-imagen`, pega `index.ts`, desactiva *Verify JWT* y despliega.
4. *Edge Functions → Secrets*: añade `BRAVE_API_KEY` con tu clave.

En la app: al añadir un vino se busca su foto sola; en la ficha de cada vino, *Buscar otra foto*;
y en el menú ⋯, *Buscar las fotos que faltan*. Sin foto se muestra una botella dibujada.

## Fotos uniformes

En la ficha de cada vino, *Quitar el fondo* iguala la foto en el navegador (`normalizar.js` y
`normalizar-worker.js`): quita el fondo con [@imgly/background-removal](https://github.com/imgly/background-removal-js)
(modelo `isnet_fp16`, unos 80 MB que se descargan la primera vez y quedan en caché), recorta la botella ignorando
restos sueltos, la centra en un lienzo transparente de 300×900 y enseña el resultado antes de guardarlo. Si el
recorte no parece una botella, no se guarda. La versión igualada se sube junto a la original
(`foto.jpg` → `foto.jpg-n.webp`), así que *Volver a la original* siempre funciona.

En el menú ⋯: *Igualar todas las fotos* hace lo mismo con todas, sin vista previa, y *Recuperar las fotos
originales* deshace todas las igualadas.

## Rellenar un vino con una foto de la etiqueta

En *Añadir vino*, *Rellenar con una foto de la etiqueta* manda la foto (reducida a 1200 px) a la función
`supabase/functions/reconocer-vino`, que se la pasa a Claude Opus 5.5 con visión. Claude devuelve nombre,
bodega, tipo, añada, denominación, país y uvas, y sugiere la ventana de consumo, una nota de cata y la
puntuación si se lee en la etiqueta. La
app rellena el formulario, marca los campos sugeridos y no guarda nada hasta que pulsas *Guardar*.
Cuesta alrededor de 1 céntimo por foto.

1. En https://console.anthropic.com crea una cuenta, carga crédito (*Billing*) y crea una clave en *API Keys*.
2. *Edge Functions → Deploy a new function → Via Editor*: nombre `reconocer-vino`, pega `index.ts` y despliega.
3. *Edge Functions → Secrets*: añade `ANTHROPIC_API_KEY` con tu clave.

Si Opus rechaza una foto, la API la repite sola con otro modelo de Claude (`fallbacks: "default"`).

## Puntuaciones automáticas

Al guardar un vino nuevo, la función `supabase/functions/buscar-puntuaciones` pide a Claude Opus 5.5 que busque
en la web (búsqueda y lectura de páginas de la API de Claude) las notas de guías y críticos y la de Vivino.
Solo se aceptan notas de esa añada y con la página de origen; el texto queda como
`Suckling 93 · Peñín 92 · Vivino 4,2/5` y las URLs, en la columna `puntuacion_fuentes`, que la ficha enseña como
enlaces. En la ficha, *Buscar puntuaciones en la web* repite la búsqueda para cualquier vino. Tarda entre
medio minuto y dos minutos y cuesta unos 15–30 céntimos por vino.

1. *SQL Editor*: pega `supabase/puntuacion-fuentes.sql` y pulsa *Run*.
2. *Edge Functions → Deploy a new function → Via Editor*: nombre `buscar-puntuaciones`, pega `index.ts` y despliega
   (usa el mismo secreto `ANTHROPIC_API_KEY`).

## Cuándo beber

*Cuándo beber* se calcula a partir de la ventana (`ventana.js`): **Urgente** si ya terminó, **Beber ya** si
termina este año o el siguiente, **Guardar** si aún no ha empezado y **En su punto** en el resto. Se aplica al
escribir la ventana en la ficha, al guardar un vino nuevo y en lo que propone Claude desde la etiqueta.

## Vinos probados

Pestaña **Probados** para los vinos que pruebas fuera (en un restaurante…): foto, dónde y cuándo, tu nota
de 0 a 10 (deslizador, de medio en medio) y el precio aproximado de la botella en tiendas. Van en la misma
tabla `vinos` con `lista = 'probados'` y `botellas = 0`, así que comparten permisos, fotos y puntuaciones.

1. *SQL Editor*: pega `supabase/probados.sql` y pulsa *Run*.
2. Vuelve a desplegar `buscar-puntuaciones` (busca también el precio de los probados) y `buscar-imagen`
   (acción `propia` para subir tu foto).

Al añadir un probado, la foto que haces con «Hacer una foto a la botella» se queda como su foto y Claude
rellena los datos. Al guardar se buscan puntuaciones y precio. Un precio escrito a mano no se sobrescribe.
Desde la ficha, «Añadir a la bodega» crea una copia en la bodega con una botella.

## Idiomas (español y alemán)

Los botones con banderas ES / DE de la cabecera cambian toda la interfaz de
idioma al momento; la elección se recuerda en cada navegador
(`localStorage` «bodega-idioma»). Los textos se escriben en español en
`index.html` y `app.js` (con `tr("…")`) y su traducción está en `i18n.js`;
si falta una, se ve el español. Países y fórmulas de la ventana («hasta
2030» → «bis 2030») también se traducen al mostrarlos. «¿Qué abro hoy?»
responde en el idioma elegido (la función `recomendar` recibe `idioma`).
La nota de cata y las notas de cada vino tienen su traducción al alemán en
`cata_de` y `notas_de` (`supabase/traducciones.sql`). La función `traducir`
(Claude Haiku, una fracción de céntimo por vino) la rellena al crear un vino
o al cambiar su cata o sus notas, y con la app en alemán también traduce, en
segundo plano y hasta 15 cada vez, los vinos que aún no la tienen (p. ej.
los añadidos desde el chat). Sin traducción se ve el texto original.

## Compartir la bodega

En Supabase, *SQL Editor*: pega `supabase/compartir.sql` y pulsa *Run*. Después, en la app, menú ⋯ →
*Compartir bodega*: añade correos con permiso *Solo ver* o *Puede editar*. Esas personas entran con su
correo en la misma dirección y ven tus vinos.

## Probar en local

```sh
python3 -m http.server 8000
```

y abre http://localhost:8000. Sin `config.js` rellenado funciona en modo demo.

## Ubicación, diario, lista de la compra y sumiller

Aplica en Supabase (*SQL Editor*) `supabase/ubicacion.sql` y `supabase/consumos.sql`, y despliega las funciones
`buscar-puntuaciones` (actualizada) y `recomendar` (nueva, usa el mismo secreto `ANTHROPIC_API_KEY`).

- **Dónde está**: cada vino de la bodega tiene un campo de ubicación (botellero, fila, caja) que se ve en la ficha y se puede buscar.
- **Duplicados**: al añadir un vino con el mismo nombre y añada que otro de la bodega, la app ofrece sumar botellas.
- **Diario**: «−» y *Abrir una* restan una botella y la apuntan con la fecha de hoy en la tabla `consumos`. El aviso trae
  *Anotar* (ocasión, nota y comentario) y *Deshacer*. «+» y el contador del formulario corrigen el número sin apuntar nada.
- **Precio y valor**: todos los vinos tienen precio por botella; se busca solo al guardar y con ⋯ → *Buscar los precios que faltan*.
  El resumen suma el valor aproximado de la bodega.
- **Por comprar**: tercera pestaña (`lista = 'comprar'`) con precio y enlace a la tienda. *Lo quiero* copia un probado a la lista
  y *Ya lo compré* lo pasa a la bodega. `comprar-iniciales.json` trae las 8 sugerencias del artefacto original.
- **¿Qué abro hoy?**: Claude propone tres vinos de la bodega para una comida u ocasión (función `recomendar`).
- **Estadísticas**: botellas por tipo, país, uva y añada, botellas abiertas por mes y el diario completo.
- **Calendario de consumo**: tercera vista de la bodega, con la ventana de cada vino sobre un eje de años.
- **Gestos en el móvil**: deslizar una fila a la izquierda abre una botella; a la derecha, la edita.
