/* ER175 Maintenance Tracker
   Existing Ownership Logbook entries are retained in the same IndexedDB store.
   Records, odometer, and service intervals remain local to this browser/device. */
const ER175_LOGBOOK_DB = "er175-owner-logbook";
const ER175_LOGBOOK_STORE = "entries";
const ER175_LOGBOOK_VERSION = 1;
const ER175_TRACKER_SCHEDULE_KEY = "er175MaintenanceSchedule:v1";
const ER175_TRACKER_ODO_KEY = "er175MaintenanceOdometer:v1";
let maintenanceHistoryPage = 1;
window.er175OwnerView = window.er175OwnerView || "checklist";
window.er175TrackerView = window.er175TrackerView || "overview";

const ER175_DEFAULT_SERVICE_ITEMS = [
    "Engine oil", "Gear oil", "Air filter inspection", "Spark plug inspection",
    "CVT inspection / cleaning", "Brake inspection", "Tire inspection",
    "Valve clearance inspection", "Fuel filter inspection", "Battery / charging inspection"
];

function openER175LogbookDB() {
    return new Promise((resolve, reject) => {
        if (!("indexedDB" in window)) return reject(new Error("IndexedDB is not supported in this browser."));
        const request = indexedDB.open(ER175_LOGBOOK_DB, ER175_LOGBOOK_VERSION);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(ER175_LOGBOOK_STORE)) {
                const store = db.createObjectStore(ER175_LOGBOOK_STORE, { keyPath: "id" });
                store.createIndex("date", "date", { unique: false });
                store.createIndex("category", "category", { unique: false });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("Could not open local maintenance storage."));
    });
}
async function getER175LogbookEntries() {
    const db = await openER175LogbookDB();
    return new Promise((resolve, reject) => {
        const request = db.transaction(ER175_LOGBOOK_STORE, "readonly").objectStore(ER175_LOGBOOK_STORE).getAll();
        request.onsuccess = () => { db.close(); resolve(request.result || []); };
        request.onerror = () => { db.close(); reject(request.error); };
    });
}
async function putER175LogbookEntry(entry) {
    const db = await openER175LogbookDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(ER175_LOGBOOK_STORE, "readwrite");
        tx.objectStore(ER175_LOGBOOK_STORE).put(entry);
        tx.oncomplete = () => { db.close(); resolve(entry); };
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error || new Error("Could not save record.")); };
    });
}
async function deleteER175LogbookEntry(id) {
    const db = await openER175LogbookDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(ER175_LOGBOOK_STORE, "readwrite");
        tx.objectStore(ER175_LOGBOOK_STORE).delete(id);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error || new Error("Could not delete record.")); };
    });
}
function er175LocalDate() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function getER175Schedule() {
    try {
        const saved = JSON.parse(localStorage.getItem(ER175_TRACKER_SCHEDULE_KEY) || "null");
        if (Array.isArray(saved)) return saved;
    } catch (_) {}
    return ER175_DEFAULT_SERVICE_ITEMS.map((name, i) => ({ id: "service-" + i, name, intervalKm: "", intervalDays: "", custom: false }));
}
function saveER175Schedule(items) {
    localStorage.setItem(ER175_TRACKER_SCHEDULE_KEY, JSON.stringify(items));
}
function getER175CurrentOdometer() {
    try { return localStorage.getItem(ER175_TRACKER_ODO_KEY) || ""; } catch (_) { return ""; }
}
function saveER175CurrentOdometer(value) {
    try { localStorage.setItem(ER175_TRACKER_ODO_KEY, value); } catch (_) {}
}
function er175FormatDate(value) {
    if (!value) return "Date not set";
    const d = new Date(value + "T00:00:00");
    return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
function er175Money(value) {
    const amount = Number(value);
    return Number.isFinite(amount) && amount > 0 ? "₱" + amount.toLocaleString("en-PH", { maximumFractionDigits: 2 }) : "";
}
function er175MakeId() {
    return window.crypto?.randomUUID ? crypto.randomUUID() : "entry-" + Date.now() + "-" + Math.random().toString(36).slice(2);
}

function renderMaintenanceTracker() {
    const panel = document.getElementById("newOwnerPanel");
    if (!panel) return;
    const view = ["overview", "schedule", "history"].includes(window.er175TrackerView) ? window.er175TrackerView : "overview";
    panel.innerHTML = `
        <section class="owner-log-intro">
            <div><span class="new-owner-kicker">MY GARAGE</span><h2>Maintenance Tracker</h2>
            <p>Plan service intervals, record completed maintenance, and keep a history of repairs, replacements, and modifications.</p></div>
            <div class="owner-log-actions">
                <button type="button" class="new-owner-action owner-primary" id="trackerAddRecord">＋ Add Record</button>
                <button type="button" class="new-owner-action" id="trackerBackup">↓ Backup</button>
                <button type="button" class="new-owner-action" id="trackerRestore">↑ Restore</button>
                <input type="file" id="trackerRestoreFile" accept=".json,application/json" hidden>
            </div>
        </section>
        <div class="owner-log-privacy"><strong>Local storage notice:</strong> Your records and settings are saved only in this browser on this device—not in an ER175 Hub account or cloud. Clearing this website's stored data/site data (including IndexedDB or local website data), resetting or uninstalling the browser, or changing devices can make them unavailable or delete them. Export a backup before clearing site data or moving to another device.</div>
        <div class="owner-subtabs tracker-tabs" role="tablist" aria-label="Maintenance tracker sections">
            <button type="button" class="owner-subtab ${view === "overview" ? "active" : ""}" data-tracker-view="overview" role="tab" aria-selected="${view === "overview"}">Overview</button>
            <button type="button" class="owner-subtab ${view === "schedule" ? "active" : ""}" data-tracker-view="schedule" role="tab" aria-selected="${view === "schedule"}">Service Schedule</button>
            <button type="button" class="owner-subtab ${view === "history" ? "active" : ""}" data-tracker-view="history" role="tab" aria-selected="${view === "history"}">History &amp; Modifications</button>
        </div>
        <div id="trackerViewPanel" class="tracker-view-panel"><div class="empty-state">Loading tracker…</div></div>
        <p class="new-owner-footnote">Service intervals are intentionally editable and blank by default. Set them using the official owner's manual or dealer guidance for your motorcycle and riding conditions. This tool does not replace scheduled inspections or professional advice.</p>
    `;
    panel.querySelectorAll("[data-tracker-view]").forEach(button => button.addEventListener("click", () => {
        window.er175TrackerView = button.dataset.trackerView;
        renderMaintenanceTracker();
    }));
    document.getElementById("trackerAddRecord").addEventListener("click", () => {
        window.er175TrackerView = "history";
        renderMaintenanceTracker();
        setTimeout(() => renderER175MaintenanceForm(), 0);
    });
    document.getElementById("trackerBackup").addEventListener("click", exportER175MaintenanceBackup);
    document.getElementById("trackerRestore").addEventListener("click", () => document.getElementById("trackerRestoreFile").click());
    document.getElementById("trackerRestoreFile").addEventListener("change", importER175MaintenanceBackup);
    renderER175TrackerView(view);
}

async function renderER175TrackerView(view) {
    const host = document.getElementById("trackerViewPanel");
    if (!host) return;
    try {
        const entries = await getER175LogbookEntries();
        if (!document.getElementById("trackerViewPanel")) return;
        if (view === "schedule") renderER175ScheduleView(host, entries);
        else if (view === "history") renderER175HistoryView(host, entries);
        else renderER175Overview(host, entries);
    } catch (error) {
        host.innerHTML = `<div class="empty-state">Could not access local tracker storage: ${escapeHTML(error.message || "Storage unavailable")}</div>`;
    }
}

function er175ScheduleStatus(item, entries, currentOdo) {
    const match = entries.filter(entry => String(entry.serviceItem || "").toLowerCase() === item.name.toLowerCase())
        .sort((a,b) => String(b.date || "").localeCompare(String(a.date || "")) || Number(b.odometer || 0) - Number(a.odometer || 0))[0];
    const km = Number(item.intervalKm || 0), days = Number(item.intervalDays || 0);
    if (!km && !days) return { label: "Set interval", state: "unset", last: match };
    if (!match) return { label: "No service record", state: "unset", last: null };
    const dueKm = km && match.odometer !== "" && match.odometer != null ? Number(match.odometer) + km : null;
    const dueDate = days && match.date ? new Date(new Date(match.date + "T00:00:00").getTime() + days * 86400000) : null;
    const kmDue = dueKm != null && currentOdo !== "" && Number(currentOdo) >= dueKm;
    const dateDue = dueDate && new Date(er175LocalDate() + "T00:00:00") >= dueDate;
    const labels = [];
    if (dueKm != null) labels.push("at " + dueKm.toLocaleString() + " km");
    if (dueDate) labels.push("by " + er175FormatDate(dueDate.toISOString().slice(0,10)));
    return { label: kmDue || dateDue ? "Due / overdue" : "Next due " + labels.join(" · "), state: kmDue || dateDue ? "due" : "ok", last: match, dueKm, dueDate };
}

function er175GetRecordType(entry) {
    if (entry.recordType) return entry.recordType;
    if (String(entry.category || "").toLowerCase() === "modifications") return "Modification";
    if (entry.type === "Repaired") return "Repair";
    if (entry.type === "Replaced") return "Replacement";
    if (entry.type === "Installed" || entry.type === "Adjusted") return "Modification";
    return "Maintenance";
}

function renderER175Overview(host, entries) {
    const currentOdo = getER175CurrentOdometer();
    const schedule = getER175Schedule();
    const maintenance = entries.filter(e => ["Maintenance", "Inspection"].includes(er175GetRecordType(e)));
    const totalCost = entries.reduce((sum,e) => sum + (Number(e.cost) || 0), 0);
    const statuses = schedule.map(item => ({ item, status: er175ScheduleStatus(item, maintenance, currentOdo) }));
    const due = statuses.filter(x => x.status.state === "due");
    const configured = statuses.filter(x => x.status.state !== "unset");
    const last = [...entries].sort((a,b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
    host.innerHTML = `
        <div class="tracker-metrics">
            <article class="tracker-metric"><span>Current odometer</span><strong>${currentOdo !== "" ? Number(currentOdo).toLocaleString() + " km" : "Not set"}</strong></article>
            <article class="tracker-metric"><span>Maintenance records</span><strong>${maintenance.length}</strong></article>
            <article class="tracker-metric"><span>Due items</span><strong>${due.length}</strong></article>
            <article class="tracker-metric"><span>Total recorded expenses</span><strong>${er175Money(totalCost) || "₱0"}</strong></article>
        </div>
        <section class="tracker-panel-card">
            <div class="tracker-section-heading"><div><h3>Odometer reading</h3><p>Update this whenever you want to check upcoming service.</p></div></div>
            <form id="trackerOdoForm" class="tracker-odo-form"><label for="trackerCurrentOdo">Current odometer (km)</label><input id="trackerCurrentOdo" name="odometer" type="number" min="0" step="1" value="${escapeHTML(currentOdo)}" placeholder="e.g. 12500"><button class="new-owner-action owner-primary" type="submit">Update</button></form>
        </section>
        <section class="tracker-panel-card">
            <div class="tracker-section-heading"><div><h3>Service status</h3><p>${configured.length} schedule item(s) have intervals or service records configured.</p></div><button class="new-owner-action" type="button" id="trackerGoSchedule">Manage schedule</button></div>
            ${due.length ? due.map(x => `<div class="tracker-due-row"><strong>${escapeHTML(x.item.name)}</strong><span class="tracker-status due">${escapeHTML(x.status.label)}</span></div>`).join("") : '<div class="tracker-empty-inline">No overdue items detected. Configure intervals in Service Schedule to enable due reminders.</div>'}
        </section>
        <section class="tracker-panel-card">
            <div class="tracker-section-heading"><div><h3>Latest activity</h3><p>Maintenance, repairs, replacements, and modifications.</p></div><button class="new-owner-action" type="button" id="trackerGoHistory">View history</button></div>
            ${last ? `<div class="tracker-latest"><strong>${escapeHTML(last.activity || "Record")}</strong><span>${escapeHTML(er175FormatDate(last.date))} · ${last.odometer !== "" && last.odometer != null ? Number(last.odometer).toLocaleString() + " km" : "Odometer not set"}</span></div>` : '<div class="tracker-empty-inline">No records yet. Add your first maintenance or modification entry.</div>'}
        </section>
    `;
    document.getElementById("trackerOdoForm").addEventListener("submit", event => {
        event.preventDefault();
        const value = String(new FormData(event.currentTarget).get("odometer") || "").trim();
        saveER175CurrentOdometer(value === "" ? "" : String(Math.max(0, Number(value))));
        renderER175TrackerView("overview");
    });
    document.getElementById("trackerGoSchedule").addEventListener("click", () => { window.er175TrackerView = "schedule"; renderMaintenanceTracker(); });
    document.getElementById("trackerGoHistory").addEventListener("click", () => { window.er175TrackerView = "history"; renderMaintenanceTracker(); });
}

function renderER175ScheduleView(host, entries) {
    const schedule = getER175Schedule();
    const currentOdo = getER175CurrentOdometer();
    host.innerHTML = `
        <section class="tracker-panel-card">
            <div class="tracker-section-heading"><div><h3>Service intervals</h3><p>Set intervals based on the official owner's manual, dealer schedule, or your mechanic's recommendation. Blank values are not assumed.</p></div></div>
            <div class="tracker-schedule-list">
                ${schedule.map(item => {
                    const status = er175ScheduleStatus(item, entries.filter(e => ["Maintenance", "Inspection"].includes(er175GetRecordType(e))), currentOdo);
                    return `<form class="tracker-schedule-row" data-schedule-id="${escapeHTML(item.id)}">
                        <label class="tracker-schedule-name">${escapeHTML(item.name)}${item.custom ? '<small>Custom item</small>' : ''}</label>
                        <label>Every km<input name="intervalKm" type="number" min="1" step="1" placeholder="e.g. 2000" value="${escapeHTML(item.intervalKm || "")}"></label>
                        <label>Every days<input name="intervalDays" type="number" min="1" step="1" placeholder="e.g. 90" value="${escapeHTML(item.intervalDays || "")}"></label>
                        <span class="tracker-status ${status.state}">${escapeHTML(status.label)}</span>
                        <div class="tracker-schedule-actions"><button type="submit" class="new-owner-action owner-primary">Save</button>${item.custom ? '<button type="button" class="new-owner-action" data-remove-schedule>Remove</button>' : ''}</div>
                    </form>`;
                }).join("")}
            </div>
        </section>
        <form class="tracker-panel-card tracker-custom-form" id="trackerCustomSchedule">
            <div class="tracker-section-heading"><div><h3>Add custom service item</h3><p>Create a reminder for any component or maintenance task.</p></div></div>
            <div class="tracker-custom-fields"><label>Service item<input name="name" maxlength="70" required placeholder="e.g. Replace brake fluid"></label><label>Every km (optional)<input name="intervalKm" type="number" min="1" step="1" placeholder="Set your interval"></label><label>Every days (optional)<input name="intervalDays" type="number" min="1" step="1" placeholder="Set your interval"></label><button class="new-owner-action owner-primary" type="submit">Add item</button></div>
        </form>
    `;
    host.querySelectorAll("[data-schedule-id]").forEach(form => {
        form.addEventListener("submit", event => {
            event.preventDefault();
            const items = getER175Schedule();
            const item = items.find(x => x.id === form.dataset.scheduleId);
            if (!item) return;
            const data = new FormData(form);
            item.intervalKm = String(data.get("intervalKm") || "").trim();
            item.intervalDays = String(data.get("intervalDays") || "").trim();
            saveER175Schedule(items);
            renderER175TrackerView("schedule");
        });
        form.querySelector("[data-remove-schedule]")?.addEventListener("click", () => {
            if (!window.confirm("Remove this custom schedule item? Existing history records will remain.")) return;
            saveER175Schedule(getER175Schedule().filter(x => x.id !== form.dataset.scheduleId));
            renderER175TrackerView("schedule");
        });
    });
    document.getElementById("trackerCustomSchedule").addEventListener("submit", event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name") || "").trim();
        if (!name) return;
        const items = getER175Schedule();
        if (items.some(x => x.name.toLowerCase() === name.toLowerCase())) { alert("That service item already exists."); return; }
        items.push({ id: er175MakeId(), name, intervalKm: String(data.get("intervalKm") || "").trim(), intervalDays: String(data.get("intervalDays") || "").trim(), custom: true });
        saveER175Schedule(items);
        renderER175TrackerView("schedule");
    });
}

async function renderER175HistoryView(host, entries) {
    const query = String(searchQuery || "").trim().toLowerCase();
    const filtered = entries.filter(entry => !query || [entry.date, entry.odometer, entry.recordType, entry.category, entry.activity, entry.serviceItem, entry.parts, entry.details].join(" ").toLowerCase().includes(query));
    filtered.sort((a,b) => String(b.date || "").localeCompare(String(a.date || "")) || (b.updatedAt || 0) - (a.updatedAt || 0));
    const pageSize = 10;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    maintenanceHistoryPage = Math.min(Math.max(1, maintenanceHistoryPage || 1), totalPages);
    const pageEntries = filtered.slice((maintenanceHistoryPage - 1) * pageSize, maintenanceHistoryPage * pageSize);
    host.innerHTML = `
        <section class="tracker-panel-card">
            <div class="tracker-section-heading"><div><h3>Maintenance history &amp; modifications</h3><p>Completed services, repairs, replacements, upgrades, and other changes to your motorcycle.</p></div><div class="tracker-history-actions"><button class="new-owner-action" type="button" id="trackerImportCSV">↑ Import CSV</button><input type="file" id="trackerImportCSVFile" accept=".csv,text/csv" hidden><button class="new-owner-action owner-primary" type="button" id="trackerAddHistory">＋ Add Record</button></div></div><div id="trackerCSVImportPanel" class="tracker-csv-import" hidden></div>
            ${filtered.length ? `<div class="owner-log-summary"><strong>${filtered.length} of ${entries.length} records</strong><span>Newest first</span></div><div class="owner-log-list">${pageEntries.map(entry => `
                <article class="owner-log-card">
                    <div class="owner-log-card-top"><span class="owner-log-category">${escapeHTML(er175GetRecordType(entry))} · ${escapeHTML(entry.category || "General")}</span><span class="owner-log-date">${escapeHTML(er175FormatDate(entry.date))}</span></div>
                    <h3>${escapeHTML(entry.activity || "Untitled record")}</h3>
                    <div class="owner-log-meta">${entry.odometer !== "" && entry.odometer != null ? `<span>Odometer: ${Number(entry.odometer).toLocaleString()} km</span>` : ""}${entry.serviceItem ? `<span>Schedule: ${escapeHTML(entry.serviceItem)}</span>` : ""}${entry.cost ? `<span>Cost: ${escapeHTML(er175Money(entry.cost))}</span>` : ""}${entry.type ? `<span>${escapeHTML(entry.type)}</span>` : ""}</div>
                    ${entry.parts ? `<p><strong>Parts used:</strong> ${escapeHTML(entry.parts)}</p>` : ""}${entry.details ? `<p>${escapeHTML(entry.details)}</p>` : ""}
                    <div class="owner-log-card-actions"><button type="button" data-edit-record="${escapeHTML(entry.id)}">Edit</button><button type="button" data-delete-record="${escapeHTML(entry.id)}">Delete</button></div>
                </article>`).join("")}</div><div class="tracker-pagination"><button type="button" id="trackerHistoryPrev" ${maintenanceHistoryPage===1?"disabled":""}>← Previous</button><span>Page ${maintenanceHistoryPage} of ${totalPages} · ${filtered.length} records</span><button type="button" id="trackerHistoryNext" ${maintenanceHistoryPage===totalPages?"disabled":""}>Next →</button></div>` : '<div class="owner-log-empty"><div class="owner-log-empty-icon">＋</div><h3>No records yet</h3><p>Record your first oil change, inspection, repair, replacement, or modification.</p><button class="new-owner-action owner-primary" type="button" id="trackerFirstRecord">＋ Add First Record</button></div>'}
        </section>
    `;
    document.getElementById("trackerAddHistory")?.addEventListener("click", () => renderER175MaintenanceForm());
    document.getElementById("trackerImportCSV")?.addEventListener("click", () => document.getElementById("trackerImportCSVFile")?.click());
    document.getElementById("trackerImportCSVFile")?.addEventListener("change", handleER175ServiceCSV);
    document.getElementById("trackerFirstRecord")?.addEventListener("click", () => renderER175MaintenanceForm());
    document.getElementById("trackerHistoryPrev")?.addEventListener("click", () => { maintenanceHistoryPage--; renderER175TrackerView("history"); });
    document.getElementById("trackerHistoryNext")?.addEventListener("click", () => { maintenanceHistoryPage++; renderER175TrackerView("history"); });
    host.querySelectorAll("[data-edit-record]").forEach(button => button.addEventListener("click", () => { const entry = filtered.find(item => item.id === button.dataset.editRecord); if (entry) renderER175MaintenanceForm(entry); }));
    host.querySelectorAll("[data-delete-record]").forEach(button => button.addEventListener("click", async () => { if (!confirm("Delete this history record? This cannot be undone.")) return; try { await deleteER175LogbookEntry(button.dataset.deleteRecord); renderER175TrackerView("history"); } catch (error) { alert(error.message || "Could not delete record."); } }));
}

function renderER175MaintenanceForm(existing = null) {
    const host = document.getElementById("trackerViewPanel");
    if (!host) return;
    const record = existing || {};
    const schedule = getER175Schedule();
    const itemNames = [...new Set([...schedule.map(x => x.name), ...(record.serviceItem ? [record.serviceItem] : [])])];
    host.insertAdjacentHTML("afterbegin", `
        <form class="owner-entry-form" id="trackerRecordForm">
            <div class="owner-form-heading"><div><span class="new-owner-kicker">${existing ? "UPDATE HISTORY" : "NEW HISTORY ENTRY"}</span><h3>${existing ? "Edit record" : "Add maintenance / modification record"}</h3></div><button type="button" class="owner-form-close" id="trackerFormClose" aria-label="Close form">×</button></div>
            <div class="owner-form-grid">
                <label>Record type<select name="recordType">${["Maintenance","Repair","Replacement","Modification","Inspection","Other"].map(v => `<option ${(record.recordType || "Maintenance") === v ? "selected" : ""}>${v}</option>`).join("")}</select></label>
                <label>Date<input name="date" type="date" value="${escapeHTML(record.date || er175LocalDate())}"></label>
                <label>Odometer (km)<input name="odometer" type="number" min="0" step="1" inputmode="numeric" placeholder="e.g. 12500" value="${escapeHTML(record.odometer ?? "")}"></label>
                <label>Category<select name="category">${["Engine & Fluids","CVT & Drivetrain","Electrical & Ignition","Brakes","Suspension & Chassis","Tires & Wheels","Accessories","General","Other"].map(v => `<option ${record.category === v ? "selected" : ""}>${v}</option>`).join("")}</select></label>
                <label class="owner-form-wide">Scheduled service item (optional)<input name="serviceItem" list="trackerServiceItems" maxlength="90" placeholder="e.g. Engine oil" value="${escapeHTML(record.serviceItem || "")}"><datalist id="trackerServiceItems">${itemNames.map(v => `<option value="${escapeHTML(v)}"></option>`).join("")}</datalist></label>
                <label class="owner-form-wide">Activity / work performed<input name="activity" maxlength="120" required placeholder="e.g. Changed engine oil" value="${escapeHTML(record.activity || "")}"></label>
                <label>Parts / brand / specification<input name="parts" maxlength="180" placeholder="e.g. 10W-40, 900 mL" value="${escapeHTML(record.parts || "")}"></label>
                <label>Cost (PHP)<input name="cost" type="number" min="0" step="0.01" inputmode="decimal" placeholder="e.g. 450" value="${escapeHTML(record.cost ?? "")}"></label>
                <label class="owner-form-wide">Notes<textarea name="details" rows="3" maxlength="1200" placeholder="Observations, mechanic, reason for replacement, or setup details.">${escapeHTML(record.details || "")}</textarea></label>
            </div>
            <div class="owner-form-actions"><button type="submit" class="new-owner-action owner-primary">${existing ? "Save Changes" : "Save Record"}</button><button type="button" class="new-owner-action" id="trackerFormCancel">Cancel</button></div>
        </form>`);
    const form = document.getElementById("trackerRecordForm");
    const close = () => form.remove();
    document.getElementById("trackerFormClose").addEventListener("click", close);
    document.getElementById("trackerFormCancel").addEventListener("click", close);
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const data = new FormData(form);
        const activity = String(data.get("activity") || "").trim();
        if (!activity) return;
        const odo = String(data.get("odometer") || "").trim();
        const cost = String(data.get("cost") || "").trim();
        const saved = {
            id: existing?.id || er175MakeId(),
            date: String(data.get("date") || ""),
            odometer: odo === "" ? "" : Number(odo),
            recordType: String(data.get("recordType") || "Maintenance"),
            category: String(data.get("category") || "General"),
            serviceItem: String(data.get("serviceItem") || "").trim(),
            type: String(data.get("recordType") || "Maintenance"),
            activity,
            parts: String(data.get("parts") || "").trim(),
            cost: cost === "" ? "" : Number(cost),
            details: String(data.get("details") || "").trim(),
            createdAt: existing?.createdAt || Date.now(),
            updatedAt: Date.now()
        };
        try {
            await putER175LogbookEntry(saved);
            if (saved.odometer !== "") {
                const current = Number(getER175CurrentOdometer() || 0);
                if (saved.odometer > current) saveER175CurrentOdometer(String(saved.odometer));
            }
            window.er175TrackerView = "history";
            renderMaintenanceTracker();
        } catch (error) { alert(error.message || "Could not save record."); }
    });
}


