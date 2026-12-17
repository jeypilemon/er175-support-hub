/* New Owner Checklist — dealership release inspection for ER175 owners. */
const NEW_OWNER_CHECKLIST = [
["Fuel & Fluids","Gas tank leak test","Pa-full tank agad bago umalis ng casa; i-check kung may tagas o butas ang tangke at hoses."],
["Fuel & Fluids","Engine oil level","I-check sa dipstick ayon sa manual procedure. Ang 900 mL ay specified capacity, hindi automatic na daming ibubuhos; use the recommended oil grade."],
["Fuel & Fluids","Gear oil check","I-confirm kung may gear oil at kung tama ang level/specification (120 mL refill capacity, subject sa manual procedure)."],
["Fuel & Fluids","Brake fluid & lines","Dapat nasa pagitan ng MIN at MAX ang reservoir level. I-check ang brake hoses at connections kung may tagas."],
["Fuel & Fluids","Fuel gauge accuracy","Magpakarga at obserbahan kung tama ang reading ng fuel gauge; dapat hindi pabago-bago o biglang bumababa ang bars."],
["Fuel & Fluids","Fuel cap & locking mechanism","Buksan at isara ang fuel cap. I-check ang lock, hinge, at rubber seal kung maayos."],
["Fuel & Fluids","Cooling system (if equipped)","Kung liquid-cooled ang variant, i-check ang coolant level at hoses. Huwag maghanap o magdagdag ng coolant kung hindi applicable."],
["Fuel & Fluids","Oil leaks after warm-up","Pagkatapos paandarin at painitin ang makina, silipin ang ilalim ng makina, drain bolt, at paligid kung may bagong tagas."],
["Fuel & Fluids","Fuel hose connections","I-check ang accessible fuel hoses at clamps kung may luwag, bitak, o amoy gasolina."],
["Engine & EFI","Fuel pump prime","Pakinggan ang 2–3 second na ugong ng fuel pump kapag naka-ON ang susi bago i-start."],
["Engine & EFI","Check Engine Light (CEL)","Dapat umiilaw sa self-check at mawala pagkatapos mag-start. Kung nananatili o nagbi-blink, ipa-check sa dealer."],
["Engine & EFI","Cold start test","Paandarin habang malamig pa ang makina. Dapat madaling mag-start at hindi kailangan ng paulit-ulit na pag-crank."],
["Engine & EFI","Hot restart test","Pagkatapos painitin, patayin at i-start ulit. Dapat walang hirap o abnormal na delay sa pag-start."],
["Engine & EFI","Idle & engine noise","Obserbahan ang menor. Dapat stable at walang kakaibang kalansing, katok, o ingay."],
["Engine & EFI","Throttle free play","Pihitin at bitawan ang throttle. Dapat kusa at smooth bumalik, hindi sumasabit."],
["Engine & EFI","Engine response","Dahan-dahang pihitin ang throttle. Dapat smooth ang response at walang hesitation o biglang taas-baba ng RPM."],
["Engine & EFI","Engine stalling","Hayaan naka-idle nang ilang minuto. I-check kung namamatay bigla ang makina."],
["Engine & EFI","Exhaust smoke","Obserbahan ang tambutso habang nag-start at umiinit. Ipa-check kung may tuloy-tuloy na abnormal na usok."],
["Engine & EFI","Exhaust leaks","I-check ang dugtungan ng exhaust pipe at gasket area kung may tagas o kakaibang ticking sound."],
["Engine & EFI","O2 & engine sensors","Dapat snug ang accessible connectors. I-check ang routing ng O2 sensor wire at ilayo sa mainit na tambutso; huwag basta tanggalin ang connector."],
["Engine & EFI","Engine mounting","I-check ang accessible engine mounting bolts kung maayos ang kabit at walang halatang luwag."],
["Engine & EFI","Side-stand engine cut-off (if equipped)","Kung may safety switch, ipa-test kung gumagana ang engine cut-off feature ayon sa owner's manual."],
["Electrical & Electronics","Wirings & sockets","I-check ang accessible fuel sensor, speed sensor, starter motor, ECU plugs, at sockets kung maayos ang kabit at walang nakalaylay na wire."],
["Electrical & Electronics","Battery terminals","Dapat malinis at mahigpit ang terminals. Around 12.6–12.8V ang typical resting voltage ng fully charged 12V lead-acid battery."],
["Electrical & Electronics","Charging system","I-check ang battery voltage bago at habang umaandar. Dapat tumaas above resting voltage kapag nagcha-charge; ipa-verify sa dealer gamit ang meter."],
["Electrical & Electronics","Starter button","I-test nang ilang beses kung consistent ang response at walang delay o intermittent na operation."],
["Electrical & Electronics","Horn, lights & switches","I-test ang headlight, high beam, signal lights, hazard (kung equipped), busina, at lahat ng switches."],
["Electrical & Electronics","Brake light activation","I-test kung umiilaw ang brake light gamit ang front at rear brake nang magkahiwalay."],
["Electrical & Electronics","Dashboard / LCD panel","I-check kung malinaw ang display, walang dead pixels o abnormal na bleeding. Normal ang dark silhouettes ng icons kapag off ang backlight."],
["Electrical & Electronics","Dashboard indicators","I-check ang high beam, signal, neutral (kung equipped), at iba pang indicator lights."],
["Electrical & Electronics","Ignition switch & steering lock","I-test ang OFF/ON positions at steering lock. I-check din ang seat/fuel access locks kung applicable."],
["Electrical & Electronics","USB charging port (if equipped)","Subukang mag-charge ng cellphone para malaman kung gumagana ang port."],
["Electrical & Electronics","Electrical accessories","I-test ang stock accessories gaya ng hazard lights o auxiliary socket kung equipped."],
["Chassis & Safety","Bolts & nuts","I-check ang accessible major bolts: makina, tambutso, stands, rack, at fairings. Huwag basta higpitan nang sobra."],
["Chassis & Safety","Brakes & caliper bolts","Ipa-check kung maayos at secure ang front at rear caliper bolts. Huwag galawin kung walang tamang tools/spec."],
["Chassis & Safety","Brake lever free play","I-check ang lever travel at resistance. Hindi dapat sobrang luwag, sobrang tigas, o lumalapat sa grip."],
["Chassis & Safety","Brake disc condition","Tingnan kung may malalim na gasgas, uka, contamination, o visible defect ang front at rear disc."],
["Chassis & Safety","Brake pad installation","Silipin kung maayos ang pagkakaupo ng brake pads at walang obvious installation issue."],
["Chassis & Safety","Tires & PSI","I-check ang cold tire pressure ayon sa owner's manual o vehicle label; huwag umasa sa generic PSI kung iba ang manufacturer spec."],
["Chassis & Safety","Tire manufacturing date","I-check ang DOT date code at kung may cracks, deformities, o ibang visible defects ang gulong."],
["Chassis & Safety","Wheel rims","Tingnan kung may yupi, bitak, o manufacturing defects ang mags."],
["Chassis & Safety","Valve stems","I-check kung may bitak o luwag ang pito; puwedeng lagyan ng soapy water para makita kung may singaw."],
["Chassis & Safety","Wheel alignment","Tingnan kung pantay ang alignment ng front at rear wheels; i-confirm sa safe road test."],
["Chassis & Safety","Wheel bearings","Kung safely nakaangat, ipa-check kung may abnormal play o magaspang na ikot ang gulong."],
["Chassis & Safety","Suspension","I-check kung may tagas ng langis sa shocks at kung may abnormal na katok o sobrang lambot/tigas."],
["Chassis & Safety","Rear suspension mounting","I-check ang accessible upper at lower shock mounting points kung maayos ang pagkakakabit."],
["Chassis & Safety","Steering & wheel play","I-kabig ang manibela pakaliwa/pakanan. Dapat walang lagutok, sabit, wobble, o abnormal na play."],
["Chassis & Safety","Center stand & side stand","I-check ang spring tension, stability, at kung maayos bumabalik/retract ang stands."],
["Chassis & Safety","Steering lock","I-kabig nang todo pakaliwa at pakanan at i-test kung gumagana ang steering lock."],
["Chassis & Safety","Mirrors","I-check kung mahigpit at adjustable ang side mirrors at malinaw ang view."],
["Body & Accessories","Fairings & panels","I-inspect kung may gasgas, awang, hindi pantay na gaps, o maluwag na clips/tabs."],
["Body & Accessories","Handlebar alignment","I-check kung centered ang manibela kapag tuwid ang front wheel."],
["Body & Accessories","Windshield installation","I-check ang mounting bolts, rubber washers, alignment, at kung may cracks."],
["Body & Accessories","Seat condition","I-check ang tahi, upholstery, fit, at kung maayos ang locking mechanism."],
["Body & Accessories","Seat lock & compartment","Buksan at isara ang upuan nang ilang beses. Dapat smooth ang latch at walang sabit."],
["Body & Accessories","Rear rack","I-check kung mahigpit ang mounting bolts at walang abnormal na galaw."],
["Body & Accessories","Footrests","I-check ang rider at passenger footrests kung secure at maayos ang folding mechanism."],
["Body & Accessories","License plate bracket","Siguraduhing maayos ang pagkakakabit at walang sagabal sa ilaw o ibang components."],
["Body & Accessories","Keys & locks","I-test ang dalawang susi sa ignition at iba pang applicable locks."],
["CVT & Drivetrain","CVT sound check","Pakinggan kung may kakaibang kalampag, grinding, scraping, o vibration pag-arangkada."],
["CVT & Drivetrain","Initial acceleration","I-check kung smooth ang takeoff at walang sobrang vibration, jerking, o hesitation."],
["CVT & Drivetrain","CVT engagement","Pakinggan kung may grinding o rattling habang kumakagat ang CVT."],
["CVT & Drivetrain","Rear wheel rotation","Kapag patay ang makina at safely nakaangat, ipa-check kung may abnormal resistance o grinding."],
["CVT & Drivetrain","Final drive noise","Pakinggan kung may kakaibang whining o grinding sound mula sa rear transmission area."],
["CVT & Drivetrain","Belt cover","I-check kung may damage, kulang na bolts, o hindi maayos na kabit ang CVT cover."],
["Road Test","Initial takeoff","Sa ligtas na test area, i-check kung walang sobrang vibration, jerking, o hesitation sa unang arangkada."],
["Road Test","Low-speed handling","I-check kung stable ang motor kahit mabagal ang takbo."],
["Road Test","Straight-line tracking","Dapat hindi kusang kumakabig pakaliwa o pakanan sa patag at ligtas na daan."],
["Road Test","Front brake test","I-test ang front brake sa mababang speed; dapat progressive ang kapit at walang grinding o kakaibang pulsing."],
["Road Test","Rear brake test","I-test ang rear brake sa mababang speed; dapat maayos ang response at walang abnormal na ingay."],
["Road Test","Suspension test","Dumaan sa maliit na lubak nang dahan-dahan; pakinggan kung may katok o kalampag."],
["Road Test","Handlebar vibration","I-check kung may sobrang vibration sa normal riding speed/RPM."],
["Road Test","Throttle release","Pag binitiwan ang throttle, dapat normal ang balik ng RPM at walang sabit."],
["Road Test","Acceleration","Dapat walang biglang pagkawala ng power, hesitation, o abnormal na engine noise."],
["Road Test","Instrument panel","I-check kung may unexpected warning lights habang tumatakbo."],
["Road Test","Post-ride inspection","Pagkatapos ng test ride, i-check ulit kung may tagas, kakaibang amoy, o maluwag na components."],
["Docs & Freebies","Chassis & engine numbers","I-match ang stamped chassis at engine numbers sa Sales Invoice at release documents."],
["Docs & Freebies","Odometer reading","I-record ang mileage bago i-release. Magtanong kung unusually high at humingi ng explanation."],
["Docs & Freebies","Sales invoice","I-verify ang model, color, chassis number, engine number, at purchase amount."],
["Docs & Freebies","Included items & keys","I-confirm ang 2 susi, owner's manual, chassis number cover, windshield garnish, stickers, at iba pang promised inclusions."],
["Docs & Freebies","Warranty booklet","I-confirm ang warranty coverage, exclusions, service requirements, at proseso ng warranty claims."],
["Docs & Freebies","Pre-delivery inspection (PDI)","I-confirm kung na-check ng dealership ang motor bago i-release at humingi ng PDI confirmation kung available."],
["Docs & Freebies","Warranty & OR/CR timeline","I-confirm ang unang change oil/service schedule (manual/dealer guidance; commonly 300–500 km) at expected OR/CR release timeline."],
["Docs & Freebies","Free service inclusions","I-confirm kung may free labor, service intervals, at kung kasama ang consumables."],
["Docs & Freebies","Contact information","I-save ang contact number ng dealership, service department, at warranty personnel."],
["Defect Documentation","Fairing scratches","Kunan ng photo ang anumang gasgas sa body panels at fairings bago umalis."],
["Defect Documentation","Paint imperfections","I-document ang discoloration, uneven paint, o visible factory defects."],
["Defect Documentation","LCD defects","I-document ang dead pixels, abnormal display, o unusual light bleeding."],
["Defect Documentation","Panel alignment","Kunan ng photo ang uneven gaps, misaligned panels, o loose clips."],
["Defect Documentation","Rubber components","I-check kung may punit, bitak, o missing rubber parts."],
["Defect Documentation","Missing hardware","I-document kung may kulang na bolts, clips, o accessories."],
["Defect Documentation","Unusual noises","I-video o i-record kung may kakaibang ingay sa makina o CVT."],
["Defect Documentation","Warning indicators","I-document kung may abnormal warning lights o electrical issues."],
["Defect Documentation","Dealer acknowledgment","Ipa-record sa dealership ang lahat ng defects at ang napagkasunduang corrective action bago pumirma ng final acceptance."]
];

