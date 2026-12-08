---
tags: [diario]
modo_override: ""
mision_salida: ""
evento1: ""
fecha_aar1: ""
intent1: ""
hechos1: ""
gap1: ""
whys1: ""
accion_inm1: ""
accion_sis1: ""
logre1: ""
influi1: ""
hito1: ""
bien1: ""
vowIds1: []
---
# 🧠 Dashboard Diario: <% tp.file.title %>

## Misiones pendientes días Anteriores
> Inbox: `scheduled` **antes de hoy**, aún abiertas. Check → completa por **id** (no por texto).

```dataviewjs
const INBOX_PATH = "01_Planificacion/02_Semanal/Inbox.md";
const SKIP = new Set(["Hecho", "Backlog"]);
function field(raw, key) {
    const m = String(raw || "").match(new RegExp("\\[" + key + "::\\s*([^\\]]*)\\]", "i"));
    return m ? m[1].trim() : "";
}
function cleanText(raw) {
    return String(raw || "").replace(/\[(\w+)::\s*[^\]]*\]/g, "").replace(/\s+/g, " ").trim();
}
function escapeRe(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function stampNow() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function sectionBounds(lines, name) {
    const re = new RegExp("^##\\s+" + escapeRe(name) + "\\s*$");
    const headIdx = lines.findIndex((l) => re.test(l));
    if (headIdx < 0) return null;
    let sectionEnd = lines.length;
    for (let i = headIdx + 1; i < lines.length; i++) {
        if (/^##\s/.test(lines[i]) || /^#\s/.test(lines[i])) { sectionEnd = i; break; }
    }
    return { headIdx, sectionEnd };
}
function taskLineDone(body, stamp, proy) {
    const text = cleanText(body);
    const id = field(body, "id");
    const parent = field(body, "parent");
    const origen = field(body, "origen");
    const cuando = field(body, "cuando");
    const scheduled = field(body, "scheduled");
    const prio = field(body, "prio_dia");
    const estim = field(body, "estim_min");
    const e = field(body, "e") || "3";
    const t = field(body, "t") || "3";
    const i = field(body, "i") || "3";
    return `- [x] ${text} [id:: ${id}]${parent ? ` [parent:: ${parent}]` : ""} [estado:: hecha]${origen ? ` [origen:: ${origen}]` : ""}${cuando ? ` [cuando:: ${cuando}]` : ""}${scheduled ? ` [scheduled:: ${scheduled}]` : ""}${prio ? ` [prio_dia:: ${prio}]` : ""}${estim ? ` [estim_min:: ${estim}]` : ""}${proy ? ` [proy:: ${proy}]` : ""} [done:: ${stamp}] [e:: ${e}] [t:: ${t}] [i:: ${i}]`;
}
async function completeByIds(ids) {
    const idSet = new Set(ids);
    const af = app.vault.getAbstractFileByPath(INBOX_PATH);
    if (!af) return;
    let lines = (await app.vault.read(af)).split("\n");
    for (const line of lines) {
        if (!/^\s*- \[ \]/.test(line)) continue;
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const pid = field(body, "parent");
        const iid = field(body, "id");
        if (pid && idSet.has(pid) && iid) idSet.add(iid);
    }
    const openByParent = {};
    for (const line of lines) {
        if (!/^\s*- \[ \]/.test(line)) continue;
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const pid = field(body, "parent");
        const iid = field(body, "id");
        if (pid && iid) {
            if (!openByParent[pid]) openByParent[pid] = [];
            openByParent[pid].push(iid);
        }
    }
    for (const [pid, kids] of Object.entries(openByParent)) {
        if (kids.every((k) => idSet.has(k))) idSet.add(pid);
    }
    const stamp = stampNow();
    const moved = [];
    const next = [];
    let section = "";
    for (const line of lines) {
        const hm = line.match(/^##\s+(.+?)\s*$/);
        if (hm) section = hm[1].trim();
        if (!/^\s*- \[ \]/.test(line)) { next.push(line); continue; }
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const iid = field(body, "id");
        if (iid && idSet.has(iid)) {
            const proy = SKIP.has(section) ? (field(body, "proy") || "") : section;
            moved.push(taskLineDone(body, stamp, proy));
            continue;
        }
        next.push(line);
    }
    const bounds = sectionBounds(next, "Hecho");
    if (!bounds) next.push("", "## Hecho", ...moved);
    else next.splice(bounds.sectionEnd, 0, ...moved);
    await app.vault.modify(af, next.join("\n"));
    window.__lastCompletedIds = [...idSet];
}

const hoyStr = dv.current().file.name;
const hoy = moment(hoyStr, "YYYY-MM-DD");
(async () => {
    const af = app.vault.getAbstractFileByPath(INBOX_PATH);
    if (!af || !hoy.isValid()) {
        dv.paragraph("_Sin Inbox o fecha inválida._");
        return;
    }
    const lines = (await app.vault.read(af)).split("\n");
    let current = "";
    const rows = [];
    for (const line of lines) {
        const hm = line.match(/^##\s+(.+?)\s*$/);
        if (hm) { current = hm[1].trim(); continue; }
        if (!current || SKIP.has(current)) continue;
        if (!/^\s*- \[ \]/.test(line)) continue;
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const scheduled = field(body, "scheduled");
        if (!scheduled) continue;
        const d = moment(scheduled, "YYYY-MM-DD");
        if (!d.isValid() || !d.isBefore(hoy, "day")) continue;
        rows.push({
            id: field(body, "id"),
            text: cleanText(body),
            proyecto: current,
            scheduled,
            parent: field(body, "parent"),
        });
    }
    if (!rows.length) {
        dv.paragraph("✅ Sin pendientes de días anteriores en Inbox.");
        return;
    }
    const wrap = dv.el("div");
    for (const r of rows.sort((a, b) => a.scheduled.localeCompare(b.scheduled))) {
        const row = wrap.createEl("div");
        row.style.cssText = "display:flex;gap:8px;align-items:center;margin:4px 0";
        const chk = row.createEl("input");
        chk.type = "checkbox";
        chk.addEventListener("change", async () => {
            if (!chk.checked || !r.id) return;
            await completeByIds([r.id]);
            new Notice("Completada en Inbox");
            row.style.opacity = "0.4";
            row.style.textDecoration = "line-through";
        });
        const label = row.createEl("span", {
            text: `${r.scheduled} · ${r.proyecto} · ${r.text}${r.parent ? " (sub)" : ""}`,
        });
        label.style.flex = "1";
    }
})().catch((e) => { console.error(e); dv.paragraph("_Error pendientes._"); });
```

---

## Misiones de hoy
> Inbox con `scheduled` = **hoy**. Check actualiza por **id**. Cupo = bloques calendario × proyecto. Carga = `estim_min × 2`.

