/* ER175 personal ownership and modification logbook.
   Records stay in this browser using IndexedDB. No account or personal profile is required. */
const ER175_LOGBOOK_DB = "er175-owner-logbook";
const ER175_LOGBOOK_STORE = "entries";
const ER175_LOGBOOK_VERSION = 1;
window.er175OwnerView = window.er175OwnerView || "checklist";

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
        request.onerror = () => reject(request.error || new Error("Could not open local logbook storage."));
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
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error || new Error("Could not save entry.")); };
    });
}

async function deleteER175LogbookEntry(id) {
    const db = await openER175LogbookDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(ER175_LOGBOOK_STORE, "readwrite");
        tx.objectStore(ER175_LOGBOOK_STORE).delete(id);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error || new Error("Could not delete entry.")); };
    });
}

function er175LocalDate() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function renderNewOwnerChecklist() {
    const content = document.getElementById("manualContent");
    if (!content) return;
    const active = window.er175OwnerView === "logbook" ? "logbook" : "checklist";
    content.innerHTML = `
        <div class="owner-subtabs" role="tablist" aria-label="New owner tools">
            <button type="button" class="owner-subtab ${active === "checklist" ? "active" : ""}" data-owner-view="checklist" role="tab" aria-selected="${active === "checklist"}">Inspection Checklist</button>
            <button type="button" class="owner-subtab ${active === "logbook" ? "active" : ""}" data-owner-view="logbook" role="tab" aria-selected="${active === "logbook"}">Ownership &amp; Modification Log</button>
        </div>
        <div id="newOwnerPanel" class="owner-panel"></div>
    `;
    content.querySelectorAll("[data-owner-view]").forEach(button => {
        button.addEventListener("click", () => {
            window.er175OwnerView = button.dataset.ownerView;
            renderNewOwnerChecklist();
        });
    });
    if (active === "logbook") renderOwnershipLogbook();
    else renderNewOwnerChecklistItems();
}

