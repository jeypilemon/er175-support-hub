function getSectionTagClass(section) {
    const key = String(section || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return ({ specs:"tag-specs", specifications:"tag-specs", components:"tag-components", dashboard:"tag-dashboard", maintenance:"tag-maintenance", wiring:"tag-wiring", precautions:"tag-precautions", mistakes:"tag-mistakes" })[key] || "tag-neutral";
}

function openManualSection(section){

    window.trackER175Event?.("manual_section_view", { section: String(section || "unknown") });
    currentManualSection = section;
    currentCategory = section;

    searchQuery = "";

    const search = document.getElementById("search");

    if(search){
        search.value = "";
    }

    updateSearchPlaceholder();

    renderManualChips();

    const content = document.getElementById("manualContent");

    if(!content) return;

    // VERY IMPORTANT
    content.innerHTML = "";

    switch(section){

        case "specs":
            renderManualSpecs();
            break;

        case "components":
            renderManualComponents();
            break;

        case "dashboard":
            renderDashboard();
            break;

        case "maintenance":
            renderMaintenance();
            break;

        case "wiring":
            renderWiring();
            break;

        case "precautions":
            renderPrecautions();
            break;

        case "mistakes":
            renderMistakes();
            break;

        case "new-owner-checklist":
            renderNewOwnerChecklist();
            break;

    }

}

function getPartsCategories() {
    const rows = currentTab === "oem" ? oemParts : aftermarketParts;
    return [...new Set((Array.isArray(rows) ? rows : [])
        .map(part => String(part["Parts Category"] || "").trim())
        .filter(Boolean))]
        .sort((a, b) => a.localeCompare(b));
}

function getPartsCategoryCounts() {
    const rows = currentTab === "oem" ? oemParts : aftermarketParts;
    return (Array.isArray(rows) ? rows : []).reduce((counts, part) => {
        const category = String(part["Parts Category"] || "").trim();
        if (category) counts[category] = (counts[category] || 0) + 1;
        return counts;
    }, {});
}

function ensureCategoryPicker() {
    if (document.getElementById("er175CategoryPicker")) return;
    const picker = document.createElement("div");
    picker.id = "er175CategoryPicker";
    picker.className = "er175-category-picker";
    picker.hidden = true;
    picker.innerHTML = `
        <button class="er175-category-backdrop" type="button" aria-label="Close categories" onclick="closeER175CategoryPicker()"></button>
        <section class="er175-category-sheet" role="dialog" aria-modal="true" aria-labelledby="er175CategoryTitle">
            <div class="er175-category-grabber"></div>
            <header class="er175-category-header">
                <div><span>PARTS FINDER</span><h2 id="er175CategoryTitle">Browse categories</h2></div>
                <button type="button" class="er175-category-close" aria-label="Close" onclick="closeER175CategoryPicker()">×</button>
            </header>
            <label class="er175-category-search"><span aria-hidden="true">⌕</span><input id="er175CategorySearch" type="search" placeholder="Search categories..." autocomplete="off"></label>
            <div id="er175CategoryGrid" class="er175-category-grid"></div>
            <footer class="er175-category-footer"><span id="er175CategoryCount"></span><button type="button" onclick="closeER175CategoryPicker()">Done</button></footer>
        </section>`;
    document.body.appendChild(picker);
    picker.querySelector("#er175CategorySearch").addEventListener("input", renderER175CategoryPicker);
    picker.addEventListener("keydown", event => {
        if (event.key === "Escape") closeER175CategoryPicker();
    });
}

function renderER175CategoryPicker() {
    const picker = document.getElementById("er175CategoryPicker");
    const grid = document.getElementById("er175CategoryGrid");
    const input = document.getElementById("er175CategorySearch");
    if (!picker || !grid) return;
    const query = normalizeText(input?.value || "");
    const categories = getPartsCategories();
    const counts = getPartsCategoryCounts();
    const all = ["All", ...categories].filter(category => !query || normalizeText(category).includes(query));
    grid.innerHTML = all.length ? all.map(category => `
        <button type="button" class="er175-category-option ${category === currentCategory ? "active" : ""}" data-category-choice="${escapeHTML(category)}" onclick="selectER175Category(this.dataset.categoryChoice)">
            <span>${escapeHTML(category === "All" ? "All Parts" : category)}</span>
            <small>${category === "All" ? Object.values(counts).reduce((sum, count) => sum + count, 0) : counts[category] || 0}</small>
        </button>`).join("") : '<p class="er175-category-empty">No matching categories.</p>';
    const count = document.getElementById("er175CategoryCount");
    if (count) count.textContent = `${categories.length} categories available`;
}

function openER175CategoryPicker() {
    ensureCategoryPicker();
    const picker = document.getElementById("er175CategoryPicker");
    picker.hidden = false;
    document.body.classList.add("er175-category-picker-open");
    const input = document.getElementById("er175CategorySearch");
    if (input) { input.value = ""; renderER175CategoryPicker(); window.setTimeout(() => input.focus(), 80); }
}

function closeER175CategoryPicker() {
    const picker = document.getElementById("er175CategoryPicker");
    if (picker) picker.hidden = true;
    document.body.classList.remove("er175-category-picker-open");
}

function selectER175Category(category) {
    setCategory(category);
    closeER175CategoryPicker();
}

window.openER175CategoryPicker = openER175CategoryPicker;
window.closeER175CategoryPicker = closeER175CategoryPicker;
window.selectER175Category = selectER175Category;

function renderChips() {
    const chips = document.getElementById("chips");
    if (!chips) return;

    let cats = [];
    if (currentTab === "aftermarket" || currentTab === "oem") {
        cats = getPartsCategories();
        const isMobile = window.matchMedia("(max-width: 900px)").matches;

        if (isMobile) {
            const visible = cats.slice(0, 4);
            const selectedIsHidden = currentCategory !== "All" && !visible.includes(currentCategory);
            const activeCategory = selectedIsHidden ? [currentCategory] : [];
            const shown = ["All", ...activeCategory, ...visible.filter(category => !activeCategory.includes(category))];
            chips.innerHTML = shown.map(category => `
                <button class="${category === currentCategory ? "active" : ""}" onclick="setCategory('${escapeHTML(category).replace(/'/g, "&#39;")}')">${escapeHTML(category)}</button>
            `).join("") + `
                <button type="button" class="er175-category-more" onclick="openER175CategoryPicker()" aria-haspopup="dialog">
                    More <span aria-hidden="true">⌄</span>
                </button>`;
            chips.dataset.categoryMode = "mobile";
        } else {
            const allCategories = ["All", ...cats];
            chips.innerHTML = allCategories.map(category => `
                <button class="${category === currentCategory ? "active" : ""}" onclick="setCategory('${escapeHTML(category).replace(/'/g, "&#39;")}')">${escapeHTML(category)}</button>
            `).join("");
            chips.dataset.categoryMode = "desktop";
        }
    } else {
        if (currentTab === "troubleshoot") cats = troubleshootData.flatMap(p => (p["Tags"] || "").split(","));
        cats = [...new Set(cats.filter(Boolean).map(category => String(category).trim()))].sort((a,b) => a.localeCompare(b));
        cats.unshift("All");
        chips.innerHTML = cats.map(category => `
            <button class="${category === currentCategory ? "active" : ""}" onclick="setCategory('${escapeHTML(category).replace(/'/g, "&#39;")}')">${escapeHTML(category)}</button>
        `).join("");
        delete chips.dataset.categoryMode;
    }
    updateChipArrow();
}
function renderTroubleshootTabs(){

    container.innerHTML = `
<div id="troubleshootContent"></div>
`;

    if(currentTroubleshootSection==="common"){

        renderChips();

    }

}

function renderManualChips(){

const chips =
document.getElementById("chips");


const sections = [
    ["specs","Specifications"],
    ["components","ER Component Guide"],
    ["dashboard","Digital Panel"],
    ["maintenance","Maintenance Schedule"],
    ["wiring","Wiring"],
    ["precautions","Precautions"],
    ["mistakes","Mistakes"],
    ["new-owner-checklist","New Owner Checklist"]
];


chips.innerHTML = sections.map(item=>`

<button 
class="section-chip ${getSectionTagClass(item[0])} ${currentCategory === item[0] ? "active" : ""}"
onclick="openManualSection('${item[0]}')">

${item[1]}

</button>

`).join("");


updateChipArrow();

}

function updateChipArrow(){

    const chips = document.getElementById("chips");
    const arrow = document.querySelector(".chips-next");

    if(!chips || !arrow) return;


    if(chips.scrollWidth > chips.clientWidth){

        arrow.style.display="flex";

    }else{

        arrow.style.display="none";

    }

}

function hintChipScroll(){

    const chips = document.getElementById("chips");
    if(!chips || window.__er175ChipPeekShown) return;
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if(chips.scrollWidth <= chips.clientWidth + 4) return;

    // Let the welcome explainer and its video finish before showing the hint.
    const waitForIntroToClose = () => {
        const explainerOpen = document.getElementById("explainerModal")?.classList.contains("is-open");
        const videoOpen = document.getElementById("linkModal")?.classList.contains("show");
        if(explainerOpen || videoOpen){
            window.setTimeout(waitForIntroToClose, 350);
            return;
        }
        window.setTimeout(startPeek, 750);
    };

    const startPeek = () => {
        if(window.__er175ChipPeekShown || !document.getElementById("chips")) return;
        const row = document.getElementById("chips");
        if(!row || row.scrollWidth <= row.clientWidth + 4) return;

        window.__er175ChipPeekShown = true;
        let interrupted = false;
        let restoreTimer;

        const cancelHint = () => {
            interrupted = true;
            clearTimeout(restoreTimer);
            row.removeEventListener("pointerdown", cancelHint);
            row.removeEventListener("touchstart", cancelHint);
            row.removeEventListener("wheel", cancelHint);
            row.removeEventListener("keydown", cancelHint);
        };

        row.addEventListener("pointerdown", cancelHint, { once: true });
        row.addEventListener("touchstart", cancelHint, { once: true, passive: true });
        row.addEventListener("wheel", cancelHint, { once: true, passive: true });
        row.addEventListener("keydown", cancelHint, { once: true });

        // Peek, hold the offset long enough to notice, then return.
        row.scrollTo({ left: Math.min(30, row.scrollWidth - row.clientWidth), behavior: "smooth" });
        restoreTimer = window.setTimeout(() => {
            if(!interrupted) row.scrollTo({ left: 0, behavior: "smooth" });
            row.removeEventListener("pointerdown", cancelHint);
            row.removeEventListener("touchstart", cancelHint);
            row.removeEventListener("wheel", cancelHint);
            row.removeEventListener("keydown", cancelHint);
        }, 4550);
    };

    waitForIntroToClose();
}

function scrollChips(){

const chips = document.getElementById("chips");

if(!chips) return;


chips.scrollBy({

left:250,

behavior:"smooth"

});

}