```dataviewjs
const INBOX_PATH = "01_Planificacion/02_Semanal/Inbox.md";
const CAL_ROOT = "01_Planificacion/04_Calendario";
const SKIP = new Set(["Hecho", "Backlog"]);
const CARGA_FACTOR = 2;
function field(raw, key) {
    const m = String(raw || "").match(new RegExp("\\[" + key + "::\\s*([^\\]]*)\\]", "i"));
    return m ? m[1].trim() : "";
}
function cleanText(raw) {
    return String(raw || "").replace(/\[(\w+)::\s*[^\]]*\]/g, "").replace(/\s+/g, " ").trim();
}
function escapeRe(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function stampNow() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function parseMin(t) {
    const m = String(t || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
}
function sectionBounds(lines, name) {
    const re = new RegExp("^##\\s+" + escapeRe(name) + "\\s*$");
    const headIdx = lines.findIndex((l) => re.test(l));
    if (headIdx < 0) return null;
    let sectionEnd = lines.length;
    for (let i = headIdx + 1; i < lines.length; i++) {
        if (/^##\s/.test(lines[i]) || /^#\s/.test(lines[i])) { sectionEnd = i; break; }
    }
    return { headIdx, sectionEnd };
}
function taskLineDone(body, stamp, proy) {
    const text = cleanText(body);
    const id = field(body, "id");
    const parent = field(body, "parent");
    const origen = field(body, "origen");
    const cuando = field(body, "cuando");
    const scheduled = field(body, "scheduled");
    const prio = field(body, "prio_dia");
    const estim = field(body, "estim_min");
    const e = field(body, "e") || "3";
    const t = field(body, "t") || "3";
    const i = field(body, "i") || "3";
    return `- [x] ${text} [id:: ${id}]${parent ? ` [parent:: ${parent}]` : ""} [estado:: hecha]${origen ? ` [origen:: ${origen}]` : ""}${cuando ? ` [cuando:: ${cuando}]` : ""}${scheduled ? ` [scheduled:: ${scheduled}]` : ""}${prio ? ` [prio_dia:: ${prio}]` : ""}${estim ? ` [estim_min:: ${estim}]` : ""}${proy ? ` [proy:: ${proy}]` : ""} [done:: ${stamp}] [e:: ${e}] [t:: ${t}] [i:: ${i}]`;
}
function taskLineOpen(r) {
    const parent = r.parent ? ` [parent:: ${r.parent}]` : "";
    const origen = r.origen ? ` [origen:: ${r.origen}]` : "";
    const cuando = r.cuando ? ` [cuando:: ${r.cuando}]` : "";
    const scheduled = r.scheduled ? ` [scheduled:: ${r.scheduled}]` : "";
    const prio = r.prio_dia ? ` [prio_dia:: ${r.prio_dia}]` : "";
    const estim = (r.estim_min != null && r.estim_min !== "") ? ` [estim_min:: ${r.estim_min}]` : "";
    return `- [ ] ${r.text} [id:: ${r.id}]${parent} [estado:: ${r.estado}]${origen}${cuando}${scheduled}${prio}${estim} [e:: ${r.e}] [t:: ${r.t}] [i:: ${r.i}]`;
}
async function completeByIds(ids) {
    const idSet = new Set(ids);
    const af = app.vault.getAbstractFileByPath(INBOX_PATH);
    if (!af) return;
    let lines = (await app.vault.read(af)).split("\n");
    for (const line of lines) {
        if (!/^\s*- \[ \]/.test(line)) continue;
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const pid = field(body, "parent");
        const iid = field(body, "id");
        if (pid && idSet.has(pid) && iid) idSet.add(iid);
    }
    const openByParent = {};
    for (const line of lines) {
        if (!/^\s*- \[ \]/.test(line)) continue;
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const pid = field(body, "parent");
        const iid = field(body, "id");
        if (pid && iid) {
            if (!openByParent[pid]) openByParent[pid] = [];
            openByParent[pid].push(iid);
        }
    }
    for (const [pid, kids] of Object.entries(openByParent)) {
        if (kids.every((k) => idSet.has(k))) idSet.add(pid);
    }
    const stamp = stampNow();
    const moved = [];
    const next = [];
    let section = "";
    for (const line of lines) {
        const hm = line.match(/^##\s+(.+?)\s*$/);
        if (hm) section = hm[1].trim();
        if (!/^\s*- \[ \]/.test(line)) { next.push(line); continue; }
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const iid = field(body, "id");
        if (iid && idSet.has(iid)) {
            const proy = SKIP.has(section) ? (field(body, "proy") || "") : section;
            moved.push(taskLineDone(body, stamp, proy));
            continue;
        }
        next.push(line);
    }
    const bounds = sectionBounds(next, "Hecho");
    if (!bounds) next.push("", "## Hecho", ...moved);
    else next.splice(bounds.sectionEnd, 0, ...moved);
    await app.vault.modify(af, next.join("\n"));
    window.__lastCompletedIds = [...idSet];
}
async function restoreByIds(ids) {
    if (!ids || !ids.length) {
        new Notice("Nada para deshacer");
        return;
    }
    const idSet = new Set(ids);
    const af = app.vault.getAbstractFileByPath(INBOX_PATH);
    if (!af) return;
    let lines = (await app.vault.read(af)).split("\n");
    const restored = [];
    const next = [];
    let section = "";
    for (const line of lines) {
        const hm = line.match(/^##\s+(.+?)\s*$/);
        if (hm) section = hm[1].trim();
        if (!/^\s*- \[[xX]\]/.test(line)) { next.push(line); continue; }
        const body = line.replace(/^\s*- \[[xX]\]\s*/, "");
        const iid = field(body, "id");
        const pid = field(body, "parent");
        if (!(iid && idSet.has(iid)) && !(pid && idSet.has(pid))) { next.push(line); continue; }
        if (iid) idSet.add(iid);
        const proy = field(body, "proy") || (section !== "Hecho" ? section : "Qnow web");
        const scheduled = field(body, "scheduled");
        restored.push({
            id: iid,
            parent: field(body, "parent"),
            text: cleanText(body),
            proyecto: proy,
            estado: scheduled ? "activa" : "inbox",
            origen: field(body, "origen"),
            cuando: field(body, "cuando"),
            scheduled,
            prio_dia: field(body, "prio_dia"),
            estim_min: field(body, "estim_min"),
            e: field(body, "e") || "3",
            t: field(body, "t") || "3",
            i: field(body, "i") || "3",
        });
    }
    if (!restored.length) {
        new Notice("No encontré esas ids en Hecho");
        return;
    }
    const byProy = {};
    for (const r of restored) {
        if (!byProy[r.proyecto]) byProy[r.proyecto] = [];
        byProy[r.proyecto].push(r);
    }
    let out = next.slice();
    for (const [proy, rows] of Object.entries(byProy)) {
        let bounds = sectionBounds(out, proy);
        const block = rows.map((r) => taskLineOpen(r));
        if (!bounds) {
            const hechoIdx = out.findIndex((l) => /^##\s+Hecho\b/.test(l));
            const insertAt = hechoIdx >= 0 ? hechoIdx : out.length;
            out = out.slice(0, insertAt).concat([`## ${proy}`, ...block, ""], out.slice(insertAt));
        } else {
            out = out.slice(0, bounds.sectionEnd).concat(block, out.slice(bounds.sectionEnd));
        }
    }
    await app.vault.modify(af, out.join("\n"));
    window.__lastCompletedIds = null;
    new Notice(`Deshecho · ${restored.length} tarea(s)`);
}
function cupoHoy(hoyStr) {
    const map = {};
    const folder = app.vault.getAbstractFileByPath(CAL_ROOT);
    if (!folder) return map;
    const files = [];
    const walk = (node) => {
        if (node.children) for (const c of node.children) walk(c);
        else if (node.path && node.path.endsWith(".md") && !node.path.includes("/ActivityWatch/")) files.push(node);
    };
    walk(folder);
    for (const f of files) {
        const fm = app.metadataCache.getFileCache(f)?.frontmatter;
        if (!fm || !fm.proyecto) continue;
        const proy = String(fm.proyecto).trim();
        const a = parseMin(fm.startTime);
        const b = parseMin(fm.endTime);
        if (a == null || b == null || b <= a) continue;
        const skip = new Set((fm.skipDates || []).map(String));
        if (skip.has(hoyStr)) continue;
        if (fm.startRecur && hoyStr < String(fm.startRecur).slice(0, 10)) continue;
        const dowLetters = ["U", "M", "T", "W", "R", "F", "S"];
        const daysFilter = Array.isArray(fm.daysOfWeek) && fm.daysOfWeek.length
            ? new Set(fm.daysOfWeek.map(String))
            : null;
        if (daysFilter) {
            const letter = dowLetters[moment(hoyStr, "YYYY-MM-DD").day()];
            if (!daysFilter.has(letter)) continue;
            if (!map[proy]) map[proy] = 0;
            map[proy] += (b - a);
        } else if (fm.fcrDaily || fm.type === "recurring") {
            if (!map[proy]) map[proy] = 0;
            map[proy] += (b - a);
        } else if (String(fm.date || fm.startDate || "").slice(0, 10) === hoyStr) {
            if (!map[proy]) map[proy] = 0;
            map[proy] += (b - a);
        }
    }
    return map;
}

