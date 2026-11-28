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

// Explicit mapping keeps marker colors predictable. Add future component names here.
const COMPONENT_GROUP_MAP = {
    "rear view mirror":"safety", "headlight":"electrical",
    "battery / fusebox / obd port":"electrical", "oil drain plug":"engine",
    "rear taillight":"electrical", "air cleaner":"engine", "side stand":"utility",
    "speedometer / meter panel":"electrical",
    "main switch / fuel and seat lock open button":"electrical",
    "front turn signal":"electrical", "rear turn signal":"electrical",
    "rear carrier":"utility", "exhaust pipe":"engine", "oxygen sensor":"engine",
    "air-cooling fan cover":"engine", "front brake system":"safety",
    "rear brake system":"safety", "front suspension":"safety",
    "rear suspension":"safety", "engine / crankcase cover":"engine",
    "engine oil fillling hole":"engine", "engine oil filling hole":"engine",
    "engine gear oil fill and drain bolt":"engine", "foot peg":"utility",
    "underseat storage 20 liters storage":"utility", "underseat storage":"utility",
    "speedometer sensor":"electrical",
    "left handle switches ( passing light button, hi-low beam button, horn button, signal light button)":"electrical",
    "usb charging port (usb a socket and usb c socket)":"electrical",
    "right handle switches (kill engine switch button, drl and headlight on/off button, electric start button)":"electrical",
    "foot board":"utility"
};

