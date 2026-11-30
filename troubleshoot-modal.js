/* DIY guide detail modal. Uses the existing guide records unchanged. */
(() => {
 let modal, previousFocus=null;
 function ensureModal() {
  if(modal) return modal;
  modal=document.createElement("div");
  modal.className="troubleshoot-guide-modal";
  modal.id="troubleshootGuideModal";
  modal.setAttribute("aria-hidden","true");
  modal.innerHTML=`<div class="troubleshoot-guide-backdrop" data-close-guide></div>
  <section class="troubleshoot-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="troubleshootGuideTitle" tabindex="-1">
   <header class="troubleshoot-guide-header"><div class="troubleshoot-guide-heading">
    <span class="troubleshoot-guide-kicker" id="troubleshootGuideCategory"></span><h2 id="troubleshootGuideTitle"></h2>
   </div><button class="troubleshoot-guide-close" type="button" aria-label="Close guide" data-close-guide>×</button></header>
   <div class="troubleshoot-guide-body" id="troubleshootGuideBody"></div>
  </section>`;
  document.body.appendChild(modal);
  modal.querySelectorAll("[data-close-guide]").forEach(el=>el.addEventListener("click",closeTroubleshootGuide));
  document.addEventListener("keydown",event=>{
   if(!modal.classList.contains("is-open")) return;
   if(event.key==="Escape") closeTroubleshootGuide();
   if(event.key==="Tab") {
    const focusable=[...modal.querySelectorAll("button:not([disabled]),a[href],[tabindex]:not([tabindex='-1'])")];
    if(!focusable.length) return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
   }
  });
  return modal;
 }
 window.openTroubleshootGuide=function(index) {
  const item=troubleshootData[Number(index)];
  if(!item) return;
  const root=ensureModal(),title=String(item["Known Issue"]||"Untitled guide"),category=String(item["Tags"]||"General"),solution=String(item["Possible Solution"]||"").trim();
  root.querySelector("#troubleshootGuideTitle").textContent=title;
  root.querySelector("#troubleshootGuideCategory").textContent=category;
  root.querySelector("#troubleshootGuideBody").innerHTML=solution
   ? `<section class="troubleshoot-guide-section"><h3>🔧 Possible Solution</h3><div class="solution-box"><div class="solution-text">${typeof linkifySolution==="function"?linkifySolution(solution):escapeHTML(solution).replace(/\n/g,"<br>")}</div></div></section>`
   : `<div class="troubleshoot-guide-empty">No solution details have been added to this guide yet.</div>`;
  previousFocus=document.activeElement;root.classList.add("is-open");root.setAttribute("aria-hidden","false");document.body.classList.add("troubleshoot-guide-open");
  root.querySelector(".troubleshoot-guide-dialog").focus();
  if(typeof window.trackER175Event==="function") window.trackER175Event("troubleshooting_guide_opened",{guide:title.slice(0,100),category:category.slice(0,80)});
 };
 window.closeTroubleshootGuide=function() {
  if(!modal||!modal.classList.contains("is-open")) return;
  modal.classList.remove("is-open");modal.setAttribute("aria-hidden","true");document.body.classList.remove("troubleshoot-guide-open");
  if(previousFocus&&typeof previousFocus.focus==="function") previousFocus.focus();
 };
 document.addEventListener("click",event=>{
  const card=event.target.closest("[data-guide-index]");
  if(card&&card.closest("#products")) window.openTroubleshootGuide(card.dataset.guideIndex);
 });
})();