/* Import service/maintenance/upgrade rows from the owner's CSV. Fuel rows remain in Fuel Economy. */
function er175CSVHeader(v){return String(v??"").toLowerCase().replace(/\([^)]*\)/g," ").replace(/[^a-z0-9]+/g,"");}
function er175CSVDate(v){
 const s=String(v??"").trim();if(!s)return "";
 if(/^\d{4}-\d{1,2}-\d{1,2}/.test(s)){const d=new Date(s);return Number.isNaN(d.getTime())?"":s.slice(0,10);}
 const m=s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
 if(m){const a=+m[1],b=+m[2];let y=+m[3];if(y<100)y+=y<50?2000:1900;const mo=a>12?b:a,day=a>12?a:b,d=new Date(y,mo-1,day);return d.getFullYear()===y&&d.getMonth()===mo-1&&d.getDate()===day?y+"-"+String(mo).padStart(2,"0")+"-"+String(day).padStart(2,"0"):"";}
 const d=new Date(s);return Number.isNaN(d.getTime())?"":d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function er175CSVNumber(v){const n=Number(String(v??"").replace(/[₱$€,\\s]/g,"").replace(/[^0-9.\\-]/g,""));return Number.isFinite(n)?n:0;}
function er175ClassifyService(type,notes){const s=(String(type||"")+" "+String(notes||"")).toLowerCase();if(/upgrade|modif|accessor|install|add-on/.test(s))return "Modification";if(/repair|repaired|fix|troubleshoot/.test(s))return "Repair";if(/replace|replacement|changed|new part/.test(s))return "Replacement";if(/inspect|check|diagnos/.test(s))return "Inspection";if(/other/.test(s))return "Other";return "Maintenance";}
let er175PendingServiceCSV=null;
function handleER175ServiceCSV(event){
 const file=event.target.files?.[0];event.target.value="";if(!file)return;
 if(file.size>10*1024*1024){alert("CSV file is larger than 10 MB.");return;}
 if(typeof Papa==="undefined"||typeof Papa.parse!=="function"){alert("CSV parser is unavailable. Reload the page and try again.");return;}
 Papa.parse(file,{header:true,skipEmptyLines:"greedy",dynamicTyping:false,complete:r=>{
  const headers=r.meta.fields||[],norm=headers.map(er175CSVHeader),find=a=>norm.findIndex(x=>a.includes(x));
  const map={type:find(["type","recordtype","category","servicecategory"]),date:find(["date","datetime","timestamp","servicedate","transactiondate"]),odo:find(["odo","odometer","mileage","odometerkm"]),cost:find(["totalcost","totalcostphp","cost","amount","amountpaid","total"]),notes:find(["notes","note","description","details","activity","item","servicedetails"])};
  if(map.date<0||map.cost<0||map.notes<0){alert("Required columns not detected. CSV needs Date, Total Cost, and Notes/Description.");return;}
  er175PendingServiceCSV={fileName:file.name,headers,rows:r.data||[],map};renderER175ServiceCSVPreview();
 },error:e=>alert("Could not read CSV: "+e.message)});
}
function renderER175ServiceCSVPreview(){
 const panel=document.getElementById("trackerCSVImportPanel");if(!panel||!er175PendingServiceCSV)return;
 const p=er175PendingServiceCSV,get=(row,k)=>p.map[k]>=0?String(row[p.headers[p.map[k]]]??"").trim():"";
 const rows=p.rows.map((row,index)=>{const type=get(row,"type"),notes=get(row,"notes"),fuel=/^(fuel|refuel|gasoline)$/i.test(type),service=!type||/service|maintenance|repair|replace|upgrade|modif|inspection|other/i.test(type);return {index,type,notes,date:er175CSVDate(get(row,"date")),odo:er175CSVNumber(get(row,"odo")),cost:er175CSVNumber(get(row,"cost")),fuel,service,recordType:er175ClassifyService(type,notes)};}).filter(x=>x.service&&!x.fuel&&x.notes);
 const valid=rows.filter(x=>x.date),skipped=p.rows.length-valid.length;
 panel.hidden=false;
 panel.innerHTML='<div class="tracker-csv-heading"><div><strong>Import service history</strong><small>'+escapeHTML(p.fileName)+' · '+p.rows.length+' CSV rows</small></div><button type="button" class="owner-form-close" id="trackerCSVClose" aria-label="Close import">×</button></div><p class="tracker-csv-note">Fuel rows are skipped. Notes are preserved in the imported record details. Review the suggested record type before importing.</p><div class="tracker-csv-table-wrap"><table><thead><tr><th>Date</th><th>Odometer</th><th>Expense</th><th>Record type</th><th>Notes / activity</th></tr></thead><tbody>'+valid.slice(0,30).map(x=>'<tr><td>'+escapeHTML(x.date)+'</td><td>'+(x.odo?x.odo.toLocaleString("en-PH")+" km":"—")+'</td><td>'+escapeHTML(er175Money(x.cost)||"₱0")+'</td><td><select data-service-type="'+x.index+'">'+["Maintenance","Repair","Replacement","Modification","Inspection","Other"].map(v=>'<option '+(v===x.recordType?"selected":"")+'>'+v+'</option>').join("")+'</select></td><td>'+escapeHTML(x.notes)+'</td></tr>').join("")+'</tbody></table></div><p class="tracker-csv-count">'+valid.length+' service record(s) ready · '+skipped+' row(s) skipped or missing required data. Preview limited to 30 rows.</p><div class="owner-form-actions"><button type="button" class="new-owner-action owner-primary" id="trackerCSVConfirm" '+(!valid.length?"disabled":"")+'>Import '+valid.length+' record(s)</button><button type="button" class="new-owner-action" id="trackerCSVCancel">Cancel</button></div>';
 panel.querySelector("#trackerCSVClose").addEventListener("click",closeER175ServiceCSV);panel.querySelector("#trackerCSVCancel").addEventListener("click",closeER175ServiceCSV);panel.querySelector("#trackerCSVConfirm").addEventListener("click",()=>commitER175ServiceCSV(valid));
}
async function commitER175ServiceCSV(rows){
 const panel=document.getElementById("trackerCSVImportPanel"),overrides=new Map([...panel.querySelectorAll("[data-service-type]")].map(x=>[+x.dataset.serviceType,x.value]));
 try{
  const existing=await getER175LogbookEntries(),seen=new Set(existing.map(e=>[e.date,e.odometer,e.activity,e.cost].join("|")));let imported=0,duplicates=0;
  for(const r of rows){const recordType=overrides.get(r.index)||r.recordType,activity=r.notes.slice(0,120),key=[r.date,r.odo||"",activity,r.cost].join("|");if(seen.has(key)){duplicates++;continue;}seen.add(key);
   await putER175LogbookEntry({id:er175MakeId(),date:r.date,odometer:r.odo||"",recordType,category:"General",serviceItem:"",type:recordType,activity,parts:"",cost:r.cost,details:r.notes,createdAt:Date.now()+r.index,updatedAt:Date.now()});
   if(r.odo>Number(getER175CurrentOdometer()||0))saveER175CurrentOdometer(String(r.odo));imported++;
  }
  closeER175ServiceCSV();await renderER175TrackerView("history");alert("Imported "+imported+" service record(s). "+duplicates+" duplicate(s) skipped. Fuel rows were skipped.");window.openER175OwnershipDashboard?.();
 }catch(e){alert(e.message||"Could not import service records.");}
}
function closeER175ServiceCSV(){const p=document.getElementById("trackerCSVImportPanel");if(p){p.hidden=true;p.innerHTML="";}er175PendingServiceCSV=null;}

async function exportER175MaintenanceBackup() {
    try {
        const backup = {
            app: "ER175 Support Hub", type: "maintenance-tracker-backup", version: 1,
            exportedAt: new Date().toISOString(), entries: await getER175LogbookEntries(),
            schedule: getER175Schedule(), currentOdometer: getER175CurrentOdometer()
        };
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url; link.download = "ER175_Maintenance_Backup_" + er175LocalDate() + ".json";
        document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
        alert("Backup exported. Save the JSON file somewhere safe.");
    } catch (error) { alert(error.message || "Could not export backup."); }
}
async function importER175MaintenanceBackup(event) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { alert("Backup file is too large (maximum 10 MB)."); return; }
    try {
        const backup = JSON.parse(await file.text());
        const validType = ["maintenance-tracker-backup", "ownership-logbook-backup"].includes(backup.type);
        if (!validType || !Array.isArray(backup.entries)) throw new Error("This is not a supported ER175 maintenance backup.");
        const valid = backup.entries.filter(e => e && typeof e.id === "string" && typeof e.activity === "string");
        if (valid.length !== backup.entries.length) throw new Error("Backup contains invalid records. Nothing was imported.");
        if (!confirm(`Restore ${valid.length} record(s)? Existing records will be kept; matching IDs will be updated.`)) return;
        for (const entry of valid) await putER175LogbookEntry({
            ...entry,
            date: String(entry.date || ""),
            odometer: entry.odometer === "" || entry.odometer == null ? "" : Number(entry.odometer),
            activity: String(entry.activity).slice(0, 120),
            parts: String(entry.parts || "").slice(0, 180),
            details: String(entry.details || "").slice(0, 1200)
        });
        if (Array.isArray(backup.schedule)) saveER175Schedule(backup.schedule);
        if (backup.currentOdometer != null) saveER175CurrentOdometer(String(backup.currentOdometer));
        alert(`Restore complete. ${valid.length} record(s) processed.`);
        window.er175TrackerView = "history";
        renderMaintenanceTracker();
    } catch (error) { alert(error.message || "Could not restore backup."); }
}

function renderNewOwnerChecklist() {
    const content = document.getElementById("manualContent");
    if (!content) return;
    const active = window.er175OwnerView === "tracker" ? "tracker" : "checklist";
    content.innerHTML = `
        <div class="owner-subtabs" role="tablist" aria-label="My Garage tools">
            <button type="button" class="owner-subtab ${active === "checklist" ? "active" : ""}" data-owner-view="checklist" role="tab" aria-selected="${active === "checklist"}">Inspection Checklist</button>
            <button type="button" class="owner-subtab ${active === "tracker" ? "active" : ""}" data-owner-view="tracker" role="tab" aria-selected="${active === "tracker"}">Maintenance Tracker</button>
        </div>
        <div id="newOwnerPanel" class="owner-panel"></div>`;
    content.querySelectorAll("[data-owner-view]").forEach(button => button.addEventListener("click", () => {
        window.er175OwnerView = button.dataset.ownerView;
        window.er175SetSidebarActive?.(button.dataset.ownerView);
        renderNewOwnerChecklist();
    }));
    if (active === "tracker") renderMaintenanceTracker();
    else renderNewOwnerChecklistItems();
}
