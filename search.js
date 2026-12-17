function handleGlobalSearch(value){

    searchQuery = normalizeText(value);

    if (typeof renderMostSearchedProducts === "function") renderMostSearchedProducts();
    renderSuggestion();



    // Manual document search
    if(currentTab === "manual"){

        if (currentManualSection === "new-owner-checklist") {
            renderNewOwnerChecklist();
        } else if(searchQuery){

            renderManualSearch();

        }else{

            openManualSection(currentManualSection);

        }

        return;

    }



    // Diagnostics EFI search
    if(currentTab === "diagnostics"){

        render();

        return;

    }



    // CVT has no search
    if(currentTab === "cvt"){

        return;

    }



    // Parts search
    render();

}


function renderManualSearch(){
    const content = document.getElementById("manualContent");
    if (!content) return;
    if (!searchQuery) {
        openManualSection(currentManualSection);
        return;
    }

    // Search the live datasets as well as the indexed manual content. This keeps
    // Maintenance, Wiring, Precautions and Mistakes discoverable even if the
    // published search-index sheet has not yet been updated.
    const records = [];
    const addRows = (rows, section, titleKeys, contentKeys) => {
        (Array.isArray(rows) ? rows : []).forEach(item => {
            const title = titleKeys.map(k => item[k]).find(v => String(v || "").trim()) || section;
            const body = contentKeys.map(k => item[k]).filter(v => String(v || "").trim()).join(" · ");
            records.push({ Section: section, Title: String(title), Content: body || Object.values(item).join(" · ") });
        });
    };
    addRows(manualData, "Specifications", ["Specification","Category"], ["Value","Notes"]);
    addRows(manualComponents, "Components", ["Component"], ["Location","Function","Access / Notes"]);
    addRows(manualDashboard, "Dashboard", ["Component"], ["Meaning","Notes"]);
    addRows(manualMaintenance, "Maintenance", ["Item"], ["Category","Interval","Specification / Procedure","Notes"]);
    addRows(manualWiring, "Wiring", ["Component / Function","System"], ["Wire Code","Wire Color","Notes"]);
    addRows(manualPrecautions, "Precautions", ["Topic","Title","Precaution","Subject","Item"], ["Category","Instruction","Description","Details","Guideline","Notes"]);
    addRows(manualMistakes, "Common Mistakes", ["Mistake"], ["Category","Why It Happens","Possible Result","Recommendation"]);

    // Retain any additional indexed entries that do not duplicate live rows.
    (manualSearchIndex || []).forEach(item => records.push(item));
    const seen = new Set();
    const filtered = records.filter(item => {
        const section = String(item.Section || "");
        const title = String(item.Title || "");
        const body = String(item.Content || "");
        const key = normalizeText(section + "|" + title + "|" + body);
        if (seen.has(key)) return false;
        seen.add(key);
        return key.includes(searchQuery);
    });

    if (!filtered.length) {
        content.innerHTML = `<div class="empty-state">No results found in the manual for “${escapeHTML(searchQuery)}”. Try another keyword.</div>`;
        return;
    }

    content.innerHTML = `<div class="manual-search-summary">${filtered.length} matching manual result${filtered.length===1?"":"s"} across all sections</div>
    <div class="search-results">${filtered.map(item => {
        const section = String(item.Section || "Specifications");
        const title = String(item.Title || "Manual information");
        const body = String(item.Content || "");
        return `<button type="button" class="search-card" onclick="openSearchResult('${escapeHTML(section).replace(/'/g,"&#39;")}')">
            <span class="search-section ${getSectionTagClass(section.toLowerCase()==="common mistakes"?"mistakes":section.toLowerCase())}">${escapeHTML(section)}</span>
            <h3>${safeHighlight(title)}</h3>
            <p>${safeHighlight(body)}</p>
        </button>`;
    }).join("")}</div>`;
}


function openSearchResult(section){

    switch(section.toLowerCase()){

        case "specifications":
        case "specs":

            openManualSection("specs");

            break;

        case "components":
        case "er component guide":

            openManualSection("components");

            break;

        case "dashboard":
        case "digital panel":

            openManualSection("dashboard");

            break;

        case "maintenance":
        case "maintenance schedule":

            openManualSection("maintenance");

            break;

        case "efi":

            openManualSection("efi");

            break;

        case "wiring":

            openManualSection("wiring");

            break;

        case "precautions":

            openManualSection("precautions");

            break;

        case "common mistakes":
        case "mistakes":

            openManualSection("mistakes");

            break;

    }

}