function getComponentGroup(item) {
    const key = String(item["Component"] || "").trim().toLowerCase();
    const groupKey = COMPONENT_GROUP_MAP[key] || "utility";
    return COMPONENT_GROUPS.find(group => group.key === groupKey) || COMPONENT_GROUPS[3];
}
function escapeComponentHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({
        "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[c]));
}
function getComponentNumber(item, index) {
    const id = String(item.ID || "").trim();
    return /^\d+$/.test(id) ? id.padStart(2, "0") : String(index + 1).padStart(2, "0");
}
function componentSearchText(item) {
    // Search only component names to avoid ambiguous matches in unrelated details.
    return String(item["Component"] || "").toLowerCase();
}

function renderManualComponents() {
    const content = document.getElementById("manualContent");
    if (!content) return;
    if (!Array.isArray(manualComponents) || !manualComponents.length) {
        content.innerHTML = '<div class="empty-state">Component data is loading...</div>';
        return;
    }
    content.innerHTML = `
      <div class="component-guide component-guide-redesign">
        <div class="component-toolbar component-toolbar-redesign">
          <label class="component-guide-search">
            <span class="sr-only">Search components</span>
            <input id="componentSearchInput" type="search" value="${escapeComponentHTML(componentSearch)}" placeholder="Find a component..." oninput="searchComponent(this.value)">
            <span aria-hidden="true">⌕</span>
          </label>
        </div>
        <div class="component-category-legend" aria-label="Component category filters">
          <button type="button" class="component-legend-chip ${activeComponentCategory==="All"?"active":""}" onclick="filterComponentCategory('All')"><span class="component-legend-dot all"></span>All components</button>
          ${COMPONENT_GROUPS.map(g=>`<button type="button" class="component-legend-chip ${activeComponentCategory===g.key?"active":""}" onclick="filterComponentCategory('${g.key}')"><span class="component-legend-dot ${g.className}"></span>${g.label}</button>`).join("")}
        </div>
        <section class="component-index" aria-labelledby="componentIndexTitle">
          <div class="component-index-heading">
            <div><h3 id="componentIndexTitle">Component index</h3><p>Search by name, then select a component to open its details.</p></div>
            <span id="componentIndexCount" class="component-index-count"></span>
          </div>
          <div id="componentIndexList" class="component-index-groups"></div>
        </section>
        <div class="component-bike-area">
          <div class="bike-image-wrapper">
            <img id="componentBikeImage" src="assets/images/er175-sideview-${activeComponentSide.toLowerCase()}.png" class="bike-image" alt="Motorstar ER175 ${activeComponentSide.toLowerCase()} side component reference">
            <div id="componentMarkers"></div>
          </div>
          <div class="component-side-switch component-side-switch-below" aria-label="Choose motorcycle side">
            <button type="button" class="${activeComponentSide==="Left"?"active":""}" onclick="changeComponentSide('Left')">Left side</button>
            <button type="button" class="${activeComponentSide==="Right"?"active":""}" onclick="changeComponentSide('Right')">Right side</button>
          </div>
        </div>
      </div>`;
    renderComponentMarkers();
}

function getVisibleComponents() {
    // The index is global: include matching components from both motorcycle sides.
    return manualComponents.filter(item =>
        (activeComponentCategory==="All" || getComponentGroup(item).key===activeComponentCategory) &&
        (!componentSearch.trim() || componentSearchText(item).includes(componentSearch.trim().toLowerCase()))
    );
}
function renderComponentMarkers() {
    const markers=document.getElementById("componentMarkers");
    const list=document.getElementById("componentIndexList");
    if(!markers||!list)return;
    const indexed=getVisibleComponents().map(item=>({item,number:getComponentNumber(item,manualComponents.indexOf(item)),group:getComponentGroup(item)}));
    const sideMarkers=indexed.filter(({item})=>String(item["Image Side"]||"").toLowerCase()===activeComponentSide.toLowerCase());
    markers.innerHTML=sideMarkers.map(({item,number,group})=>`
      <button type="button" class="component-marker marker-${group.className} ${selectedComponentID==item.ID?"active":""}"
        style="left:${Number(item["X Position"])}%;top:${Number(item["Y Position"])}%;"
        data-component-id="${escapeComponentHTML(item.ID)}" title="${escapeComponentHTML(item["Component"])}"
        aria-label="Open component ${number}: ${escapeComponentHTML(item["Component"])}"><span>${number}</span></button>`).join("");
    list.innerHTML=COMPONENT_GROUPS.map(group=>{
      const entries=indexed.filter(x=>x.group.key===group.key);
      if(!entries.length)return "";
      const open=activeComponentCategory===group.key || (activeComponentCategory==="All" && !!componentSearch.trim());
      return `<details class="component-index-group" ${open?"open":""}>
        <summary><span class="component-group-title"><span class="component-legend-dot ${group.className}"></span>${group.label}</span><span class="component-group-count">${entries.length}</span></summary>
        <div class="component-index-list">${entries.map(({item,number})=>`
          <button type="button" class="component-index-item ${selectedComponentID==item.ID?"selected":""}" data-component-id="${escapeComponentHTML(item.ID)}" aria-pressed="${selectedComponentID==item.ID?"true":"false"}">
            <span class="component-index-number marker-${group.className}">${number}</span><span class="component-index-name">${escapeComponentHTML(item["Component"])}</span><span class="component-index-arrow" aria-hidden="true">›</span>
          </button>`).join("")}</div></details>`;
    }).join("") || '<p class="component-index-empty">No components match your search or selected category.</p>';
    const count=document.getElementById("componentIndexCount");
    if(count)count.textContent=`${indexed.length} shown`;
}

function selectComponent(id) {
    const item=manualComponents.find(x=>String(x.ID)===String(id));
    if(!item)return;
    selectedComponentID=String(item.ID);\n    if (typeof trackER175Event === "function") trackER175Event("component_selected", { component: String(item["Component"] || "unknown").slice(0, 100), side: String(item["Image Side"] || "Left") });
    const side=String(item["Image Side"]||"Left");
    if(side.toLowerCase()!==activeComponentSide.toLowerCase()){
        activeComponentSide=side;
        renderManualComponents();
    } else {
        renderComponentMarkers();
    }
    const selectedButton=document.querySelector(`[data-component-id="${CSS.escape(String(item.ID))}"].component-index-item`);
    if(selectedButton){
        selectedButton.classList.add("selected");
        selectedButton.setAttribute("aria-pressed","true");
        selectedButton.scrollIntoView({block:"nearest",behavior:"smooth"});
    }
    openComponentDetailModal(item);
}
function openComponentDetailModal(item) {
    const modal=document.getElementById("componentDetailModal");
    if(!modal||!item)return;
    const group=getComponentGroup(item);
    const image=document.getElementById("componentDetailImage");
    const download=document.getElementById("componentDetailDownload");
    const category=document.getElementById("componentDetailCategory");
    document.getElementById("componentDetailTitle").textContent=item["Component"]||"";
    category.textContent=group.label;
    category.className=`component-category-label component-category-${group.className}`;
    const headings=modal.querySelectorAll(".component-detail-section h3");
    if(headings[0])headings[0].textContent="Component location";
    if(headings[1])headings[1].textContent="What it does";
    if(headings[2])headings[2].textContent="Access & Maintenance";
    document.getElementById("componentDetailLocation").textContent=item["Location"]||"Not specified";
    document.getElementById("componentDetailFunction").textContent=item["Function"]||"Function details not yet provided.";
    document.getElementById("componentDetailNotes").textContent=item["Access / Notes"]||"No additional access notes.";
    const url=typeof getSafeHttpUrl==="function"?getSafeHttpUrl(item["Component Image"]):(item["Component Image"]||"").trim();
    if(url){image.src=url;image.alt=(item["Component"]||"Component")+" location reference";image.hidden=false;download.href=url;download.hidden=false;}
    else{image.removeAttribute("src");image.hidden=true;download.removeAttribute("href");download.hidden=true;}
    modal.classList.add("show");modal.setAttribute("aria-hidden","false");document.body.classList.add("component-detail-open");
    const close=modal.querySelector(".component-detail-close");if(close)close.focus();
}
function closeComponentDetailModal() {
    const modal=document.getElementById("componentDetailModal");if(!modal)return;
    modal.classList.remove("show");modal.setAttribute("aria-hidden","true");document.body.classList.remove("component-detail-open");
    const image=document.getElementById("componentDetailImage");if(image)image.removeAttribute("src");
}
(function initComponentDetailModal(){
    if(window.__er175ComponentDetailModalReady)return;
    window.__er175ComponentDetailModalReady=true;
    document.addEventListener("click",e=>{const m=document.getElementById("componentDetailModal");if(m&&e.target===m)closeComponentDetailModal();});
    document.addEventListener("keydown",e=>{const m=document.getElementById("componentDetailModal");if(e.key==="Escape"&&m&&m.classList.contains("show"))closeComponentDetailModal();});
})();
// Route clicks from filtered index results and map markers through one selection handler.
(function initComponentSelection(){
    if(window.__er175ComponentSelectionReady)return;
    window.__er175ComponentSelectionReady=true;
    document.addEventListener("click",event=>{
        const target=event.target.closest("[data-component-id]");
        if(target)selectComponent(target.getAttribute("data-component-id"));
    });
})();
function filterComponentCategory(category){activeComponentCategory=category;renderManualComponents();}
function changeComponentSide(side){activeComponentSide=side;renderManualComponents();}
function searchComponent(value){componentSearch=value;renderComponentMarkers();}
function openTroubleshootModal(index){
    currentTroubleshootIndex=index;
    const item=troubleshootData[index];
    document.getElementById("componentViewerTitle").innerHTML=item["Known Issue"];
    document.getElementById("componentViewerLocation").innerHTML="Troubleshooting";
    document.getElementById("componentViewerNotes").innerHTML=linkifySolution(item["Possible Solution"]);
    document.getElementById("componentModal").classList.add("show");
}
function nextTroubleshoot(){
    currentTroubleshootIndex++;
    if(currentTroubleshootIndex>=troubleshootData.length)currentTroubleshootIndex=0;
    openTroubleshootModal(currentTroubleshootIndex);
}
function previousTroubleshoot(){
    currentTroubleshootIndex--;
    if(currentTroubleshootIndex<0)currentTroubleshootIndex=troubleshootData.length-1;
    openTroubleshootModal(currentTroubleshootIndex);
}