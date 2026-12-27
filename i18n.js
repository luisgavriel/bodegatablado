// Idiomas de la app: español (el de siempre) y alemán.
//
// Los textos se escriben en español en el código y en index.html; ese texto
// es también la clave para buscar la traducción en DE. Si falta una
// traducción se ve el español, nunca una clave rara.
//   tr("Vino borrado")                        → «Wein gelöscht»
//   tr("{n} vinos importados", { n: 3 })      → «3 Weine importiert»
// Cuando un mismo texto español significa dos cosas, la clave lleva un
// contexto tras «§» («Guardar§acción»): en español se ve lo que va antes.
// En index.html el contexto va en data-i18n.

const DE = {
  // Cabecera, pestañas y menú
  "Bodega": "Keller",
  "Bodega§campo": "Weingut",
  "Probados": "Verkostet",
  "Por comprar": "Einkaufsliste",
  "Comprar": "Kaufen",
  "Listas": "Listen",
  "Más opciones": "Weitere Optionen",
  "Añadir vino": "Wein hinzufügen",
  "Compartir bodega": "Keller teilen",
  "¿Qué abro hoy?": "Was öffne ich heute?",
  "Estadísticas y diario": "Statistik und Tagebuch",
  "Buscar los precios que faltan": "Fehlende Preise suchen",
  "Fotos": "Fotos",
  "Buscar las que faltan": "Fehlende suchen",
  "Igualar todas": "Alle angleichen",
  "Recuperar las originales": "Originale wiederherstellen",
  "Copias": "Sicherungen",
  "Guarda todos tus vinos en un archivo JSON": "Speichert alle deine Weine in einer JSON-Datei",
  "Descargar copia": "Sicherung herunterladen",
  "Añade los vinos de un archivo JSON": "Fügt die Weine aus einer JSON-Datei hinzu",
  "Cargar copia": "Sicherung laden",
  "Cerrar sesión": "Abmelden",
  "Modo demo: los cambios se guardan solo en este navegador. Conecta Supabase en": "Demo-Modus: Änderungen werden nur in diesem Browser gespeichert. Verbinde Supabase in",
  "para sincronizar móvil y ordenador.": "um Handy und Computer zu synchronisieren.",
  "Resumen": "Übersicht",
  "Idioma": "Sprache",

  // Entrar
  "Entrar": "Anmelden",
  "Escribe tu correo y te enviaremos un enlace para entrar. No hace falta contraseña.": "Gib deine E-Mail-Adresse ein, dann schicken wir dir einen Anmeldelink. Ein Passwort brauchst du nicht.",
  "tu@correo.com": "du@beispiel.de",
  "Enviar enlace": "Link senden",
  "Enviando…": "Wird gesendet…",
  "Listo. Abre el enlace que te ha llegado al correo desde este mismo dispositivo.": "Fertig. Öffne den Link aus der E-Mail auf genau diesem Gerät.",
  "No se pudo enviar: ": "Senden fehlgeschlagen: ",

  // Listas vacías
  "Aquí guardas los vinos que pruebas fuera de casa: con su foto, dónde lo tomaste, tu nota y lo que cuesta la botella.": "Hier sammelst du die Weine, die du auswärts probierst: mit Foto, wo du ihn getrunken hast, deiner Note und dem Flaschenpreis.",
  "Añadir el primero": "Den ersten hinzufügen",
  "Aquí apuntas los vinos que quieres comprar, con su precio y el enlace a la tienda. Cuando compres uno, pasa a la bodega con un toque.": "Hier notierst du die Weine, die du kaufen möchtest, mit Preis und Link zum Shop. Sobald du einen gekauft hast, wandert er mit einem Tipp in den Keller.",
  "Cargar las 8 sugerencias del artefacto": "Die 8 Vorschläge aus dem Artefakt laden",
  "Tu bodega está vacía.": "Dein Keller ist leer.",
  "Cargar mis 37 vinos del artefacto": "Meine 37 Weine aus dem Artefakt laden",

  // Búsqueda, filtros, vistas y orden
  "Buscar por vino, bodega, uva, país…": "Wein, Weingut, Rebsorte, Land…",
  "Buscar por vino, bodega, uva, sitio…": "Wein, Weingut, Rebsorte, Ort…",
  "Buscar": "Suchen",
  "Filtrar": "Filtern",
  "Todo": "Alle",
  "Tintos": "Rotweine",
  "Blancos": "Weißweine",
  "Espumosos": "Schaumweine",
  "Rosados": "Rosés",
  "Otros": "Sonstige",
  "tinto": "Rotwein",
  "blanco": "Weißwein",
  "espumoso": "Schaumwein",
  "rosado": "Rosé",
  "otro": "sonstiger Wein",
  "Beber ya": "Jetzt trinken",
  "Guardar": "Lagern",
  "Urgente": "Dringend",
  "En su punto": "Auf dem Höhepunkt",
  "Agotados": "Ausgetrunken",
  "8 o más": "8 oder mehr",
  "Vista": "Ansicht",
  "Lista": "Liste",
  "Galería": "Galerie",
  "Calendario de consumo": "Trinkkalender",
  "Ordenar": "Sortieren",
  "Por tipo": "Nach Art",
  "Por urgencia": "Nach Dringlichkeit",
  "Por añada": "Nach Jahrgang",
  "Por nombre": "Nach Name",
  "Por puntuación": "Nach Bewertung",
  "Por precio": "Nach Preis",
  "Más recientes": "Neueste zuerst",
  "Por tu nota": "Nach deiner Note",
  "Ningún tinto": "Kein Rotwein",
  "Ningún blanco": "Kein Weißwein",
  "Ningún espumoso": "Kein Schaumwein",
  "Ningún rosado": "Kein Rosé",
  "Ningún vino para beber ya": "Kein Wein, der jetzt getrunken werden sollte",
  "Ningún vino para guardar": "Kein Wein zum Lagern",
  "Ningún vino agotado": "Kein ausgetrunkener Wein",
  "Ningún vino con un 8 o más": "Kein Wein mit 8 oder mehr",
  "Ningún vino": "Kein Wein",
  "{base} con «{texto}»": "{base} mit „{texto}“",
  "Prueba con otra palabra o busca en {donde}.": "Versuch es mit einem anderen Wort oder suche in {donde}.",
  "todos los probados": "allen verkosteten Weinen",
  "toda la lista": "der ganzen Liste",
  "toda la bodega": "dem ganzen Keller",
  "Prueba con otra palabra: el nombre, la bodega, la uva o el país.": "Versuch es mit einem anderen Wort: Name, Weingut, Rebsorte oder Land.",
  "Elige otro filtro para ver el resto.": "Wähle einen anderen Filter, um den Rest zu sehen.",
  "Quitar filtros": "Filter entfernen",

  // Resumen
  "botella": "Flasche",
  "botellas": "Flaschen",
  "vino": "Wein",
  "vinos": "Weine",
  "vino probado": "verkosteter Wein",
  "vinos probados": "verkostete Weine",
  "probado": "verkostet",
  "probados": "verkostet",
  "vino por comprar": "Wein auf der Einkaufsliste",
  "vinos por comprar": "Weine auf der Einkaufsliste",
  "por comprar": "zu kaufen",
  " · nota media {n}": " · Durchschnittsnote {n}",
  " · media {n}": " · Schnitt {n}",
  " · {euros} en total": " · {euros} insgesamt",
  "Plegar el resumen": "Übersicht einklappen",
  "Desplegar el resumen": "Übersicht ausklappen",
  "Ver {tipo}": "{tipo} anzeigen",
  "de valor aproximado": "ungefährer Wert",
  " · 1 vino sin precio": " · 1 Wein ohne Preis",
  " · {n} vinos sin precio": " · {n} Weine ohne Preis",
  "1 vino conviene beberlo antes de que acabe {ano}": "1 Wein sollte vor Ende {ano} getrunken werden",
  "{n} vinos conviene beberlos antes de que acabe {ano}": "{n} Weine sollten vor Ende {ano} getrunken werden",
  "{n} para beber pronto": "{n} bald trinken",
  "Ver": "Ansehen",
  "Estadísticas": "Statistik",

  // Filas, tarjetas y ficha
  "s/a": "o. J.",
  "Sin tu nota": "Ohne deine Note",
  "Tu nota: {n} de 10": "Deine Note: {n} von 10",
  "Guías": "Kritiker",
  "Sin nota": "Ohne Note",
  "Hoy": "Heute",
  "Quitar una botella": "Eine Flasche entnehmen",
  "Añadir una botella": "Eine Flasche hinzufügen",
  "Precio aproximado de la botella en tiendas": "Ungefährer Flaschenpreis im Handel",
  "Precio de la botella": "Flaschenpreis",
  "Tu nota": "Deine Note",
  "de 10": "von 10",
  "Precio": "Preis",
  "aprox. en tiendas": "ca. im Handel",
  "la botella": "pro Flasche",
  "Sin precio": "Ohne Preis",
  "en la tienda": "im Shop",
  "Sin anotar": "Ohne Notiz",
  "Botellas abiertas": "Geöffnete Flaschen",
  "Cerrar": "Schließen",
  "ver tienda": "zum Shop",
  "Nota de cata": "Verkostungsnotiz",
  "Notas": "Notizen",
  "Editar": "Bearbeiten",
  "Abrir una": "Eine öffnen",
  "Sin lugar": "Ohne Ort",
  "Lo quiero": "Will ich haben",
  "A la bodega": "In den Keller",
  "Ver en la tienda": "Im Shop ansehen",
  "Ya lo compré": "Gekauft",
  "Puntuaciones": "Bewertungen",
  "Buscando en la web…": "Suche im Web…",
  "Buscar puntuaciones y precio en la web": "Bewertungen und Preis im Web suchen",
  "{nombre}: 1 puntuación encontrada": "{nombre}: 1 Bewertung gefunden",
  "{nombre}: {n} puntuaciones encontradas": "{nombre}: {n} Bewertungen gefunden",
  "{nombre}: no hay puntuaciones publicadas de esta añada": "{nombre}: Für diesen Jahrgang gibt es keine veröffentlichten Bewertungen",
  " · botella ≈ {precio} €": " · Flasche ≈ {precio} €",
  "No se pudieron buscar las puntuaciones: ": "Bewertungen konnten nicht gesucht werden: ",
  "Ficha del vino": "Weindetails",

  // Calendario
  "acabó en {ano}": "endete {ano}",
  "Sin ventana": "Ohne Trinkfenster",

  // ¿Qué abro hoy?
  "Cuéntame qué vas a comer o qué te apetece y te propongo tres vinos de tu bodega, empezando por los que conviene beber pronto.": "Erzähl mir, was es zu essen gibt oder worauf du Lust hast, und ich schlage dir drei Weine aus deinem Keller vor. Die, die bald getrunken werden sollten, kommen zuerst.",
  "Carne a la brasa": "Fleisch vom Grill",
  "Pescado o marisco": "Fisch oder Meeresfrüchte",
  "Aperitivo con amigos": "Aperitif mit Freunden",
  "Una celebración": "Etwas zu feiern",
  "Algo ligero entre semana": "Etwas Leichtes unter der Woche",
  "P. ej. cordero asado con mis padres": "Z. B. Lammbraten mit meinen Eltern",
  "Qué vas a comer o qué te apetece": "Was es zu essen gibt oder worauf du Lust hast",
  "Proponer": "Vorschlagen",
  "Su ventana ya ha pasado: mejor abrirlo cuanto antes.": "Sein Trinkfenster ist vorbei: am besten so bald wie möglich öffnen.",
  "Conviene beberlo pronto.": "Sollte bald getrunken werden.",
  "Está en su punto.": "Er ist auf dem Höhepunkt.",
  "Modo demo: elegidos por urgencia, sin Claude.": "Demo-Modus: nach Dringlichkeit ausgewählt, ohne Claude.",
  "Listo para beber.": "Trinkbereit.",
  "Claude está mirando tu bodega… (unos segundos)": "Claude schaut sich deinen Keller an… (ein paar Sekunden)",
  "Pensando…": "Ich überlege…",
  "No he encontrado nada que proponer.": "Ich habe nichts gefunden, was ich vorschlagen könnte.",
  "No se pudo proponer: ": "Kein Vorschlag möglich: ",

  // Estadísticas
  "Sin datos todavía.": "Noch keine Daten.",
  "Otros ({n})": "Sonstige ({n})",
  "botella abierta": "geöffnete Flasche",
  "botellas abiertas": "geöffnete Flaschen",
  "valor aproximado": "ungefährer Wert",
  "abierta en {ano}": "geöffnet in {ano}",
  "abiertas en {ano}": "geöffnet in {ano}",
  "nota media de lo abierto": "Durchschnittsnote der geöffneten",
  "Cuándo beber": "Trinkreife",
  "Por país": "Nach Land",
  "Por uva": "Nach Rebsorte",
  "Las ocho uvas con más botellas. Un vino con varias uvas cuenta en cada una.": "Die acht Rebsorten mit den meisten Flaschen. Ein Wein aus mehreren Rebsorten zählt bei jeder mit.",
  "Además, 1 botella sin añada.": "Dazu 1 Flasche ohne Jahrgang.",
  "Además, {n} botellas sin añada.": "Dazu {n} Flaschen ohne Jahrgang.",
  "Botellas abiertas, últimos 12 meses": "Geöffnete Flaschen, letzte 12 Monate",
  "Todavía no has abierto ninguna botella desde la app. Cada vez que pulses «−» o «Abrir una» se apunta aquí.": "Du hast noch keine Flasche über die App geöffnet. Jedes Mal, wenn du „−“ oder „Eine öffnen“ tippst, wird sie hier notiert.",
  "Diario": "Tagebuch",
  "Se ven las 30 últimas de {n}.": "Angezeigt werden die letzten 30 von {n}.",

  // Formulario del vino
  "Vino": "Wein",
  "Editar vino": "Wein bearbeiten",
  "Nuevo vino probado": "Neuer verkosteter Wein",
  "Nuevo vino por comprar": "Neuer Wein für die Einkaufsliste",
  "Nuevo vino": "Neuer Wein",
  "Rellenar con una foto de la etiqueta": "Mit einem Foto des Etiketts ausfüllen",
  "Hacer una foto a la botella": "Die Flasche fotografieren",
  "Subir tu foto": "Eigenes Foto hochladen",
  "Buscar otra foto": "Anderes Foto suchen",
  "Quitar el fondo": "Hintergrund entfernen",
  "Volver a la original": "Zurück zum Original",
  "Nombre del vino": "Name des Weins",
  "Tipo": "Art",
  "Tinto": "Rot",
  "Blanco": "Weiß",
  "Espumoso": "Schaumwein",
  "Rosado": "Rosé",
  "Otro": "Andere",
  "Añada": "Jahrgang",
  "Sin añada": "Ohne Jahrgang",
  "Fecha": "Datum",
  "Botellas": "Flaschen",
  "Una botella menos": "Eine Flasche weniger",
  "Una botella más": "Eine Flasche mehr",
  "Precio de la botella (€)": "Flaschenpreis (€)",
  "Se busca solo al guardar": "Sucht die App selbst",
  "Enlace a la tienda": "Link zum Shop",
  "Dónde está": "Lagerort",
  "Botellero, fila, caja…": "Regal, Reihe, Kiste…",
  "Tu nota y dónde": "Deine Note und wo",
  "Quitar": "Entfernen",
  "Dónde": "Wo",
  "Restaurante, ciudad…": "Restaurant, Stadt…",
  "Origen": "Herkunft",
  "Denominación": "Anbaugebiet",
  "País": "Land",
  "Ventana": "Trinkfenster",
  "p. ej. 2026–2032 o hasta 2030": "z. B. 2026–2032 oder bis 2030",
  "Uvas y puntuación": "Rebsorten und Bewertung",
  "Uvas": "Rebsorten",
  "Puntuación": "Bewertung",
  "p. ej. Peñín 92 · Vivino 4,1/5": "z. B. Peñín 92 · Vivino 4,1/5",
  "Cata y notas": "Verkostung und Notizen",
  "Borrar": "Löschen",
  "Cancelar": "Abbrechen",
  "Guardar§acción": "Speichern",
  "Este navegador no puede abrir esa foto. Prueba con una en JPEG.": "Dieser Browser kann das Foto nicht öffnen. Versuch es mit einem JPEG.",
  "Claude está leyendo la etiqueta… (unos segundos)": "Claude liest das Etikett… (ein paar Sekunden)",
  "Ya tienes este vino ({botellas}). Al guardar podrás sumar botellas en vez de crear otro.": "Diesen Wein hast du schon ({botellas}). Beim Speichern kannst du Flaschen dazuzählen, statt einen neuen anzulegen.",
  "Revisa los datos, pon tu nota y dónde lo has probado. Al guardar, la app busca sus puntuaciones y el precio en la web.": "Prüf die Angaben, gib deine Note ein und wo du ihn probiert hast. Beim Speichern sucht die App Bewertungen und Preis im Web.",
  "Revisa los datos antes de guardar. La cata, la ventana y cuándo beber son sugerencias de Claude. Al guardar, la app busca sus puntuaciones en la web.": "Prüf die Angaben vor dem Speichern. Verkostungsnotiz, Trinkfenster und Trinkreife sind Vorschläge von Claude. Beim Speichern sucht die App die Bewertungen im Web.",
  " Ojo: ": " Achtung: ",
  "No se pudo leer: ": "Konnte nicht gelesen werden: ",
  "No se pudo guardar: ": "Konnte nicht gespeichert werden: ",
  "No se pudo guardar tu foto: ": "Dein Foto konnte nicht gespeichert werden: ",
  "Sin foto: ": "Ohne Foto: ",
  "Guardado": "Gespeichert",
  "Vino probado añadido": "Verkosteter Wein hinzugefügt",
  "Apuntado en tu lista de la compra": "Auf deine Einkaufsliste gesetzt",
  "Vino añadido": "Wein hinzugefügt",
  "¿Borrar «{nombre}» de tus vinos probados?": "„{nombre}“ aus deinen verkosteten Weinen löschen?",
  "¿Borrar «{nombre}» de tu lista de la compra?": "„{nombre}“ von deiner Einkaufsliste löschen?",
  "¿Borrar «{nombre}»? Si solo te lo has bebido, mejor deja las botellas a 0.": "„{nombre}“ löschen? Wenn du ihn nur ausgetrunken hast, setz die Flaschen besser auf 0.",
  "Vino borrado": "Wein gelöscht",

  // Vino repetido
  "Ya tienes este vino": "Diesen Wein hast du schon",
  "Crear otro": "Neuen anlegen",
  "Sumar botellas": "Flaschen dazuzählen",
  "«{nombre}» ya está en tu bodega con {tiene}. ¿Sumo {sumar} a ese vino o creo otro aparte?": "„{nombre}“ liegt schon mit {tiene} in deinem Keller. Soll ich {sumar} dazuzählen oder einen eigenen Eintrag anlegen?",
  "Sumar 1 botella": "1 Flasche dazuzählen",
  "Sumar {n} botellas": "{n} Flaschen dazuzählen",
  "«{nombre}»: ahora tienes {botellas}": "„{nombre}“: Jetzt hast du {botellas}",

  // Botellas abiertas y diario
  "Salud. Queda 1 botella": "Zum Wohl! Noch 1 Flasche übrig",
  "Salud. Quedan {n} botellas": "Zum Wohl! Noch {n} Flaschen übrig",
  "Salud. Era la última botella": "Zum Wohl! Das war die letzte Flasche",
  "Anotar": "Notieren",
  "Deshacer": "Rückgängig",
  "Deshecho: la botella vuelve a la bodega": "Rückgängig gemacht: Die Flasche ist zurück im Keller",
  "Botella abierta": "Geöffnete Flasche",
  "Tu nota (0–10)": "Deine Note (0–10)",
  "Ocasión": "Anlass",
  "Cena con amigos, con cordero…": "Abendessen mit Freunden, zu Lamm…",
  "Qué te pareció": "Wie fandest du ihn?",
  "Quitar del diario": "Aus dem Tagebuch entfernen",
  "Anotado en el diario": "Im Tagebuch notiert",
  "¿Quitar esta botella del diario? El número de botellas no cambia.": "Diese Flasche aus dem Tagebuch entfernen? Die Flaschenzahl ändert sich nicht.",
  "Quitada del diario": "Aus dem Tagebuch entfernt",

  // Precios
  "Todos tus vinos tienen precio": "Alle deine Weine haben einen Preis",
  "Voy a buscar en tiendas el precio de {vinos}. Tarda cerca de medio minuto por vino y gasta un poco de tu saldo de Claude. ¿Empiezo?": "Ich suche im Handel den Preis für {vinos}. Das dauert etwa eine halbe Minute pro Wein und verbraucht etwas von deinem Claude-Guthaben. Soll ich anfangen?",
  "Buscando precios… {i} de {n} · {h} encontrados": "Preise werden gesucht… {i} von {n} · {h} gefunden",
  "No se pudieron buscar los precios": "Preise konnten nicht gesucht werden",
  "No se pudieron buscar los precios. Error: ": "Preise konnten nicht gesucht werden. Fehler: ",
  "1 precio encontrado": "1 Preis gefunden",
  "{n} precios encontrados": "{n} Preise gefunden",
  ", {n} sin encontrar": ", {n} nicht gefunden",

  // Pasar entre listas
  "«{nombre}» está en tu bodega con 1 botella": "„{nombre}“ liegt jetzt mit 1 Flasche in deinem Keller",
  "Ya está en tu lista de la compra": "Steht schon auf deiner Einkaufsliste",
  "«{nombre}» apuntado para comprar": "„{nombre}“ auf die Einkaufsliste gesetzt",
  "Ver lista": "Liste ansehen",
  "Las 8 sugerencias están en tu lista": "Die 8 Vorschläge stehen auf deiner Liste",
  "Añadir vino probado": "Verkosteten Wein hinzufügen",
  "Añadir vino por comprar": "Wein für die Einkaufsliste hinzufügen",
  "Añadir probado": "Verkosteten hinzufügen",
  "Añadir a la lista": "Zur Liste hinzufügen",

  // Fotos
  "Todas las fotos están igualadas": "Alle Fotos sind angeglichen",
  "Igualando fotos… {i} de {n}": "Fotos werden angeglichen… {i} von {n}",
  "No se pudieron igualar las fotos": "Die Fotos konnten nicht angeglichen werden",
  "No se pudieron igualar las fotos. Error: ": "Die Fotos konnten nicht angeglichen werden. Fehler: ",
  "{n} fotos igualadas": "{n} Fotos angeglichen",
  ", {n} con error": ", {n} mit Fehler",
  "Sin igualar ({n}): ": "Nicht angeglichen ({n}): ",
  "Quitando el fondo… (la primera vez tarda en descargar la herramienta)": "Hintergrund wird entfernt… (beim ersten Mal dauert der Download des Werkzeugs etwas)",
  "Preparando la herramienta…": "Werkzeug wird vorbereitet…",
  "Quitando el fondo…": "Hintergrund wird entfernt…",
  "Descargando la herramienta… {n} %": "Werkzeug wird geladen… {n} %",
  "Encuadrando…": "Wird zugeschnitten…",
  "¿Te gusta así?": "Gefällt es dir so?",
  "Guardar así": "So speichern",
  "Dejar la original": "Original behalten",
  "Guardando…": "Wird gespeichert…",
  "Guardada. La original se conserva por si quieres volver a ella.": "Gespeichert. Das Original bleibt erhalten, falls du zurück möchtest.",
  "No se pudo quitar el fondo: ": "Hintergrund konnte nicht entfernt werden: ",
  "Recuperando la original…": "Original wird wiederhergestellt…",
  "Has vuelto a la foto original.": "Das Originalfoto ist wieder da.",
  "No hay fotos igualadas": "Keine angeglichenen Fotos",
  "Recuperando fotos… {i} de {n}": "Fotos werden wiederhergestellt… {i} von {n}",
  "{n} fotos recuperadas": "{n} Fotos wiederhergestellt",
  "Sin recuperar ({n}): ": "Nicht wiederhergestellt ({n}): ",
  "Buscando…": "Suche…",
  "Elige una:": "Wähle eins:",
  "No he encontrado fotos.": "Keine Fotos gefunden.",
  "Foto guardada.": "Foto gespeichert.",
  "No se pudo buscar: ": "Suche fehlgeschlagen: ",
  "Todos los vinos tienen foto": "Alle Weine haben ein Foto",
  "Buscando fotos… {i} de {n} · {h} guardadas": "Fotos werden gesucht… {i} von {n} · {h} gespeichert",
  "No se pudo buscar fotos": "Fotosuche fehlgeschlagen",
  "No se pudo buscar fotos. Error: ": "Fotosuche fehlgeschlagen. Fehler: ",
  "{n} fotos nuevas": "{n} neue Fotos",
  "Sin foto ({n}): ": "Ohne Foto ({n}): ",
  "Subiendo tu foto…": "Dein Foto wird hochgeladen…",
  "No se pudo subir: ": "Hochladen fehlgeschlagen: ",

  // Copias
  "el archivo no es una lista de vinos": "die Datei ist keine Weinliste",
  "¿Añadir {n} vinos a tu bodega?": "{n} Weine zu deinem Keller hinzufügen?",
  "{n} vinos importados": "{n} Weine importiert",
  "Tus 37 vinos están cargados": "Deine 37 Weine sind geladen",

  // Compartir
  "Las personas que añadas entran en la app con su correo y ven tus vinos. Con «Puede editar» también pueden cambiar botellas, añadir y borrar vinos.": "Wen du hier hinzufügst, meldet sich mit der eigenen E-Mail-Adresse an und sieht deine Weine. Mit „Darf bearbeiten“ lassen sich auch Flaschen ändern und Weine hinzufügen oder löschen.",
  "correo@ejemplo.com": "name@beispiel.de",
  "Correo": "E-Mail",
  "Permiso": "Berechtigung",
  "Solo ver": "Nur ansehen",
  "Puede editar": "Darf bearbeiten",
  "Añadir": "Hinzufügen",
  "Permiso de {email}": "Berechtigung für {email}",
  "Todavía no has compartido tu bodega con nadie.": "Du hast deinen Keller noch mit niemandem geteilt.",
  "No se pudo leer la lista: ": "Liste konnte nicht gelesen werden: ",
  ". Falta pegar compartir.sql en Supabase.": ". compartir.sql muss noch in Supabase eingefügt werden.",
  "Listo. Dile a {email} que entre en esta web con ese correo.": "Fertig. Sag {email}, sich mit dieser E-Mail-Adresse auf dieser Seite anzumelden.",
  "No se pudo añadir: ": "Hinzufügen fehlgeschlagen: ",
  "Permiso cambiado.": "Berechtigung geändert.",
  "No se pudo cambiar: ": "Ändern fehlgeschlagen: ",
  "{email} ya no tiene acceso.": "{email} hat keinen Zugriff mehr.",
  "No se pudo quitar: ": "Entfernen fehlgeschlagen: ",
  "Bodega de {dueno}": "Keller von {dueno}",
  "otra persona": "einer anderen Person",
  "solo puedes verla": "du kannst ihn nur ansehen",
  "puedes editarla": "du kannst ihn bearbeiten",

  // Errores al arrancar
  "No se pudieron leer tus vinos: ": "Deine Weine konnten nicht geladen werden: ",
  ". Recarga la página.": ". Lade die Seite neu.",
  "No se pudo conectar con la base de datos: ": "Keine Verbindung zur Datenbank: ",
};

