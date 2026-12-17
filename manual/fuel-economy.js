/* ER175 Fuel Economy Tracker — local-first full-to-full fuel log. */
(() => {
    const STORAGE_KEY = "er175FuelLog:v1";
    const SETTINGS_KEY = "er175FuelSettings:v1";
    let editingId = null;

    const readLogs = () => {
        try {
            const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return Array.isArray(value) ? value : [];
        } catch (_) { return []; }
    };
    const saveLogs = logs => localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
    const readSettings = () => {
        try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {}; }
        catch (_) { return {}; }
    };
    const money = value => "₱" + (Number(value) || 0).toLocaleString("en-PH", {minimumFractionDigits:2, maximumFractionDigits:2});
    const num = value => Number(value || 0);
    const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
    const dateLabel = value => {
        if (!value) return "—";
        const d = new Date(value + "T00:00:00");
        return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("en-PH",{year:"numeric",month:"short",day:"numeric"});
    };
    const sortedLogs = () => readLogs().sort((a,b) => String(a.date).localeCompare(String(b.date)) || num(a.odometer)-num(b.odometer) || num(a.createdAt)-num(b.createdAt));

    // A consumption interval starts immediately AFTER one full-tank fill and ends
    // at the next full-tank fill. All intervening partial-fill liters/costs count.
    const intervals = () => {
        const logs = sortedLogs();
        const result = [];
        let previousFull = null, liters = 0, cost = 0, fillCount = 0;
        logs.forEach(entry => {
            if (previousFull) { liters += num(entry.liters); cost += num(entry.totalCost); fillCount++; }
            if (entry.fullTank) {
                if (previousFull && num(entry.odometer) > num(previousFull.odometer) && liters > 0) {
                    const distance = num(entry.odometer) - num(previousFull.odometer);
                    result.push({from:previousFull,to:entry,distance,liters,cost,kmL:distance/liters,costPerKm:cost/distance,fillCount});
                }
                previousFull = entry;
                liters = 0; cost = 0; fillCount = 0;
            }
        });
        return result;
    };
    const csvCell = value => '"' + String(value ?? "").replace(/"/g,'""') + '"';

    function mount() {
        const workspace = document.getElementById("er175Workspace");
        if (!workspace || document.getElementById("er175FuelApp")) return;
        const root = document.createElement("section");
        root.id = "er175FuelApp";
        root.className = "er175-fuel-app";
        root.innerHTML = `
            <header class="fuel-hero">
                <div><span class="fuel-kicker">MY GARAGE / RUNNING COSTS</span><h2>Fuel Economy Tracker</h2><p>Log every fill-up, monitor km/L, and understand how much each kilometer costs.</p></div>
                <div class="fuel-hero-actions"><button type="button" class="fuel-btn fuel-btn-primary" id="fuelAddBtn">＋ Add fill-up</button><button type="button" class="fuel-btn" id="fuelBackupBtn">↓ Backup</button></div>
            </header>
            <div class="fuel-metrics" id="fuelMetrics"></div>
            <section class="fuel-card fuel-calculator">
                <div class="fuel-card-heading"><div><h3>Quick fuel calculator</h3><p>Estimate consumption and trip fuel cost without saving a fill-up.</p></div></div>
                <form id="fuelQuickForm" class="fuel-quick-grid">
                    <label>Distance traveled (km)<input name="distance" type="number" min="0.01" step="any" required placeholder="e.g. 150"></label>
                    <label>Fuel used (liters)<input name="liters" type="number" min="0.001" step="any" required placeholder="e.g. 5"></label>
                    <label>Fuel price (₱/L)<input name="price" type="number" min="0" step="any" placeholder="e.g. 60"></label>
                    <button class="fuel-btn fuel-btn-primary" type="submit">Calculate</button>
                </form>
                <div class="fuel-quick-result" id="fuelQuickResult" aria-live="polite">Enter distance and fuel used to calculate km/L.</div>
            </section>
            <section class="fuel-card fuel-form-card" id="fuelFormCard" hidden></section>
            <section class="fuel-card">
                <div class="fuel-card-heading fuel-history-heading"><div><h3>Refueling history</h3><p>For accurate km/L, mark each fill-up as full tank and record the odometer.</p></div><div class="fuel-history-actions"><button class="fuel-btn" type="button" id="fuelCsvBtn">Export CSV</button><button class="fuel-btn" type="button" id="fuelRestoreBtn">Restore</button><input type="file" id="fuelRestoreFile" accept=".json,application/json" hidden></div></div>
                <div class="fuel-method-note"><strong>How the calculation works:</strong> Fuel economy is calculated between consecutive full-tank fill-ups. Liters and costs from any partial fill-ups in between are included. The first full tank establishes the starting point; it does not produce a km/L result by itself.</div>
                <div id="fuelHistory"></div>
            </section>
            <p class="fuel-privacy"><strong>Local data:</strong> Fill-up records and settings are stored only in this browser on this device. Export a JSON backup before clearing browser/site data or moving to another device.</p>
        `;
        workspace.appendChild(root);
        document.getElementById("fuelAddBtn").addEventListener("click", () => showForm());
        document.getElementById("fuelBackupBtn").addEventListener("click", backup);
        document.getElementById("fuelCsvBtn").addEventListener("click", exportCSV);
        document.getElementById("fuelRestoreBtn").addEventListener("click", () => document.getElementById("fuelRestoreFile").click());
        document.getElementById("fuelRestoreFile").addEventListener("change", restore);
        document.getElementById("fuelQuickForm").addEventListener("submit", quickCalculate);
        root.addEventListener("click", event => {
            const edit = event.target.closest("[data-fuel-edit]");
            const remove = event.target.closest("[data-fuel-delete]");
            if (edit) showForm(edit.dataset.fuelEdit);
            if (remove) deleteEntry(remove.dataset.fuelDelete);
        });
        render();
    }

    function showForm(id) {
        const card = document.getElementById("fuelFormCard");
        if (!card) return;
        const entry = id ? readLogs().find(x => x.id === id) : null;
        editingId = entry ? entry.id : null;
        const settings = readSettings();
        const today = new Date().toLocaleDateString("en-CA");
        card.hidden = false;
        card.innerHTML = `
            <div class="fuel-card-heading"><div><h3>${entry ? "Edit fill-up" : "Add fuel-up"}</h3><p>Record the odometer at the time of refueling.</p></div><button type="button" class="fuel-close" id="fuelFormClose" aria-label="Close form">×</button></div>
            <form id="fuelEntryForm" class="fuel-entry-grid">
                <label>Date<input name="date" type="date" required value="${escapeHTML(entry?.date || today)}"></label>
                <label>Odometer (km)<input name="odometer" type="number" min="0" step="0.1" required value="${escapeHTML(entry?.odometer ?? "")}" placeholder="e.g. 12500"></label>
                <label>Fuel added (liters)<input name="liters" type="number" min="0.001" step="0.001" required value="${escapeHTML(entry?.liters ?? "")}" placeholder="e.g. 4.5"></label>
                <label>Price per liter (₱)<input name="pricePerLiter" type="number" min="0" step="0.01" required value="${escapeHTML(entry?.pricePerLiter ?? settings.lastPrice ?? "")}" placeholder="e.g. 60.50"></label>
                <label class="fuel-full-check"><input name="fullTank" type="checkbox" ${entry?.fullTank ? "checked" : ""}><span><strong>Filled to full tank</strong><small>Check this only when the tank is filled to the same full level.</small></span></label>
                <label class="fuel-notes-label">Notes (optional)<input name="notes" maxlength="240" value="${escapeHTML(entry?.notes || "")}" placeholder="Station, fuel type, riding conditions…"></label>
                <div class="fuel-entry-total"><span>Fill-up total</span><strong id="fuelEntryTotal">₱0.00</strong></div>
                <div class="fuel-form-actions"><button class="fuel-btn fuel-btn-primary" type="submit">Save fill-up</button><button class="fuel-btn" type="button" id="fuelCancel">Cancel</button></div>
            </form>`;
        const form = document.getElementById("fuelEntryForm");
        const updateTotal = () => {
            const data = new FormData(form);
            document.getElementById("fuelEntryTotal").textContent = money(num(data.get("liters")) * num(data.get("pricePerLiter")));
        };
        form.addEventListener("input", updateTotal);
        form.addEventListener("submit", saveEntry);
        document.getElementById("fuelFormClose").addEventListener("click", closeForm);
        document.getElementById("fuelCancel").addEventListener("click", closeForm);
        updateTotal();
        card.scrollIntoView({behavior:"smooth",block:"nearest"});
    }
    function closeForm() { const card=document.getElementById("fuelFormCard"); if(card){card.hidden=true;card.innerHTML="";} editingId=null; }

    function saveEntry(event) {
        event.preventDefault();
        const form = event.currentTarget, data = new FormData(form);
        const entry = {
            id: editingId || (crypto.randomUUID ? crypto.randomUUID() : "fuel-"+Date.now()+"-"+Math.random().toString(16).slice(2)),
            date:String(data.get("date") || ""),
            odometer:num(data.get("odometer")),
            liters:num(data.get("liters")),
            pricePerLiter:num(data.get("pricePerLiter")),
            totalCost:Math.round(num(data.get("liters"))*num(data.get("pricePerLiter"))*100)/100,
            fullTank:data.get("fullTank")==="on",
            notes:String(data.get("notes") || "").trim(),
            createdAt:Date.now()
        };
        if (!entry.date || !Number.isFinite(entry.odometer) || entry.odometer < 0 || entry.liters <= 0 || entry.pricePerLiter < 0) return;
        const logs=readLogs();
        const existing=logs.findIndex(x=>x.id===entry.id);
        if(existing>=0) { entry.createdAt=logs[existing].createdAt || entry.createdAt; logs[existing]=entry; }
        else logs.push(entry);
        const ordered=logs.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)) || num(a.odometer)-num(b.odometer));
        if(ordered.some((x,i)=>i && num(x.odometer)<num(ordered[i-1].odometer))) { alert("Odometer readings must not go backwards as the dates progress."); return; }
        try {
            saveLogs(logs);
            localStorage.setItem(SETTINGS_KEY,JSON.stringify({...readSettings(),lastPrice:entry.pricePerLiter}));
            closeForm(); render();
        } catch(error) { alert("Could not save fuel record. Check available browser storage."); }
    }

    function deleteEntry(id) {
        const entry=readLogs().find(x=>x.id===id);
        if(!entry || !confirm("Delete this fuel-up record?")) return;
        saveLogs(readLogs().filter(x=>x.id!==id)); render();
    }

    function render() {
        const logs=sortedLogs(), spans=intervals(), totalLiters=logs.reduce((s,x)=>s+num(x.liters),0);
        const totalCost=logs.reduce((s,x)=>s+num(x.totalCost),0);
        const totalDistance=spans.reduce((s,x)=>s+x.distance,0);
        const measuredLiters=spans.reduce((s,x)=>s+x.liters,0);
        const average=measuredLiters>0?totalDistance/measuredLiters:0;
        const best=spans.length?Math.max(...spans.map(x=>x.kmL)):0;
        const worst=spans.length?Math.min(...spans.map(x=>x.kmL)):0;
        const costPerKm=spans.reduce((s,x)=>s+x.cost,0)/(totalDistance||1);
        document.getElementById("fuelMetrics").innerHTML = [
            ["Average economy",average?average.toFixed(2)+" km/L":"—","Full-tank intervals only"],
            ["Best economy",best?best.toFixed(2)+" km/L":"—","Best measured interval"],
            ["Worst economy",worst?worst.toFixed(2)+" km/L":"—","Lowest measured interval"],
            ["Fuel cost / km",totalDistance?money(costPerKm):"—","Measured interval cost"],
            ["Total distance",totalDistance?totalDistance.toLocaleString("en-PH",{maximumFractionDigits:1})+" km":"—","Across measured intervals"],
            ["Total fuel logged",totalLiters.toFixed(2)+" L",logs.length+" fill-up records"],
            ["Total fuel expense",money(totalCost),"All logged fill-ups"],
            ["Measured intervals",String(spans.length),"Between full-tank entries"]
        ].map(([label,value,hint])=>`<article class="fuel-metric"><span>${label}</span><strong>${value}</strong><small>${hint}</small></article>`).join("");
        const host=document.getElementById("fuelHistory");
        if(!logs.length) {
            host.innerHTML='<div class="fuel-empty"><span>⛽</span><h3>No fuel-ups recorded yet</h3><p>Add your first fill-up to start tracking fuel consumption and running costs.</p><button class="fuel-btn fuel-btn-primary" type="button" id="fuelEmptyAdd">＋ Add first fill-up</button></div>';
            document.getElementById("fuelEmptyAdd").addEventListener("click",()=>showForm());
            return;
        }
        const intervalByEnd=new Map(spans.map(x=>[x.to.id,x]));
        host.innerHTML='<div class="fuel-history-list">'+logs.slice().reverse().map(entry=>{
            const span=intervalByEnd.get(entry.id);
            return `<article class="fuel-log-row">
                <div class="fuel-log-main"><div class="fuel-log-title"><strong>${dateLabel(entry.date)}</strong><span class="fuel-tank-tag ${entry.fullTank?"is-full":""}">${entry.fullTank?"Full tank":"Partial fill"}</span></div>
                <div class="fuel-log-meta"><span>${num(entry.odometer).toLocaleString("en-PH")} km</span><span>${num(entry.liters).toFixed(2)} L</span><span>${money(entry.pricePerLiter)}/L</span><span>${money(entry.totalCost)}</span></div>
                ${entry.notes?`<p>${escapeHTML(entry.notes)}</p>`:""}
                ${span?`<div class="fuel-interval-result"><strong>${span.kmL.toFixed(2)} km/L</strong><span>${span.distance.toLocaleString("en-PH")} km over ${span.liters.toFixed(2)} L · ${money(span.cost/span.distance)}/km</span></div>`:""}
                </div><div class="fuel-row-actions"><button type="button" data-fuel-edit="${escapeHTML(entry.id)}">Edit</button><button type="button" data-fuel-delete="${escapeHTML(entry.id)}">Delete</button></div>
            </article>`;
        }).join("")+'</div>';
    }

    function quickCalculate(event) {
        event.preventDefault();
        const data=new FormData(event.currentTarget), distance=num(data.get("distance")), liters=num(data.get("liters")), price=num(data.get("price"));
        if(distance<=0 || liters<=0) return;
        const economy=distance/liters, cost=price*liters;
        document.getElementById("fuelQuickResult").innerHTML=`<div><span>Estimated fuel economy</span><strong>${economy.toFixed(2)} km/L</strong></div><div><span>Fuel cost</span><strong>${price>0?money(cost):"Enter price to estimate"}</strong></div><div><span>Cost per km</span><strong>${price>0?money(cost/distance):"—"}</strong></div>`;
    }

    function download(content,type,name) {
        const blob=new Blob([content],{type}), url=URL.createObjectURL(blob), link=document.createElement("a");
        link.href=url; link.download=name; link.click(); URL.revokeObjectURL(url);
    }
    function backup() {
        download(JSON.stringify({format:"er175-fuel-log-backup",version:1,exportedAt:new Date().toISOString(),settings:readSettings(),entries:readLogs()},null,2),"application/json","er175-fuel-log-backup.json");
    }
    function restore(event) {
        const file=event.target.files?.[0]; event.target.value=""; if(!file)return;
        if(file.size>10*1024*1024){alert("Backup file is larger than 10 MB.");return;}
        const reader=new FileReader();
        reader.onload=()=>{
            try{
                const backupData=JSON.parse(reader.result);
                if(backupData.format!=="er175-fuel-log-backup" || !Array.isArray(backupData.entries)) throw new Error("This is not a valid ER175 Fuel Tracker backup.");
                const merged=new Map(readLogs().map(x=>[x.id,x]));
                backupData.entries.forEach(x=>{if(x && x.id && x.date && num(x.liters)>0) merged.set(x.id,x);});
                saveLogs([...merged.values()]);
                if(backupData.settings) localStorage.setItem(SETTINGS_KEY,JSON.stringify(backupData.settings));
                render(); alert("Fuel log backup restored.");
            }catch(error){alert(error.message||"Could not restore backup.");}
        };
        reader.readAsText(file);
    }
    function exportCSV() {
        const rows=[["Date","Odometer (km)","Fuel (L)","Price per liter (PHP)","Total cost (PHP)","Full tank","Notes","Calculated km/L"]];
        const spans=new Map(intervals().map(x=>[x.to.id,x.kmL]));
        sortedLogs().forEach(x=>rows.push([x.date,x.odometer,x.liters,x.pricePerLiter,x.totalCost,x.fullTank?"Yes":"No",x.notes,spans.get(x.id)||""]));
        download("\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n"),"text/csv;charset=utf-8","er175-fuel-history.csv");
    }

    window.openER175FuelTracker = () => {
        mount();
        document.body.classList.add("er175-sidebar-ready");
        document.getElementById("er175AppShell")?.classList.add("er175-fuel-mode");
        window.er175SetSidebarActive?.("fuel");
        render();
    };
    document.addEventListener("DOMContentLoaded",()=>{ if(document.getElementById("er175Workspace")) mount(); });
    if(document.readyState!=="loading") mount();
})();