/* ER175 Hub responsive SaaS-style navigation shell.
   Existing feature modules and data flows remain intact; this only reorganizes the UI. */
(() => {
    const start = () => {
        const segmented = document.querySelector(".segmented");
        const chips = document.querySelector(".chips-wrapper");
        const search = document.querySelector(".search-box");
        const reset = document.querySelector(".reset-container");
        const popular = document.getElementById("mostSearchedSection");
        const products = document.getElementById("products");
        if (!segmented || !chips || !search || !reset || !products || document.getElementById("er175AppShell")) return;

        const shell = document.createElement("div");
        shell.id = "er175AppShell";
        shell.className = "er175-app-shell";
        shell.innerHTML = `
            <aside class="er175-sidebar" aria-label="Main navigation">
                <div class="er175-sidebar-brand">
                    <img src="assets/images/logo/192x192.png" alt="" width="38" height="38">
                    <div><strong>ER175 HUB</strong><span>OWNER WORKSPACE</span></div>
                </div>
                <div class="er175-nav-label">REFERENCE</div>
                <nav class="er175-side-nav">
                    <button type="button" class="er175-nav-item" data-er175-nav="parts"><span class="er175-nav-icon">▦</span><span>Parts Finder</span></button>
                    <button type="button" class="er175-nav-item" data-er175-nav="manual"><span class="er175-nav-icon">▤</span><span>Owner's Manual</span></button>
                    <button type="button" class="er175-nav-item" data-er175-nav="guides"><span class="er175-nav-icon">⌁</span><span>DIY Guides</span></button>
                    <button type="button" class="er175-nav-item" data-er175-nav="diagnostics"><span class="er175-nav-icon">⌕</span><span>Diagnostics</span></button>
                    <button type="button" class="er175-nav-item" data-er175-nav="cvt"><span class="er175-nav-icon">⚙</span><span>CVT Tuner</span></button>
                </nav>
                <div class="er175-nav-label er175-garage-label">MY GARAGE</div>
                <nav class="er175-side-nav">
                    <button type="button" class="er175-nav-item" data-er175-nav="profile"><span class="er175-nav-icon">▣</span><span>Motorcycle Profile</span></button>
                    <button type="button" class="er175-nav-item" data-er175-nav="checklist"><span class="er175-nav-icon">☑</span><span>New Owner Checklist</span></button>
                    <button type="button" class="er175-nav-item" data-er175-nav="tracker" disabled aria-disabled="true"><span class="er175-nav-icon">◷</span><span>Maintenance Tracker</span><small>SOON</small></button>
                    <button type="button" class="er175-nav-item" data-er175-nav="logbook"><span class="er175-nav-icon">▣</span><span>Ownership Logbook</span></button>
                </nav>
                <div class="er175-sidebar-footer"><span class="er175-sidebar-status"></span> Personal data stays on this device</div>
            </aside>
            <main class="er175-workspace" id="er175Workspace">
                <div class="er175-workspace-heading">
                    <div><span class="er175-workspace-kicker">MOTORSTAR EASYRIDE 175A FI</span><h1 id="er175WorkspaceTitle">Owner's Manual</h1></div>
                    <span class="er175-workspace-badge">COMMUNITY RESOURCE</span>
                </div>
            </main>`;
        segmented.parentNode.insertBefore(shell, segmented);
        const workspace = shell.querySelector("#er175Workspace");
        [segmented, chips, search, reset, popular, products].filter(Boolean).forEach(node => workspace.appendChild(node));
        document.body.classList.add("er175-sidebar-ready");

        const titles = {
            parts: "Parts Finder", manual: "Owner's Manual", guides: "DIY Guides",
            diagnostics: "Diagnostics", cvt: "CVT Tuner",
            profile: "Motorcycle Profile", checklist: "New Owner Checklist", logbook: "Ownership & Modification Log"
        };

        const setActive = key => {
            shell.classList.toggle("er175-owner-mode", ["profile", "checklist", "logbook"].includes(key));
            shell.querySelectorAll("[data-er175-nav]").forEach(button => {
                const active = button.dataset.er175Nav === key;
                button.classList.toggle("active", active);
                if (active) button.setAttribute("aria-current", "page");
                else button.removeAttribute("aria-current");
            });
            const title = shell.querySelector("#er175WorkspaceTitle");
            if (title && titles[key]) title.textContent = titles[key];
        };

        window.er175SetSidebarActive = setActive;

        const goToOwnerTool = view => {
            if (typeof switchTab === "function") switchTab("manual");
            if (typeof openManualSection === "function") openManualSection("new-owner-checklist");
            window.er175OwnerView = view;
            if (typeof renderNewOwnerChecklist === "function") renderNewOwnerChecklist();
            setActive(view);
        };

        shell.querySelectorAll("[data-er175-nav]").forEach(button => {
            button.addEventListener("click", () => {
                const key = button.dataset.er175Nav;
                if (button.disabled) return;
                if (key === "profile") return goToOwnerTool("profile");
                if (key === "checklist") return goToOwnerTool("checklist");
                if (key === "logbook") return goToOwnerTool("logbook");
                const tabs = { parts: "aftermarket", manual: "manual", guides: "troubleshoot", diagnostics: "diagnostics", cvt: "cvt" };
                if (tabs[key] && typeof switchTab === "function") {
                    window.er175OwnerView = "checklist";
                    switchTab(tabs[key]);
                    setActive(key);
                }
            });
        });

        // Keep the sidebar state aligned when existing category chips or controls are used.
        const originalOpenManualSection = window.openManualSection;
        if (typeof originalOpenManualSection === "function") {
            window.openManualSection = function(section) {
                const result = originalOpenManualSection.apply(this, arguments);
                if (section === "new-owner-checklist") {
                    setActive(window.er175OwnerView || "checklist");
                } else {
                    setActive("manual");
                }
                return result;
            };
        }
        const originalSwitchTab = window.switchTab;
        if (typeof originalSwitchTab === "function") {
            window.switchTab = function(tab) {
                const result = originalSwitchTab.apply(this, arguments);
                const key = ({ aftermarket: "parts", oem: "parts", manual: "manual", troubleshoot: "guides", diagnostics: "diagnostics", cvt: "cvt" })[tab];
                if (key) setActive(key);
                return result;
            };
        }

        setActive("manual");
    };

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
    else start();
})();
