let selectedComponentID = null;
let activeComponentCategory = "All";
let activeComponentSide = "Left";
let componentSearch = "";

const COMPONENT_GROUPS = [
    { key: "engine", label: "Engine & Maintenance", className: "engine" },
    { key: "electrical", label: "Electrical & Controls", className: "electrical" },
    { key: "safety", label: "Safety & Braking", className: "safety" },
    { key: "utility", label: "Body & Utility", className: "utility" }
];

function getComponentGroup(item) {
    const text = ((item["Component"] || "") + " " + (item["Category"] || "") + " " + (item["Location"] || "")).toLowerCase();
    if (/engine|oil|gear|air cleaner|air filter|fan cover|crankcase|fuel|o2 sensor|oxygen|exhaust|drain plug/.test(text)) return COMPONENT_GROUPS[0];
    if (/electrical|battery|fuse|obd|sensor|speedometer|switch|usb|ignition|horn|headlight|signal|light|starter|wiring|meter/.test(text)) return COMPONENT_GROUPS[1];
    if (/brake|caliper|disc|suspension|shock|tire|tyre|wheel|mirror|reflector/.test(text)) return COMPONENT_GROUPS[2];
    return COMPONENT_GROUPS[3];
}

function escapeComponentHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
}

function getComponentNumber(item, index) {
    const id = String(item.ID || "").trim();
    return /^\d+$/.test(id) ? id.padStart(2, "0") : String(index + 1).padStart(2, "0");
}

function renderManualComponents() {
    const content = document.getElementById("manualContent");
    if (!content) return;

    if (!Array.isArray(manualComponents) || manualComponents.length === 0) {
        content.innerHTML = '<div class="empty-state">Component data is loading...</div>';
        return;
    }

    content.innerHTML = `
        <div class="component-guide component-guide-redesign">
            <div class="component-toolbar component-toolbar-redesign">
                <div class="component-side-switch" aria-label="Choose motorcycle side">
                    <button type="button" class="${activeComponentSide === "Left" ? "active" : ""}" onclick="changeComponentSide('Left')">Left</button>
                    <button type="button" class="${activeComponentSide === "Right" ? "active" : ""}" onclick="changeComponentSide('Right')">Right</button>
                </div>
                <label class="component-guide-search">
                    <span class="sr-only">Search components</span>
                    <input type="search" value="${escapeComponentHTML(componentSearch)}" placeholder="Find a component..." oninput="searchComponent(this.value)">
                    <span aria-hidden="true">⌕</span>
                </label>
            </div>

            <div class="component-category-legend" aria-label="Component category filters">
                <button type="button" class="component-legend-chip ${activeComponentCategory === "All" ? "active" : ""}" onclick="filterComponentCategory('All')">
                    <span class="component-legend-dot all"></span>All components
                </button>
                ${COMPONENT_GROUPS.map(group => `
                    <button type="button" class="component-legend-chip ${activeComponentCategory === group.key ? "active" : ""}" onclick="filterComponentCategory('${group.key}')">
                        <span class="component-legend-dot ${group.className}"></span>${group.label}
                    </button>
                `).join("")}
            </div>

            <div class="component-bike-area">
                <div class="bike-image-wrapper">
                    <img id="componentBikeImage" src="assets/images/er175-sideview-${activeComponentSide.toLowerCase()}.png" class="bike-image" alt="Motorstar ER175 ${activeComponentSide.toLowerCase()} side component reference">
                    <div id="componentMarkers"></div>
                </div>
            </div>

            <section class="component-index" aria-labelledby="componentIndexTitle">
                <div class="component-index-heading">
                    <div>
                        <h3 id="componentIndexTitle">Component index</h3>
                        <p>Choose a component to view its function, location and notes.</p>
                    </div>
                    <span id="componentIndexCount" class="component-index-count"></span>
                </div>
                <div id="componentIndexList" class="component-index-list"></div>
            </section>
        </div>
    `;

    renderComponentMarkers();
}

