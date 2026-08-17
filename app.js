// ============================================================
// TABLERO KANBAN — Proyecto Exportación de Pulpa de Mango
// ============================================================
// No requiere librerías externas. Usa la API nativa de Drag and
// Drop del navegador y, si BACKEND_URL está configurado en
// config.js, sincroniza el estado con una hoja de cálculo de
// Google mediante Google Apps Script.

const COLUMNS = ["Pendiente", "En proceso", "En revisión", "Terminada"];
const STORAGE_KEY = "mango_kanban_cards_v1";

// Tarjetas iniciales, tomadas de la hoja "06 Sprint Backlog" del
// libro Ejecucion_de_Proyectos_Mango_Scrum.xlsx
const SEED_CARDS = [
  { id: "T-01", hu: "HU-01", title: "Redactar el acta de constitución del proyecto", owner: "Rubén (PO)", sp: 1, status: "Terminada" },
  { id: "T-02", hu: "HU-01", title: "Socializar y firmar el acta con el Comité Directivo", owner: "Oscar (SM)", sp: 2, status: "Terminada" },
  { id: "T-03", hu: "HU-02", title: "Elaborar la EDT del proyecto en GlooMaps", owner: "Ronal (Dev)", sp: 2, status: "Terminada" },
  { id: "T-04", hu: "HU-02", title: "Calcular el cronograma PERT-CPM y la ruta crítica", owner: "Ronal (Dev)", sp: 3, status: "Terminada" },
  { id: "T-05", hu: "HU-03", title: "Diligenciar la matriz de responsabilidades RACI", owner: "Rubén (PO)", sp: 2, status: "Terminada" },
  { id: "T-06", hu: "HU-03", title: "Validar que cada componente tiene un único responsable", owner: "Oscar (SM)", sp: 1, status: "Terminada" },
  { id: "T-07", hu: "HU-04", title: "Identificar y contactar productores potenciales de mango", owner: "Coord. Producción", sp: 4, status: "Terminada" },
  { id: "T-08", hu: "HU-04", title: "Firmar acuerdo de compra con al menos un productor", owner: "Coord. Producción", sp: 4, status: "Terminada" },
  { id: "T-09", hu: "HU-05", title: "Definir calendario de cosecha con productores vinculados", owner: "Coord. Producción", sp: 3, status: "En revisión" },
  { id: "T-10", hu: "HU-05", title: "Validar capacidad de recepción en planta", owner: "Ronal (Dev)", sp: 2, status: "Pendiente" }
];

let cards = [];
let draggedId = null;
let syncTimer = null;

// Si por alguna razón el backend llegara a tener dos filas con el
// mismo id (por ejemplo, por guardados simultáneos antes de este
// arreglo), esta función deja solo la última aparición de cada id.
function dedupeCards(list) {
  const seen = new Map();
  list.forEach(c => { if (c && c.id) seen.set(c.id, c); });
  return Array.from(seen.values());
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function saveLocal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  } catch (e) {
    // almacenamiento no disponible; se ignora
  }
}

function setSyncStatus(text, cls) {
  const el = document.getElementById("syncStatus");
  el.textContent = text;
  el.className = "sync-status" + (cls ? " " + cls : "");
}

// ------------------------------------------------------------
// Backend (Google Apps Script)
// ------------------------------------------------------------
async function backendLoad() {
  if (!BACKEND_URL) return null;
  try {
    const res = await fetch(BACKEND_URL + "?action=load&sheet=" + encodeURIComponent(SHEET_NAME));
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    return Array.isArray(data.cards) ? data.cards : null;
  } catch (e) {
    console.warn("No se pudo leer el backend:", e);
    return null;
  }
}

async function backendSave() {
  if (!BACKEND_URL) return false;
  try {
    // Content-Type text/plain evita el preflight OPTIONS, que
    // Google Apps Script no maneja de forma nativa.
    const res = await fetch(BACKEND_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "save", sheet: SHEET_NAME, cards: cards })
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return true;
  } catch (e) {
    console.warn("No se pudo guardar en el backend:", e);
    return false;
  }
}

async function syncFromBackend(silent) {
  if (!BACKEND_URL) {
    setSyncStatus("Modo local (sin backend configurado)", "");
    return;
  }
  if (!silent) setSyncStatus("Sincronizando…", "");
  const remote = await backendLoad();
  if (remote && remote.length > 0) {
    cards = dedupeCards(remote);
    saveLocal();
    render();
    setSyncStatus("Sincronizado en tiempo real", "ok");
  } else if (remote && remote.length === 0 && cards.length > 0) {
    // El backend respondió vacío pero aquí ya hay tarjetas: no borramos,
    // asumimos que es un estado transitorio y reintentamos en el siguiente ciclo.
    setSyncStatus("Sincronizado en tiempo real", "ok");
  } else {
    setSyncStatus("Backend no disponible, usando copia local", "err");
  }
}

// ------------------------------------------------------------
// Render
// ------------------------------------------------------------
function render() {
  COLUMNS.forEach(col => {
    const body = document.getElementById("col-" + col);
    body.innerHTML = "";
    const colCards = cards.filter(c => c.status === col);
    document.getElementById("count-" + col).textContent = colCards.length;
    colCards.forEach(c => body.appendChild(renderCard(c)));
  });
}

