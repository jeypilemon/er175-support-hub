/* ER175 Ownership Dashboard — combines locally stored fuel and maintenance records. */
(() => {
    const FUEL_KEY = "er175FuelLog:v1";
    const money = value => "₱" + (Number(value) || 0).toLocaleString("en-PH", {minimumFractionDigits:0, maximumFractionDigits:2});
    const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const dateText = value => {
        if (!value) return "Date not set";
        const d = new Date(value + "T00:00:00");
        return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("en-PH",{month:"short",day:"numeric",year:"numeric"});
    };
    const readFuel = () => {
        try { const value = JSON.parse(localStorage.getItem(FUEL_KEY) || "[]"); return Array.isArray(value) ? value : []; }
        catch (_) { return []; }
    };
    const readMaintenance = async () => {
        if (typeof window.getER175LogbookEntries !== "function") return [];
        try { return await window.getER175LogbookEntries(); } catch (error) { console.warn("[ER175 Dashboard] Maintenance data unavailable", error); return []; }
    };
    const records = (fuel, maintenance) => [
        ...fuel.map(x => ({kind:"Fuel",date:x.date,odometer:Number(x.odometer)||0,title:"Fuel refill",detail:[x.liters ? Number(x.liters).toFixed(2)+" L" : "",x.notes || ""].filter(Boolean).join(" · "),cost:Number(x.totalCost)||0})),
        ...maintenance.map(x => ({kind:x.recordType || x.type || "Maintenance",date:x.date,odometer:Number(x.odometer)||0,title:x.activity || "Service record",detail:[x.category,x.parts,x.details].filter(Boolean).join(" · "),cost:Number(x.cost)||0}))
    ].sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
    function mount() {
        const workspace = document.getElementById("er175Workspace");
        if (!workspace || document.getElementById("er175DashboardApp")) return;
        const root = document.createElement("section");
        root.id = "er175DashboardApp";
        root.className = "er175-dashboard-app";
        root.innerHTML = '<header class="od-hero"><div><span class="od-kicker">MY GARAGE / OWNERSHIP</span><h2>Ownership Dashboard</h2><p>Your fuel, maintenance, and running-cost overview in one place.</p></div><span class="od-local-badge">● Stored on this device</span></header><div id="odMetrics" class="od-metrics"></div><div class="od-dashboard-grid"><section class="od-card od-wide"><div class="od-card-heading"><div><h3>Monthly expenses</h3><p>Fuel and recorded maintenance costs · last 6 months</p></div></div><div id="odMonthlyChart" class="od-chart"></div></section><section class="od-card"><div class="od-card-heading"><div><h3>Expense breakdown</h3><p>Based on saved records</p></div></div><div id="odBreakdown" class="od-breakdown"></div></section><section class="od-card"><div class="od-card-heading"><div><h3>Quick access</h3><p>Continue managing your motorcycle</p></div></div><div class="od-shortcuts"><button type="button" data-od-go="fuel">⛽ <span><strong>Fuel Analytics</strong><small>Refills, fuel prices and economy</small></span>→</button><button type="button" data-od-go="tracker">⚙ <span><strong>Maintenance Tracker</strong><small>Service schedule and history</small></span>→</button><button type="button" data-od-go="checklist">☑ <span><strong>New Owner Checklist</strong><small>Inspection and setup checklist</small></span>→</button></div></section><section class="od-card od-wide"><div class="od-card-heading"><div><h3>Recent activity</h3><p>Combined fuel and maintenance timeline</p></div><span id="odRecordCount" class="od-muted"></span></div><div id="odTimeline" class="od-timeline"></div></section></div><p class="od-privacy"><strong>Privacy:</strong> This dashboard reads records already saved in this browser. It does not upload or publish your entries. Export backups before clearing browser data or changing devices.</p>';
        workspace.appendChild(root);
        root.addEventListener("click", event => {
            const button = event.target.closest("[data-od-go]");
            if (!button) return;
            const key = button.dataset.odGo;
            if (key === "fuel") window.openER175FuelTracker?.();
            else {
                window.er175OwnerView = key;
                if (typeof switchTab === "function") switchTab("manual");
                if (typeof openManualSection === "function") openManualSection("new-owner-checklist");
                if (typeof renderNewOwnerChecklist === "function") renderNewOwnerChecklist();
                window.er175SetSidebarActive?.(key);
            }
        });
    }
    function monthKey(date) { return String(date || "").slice(0,7); }
    async function render() {
        mount();
        const root = document.getElementById("er175DashboardApp");
        if (!root) return;
        const fuel = readFuel(), maintenance = await readMaintenance();
        const all = records(fuel, maintenance);
        const fuelCost = fuel.reduce((s,x)=>s+(Number(x.totalCost)||0),0);
        const serviceCost = maintenance.reduce((s,x)=>s+(Number(x.cost)||0),0);
        const latestOdo = Math.max(0,...fuel.map(x=>Number(x.odometer)||0),...maintenance.map(x=>Number(x.odometer)||0),Number(window.getER175CurrentOdometer?.())||0);
        const total = fuelCost + serviceCost;
        const metrics = [
            ["Current mileage",latestOdo?latestOdo.toLocaleString("en-PH")+" km":"Not set","Highest saved odometer"],
            ["Fuel expenses",money(fuelCost),fuel.length+" refueling records"],
            ["Maintenance expenses",money(serviceCost),maintenance.length+" service records"],
            ["Total recorded expenses",money(total),fuel.length+maintenance.length+" combined records"]
        ];
        document.getElementById("odMetrics").innerHTML = metrics.map(([label,value,hint])=>'<article class="od-metric"><span>'+label+'</span><strong>'+value+'</strong><small>'+hint+'</small></article>').join("");
        const now = new Date(), months = [];
        for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);months.push({key:d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"),label:d.toLocaleDateString("en-PH",{month:"short"}) ,fuel:0,service:0});}
        const monthMap = new Map(months.map(x=>[x.key,x]));
        fuel.forEach(x=>{const m=monthMap.get(monthKey(x.date));if(m)m.fuel+=Number(x.totalCost)||0;});
        maintenance.forEach(x=>{const m=monthMap.get(monthKey(x.date));if(m)m.service+=Number(x.cost)||0;});
        const max = Math.max(1,...months.map(x=>x.fuel+x.service));
        document.getElementById("odMonthlyChart").innerHTML = months.map(m=>{const f=m.fuel/max*100,s=m.service/max*100;return '<div class="od-chart-column"><div class="od-chart-total">'+(m.fuel+m.service?money(m.fuel+m.service):"—")+'</div><div class="od-chart-stack"><span class="od-chart-fuel" style="height:'+f+'%"></span><span class="od-chart-service" style="height:'+s+'%"></span></div><small>'+m.label+'</small></div>';}).join("");
        document.getElementById("odBreakdown").innerHTML = '<div class="od-breakdown-row"><span><i class="od-dot fuel"></i>Fuel</span><strong>'+money(fuelCost)+'</strong></div><div class="od-breakdown-row"><span><i class="od-dot service"></i>Maintenance &amp; service</span><strong>'+money(serviceCost)+'</strong></div><div class="od-breakdown-total"><span>Total</span><strong>'+money(total)+'</strong></div><div class="od-legend"><span>Fuel</span><span>Maintenance</span></div>';
        document.getElementById("odRecordCount").textContent = all.length+" records";
        document.getElementById("odTimeline").innerHTML = all.length ? all.slice(0,8).map(x=>'<article class="od-activity"><span class="od-activity-icon '+(x.kind==="Fuel"?"fuel":"service")+'">'+(x.kind==="Fuel"?"⛽":"⚙")+'</span><div><strong>'+esc(x.title)+'</strong><small>'+esc(x.kind)+' · '+esc(dateText(x.date))+(x.odometer?" · "+x.odometer.toLocaleString("en-PH")+" km":"")+'</small>'+(x.detail?'<p>'+esc(x.detail)+'</p>':"")+'</div>'+(x.cost?'<b>'+money(x.cost)+'</b>':"")+'</article>').join("") : '<div class="od-empty"><strong>Your ownership timeline starts here.</strong><p>Add a fuel-up or maintenance record to see your activity and expenses summarized.</p></div>';
    }
    window.openER175OwnershipDashboard = () => {
        mount();
        document.body.classList.add("er175-sidebar-ready");
        document.getElementById("er175AppShell")?.classList.add("er175-owner-mode","er175-dashboard-mode");
        window.er175SetSidebarActive?.("dashboard");
        render();
    };
    document.addEventListener("DOMContentLoaded",()=>{if(document.getElementById("er175Workspace"))mount();});
    if(document.readyState!=="loading")mount();
})();
