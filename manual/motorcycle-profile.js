/* ER175 motorcycle profile — stored locally in this browser using localStorage. */
const ER175_PROFILE_STORAGE_KEY = "er175MotorcycleProfile:v1";

function getER175MotorcycleProfile() {
    try { return JSON.parse(localStorage.getItem(ER175_PROFILE_STORAGE_KEY) || "{}"); }
    catch (_) { return {}; }
}

function renderMotorcycleProfile() {
    const panel = document.getElementById("newOwnerPanel");
    if (!panel) return;
    const profile = getER175MotorcycleProfile();
    panel.innerHTML = `
        <section class="owner-log-intro">
            <div><span class="new-owner-kicker">MY GARAGE</span><h2>Motorcycle Profile</h2>
            <p>Keep the basic details and current condition of your ER175 in one place. This profile is private to this browser and device.</p></div>
        </section>
        <div class="owner-log-privacy"><strong>Local storage &amp; data loss:</strong> This profile is saved in this browser on this device only—not in an ER175 Hub account or cloud. Clearing this website's stored data/site data, resetting or uninstalling the browser, or using another device/browser can delete it. Regular browsing-history deletion may not remove it unless site data is also selected. Record important details elsewhere until profile backup is added.</div>
        <form class="owner-entry-form owner-profile-form" id="er175ProfileForm">
            <div class="owner-form-heading"><div><span class="new-owner-kicker">YOUR MOTORCYCLE DETAILS</span><h3>Vehicle information</h3></div></div>
            <div class="owner-form-grid">
                <label>Nickname (optional)<input name="nickname" maxlength="50" placeholder="e.g. My ER175" value="${escapeHTML(profile.nickname || "")}"></label>
                <label>Model<input name="model" maxlength="80" value="${escapeHTML(profile.model || "Motorstar Easyride 175A FI")}"></label>
                <label>Purchase date<input name="purchaseDate" type="date" value="${escapeHTML(profile.purchaseDate || "")}"></label>
                <label>Color<input name="color" maxlength="40" placeholder="e.g. Silver / Gray" value="${escapeHTML(profile.color || "")}"></label>
                <label>Current odometer (km)<input name="odometer" type="number" min="0" step="1" inputmode="numeric" placeholder="e.g. 12500" value="${escapeHTML(profile.odometer ?? "")}"></label>
                <label class="owner-form-wide">Notes / Current setup<textarea name="notes" rows="4" maxlength="1500" placeholder="Optional: tire size, CVT setup, accessories, or other notes.">${escapeHTML(profile.notes || "")}</textarea></label>
            </div>
            <div class="owner-form-actions"><button type="submit" class="new-owner-action owner-primary">Save Motorcycle Profile</button><button type="button" class="new-owner-action" id="er175ProfileClear">Clear Profile</button></div>
            <p class="new-owner-footnote" id="er175ProfileStatus" role="status">Your profile stays in this browser. Do not enter sensitive information.</p>
        </form>`;
    document.getElementById("er175ProfileForm").addEventListener("submit", event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const odometer = String(data.get("odometer") || "").trim();
        const next = {
            nickname: String(data.get("nickname") || "").trim(),
            model: String(data.get("model") || "").trim(),
            purchaseDate: String(data.get("purchaseDate") || ""),
            color: String(data.get("color") || "").trim(),
            odometer: odometer === "" ? "" : Number(odometer),
            notes: String(data.get("notes") || "").trim(),
            updatedAt: Date.now()
        };
        try {
            localStorage.setItem(ER175_PROFILE_STORAGE_KEY, JSON.stringify(next));
            document.getElementById("er175ProfileStatus").textContent = "Profile saved on this device/browser.";
        } catch (_) {
            document.getElementById("er175ProfileStatus").textContent = "Could not save. Browser storage may be unavailable or full.";
        }
    });
    document.getElementById("er175ProfileClear").addEventListener("click", () => {
        if (!window.confirm("Clear the motorcycle profile saved in this browser? This cannot be undone.")) return;
        localStorage.removeItem(ER175_PROFILE_STORAGE_KEY);
        renderMotorcycleProfile();
    });
}