function renderComponentMarkers() {
    const container = document.getElementById("componentMarkers");
    const list = document.getElementById("componentIndexList");
    if (!container || !list) return;

    const data = manualComponents.filter(item => {
        const sideMatch = (item["Image Side"] || "").toLowerCase() === activeComponentSide.toLowerCase();
        const groupMatch = activeComponentCategory === "All" || getComponentGroup(item).key === activeComponentCategory;
        const searchText = [item["Component"], item["Category"], item["Location"], item["Function"]].join(" ").toLowerCase();
        const searchMatch = searchText.includes(componentSearch.toLowerCase().trim());
        return sideMatch && groupMatch && searchMatch;
    });

    const indexed = data.map((item, index) => ({
        item,
        number: getComponentNumber(item, manualComponents.indexOf(item)),
        group: getComponentGroup(item)
    }));

    container.innerHTML = indexed.map(({ item, number, group }) => `
        <button type="button"
            class="component-marker marker-${group.className} ${selectedComponentID == item.ID ? "active" : ""}"
            style="left:${Number(item["X Position"])}%;top:${Number(item["Y Position"])}%;"
            onclick="selectComponent('${escapeComponentHTML(item.ID)}')"
            title="${escapeComponentHTML(item["Component"])}"
            aria-label="Open component ${number}: ${escapeComponentHTML(item["Component"])}">
            <span>${number}</span>
        </button>
    `).join("");

    list.innerHTML = indexed.length ? indexed.map(({ item, number, group }) => `
        <button type="button" class="component-index-item ${selectedComponentID == item.ID ? "selected" : ""}" onclick="selectComponent('${escapeComponentHTML(item.ID)}')">
            <span class="component-index-number marker-${group.className}">${number}</span>
            <span class="component-index-name">${escapeComponentHTML(item["Component"])}</span>
            <span class="component-index-arrow" aria-hidden="true">›</span>
        </button>
    `).join("") : '<p class="component-index-empty">No components match your search or selected category.</p>';

    const count = document.getElementById("componentIndexCount");
    if (count) count.textContent = `${indexed.length} shown`;
}

function selectComponent(id) {
    selectedComponentID = id;
    const item = manualComponents.find(x => x.ID == id);
    if (!item) return;
    openComponentDetailModal(item);
    renderComponentMarkers();
}

function openComponentDetailModal(item) {
    const modal = document.getElementById("componentDetailModal");
    if (!modal || !item) return;
    const image = document.getElementById("componentDetailImage");
    const download = document.getElementById("componentDetailDownload");
    document.getElementById("componentDetailTitle").textContent = item["Component"] || "";
    document.getElementById("componentDetailCategory").textContent = item["Category"] || "";
    document.getElementById("componentDetailLocation").textContent = item["Location"] || "Not specified";
    document.getElementById("componentDetailFunction").textContent = item["Function"] || "Function details not yet provided.";
    document.getElementById("componentDetailNotes").textContent = item["Access / Notes"] || "No additional access notes.";

    const imageUrl = typeof getSafeHttpUrl === "function"
        ? getSafeHttpUrl(item["Component Image"])
        : (item["Component Image"] || "").trim();

    if (imageUrl) {
        image.src = imageUrl;
        image.alt = (item["Component"] || "Component") + " location reference";
        image.hidden = false;
        download.href = imageUrl;
        download.hidden = false;
    } else {
        image.removeAttribute("src");
        image.hidden = true;
        download.removeAttribute("href");
        download.hidden = true;
    }

    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("component-detail-open");
    const closeButton = modal.querySelector(".component-detail-close");
    if (closeButton) closeButton.focus();
}

function closeComponentDetailModal() {
    const modal = document.getElementById("componentDetailModal");
    if (!modal) return;
    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("component-detail-open");
    const image = document.getElementById("componentDetailImage");
    if (image) image.removeAttribute("src");
}

(function initComponentDetailModal() {
    if (window.__er175ComponentDetailModalReady) return;
    window.__er175ComponentDetailModalReady = true;
    document.addEventListener("click", event => {
        const modal = document.getElementById("componentDetailModal");
        if (modal && event.target === modal) closeComponentDetailModal();
    });
    document.addEventListener("keydown", event => {
        const modal = document.getElementById("componentDetailModal");
        if (event.key === "Escape" && modal && modal.classList.contains("show")) closeComponentDetailModal();
    });
})();

function filterComponentCategory(category) {
    activeComponentCategory = category;
    renderManualComponents();
}

function changeComponentSide(side) {
    activeComponentSide = side;
    renderManualComponents();
}

function searchComponent(value) {
    componentSearch = value;
    renderComponentMarkers();
}

let currentTroubleshootIndex = 0;


function openTroubleshootModal(index){

    currentTroubleshootIndex = index;

    const item =
    troubleshootData[index];


    document.getElementById(
        "componentViewerTitle"
    ).innerHTML =
    item["Known Issue"];


    document.getElementById(
        "componentViewerLocation"
    ).innerHTML =
    "Troubleshooting";


    document.getElementById(
        "componentViewerNotes"
    ).innerHTML =
    linkifySolution(
        item["Possible Solution"]
    );


    document
    .getElementById("componentModal")
    .classList.add("show");

}

function nextTroubleshoot(){


    currentTroubleshootIndex++;


    if(currentTroubleshootIndex >= troubleshootData.length){

        currentTroubleshootIndex = 0;

    }


    openTroubleshootModal(
        currentTroubleshootIndex
    );

}




function previousTroubleshoot(){


    currentTroubleshootIndex--;


    if(currentTroubleshootIndex < 0){

        currentTroubleshootIndex =
        troubleshootData.length - 1;

    }


    openTroubleshootModal(
        currentTroubleshootIndex
    );


}