import { crearStore, vinosIniciales, comprarIniciales } from "./store.js";
import { normalizar, estaNormalizada } from "./normalizar.js";
import { estadoSegunVentana, leerVentana } from "./ventana.js";
import { tr, idioma, locale, minus, paisTxt, uvasTxt, ventanaTxt, trProgreso, traducirEstatico, enlazarIdioma } from "./i18n.js";

const TIPOS = [
  ["tinto", "Tintos"], ["blanco", "Blancos"], ["espumoso", "Espumosos"],
  ["rosado", "Rosados"], ["otro", "Otros"],
];
// Nombres en español; tipos() y ESTADOS los dan en el idioma elegido.
const tipos = () => TIPOS.map(([k, nombre]) => [k, tr(nombre)]);
const ESTADOS_ES = { urg: "Urgente", ya: "Beber ya", punto: "En su punto", guardar: "Guardar" };
const ESTADOS = new Proxy(ESTADOS_ES, { get: (o, k) => (typeof o[k] === "string" ? tr(o[k]) : o[k]) });
const URGENCIA = { urg: 0, ya: 1, punto: 2, guardar: 3 };
// Órdenes de cada pestaña; el primero es el de por defecto.
const ORDENES = {
  bodega: [["tipo", "Por tipo"], ["urgencia", "Por urgencia"], ["anada", "Por añada"], ["nombre", "Por nombre"], ["puntuacion", "Por puntuación"], ["precio", "Por precio"]],
  comprar: [["reciente", "Más recientes"], ["precio", "Por precio"], ["tipo", "Por tipo"], ["nombre", "Por nombre"], ["puntuacion", "Por puntuación"]],
  probados: [["fecha", "Más recientes"], ["mi_nota", "Por tu nota"], ["tipo", "Por tipo"], ["precio", "Por precio"], ["nombre", "Por nombre"], ["puntuacion", "Por puntuación"]],
};

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

let store;
let vinos = [];
let filtro = "todo";
let busqueda = "";
// Botellas abiertas (el diario), de la más reciente a la más antigua.
let consumos = [];
// Pestaña a la vista: la bodega, los vinos probados fuera (en un
// restaurante…) o los que quieres comprar. Van en la misma tabla, separados
// por la columna lista. Se recuerda en este navegador.
const LISTAS = ["bodega", "probados", "comprar"];
let pestana = (() => {
  try { const p = localStorage.getItem("bodega-pestana"); return LISTAS.includes(p) ? p : "bodega"; } catch { return "bodega"; }
})();
const ordenDe = { bodega: "tipo", probados: "fecha", comprar: "reciente" };
let orden = ordenDe[pestana];
const listaDe = (v) => v.lista ?? "bodega";
const esProbado = (v) => listaDe(v) === "probados";
const enPestana = (v) => listaDe(v) === pestana;
let editando = null;
let estadoPrevio = "";
// Foto hecha al añadir un vino probado; se guarda como su foto al crearlo.
let fotoNueva = null;
let fichaId = null;
const buscandoNotas = new Set();
// Lista o galería. Se recuerda en este navegador; sin preferencia, galería
// en pantallas anchas y lista en el móvil.
let vista = (() => {
  try { const v = localStorage.getItem("bodega-vista"); if (v === "lista" || v === "galeria" || v === "calendario") return v; } catch {}
  return window.matchMedia("(min-width: 900px)").matches ? "galeria" : "lista";
})();
// Resumen plegado o abierto en el móvil. Se recuerda en este navegador;
// sin preferencia, empieza plegado.
let resumenAbierto = (() => {
  try { return localStorage.getItem("bodega-resumen") === "abierto"; } catch { return false; }
})();
// El calendario de consumo solo existe en la bodega.
const vistaReal = () => (vista === "calendario" && pestana !== "bodega" ? "lista" : vista);
let acceso = { rol: "dueno" };
const soloVer = () => acceso.rol === "lector";

const toastEl = $("#toast");
// Cada panel apunta cuándo se abrió, para saber cuál está encima.
let turno = 0;
const showModal = HTMLDialogElement.prototype.showModal;
HTMLDialogElement.prototype.showModal = function () { this.dataset.turno = ++turno; return showModal.call(this); };
// Al cerrarse un panel, el aviso que llevaba dentro vuelve a la página.
for (const d of document.querySelectorAll("dialog")) {
  d.addEventListener("close", () => { if (toastEl.parentNode === d) document.body.append(toastEl); });
}
// Cambia el contenido de la ficha sin perder el aviso que tenga dentro.
function ponerFicha(html) {
  const ficha = $("#ficha");
  const aviso = toastEl.parentNode === ficha ? toastEl : null;
  ficha.innerHTML = html;
  if (aviso) ficha.append(aviso);
}

// fijo = true deja el mensaje en pantalla hasta el siguiente toast. Con
// acciones ([{ texto, hacer }]) el aviso lleva botones, p. ej. «Deshacer»,
// y dura un poco más.
function toast(msg, fijo = false, acciones = []) {
  const t = toastEl;
  // Con un panel abierto, el aviso va dentro de él: lo de fuera no se puede tocar.
  const sitio = [...document.querySelectorAll("dialog[open]")].sort((a, b) => (a.dataset.turno ?? 0) - (b.dataset.turno ?? 0)).at(-1) ?? document.body;
  if (t.parentNode !== sitio) sitio.append(t);
  acciones = acciones.filter(Boolean);
  t.innerHTML = `<span>${esc(msg)}</span>` + acciones.map((a, i) => `<button type="button" data-i="${i}">${esc(a.texto)}</button>`).join("");
  t.classList.toggle("con-acciones", acciones.length > 0);
  t.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    t.hidden = true;
    acciones[Number(b.dataset.i)].hacer();
  };
  t.hidden = false;
  clearTimeout(toast.timer);
  if (!fijo) toast.timer = setTimeout(() => (t.hidden = true), acciones.length ? 8000 : 4000);
}

// Pequeña vibración al cambiar botellas o completar un gesto (donde el
// teléfono la admite).
function vibrar(ms = 10) {
  try { navigator.vibrate?.(ms); } catch { /* sin vibración */ }
}

// Texto sin mayúsculas, acentos ni signos, para buscar y comparar.
const plano = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
const claveNombre = (s) => plano(s).replace(/[^a-z0-9]+/g, " ").trim();

function fallo(e) {
  console.error(e);
  toast(tr("No se pudo guardar: ") + (e.message || e));
}

// ---- Render ----
function pasaFiltro(v, f = filtro) {
  if (f === "favoritos") return Number(v.mi_nota) >= 8;
  if (f === "agotados") return v.botellas === 0;
  if (f === "ya") return v.estado === "ya" || v.estado === "urg";
  if (f === "guardar") return v.estado === "guardar";
  if (f !== "todo") return v.tipo === f;
  return true;
}

