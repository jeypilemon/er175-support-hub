/* DIY guide detail modal with in-filter Previous/Next navigation. */
(() => {
    let modal;
    let previousFocus = null;
    let activeIndex = -1;
    function visibleGuideIndices() {
        const indices = window.__ER175_VISIBLE_GUIDE_INDICES;
        return Array.isArray(indices) && indices.length ? indices : (Array.isArray(troubleshootData) ? troubleshootData.map((_, i) => i) : []);
    }
    function ensureModal() {
        if (modal) return modal;
        modal = document.createElement("div");
        modal.className = "troubleshoot-guide-modal";
        modal.id = "troubleshootGuideModal";
        modal.setAttribute("aria-hidden", "true");
        modal.innerHTML = `<div class="troubleshoot-guide-backdrop" data-close-guide></div>
        <section class="troubleshoot-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="troubleshootGuideTitle" tabindex="-1">
            <header class="troubleshoot-guide-header"><div class="troubleshoot-guide-heading"><span class="troubleshoot-guide-kicker" id="troubleshootGuideCategory"></span><h2 id="troubleshootGuideTitle"></h2></div><button class="troubleshoot-guide-close" type="button" aria-label="Close guide" data-close-guide>×</button></header>
            <div class="troubleshoot-guide-body" id="troubleshootGuideBody"></div>
            <footer class="troubleshoot-guide-footer"><button type="button" class="troubleshoot-guide-nav" id="troubleshootGuidePrevious">← Previous</button><span class="troubleshoot-guide-position" id="troubleshootGuidePosition" aria-live="polite"></span><button type="button" class="troubleshoot-guide-nav" id="troubleshootGuideNext">Next →</button></footer>
        </section>`;
        document.body.appendChild(modal);
        modal.querySelectorAll("[data-close-guide]").forEach(el => el.addEventListener("click", closeTroubleshootGuide));
        modal.querySelector("#troubleshootGuidePrevious").addEventListener("click", () => moveGuide(-1));
        modal.querySelector("#troubleshootGuideNext").addEventListener("click", () => moveGuide(1));
        document.addEventListener("keydown", event => {
            if (!modal.classList.contains("is-open")) return;
            if (event.key === "Escape") closeTroubleshootGuide();
            if (event.key === "ArrowLeft") moveGuide(-1);
            if (event.key === "ArrowRight") moveGuide(1);
            if (event.key === "Tab") {
                const focusable = [...modal.querySelectorAll("button:not([disabled]),a[href],[tabindex]:not([tabindex='-1'])")];
                if (!focusable.length) return;
                const first = focusable[0], last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
                else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
            }
        });
        return modal;
    }
    function renderGuide(index, direction = "open") {
        const item = troubleshootData[Number(index)];
        if (!item) return;
        activeIndex = Number(index);
        const root = ensureModal(), indices = visibleGuideIndices(), position = indices.indexOf(activeIndex);
        const title = String(item["Known Issue"] || "Untitled guide"), category = String(item["Tags"] || "General");
        const solution = String(item["Possible Solution"] || "").trim();
        root.querySelector("#troubleshootGuideTitle").textContent = title;
        root.querySelector("#troubleshootGuideCategory").textContent = category;
        root.querySelector("#troubleshootGuideBody").innerHTML = solution
            ? `<section class="troubleshoot-guide-section"><h3>🔧 Possible Solution</h3><div class="solution-box"><div class="solution-text">${typeof linkifySolution === "function" ? linkifySolution(solution) : escapeHTML(solution).replace(/\n/g, "<br>")}</div></div></section>`
            : `<div class="troubleshoot-guide-empty">No solution details have been added to this guide yet.</div>`;
        root.querySelector("#troubleshootGuidePrevious").disabled = position <= 0;
        root.querySelector("#troubleshootGuideNext").disabled = position < 0 || position >= indices.length - 1;
        root.querySelector("#troubleshootGuidePosition").textContent = position >= 0 ? `${position + 1} of ${indices.length}` : "";
        window.trackER175Event?.(direction === "open" ? "troubleshooting_guide_opened" : "troubleshooting_guide_navigated", {
            guide: title.slice(0, 100), category: category.slice(0, 80), direction
        });
    }
    function moveGuide(step) {
        if (activeIndex < 0) return;
        const indices = visibleGuideIndices(), position = indices.indexOf(activeIndex), nextPosition = position + step;
        if (position < 0 || nextPosition < 0 || nextPosition >= indices.length) return;
        renderGuide(indices[nextPosition], step > 0 ? "next" : "previous");
        modal.querySelector(".troubleshoot-guide-body").scrollTop = 0;
        modal.querySelector(step > 0 ? "#troubleshootGuideNext" : "#troubleshootGuidePrevious").focus();
    }
    window.openTroubleshootGuide = function(index) {
        if (!troubleshootData[Number(index)]) return;
        const root = ensureModal();
        previousFocus = document.activeElement;
        renderGuide(Number(index), "open");
        root.classList.add("is-open");
        root.setAttribute("aria-hidden", "false");
        document.body.classList.add("troubleshoot-guide-open");
        root.querySelector(".troubleshoot-guide-dialog").focus();
    };
    window.closeTroubleshootGuide = function() {
        if (!modal || !modal.classList.contains("is-open")) return;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("troubleshoot-guide-open");
        activeIndex = -1;
        if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
    };
    document.addEventListener("click", event => {
        const card = event.target.closest("[data-guide-index]");
        if (card && card.closest("#products")) window.openTroubleshootGuide(card.dataset.guideIndex);
    });
})();