// Países tal como están guardados en los vinos.
const PAISES_DE = {
  "España": "Spanien", "Alemania": "Deutschland", "Francia": "Frankreich", "Italia": "Italien",
  "Sudáfrica": "Südafrika", "Argentina": "Argentinien", "Nueva Zelanda": "Neuseeland",
  "Austria": "Österreich", "Estados Unidos": "USA", "Australia": "Australien", "Grecia": "Griechenland",
  "Hungría": "Ungarn", "Suiza": "Schweiz", "Líbano": "Libanon", "Eslovenia": "Slowenien",
  "Croacia": "Kroatien", "Georgia": "Georgien", "Inglaterra": "England", "Reino Unido": "Großbritannien",
  "Rumanía": "Rumänien", "Israel": "Israel", "Marruecos": "Marokko", "Turquía": "Türkei",
};

const IDIOMAS = ["es", "de"];
let actual = (() => {
  try { const i = localStorage.getItem("bodega-idioma"); return IDIOMAS.includes(i) ? i : "es"; } catch { return "es"; }
})();

export const idioma = () => actual;
export const locale = () => (actual === "de" ? "de-DE" : "es-ES");

export function tr(clave, vars) {
  let s = actual === "de" ? (DE[clave] ?? clave.split("§")[0]) : clave.split("§")[0];
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}