function elegirFiltro(f) {
  filtro = f;
  const nav = $("#filtros");
  for (const c of nav.querySelectorAll(".chip")) {
    const activo = c.dataset.filter === f;
    c.setAttribute("aria-pressed", String(activo));
    // En el móvil los filtros se deslizan: deja el elegido a la vista.
    if (activo && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = c.offsetLeft - nav.offsetLeft - 8;
  }
  render();
}

function pasaBusqueda(v) {
  if (!busqueda) return true;
  const texto = plano([v.nombre, v.bodega, v.denominacion, v.pais, v.uvas, v.anada, v.notas, v.lugar, v.ubicacion].join(" "));
  return busqueda.split(/\s+/).every((p) => texto.includes(p));
}

// Clave para ordenar por puntuación: primero los vinos con nota de guías
// (de mayor a menor), luego los que solo tienen Vivino y al final los que
// no tienen ninguna.
function clavePuntuacion(v) {
  const { guias, vivino } = leerPuntuacion(v.puntuacion);
  if (guias.length) return [0, -guias[0].valor];
  if (vivino) return [1, -vivino.nota];
  return [2, 0];
}

function comparar(a, b) {
  if (orden === "puntuacion") {
    const [ga, na] = clavePuntuacion(a), [gb, nb] = clavePuntuacion(b);
    return ga - gb || na - nb || a.nombre.localeCompare(b.nombre);
  }
  if (orden === "urgencia") return (URGENCIA[a.estado] ?? 9) - (URGENCIA[b.estado] ?? 9) || a.nombre.localeCompare(b.nombre);
  if (orden === "anada") return (a.anada ?? 9999) - (b.anada ?? 9999) || a.nombre.localeCompare(b.nombre);
  if (orden === "nombre") return a.nombre.localeCompare(b.nombre);
  if (orden === "reciente") return String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")) || a.nombre.localeCompare(b.nombre);
  if (orden === "fecha") return String(b.fecha_probado ?? "").localeCompare(String(a.fecha_probado ?? ""))
    || String(b.created_at ?? "").localeCompare(String(a.created_at ?? ""));
  if (orden === "mi_nota") return (b.mi_nota ?? -1) - (a.mi_nota ?? -1) || a.nombre.localeCompare(b.nombre);
  if (orden === "precio") return (a.precio ?? 1e9) - (b.precio ?? 1e9) || a.nombre.localeCompare(b.nombre);
  return 0;
}

// Botella dibujada con el color del tipo y las iniciales del vino. Se usa
// mientras el vino no tenga foto.
function botella(v) {
  const iniciales = v.nombre.replace(/[«»"'.]/g, "").split(/\s+/)
    .filter((p) => /^[\p{Lu}\d]/u.test(p)).slice(0, 2).map((p) => p[0]).join("") || v.nombre[0];
  return `<svg class="botella ${esc(v.tipo)}" viewBox="0 0 40 110" aria-hidden="true">
    <path class="vidrio" d="M16 2h8v26c0 6 10 10 10 22v54a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V50c0-12 10-16 10-22z"/>
    <rect class="capsula" x="15" y="2" width="10" height="16" rx="1.5"/>
    <rect class="etiqueta" x="9" y="60" width="22" height="28" rx="2"/>
    <text x="20" y="78" text-anchor="middle">${esc(iniciales.toUpperCase())}</text>
  </svg>`;
}

// La puntuación es texto libre («Peñín 92 · Vivino 3,9/5»). Se separa en
// notas de guías sobre 100, la nota de Vivino sobre 5 y el resto del texto.
// «Sin puntuación…» se descarta.
function leerPuntuacion(texto) {
  const res = { guias: [], vivino: null, otros: [] };
  for (const trozo of String(texto ?? "").split(/\s+·\s+/)) {
    const t = trozo.trim();
    if (!t || /^(aún )?sin puntuación/i.test(t)) continue;
    const viv = t.match(/^Vivino\s+(\d)[,.](\d)\s*\/\s*5/i);
    if (viv && !res.vivino) {
      res.vivino = { texto: t, nota: Number(`${viv[1]}.${viv[2]}`), cifra: `${viv[1]},${viv[2]}` };
      continue;
    }
    const critico = t.match(/^([\p{Lu}][\p{L}.' ]{1,24}?)\s+(\d{2,3}(?:[–-]\d{2,3})?\+?(?=\/100|\s|$)|\d{1,2}(?:[,.]\d)?\/20)(?:\/100)?(\s.*)?$/u);
    if (critico && !/\d/.test(critico[1])) {
      // Para ordenar, «89–91» cuenta como 91, «91+» como 91 y las notas
      // sobre 20 (Decanter) se pasan a 100 multiplicando por 5.
      const sobre20 = critico[2].endsWith("/20");
      const valor = sobre20 ? Number(critico[2].replace(",", ".").slice(0, -3)) * 5
        : Math.max(...critico[2].match(/\d+/g).map(Number));
      res.guias.push({ texto: t, guia: critico[1], nota: critico[2], valor });
      continue;
    }
    res.otros.push(t);
  }
  res.guias.sort((a, b) => b.valor - a.valor);
  return res;
}

const estrellas = (nota) => { const n = Math.round(nota); return "★".repeat(n) + "☆".repeat(5 - n); };

function puntuacionHtml(texto) {
  const { guias, vivino, otros } = leerPuntuacion(texto);
  return [
    ...guias.map((g) => `<span class="sello" title="${esc(g.texto)}"><b>${esc(g.nota)}</b><span>${esc(g.guia)}</span></span>`),
    vivino ? `<span class="vivino" title="${esc(vivino.texto)}"><span class="st" aria-hidden="true">${estrellas(vivino.nota)}</span><b>${vivino.cifra}</b> Vivino</span>` : "",
    ...otros.map((t) => `<span class="score">${esc(t)}</span>`),
  ].join("");
}

// La mejor nota del vino (la de la guía más alta o, si no hay, la de
// Vivino). Solo se ve en la lista compacta del móvil.
function mejorNotaHtml(texto) {
  const { guias, vivino } = leerPuntuacion(texto);
  const [g] = guias;
  if (g) return `<span class="sello mejor" title="${esc(guias.map((x) => x.texto).join(" · "))}"><b>${esc(g.nota)}</b><span>${esc(g.guia)}</span></span>`;
  if (vivino) return `<span class="sello mejor" title="${esc(vivino.texto)}"><b>${vivino.cifra}</b><span>Vivino</span></span>`;
  return "";
}

// «DOCa Rioja (Haro)» → «Rioja», para la lista compacta.
const denominacionCorta = (d) => String(d ?? "").replace(/\s*\(.*?\)\s*/g, " ")
  .replace(/^(DOCa|DOQ|DOCG|DOC|DOP|DO|AOC|AOP|IGP|VT|VdT|Vino de la Tierra( de)?)\s+/i, "").trim();

// Números a la española: 8,5 · 24 €. Con precio_url el precio lo ha buscado
// la app y es aproximado.
const cifra = (n) => Number(n).toLocaleString(locale(), { maximumFractionDigits: 1 });
// En la lista de la compra el enlace es el de la tienda, así que el precio
// se da por bueno.
const precioTexto = (v) => (v.precio == null ? ""
  : `${v.precio_url && listaDe(v) !== "comprar" ? "≈ " : ""}${Number(v.precio).toLocaleString(locale(), { maximumFractionDigits: 2 })} €`);
const euros = (n) => `${Math.round(n).toLocaleString(locale())} €`;
const urlWeb = (u) => /^https?:\/\//.test(u ?? "");
const fechaTexto = (f) => (f ? new Date(`${f}T12:00`).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" }) : "");
// Fecha de hoy en formato AAAA-MM-DD (hora local), para el campo de fecha.
const hoyIso = () => new Date().toLocaleDateString("sv-SE");

// Tu nota de un vino probado: la cifra dentro de un anillo que se llena
// según la nota sobre 10.
function miNotaHtml(n) {
  if (n == null) return `<span class="mi-nota vacia" aria-label="${tr("Sin tu nota")}"><b>—</b></span>`;
  return `<span class="mi-nota" style="--p:${Number(n) * 10}%" aria-label="${tr("Tu nota: {n} de 10", { n: cifra(n) })}"><b>${cifra(n)}</b></span>`;
}

// Marcador de la galería: dos casillas fijas, la mejor nota de las guías
// (con «+N» si hay más; todas están en la ficha) y la de Vivino, con un
// guion si falta. Así todas las tarjetas miden igual.
const casilla = (titulo, val, sub, vacia, title = "") =>
  `<div class="casilla${vacia ? " vacia" : ""}"${title ? ` title="${esc(title)}"` : ""}><span class="lbl">${titulo}</span><span class="val">${val}</span><span class="sub">${sub}</span></div>`;
function casillaGuias(guias) {
  const [mejor, ...resto] = guias;
  return mejor
    ? casilla(tr("Guías"), `${esc(mejor.nota)}${resto.length ? `<small>+${resto.length}</small>` : ""}`,
      esc(mejor.guia), false, guias.map((g) => g.texto).join(" · "))
    : casilla(tr("Guías"), "—", tr("Sin nota"), true);
}
function marcadorHtml(texto) {
  const { guias, vivino } = leerPuntuacion(texto);
  return `<div class="marcador">
    ${casillaGuias(guias)}
    ${vivino
      ? casilla("Vivino", vivino.cifra, `<span class="st" aria-hidden="true">${estrellas(vivino.nota)}</span>`, false, vivino.texto)
      : casilla("Vivino", "—", tr("Sin nota"), true)}
  </div>`;
}

// Línea de tiempo de la ventana de consumo: de la añada (o el inicio de la
// ventana) al final de la ventana, con el tramo bueno y la marca de hoy.
function lineaHtml(v) {
  const w = leerVentana(v.ventana);
  if (!w) return "";
  const ahora = new Date();
  const ano = ahora.getFullYear();
  const hoy = ano + (ahora - new Date(ano, 0, 1)) / (365.25 * 864e5);
  const fin = w.hasta ?? Math.max(w.desde + 8, ano + 3);
  const inicio = Math.min(v.anada ?? w.desde ?? ano, w.desde ?? Infinity, ano, fin);
  const total = Math.max(fin + 1, hoy) - inicio;
  const pos = (x) => `${(((x - inicio) / total) * 100).toFixed(1)}%`;
  const desde = w.desde ?? inicio;
  // Años bajo la barra: el inicio, el comienzo de la ventana si cae en medio y el final.
  const ejes = [[inicio, inicio, "ini"]];
  if (w.desde > inicio && w.desde < fin) ejes.push([w.desde, w.desde, ""]);
  if (fin > inicio) ejes.push([fin, fin + 1, "fin"]);
  return `<div class="linea ${esc(v.estado ?? "")}" aria-hidden="true">
    <div class="barra">
      <span class="tramo${w.hasta == null ? " abierto" : ""}" style="left:${pos(desde)};width:calc(${pos(fin + 1)} - ${pos(desde)})"></span>
      <span class="hoy" style="left:${pos(hoy)}" title="${tr("Hoy")}"></span>
    </div>
    <div class="ejes">${ejes.map(([a, x, clase]) => `<span class="${clase}" style="left:${pos(x)}">${a}</span>`).join("")}</div>
  </div>`;
}

function filaVino(v) {
  if (esProbado(v)) return filaProbado(v);
  if (listaDe(v) === "comprar") return filaComprar(v);
  const meta = [v.bodega, v.denominacion, paisTxt(v.pais)].filter(Boolean).join(" · ");
  const metaCorta = [v.bodega, denominacionCorta(v.denominacion)].filter(Boolean).join(" · ");
  // En la lista compacta del móvil solo se ve el estado, sin la ventana.
  const ventana = v.estado ? `${ESTADOS[v.estado]}${v.ventana ? `<span class="w-vent"> · ${esc(ventanaTxt(v.ventana))}</span>` : ""}` : esc(ventanaTxt(v.ventana));
  const puntos = puntuacionHtml(v.puntuacion) + mejorNotaHtml(v.puntuacion);
  return `
    <li class="wine${v.botellas === 0 ? " agotado" : ""}" data-id="${v.id}">
      <div class="foto ${esc(v.tipo)}" data-ficha>${imagen(v)}<span class="qty" aria-hidden="true">×${v.botellas}</span></div>
      <div class="main" data-ficha>
        <p class="name">${esc(v.nombre)}<span class="anada">${v.anada ?? tr("s/a")}</span></p>
        ${meta ? `<p class="meta larga">${esc(meta)}</p>` : ""}
        ${metaCorta ? `<p class="meta corta">${esc(metaCorta)}</p>` : ""}
        ${v.uvas ? `<p class="meta uvas">${esc(uvasTxt(v.uvas))}</p>` : ""}
        ${ventana || puntos ? `<p class="eval">
          ${ventana ? `<span class="win ${esc(v.estado ?? "")}">${ventana}</span>` : ""}
          ${puntos}
        </p>` : ""}
        ${v.botellas > 0 ? lineaHtml(v) : ""}
      </div>
      ${marcadorHtml(v.puntuacion)}
      <div class="stock-col"><div class="stock">
        <button class="step" type="button" data-delta="-1" aria-label="${tr("Quitar una botella")}" ${v.botellas === 0 ? "disabled" : ""}>−</button>
        <span class="n" aria-label="${botellasTexto(v.botellas)}">${v.botellas}</span>
        <button class="step" type="button" data-delta="1" aria-label="${tr("Añadir una botella")}">+</button>
      </div></div>
    </li>`;
}

// Fila (o tarjeta) de un vino probado: dónde y cuándo, el precio y tu nota
// en lugar de la ventana y las botellas.
function filaProbado(v) {
  const meta = [v.bodega, v.denominacion, paisTxt(v.pais)].filter(Boolean).join(" · ");
  const metaCorta = [v.bodega, denominacionCorta(v.denominacion)].filter(Boolean).join(" · ");
  const donde = [v.lugar, fechaTexto(v.fecha_probado)].filter(Boolean).join(" · ");
  const precio = precioTexto(v);
  const puntos = puntuacionHtml(v.puntuacion) + mejorNotaHtml(v.puntuacion);
  return `
    <li class="wine probado" data-id="${v.id}">
      <div class="foto ${esc(v.tipo)}" data-ficha>${imagen(v)}</div>
      <div class="main" data-ficha>
        <p class="name">${esc(v.nombre)}<span class="anada">${v.anada ?? tr("s/a")}</span></p>
        ${meta ? `<p class="meta larga">${esc(meta)}</p>` : ""}
        ${metaCorta ? `<p class="meta corta">${esc(metaCorta)}</p>` : ""}
        ${v.uvas ? `<p class="meta uvas">${esc(uvasTxt(v.uvas))}</p>` : ""}
        ${donde ? `<p class="meta donde"><svg aria-hidden="true"><use href="#i-copa"/></svg><span>${esc(donde)}</span></p>` : ""}
        ${precio || puntos ? `<p class="eval">
          ${precio ? `<span class="precio" title="${tr(v.precio_url ? "Precio aproximado de la botella en tiendas" : "Precio de la botella")}">${precio}</span>` : ""}
          ${puntos}
        </p>` : ""}
      </div>
      <div class="marcador">
        ${v.mi_nota != null ? casilla(tr("Tu nota"), cifra(v.mi_nota), tr("de 10"), false) : casilla(tr("Tu nota"), "—", tr("Sin nota"), true)}
        ${precio ? casilla(tr("Precio"), esc(precio.replace("≈ ", "")), tr(v.precio_url ? "aprox. en tiendas" : "la botella"), false)
          : casilla(tr("Precio"), "—", tr("Sin precio"), true)}
      </div>
      <div class="nota-col" data-ficha>${miNotaHtml(v.mi_nota)}</div>
    </li>`;
}

// Fila (o tarjeta) de un vino por comprar: el precio en lugar de las botellas.
function filaComprar(v) {
  const meta = [v.bodega, v.denominacion, paisTxt(v.pais)].filter(Boolean).join(" · ");
  const metaCorta = [v.bodega, denominacionCorta(v.denominacion)].filter(Boolean).join(" · ");
  const precio = precioTexto(v);
  const puntos = puntuacionHtml(v.puntuacion) + mejorNotaHtml(v.puntuacion);
  return `
    <li class="wine probado comprar" data-id="${v.id}">
      <div class="foto ${esc(v.tipo)}" data-ficha>${imagen(v)}</div>
      <div class="main" data-ficha>
        <p class="name">${esc(v.nombre)}<span class="anada">${v.anada ?? tr("s/a")}</span></p>
        ${meta ? `<p class="meta larga">${esc(meta)}</p>` : ""}
        ${metaCorta ? `<p class="meta corta">${esc(metaCorta)}</p>` : ""}
        ${v.uvas ? `<p class="meta uvas">${esc(uvasTxt(v.uvas))}</p>` : ""}
        ${v.estado || puntos ? `<p class="eval">
          ${v.estado ? `<span class="win ${esc(v.estado)}">${ESTADOS[v.estado]}${v.ventana ? `<span class="w-vent"> · ${esc(ventanaTxt(v.ventana))}</span>` : ""}</span>` : ""}
          ${puntos}
        </p>` : ""}
      </div>
      <div class="marcador">
        ${precio ? casilla(tr("Precio"), esc(precio), tr(urlWeb(v.precio_url) ? "en la tienda" : "la botella"), false) : casilla(tr("Precio"), "—", tr("Sin precio"), true)}
        ${casillaGuias(leerPuntuacion(v.puntuacion).guias)}
      </div>
      <div class="nota-col precio-col" data-ficha><b${precio ? "" : ' class="vacia"'}>${precio ? esc(precio) : "—"}</b></div>
    </li>`;
}

// Botellas abiertas de un vino, para su ficha, y cada línea del diario.
function consumoHtml(c, conNombre = false) {
  const detalle = [c.ocasion, c.comentario].filter(Boolean).join(" · ");
  return `<li><button type="button" class="consumo" data-consumo="${c.id}">
    <span class="cuando">${esc(fechaTexto(c.fecha))}</span>
    <span class="que">${conNombre ? `<b>${esc(c.nombre)}${c.anada ? ` ${c.anada}` : ""}</b>` : ""}${detalle ? `<span>${esc(detalle)}</span>` : conNombre ? "" : `<span class="vacio-txt">${tr("Sin anotar")}</span>`}</span>
    ${c.nota != null ? `<span class="nota">${cifra(c.nota)}</span>` : ""}
  </button></li>`;
}
function diarioHtml(v) {
  const abiertas = consumos.filter((c) => c.vino_id === v.id);
  if (!abiertas.length) return "";
  return `<div class="ficha-bloque"><h3>${tr("Botellas abiertas")}</h3><ul class="diario">${abiertas.map((c) => consumoHtml(c)).join("")}</ul></div>`;
}

// Ficha del vino: panel que sube desde abajo en el móvil y entra por la
// derecha en el ordenador.
function pintarFicha() {
  const v = vinos.find((x) => x.id === fichaId);
  if (!v) { if ($("#ficha").open) $("#ficha").close(); return; }
  const meta = [v.bodega, v.denominacion, paisTxt(v.pais)].filter(Boolean).join(" · ");
  const ventana = v.estado ? `${ESTADOS[v.estado]}${v.ventana ? " · " + ventanaTxt(v.ventana) : ""}` : ventanaTxt(v.ventana);
  const puntos = puntuacionHtml(v.puntuacion);
  if (esProbado(v)) return pintarFichaProbado(v, meta, puntos);
  if (listaDe(v) === "comprar") return pintarFichaComprar(v, meta, puntos);
  const precio = precioTexto(v);
  ponerFicha(`
    <div class="ficha-cuerpo">
      <span class="asa" aria-hidden="true"></span>
      <button class="btn ghost icono cerrar" type="button" data-cerrar aria-label="${tr("Cerrar")}"><svg aria-hidden="true"><use href="#i-cerrar"/></svg></button>
      <div class="foto ficha-foto ${esc(v.tipo)}">${imagen(v)}</div>
      <div class="ficha-texto">
        <h2 class="ficha-nombre">${esc(v.nombre)}<span class="anada">${v.anada ?? tr("s/a")}</span></h2>
        ${meta ? `<p class="meta">${esc(meta)}</p>` : ""}
        ${v.uvas ? `<p class="meta uvas">${esc(uvasTxt(v.uvas))}</p>` : ""}
        ${v.ubicacion ? `<p class="meta donde ubic"><svg aria-hidden="true"><use href="#i-pin"/></svg><span>${esc(v.ubicacion)}</span></p>` : ""}
        ${precio ? `<p class="meta">${esc(precio)} ${tr("la botella")}${urlWeb(v.precio_url) ? ` · <a href="${esc(v.precio_url)}" target="_blank" rel="noopener">${tr("ver tienda")}</a>` : ""}</p>` : ""}
        ${ventana || puntos ? `<p class="eval">${ventana ? `<span class="win ${esc(v.estado ?? "")}">${esc(ventana)}</span>` : ""}${puntos}</p>` : ""}
        ${lineaHtml(v)}
        ${diarioHtml(v)}
        ${notasHtml(v)}
        ${v.cata ? `<div class="ficha-bloque"><h3>${tr("Nota de cata")}</h3><p class="cata">${esc(cataTxt(v))}</p></div>` : ""}
        ${v.notas ? `<div class="ficha-bloque"><h3>${tr("Notas")}</h3><p>${esc(notasTxt(v))}</p></div>` : ""}
      </div>
      <div class="ficha-acciones">
        <div class="stock">
          <button class="step" type="button" data-delta="-1" aria-label="${tr("Quitar una botella")}" ${v.botellas === 0 ? "disabled" : ""}>−</button>
          <span class="n" aria-label="${botellasTexto(v.botellas)}">${v.botellas}</span>
          <button class="step" type="button" data-delta="1" aria-label="${tr("Añadir una botella")}">+</button>
        </div>
        <span class="sp"></span>
        <button class="btn ghost editar" type="button" data-editar><svg aria-hidden="true"><use href="#i-editar"/></svg>${tr("Editar")}</button>
        <button class="btn primary abrir" type="button" data-abrir ${v.botellas === 0 ? "disabled" : ""}><svg aria-hidden="true"><use href="#i-copa"/></svg>${tr("Abrir una")}</button>
      </div>
    </div>`);
}

function pintarFichaProbado(v, meta, puntos) {
  const precio = precioTexto(v);
  const fecha = fechaTexto(v.fecha_probado);
  ponerFicha(`
    <div class="ficha-cuerpo">
      <span class="asa" aria-hidden="true"></span>
      <button class="btn ghost icono cerrar" type="button" data-cerrar aria-label="${tr("Cerrar")}"><svg aria-hidden="true"><use href="#i-cerrar"/></svg></button>
      <div class="foto ficha-foto ${esc(v.tipo)}">${imagen(v)}</div>
      <div class="ficha-texto">
        <h2 class="ficha-nombre">${esc(v.nombre)}<span class="anada">${v.anada ?? tr("s/a")}</span></h2>
        ${meta ? `<p class="meta">${esc(meta)}</p>` : ""}
        ${v.uvas ? `<p class="meta uvas">${esc(uvasTxt(v.uvas))}</p>` : ""}
        ${puntos ? `<p class="eval">${puntos}</p>` : ""}
        <div class="ficha-probado">
          ${miNotaHtml(v.mi_nota)}
          <div>
            <p class="donde">${v.lugar ? esc(v.lugar) : tr("Sin lugar")}</p>
            ${fecha ? `<p class="meta">${esc(fecha)}</p>` : ""}
            ${precio ? `<p class="meta">${esc(precio)} ${tr("la botella")}${v.precio_url && /^https?:\/\//.test(v.precio_url)
              ? ` · <a href="${esc(v.precio_url)}" target="_blank" rel="noopener">${tr("ver tienda")}</a>` : ""}</p>` : ""}
          </div>
        </div>
        ${notasHtml(v)}
        ${v.cata ? `<div class="ficha-bloque"><h3>${tr("Nota de cata")}</h3><p class="cata">${esc(cataTxt(v))}</p></div>` : ""}
        ${v.notas ? `<div class="ficha-bloque"><h3>${tr("Notas")}</h3><p>${esc(notasTxt(v))}</p></div>` : ""}
      </div>
      <div class="ficha-acciones">
        <button class="btn ghost icono editar" type="button" data-editar aria-label="${tr("Editar")}" title="${tr("Editar")}"><svg aria-hidden="true"><use href="#i-editar"/></svg></button>
        <span class="sp"></span>
        <button class="btn ghost pasar" type="button" data-querer><svg aria-hidden="true"><use href="#i-bolsa"/></svg>${tr("Lo quiero")}</button>
        <button class="btn primary pasar" type="button" data-pasar><svg aria-hidden="true"><use href="#i-bodega"/></svg>${tr("A la bodega")}</button>
      </div>
    </div>`);
}

function pintarFichaComprar(v, meta, puntos) {
  const precio = precioTexto(v);
  const ventana = v.estado ? `${ESTADOS[v.estado]}${v.ventana ? " · " + ventanaTxt(v.ventana) : ""}` : ventanaTxt(v.ventana);
  ponerFicha(`
    <div class="ficha-cuerpo">
      <span class="asa" aria-hidden="true"></span>
      <button class="btn ghost icono cerrar" type="button" data-cerrar aria-label="${tr("Cerrar")}"><svg aria-hidden="true"><use href="#i-cerrar"/></svg></button>
      <div class="foto ficha-foto ${esc(v.tipo)}">${imagen(v)}</div>
      <div class="ficha-texto">
        <h2 class="ficha-nombre">${esc(v.nombre)}<span class="anada">${v.anada ?? tr("s/a")}</span></h2>
        ${meta ? `<p class="meta">${esc(meta)}</p>` : ""}
        ${v.uvas ? `<p class="meta uvas">${esc(uvasTxt(v.uvas))}</p>` : ""}
        ${ventana || puntos ? `<p class="eval">${ventana ? `<span class="win ${esc(v.estado ?? "")}">${esc(ventana)}</span>` : ""}${puntos}</p>` : ""}
        <div class="ficha-probado ficha-compra">
          <span class="precio-grande${precio ? "" : " vacia"}">${precio ? esc(precio) : "—"}</span>
          <div>
            <p class="donde">${tr(precio ? "la botella" : "Sin precio")}</p>
            ${urlWeb(v.precio_url) ? `<p class="meta"><a href="${esc(v.precio_url)}" target="_blank" rel="noopener">${tr("Ver en la tienda")}</a></p>` : ""}
          </div>
        </div>
        ${notasHtml(v)}
        ${v.cata ? `<div class="ficha-bloque"><h3>${tr("Nota de cata")}</h3><p class="cata">${esc(cataTxt(v))}</p></div>` : ""}
        ${v.notas ? `<div class="ficha-bloque"><h3>${tr("Notas")}</h3><p>${esc(notasTxt(v))}</p></div>` : ""}
      </div>
      <div class="ficha-acciones">
        <button class="btn ghost editar" type="button" data-editar><svg aria-hidden="true"><use href="#i-editar"/></svg>${tr("Editar")}</button>
        <span class="sp"></span>
        <button class="btn primary pasar" type="button" data-comprado><svg aria-hidden="true"><use href="#i-bodega"/></svg>${tr("Ya lo compré")}</button>
      </div>
    </div>`);
}

// En alemán, la cata y las notas traducidas si ya las hay; si no, las originales.
const cataTxt = (v) => (idioma() === "de" && v.cata_de ? v.cata_de : v.cata);
const notasTxt = (v) => (idioma() === "de" && v.notas_de ? v.notas_de : v.notas);

// Pide en segundo plano la traducción al alemán de la cata y las notas de
// un vino. Si falla, se sigue viendo el texto original.
async function traducir(id) {
  if (!store.traductor || soloVer()) return;
  try {
    const { vino } = await store.traductor.traducir(id);
    const v = vinos.find((x) => x.id === vino.id);
    if (!v) return;
    v.cata_de = vino.cata_de;
    v.notas_de = vino.notas_de;
    render();
  } catch (err) { console.warn("Sin traducción", err); }
}

// Con la app en alemán, traduce los vinos que aún no tienen traducción (por
// ejemplo, los añadidos desde el chat de Claude). Uno detrás de otro y como
// mucho 15 cada vez, para no gastar de golpe.
let traduciendo = false;
async function traducirPendientes() {
  if (traduciendo || idioma() !== "de" || !store?.traductor || soloVer()) return;
  traduciendo = true;
  const pendientes = vinos.filter((v) => (v.cata && !v.cata_de) || (v.notas && !v.notas_de)).slice(0, 15);
  for (const v of pendientes) await traducir(v.id);
  traduciendo = false;
}

// Fuentes de las puntuaciones (enlaces) y botón para volver a buscarlas.
function notasHtml(v) {
  const fuentes = Array.isArray(v.puntuacion_fuentes) ? v.puntuacion_fuentes.filter((f) => /^https?:\/\//.test(f.url)) : [];
  const puede = store.puntuaciones && !soloVer();
  if (!fuentes.length && !puede) return "";
  const buscando = buscandoNotas.has(v.id);
  return `<div class="ficha-bloque notas-fuentes"><h3>${tr("Puntuaciones")}</h3>
    ${fuentes.length ? `<p class="meta">${fuentes.map((f) =>
      `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.fuente)} ${esc(f.nota)}</a>`).join(" · ")}</p>` : ""}
    ${puede ? `<button class="btn ghost" type="button" data-puntuaciones ${buscando ? "disabled" : ""}>${
      tr(buscando ? "Buscando en la web…" : "Buscar puntuaciones y precio en la web")}</button>` : ""}
  </div>`;
}

// Busca las notas de guías y Vivino de un vino (tarda entre 30 s y 2 min).
async function buscarPuntuaciones(id) {
  if (buscandoNotas.has(id)) return;
  buscandoNotas.add(id);
  if (fichaId === id) pintarFicha();
  try {
    const { vino, encontradas, precio } = await store.puntuaciones.buscar(id);
    vinos = vinos.map((x) => (x.id === vino.id ? vino : x));
    toast((encontradas ? tr(encontradas === 1 ? "{nombre}: 1 puntuación encontrada" : "{nombre}: {n} puntuaciones encontradas", { nombre: vino.nombre, n: encontradas })
      : tr("{nombre}: no hay puntuaciones publicadas de esta añada", { nombre: vino.nombre })) + (precio ? tr(" · botella ≈ {precio} €", { precio }) : ""));
  } catch (err) {
    toast(tr("No se pudieron buscar las puntuaciones: ") + (err.message || err));
  } finally {
    buscandoNotas.delete(id);
    render();
  }
}

// origen es la foto de la fila que se ha tocado: donde el navegador lo
// admite, la foto «vuela» de la lista a la ficha.
function abrirFicha(v, origen = null) {
  const d = $("#ficha");
  const abrir = () => {
    fichaId = v.id;
    pintarFicha();
    if (!d.open) d.showModal();
    d.querySelector(".ficha-cuerpo").scrollTop = 0;
    // El foco va al panel y no al botón de cerrar, para que no salga resaltado.
    d.focus();
  };
  if (!origen || d.open || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return abrir();
  origen.style.viewTransitionName = "foto-vino";
  d.classList.add("con-vuelo");
  const t = document.startViewTransition(() => {
    origen.style.viewTransitionName = "";
    abrir();
    d.querySelector(".ficha-foto").style.viewTransitionName = "foto-vino";
  });
  t.finished.finally(() => {
    d.classList.remove("con-vuelo");
    const foto = d.querySelector(".ficha-foto");
    if (foto) foto.style.viewTransitionName = "";
  });
}

function render() {
  const probados = pestana === "probados", comprar = pestana === "comprar", esBodega = pestana === "bodega";
  const actuales = vinos.filter(enPestana);
  const enStock = actuales.filter((v) => v.botellas > 0);
  // En la bodega se cuentan botellas; en las otras listas, vinos.
  const botellas = (lista) => (esBodega ? lista.reduce((s, v) => s + v.botellas, 0) : lista.length);
  const porTipo = tipos().map(([t, nombre]) => [t, nombre, botellas(actuales.filter((v) => v.tipo === t))]).filter(([, , n]) => n);
  const pronto = !esBodega ? 0 : enStock.filter((v) => v.estado === "ya" || v.estado === "urg").length;
  const total = botellas(actuales);
  const notas = actuales.filter((v) => v.mi_nota != null).map((v) => Number(v.mi_nota));
  const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
  // Lo que costaría la lista de la compra y lo que vale la bodega (precio
  // por botellas, solo de los vinos que tienen precio).
  const coste = actuales.reduce((s, v) => s + (Number(v.precio) || 0), 0);
  const valor = enStock.reduce((s, v) => s + (Number(v.precio) || 0) * v.botellas, 0);
  const sinPrecio = enStock.filter((v) => v.precio == null).length;
  const resumenBotellas = probados
    ? `${tr(total === 1 ? "vino probado" : "vinos probados")}${media != null ? tr(" · nota media {n}", { n: cifra(Math.round(media * 10) / 10) }) : ""}`
    : comprar ? `${tr(total === 1 ? "vino por comprar" : "vinos por comprar")}${coste ? tr(" · {euros} en total", { euros: euros(coste) }) : ""}`
    : `${tr(total === 1 ? "botella" : "botellas")} · ${enStock.length} ${tr(enStock.length === 1 ? "vino" : "vinos")}`;
  // En el resumen plegado del móvil hay menos sitio.
  const resumenCorto = probados ? `${tr(total === 1 ? "probado" : "probados")}${media != null ? tr(" · media {n}", { n: cifra(Math.round(media * 10) / 10) }) : ""}`
    : comprar ? `${tr("por comprar")}${coste ? ` · ${euros(coste)}` : ""}` : resumenBotellas;
  for (const b of document.querySelectorAll("#pestanas [data-pestana]")) {
    b.querySelector(".num").textContent = vinos.filter((v) => listaDe(v) === b.dataset.pestana).length || "";
  }
  $("#resumen").classList.toggle("abierto", resumenAbierto);
  $("#resumen").innerHTML = actuales.length ? `
    <button type="button" class="plegar" aria-expanded="${resumenAbierto}" aria-label="${tr(resumenAbierto ? "Plegar el resumen" : "Desplegar el resumen")}">
      <span class="total">${total}<small>${resumenCorto}</small></span>
      <span class="mini" aria-hidden="true">${porTipo.map(([t, , n]) => `<span><span class="dot ${t}"></span>${n}</span>`).join("")}</span>
      <svg class="flecha" aria-hidden="true"><use href="#i-flecha"/></svg>
    </button>
    <p class="total">${total}<small>${resumenBotellas}</small></p>
    ${total ? `<div class="compo" role="img" aria-label="${porTipo.map(([t, nombre, n]) => `${n} ${n === 1 ? tr(t) : minus(nombre)}`).join(", ")}">
      ${porTipo.map(([t, nombre, n]) => `<span class="${t}${filtro === t ? " activo" : ""}" style="flex:${n}" data-tipo="${t}" title="${tr("Ver {tipo}", { tipo: minus(nombre) })}"></span>`).join("")}</div>` : ""}
    <ul class="tally${porTipo.some(([t]) => t === filtro) ? " filtrado" : ""}">${porTipo.map(([t, nombre, n]) =>
      `<li><button type="button" class="${t}" data-tipo="${t}" aria-pressed="${filtro === t}" aria-label="${tr("Ver {tipo}", { tipo: minus(nombre) })}"><b>${n}</b><span><span class="dot ${t}"></span>${n === 1 ? tr(t) : minus(nombre)}</span></button></li>`).join("")}</ul>
    ${esBodega && valor ? `<p class="valor"><b>${euros(valor)}</b> ${tr("de valor aproximado")}${sinPrecio ? tr(sinPrecio === 1 ? " · 1 vino sin precio" : " · {n} vinos sin precio", { n: sinPrecio }) : ""}</p>` : ""}
    ${pronto ? `<button class="alerta" type="button" id="btn-pronto">
      <svg aria-hidden="true"><use href="#i-reloj"/></svg>
      <span class="largo">${tr(pronto === 1 ? "1 vino conviene beberlo antes de que acabe {ano}" : "{n} vinos conviene beberlos antes de que acabe {ano}", { n: pronto, ano: new Date().getFullYear() + 1 })}</span>
      <span class="corto">${tr("{n} para beber pronto", { n: pronto })}</span>
      <span class="ir">${tr("Ver")}</span></button>` : ""}
    ${esBodega ? `<div class="atajos">
      ${enStock.length ? `<button class="atajo principal" type="button" data-atajo="sumiller"><svg aria-hidden="true"><use href="#i-chispa"/></svg>${tr("¿Qué abro hoy?")}</button>` : ""}
      <button class="atajo" type="button" data-atajo="estadisticas"><svg aria-hidden="true"><use href="#i-grafico"/></svg>${tr("Estadísticas")}</button>
    </div>` : ""}` : "";

  for (const c of document.querySelectorAll("#filtros .chip")) {
    c.querySelector(".num").textContent = actuales.filter((v) => pasaFiltro(v, c.dataset.filter)).length || "";
  }

  $("#vacio").hidden = !esBodega || actuales.length > 0;
  $("#vacio-probados").hidden = !probados || actuales.length > 0;
  $("#vacio-comprar").hidden = !comprar || actuales.length > 0;
  $(".controles").hidden = !esBodega && !actuales.length;

  const visibles = actuales.filter((v) => pasaFiltro(v) && pasaBusqueda(v));
  if (esBodega && filtro !== "agotados" && !busqueda) {
    // Por defecto los agotados van al final de cada grupo.
    visibles.sort((a, b) => (a.botellas === 0) - (b.botellas === 0));
  }

  const vistaAhora = vistaReal();
  let html;
  if (vistaAhora === "calendario") {
    html = calendarioHtml(visibles);
  } else if (orden === "tipo") {
    html = tipos().map(([t, nombre]) => {
      const grupo = visibles.filter((v) => v.tipo === t);
      if (!grupo.length) return "";
      const n = botellas(grupo);
      return `<section class="grupo ${t}"><h2>${nombre} <span class="count">${n} ${tr(esBodega ? "botellas" : n === 1 ? "vino" : "vinos")}</span></h2>
        <ol class="ledger">${grupo.map(filaVino).join("")}</ol></section>`;
    }).join("");
  } else {
    const ordenados = [...visibles].sort(comparar);
    html = ordenados.length ? `<section class="grupo"><ol class="ledger">${ordenados.map(filaVino).join("")}</ol></section>` : "";
  }
  $("#lista").innerHTML = html || (actuales.length ? sinResultadosHtml() : "");
  $("#lista").classList.toggle("galeria", vistaAhora === "galeria");
  $("#lista").classList.toggle("calendario", vistaAhora === "calendario");
  $(".orden").hidden = vistaAhora === "calendario";
  for (const b of document.querySelectorAll(".vista")) b.setAttribute("aria-pressed", String(b.dataset.vista === vistaAhora));
  if ($("#ficha").open) pintarFicha();
  if ($("#dlg-estadisticas").open) pintarEstadisticas();
}

// ---- Calendario de consumo ----
// Una fila por vino con su ventana sobre un eje de años común, ordenadas
// por lo que antes se acaba. El eje va del año pasado a dentro de diez.
function calendarioHtml(lista) {
  const ahora = new Date();
  const ano = ahora.getFullYear();
  const ini = ano - 1, fin = ano + 10, total = fin - ini;
  const hoy = ano + (ahora - new Date(ano, 0, 1)) / (365.25 * 864e5);
  const pos = (x) => `${(((Math.min(fin, Math.max(ini, x)) - ini) / total) * 100).toFixed(2)}%`;
  const filas = lista.filter((v) => v.botellas > 0).map((v) => ({ v, w: leerVentana(v.ventana) }));
  const con = filas.filter((f) => f.w).sort((a, b) => (a.w.hasta ?? 9999) - (b.w.hasta ?? 9999)
    || (a.w.desde ?? 0) - (b.w.desde ?? 0) || a.v.nombre.localeCompare(b.v.nombre));
  const sin = filas.filter((f) => !f.w).sort((a, b) => a.v.nombre.localeCompare(b.v.nombre));
  if (!filas.length) return "";
  const anos = Array.from({ length: total }, (_, i) => ini + i);
  const nombre = (v) => `<div class="cal-nombre" data-ficha><b>${esc(v.nombre)}</b><span>${v.anada ?? tr("s/a")} · ×${v.botellas}</span></div>`;
  const fila = ({ v, w }) => {
    const desde = w.desde ?? v.anada ?? ini;
    const hasta = w.hasta ?? fin;
    const pasada = hasta < ini;
    const estilo = pasada ? "left:0;width:10px" : `left:${pos(desde)};width:calc(${pos(hasta + 1)} - ${pos(desde)})`;
    const cuando = v.estado ? `${ESTADOS[v.estado]}${v.ventana ? " · " + ventanaTxt(v.ventana) : ""}` : ventanaTxt(v.ventana);
    return `<li class="wine cal-fila" data-id="${v.id}">
      ${nombre(v)}
      <div class="cal-pista" data-ficha style="--n:${total}" title="${esc(cuando ?? "")}">
        <span class="cal-barra ${esc(v.estado ?? "")}${w.hasta == null && !pasada ? " abierta" : ""}${desde < ini && !pasada ? " desde-antes" : ""}" style="${estilo}"></span>
        <span class="cal-hoy" style="left:${pos(hoy)}"></span>
        ${pasada ? `<span class="cal-nota">${tr("acabó en {ano}", { ano: hasta })}</span>` : ""}
      </div>
    </li>`;
  };
  return `<section class="grupo cal">
    <div class="cal-cab" aria-hidden="true"><span></span><div class="cal-anos">${anos.map((a) => `<span${a === ano ? ' class="este"' : ""}>${String(a).slice(2)}</span>`).join("")}</div></div>
    <ol class="ledger">${con.map(fila).join("")}</ol>
    ${sin.length ? `<h2 class="cal-sin">${tr("Sin ventana")} <span class="count">${sin.length} ${tr(sin.length === 1 ? "vino" : "vinos")}</span></h2>
      <ol class="ledger">${sin.map(({ v }) => `<li class="wine cal-fila sin" data-id="${v.id}">${nombre(v)}</li>`).join("")}</ol>` : ""}
  </section>`;
}

// ---- ¿Qué abro hoy? ----
// Sin Claude (modo demo): tres vinos por urgencia, con una pista del tipo
// según lo que se va a comer.
function recomendarLocal(pregunta) {
  const t = plano(pregunta);
  // Palabras en español y en alemán (sin acentos ni diéresis).
  const tipo = /carne|cordero|asado|brasa|chulet|caza|guiso|queso|fleisch|lamm|grill|brat|wild|kase|steak|gulasch|rind/.test(t) ? "tinto"
    : /pescad|marisc|sushi|ensalada|arroz|liger|fisch|meeres|salat|leicht|spargel|risotto/.test(t) ? "blanco"
    : /aperitiv|celebr|brind|fiesta|cumple|feier|fest|geburtstag|anstoss|freunde/.test(t) ? "espumoso" : null;
  const candidatos = vinos.filter((v) => listaDe(v) === "bodega" && v.botellas > 0 && v.estado !== "guardar")
    .sort((a, b) => (b.tipo === tipo) - (a.tipo === tipo) || (URGENCIA[a.estado] ?? 2) - (URGENCIA[b.estado] ?? 2));
  const motivos = { urg: tr("Su ventana ya ha pasado: mejor abrirlo cuanto antes."), ya: tr("Conviene beberlo pronto."), punto: tr("Está en su punto.") };
  return {
    comentario: tr("Modo demo: elegidos por urgencia, sin Claude."),
    recomendaciones: candidatos.slice(0, 3).map((v) => ({ vino_id: v.id, motivo: motivos[v.estado] ?? tr("Listo para beber."), servicio: "" })),
  };
}

function abrirSumiller() {
  $("#sumiller-res").innerHTML = "";
  $("#dlg-sumiller").showModal();
}

async function proponer(e) {
  e.preventDefault();
  const pregunta = $("#form-sumiller").elements.pregunta.value.trim();
  const res = $("#sumiller-res");
  const boton = $("#btn-proponer");
  boton.disabled = true;
  res.innerHTML = `<p class="meta">${tr(store.sumiller ? "Claude está mirando tu bodega… (unos segundos)" : "Pensando…")}</p>`;
  try {
    const { comentario, recomendaciones } = store.sumiller ? await store.sumiller.recomendar(pregunta) : recomendarLocal(pregunta);
    const filas = recomendaciones.map((r) => ({ r, v: vinos.find((x) => x.id === r.vino_id) })).filter((f) => f.v);
    res.innerHTML = (comentario ? `<p class="rec-comentario">${esc(comentario)}</p>` : "")
      + (filas.length ? `<ol class="recs">${filas.map(({ r, v }, i) => `<li><button type="button" class="rec" data-id="${v.id}">
          <span class="foto ${esc(v.tipo)}">${imagen(v)}</span>
          <span class="rec-txt">
            <span class="rec-num">${i + 1}</span>
            <b>${esc(v.nombre)}<span class="anada">${v.anada ?? tr("s/a")}</span></b>
            <span class="motivo">${esc(r.motivo)}</span>
            ${r.servicio ? `<span class="servicio">${esc(r.servicio)}</span>` : ""}
          </span>
        </button></li>`).join("")}</ol>` : `<p class="meta">${tr("No he encontrado nada que proponer.")}</p>`);
  } catch (err) {
    res.innerHTML = `<p class="meta">${tr("No se pudo proponer: ")}${esc(err.message || err)}</p>`;
  } finally {
    boton.disabled = false;
  }
}

// ---- Estadísticas ----
// Suma un peso por clave y devuelve [clave, total] de mayor a menor.
function sumarPor(lista, claves, peso) {
  const m = new Map();
  for (const x of lista) for (const k of [claves(x)].flat()) if (k) m.set(k, (m.get(k) ?? 0) + peso(x));
  return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
}

// Uvas de un vino: «Merlot 75 %, Cabernet Sauvignon 25 %» → dos uvas. Se
// descartan las frases que no son una variedad («12 meses en barrica»).
function uvasDe(v) {
  return [...new Set(String(v.uvas ?? "").replace(/\(.*?\)/g, " ").split(/,|·|;|\/|\s+y\s+/)
    .map((s) => s.replace(/\d+([,.]\d+)?\s*%/g, "").replace(/\s+(mayoritario|con\s|vinificado|y otras|base).*$/i, "").trim())
    .filter((s) => /^\p{Lu}/u.test(s) && s.length <= 26 && !/^(coupage|otras|crianza)/i.test(s)))];
}

// Barras horizontales: una por categoría, con su cifra a la derecha.
function barrasHtml(pares, { max = 8, clase = () => "", unidad = ["botella", "botellas"], otros = true } = {}) {
  if (!pares.length) return `<p class="meta">${tr("Sin datos todavía.")}</p>`;
  const vistas = pares.slice(0, max);
  const resto = pares.slice(max).reduce((s, [, n]) => s + n, 0);
  if (resto && otros) vistas.push([tr("Otros ({n})", { n: pares.length - max }), resto]);
  const tope = Math.max(...vistas.map(([, n]) => n));
  return `<ul class="barras">${vistas.map(([k, n]) => `<li title="${esc(k)}: ${n} ${tr(n === 1 ? unidad[0] : unidad[1])}">
    <span class="lbl">${esc(k)}</span>
    <span class="pista"><span class="barra ${clase(k)}" style="width:${((n / tope) * 100).toFixed(1)}%"></span></span>
    <b>${n}</b></li>`).join("")}</ul>`;
}

// Columnas: una por año o por mes, con la cifra encima.
function columnasHtml(pares, unidad = ["botella", "botellas"]) {
  const tope = Math.max(1, ...pares.map(([, n]) => n));
  return `<div class="columnas" style="--n:${pares.length}">${pares.map(([k, n, titulo]) => `<div class="col" title="${esc(titulo ?? k)}: ${n} ${tr(n === 1 ? unidad[0] : unidad[1])}">
    <b>${n || ""}</b><span class="barra${n ? "" : " cero"}" style="height:${n ? Math.max(4, (n / tope) * 100).toFixed(1) : 0}%"></span><span class="lbl">${esc(k)}</span></div>`).join("")}</div>`;
}

function pintarEstadisticas() {
  const bodega = vinos.filter((v) => listaDe(v) === "bodega" && v.botellas > 0);
  const nBotellas = bodega.reduce((s, v) => s + v.botellas, 0);
  const valor = bodega.reduce((s, v) => s + (Number(v.precio) || 0) * v.botellas, 0);
  const ano = new Date().getFullYear();
  const esteAno = consumos.filter((c) => String(c.fecha).startsWith(String(ano)));
  const notas = consumos.filter((c) => c.nota != null).map((c) => Number(c.nota));
  const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
  const dato = (valorTxt, etiqueta) => `<div class="dato"><b>${valorTxt}</b><span>${etiqueta}</span></div>`;
  const peso = (v) => v.botellas;
  const nombreTipo = Object.fromEntries(tipos());
  const porTipo = sumarPor(bodega, (v) => v.tipo, peso);
  // Añadas: una columna por año entre la más vieja y la más joven (con
  // huecos a cero) si caben; si no, solo los años que hay.
  const porAnada = new Map(sumarPor(bodega.filter((v) => v.anada), (v) => v.anada, peso));
  const anos = [...porAnada.keys()].sort((a, b) => a - b);
  const seguidos = anos.length && anos.at(-1) - anos[0] < 16
    ? Array.from({ length: anos.at(-1) - anos[0] + 1 }, (_, i) => anos[0] + i) : anos;
  const sinAnada = bodega.filter((v) => !v.anada).reduce((s, v) => s + v.botellas, 0);
  // Botellas abiertas en los últimos doce meses.
  const meses = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(ano, new Date().getMonth() - 11 + i, 1);
    const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return [d.toLocaleDateString(locale(), { month: "short" }).replace(".", ""), consumos.filter((c) => String(c.fecha).startsWith(clave)).length,
      d.toLocaleDateString(locale(), { month: "long", year: "numeric" })];
  });
  const bloque = (titulo, cuerpo, nota = "") => `<section class="est-bloque"><h3>${titulo}</h3>${cuerpo}${nota ? `<p class="meta">${nota}</p>` : ""}</section>`;
  $("#estadisticas").innerHTML = `
    <div class="datos">
      ${dato(nBotellas, tr(nBotellas === 1 ? "botella" : "botellas"))}
      ${dato(bodega.length, tr(bodega.length === 1 ? "vino" : "vinos"))}
      ${valor ? dato(euros(valor), tr("valor aproximado")) : ""}
      ${dato(esteAno.length, tr(esteAno.length === 1 ? "abierta en {ano}" : "abiertas en {ano}", { ano }))}
      ${media != null ? dato(cifra(Math.round(media * 10) / 10), tr("nota media de lo abierto")) : ""}
    </div>
    <div class="est-rejilla">
      ${bloque(tr("Por tipo"), barrasHtml(porTipo.map(([t, n]) => [nombreTipo[t] ?? t, n, t]), { clase: (k) => porTipo.find(([t]) => (nombreTipo[t] ?? t) === k)?.[0] ?? "" }))}
      ${bloque(tr("Cuándo beber"), barrasHtml(Object.keys(ESTADOS).map((e) => [ESTADOS[e], bodega.filter((v) => v.estado === e).reduce((s, v) => s + v.botellas, 0)]).filter(([, n]) => n),
        { clase: (k) => "e-" + Object.keys(ESTADOS).find((e) => ESTADOS[e] === k) }))}
      ${bloque(tr("Por país"), barrasHtml(sumarPor(bodega, (v) => paisTxt(v.pais), peso), { max: 7 }))}
      ${bloque(tr("Por uva"), barrasHtml(sumarPor(bodega, uvasDe, peso), { max: 8, otros: false }), tr("Las ocho uvas con más botellas. Un vino con varias uvas cuenta en cada una."))}
    </div>
    ${bloque(tr("Por añada"), seguidos.length ? columnasHtml(seguidos.map((a) => [`'${String(a).slice(2)}`, porAnada.get(a) ?? 0, String(a)])) : `<p class="meta">${tr("Sin datos todavía.")}</p>`,
      sinAnada ? tr(sinAnada === 1 ? "Además, 1 botella sin añada." : "Además, {n} botellas sin añada.", { n: sinAnada }) : "")}
    ${bloque(tr("Botellas abiertas, últimos 12 meses"), consumos.length ? columnasHtml(meses, ["botella abierta", "botellas abiertas"])
      : `<p class="meta">${tr("Todavía no has abierto ninguna botella desde la app. Cada vez que pulses «−» o «Abrir una» se apunta aquí.")}</p>`)}
    ${consumos.length ? bloque(tr("Diario"), `<ul class="diario">${consumos.slice(0, 30).map((c) => consumoHtml(c, true)).join("")}</ul>`,
      consumos.length > 30 ? tr("Se ven las 30 últimas de {n}.", { n: consumos.length }) : "") : ""}`;
}

function abrirEstadisticas() {
  pintarEstadisticas();
  $("#dlg-estadisticas").showModal();
}

function enlazarSumillerYEstadisticas() {
  $("#btn-menu-sumiller").addEventListener("click", abrirSumiller);
  $("#btn-menu-estadisticas").addEventListener("click", abrirEstadisticas);
  $("#form-sumiller").addEventListener("submit", proponer);
  $("#btn-cerrar-sumiller").addEventListener("click", () => $("#dlg-sumiller").close());
  $("#sumiller-ideas").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    $("#form-sumiller").elements.pregunta.value = chip.textContent;
    $("#form-sumiller").requestSubmit();
  });
  $("#sumiller-res").addEventListener("click", (e) => {
    const v = vinos.find((x) => x.id === e.target.closest(".rec")?.dataset.id);
    if (v) abrirFicha(v);
  });
  $("#btn-cerrar-estadisticas").addEventListener("click", () => $("#dlg-estadisticas").close());
  $("#estadisticas").addEventListener("click", (e) => {
    const c = consumos.find((x) => x.id === e.target.closest("[data-consumo]")?.dataset.consumo);
    if (c) abrirConsumo(c);
  });
}

// Aviso cuando ningún vino pasa el filtro y la búsqueda, con lo que se
// buscó y un botón para volver a toda la bodega.
const SIN_FILTRO = {
  tinto: "Ningún tinto", blanco: "Ningún blanco", espumoso: "Ningún espumoso", rosado: "Ningún rosado",
  ya: "Ningún vino para beber ya", guardar: "Ningún vino para guardar", agotados: "Ningún vino agotado",
  favoritos: "Ningún vino con un 8 o más",
};
function sinResultadosHtml() {
  const texto = $("#buscar").value.trim();
  const base = tr(SIN_FILTRO[filtro] ?? "Ningún vino");
  const titulo = texto ? tr("{base} con «{texto}»", { base, texto: esc(texto) }) : base;
  const consejo = texto && filtro !== "todo" ? tr("Prueba con otra palabra o busca en {donde}.", { donde: tr(pestana === "probados" ? "todos los probados" : pestana === "comprar" ? "toda la lista" : "toda la bodega") })
    : tr(texto ? "Prueba con otra palabra: el nombre, la bodega, la uva o el país." : "Elige otro filtro para ver el resto.");
  return `<div class="sin-resultados">
    <span class="ico" aria-hidden="true"><svg><use href="#i-buscar"/></svg></span>
    <h3>${titulo}</h3>
    <p>${consejo}</p>
    <button class="btn primary" type="button" data-quitar-filtros>${tr("Quitar filtros")}</button>
  </div>`;
}

function quitarFiltros() {
  $("#buscar").value = "";
  busqueda = "";
  elegirFiltro("todo");
}

// ---- Fotos ----
function imagen(v) {
  if (!v.imagen_url) return botella(v);
  const clase = estaNormalizada(v.imagen_url) ? "norm" : "orig";
  return `<img class="${clase}" src="${esc(v.imagen_url)}" alt="" loading="lazy">`;
}

function pintarFotoActual(v) {
  $("#foto-actual").className = `foto-grande ${v.tipo}`;
  $("#foto-actual").innerHTML = imagen(v);
}

// Quita el fondo y centra la botella en el lienzo común. Devuelve null si ha
// ido bien o el mensaje de error; si falla, el vino conserva la foto original.
async function igualarFoto(v, progreso) {
  try {
    const blob = await normalizar(v.imagen_url, { progreso });
    ponerFoto(v.id, await store.fotos.subir(v.id, blob));
    render();
    return null;
  } catch (err) {
    console.warn("No se pudo igualar", v.nombre, err);
    return err.message || String(err);
  }
}

async function igualarTodas() {
  const pendientes = vinos.filter((v) => v.imagen_url && !estaNormalizada(v.imagen_url));
  if (!pendientes.length) return toast(tr("Todas las fotos están igualadas"));
  const fallos = [];
  for (const [i, v] of pendientes.entries()) {
    const paso = tr("Igualando fotos… {i} de {n}", { i: i + 1, n: pendientes.length });
    toast(paso, true);
    const error = await igualarFoto(v, (msg) => toast(`${paso} · ${trProgreso(msg)}`, true));
    if (error) fallos.push(`${v.nombre}: ${error}`);
    if (fallos.length === 3 && i === 2) {
      toast(tr("No se pudieron igualar las fotos"));
      return avisar(tr("No se pudieron igualar las fotos. Error: ") + error);
    }
  }
  toast(tr("{n} fotos igualadas", { n: pendientes.length - fallos.length }) + (fallos.length ? tr(", {n} con error", { n: fallos.length }) : ""));
  if (fallos.length) avisar(tr("Sin igualar ({n}): ", { n: fallos.length }) + fallos.join(" · "));
}

function ponerFoto(id, imagen_url) {
  const v = vinos.find((x) => x.id === id);
  if (v) v.imagen_url = imagen_url;
  return v;
}

function botonesFoto(v) {
  const igualada = estaNormalizada(v?.imagen_url);
  $("#btn-quitar-fondo").hidden = !v?.imagen_url || igualada;
  $("#btn-volver-original").hidden = !igualada;
}

// Quita el fondo de la foto del vino abierto y enseña el resultado antes de guardarlo.
async function quitarFondo() {
  const vino = editando;
  const estado = $("#fotos-estado");
  estado.textContent = tr("Quitando el fondo… (la primera vez tarda en descargar la herramienta)");
  try {
    const blob = await normalizar(vino.imagen_url, { progreso: (msg) => (estado.textContent = trProgreso(msg)) });
    const vista = URL.createObjectURL(blob);
    $("#foto-actual").innerHTML = `<img class="norm" src="${vista}" alt="">`;
    estado.textContent = tr("¿Te gusta así?");
    $("#candidatas").innerHTML = `<div class="decidir">
      <button class="btn primary" type="button" data-si>${tr("Guardar así")}</button>
      <button class="btn ghost" type="button" data-no>${tr("Dejar la original")}</button></div>`;
    $("#candidatas").onclick = async (e) => {
      if (e.target.closest("[data-no]")) {
        $("#candidatas").innerHTML = "";
        pintarFotoActual(vino);
        estado.textContent = "";
        return;
      }
      if (!e.target.closest("[data-si]")) return;
      estado.textContent = tr("Guardando…");
      try {
        pintarFotoActual(ponerFoto(vino.id, await store.fotos.subir(vino.id, blob)));
        $("#candidatas").innerHTML = "";
        botonesFoto(vinos.find((x) => x.id === vino.id));
        render();
        estado.textContent = tr("Guardada. La original se conserva por si quieres volver a ella.");
      } catch (err) { estado.textContent = tr("No se pudo guardar: ") + err.message; }
    };
  } catch (err) {
    pintarFotoActual(vino);
    estado.textContent = tr("No se pudo quitar el fondo: ") + err.message;
  }
}

async function volverOriginal() {
  const vino = editando;
  const estado = $("#fotos-estado");
  estado.textContent = tr("Recuperando la original…");
  try {
    pintarFotoActual(ponerFoto(vino.id, await store.fotos.original(vino.id)));
    botonesFoto(vinos.find((x) => x.id === vino.id));
    render();
    estado.textContent = tr("Has vuelto a la foto original.");
  } catch (err) { estado.textContent = err.message; }
}

// Deshace todas las fotos igualadas. Las igualadas antes de que se guardara la
// original (primera versión) ya no la tienen: para esas se busca una foto nueva.
async function recuperarOriginales() {
  const pendientes = vinos.filter((v) => estaNormalizada(v.imagen_url));
  if (!pendientes.length) return toast(tr("No hay fotos igualadas"));
  const fallos = [];
  for (const [i, v] of pendientes.entries()) {
    toast(tr("Recuperando fotos… {i} de {n}", { i: i + 1, n: pendientes.length }), true);
    try {
      ponerFoto(v.id, await store.fotos.original(v.id));
    } catch {
      try { ponerFoto(v.id, await store.fotos.auto(v.id)); } catch (err) { fallos.push(`${v.nombre}: ${err.message}`); }
    }
    render();
  }
  toast(tr("{n} fotos recuperadas", { n: pendientes.length - fallos.length }));
  if (fallos.length) avisar(tr("Sin recuperar ({n}): ", { n: fallos.length }) + fallos.join(" · "));
}

async function buscarFotos() {
  const vino = editando;
  const estado = $("#fotos-estado");
  estado.textContent = tr("Buscando…");
  $("#candidatas").innerHTML = "";
  try {
    const candidatas = await store.fotos.buscar(vino.id);
    estado.textContent = tr(candidatas.length ? "Elige una:" : "No he encontrado fotos.");
    $("#candidatas").innerHTML = candidatas.map((c, i) =>
      `<button class="candidata" type="button" data-i="${i}" title="${esc(c.titulo)}">
        <img src="${esc(c.miniatura)}" alt="${esc(c.titulo)}" loading="lazy" referrerpolicy="no-referrer">
      </button>`).join("");
    $("#candidatas").onclick = async (e) => {
      const b = e.target.closest(".candidata");
      if (!b) return;
      const c = candidatas[Number(b.dataset.i)];
      estado.textContent = tr("Guardando…");
      try {
        // Si la original no se deja descargar, guardamos la miniatura.
        const url = await store.fotos.guardar(vino.id, c.url).catch(() => store.fotos.guardar(vino.id, c.miniatura));
        pintarFotoActual(ponerFoto(vino.id, url));
        $("#candidatas").innerHTML = "";
        render();
        botonesFoto(vinos.find((x) => x.id === vino.id));
        estado.textContent = tr("Foto guardada.");
      } catch (err) { estado.textContent = tr("No se pudo guardar: ") + err.message; }
    };
  } catch (err) {
    estado.textContent = tr("No se pudo buscar: ") + err.message;
  }
}

// Devuelve null si ha guardado la foto, o el mensaje de error.
async function fotoAutomatica(id) {
  try {
    ponerFoto(id, await store.fotos.auto(id));
    render();
    return null;
  } catch (err) {
    console.warn("Sin foto para", id, err);
    return err.message || String(err);
  }
}

function avisar(msg) {
  const aviso = $("#aviso-demo");
  aviso.textContent = msg;
  aviso.hidden = false;
}

async function fotosQueFaltan() {
  const pendientes = vinos.filter((v) => !v.imagen_url);
  if (!pendientes.length) return toast(tr("Todos los vinos tienen foto"));
  let hechas = 0;
  const fallos = [];
  for (const [i, v] of pendientes.entries()) {
    const paso = tr("Buscando fotos… {i} de {n} · {h} guardadas", { i: i + 1, n: pendientes.length, h: hechas });
    toast(paso, true);
    const error = await fotoAutomatica(v.id);
    if (error) fallos.push(`${v.nombre}: ${error}`);
    else hechas++;
    // Si las tres primeras fallan, el problema es de configuración: parar y enseñarlo.
    if (!hechas && fallos.length === 3) {
      toast(tr("No se pudo buscar fotos"));
      return avisar(tr("No se pudo buscar fotos. Error: ") + error);
    }
  }
  toast(tr("{n} fotos nuevas", { n: hechas }) + (fallos.length ? tr(", {n} sin encontrar", { n: fallos.length }) : ""));
  if (fallos.length) avisar(tr("Sin foto ({n}): ", { n: fallos.length }) + fallos.join(" · "));
}

// ---- Edición ----
// Nombres de los campos del formulario (los botones de tipo y de cuándo
// beber son grupos de radios con un solo nombre).
const nombresCampos = (f) => [...new Set([...f.elements].map((el) => el.name).filter(Boolean))];

// Cuando un campo es un grupo de botones, el resaltado va en el grupo.
const cajaCampo = (el) => el.closest("[data-campo]") ?? el;

// Texto breve de cada sección del formulario, para verlo con ella plegada.
// Cada sección dice en data-resumen qué campos resume.
function resumirSecciones() {
  const f = $("#form-vino");
  const texto = (n) => {
    const val = f.elements[n].value.trim();
    if (n === "estado") return ESTADOS[val];
    if (n === "mi_nota") return notaVacia() ? "" : `${cifra(val)}/10`;
    if (n === "precio") return val && `${cifra(val)} €`;
    return val;
  };
  for (const d of f.querySelectorAll("details[data-resumen]")) {
    d.querySelector(".resumen-sec").textContent = d.dataset.resumen.split(" ").map(texto).filter(Boolean).join(" · ");
  }
}

// Deslizador de tu nota (0–10, de medio en medio). Hasta que se toca, el
// vino queda «sin nota».
const notaVacia = () => $("#f-nota").hasAttribute("data-vacia");
function ponerNota(n) {
  const r = $("#f-nota");
  r.toggleAttribute("data-vacia", n == null || n === "");
  if (n != null && n !== "") r.value = n;
  pintarNota();
}
function pintarNota() {
  const r = $("#f-nota");
  const vacia = notaVacia();
  $("#nota-valor").textContent = vacia ? tr("Sin nota") : cifra(r.value);
  $("#btn-quitar-nota").hidden = vacia || r.disabled;
  r.closest(".campo-nota").classList.toggle("vacia", vacia);
  r.style.setProperty("--p", `${Number(r.value) * 10}%`);
}

function abrirDialogo(vino) {
  editando = vino;
  const lista = vino ? listaDe(vino) : pestana;
  const f = $("#form-vino");
  f.reset();
  $("#dlg-titulo").textContent = tr(vino ? "Editar vino" : lista === "probados" ? "Nuevo vino probado" : lista === "comprar" ? "Nuevo vino por comprar" : "Nuevo vino");
  $("#btn-borrar").hidden = !vino;
  $("#lista-ubicaciones").innerHTML = [...new Set(vinos.map((x) => x.ubicacion).filter(Boolean))].sort()
    .map((u) => `<option value="${esc(u)}">`).join("");
  if (vino) for (const n of nombresCampos(f)) f.elements[n].value = vino[n] ?? "";
  else f.elements.fecha_probado.value = hoyIso();
  fotoNueva = null;
  $("#etiqueta-vista").hidden = true;
  estadoPrevio = f.elements.estado.value;
  for (const d of f.querySelectorAll("details[data-plegable]")) d.open = false;
  resumirSecciones();
  $("#fotos-bloque").hidden = !vino || !store.fotos || soloVer();
  $("#etiqueta-bloque").hidden = !!vino || !store.etiqueta || soloVer();
  $("#etiqueta-estado").textContent = "";
  for (const el of f.querySelectorAll(".sugerido")) el.classList.remove("sugerido");
  // Los campos de la otra lista (botellas y cuándo beber, o nota, lugar y
  // precio) se desactivan para que no se guarden.
  for (const el of f.elements) {
    if (!el.name) continue;
    const solo = el.closest("[data-solo]")?.dataset.solo;
    el.disabled = soloVer() || (solo != null && !solo.split(" ").includes(lista));
  }
  ponerNota(vino?.mi_nota);
  $("#btn-guardar").hidden = soloVer();
  if (soloVer()) $("#btn-borrar").hidden = true;
  $("#candidatas").innerHTML = "";
  $("#fotos-estado").textContent = "";
  if (vino) pintarFotoActual(vino);
  botonesFoto(vino);
  $("#dlg").showModal();
}

// Reduce la foto (lado mayor 1200 px, JPEG) para que suba rápido y cueste menos.
async function reducirFoto(file) {
  let bmp;
  try { bmp = await createImageBitmap(file); } catch {
    throw new Error(tr("Este navegador no puede abrir esa foto. Prueba con una en JPEG."));
  }
  const escala = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * escala);
  c.height = Math.round(bmp.height * escala);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
}

async function leerEtiqueta(file) {
  const estado = $("#etiqueta-estado");
  const boton = $("#btn-etiqueta");
  boton.disabled = true;
  estado.textContent = tr("Claude está leyendo la etiqueta… (unos segundos)");
  try {
    const foto = await reducirFoto(file);
    // En los probados, la foto hecha se queda como foto del vino.
    if (pestana === "probados") {
      fotoNueva = foto;
      const vista = $("#etiqueta-vista");
      URL.revokeObjectURL(vista.src);
      vista.src = URL.createObjectURL(foto);
      vista.hidden = false;
    }
    const { vino, aviso } = await store.etiqueta.leer(foto);
    const f = $("#form-vino");
    for (const [k, valor] of Object.entries(vino)) {
      const el = f.elements[k];
      if (!el || valor === null || valor === "") continue;
      el.value = valor;
      const caja = cajaCampo(el instanceof RadioNodeList ? el[0] : el);
      caja.classList.add("sugerido");
      // Abre las secciones con datos nuevos para que se puedan revisar.
      const seccion = caja.closest("details");
      if (seccion) seccion.open = true;
    }
    estadoPrevio = f.elements.estado.value;
    resumirSecciones();
    const repe = pestana === "bodega" && buscarDuplicado(leerFormulario());
    const consejo = repe ? tr("Ya tienes este vino ({botellas}). Al guardar podrás sumar botellas en vez de crear otro.", { botellas: botellasTexto(repe.botellas) })
      : tr(pestana === "probados" ? "Revisa los datos, pon tu nota y dónde lo has probado. Al guardar, la app busca sus puntuaciones y el precio en la web."
        : "Revisa los datos antes de guardar. La cata, la ventana y cuándo beber son sugerencias de Claude. Al guardar, la app busca sus puntuaciones en la web.");
    estado.textContent = consejo + (aviso ? tr(" Ojo: ") + aviso : "");
  } catch (err) {
    estado.textContent = tr("No se pudo leer: ") + (err.message || err);
  } finally {
    boton.disabled = false;
  }
}

function leerFormulario() {
  const datos = Object.fromEntries(new FormData($("#form-vino")));
  for (const k in datos) datos[k] = datos[k].trim() || null;
  // Sin ningún botón de cuándo beber marcado, el estado queda vacío.
  datos.estado ??= null;
  datos.anada = datos.anada ? parseInt(datos.anada, 10) : null;
  datos.botellas = Math.max(0, parseInt(datos.botellas ?? "0", 10) || 0);
  // Los campos de los probados solo llegan si están activos.
  if ("mi_nota" in datos) datos.mi_nota = notaVacia() ? null : Number(datos.mi_nota);
  if ("precio" in datos) datos.precio = datos.precio == null ? null : Number(datos.precio);
  return datos;
}

const botellasTexto = (n) => `${n} ${tr(n === 1 ? "botella" : "botellas")}`;

// Vino de la bodega con el mismo nombre y añada (y la misma bodega, si los
// dos la dicen) que el que se va a añadir.
function buscarDuplicado(datos) {
  const nombre = claveNombre(datos.nombre);
  if (!nombre) return null;
  return vinos.find((v) => listaDe(v) === "bodega" && claveNombre(v.nombre) === nombre
    && (v.anada ?? null) === (datos.anada ?? null)
    && (!v.bodega || !datos.bodega || claveNombre(v.bodega) === claveNombre(datos.bodega))) ?? null;
}

// Pregunta qué hacer con un vino repetido: "sumar", "crear" o "cancelar".
function preguntarDuplicado(existente, botellas) {
  const d = $("#dlg-duplicado");
  $("#dup-texto").textContent = tr("«{nombre}» ya está en tu bodega con {tiene}. ¿Sumo {sumar} a ese vino o creo otro aparte?", {
    nombre: `${existente.nombre}${existente.anada ? " " + existente.anada : ""}`, tiene: botellasTexto(existente.botellas), sumar: botellasTexto(botellas) });
  $("#dup-sumar").textContent = tr(botellas === 1 ? "Sumar 1 botella" : "Sumar {n} botellas", { n: botellas });
  d.returnValue = "cancelar";
  d.showModal();
  return new Promise((ok) => d.addEventListener("close", () => ok(d.returnValue || "cancelar"), { once: true }));
}

async function guardar(e) {
  e.preventDefault();
  const datos = leerFormulario();
  if (!editando && pestana === "bodega") {
    const repe = buscarDuplicado(datos);
    if (repe) {
      const sumar = Math.max(1, datos.botellas);
      const respuesta = await preguntarDuplicado(repe, sumar);
      if (respuesta === "cancelar") return;
      if (respuesta === "sumar") {
        try {
          const v = await store.actualizar(repe.id, { botellas: repe.botellas + sumar });
          vinos = vinos.map((x) => (x.id === v.id ? v : x));
          $("#dlg").close();
          render();
          toast(tr("«{nombre}»: ahora tienes {botellas}", { nombre: v.nombre, botellas: botellasTexto(v.botellas) }));
        } catch (err) { fallo(err); }
        return;
      }
    }
  }
  // Un precio cambiado a mano deja de ser el aproximado que buscó la app.
  // En la lista de la compra el enlace lo escribe Luis y se respeta.
  if (editando && !("precio_url" in datos) && datos.precio !== (editando.precio == null ? null : Number(editando.precio))) datos.precio_url = null;
  // Si cambian la cata o las notas, la traducción vieja se borra y se pide otra.
  const textoNuevo = editando ? datos.cata !== (editando.cata ?? null) || datos.notas !== (editando.notas ?? null) : !!(datos.cata || datos.notas);
  if (editando && datos.cata !== (editando.cata ?? null)) datos.cata_de = null;
  if (editando && datos.notas !== (editando.notas ?? null)) datos.notas_de = null;
  try {
    if (editando) {
      const v = await store.actualizar(editando.id, datos);
      vinos = vinos.map((x) => (x.id === v.id ? v : x));
      if (textoNuevo) traducir(v.id);
    } else {
      // La lista solo se manda si no es la bodega, que es la de por defecto.
      if (pestana !== "bodega") datos.lista = pestana;
      if (pestana !== "probados") datos.estado = estadoSegunVentana(datos.ventana) ?? datos.estado;
      const nuevo = await store.crear(datos);
      vinos.push(nuevo);
      const foto = fotoNueva;
      if (store.fotos && foto) {
        store.fotos.propia(nuevo.id, foto).then((url) => { ponerFoto(nuevo.id, url); render(); })
          .catch((e) => toast(tr("No se pudo guardar tu foto: ") + e.message));
      } else if (store.fotos) fotoAutomatica(nuevo.id).then((e) => e && toast(tr("Sin foto: ") + e));
      if (store.puntuaciones) buscarPuntuaciones(nuevo.id);
      if (textoNuevo) traducir(nuevo.id);
    }
    $("#dlg").close();
    render();
    toast(tr(editando ? "Guardado" : pestana === "probados" ? "Vino probado añadido" : pestana === "comprar" ? "Apuntado en tu lista de la compra" : "Vino añadido"));
  } catch (err) { fallo(err); }
}

async function borrar() {
  const pregunta = tr(esProbado(editando ?? {}) ? "¿Borrar «{nombre}» de tus vinos probados?"
    : listaDe(editando ?? {}) === "comprar" ? "¿Borrar «{nombre}» de tu lista de la compra?"
    : "¿Borrar «{nombre}»? Si solo te lo has bebido, mejor deja las botellas a 0.", { nombre: editando?.nombre });
  if (!editando || !confirm(pregunta)) return;
  try {
    await store.borrar(editando.id);
    vinos = vinos.filter((v) => v.id !== editando.id);
    $("#dlg").close();
    render();
    toast(tr("Vino borrado"));
  } catch (err) { fallo(err); }
}

async function cambiarBotellas(id, delta) {
  if (soloVer()) return false;
  const v = vinos.find((x) => x.id === id);
  const nuevo = Math.max(0, v.botellas + delta);
  if (nuevo === v.botellas) return false;
  const antes = v.botellas;
  v.botellas = nuevo;
  vibrar();
  render();
  for (const n of document.querySelectorAll(`.wine[data-id="${CSS.escape(String(id))}"] .n, #ficha[open] .n`)) n.classList.add("cambio");
  try {
    await store.actualizar(id, { botellas: nuevo });
    return true;
  } catch (err) {
    v.botellas = antes;
    render();
    fallo(err);
    return false;
  }
}

// Abre una botella: resta una y avisa, con «Deshacer» por si fue un toque
// sin querer.
async function abrirBotella(id) {
  const v = vinos.find((x) => x.id === id);
  if (!v || !(await cambiarBotellas(id, -1))) return;
  // Se apunta en el diario con la fecha de hoy; la ocasión y la nota se
  // pueden añadir con «Anotar» o más tarde desde la ficha.
  let c = null;
  if (store.consumos) {
    try {
      c = await store.consumos.crear({ vino_id: id, nombre: v.nombre, anada: v.anada ?? null, tipo: v.tipo, fecha: hoyIso() });
      consumos.unshift(c);
      render();
    } catch (err) { console.warn("No se pudo apuntar en el diario", err); }
  }
  toast(tr(v.botellas ? (v.botellas === 1 ? "Salud. Queda 1 botella" : "Salud. Quedan {n} botellas") : "Salud. Era la última botella", { n: v.botellas }), false, [
    c && { texto: tr("Anotar"), hacer: () => abrirConsumo(c) },
    { texto: tr("Deshacer"), hacer: async () => {
      if (!(await cambiarBotellas(id, 1))) return;
      if (c) {
        try { await store.consumos.borrar(c.id); } catch (err) { console.warn(err); }
        consumos = consumos.filter((x) => x.id !== c.id);
        render();
      }
      toast(tr("Deshecho: la botella vuelve a la bodega"));
    } },
  ]);
}

// ---- Diario de botellas abiertas ----
let consumoEditando = null;
function abrirConsumo(c) {
  if (soloVer()) return;
  consumoEditando = c;
  const f = $("#form-consumo");
  f.reset();
  for (const k of ["fecha", "nota", "ocasion", "comentario"]) f.elements[k].value = c[k] ?? "";
  $("#consumo-vino").textContent = `${c.nombre}${c.anada ? " " + c.anada : ""}`;
  $("#dlg-consumo").showModal();
}

async function guardarConsumo(e) {
  e.preventDefault();
  const f = $("#form-consumo");
  const datos = {
    fecha: f.elements.fecha.value || hoyIso(),
    nota: f.elements.nota.value === "" ? null : Math.min(10, Math.max(0, Number(f.elements.nota.value))),
    ocasion: f.elements.ocasion.value.trim() || null,
    comentario: f.elements.comentario.value.trim() || null,
  };
  try {
    const c = await store.consumos.actualizar(consumoEditando.id, datos);
    consumos = consumos.map((x) => (x.id === c.id ? c : x))
      .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")));
    $("#dlg-consumo").close();
    render();
    toast(tr("Anotado en el diario"));
  } catch (err) { fallo(err); }
}

async function borrarConsumo() {
  const c = consumoEditando;
  if (!c || !confirm(tr("¿Quitar esta botella del diario? El número de botellas no cambia."))) return;
  try {
    await store.consumos.borrar(c.id);
    consumos = consumos.filter((x) => x.id !== c.id);
    $("#dlg-consumo").close();
    render();
    toast(tr("Quitada del diario"));
  } catch (err) { fallo(err); }
}

// Busca en tiendas el precio de los vinos de la bodega que no lo tienen.
async function buscarPrecios() {
  const pendientes = vinos.filter((v) => listaDe(v) === "bodega" && v.botellas > 0 && v.precio == null);
  if (!pendientes.length) return toast(tr("Todos tus vinos tienen precio"));
  if (!confirm(tr("Voy a buscar en tiendas el precio de {vinos}. Tarda cerca de medio minuto por vino y gasta un poco de tu saldo de Claude. ¿Empiezo?", { vinos: `${pendientes.length} ${tr(pendientes.length === 1 ? "vino" : "vinos")}` }))) return;
  let hechos = 0, fallos = 0;
  for (const [i, v] of pendientes.entries()) {
    toast(tr("Buscando precios… {i} de {n} · {h} encontrados", { i: i + 1, n: pendientes.length, h: hechos }), true);
    try {
      const { vino, precio } = await store.puntuaciones.buscar(v.id, "precio");
      vinos = vinos.map((x) => (x.id === vino.id ? vino : x));
      if (precio) hechos++;
      render();
    } catch (err) {
      fallos++;
      // Si los tres primeros fallan, el problema es de configuración: parar y enseñarlo.
      if (!hechos && fallos === 3) {
        toast(tr("No se pudieron buscar los precios"));
        return avisar(tr("No se pudieron buscar los precios. Error: ") + (err.message || err));
      }
    }
  }
  toast(tr(hechos === 1 ? "1 precio encontrado" : "{n} precios encontrados", { n: hechos }) + (pendientes.length - hechos ? tr(", {n} sin encontrar", { n: pendientes.length - hechos }) : ""));
}

// Gestos en la lista del móvil: deslizar una fila a la izquierda abre una
// botella y a la derecha abre el formulario para editar.
function enlazarGestos() {
  const lista = $("#lista");
  const UMBRAL = 84, TOPE = 128;
  let g = null;
  lista.addEventListener("touchstart", (e) => {
    g = null;
    if (vistaReal() !== "lista" || soloVer() || e.touches.length !== 1) return;
    const fila = e.target.closest(".wine");
    if (!fila || e.target.closest(".stock")) return;
    const v = vinos.find((x) => x.id === fila.dataset.id);
    if (!v) return;
    g = { fila, v, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, activo: false, listo: false,
      puedeAbrir: !esProbado(v) && listaDe(v) === "bodega" && v.botellas > 0 };
  }, { passive: true });
  lista.addEventListener("touchmove", (e) => {
    if (!g) return;
    const dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
    if (!g.activo) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { g = null; return; }
      if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      g.activo = true;
      g.fila.classList.add("deslizando");
      g.fila.classList.toggle("sin-abrir", !g.puedeAbrir);
    }
    // Sin botellas no se puede deslizar hacia «Abrir una».
    g.dx = Math.max(g.puedeAbrir ? -TOPE : 0, Math.min(TOPE, dx));
    const listo = Math.abs(g.dx) >= UMBRAL;
    if (listo && !g.listo) vibrar(8);
    g.listo = listo;
    g.fila.classList.toggle("listo", listo);
    g.fila.style.transform = `translateX(${g.dx}px)`;
  }, { passive: true });
  const soltar = () => {
    if (!g) return;
    const { fila, v, dx, activo, listo } = g;
    g = null;
    if (!activo) return;
    fila.classList.add("volviendo");
    fila.style.transform = "";
    setTimeout(() => fila.classList.remove("deslizando", "volviendo", "listo", "sin-abrir"), 260);
    if (!listo) return;
    if (dx < 0) abrirBotella(v.id);
    else abrirDialogo(v);
  };
  lista.addEventListener("touchend", soltar);
  lista.addEventListener("touchcancel", () => { if (g) { g.listo = false; soltar(); } });
}

// Copia un vino probado a la bodega con una botella y abre el formulario
// para ajustar botellas y ventana. El probado se queda como estaba. La foto
// se copia aparte para que cada vino tenga la suya.
async function anadirABodega(v) {
  const datos = copiaDe(v);
  try {
    const nuevo = await store.crear({ ...datos, botellas: 1 });
    vinos.push(nuevo);
    if (store.fotos && v.imagen_url) {
      store.fotos.guardar(nuevo.id, v.imagen_url).then((url) => { ponerFoto(nuevo.id, url); render(); }).catch(() => {});
    }
    $("#ficha").close();
    cambiarPestana("bodega");
    toast(tr("«{nombre}» está en tu bodega con 1 botella", { nombre: v.nombre }));
    abrirDialogo(nuevo);
  } catch (err) { fallo(err); }
}

// Datos de un vino para copiarlo a otra lista.
function copiaDe(v) {
  const campos = ["nombre", "bodega", "denominacion", "pais", "tipo", "uvas", "anada", "puntuacion", "cata", "notas", "cata_de", "notas_de", "precio", "precio_url"];
  return Object.fromEntries(campos.map((k) => [k, v[k] ?? null]));
}

// Apunta un vino probado en la lista de la compra.
async function quererVino(v) {
  const nombre = claveNombre(v.nombre);
  if (vinos.some((x) => listaDe(x) === "comprar" && claveNombre(x.nombre) === nombre && (x.anada ?? null) === (v.anada ?? null))) {
    return toast(tr("Ya está en tu lista de la compra"));
  }
  try {
    const nuevo = await store.crear({ ...copiaDe(v), botellas: 0, lista: "comprar" });
    vinos.push(nuevo);
    if (store.fotos && v.imagen_url) {
      store.fotos.guardar(nuevo.id, v.imagen_url).then((url) => { ponerFoto(nuevo.id, url); render(); }).catch(() => {});
    }
    render();
    toast(tr("«{nombre}» apuntado para comprar", { nombre: v.nombre }), false, [
      { texto: tr("Ver lista"), hacer: () => { $("#ficha").close(); cambiarPestana("comprar"); } },
    ]);
  } catch (err) { fallo(err); }
}

// Pasa un vino de la lista de la compra a la bodega con una botella y abre
// el formulario para ajustar botellas, sitio y ventana. Si ya estaba en la
// bodega, ofrece sumarle la botella.
async function yaComprado(v) {
  try {
    const repe = buscarDuplicado(v);
    const respuesta = repe ? await preguntarDuplicado(repe, 1) : "crear";
    if (respuesta === "cancelar") return;
    $("#ficha").close();
    if (respuesta === "sumar") {
      const sumado = await store.actualizar(repe.id, { botellas: repe.botellas + 1 });
      await store.borrar(v.id);
      vinos = vinos.filter((x) => x.id !== v.id).map((x) => (x.id === sumado.id ? sumado : x));
      cambiarPestana("bodega");
      render();
      return toast(tr("«{nombre}»: ahora tienes {botellas}", { nombre: sumado.nombre, botellas: botellasTexto(sumado.botellas) }));
    }
    const nuevo = await store.actualizar(v.id, { lista: "bodega", botellas: 1 });
    vinos = vinos.map((x) => (x.id === nuevo.id ? nuevo : x));
    cambiarPestana("bodega");
    render();
    toast(tr("«{nombre}» está en tu bodega con 1 botella", { nombre: nuevo.nombre }));
    abrirDialogo(nuevo);
  } catch (err) { fallo(err); }
}

async function cargarComprar() {
  try {
    const datos = (await comprarIniciales()).map((v) => ({ ...v, botellas: 0, lista: "comprar" }));
    vinos.push(...(await store.crearVarios(datos)));
    render();
    toast(tr("Las 8 sugerencias están en tu lista"));
  } catch (err) { fallo(err); }
}

// Sube una foto hecha por ti al vino que se está editando.
async function subirFoto(file) {
  const vino = editando;
  const estado = $("#fotos-estado");
  estado.textContent = tr("Subiendo tu foto…");
  try {
    pintarFotoActual(ponerFoto(vino.id, await store.fotos.propia(vino.id, await reducirFoto(file))));
    botonesFoto(vinos.find((x) => x.id === vino.id));
    render();
    estado.textContent = tr("Foto guardada.");
  } catch (err) { estado.textContent = tr("No se pudo subir: ") + (err.message || err); }
}

// ---- Pestañas ----
function pintarPestana() {
  const probados = pestana === "probados";
  document.body.dataset.lista = pestana;
  for (const b of document.querySelectorAll("#pestanas [data-pestana]")) b.setAttribute("aria-selected", String(b.dataset.pestana === pestana));
  $("#orden").innerHTML = ORDENES[pestana].map(([v, nombre]) => `<option value="${v}"${v === orden ? " selected" : ""}>${tr(nombre)}</option>`).join("");
  const comprar = pestana === "comprar";
  const anadir = tr(probados ? "Añadir vino probado" : comprar ? "Añadir vino por comprar" : "Añadir vino");
  $("#btn-nuevo").setAttribute("aria-label", anadir);
  $("#btn-nuevo .txt").textContent = tr(probados ? "Añadir probado" : comprar ? "Añadir a la lista" : "Añadir vino");
  $("#btn-fab").setAttribute("aria-label", anadir);
  $("#buscar").placeholder = tr(probados ? "Buscar por vino, bodega, uva, sitio…" : "Buscar por vino, bodega, uva, país…");
}

function cambiarPestana(p) {
  if (p === pestana) return;
  ordenDe[pestana] = orden;
  pestana = p;
  orden = ordenDe[p];
  try { localStorage.setItem("bodega-pestana", p); } catch {}
  $("#buscar").value = "";
  busqueda = "";
  pintarPestana();
  elegirFiltro("todo");
  window.scrollTo({ top: 0 });
}

// ---- Copias ----
function exportar() {
  const datos = vinos.map(({ id, user_id, created_at, updated_at, ...v }) => v);
  const blob = new Blob([JSON.stringify(datos, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bodega-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

async function importar(file) {
  try {
    const datos = JSON.parse(await file.text());
    if (!Array.isArray(datos)) throw new Error(tr("el archivo no es una lista de vinos"));
    if (!confirm(tr("¿Añadir {n} vinos a tu bodega?", { n: datos.length }))) return;
    vinos.push(...(await store.crearVarios(datos)));
    render();
    toast(tr("{n} vinos importados", { n: datos.length }));
  } catch (err) { fallo(err); }
}

async function cargarIniciales() {
  try {
    vinos.push(...(await store.crearVarios(await vinosIniciales())));
    render();
    toast(tr("Tus 37 vinos están cargados"));
  } catch (err) { fallo(err); }
}

// ---- Compartir ----
async function pintarMiembros() {
  const estado = $("#compartir-estado");
  try {
    const miembros = await store.miembros.listar();
    $("#lista-miembros").innerHTML = miembros.map((m) => `
      <li data-email="${esc(m.email)}">
        <span class="email">${esc(m.email)}</span>
        <select aria-label="${tr("Permiso de {email}", { email: esc(m.email) })}">
          <option value="lector"${m.rol === "lector" ? " selected" : ""}>${tr("Solo ver")}</option>
          <option value="editor"${m.rol === "editor" ? " selected" : ""}>${tr("Puede editar")}</option>
        </select>
        <button class="btn danger" type="button" data-quitar>${tr("Quitar")}</button>
      </li>`).join("");
    estado.textContent = miembros.length ? "" : tr("Todavía no has compartido tu bodega con nadie.");
  } catch (err) {
    estado.textContent = tr("No se pudo leer la lista: ") + err.message +
      (/miembros/.test(err.message) ? tr(". Falta pegar compartir.sql en Supabase.") : "");
  }
}

function enlazarCompartir() {
  $("#btn-compartir").addEventListener("click", () => {
    $("#dlg-compartir").showModal();
    pintarMiembros();
  });
  $("#btn-cerrar-compartir").addEventListener("click", () => $("#dlg-compartir").close());
  $("#form-miembro").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("#miembro-email").value.trim().toLowerCase();
    try {
      await store.miembros.guardar(email, $("#miembro-rol").value);
      $("#miembro-email").value = "";
      await pintarMiembros();
      $("#compartir-estado").textContent = tr("Listo. Dile a {email} que entre en esta web con ese correo.", { email });
    } catch (err) { $("#compartir-estado").textContent = tr("No se pudo añadir: ") + err.message; }
  });
  $("#lista-miembros").addEventListener("change", async (e) => {
    const li = e.target.closest("li");
    try {
      await store.miembros.guardar(li.dataset.email, e.target.value);
      $("#compartir-estado").textContent = tr("Permiso cambiado.");
    } catch (err) { $("#compartir-estado").textContent = tr("No se pudo cambiar: ") + err.message; }
  });
  $("#lista-miembros").addEventListener("click", async (e) => {
    if (!e.target.closest("[data-quitar]")) return;
    const email = e.target.closest("li").dataset.email;
    try {
      await store.miembros.quitar(email);
      await pintarMiembros();
      $("#compartir-estado").textContent = tr("{email} ya no tiene acceso.", { email });
    } catch (err) { $("#compartir-estado").textContent = tr("No se pudo quitar: ") + err.message; }
  });
}

// ---- Sesión ----
// Aviso de que la bodega que se ve es de otra persona.
function pintarAcceso() {
  const ajena = acceso.rol !== "dueno";
  $("#info-acceso").hidden = !ajena;
  $("#info-acceso").textContent = ajena
    ? `${tr("Bodega de {dueno}", { dueno: acceso.dueno_email ?? tr("otra persona") })} · ${tr(soloVer() ? "solo puedes verla" : "puedes editarla")}`
    : "";
}

// Al cambiar de idioma se vuelve a pintar todo lo que está a la vista.
function cambioDeIdioma() {
  traducirEstatico();
  pintarPestana();
  pintarAcceso();
  if (store) render();
  traducirPendientes();
  if (!$("#dlg").open) return;
  resumirSecciones();
  pintarNota();
}

async function mostrar(usuario) {
  const dentro = !!usuario;
  $("#login").hidden = dentro;
  $("#app").hidden = !dentro;
  $("#btn-nuevo").hidden = !dentro;
  $("#pestanas").hidden = !dentro;
  $("#btn-fab").hidden = !dentro;
  $("#btn-menu").hidden = !dentro;
  $("#btn-salir").hidden = store.modo === "local";
  if (!dentro) return;
  try {
    acceso = await store.acceso(usuario);
  } catch (err) {
    console.error(err);
  }
  const ajena = acceso.rol !== "dueno";
  document.body.classList.toggle("solo-ver", soloVer());
  pintarAcceso();
  $("#btn-compartir").hidden = !store.miembros || ajena;
  $("#btn-fotos-todas").hidden = !store.fotos || soloVer();
  $("#btn-igualar").hidden = !store.fotos || soloVer();
  $("#btn-recuperar").hidden = !store.fotos || soloVer();
  $("#btn-subir-foto").hidden = !store.fotos?.propia;
  $("#btn-importar").hidden = soloVer();
  $("#btn-cargar-iniciales").hidden = ajena;
  $("#btn-cargar-comprar").hidden = soloVer();
  $("#btn-primer-comprar").hidden = soloVer();
  $("#btn-precios").hidden = !store.puntuaciones || soloVer();
  // Cada sección del menú ⋯ se oculta si no le queda ninguna opción.
  for (const sec of document.querySelectorAll(".menu-sec")) sec.hidden = ![...sec.querySelectorAll("button")].some((b) => !b.hidden);
  try {
    vinos = await store.listar();
  } catch (err) {
    console.error(err);
    const aviso = $("#aviso-demo");
    aviso.textContent = tr("No se pudieron leer tus vinos: ") + (err.message || err) + tr(". Recarga la página.");
    aviso.hidden = false;
    $("#app").hidden = true;
    return;
  }
  // El diario es opcional: sin la tabla consumos la app sigue funcionando.
  try {
    consumos = store.consumos ? await store.consumos.listar() : [];
  } catch (err) {
    console.warn("Sin diario de botellas abiertas", err);
    consumos = [];
  }
  render();
  traducirPendientes();
}

function enlazar() {
  pintarPestana();
  $("#pestanas").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pestana]");
    if (b) cambiarPestana(b.dataset.pestana);
  });
  $("#filtros").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (chip) elegirFiltro(chip.dataset.filter);
  });
  // El aviso y cada tipo del resumen (casilla o tramo de la barra) llevan
  // a la lista filtrada. Volver a tocar el tipo elegido quita el filtro.
  $("#resumen").addEventListener("click", (e) => {
    if (e.target.closest(".plegar")) {
      resumenAbierto = !resumenAbierto;
      try { localStorage.setItem("bodega-resumen", resumenAbierto ? "abierto" : "plegado"); } catch {}
      return render();
    }
    const atajo = e.target.closest("[data-atajo]")?.dataset.atajo;
    if (atajo) return atajo === "sumiller" ? abrirSumiller() : abrirEstadisticas();
    const tipo = e.target.closest("[data-tipo]")?.dataset.tipo;
    if (tipo) elegirFiltro(filtro === tipo ? "todo" : tipo);
    else if (e.target.closest("#btn-pronto")) elegirFiltro("ya");
    else return;
    if (filtro !== "todo") $(".controles").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  // La barra de búsqueda se marca al quedarse pegada arriba para darle fondo.
  const controles = $(".controles");
  const marcarPegada = () => controles.classList.toggle("pegada", controles.getBoundingClientRect().top <= parseFloat(getComputedStyle(controles).top) + 1 && window.scrollY > 0);
  window.addEventListener("scroll", marcarPegada, { passive: true });
  // «/» lleva al buscador, como en muchas webs.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || /input|textarea|select/i.test(document.activeElement?.tagName) || document.querySelector("dialog[open]")) return;
    e.preventDefault();
    $("#buscar").focus();
  });
  $("#buscar").addEventListener("input", (e) => {
    busqueda = e.target.value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").trim();
    render();
  });
  $("#orden").addEventListener("change", (e) => { orden = e.target.value; render(); });

  $("#lista").addEventListener("click", (e) => {
    if (e.target.closest("[data-quitar-filtros]")) return quitarFiltros();
    const fila = e.target.closest(".wine");
    if (!fila) return;
    const paso = e.target.closest(".step");
    if (paso) return paso.dataset.delta === "-1" ? abrirBotella(fila.dataset.id) : cambiarBotellas(fila.dataset.id, 1);
    if (e.target.closest("[data-ficha]")) abrirFicha(vinos.find((v) => v.id === fila.dataset.id), fila.querySelector(".foto"));
  });
  enlazarGestos();

  $(".vistas").addEventListener("click", (e) => {
    const b = e.target.closest(".vista");
    if (!b || b.dataset.vista === vista) return;
    vista = b.dataset.vista;
    try { localStorage.setItem("bodega-vista", vista); } catch {}
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(render);
    else render();
  });

  const ficha = $("#ficha");
  ficha.addEventListener("click", async (e) => {
    // Un toque fuera del panel (en el fondo oscuro) lo cierra.
    if (e.target === ficha) return ficha.close();
    const v = vinos.find((x) => x.id === fichaId);
    if (!v) return;
    if (e.target.closest("[data-cerrar]")) return ficha.close();
    const paso = e.target.closest(".step");
    if (paso) return paso.dataset.delta === "-1" ? abrirBotella(v.id) : cambiarBotellas(v.id, 1);
    if (e.target.closest("[data-abrir]")) return abrirBotella(v.id);
    if (e.target.closest("[data-editar]")) { ficha.close(); abrirDialogo(v); }
    if (e.target.closest("[data-puntuaciones]")) buscarPuntuaciones(v.id);
    if (e.target.closest("[data-pasar]")) anadirABodega(v);
    if (e.target.closest("[data-querer]")) quererVino(v);
    if (e.target.closest("[data-comprado]")) yaComprado(v);
    const linea = e.target.closest("[data-consumo]");
    if (linea) { const c = consumos.find((x) => x.id === linea.dataset.consumo); if (c) abrirConsumo(c); }
  });
  enlazarSumillerYEstadisticas();
  $("#form-consumo").addEventListener("submit", guardarConsumo);
  $("#btn-cancelar-consumo").addEventListener("click", () => $("#dlg-consumo").close());
  $("#btn-borrar-consumo").addEventListener("click", borrarConsumo);
  $("#btn-primer-comprar").addEventListener("click", () => abrirDialogo(null));
  $("#btn-cargar-comprar").addEventListener("click", cargarComprar);
  $("#btn-precios").addEventListener("click", buscarPrecios);
  ficha.addEventListener("close", () => { fichaId = null; });
  // En el móvil, arrastrar el panel hacia abajo lo cierra.
  let arrastre = null;
  ficha.addEventListener("touchstart", (e) => {
    const cuerpo = ficha.querySelector(".ficha-cuerpo");
    if (!matchMedia("(max-width: 699px)").matches || cuerpo.scrollTop > 0 || e.target.closest("button")) return;
    arrastre = { y: e.touches[0].clientY, dy: 0 };
  }, { passive: true });
  ficha.addEventListener("touchmove", (e) => {
    if (!arrastre) return;
    arrastre.dy = Math.max(0, e.touches[0].clientY - arrastre.y);
    ficha.style.transform = `translateY(${arrastre.dy}px)`;
  }, { passive: true });
  ficha.addEventListener("touchend", () => {
    if (!arrastre) return;
    const cerrar = arrastre.dy > 110;
    arrastre = null;
    ficha.style.transform = "";
    if (cerrar) ficha.close();
  });

  $("#btn-nuevo").addEventListener("click", () => abrirDialogo(null));
  $("#btn-fab").addEventListener("click", () => abrirDialogo(null));
  $("#btn-primer-probado").addEventListener("click", () => abrirDialogo(null));
  $("#form-vino").addEventListener("submit", guardar);
  $("#btn-cancelar").addEventListener("click", () => $("#dlg").close());
  $("#btn-borrar").addEventListener("click", borrar);
  $("#btn-cargar-iniciales").addEventListener("click", cargarIniciales);

  const menu = $("#menu");
  $("#btn-menu").addEventListener("click", (e) => {
    e.stopPropagation();
    menu.hidden = !menu.hidden;
    $("#btn-menu").setAttribute("aria-expanded", String(!menu.hidden));
  });
  document.addEventListener("click", () => { menu.hidden = true; });
  $("#btn-exportar").addEventListener("click", exportar);
  $("#btn-fotos-todas").addEventListener("click", fotosQueFaltan);
  $("#btn-igualar").addEventListener("click", igualarTodas);
  $("#btn-recuperar").addEventListener("click", recuperarOriginales);
  $("#btn-quitar-fondo").addEventListener("click", quitarFondo);
  $("#btn-volver-original").addEventListener("click", volverOriginal);
  $("#btn-buscar-fotos").addEventListener("click", buscarFotos);
  $("#btn-subir-foto").addEventListener("click", () => $("#file-foto").click());
  $("#file-foto").addEventListener("change", (e) => {
    if (e.target.files[0]) subirFoto(e.target.files[0]);
    e.target.value = "";
  });
  // Tocar el deslizador (aunque sea en el valor que ya marca) pone la nota.
  $("#f-nota").addEventListener("pointerdown", () => { $("#f-nota").removeAttribute("data-vacia"); pintarNota(); resumirSecciones(); });
  $("#btn-quitar-nota").addEventListener("click", () => { ponerNota(null); resumirSecciones(); });
  $("#btn-etiqueta").addEventListener("click", () => $("#file-etiqueta").click());
  $("#file-etiqueta").addEventListener("change", (e) => {
    if (e.target.files[0]) leerEtiqueta(e.target.files[0]);
    e.target.value = "";
  });
  $("#form-vino").addEventListener("input", (e) => {
    cajaCampo(e.target).classList.remove("sugerido");
    if (e.target.name === "mi_nota") { e.target.removeAttribute("data-vacia"); pintarNota(); }
    // Cuándo beber se ajusta solo a las fechas de la ventana.
    if (e.target.name === "ventana") {
      const estado = estadoSegunVentana(e.target.value);
      if (estado) estadoPrevio = e.target.form.elements.estado.value = estado;
    }
    resumirSecciones();
  });
  $("#form-vino").addEventListener("click", (e) => {
    // Contador de botellas.
    const paso = e.target.closest("[data-paso]");
    if (paso) {
      const el = e.target.form?.elements.botellas ?? $("#f-botellas");
      el.value = Math.max(0, (parseInt(el.value, 10) || 0) + Number(paso.dataset.paso));
      return;
    }
    // Volver a tocar el estado marcado lo desmarca (queda «sin indicar»).
    const radio = e.target.closest('input[name="estado"]');
    if (!radio) return;
    if (radio.value === estadoPrevio) radio.checked = false;
    estadoPrevio = radio.form.elements.estado.value;
    resumirSecciones();
  });
  $("#btn-importar").addEventListener("click", () => $("#file-importar").click());
  $("#file-importar").addEventListener("change", (e) => {
    if (e.target.files[0]) importar(e.target.files[0]);
    e.target.value = "";
  });
  $("#btn-salir").addEventListener("click", () => store.salir());
  enlazarCompartir();

  $("#form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const estado = $("#login-estado");
    estado.textContent = tr("Enviando…");
    try {
      await store.entrar($("#login-email").value.trim());
      estado.textContent = tr("Listo. Abre el enlace que te ha llegado al correo desde este mismo dispositivo.");
    } catch (err) {
      estado.textContent = tr("No se pudo enviar: ") + (err.message || err);
    }
  });
}

// Cuando se publica una versión nueva, el service worker nuevo toma el control
// y la página se recarga una vez para usarla, sin tener que forzar la recarga.
function registrarServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const habiaVersion = !!navigator.serviceWorker.controller;
  let recargada = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!habiaVersion || recargada) return;
    recargada = true;
    location.reload();
  });
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
    .then((reg) => reg.update())
    .catch(() => {});
}

async function iniciar() {
  traducirEstatico();
  enlazarIdioma(cambioDeIdioma);
  enlazar();
  try {
    store = await crearStore();
  } catch (err) {
    console.error(err);
    const aviso = $("#aviso-demo");
    aviso.textContent = tr("No se pudo conectar con la base de datos: ") + (err.message || err) + tr(". Recarga la página.");
    aviso.hidden = false;
    return;
  }
  $("#aviso-demo").hidden = store.modo !== "local";
  store.onAuth((u) => mostrar(u));
  await mostrar(await store.usuario());
  registrarServiceWorker();
}

iniciar();
