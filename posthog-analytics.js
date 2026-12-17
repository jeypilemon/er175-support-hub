/* ER175 Hub: explicit PostHog usage analytics with browser-level exclusion. */
(() => {
    "use strict";

    const EXCLUSION_KEY = "er175AnalyticsExcluded";
    let excluded = false;

    try {
        excluded = localStorage.getItem(EXCLUSION_KEY) === "1";
    } catch (_) {
        // If storage is unavailable, continue with analytics enabled.
    }

    window.__ER175_ANALYTICS_EXCLUDED = excluded;

    window.trackER175Event = function (eventName, properties = {}) {
        if (
            window.__ER175_ANALYTICS_EXCLUDED ||
            !window.posthog ||
            typeof window.posthog.capture !== "function"
        ) return;

        try {
            window.posthog.capture(eventName, properties);
        } catch (_) {
            // Analytics must never interrupt the website.
        }
    };

    function installExclusionControl() {
        const footerNav = document.querySelector(".footer-legal");
        if (!footerNav || document.getElementById("analyticsOptOutToggle")) return;

        const button = document.createElement("button");
        button.type = "button";
        button.id = "analyticsOptOutToggle";
        button.className = "analytics-optout-button";

        function refreshLabel() {
            const isExcluded = window.__ER175_ANALYTICS_EXCLUDED;
            button.textContent = isExcluded
                ? "Allow analytics on this browser"
                : "Exclude this browser from analytics";
            button.setAttribute("aria-pressed", String(isExcluded));
        }

        button.addEventListener("click", () => {
            const nextExcluded = !window.__ER175_ANALYTICS_EXCLUDED;

            try {
                if (nextExcluded) {
                    localStorage.setItem(EXCLUSION_KEY, "1");
                } else {
                    localStorage.removeItem(EXCLUSION_KEY);
                }
            } catch (_) {
                // The exclusion cannot persist if browser storage is blocked.
            }

            window.__ER175_ANALYTICS_EXCLUDED = nextExcluded;
            refreshLabel();
            window.location.reload();
        });

        refreshLabel();
        footerNav.appendChild(button);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", installExclusionControl, { once: true });
    } else {
        installExclusionControl();
    }

    // Do not load PostHog at all when this browser has opted out.
    if (excluded) return;

    // Official PostHog browser snippet. No npm, framework, or build step required.
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep set_config opt_in_capturing opt_out_capturing has_opted_out_capturing has_opted_in_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

    window.posthog.init("phc_xYHM25494QYAYmZCFZE346caLAUh8TCTLhLQMwfE264o", {
        loaded: (posthog) => {
            window.__ER175_POSTHOG_READY = true;
            posthog.capture("er175_analytics_ready", { app: "er175_hub", region: "us" });
        },
        api_host: "https://us.i.posthog.com",
        defaults: "2026-08-30",
        autocapture: false,
        capture_heatmaps: false,
        disable_session_recording: true,
        capture_performance: { web_vitals: true, network_timing: false },
        capture_dead_clicks: false,
        capture_exceptions: false,
        capture_pageview: true,
        capture_pageleave: true,
        respect_dnt: true,
        person_profiles: "identified_only",
        disable_capture_url_hashes: true,
        before_send: (event) => {
            if (!event || !event.properties) return event;
            // Keep paths for page analytics, but do not send URL query strings or fragments.
            ["$current_url", "$initial_current_url", "$referrer"].forEach((key) => {
                const value = event.properties[key];
                if (!value) return;
                try {
                    const url = new URL(value);
                    url.search = "";
                    url.hash = "";
                    event.properties[key] = url.toString();
                } catch (_) {
                    event.properties[key] = "";
                }
            });
            return event;
        }
    });

    // Browser-console diagnostic; does not expose the project token.
    window.er175AnalyticsStatus = function () {
        let dnt = false;
        try { dnt = navigator.doNotTrack === "1" || window.doNotTrack === "1"; } catch (_) {}
        return {
            sdkLoaded: Boolean(window.__ER175_POSTHOG_READY),
            sdkPresent: Boolean(window.posthog),
            excludedBySiteSetting: Boolean(window.__ER175_ANALYTICS_EXCLUDED),
            browserDoNotTrack: dnt,
            optedOutInPostHog: Boolean(window.posthog && window.posthog.has_opted_out_capturing && window.posthog.has_opted_out_capturing())
        };
    };

    // Initial tab view is captured after app scripts have initialized.
    document.addEventListener("DOMContentLoaded", () => {
        const initialTab = typeof currentTab === "string" ? currentTab : "unknown";
        window.trackER175Event("tab_view", { tab: initialTab, source: "initial_load" });
    }, { once: true });
})();

/* Product link clicks: send catalogue label and marketplace only, never the destination URL. */
document.addEventListener("click", (event) => {
    const link = event.target.closest(".card-actions a");
    if (!link) return;

    const card = link.closest(".card");
    const title = card && card.querySelector("h3");
    const label = link.textContent.trim().toLowerCase();
    const marketplace = label.includes("shopee")
        ? "shopee"
        : label.includes("lazada")
            ? "lazada"
            : label.includes("tiktok")
                ? "tiktok_shop"
                : "other";

    window.trackER175Event?.("product_link_clicked", {
        marketplace,
        product_name: title ? title.textContent.trim().slice(0, 100) : "unknown"
    });
});

/* CVT control changes; no user-entered text or numeric selections are sent. */
document.addEventListener("change", (event) => {
    if (!event.target.closest(".cvt-container")) return;
    window.trackER175Event?.("cvt_setting_changed", {
        control: event.target.id || event.target.name || event.target.tagName.toLowerCase()
    });
});