const hoyStr = dv.current().file.name;
(async () => {
    const af = app.vault.getAbstractFileByPath(INBOX_PATH);
    if (!af) {
        dv.paragraph("_Falta Inbox global._");
        return;
    }
    const lines = (await app.vault.read(af)).split("\n");
    let current = "";
    const rows = [];
    const allOpen = [];
    for (const line of lines) {
        const hm = line.match(/^##\s+(.+?)\s*$/);
        if (hm) { current = hm[1].trim(); continue; }
        if (!current || SKIP.has(current)) continue;
        if (!/^\s*- \[ \]/.test(line)) continue;
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const estimRaw = field(body, "estim_min");
        const row = {
            id: field(body, "id"),
            text: cleanText(body),
            proyecto: current,
            parent: field(body, "parent"),
            prio: field(body, "prio_dia"),
            estado: field(body, "estado"),
            scheduled: field(body, "scheduled"),
            estim_min: estimRaw === "" ? null : Number(estimRaw),
        };
        allOpen.push(row);
        if (row.scheduled === hoyStr) rows.push(row);
    }
    function cargaOf(r) {
        if (r.estim_min != null && Number.isFinite(r.estim_min)) return r.estim_min * CARGA_FACTOR;
        const kids = allOpen.filter((x) => x.parent === r.id);
        if (!kids.length) return 0;
        return kids.reduce((s, k) => s + cargaOf(k), 0);
    }
    const cupo = cupoHoy(hoyStr);
    const usado = {};
    for (const r of rows) {
        if (r.parent) continue;
        if (!usado[r.proyecto]) usado[r.proyecto] = 0;
        usado[r.proyecto] += cargaOf(r);
    }

    const wrap = dv.el("div");
    const top = wrap.createEl("div");
    top.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 8px";
    const cupoEl = top.createEl("div");
    cupoEl.style.cssText = "font-size:.85em;opacity:.9;flex:1";
    const proyKeys = new Set([...Object.keys(cupo), ...Object.keys(usado)]);
    if (!proyKeys.size) {
        cupoEl.textContent = "Sin cupo de calendario con proyecto: para hoy.";
    } else {
        cupoEl.innerHTML = "<strong>Cupo hoy:</strong> " + [...proyKeys].map((p) => {
            const u = usado[p] || 0;
            const c = cupo[p] || 0;
            const over = c > 0 && u > c;
            return `${p} ${u}/${c || "—"}m${over ? " ⚠" : ""}`;
        }).join(" · ");
    }
    const undoBtn = top.createEl("button", { text: "↩ Deshacer" });
    undoBtn.style.cssText = "height:28px;padding:2px 10px;border-radius:6px;border:1px solid var(--background-modifier-border);background:var(--background-secondary);color:var(--text-normal);cursor:pointer";
    undoBtn.addEventListener("click", async () => {
        await restoreByIds(window.__lastCompletedIds);
    });

    if (!rows.length) {
        wrap.createEl("p", { text: "Nada con scheduled = hoy. Asigná día en Priorizar semanal." }).style.opacity = ".7";
        return;
    }
    rows.sort((a, b) => Number(b.prio || 0) - Number(a.prio || 0) || a.text.localeCompare(b.text));
    for (const r of rows) {
        const row = wrap.createEl("div");
        row.style.cssText = "display:flex;gap:8px;align-items:flex-start;margin:6px 0";
        const chk = row.createEl("input");
        chk.type = "checkbox";
        chk.style.marginTop = "4px";
        chk.addEventListener("change", async () => {
            if (!chk.checked || !r.id) return;
            await completeByIds([r.id]);
            new Notice("Completada en Inbox · " + r.id);
            row.style.opacity = "0.4";
            row.style.textDecoration = "line-through";
        });
        const col = row.createEl("div");
        col.style.flex = "1";
        const carga = cargaOf(r);
        const title = col.createEl("div", {
            text: `${r.prio === "3" ? "^^^ " : r.prio === "2" ? "^^ " : r.prio === "1" ? "^ " : ""}${r.text}`,
        });
        title.style.fontWeight = "600";
        const meta = col.createEl("div", {
            text: `${r.proyecto} · carga ${carga || "—"}m · ${r.id || "sin-id"}${r.parent ? ` · parent ${r.parent}` : ""} · ${r.estado || "—"}`,
        });
        meta.style.cssText = "font-size:.8em;opacity:.7;font-family:var(--font-monospace)";
    }
})().catch((e) => { console.error(e); dv.paragraph("_Error misiones hoy._"); });
```

## 🧠 Acciones de estudio
```dataviewjs
const hoyStr = dv.current().file.name;
const hoy = moment(hoyStr, "YYYY-MM-DD").startOf("day");
const cur = dv.current();
const override = (cur.modo_override != null ? String(cur.modo_override) : "").trim().toLowerCase();
const mision = (cur.mision_salida != null ? String(cur.mision_salida) : "").trim();

function estadoSesion(p) {
    return (p.estudio_estado != null ? String(p.estudio_estado) : "").trim().toLowerCase();
}

function esSesionReal(p) {
    const path = String(p.file.path).replace(/\\/g, "/");
    const name = String(p.file.name);
    if (path.includes("00_Plantillas/")) return false;
    if (name.startsWith("Plantilla_")) return false;
    if (name === "Untitled" || name.startsWith("Untitled ")) return false;
    if (name.startsWith("EJEMPLO_")) return false;
    const tags = (p.file.tags || []).map(t => String(t).replace(/^#/, ""));
    if (tags.includes("ejemplo")) return false;
    return true;
}

function fueraDeRepaso(p) {
    const v = p.fuera_de_repaso;
    if (v === true) return true;
    const s = (v != null ? String(v) : "").trim().toLowerCase();
    return s === "true" || s === "yes" || s === "1";
}

function prioridadDe(p) {
    return (p.prioridad != null ? String(p.prioridad) : "").trim().toLowerCase();
}

function enColaEvaluar(p) {
    if (fueraDeRepaso(p)) return false;
    if (prioridadDe(p) === "standby") return false;
    const e = estadoSesion(p);
    return e === "" || e === "raw" || e === "cornell" || e === "cards";
}

const sesiones = dv.pages("#sesion-estudio").where(esSesionReal);
const colaEvaluar = sesiones.where(enColaEvaluar);

let repasarHoy = [];
if (hoy.isValid()) {
    repasarHoy = dv.pages("#estudio").where(p => p.tema_iniciado).filter(p => {
        const path = String(p.file.path).replace(/\\/g, "/");
        if (path.includes("00_Plantillas/") || String(p.file.name).startsWith("EJEMPLO_")) return false;
        if (fueraDeRepaso(p)) return false;
        if (prioridadDe(p) === "standby") return false;
        const inicio = moment(p.tema_iniciado.toString()).startOf("day");
        const d = hoy.diff(inicio, "days");
        return [1, 2, 7, 15, 31].includes(d);
    });
}

// Modo calendario (Plazi | Lectura | Repaso). Override: modo_override
const validModes = ["plazi", "lectura", "output"];
let modoKey;
if (validModes.includes(override)) {
    modoKey = override;
} else if (hoy.isValid()) {
    const iso = hoy.isoWeekday();
    if (iso === 1 || iso === 4) modoKey = "plazi";
    else if (iso === 2 || iso === 5) modoKey = "lectura";
    else modoKey = "output";
} else {
    modoKey = "output";
}

const modoLabel = modoKey === "plazi" ? "Plazi" : modoKey === "lectura" ? "Lectura" : "Repaso";
const hayBacklog = colaEvaluar.length > 0 || repasarHoy.length > 0;

dv.paragraph(`**Modo:** \`${modoLabel}\``);

// Todo lo pendiente, en orden de prioridad dentro de los 20′
const acciones = [];
for (const p of colaEvaluar) acciones.push(`**Generar evaluación** — ${p.file.link}`);
for (const p of repasarHoy) acciones.push(`**Hacer las preguntas** — ${p.file.link}`);

if (modoKey === "plazi" || modoKey === "lectura") {
    if (hayBacklog) {
        acciones.push(
            modoKey === "plazi"
                ? "_Si sobra tiempo:_ Nuevo Raw Plazi"
                : "_Si sobra tiempo:_ Nuevo Raw lectura + `mision_salida`"
        );
    } else {
        acciones.push(
            modoKey === "plazi"
                ? "**Input** — Nuevo Raw Plazi"
                : "**Input** — Nuevo Raw lectura + `mision_salida`"
        );
    }
} else if (!hayBacklog) {
    acciones.push("_Nada en cola — buffer / campaña_");
}

dv.list(acciones);

if (mision) dv.paragraph(`**misión_salida:** ${mision}`);

const campanas = dv.pages("#campana").where(p => {
    const path = String(p.file.path).replace(/\\/g, "/");
    const name = String(p.file.name);
    if (name.startsWith("_TEMPLATE") || name.startsWith("Plantilla_")) return false;
    if (path.includes("00_Plantillas/")) return false;
    const e = p.estado != null ? String(p.estado).toLowerCase() : "";
    return e === "activa";
});
if (campanas.length > 0) {
    dv.paragraph("**Campañas**");
    dv.list(campanas.map(p => {
        const ifThen = p.if_then != null ? String(p.if_then) : "";
        return ifThen ? `${p.file.link} — ${ifThen}` : p.file.link;
    }));
}
```

```meta-bind-button
label: Generar evaluación de hoy
style: primary
tooltip: Sesiones raw/cornell/cards (prioridad critica/normal). Ejercicios y preguntas de práctica; sin esperar Cornell.
action:
  type: open
  link: cursor://anysphere.cursor-deeplink/prompt?text=%2Fgenerar-estudios-hoy
```

---
Los 3 mas importantes
- [ ] a
- [ ] b
- [ ] c
El mas importante
- [ ] b

- [ ] Acciones de estudio (20′)
- [ ] 



4:00pm
- [ ] Plan salida / ejecutar `mision_salida` 

## Captura del día
> Alta → Inbox con `id` + `estado:: inbox`. Sin prioridad fina (E·T·I en Priorizar). Padre/hijo con `parent`.

```dataviewjs
const INBOX_PATH = "01_Planificacion/02_Semanal/Inbox.md";
const SKIP_SECTIONS = new Set(["Hecho", "Backlog"]);
const DEFAULT_PROJECTS = ["Qnow web", "Qnow marketing", "Emprendimiento", "Ventas", "Lina", "Zora", "Pasaporte", "BTZ", "Familia", "Vida social"];
const CUANDOS = ["hoy", "7d", "luego"];
const ORIGENES = ["yo", "pedido"];
const CACHE_KEY = "__capturaInboxSession";

function newId() {
    return "t_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
function cleanText(raw) {
    return String(raw || "").replace(/\[(\w+)::\s*[^\]]*\]/g, "").replace(/\s+/g, " ").trim();
}
function field(raw, key) {
    const m = String(raw || "").match(new RegExp("\\[" + key + "::\\s*([^\\]]*)\\]", "i"));
    return m ? m[1].trim() : "";
}
function escapeRe(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function stampNow() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function taskLine(r, done) {
    const text = (r.text || "Nueva tarea").trim();
    const id = r.id || newId();
    const parent = r.parent ? ` [parent:: ${r.parent}]` : "";
    const estado = done ? "hecha" : (r.estado || "inbox");
    const origen = r.origen ? ` [origen:: ${r.origen}]` : "";
    const cuando = r.cuando ? ` [cuando:: ${r.cuando}]` : "";
    const scheduled = r.scheduled ? ` [scheduled:: ${r.scheduled}]` : "";
    const prioDia = r.prio_dia ? ` [prio_dia:: ${r.prio_dia}]` : "";
    const estim = (r.estim_min != null && r.estim_min !== "") ? ` [estim_min:: ${r.estim_min}]` : "";
    const proy = (done && r.proyecto) ? ` [proy:: ${r.proyecto}]` : "";
    const doneF = done && r.done ? ` [done:: ${r.done}]` : (done ? ` [done:: ${stampNow()}]` : "");
    const e = r.e ?? 3, tm = r.t ?? 3, i = r.i ?? 3;
    return `- [${done ? "x" : " "}] ${text} [id:: ${id}]${parent} [estado:: ${estado}]${origen}${cuando}${scheduled}${prioDia}${estim}${proy}${doneF} [e:: ${e}] [t:: ${tm}] [i:: ${i}]`;
}
function getEditorFor(path) {
    for (const leaf of app.workspace.getLeavesOfType("markdown")) {
        if (leaf.view?.file?.path === path && leaf.view.editor) return leaf.view.editor;
    }
    return null;
}
async function readPath(path) {
    const ed = getEditorFor(path);
    if (ed) return ed.getValue().split("\n");
    const af = app.vault.getAbstractFileByPath(path);
    if (!af) return null;
    return (await app.vault.read(af)).split("\n");
}
async function writePath(path, next) {
    const af = app.vault.getAbstractFileByPath(path);
    if (!af) return;
    saveSession();
    await app.vault.modify(af, next);
}
function saveSession() {
    window[CACHE_KEY] = { rows: localRows.map((r) => ({ ...r })) };
}
function listProjectHeads(lines) {
    const heads = [];
    for (const l of lines) {
        const m = l.match(/^##\s+(.+?)\s*$/);
        if (!m) continue;
        const name = m[1].trim();
        if (SKIP_SECTIONS.has(name)) continue;
        heads.push(name);
    }
    return heads.length ? heads : DEFAULT_PROJECTS.slice();
}
function sectionBounds(lines, name) {
    const re = new RegExp("^##\\s+" + escapeRe(name) + "\\s*$");
    const headIdx = lines.findIndex((l) => re.test(l));
    if (headIdx < 0) return null;
    let sectionEnd = lines.length;
    for (let i = headIdx + 1; i < lines.length; i++) {
        if (/^##\s/.test(lines[i]) || /^#\s/.test(lines[i])) { sectionEnd = i; break; }
    }
    return { headIdx, sectionEnd };
}
function parseInboxRows(lines) {
    const rows = [];
    let current = "";
    for (const line of lines) {
        const hm = line.match(/^##\s+(.+?)\s*$/);
        if (hm) { current = hm[1].trim(); continue; }
        if (!current || SKIP_SECTIONS.has(current)) continue;
        if (!/^\s*- \[ \]/.test(line)) continue;
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const text = cleanText(body);
        if (!text) continue;
        const e = Number(field(body, "e"));
        const tm = Number(field(body, "t"));
        const i = Number(field(body, "i"));
        const _id = field(body, "id") || newId();
        rows.push({
            key: _id,
            id: _id,
            parent: field(body, "parent") || "",
            text,
            proyecto: current,
            estado: field(body, "estado") || "inbox",
            cuando: field(body, "cuando") || "7d",
            origen: field(body, "origen") || "yo",
            scheduled: field(body, "scheduled") || "",
            prio_dia: field(body, "prio_dia") || "",
            estim_min: field(body, "estim_min") === "" ? "" : Number(field(body, "estim_min")),
            e: Number.isFinite(e) && e > 0 ? e : 3,
            t: Number.isFinite(tm) && tm > 0 ? tm : 3,
            i: Number.isFinite(i) && i > 0 ? i : 3,
            done: false,
        });
    }
    return rows;
}
/** Completa id + hijas; mueve a ## Hecho con timestamp. */
async function completeByIds(ids) {
    const idSet = new Set(ids);
    let lines = await readPath(INBOX_PATH);
    if (!lines) return;
    // expand: also children of any id
    for (const line of lines) {
        if (!/^\s*- \[ \]/.test(line)) continue;
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const pid = field(body, "parent");
        const iid = field(body, "id");
        if (pid && idSet.has(pid) && iid) idSet.add(iid);
    }
    // if completing children, check if parent should close
    const openByParent = {};
    for (const line of lines) {
        if (!/^\s*- \[ \]/.test(line)) continue;
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const pid = field(body, "parent");
        const iid = field(body, "id");
        if (!pid || !iid) continue;
        if (!openByParent[pid]) openByParent[pid] = [];
        openByParent[pid].push(iid);
    }
    for (const [pid, kids] of Object.entries(openByParent)) {
        if (kids.every((k) => idSet.has(k))) idSet.add(pid);
    }
    const stamp = stampNow();
    const moved = [];
    const nextLines = [];
    let section = "";
    for (const line of lines) {
        const hm = line.match(/^##\s+(.+?)\s*$/);
        if (hm) section = hm[1].trim();
        if (!/^\s*- \[ \]/.test(line)) {
            nextLines.push(line);
            continue;
        }
        const body = line.replace(/^\s*- \[ \]\s*/, "");
        const iid = field(body, "id");
        if (iid && idSet.has(iid)) {
            const text = cleanText(body);
            const r = {
                id: iid,
                parent: field(body, "parent"),
                text,
                proyecto: SKIP_SECTIONS.has(section) ? (field(body, "proy") || "") : section,
                estado: "hecha",
                origen: field(body, "origen"),
                cuando: field(body, "cuando"),
                scheduled: field(body, "scheduled"),
                prio_dia: field(body, "prio_dia"),
                estim_min: field(body, "estim_min"),
                e: Number(field(body, "e")) || 3,
                t: Number(field(body, "t")) || 3,
                i: Number(field(body, "i")) || 3,
                done: stamp,
            };
            moved.push(taskLine(r, true));
            continue;
        }
        nextLines.push(line);
    }
    window.__lastCompletedIds = [...idSet];
    // Evitar duplicar la misma id en ## Hecho si ya estaba.
    const already = hechaIdsFrom(nextLines);
    const fresh = moved.filter((line) => {
        const iid = field(line, "id");
        return iid && !already.has(iid);
    });
    if (!fresh.length && !moved.length) {
        // Nada abierto que mover: ya estaba hecha o id fantasma.
        return;
    }
    let bounds = sectionBounds(nextLines, "Hecho");
    if (!bounds) {
        nextLines.push("", "## Hecho", ...fresh);
    } else {
        nextLines.splice(bounds.sectionEnd, 0, ...fresh);
    }
    await writePath(INBOX_PATH, nextLines.join("\n"));
}

let localRows = [];
const wrap = dv.el("div");
wrap.style.cssText = "width:100%;max-width:100%;box-sizing:border-box";
// Evita que Live Preview / CodeMirror robe clics y teclas del widget.
for (const ev of ["pointerdown", "mousedown", "click", "keydown", "keyup", "keypress"]) {
    wrap.addEventListener(ev, (e) => e.stopPropagation());
}
wrap.createEl("div", { text: "Captura rápida · tarjetas · E·T·I y Día en Priorizar" }).style.cssText = "opacity:.7;font-size:.85em;margin-bottom:8px";

function stopEditorSteal(el) {
    for (const ev of ["pointerdown", "mousedown", "mouseup", "click", "keydown", "keyup", "keypress", "beforeinput", "input"]) {
        el.addEventListener(ev, (e) => e.stopPropagation());
    }
    el.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        try { el.focus({ preventScroll: true }); } catch (_) { try { el.focus(); } catch (_) {} }
    });
}
function styleSelect(sel, wide) {
    sel.style.cssText = `${wide ? "max-width:160px" : "width:84px"};height:28px;padding:2px 4px;font-size:12px;border-radius:6px;border:1px solid var(--background-modifier-border);background:var(--background-primary);color:var(--text-normal)`;
}
function optionSelect(parent, value, options, onPick, wide) {
    const sel = document.createElement("select");
    parent.appendChild(sel);
    styleSelect(sel, wide);
    for (const name of options) {
        const opt = document.createElement("option");
        opt.value = name;
        opt.textContent = name;
        if (String(name) === String(value)) opt.selected = true;
        sel.appendChild(opt);
    }
    sel.value = String(value || options[0]);
    stopEditorSteal(sel);
    sel.addEventListener("change", (e) => { e.stopPropagation(); onPick(sel.value); });
    return sel;
}

const scroll = wrap.createEl("div");
scroll.style.cssText = "max-height:340px;overflow-y:auto;overflow-x:hidden;padding:4px 2px 8px;border:1px solid var(--background-modifier-border);border-radius:10px;background:var(--background-secondary)";
const list = scroll.createEl("div");
list.style.cssText = "display:flex;flex-direction:column;gap:10px;width:100%;padding:4px";
scroll.addEventListener("scroll", () => {
    window.__capturaScrollTop = scroll.scrollTop;
}, { passive: true });
function restoreCapturaScroll() {
    const y = Number(window.__capturaScrollTop || 0);
    if (!y) return;
    const apply = () => { scroll.scrollTop = y; };
    apply();
    requestAnimationFrame(() => {
        apply();
        requestAnimationFrame(apply);
    });
}

function hechaIdsFrom(lines) {
    const ids = new Set();
    let section = "";
    for (const line of lines) {
        const hm = line.match(/^##\s+(.+?)\s*$/);
        if (hm) { section = hm[1].trim(); continue; }
        if (section !== "Hecho") continue;
        if (!/^\s*- \[[xX]\]/.test(line)) continue;
        const iid = field(line, "id");
        if (iid) ids.add(iid);
    }
    return ids;
}
async function persistOpen() {
    const lines = await readPath(INBOX_PATH);
    if (!lines) { new Notice("Falta Inbox"); return; }
    const doneIds = hechaIdsFrom(lines);
    // No re-escribir como abiertas tareas que ya están en ## Hecho (fantasma de sesión).
    localRows = localRows.filter((r) => r.id && !doneIds.has(r.id));
    saveSession();
    const projects = listProjectHeads(lines);
    const byProj = {};
    for (const p of projects) byProj[p] = [];
    for (const r of localRows) {
        const p = r.proyecto || projects[0] || "Qnow web";
        if (!byProj[p]) byProj[p] = [];
        if (!r.id) r.id = newId();
        if (!r.estado) r.estado = "inbox";
        byProj[p].push(r);
    }
    let next = lines.slice();
    for (const name of Object.keys(byProj)) {
        let bounds = sectionBounds(next, name);
        if (!bounds) {
            const hechoIdx = next.findIndex((l) => /^##\s+Hecho\b/.test(l));
            const insertAt = hechoIdx >= 0 ? hechoIdx : next.length;
            next = next.slice(0, insertAt).concat([`## ${name}`, ...byProj[name].map((r) => taskLine(r, false)), ""], next.slice(insertAt));
            continue;
        }
        next = next.slice(0, bounds.headIdx + 1).concat(byProj[name].map((r) => taskLine(r, false)), next.slice(bounds.sectionEnd));
    }
    await writePath(INBOX_PATH, next.join("\n"));
}
function isCapturaEditing() {
    const ae = document.activeElement;
    if (!ae) return false;
    if (wrap.contains(ae)) return true;
    const tag = (ae.tagName || "").toLowerCase();
    return tag === "textarea" || tag === "input" || tag === "select";
}
function schedulePersist() {
    clearTimeout(window.__capturaInboxPersist);
    window.__capturaInboxPersist = setTimeout(() => {
        // No escribir Inbox mientras editás: vault.modify remonta Dataview y mata el foco.
        if (isCapturaEditing()) {
            schedulePersist();
            return;
        }
        persistOpen().catch((e) => { console.error(e); new Notice("No se pudo guardar Inbox"); });
    }, 700);
}
function wireDeleteButton(delBtn, r, onConfirm) {
    stopEditorSteal(delBtn);
    let armed = false;
    let timer = null;
    const idleCss = "position:absolute;top:8px;right:8px;height:28px;width:28px;padding:0;border-radius:6px;border:1px solid transparent;background:transparent;color:var(--text-muted);cursor:pointer;line-height:1;font-size:14px;opacity:.55";
    const armedCss = "position:absolute;top:8px;right:8px;height:28px;min-width:36px;padding:0 6px;border-radius:6px;border:1px solid rgba(239,68,68,.45);background:rgba(239,68,68,.14);color:#ef4444;cursor:pointer;line-height:1;font-size:12px;opacity:1;font-weight:600";
    const reset = () => {
        armed = false;
        clearTimeout(timer);
        delBtn.textContent = "🗑";
        delBtn.title = "Borrar: un clic arma, segundo confirma (sin diálogo)";
        delBtn.style.cssText = idleCss;
    };
    reset();
    delBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!armed) {
            armed = true;
            delBtn.textContent = "¿Sí?";
            delBtn.title = "Segundo clic borra · se cancela solo en 3s";
            delBtn.style.cssText = armedCss;
            clearTimeout(timer);
            timer = setTimeout(reset, 3000);
            return;
        }
        reset();
        onConfirm();
    });
}
async function deleteRow(r) {
    const kids = localRows.filter((x) => x.parent === r.id);
    const idSet = new Set([r.id, ...kids.map((k) => k.id)]);
    // No window.confirm: roba el foco de Obsidian. Preservar foco de otra tarjeta.
    if (window.__capturaFocus && idSet.has(window.__capturaFocus.key)) delete window.__capturaFocus;
    localRows = localRows.filter((x) => !idSet.has(x.id));
    if (window.__capturaStickId && idSet.has(window.__capturaStickId)) window.__capturaStickId = null;
    saveSession();
    paint();
    await persistOpen();
    new Notice(kids.length ? `Borrada · ${r.id} (+${kids.length} sub)` : `Borrada · ${r.id}`);
}
async function completeRow(r) {
    // inbox y activa se completan igual; el estado no bloquea el check.
    const kids = localRows.filter((x) => x.parent === r.id).map((x) => x.id);
    const idSet = new Set([r.id, ...kids]);
    localRows = localRows.filter((x) => !idSet.has(x.id));
    saveSession();
    paint();
    await completeByIds([...idSet]);
    // Por si el archivo ya no tenía la línea abierta (caché fantasma): igual limpio UI.
    localRows = localRows.filter((x) => !idSet.has(x.id));
    saveSession();
    paint();
    new Notice("Completada · " + r.id + (r.estado === "inbox" ? " (estaba por organizar)" : ""));
}
function patchRow(id, partial) {
    const r = localRows.find((x) => x.id === id);
    if (!r) return;
    Object.assign(r, partial);
    saveSession();
    schedulePersist();
}
function paint() {
    window.__capturaScrollTop = scroll.scrollTop || window.__capturaScrollTop || 0;
    list.empty();
    const stickId = window.__capturaStickId || null;
    let view = [...localRows];
    view.sort((a, b) => {
        if (stickId) {
            if (a.id === stickId && b.id !== stickId) return 1;
            if (b.id === stickId && a.id !== stickId) return -1;
        }
        // Orden estable por id (no por texto): si ordenás por texto, la tarjeta salta al escribir.
        return String(a.proyecto).localeCompare(String(b.proyecto)) || String(a.id).localeCompare(String(b.id));
    });
    if (!view.length) {
        const empty = list.createEl("div", { text: "Inbox vacío — + Tarea abajo" });
        empty.style.cssText = "padding:12px;opacity:.7";
        return;
    }
    view.forEach((r) => {
        const card = list.createEl("div");
        if (stickId && r.id === stickId) card.setAttribute("data-captura-stick", "1");
        card.style.cssText = "position:relative;display:flex;gap:10px;align-items:flex-start;padding:10px 36px 10px 12px;border:1px solid var(--background-modifier-border);border-radius:10px;border-left:3px solid var(--text-warning);background:var(--background-primary);width:100%;box-sizing:border-box";

        const delBtn = card.createEl("button", { text: "🗑" });
        wireDeleteButton(delBtn, r, () => { deleteRow(r).catch(console.error); });

        const chk = card.createEl("input");
        chk.type = "checkbox";
        chk.title = "Completar (vale inbox o activa)";
        chk.style.marginTop = "8px";
        stopEditorSteal(chk);
        chk.addEventListener("change", () => { if (chk.checked) completeRow(r).catch(console.error); });

        const main = card.createEl("div");
        main.style.cssText = "flex:1;min-width:0;display:flex;flex-direction:column;gap:8px";

        const inp = main.createEl("textarea");
        inp.rows = 2;
        inp.value = r.text || "";
        inp.placeholder = "Qué surgió…";
        inp.setAttribute("data-captura-key", r.id);
        inp.style.cssText = "width:100%;box-sizing:border-box;padding:8px 10px;resize:vertical;min-height:52px;line-height:1.4;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;border-radius:8px;border:1px solid var(--background-modifier-border);background:var(--background-secondary);color:var(--text-normal);font:inherit";
        stopEditorSteal(inp);
        inp.addEventListener("focus", () => {
            clearTimeout(window.__capturaBlurTimer);
            window.__capturaFocus = { key: r.id, start: inp.selectionStart, end: inp.selectionEnd };
        });
        inp.addEventListener("input", () => {
            r.text = inp.value;
            saveSession();
            window.__capturaFocus = { key: r.id, start: inp.selectionStart, end: inp.selectionEnd };
            inp.style.height = "auto";
            inp.style.height = Math.max(52, Math.min(inp.scrollHeight + 2, 200)) + "px";
        });
        inp.addEventListener("change", () => patchRow(r.id, { text: inp.value.trim() || "Nueva tarea" }));
        // Delay: al remontar Dataview hay blur→remount; si borramos el foco ya, no se puede restaurar.
        inp.addEventListener("blur", () => {
            clearTimeout(window.__capturaBlurTimer);
            window.__capturaBlurTimer = setTimeout(() => {
                if (window.__capturaFocus?.key === r.id && document.activeElement !== inp) {
                    delete window.__capturaFocus;
                }
                schedulePersist();
            }, 280);
        });
        requestAnimationFrame(() => {
            inp.style.height = "auto";
            inp.style.height = Math.max(52, Math.min(inp.scrollHeight + 2, 200)) + "px";
        });

        const controls = main.createEl("div");
        controls.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center";
        const addLabeled = (label, build) => {
            const box = controls.createEl("div");
            box.style.cssText = "display:flex;align-items:center;gap:4px";
            const lab = box.createEl("span", { text: label });
            lab.style.cssText = "font-size:.75em;opacity:.65";
            build(box);
        };
        addLabeled("Proy", (box) => optionSelect(box, r.proyecto, DEFAULT_PROJECTS, (v) => patchRow(r.id, { proyecto: v }), true));
        addLabeled("Estim", (box) => {
            const estimInp = box.createEl("input");
            estimInp.type = "number";
            estimInp.min = "0";
            estimInp.step = "5";
            estimInp.placeholder = "min";
            estimInp.value = r.estim_min === "" || r.estim_min == null || Number.isNaN(r.estim_min) ? "" : String(r.estim_min);
            estimInp.style.cssText = "width:64px;height:28px;padding:2px 4px;border-radius:6px;border:1px solid var(--background-modifier-border);background:var(--background-primary);color:var(--text-normal)";
            stopEditorSteal(estimInp);
            estimInp.addEventListener("change", () => {
                const v = estimInp.value.trim();
                patchRow(r.id, { estim_min: v === "" ? "" : Number(v) });
            });
        });
        addLabeled("Cuando", (box) => optionSelect(box, r.cuando || "7d", CUANDOS, (v) => patchRow(r.id, { cuando: v })));
        addLabeled("Origen", (box) => optionSelect(box, r.origen || "yo", ORIGENES, (v) => patchRow(r.id, { origen: v })));
    });

    const foc = window.__capturaFocus;
    if (foc?.key) {
        const el = list.querySelector(`textarea[data-captura-key="${foc.key}"]`);
        if (el) {
            requestAnimationFrame(() => {
                try { el.focus({ preventScroll: true }); } catch (_) { el.focus(); }
                try {
                    const len = el.value.length;
                    el.setSelectionRange(Math.min(foc.start ?? len, len), Math.min(foc.end ?? len, len));
                } catch (_) {}
                restoreCapturaScroll();
            });
            return;
        }
    } else if (window.__capturaStickFocusOnce) {
        const stuck = list.querySelector('[data-captura-stick="1"]');
        if (stuck) {
            window.__capturaStickFocusOnce = false;
            requestAnimationFrame(() => {
                stuck.scrollIntoView({ behavior: "smooth", block: "nearest" });
                window.__capturaScrollTop = scroll.scrollTop;
                const ta = stuck.querySelector("textarea");
                if (ta) { ta.focus(); ta.select(); }
            });
            return;
        }
    }
    restoreCapturaScroll();
}
async function loadFromFile() {
    const lines = await readPath(INBOX_PATH);
    if (!lines) { dv.paragraph("_Falta Inbox global._"); return false; }
    localRows = parseInboxRows(lines);
    saveSession();
    paint();
    return true;
}
const bar = wrap.createEl("div");
bar.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px";
bar.createEl("button", { text: "Abrir Inbox" }).addEventListener("click", (e) => {
    e.stopPropagation();
    app.workspace.openLinkText(INBOX_PATH, dv.current().file.path, false);
});
bar.createEl("button", { text: "+ Tarea" }).addEventListener("click", (e) => {
    e.stopPropagation();
    const id = newId();
    localRows.push({
        key: id, id, parent: "", text: "Nueva tarea", proyecto: "Qnow web",
        estado: "inbox", cuando: "7d", origen: "yo", scheduled: "", prio_dia: "",
        estim_min: "", e: 3, t: 3, i: 3, done: false,
    });
    window.__capturaStickId = id;
    window.__capturaStickFocusOnce = true;
    saveSession();
    paint();
    schedulePersist();
});
bar.createEl("button", { text: "Recargar" }).addEventListener("click", (e) => {
    e.stopPropagation();
    delete window[CACHE_KEY];
    window.__capturaStickId = null;
    loadFromFile().then(() => new Notice("Captura recargada"));
});
const hint = bar.createEl("span", { text: "🗑×2 confirma borrado · sin diálogo (no roba foco) · + Tarea abajo" });
hint.style.cssText = "opacity:.65;font-size:.85em";

(async () => {
    if (!app.vault.getAbstractFileByPath(INBOX_PATH)) {
        dv.paragraph("_Falta [[01_Planificacion/02_Semanal/Inbox|Inbox global]]._");
        return;
    }
    const cached = window[CACHE_KEY];
    if (cached?.rows) {
        localRows = cached.rows.map((r) => ({ ...r }));
        const lines = await readPath(INBOX_PATH);
        if (lines) {
            const doneIds = hechaIdsFrom(lines);
            localRows = localRows.filter((r) => r.id && !doneIds.has(r.id));
            saveSession();
        }
        paint();
        return;
    }
    await loadFromFile();
})().catch((e) => { console.error(e); dv.paragraph("_Error Captura._"); });
```

## Cierre del Día

### After Review + Hitos

```meta-bind-button
label: Cuéntame la historia de hoy
style: primary
tooltip: Abre After Review (eventos) + Hitos (qué logré / cómo influí)
action:
  type: command
  command: soulhy:hito-story-editor
```

```dataviewjs
const p = dv.current();
const aars = [];
for (let n = 1; n <= 5; n++) {
    const evento = p[`evento${n}`];
    if (!evento || String(evento).trim() === "") continue;
    const intent = p[`intent${n}`] != null && String(p[`intent${n}`]).trim() !== "" ? String(p[`intent${n}`]) : "—";
    const hechos = p[`hechos${n}`] != null && String(p[`hechos${n}`]).trim() !== "" ? String(p[`hechos${n}`]) : "—";
    const inm = p[`accion_inm${n}`] != null && String(p[`accion_inm${n}`]).trim() !== "" ? String(p[`accion_inm${n}`]) : "—";
    const sis = p[`accion_sis${n}`] != null && String(p[`accion_sis${n}`]).trim() !== "" ? String(p[`accion_sis${n}`]) : "—";
    aars.push([`E${n}`, String(evento), intent, hechos, inm, sis]);
}
if (aars.length === 0) {
    dv.paragraph("_Sin After Review aún. Abrí el editor con el botón de arriba._");
} else {
    dv.header(4, "After Review");
    dv.table(["#", "Evento", "Intent", "Hechos", "Acción inmediata", "Acción sistemática"], aars);
}

const filas = [];
for (let n = 1; n <= 5; n++) {
    const logre = (p[`logre${n}`] != null && String(p[`logre${n}`]).trim() !== "")
        ? String(p[`logre${n}`])
        : (p[`hito${n}`] != null ? String(p[`hito${n}`]) : "");
    if (!logre || logre.trim() === "") continue;
    const influi = (p[`influi${n}`] != null && String(p[`influi${n}`]).trim() !== "")
        ? String(p[`influi${n}`])
        : (p[`bien${n}`] != null && String(p[`bien${n}`]).trim() !== "" ? String(p[`bien${n}`]) : "—");
    filas.push([`Hito ${n}`, logre, influi]);
}
if (filas.length === 0) {
    dv.paragraph("_Sin hitos aún._");
} else {
    dv.header(4, "Hitos");
    dv.table(["#", "Qué logré", "Cómo influí"], filas);
}
```

```meta-bind-button
label: Cerrar día
style: primary
tooltip: Abre Cursor con /cierre-dia (valida hitos del diario)
action:
  type: open
  link: cursor://anysphere.cursor-deeplink/prompt?text=%2Fcierre-dia%0A%0ALee%20la%20nota%20diaria%20de%20hoy%20%2801_Planificacion%2F03_Diario%2F%29%2C%20valida%20hitos%20y%20confirm%C3%A1%20que%20escribiste%20en%20el%20vault.
```