// Nombres en minúscula dentro de una frase: «3 tintos», pero «3 Rotweine».
export const minus = (s) => (actual === "de" ? s : s.toLowerCase());

// Uvas: «Garnacha y Cariñena» → «Garnacha und Cariñena».
export const uvasTxt = (u) => (actual === "de" && u ? String(u).replace(/\s+y\s+/g, " und ") : u ?? "");

export const paisTxt = (p) => (actual === "de" && p ? PAISES_DE[p] ?? p : p);

// La ventana se guarda como texto libre en español («hasta 2030», «antes
// de 2027», «cuanto antes»…). En alemán se traducen las fórmulas habituales.
export function ventanaTxt(v) {
  if (actual !== "de" || !v) return v ?? "";
  return String(v)
    .replace(/^su ventana acabó en (\d{4})$/i, "Trinkfenster endete $1")
    .replace(/^acabó en (\d{4})$/i, "endete $1")
    .replace(/^cuanto antes$/i, "so bald wie möglich")
    .replace(/^ya está al límite$/i, "schon am Limit")
    .replace(/\bantes de\b/gi, "vor")
    .replace(/\bhasta\b/gi, "bis")
    .replace(/\b(desde|a partir de)\b/gi, "ab");
}

// Mensajes de progreso de la herramienta de quitar fondos.
export function trProgreso(msg) {
  const m = /^Descargando la herramienta… (\d+) %$/.exec(msg);
  return m ? tr("Descargando la herramienta… {n} %", { n: m[1] }) : tr(msg);
}