function renderCard(c) {
  const div = document.createElement("div");
  div.className = "card";
  div.draggable = true;
  div.id = "card-" + c.id;
  div.ondragstart = () => { draggedId = c.id; div.classList.add("dragging"); };
  div.ondragend = () => { div.classList.remove("dragging"); };

  const idx = COLUMNS.indexOf(c.status);
  const canLeft = idx > 0;
  const canRight = idx < COLUMNS.length - 1;

  div.innerHTML =
    '<div class="hu">' + c.id + " · " + c.hu + '</div>' +
    '<div class="title">' + escapeHtml(c.title) + '</div>' +
    '<div class="meta"><span>' + escapeHtml(c.owner) + '</span><span class="sp-badge">' + c.sp + ' SP</span></div>' +
    '<div class="move-row">' +
      '<button class="move-btn" ' + (canLeft ? '' : 'disabled') + ' onclick="moveCard(\'' + c.id + '\', -1)" aria-label="Mover a columna anterior">&larr; ' + (canLeft ? COLUMNS[idx-1] : '') + '</button>' +
      '<button class="move-btn" ' + (canRight ? '' : 'disabled') + ' onclick="moveCard(\'' + c.id + '\', 1)" aria-label="Mover a columna siguiente">' + (canRight ? COLUMNS[idx+1] : '') + ' &rarr;</button>' +
    '</div>';
  return div;
}

async function moveCard(id, direction) {
  const card = cards.find(c => c.id === id);
  if (!card) return;
  const idx = COLUMNS.indexOf(card.status);
  const newIdx = idx + direction;
  if (newIdx < 0 || newIdx >= COLUMNS.length) return;
  card.status = COLUMNS[newIdx];
  card.movedBy = document.getElementById("userSelect").value;
  card.movedAt = new Date().toISOString();
  render();
  saveLocal();
  setSyncStatus("Guardando…", "");
  const ok = await backendSave();
  setSyncStatus(ok ? "Guardado y sincronizado" : "Guardado localmente (sin backend)", ok ? "ok" : "");
}

function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

// ------------------------------------------------------------
// Drag and drop
// ------------------------------------------------------------
function allowDrop(ev) {
  ev.preventDefault();
  const col = ev.currentTarget.closest(".column");
  if (col) col.classList.add("drag-over");
}

function dragLeaveColumn(ev) {
  const col = ev.currentTarget.closest(".column");
  if (col) col.classList.remove("drag-over");
}

async function drop(ev) {
  ev.preventDefault();
  const colEl = ev.currentTarget.closest(".column");
  if (colEl) colEl.classList.remove("drag-over");
  const col = colEl.dataset.status;
  const card = cards.find(c => c.id === draggedId);
  if (card && card.status !== col) {
    card.status = col;
    card.movedBy = document.getElementById("userSelect").value;
    card.movedAt = new Date().toISOString();
    render();
    saveLocal();
    setSyncStatus("Guardando…", "");
    const ok = await backendSave();
    setSyncStatus(ok ? "Guardado y sincronizado" : "Guardado localmente (sin backend)", ok ? "ok" : "");
  }
  draggedId = null;
}

// ------------------------------------------------------------
// Nueva tarjeta
// ------------------------------------------------------------
function openModal() {
  document.getElementById("modalOverlay").style.display = "flex";
}
function closeModal() {
  document.getElementById("modalOverlay").style.display = "none";
  document.getElementById("f-hu").value = "";
  document.getElementById("f-title").value = "";
  document.getElementById("f-owner").value = "";
  document.getElementById("f-sp").value = "3";
}
async function saveCardFromModal() {
  const hu = document.getElementById("f-hu").value.trim();
  const title = document.getElementById("f-title").value.trim();
  const owner = document.getElementById("f-owner").value.trim() || document.getElementById("userSelect").value;
  const sp = parseInt(document.getElementById("f-sp").value, 10) || 1;
  if (!title) {
    alert("Escribe un título para la tarea.");
    return;
  }
  const id = "T-" + String(cards.length + 1).padStart(2, "0");
  cards.push({ id, hu: hu || "—", title, owner, sp, status: "Pendiente" });
  closeModal();
  render();
  saveLocal();
  setSyncStatus("Guardando…", "");
  const ok = await backendSave();
  setSyncStatus(ok ? "Guardado y sincronizado" : "Guardado localmente (sin backend)", ok ? "ok" : "");
}

document.getElementById("addCardBtn").addEventListener("click", openModal);

// ------------------------------------------------------------
// Inicio
// ------------------------------------------------------------
(async function init() {
  const local = loadLocal();
  cards = dedupeCards(local && local.length ? local : SEED_CARDS.slice());
  render();

  if (!BACKEND_URL) {
    setSyncStatus("Modo local (sin backend configurado)", "");
    return;
  }

  setSyncStatus("Conectando…", "");
  const remote = await backendLoad();

  if (remote === null) {
    // No se pudo contactar el backend: seguimos con la copia local.
    setSyncStatus("Backend no disponible, usando copia local", "err");
  } else if (remote.length > 0) {
    // El backend ya tiene tarjetas guardadas: son la fuente de verdad.
    const cleaned = dedupeCards(remote);
    cards = cleaned;
    saveLocal();
    render();
    if (cleaned.length !== remote.length) {
      // Había duplicados guardados de antes: se corrige el backend
      // de una vez para que quede limpio para todo el equipo.
      setSyncStatus("Limpiando duplicados…", "");
      await backendSave();
    }
    setSyncStatus("Sincronizado en tiempo real", "ok");
  } else {
    // El backend existe pero está vacío (primera conexión):
    // subimos nuestras tarjetas actuales para inicializarlo,
    // en vez de reemplazarlas por la hoja vacía.
    setSyncStatus("Inicializando backend…", "");
    const ok = await backendSave();
    setSyncStatus(ok ? "Sincronizado en tiempo real" : "Backend no disponible, usando copia local", ok ? "ok" : "err");
  }

  syncTimer = setInterval(() => syncFromBackend(true), SYNC_INTERVAL_MS);
})();