const NEW_OWNER_CHECKLIST_STORAGE_KEY = "er175NewOwnerChecklist:v1";

function getNewOwnerChecklistProgress() {
    try { return JSON.parse(localStorage.getItem(NEW_OWNER_CHECKLIST_STORAGE_KEY) || "{}"); }
    catch (_) { return {}; }
}

function saveNewOwnerChecklistProgress(progress) {
    try { localStorage.setItem(NEW_OWNER_CHECKLIST_STORAGE_KEY, JSON.stringify(progress)); }
    catch (_) { /* Checklist remains usable if storage is unavailable. */ }
}

function renderNewOwnerChecklistItems() {
    const content = document.getElementById("newOwnerPanel");
    if (!content) return;

    const query = String(searchQuery || "").trim().toLowerCase();
    const progress = getNewOwnerChecklistProgress();
    const groups = [...new Set(NEW_OWNER_CHECKLIST.map(item => item[0]))];
    const filtered = NEW_OWNER_CHECKLIST.filter(([group, title, note]) =>
        !query || (group + " " + title + " " + note).toLowerCase().includes(query)
    );
    const checkedCount = NEW_OWNER_CHECKLIST.filter((_, index) => progress[index]).length;
    const percent = Math.round((checkedCount / NEW_OWNER_CHECKLIST.length) * 100);

    if (!filtered.length) {
        content.innerHTML = '<div class="empty-state">Walang checklist item na tumugma sa search mo.</div>';
        return;
    }

    const cards = groups.map(group => {
        const items = filtered.map((item, index) => ({ item, index: NEW_OWNER_CHECKLIST.indexOf(item) }))
            .filter(entry => entry.item[0] === group);
        if (!items.length) return "";
        const groupChecked = items.filter(entry => progress[entry.index]).length;
        return `
            <section class="new-owner-group">
                <div class="new-owner-group-heading">
                    <h3>${escapeHTML(group)}</h3>
                    <span>${groupChecked}/${items.length} checked</span>
                </div>
                <div class="new-owner-items">
                    ${items.map(({ item, index }) => `
                        <label class="new-owner-item ${progress[index] ? "is-checked" : ""}">
                            <input type="checkbox" data-checklist-index="${index}" ${progress[index] ? "checked" : ""}>
                            <span class="new-owner-item-copy">
                                <strong>${escapeHTML(item[1])}</strong>
                                <small>${escapeHTML(item[2])}</small>
                            </span>
                        </label>
                    `).join("")}
                </div>
            </section>`;
    }).join("");

    content.innerHTML = `
        <section class="new-owner-intro">
            <div class="new-owner-intro-copy">
                <span class="new-owner-kicker">BEFORE YOU LEAVE THE CASA</span>
                <h2>New Owner Checklist</h2>
                <p>Gamitin itong guide para ma-inspect ang motor bago tanggapin. I-check ang bawat item at i-document agad ang anumang defect.</p>
            </div>
            <div class="new-owner-progress" aria-live="polite">
                <div class="new-owner-progress-top"><strong>${checkedCount} / ${NEW_OWNER_CHECKLIST.length}</strong><span>${percent}% complete</span></div>
                <div class="new-owner-progress-track"><span style="width:${percent}%"></span></div>
            </div>
            <div class="new-owner-actions">
                <button type="button" class="new-owner-action new-owner-print" id="printNewOwnerChecklist">Print / Save PDF</button>
                <button type="button" class="new-owner-action new-owner-reset" id="resetNewOwnerChecklist">Reset checks</button>
            </div>
        </section>
        <div class="owner-log-privacy"><strong>Storage notice:</strong> Your checklist progress is saved only in this browser on this device. Clearing this site’s browser data/storage, uninstalling or resetting the browser, or using a different device/browser may erase it. Export/backup is not available for checklist progress yet.</div>
        <div class="new-owner-notice"><strong>Important:</strong> Road test only with dealership permission, proper riding gear, and a safe test area. Huwag mag-disassemble o mag-adjust ng safety-critical parts yourself; ipa-check sa dealer/mechanic.</div>
        <div class="new-owner-groups">${cards}</div>
        <p class="new-owner-footnote">Your checkmarks are stored in this browser on this device only. Clearing site data/storage can erase them. This is a community inspection guide; always follow the official owner's manual and dealer instructions for model-specific specifications.</p>
    `;

    content.querySelectorAll("[data-checklist-index]").forEach(input => {
        input.addEventListener("change", () => {
            const next = getNewOwnerChecklistProgress();
            next[input.dataset.checklistIndex] = input.checked;
            saveNewOwnerChecklistProgress(next);
            renderNewOwnerChecklist();
        });
    });
    document.getElementById("printNewOwnerChecklist")?.addEventListener("click", printNewOwnerChecklist);
    document.getElementById("resetNewOwnerChecklist")?.addEventListener("click", () => {
        if (!window.confirm("I-reset ang lahat ng checked items?")) return;
        saveNewOwnerChecklistProgress({});
        renderNewOwnerChecklist();
    });
}


