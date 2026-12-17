/* ER175 Fuel Economy Tracker — local-first full-to-full fuel log. */
(() => {
    const STORAGE_KEY = "er175FuelLog:v1";
    const SETTINGS_KEY = "er175FuelSettings:v1";
    let editingId = null;
    let pendingCSV = null;
    let fuelHistoryPage = 1;
    let selectedFuelIds = new Set();
    const FUEL_PAGE_SIZE = 10;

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
                <div class="fuel-card-heading fuel-history-heading"><div><h3>Refueling history</h3><p>For accurate km/L, mark each fill-up as full tank and record the odometer.</p></div><div class="fuel-history-actions"><button class="fuel-btn" type="button" id="fuelCsvBtn">Export CSV</button><button class="fuel-btn" type="button" id="fuelImportBtn">Import CSV</button><button class="fuel-btn" type="button" id="fuelRestoreBtn">Restore</button><input type="file" id="fuelImportFile" accept=".csv,text/csv" hidden><input type="file" id="fuelRestoreFile" accept=".json,application/json" hidden></div></div>
                <div class="fuel-method-note"><strong>How the calculation works:</strong> Fuel economy is calculated between consecutive full-tank fill-ups. Liters and costs from any partial fill-ups in between are included. The first full tank establishes the starting point; it does not produce a km/L result by itself.</div>
                <div id="fuelHistory"></div><div id="fuelImportPanel" class="fuel-import-panel" hidden></div>
            </section>
            <p class="fuel-privacy"><strong>Local Storage / device-only data:</strong> Your fill-up records and settings are saved in this browser on this device only. They are not synced to an online account. Clearing this website's browser data or storage, resetting or uninstalling the browser, or switching devices/browsers can erase or make these records unavailable. Export a JSON backup before clearing data or moving devices.</p>
        `;
        workspace.appendChild(root);
        document.getElementById("fuelAddBtn").addEventListener("click", () => showForm());
        document.getElementById("fuelBackupBtn").addEventListener("click", backup);
        document.getElementById("fuelCsvBtn").addEventListener("click", exportCSV);
        document.getElementById("fuelImportBtn").addEventListener("click", () => document.getElementById("fuelImportFile").click());
        document.getElementById("fuelImportFile").addEventListener("change", handleCSVFile);
        document.getElementById("fuelRestoreBtn").addEventListener("click", () => document.getElementById("fuelRestoreFile").click());
        document.getElementById("fuelRestoreFile").addEventListener("change", restore);
        document.getElementById("fuelQuickForm").addEventListener("submit", quickCalculate);
        root.addEventListener("click", event => {
            const edit = event.target.closest("[data-fuel-edit]");
            const remove = event.target.closest("[data-fuel-delete]");
            const toggleFull = event.target.closest("[data-fuel-toggle-full]");
            if (edit) showForm(edit.dataset.fuelEdit);
            if (remove) deleteEntry(remove.dataset.fuelDelete);
            if (toggleFull) toggleFullTank(toggleFull.dataset.fuelToggleFull);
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

    // Imported records default to partial fills. Owners can classify a record
    // directly from history without reopening or re-importing the CSV.
    function toggleFullTank(id) {
        const logs=readLogs(), index=logs.findIndex(x=>x.id===id);
        if(index<0)return;
        if (logs[index].fullTank && !confirm("Are you sure you want to unmark this refill as Full tank? Fuel economy calculations may change.")) return;
        logs[index]={...logs[index],fullTank:!logs[index].fullTank};
        try { saveLogs(logs); render(); }
        catch (_) { alert("Could not update this fuel record. Check available browser storage."); }
    }

    function render() {
        const logs=sortedLogs(), spans=intervals(), totalLiters=logs.reduce((s,x)=>s+num(x.liters),0);
        const totalCost=logs.reduce((s,x)=>s+num(x.totalCost),0);
        // Overall distance is useful as soon as two odometer readings exist;
        // economy and cost/km remain based only on complete full-to-full intervals.
        const totalDistance=logs.length>1?Math.max(0,num(logs[logs.length-1].odometer)-num(logs[0].odometer)):0;
        const measuredDistance=spans.reduce((s,x)=>s+x.distance,0);
        const measuredLiters=spans.reduce((s,x)=>s+x.liters,0);
        const average=measuredLiters>0?totalDistance/measuredLiters:0;
        const best=spans.length?Math.max(...spans.map(x=>x.kmL)):0;
        const worst=spans.length?Math.min(...spans.map(x=>x.kmL)):0;
        const measuredCost=spans.reduce((s,x)=>s+x.cost,0);
        const costPerKm=measuredCost/(measuredDistance||1);
        document.getElementById("fuelMetrics").innerHTML = [
            ["Average economy",average?average.toFixed(2)+" km/L":"—","Full-tank intervals only"],
            ["Best economy",best?best.toFixed(2)+" km/L":"—","Best measured interval"],
            ["Worst economy",worst?worst.toFixed(2)+" km/L":"—","Lowest measured interval"],
            ["Fuel cost / km",measuredDistance?money(costPerKm):"—","Completed full-tank intervals"],
            ["Total distance",totalDistance?totalDistance.toLocaleString("en-PH",{maximumFractionDigits:1})+" km":"—","First to latest odometer"],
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
        const totalPages=Math.max(1,Math.ceil(logs.length/FUEL_PAGE_SIZE));
        fuelHistoryPage=Math.min(Math.max(1,fuelHistoryPage),totalPages);
        const pageLogs=logs.slice().reverse().slice((fuelHistoryPage-1)*FUEL_PAGE_SIZE,fuelHistoryPage*FUEL_PAGE_SIZE);
        const allFull=logs.length>0 && logs.every(entry=>entry.fullTank);
        host.innerHTML=`
            <div class="fuel-bulk-toolbar"><label><input type="checkbox" id="fuelSelectAll" ${selectedFuelIds.size===logs.length && logs.length?"checked":""}> Select all records</label><button type="button" class="fuel-btn fuel-btn-primary" id="fuelMarkSelected" ${allFull?"disabled":""}>Mark selected as full tank</button><span>${logs.filter(entry=>entry.fullTank).length} of ${logs.length} marked full</span></div>
            <div class="fuel-history-list">${pageLogs.map(entry=>{
                const span=intervalByEnd.get(entry.id);
                return `<article class="fuel-log-row"><div class="fuel-log-select"><input type="checkbox" data-fuel-select="${escapeHTML(entry.id)}" aria-label="Select refill from ${dateLabel(entry.date)}" ${selectedFuelIds.has(entry.id)?"checked":""}></div>
                <div class="fuel-log-main"><div class="fuel-log-title"><strong>${dateLabel(entry.date)}</strong><span class="fuel-tank-tag ${entry.fullTank?"is-full":""}">${entry.fullTank?"Full tank":"Partial fill"}</span></div>
                <div class="fuel-log-meta"><span>${num(entry.odometer).toLocaleString("en-PH")} km</span><span>${num(entry.liters).toFixed(2)} L</span><span>${money(entry.pricePerLiter)}/L</span><span>${money(entry.totalCost)}</span></div>${entry.notes?`<p>${escapeHTML(entry.notes)}</p>`:""}${span?`<div class="fuel-interval-result"><strong>${span.kmL.toFixed(2)} km/L</strong><span>${span.distance.toLocaleString("en-PH")} km over ${span.liters.toFixed(2)} L · ${money(span.cost/span.distance)}/km</span></div>`:""}
                </div><div class="fuel-row-actions"><button type="button" data-fuel-toggle-full="${escapeHTML(entry.id)}">${entry.fullTank?"Unmark full":"Mark full tank"}</button><button type="button" data-fuel-edit="${escapeHTML(entry.id)}">Edit</button><button type="button" data-fuel-delete="${escapeHTML(entry.id)}">Delete</button></div></article>`;
            }).join("")}</div>
            ${totalPages>1?`<div class="fuel-pagination"><button type="button" data-fuel-page="${fuelHistoryPage-1}" ${fuelHistoryPage===1?"disabled":""}>← Previous</button><span>Page ${fuelHistoryPage} of ${totalPages} · ${logs.length} records</span><button type="button" data-fuel-page="${fuelHistoryPage+1}" ${fuelHistoryPage===totalPages?"disabled":""}>Next →</button></div>`:`<div class="fuel-pagination"><span>Showing all ${logs.length} records</span></div>`}
        `;
        host.querySelector("#fuelSelectAll")?.addEventListener("change",event=>{selectedFuelIds=event.target.checked?new Set(logs.map(entry=>entry.id)):new Set();host.querySelectorAll("[data-fuel-select]").forEach(input=>input.checked=event.target.checked);});
        host.querySelectorAll("[data-fuel-select]").forEach(input=>input.addEventListener("change",()=>{if(input.checked)selectedFuelIds.add(input.dataset.fuelSelect);else selectedFuelIds.delete(input.dataset.fuelSelect);const master=host.querySelector("#fuelSelectAll");if(master)master.checked=selectedFuelIds.size===logs.length;}));
        host.querySelector("#fuelMarkSelected")?.addEventListener("click",()=>{const selected=[...selectedFuelIds];if(!selected.length){alert("Select at least one refill first.");return;}const selectedSet=new Set(selected);try{saveLogs(readLogs().map(entry=>selectedSet.has(entry.id)?{...entry,fullTank:true}:entry));selectedFuelIds.clear();render();}catch(_){alert("Could not update selected fuel records. Check available browser storage.");}});
        host.querySelectorAll("[data-fuel-page]").forEach(button=>button.addEventListener("click",()=>{fuelHistoryPage=Number(button.dataset.fuelPage)||1;render();document.getElementById("fuelHistory")?.scrollIntoView({behavior:"smooth",block:"start"});}));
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

    const normalizeHeader = value => String(value ?? "").toLowerCase().replace(/\([^)]*\)/g," ").replace(/[^a-z0-9]+/g,"");
    const CSV_ALIASES = {
        date:["date","datetime","timestamp","filldate","fillupdate","refuelingdate","transactiondate","createdat"],
        odometer:["odo","odometer","odometerkm","odometerreadingkm","mileage","mileagekm","currentodometer","odometerreading","vehiclemileage","totaldistance"],
        liters:["liters","litre","litres","fuel","fueladded","fuelamount","fuelvolume","volume","vol","quantity","quantityliters","refueled","refuelled"],
        price:["priceperliter","priceperlitre","fuelpriceperliter","unitprice","unitpricephp","priceperunit","priceperl","priceperlphp","priceperliterphp","literprice","litreprice","fuelunitprice"],
        total:["totalcost","totalcostphp","totalprice","amountpaid","fuelcost","cost","total","amount","totalamount","transactiontotal"],
        full:["fulltank","isfulltank","tankfull","fullfill","fullfillup","filltype","refueltype","tankstatus"],
        notes:["notes","note","comment","comments","station","location","description"]
    };
    function guessCSVMapping(headers) {
        const normalized=headers.map(normalizeHeader), mapping={};
        Object.entries(CSV_ALIASES).forEach(([field,aliases])=>{
            const index=normalized.findIndex(header=>aliases.includes(header));
            mapping[field]=index>=0?String(index):"";
        });
        return mapping;
    }
    function parseCSVDate(value) {
        const raw=String(value ?? "").trim();
        if(!raw) return "";
        if(/^\d{4}-\d{1,2}-\d{1,2}/.test(raw)){
            const d=new Date(raw); if(!Number.isNaN(d.getTime())) return raw.slice(0,10);
        }
        const m=raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
        if(m){
            let a=Number(m[1]),b=Number(m[2]),year=Number(m[3]); if(year<100)year+=year<50?2000:1900;
            // If one component exceeds 12, infer the day/month order; otherwise use month/day.
            const month=a>12?b:a, day=a>12?a:b;
            const d=new Date(year,month-1,day);
            if(d.getFullYear()===year&&d.getMonth()===month-1&&d.getDate()===day) return year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
        }
        const d=new Date(raw); return Number.isNaN(d.getTime())?"":d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
    }
    function parseCSVNumber(value) {
        const cleaned=String(value ?? "").replace(/[₱$€£,\s]/g,"").replace(/[^0-9.\-]/g,"");
        const parsed=Number(cleaned); return Number.isFinite(parsed)?parsed:0;
    }
    function truthyFullTank(value) {
        const text=String(value ?? "").trim().toLowerCase();
        return ["yes","y","true","1","full","full tank","full-tank","complete"].includes(text);
    }
    function handleCSVFile(event) {
        const file=event.target.files?.[0]; event.target.value="";
        if(!file)return;
        if(file.size>10*1024*1024){alert("CSV file is larger than 10 MB.");return;}
        if(typeof Papa==="undefined" || typeof Papa.parse!=="function"){alert("CSV parser is not available. Please reload the page and try again.");return;}
        Papa.parse(file,{header:true,skipEmptyLines:"greedy",dynamicTyping:false,complete:results=>{
            const headers=results.meta.fields||[];
            if(!headers.length){alert("No CSV headers found. Please check the exported file.");return;}
            pendingCSV={headers,rows:results.data||[],mapping:guessCSVMapping(headers),fileName:file.name};
            showCSVImportPreview();
        },error:error=>alert("Could not read CSV: "+error.message)});
    }
    function showCSVImportPreview() {
        const panel=document.getElementById("fuelImportPanel");
        if(!panel||!pendingCSV)return;
        const {headers,mapping,rows}=pendingCSV;
        const fieldLabels={date:"Date",odometer:"Odometer (km)",liters:"Fuel added (L)",price:"Price per liter",total:"Total cost",full:"Full-tank indicator",notes:"Notes"};
        const options=(selected,field)=>'<option value="">— Not mapped —</option>'+headers.map((header,index)=>'<option value="'+index+'" '+(selected===String(index)?"selected":"")+'>'+escapeHTML(header)+'</option>').join("");
        const selectors=Object.entries(fieldLabels).map(([field,label])=>'<label>'+label+'<select data-csv-map="'+field+'">'+options(mapping[field],field)+'</select></label>').join("");
        panel.hidden=false;
        panel.innerHTML='<div class="fuel-card-heading"><div><h3>Import fuel history</h3><p>File: '+escapeHTML(pendingCSV.fileName)+' · '+rows.length+' CSV row(s). Confirm the column mapping before importing.</p></div><button type="button" class="fuel-close" id="fuelImportClose">×</button></div><div class="fuel-import-mapping">'+selectors+'</div><div id="fuelImportSummary" class="fuel-import-summary"></div><div class="fuel-import-preview" id="fuelImportPreview"></div><div class="fuel-form-actions"><button type="button" class="fuel-btn fuel-btn-primary" id="fuelImportConfirm">Import valid records</button><button type="button" class="fuel-btn" id="fuelImportCancel">Cancel</button></div>';
        panel.querySelectorAll("[data-csv-map]").forEach(select=>select.addEventListener("change",()=>{
            pendingCSV.mapping[select.dataset.csvMap]=select.value; updateCSVPreview();
        }));
        panel.querySelector("#fuelImportClose").addEventListener("click",closeCSVImport);
        panel.querySelector("#fuelImportCancel").addEventListener("click",closeCSVImport);
        panel.querySelector("#fuelImportConfirm").addEventListener("click",commitCSVImport);
        updateCSVPreview();
        panel.scrollIntoView({behavior:"smooth",block:"nearest"});
    }
    function mapCSVRows() {
        if(!pendingCSV)return {valid:[],invalid:0,duplicates:0};
        const {rows,mapping}=pendingCSV, existing=readLogs();
        const valid=[], seen=new Set(existing.map(x=>[x.date,num(x.odometer),num(x.liters)].join("|")));
        let invalid=0,duplicates=0;
        rows.forEach((row,index)=>{
            const get=field=>mapping[field]===""? "":row[pendingCSV.headers[Number(mapping[field])]];
            const date=parseCSVDate(get("date")), odometer=parseCSVNumber(get("odometer")), liters=parseCSVNumber(get("liters"));
            if(!date||odometer<0||liters<=0){invalid++;return;}
            let price=parseCSVNumber(get("price")), total=parseCSVNumber(get("total"));
            if(!total && price>0)total=Math.round(liters*price*100)/100;
            if(!price && total>0)price=total/liters;
            const key=[date,odometer,liters].join("|");
            if(seen.has(key)){duplicates++;return;}
            seen.add(key);
            const fullValue=get("full");
            valid.push({id:"fuel-import-"+date+"-"+odometer+"-"+index+"-"+Math.random().toString(16).slice(2),date,odometer,liters,pricePerLiter:price,totalCost:total,fullTank:truthyFullTank(fullValue),notes:String(get("notes")||"").trim(),createdAt:Date.now()+index});
        });
        return {valid,invalid,duplicates};
    }
    function updateCSVPreview() {
        const panel=document.getElementById("fuelImportPanel"); if(!panel||!pendingCSV)return;
        const result=mapCSVRows(), required=["date","odometer","liters"];
        const missing=required.filter(field=>pendingCSV.mapping[field]==="");
        panel.querySelector("#fuelImportSummary").innerHTML='<strong>'+result.valid.length+' ready to import</strong> · '+result.invalid+' invalid row(s) · '+result.duplicates+' duplicate(s) skipped'+(missing.length?'<p class="fuel-import-warning">Map the required columns: '+missing.map(x=>x==="date"?"Date":x==="odometer"?"Odometer":"Fuel added").join(", ")+'.</p>':'');
        panel.querySelector("#fuelImportPreview").innerHTML=result.valid.length?'<div class="fuel-import-table-wrap"><table><thead><tr><th>Date</th><th>Odometer</th><th>Liters</th><th>Price/L</th><th>Full tank</th></tr></thead><tbody>'+result.valid.slice(0,5).map(x=>'<tr><td>'+escapeHTML(x.date)+'</td><td>'+x.odometer.toLocaleString("en-PH")+'</td><td>'+x.liters.toFixed(2)+'</td><td>'+money(x.pricePerLiter)+'</td><td>'+(x.fullTank?"Yes":"No")+'</td></tr>').join("")+'</tbody></table></div><p class="fuel-import-hint">Imported rows are marked as partial fills unless your CSV has a recognized full-tank column. After importing, use <strong>Mark full tank</strong> beside each confirmed full-tank record. You can change this anytime.</p>':'<p>No valid records detected. Check the column mapping and CSV contents.</p>';
        const button=panel.querySelector("#fuelImportConfirm"); button.disabled=!result.valid.length||missing.length>0; button.textContent="Import "+result.valid.length+" valid record(s)";
    }
    function commitCSVImport() {
        const result=mapCSVRows(); if(!result.valid.length)return;
        try{
            saveLogs([...readLogs(),...result.valid]);
            const latestPrice=result.valid.slice().reverse().find(x=>x.pricePerLiter>0)?.pricePerLiter;
            if(latestPrice)localStorage.setItem(SETTINGS_KEY,JSON.stringify({...readSettings(),lastPrice:latestPrice}));
            closeCSVImport(); render();
            alert("Imported "+result.valid.length+" fuel record(s). "+result.duplicates+" duplicate(s) and "+result.invalid+" invalid row(s) were skipped. Imported records default to partial fills unless a full-tank column was mapped. Use Mark full tank in the history for confirmed full fills.");
        }catch(error){alert("Could not save imported records. Check available browser storage.");}
    }
    function closeCSVImport() {
        const panel=document.getElementById("fuelImportPanel"); if(panel){panel.hidden=true;panel.innerHTML="";}
        pendingCSV=null;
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