async function renderOwnershipLogbook() {
    const panel = document.getElementById("newOwnerPanel");
    if (!panel) return;
    const query = String(searchQuery || "").trim().toLowerCase();
    panel.innerHTML = `
        <section class="owner-log-intro">
            <div>
                <span class="new-owner-kicker">YOUR MOTORCYCLE HISTORY</span>
                <h2>Ownership &amp; Modification Log</h2>
                <p>Track maintenance, repairs, replacements, upgrades, and changes made to your ER175. Your records stay in this browser and are not shared with other riders.</p>
            </div>
            <div class="owner-log-actions">
                <button type="button" class="new-owner-action owner-primary" id="ownerAddEntry">＋ Add Entry</button>
                <button type="button" class="new-owner-action" id="ownerExport">↓ Backup</button>
                <button type="button" class="new-owner-action" id="ownerImport">↑ Restore</button>
                <input type="file" id="ownerImportFile" accept=".json,application/json" hidden>
            </div>
        </section>
        <div class="owner-log-privacy"><strong>Private by default.</strong> Entries are stored only in this browser on this device. Clearing this site’s browser data/storage (including site data, IndexedDB, or local website data), resetting/uninstalling the browser, or changing devices can delete these records. Export a backup before doing any of those things.</div>
        <div id="ownerEntryFormHost"></div>
        <div id="ownerLogResults" aria-live="polite"><div class="empty-state">Loading your logbook…</div></div>
        <p class="new-owner-footnote">Backup files contain the entries you export. Keep them somewhere safe, such as your own Google Drive or device storage. This preview stores text records only; photo attachments are not included.</p>
    `;
    document.getElementById("ownerAddEntry").addEventListener("click", () => renderER175LogEntryForm());
    document.getElementById("ownerExport").addEventListener("click", exportER175Logbook);
    document.getElementById("ownerImport").addEventListener("click", () => document.getElementById("ownerImportFile").click());
    document.getElementById("ownerImportFile").addEventListener("change", importER175Logbook);
    try {
        const all = await getER175LogbookEntries();
        const entries = all.filter(entry => !query || [entry.date, entry.odometer, entry.type, entry.category, entry.activity, entry.parts, entry.details].join(" ").toLowerCase().includes(query));
        const host = document.getElementById("ownerLogResults");
        if (!host) return;
        if (!entries.length) {
            host.innerHTML = all.length
                ? '<div class="empty-state">No logbook entries match your search.</div>'
                : '<div class="owner-log-empty"><div class="owner-log-empty-icon">＋</div><h3>Your logbook starts here</h3><p>No maintenance or modification records yet. Add your first entry to start building your ER175 history.</p><button type="button" class="new-owner-action owner-primary" id="ownerFirstEntry">＋ Add First Entry</button></div>';
            document.getElementById("ownerFirstEntry")?.addEventListener("click", () => renderER175LogEntryForm());
            return;
        }
        entries.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || (b.updatedAt || 0) - (a.updatedAt || 0));
        host.innerHTML = `
            <div class="owner-log-summary"><strong>${all.length} ${all.length === 1 ? "record" : "records"}</strong><span>Newest entries first</span></div>
            <div class="owner-log-list">${entries.map(entry => `
                <article class="owner-log-card">
                    <div class="owner-log-card-top">
                        <span class="owner-log-category">${escapeHTML(entry.category || "General")}</span>
                        <span class="owner-log-date">${escapeHTML(entry.date || "Date not set")}</span>
                    </div>
                    <h3>${escapeHTML(entry.activity || "Untitled entry")}</h3>
                    <div class="owner-log-meta">
                        ${entry.odometer !== "" && entry.odometer != null ? `<span>Odometer: ${escapeHTML(String(entry.odometer))} km</span>` : ""}
                        ${entry.type ? `<span>${escapeHTML(entry.type)}</span>` : ""}
                    </div>
                    ${entry.parts ? `<p><strong>Parts used:</strong> ${escapeHTML(entry.parts)}</p>` : ""}
                    ${entry.details ? `<p>${escapeHTML(entry.details)}</p>` : ""}
                    <div class="owner-log-card-actions">
                        <button type="button" data-edit-entry="${escapeHTML(entry.id)}">Edit</button>
                        <button type="button" data-delete-entry="${escapeHTML(entry.id)}">Delete</button>
                    </div>
                </article>`).join("")}</div>`;
        host.querySelectorAll("[data-edit-entry]").forEach(button => button.addEventListener("click", () => {
            const entry = entries.find(item => item.id === button.dataset.editEntry);
            if (entry) renderER175LogEntryForm(entry);
        }));
        host.querySelectorAll("[data-delete-entry]").forEach(button => button.addEventListener("click", async () => {
            if (!window.confirm("Delete this logbook entry? This cannot be undone.")) return;
            try { await deleteER175LogbookEntry(button.dataset.deleteEntry); renderOwnershipLogbook(); }
            catch (error) { alert(error.message || "Could not delete this entry."); }
        }));
    } catch (error) {
        document.getElementById("ownerLogResults").innerHTML = `<div class="empty-state">Could not open local logbook storage. Try a current version of Chrome, Safari, or Firefox. (${escapeHTML(error.message || "Storage unavailable")})</div>`;
    }
}