// ---- Textos fijos de index.html ----
// La primera vez se apunta el texto español de cada nodo y atributo; después
// se pone en el idioma elegido. Las zonas que pinta app.js ya salen
// traducidas y se saltan.
const DINAMICAS = "#lista, #resumen, #ficha, #estadisticas, #sumiller-res, #toast, #lista-miembros, #info-acceso, script, style, svg, .idioma";
const ATRIBUTOS = ["placeholder", "aria-label", "title"];
let fijos = null;

function recoger() {
  fijos = [];
  const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = recorrido.nextNode(); n; n = recorrido.nextNode()) {
    const el = n.parentElement;
    if (!el || el.closest(DINAMICAS)) continue;
    const texto = n.data.trim();
    if (!texto) continue;
    const ctx = el.closest("[data-i18n]")?.dataset.i18n;
    const clave = ctx ? `${texto}§${ctx}` : texto;
    if (!(clave in DE)) continue;
    const [, antes, , despues] = /^(\s*)([\s\S]*?)(\s*)$/.exec(n.data);
    fijos.push((de) => { n.data = antes + (de ? DE[clave] : texto) + despues; });
  }
  for (const el of document.body.querySelectorAll(ATRIBUTOS.map((a) => `[${a}]`).join(","))) {
    if (el.closest(DINAMICAS)) continue;
    for (const a of ATRIBUTOS) {
      const texto = el.getAttribute(a);
      if (texto && texto in DE) fijos.push((de) => el.setAttribute(a, de ? DE[texto] : texto));
    }
  }
}

export function traducirEstatico() {
  if (!fijos) recoger();
  const de = actual === "de";
  for (const poner of fijos) poner(de);
  document.documentElement.lang = actual;
  for (const b of document.querySelectorAll(".idioma [data-idioma]")) b.setAttribute("aria-pressed", String(b.dataset.idioma === actual));
  document.querySelector(".idioma")?.setAttribute("data-actual", actual);
}

// Botones ES / DE de la cabecera. alCambiar vuelve a pintar la app.
export function enlazarIdioma(alCambiar) {
  const grupo = document.querySelector(".idioma");
  if (!grupo) return;
  grupo.addEventListener("click", (e) => {
    const b = e.target.closest("[data-idioma]");
    if (!b || b.dataset.idioma === actual) return;
    actual = b.dataset.idioma;
    try { localStorage.setItem("bodega-idioma", actual); } catch {}
    const cambiar = () => alCambiar();
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(cambiar);
    else cambiar();
  });
}