function printNewOwnerChecklist() {
    const progress = getNewOwnerChecklistProgress();
    const midpoint = Math.ceil(NEW_OWNER_CHECKLIST.length / 2);
    const escape = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
    const pages = [NEW_OWNER_CHECKLIST.slice(0, midpoint), NEW_OWNER_CHECKLIST.slice(midpoint)];
    const startIndex = [0, midpoint];
    const pageMarkup = pages.map((items, pageIndex) => {
        let previousGroup = "";
        const content = items.map((item, localIndex) => {
            const globalIndex = startIndex[pageIndex] + localIndex;
            const groupHeading = item[0] !== previousGroup ? (previousGroup = item[0], `<h3 class="group-title">${escape(item[0])}</h3>`) : "";
            return `${groupHeading}<div class="check-item"><span class="box">${progress[globalIndex] ? "✓" : ""}</span><div><strong>${escape(item[1])}</strong><small>${escape(item[2])}</small></div></div>`;
        }).join("");
        return `<section class="print-page"><header class="print-header"><div><span>ER175 SUPPORT HUB · MOTORSTAR EASYRIDE 175A FI</span><h1>New Owner Inspection Checklist</h1><p>Before accepting your motorcycle from the dealership</p></div><div class="page-number">PAGE ${pageIndex + 1} OF 2</div></header><div class="details"><span>Owner: __________________________________</span><span>Date: __________________</span><span>Odometer: ______________ km</span></div><div class="check-columns">${content}</div>${pageIndex === 1 ? '<div class="remarks"><strong>Defects / remarks / dealer commitments:</strong><div></div><div></div></div>' : ""}<footer>Check each item and document defects with photos. Follow the official owner’s manual and dealer instructions. Road test only with dealer permission, proper riding gear, and a safe area. Do not disassemble or adjust safety-critical components yourself.</footer></section>`;
    }).join("");
    const popup = window.open("", "_blank", "width=1000,height=800");
    if (!popup) {
        alert("Your browser blocked the print window. Allow pop-ups for this site, then try again.");
        return;
    }
    popup.document.open();
    popup.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ER175 New Owner Checklist</title><style>
        @page{size:A4 portrait;margin:9mm}
        *{box-sizing:border-box}body{margin:0;color:#17202a;font-family:Arial,Helvetica,sans-serif}
        .print-page{height:279mm;position:relative;page-break-after:always;break-after:page;padding:0 0 13mm}
        .print-page:last-child{page-break-after:auto;break-after:auto}
        .print-header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #c92335;padding-bottom:7px}
        .print-header span{font-size:7px;letter-spacing:1px;font-weight:700;color:#a21d2d}
        h1{font-size:19px;margin:4px 0 2px}.print-header p{font-size:9px;margin:0;color:#5d6872}
        .page-number{font-size:8px;font-weight:700;color:#66717c;white-space:nowrap}
        .details{display:flex;justify-content:space-between;gap:12px;font-size:8px;padding:8px 0 9px;border-bottom:1px solid #d9dee3}
        .check-columns{columns:2;column-gap:8mm;column-fill:balance;padding-top:7px}
        .group-title{font-size:9px;margin:7px 0 4px;padding:3px 5px;background:#eef1f4;border-left:2px solid #c92335;break-after:avoid}
        .check-item{display:flex;gap:5px;align-items:flex-start;margin:0 0 5px;break-inside:avoid}
        .box{width:9px;height:9px;border:1px solid #69737d;flex:0 0 9px;font-size:8px;line-height:8px;text-align:center}
        .check-item strong{display:block;font-size:7.2px;line-height:1.2}
        .check-item small{display:block;font-size:6.4px;line-height:1.22;color:#4f5962;margin-top:1px}
        .remarks{margin-top:8px;font-size:7px}.remarks div{height:16px;border-bottom:1px solid #aeb7bf}
        footer{position:absolute;bottom:0;left:0;right:0;border-top:1px solid #cbd1d7;padding-top:5px;font-size:6.3px;line-height:1.25;color:#58636d}
        .print-actions{position:sticky;top:0;padding:10px;background:#17202a;color:white;text-align:center;font-size:13px;z-index:2}
        .print-actions button{border:0;border-radius:6px;padding:8px 14px;margin-left:10px;background:#c92335;color:white;font-weight:700;cursor:pointer}
        @media print{.print-actions{display:none}.print-page{height:279mm}}
        @media screen{body{background:#e9edf1}.print-page{width:210mm;margin:12px auto;background:white;padding:8mm;box-shadow:0 2px 12px #0002}.print-actions{margin-bottom:12px}}
    </style></head><body><div class="print-actions">Print dialog will open automatically. Choose <strong>Save as PDF</strong> to download a PDF.<button onclick="window.print()">Print / Save PDF</button></div>${pageMarkup}<script>window.addEventListener("load",()=>setTimeout(()=>window.print(),350));<\/script></body></html>`);
    popup.document.close();
}