function renderER175LogEntryForm(existing = null) {
    const host = document.getElementById("ownerEntryFormHost");
    if (!host) return;
    const entry = existing || {};
    host.innerHTML = `
        <form class="owner-entry-form" id="ownerEntryForm">
            <div class="owner-form-heading"><div><span class="new-owner-kicker">${existing ? "UPDATE RECORD" : "NEW RECORD"}</span><h3>${existing ? "Edit logbook entry" : "Add logbook entry"}</h3></div><button type="button" class="owner-form-close" id="ownerFormClose" aria-label="Close form">×</button></div>
            <div class="owner-form-grid">
                <label>Date <input name="date" type="date" value="${escapeHTML(entry.date || er175LocalDate())}"></label>
                <label>Odometer (km) <input name="odometer" type="number" min="0" step="1" inputmode="numeric" placeholder="e.g. 12500" value="${escapeHTML(entry.odometer ?? "")}"></label>
                <label>Category <select name="category" required>
                    ${["Maintenance","Engine & Ignition","Electrical","CVT & Drivetrain","Brakes","Suspension","Accessories","Modifications","Other"].map(value => `<option ${entry.category === value ? "selected" : ""}>${value}</option>`).join("")}
                </select></label>
                <label>Activity type <select name="type">
                    ${["Performed","Replaced","Installed","Adjusted","Repaired","Cleaned","Inspected","Other"].map(value => `<option ${entry.type === value ? "selected" : ""}>${value}</option>`).join("")}
                </select></label>
                <label class="owner-form-wide">Activity <input name="activity" maxlength="100" required placeholder="e.g. First change oil" value="${escapeHTML(entry.activity || "")}"></label>
                <label class="owner-form-wide">Parts used <input name="parts" maxlength="180" placeholder="Brand, model, size, or leave blank" value="${escapeHTML(entry.parts || "")}"></label>
                <label class="owner-form-wide">Details / Notes <textarea name="details" rows="3" maxlength="1200" placeholder="What was done? Any observations or reason for the change?">${escapeHTML(entry.details || "")}</textarea></label>
            </div>
            <div class="owner-form-actions"><button type="submit" class="new-owner-action owner-primary">${existing ? "Save Changes" : "Save Entry"}</button><button type="button" class="new-owner-action" id="ownerFormCancel">Cancel</button></div>
        </form>`;
    const close = () => { host.innerHTML = ""; };
    document.getElementById("ownerFormClose").addEventListener("click", close);
    document.getElementById("ownerFormCancel").addEventListener("click", close);
    document.getElementById("ownerEntryForm").addEventListener("submit", async event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const activity = String(form.get("activity") || "").trim();
        if (!activity) return;
        const odometerValue = String(form.get("odometer") || "").trim();
        const record = {
            id: existing?.id || (window.crypto?.randomUUID ? crypto.randomUUID() : "entry-" + Date.now() + "-" + Math.random().toString(36).slice(2)),
            date: String(form.get("date") || ""),
            odometer: odometerValue === "" ? "" : Number(odometerValue),
            category: String(form.get("category") || "Other"),
            type: String(form.get("type") || "Performed"),
            activity,
            parts: String(form.get("parts") || "").trim(),
            details: String(form.get("details") || "").trim(),
            createdAt: existing?.createdAt || Date.now(),
            updatedAt: Date.now()
        };
        try {
            await putER175LogbookEntry(record);
            host.innerHTML = "";
            await renderOwnershipLogbook();
        } catch (error) { alert(error.message || "Could not save this entry."); }
    });
}

async function exportER175Logbook() {
    try {
        const entries = await getER175LogbookEntries();
        const backup = { app: "ER175 Support Hub", type: "ownership-logbook-backup", version: 1, exportedAt: new Date().toISOString(), entries };
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "ER175_Logbook_Backup_" + er175LocalDate() + ".json";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        alert("Backup exported. Save the JSON file somewhere safe before formatting or changing devices.");
    } catch (error) { alert(error.message || "Could not export the logbook."); }
}

async function importER175Logbook(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { alert("Backup file is too large (maximum 10 MB)."); return; }
    try {
        const backup = JSON.parse(await file.text());
        if (backup.type !== "ownership-logbook-backup" || backup.version !== 1 || !Array.isArray(backup.entries)) {
            throw new Error("This file is not a supported ER175 logbook backup.");
        }
        const valid = backup.entries.filter(entry => entry && typeof entry.id === "string" && typeof entry.activity === "string");
        if (valid.length !== backup.entries.length) throw new Error("Some records in this backup are invalid. No records were imported.");
        if (!window.confirm(`Restore ${valid.length} record(s)? Existing records will be kept; matching IDs will be updated.`)) return;
        for (const entry of valid) await putER175LogbookEntry({
            id: entry.id, date: String(entry.date || ""), odometer: entry.odometer === "" || entry.odometer == null ? "" : Number(entry.odometer),
            category: String(entry.category || "Other"), type: String(entry.type || "Performed"),
            activity: String(entry.activity).slice(0, 100), parts: String(entry.parts || "").slice(0, 180),
            details: String(entry.details || "").slice(0, 1200), createdAt: Number(entry.createdAt) || Date.now(), updatedAt: Date.now()
        });
        alert(`Restore complete. ${valid.length} record(s) processed.`);
        await renderOwnershipLogbook();
    } catch (error) { alert(error.message || "Could not restore this backup."); }
}
