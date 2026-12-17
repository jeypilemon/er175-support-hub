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
        if (document.getElementById("er175AppShell")) return;
        if (!segmented || !chips || !search || !products || !segmented.parentNode) return false;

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
                    <button type="button" class="er175-nav-item" data-er175-nav="dashboard"><span class="er175-nav-icon">▥</span><span>Ownership Dashboard</span></button>
                </nav>
                <nav class="er175-side-nav">
                    <button type="button" class="er175-nav-item" data-er175-nav="checklist"><span class="er175-nav-icon">☑</span><span>New Owner Checklist</span></button>
                    <button type="button" class="er175-nav-item" data-er175-nav="tracker"><span class="er175-nav-icon">◷</span><span>Maintenance Tracker</span></button>
                    <button type="button" class="er175-nav-item" data-er175-nav="fuel"><span class="er175-nav-icon">⛽</span><span>Fuel Economy</span></button>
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

        // Compact mobile bottom navigation: four frequent destinations plus a More sheet.
        const mobileNav = document.createElement("nav");
        mobileNav.className = "er175-mobile-nav";
        mobileNav.setAttribute("aria-label", "Mobile navigation");
        mobileNav.innerHTML = `
            <button type="button" class="er175-mobile-nav-item" data-mobile-target="parts"><span class="er175-mobile-icon">▦</span><span>Parts</span></button>
            <button type="button" class="er175-mobile-nav-item" data-mobile-target="manual"><span class="er175-mobile-icon">▤</span><span>Manual</span></button>
            <button type="button" class="er175-mobile-nav-item" data-mobile-target="guides"><span class="er175-mobile-icon">⌁</span><span>Guides</span></button>
            <button type="button" class="er175-mobile-nav-item" data-mobile-target="diagnostics"><span class="er175-mobile-icon">⌕</span><span>Diagnostics</span></button>
            <button type="button" class="er175-mobile-nav-item" data-mobile-more aria-expanded="false"><span class="er175-mobile-icon">•••</span><span>More</span></button>
            <div class="er175-mobile-more-menu" hidden>
                <button type="button" data-mobile-target="cvt"><span>⚙</span> CVT Tuner</button>
                <button type="button" data-mobile-target="dashboard"><span>▥</span> Ownership Dashboard</button>
                <button type="button" data-mobile-target="checklist"><span>☑</span> New Owner Checklist</button>
                <button type="button" data-mobile-target="tracker"><span>◷</span> Maintenance Tracker</button>
                <button type="button" data-mobile-target="fuel"><span>⛽</span> Fuel Economy</button>
            </div>`;
        document.body.appendChild(mobileNav);

        const closeMobileMore = () => {
            const menu = mobileNav.querySelector(".er175-mobile-more-menu");
            const more = mobileNav.querySelector("[data-mobile-more]");
            menu.hidden = true;
            more.setAttribute("aria-expanded", "false");
        };
        mobileNav.addEventListener("click", event => {
            const moreButton = event.target.closest("[data-mobile-more]");
            if (moreButton) {
                const menu = mobileNav.querySelector(".er175-mobile-more-menu");
                const opening = menu.hidden;
                menu.hidden = !opening;
                moreButton.setAttribute("aria-expanded", String(opening));
                return;
            }
            const targetButton = event.target.closest("[data-mobile-target]");
            if (!targetButton) return;
            const target = targetButton.dataset.mobileTarget;
            const desktopButton = shell.querySelector('[data-er175-nav="' + target + '"]');
            if (desktopButton) desktopButton.click();
            closeMobileMore();
        });
        document.addEventListener("click", event => {
            if (!mobileNav.contains(event.target)) closeMobileMore();
        });

        const titles = {
            parts: "Parts Finder", manual: "Owner's Manual", guides: "DIY Guides",
            diagnostics: "Diagnostics", cvt: "CVT Tuner",
            checklist: "New Owner Checklist", tracker: "Maintenance Tracker", fuel: "Fuel Economy Tracker", dashboard: "Ownership Dashboard"
        };

        const setActive = key => {
            shell.classList.toggle("er175-owner-mode", ["checklist", "tracker", "fuel", "dashboard"].includes(key));
            shell.classList.toggle("er175-dashboard-mode", key === "dashboard");
            shell.classList.toggle("er175-fuel-mode", key === "fuel");
            mobileNav.querySelectorAll("[data-mobile-target]").forEach(button => button.classList.toggle("active", button.dataset.mobileTarget === key));
            const moreActive = ["cvt", "dashboard", "checklist", "tracker", "fuel"].includes(key);
            mobileNav.querySelector("[data-mobile-more]").classList.toggle("active", moreActive);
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
                if (key === "checklist") return goToOwnerTool("checklist");
                if (key === "tracker") return goToOwnerTool("tracker");
                if (key === "fuel") { if (typeof window.openER175FuelTracker === "function") window.openER175FuelTracker(); return; }
                if (key === "dashboard") { if (typeof window.openER175OwnershipDashboard === "function") window.openER175OwnershipDashboard(); return; }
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
                shell.classList.toggle("er175-parts-mode", tab === "aftermarket" || tab === "oem");

                // In Parts Finder, put search first so users can search before browsing categories.
                // Preserve the existing order in the other sections.
                const searchBox = workspace.querySelector(".search-box");
                const categoryChips = workspace.querySelector(".chips-wrapper");
                if (searchBox && categoryChips) {
                    if (tab === "aftermarket" || tab === "oem") {
                        workspace.insertBefore(searchBox, categoryChips);
                    } else {
                        workspace.insertBefore(categoryChips, searchBox);
                    }
                }
                return result;
            };
        }

        setActive("manual");
        document.documentElement.dataset.er175Sidebar = "ready";
        return true;
    };

    // Retry after DOM readiness and window load if page elements are not ready.
    const initialize = () => {
        try {
            if (start() === false) window.setTimeout(initialize, 150);
        } catch (error) {
            console.error("[ER175 Hub] Sidebar initialization failed:", error);
            document.documentElement.dataset.er175Sidebar = "error";
        }
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
    else initialize();
    window.addEventListener("load", initialize, { once: true });
})();
