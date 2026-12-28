(function () {
  var HOLD_MS = 3000;

  function $(id) {
    return document.getElementById(id);
  }

  function openPrivateDesk() {
    try {
      if (window.__cteWorkspace && typeof window.__cteWorkspace.open === "function") {
        window.__cteWorkspace.open();
      }
    } catch (e0) {}

    var root = $("wsRoot");
    if (!root) {
      try { console.warn("[tCard] no #wsRoot"); } catch (e1) {}
      return false;
    }

    root.hidden = false;
    try { root.removeAttribute("hidden"); } catch (e2) {}
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");

    /* cssText cannot set !important reliably — use setProperty */
    var set = function (prop, val) {
      root.style.setProperty(prop, val, "important");
    };
    set("display", "flex");
    set("flex-direction", "column");
    set("visibility", "visible");
    set("opacity", "1");
    set("pointer-events", "auto");
    set("position", "absolute");
    set("z-index", "300");
    set("top", "10px");
    set("right", "10px");
    set("bottom", "10px");
    set("left", "10px");
    set("inset", "10px");
    set("width", "auto");
    set("height", "auto");
    set("max-width", "none");
    set("max-height", "none");
    set("background", "#f3ead8");
    set("border", "1.5px solid #c7a24a");
    set("border-radius", "14px");
    set("box-sizing", "border-box");
    set("overflow", "hidden");

    /* Force real pixel box from the card — avoid 0×0 flex ghosts */
    try {
      var card = document.getElementById("card") || document.querySelector(".card");
      if (card) {
        var r = card.getBoundingClientRect();
        if (r.width > 40 && r.height > 40) {
          set("width", Math.round(r.width - 20) + "px");
          set("height", Math.round(r.height - 20) + "px");
          set("min-width", Math.round(r.width - 20) + "px");
          set("min-height", Math.round(r.height - 20) + "px");
        }
      }
    } catch (eSize) {}

    var body = root.querySelector(".ws-body");
    if (body) {
      body.style.setProperty("display", "block", "important");
      body.style.setProperty("flex", "1 1 auto", "important");
      body.style.setProperty("overflow", "auto", "important");
      body.style.setProperty("min-height", "0", "important");
      body.style.setProperty("visibility", "visible", "important");
      body.style.setProperty("opacity", "1", "important");
    }
    var top = root.querySelector(".ws-top");
    if (top) {
      top.style.setProperty("display", "flex", "important");
      top.style.setProperty("visibility", "visible", "important");
    }

    var home = $("wsHome");
    if (home) {
      home.hidden = false;
      try { home.removeAttribute("hidden"); } catch (e3) {}
      home.style.setProperty("display", "block", "important");
    }
    ["wsActivity", "wsDest", "wsNoteForm", "wsAddDestForm", "wsGuidance", "wsGate"].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      if (id === "wsGate") {
        el.hidden = true;
        return;
      }
      el.hidden = true;
    });

    try {
      var cs = window.getComputedStyle(root);
      console.info("[tCard] private desk OPENED", {
        hidden: root.hidden,
        display: cs.display,
        visibility: cs.visibility,
        opacity: cs.opacity,
        z: cs.zIndex,
        w: cs.width,
        h: cs.height,
      });
    } catch (e4) {}
    return true;
  }

  function bootSeals() {
    var explain = $("sealExplain");
    if (explain) {
      explain.hidden = true;
      explain.setAttribute("hidden", "");
    }
    var explainClose = $("sealExplainClose");
    if (explainClose) {
      explainClose.addEventListener("click", function () {
        if (explain) explain.hidden = true;
      });
    }
    function openInfo(key) {
      if (explain) explain.hidden = true;
      if (window.__tcardInfoHero && typeof window.__tcardInfoHero.open === "function") {
        window.__tcardInfoHero.open(key);
        return;
      }
      var face = $("travelerFace");
      var panel = $("aboutTravelerPanel");
      if (face && panel) {
        face.classList.add("is-about-open");
        panel.hidden = false;
        panel.classList.add("is-open");
      }
    }
    [
      { id: "unitySealBtn", key: "unity" },
      { id: "cpSealBtn", key: "cognition" },
      { id: "mxSealBtn", key: "maxwellian" },
    ].forEach(function (s) {
      var el = $(s.id);
      if (!el) return;
      el.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        openInfo(s.key);
      });
    });
  }

  function bootHold() {
    var btn =
      $("deskHoldLayer") ||
      document.querySelector("#travelerFace .portrait-frame") ||
      $("portraitStage") ||
      $("travelerPortrait");
    if (!btn) {
      console.warn("[tCard] no face trigger");
      return;
    }

    var timer = null;

    function clear() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function down(e) {
      /* ignore seal clicks bubbling (if any) */
      var t = e.target;
      if (t && t.closest && t.closest(".corner-seal, #cpSealBtn, #mxSealBtn, #unitySealBtn")) return;
      var face = $("travelerFace");
      if (
        face &&
        (face.classList.contains("is-details-open") ||
          face.classList.contains("is-about-open") ||
          face.classList.contains("is-action-open"))
      ) {
        return;
      }
      clear();
      timer = setTimeout(function () {
        timer = null;
        openPrivateDesk();
      }, HOLD_MS);
    }

    function up() {
      clear();
    }

    /* Simple button-style press-and-hold — one timer, no move cancel, no dual paths */
    btn.addEventListener("pointerdown", down, { passive: true });
    btn.addEventListener("pointerup", up, { passive: true });
    btn.addEventListener("pointercancel", up, { passive: true });
    /* Do NOT cancel on pointerleave — finger jitter was killing the hold */

    btn.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });

    btn.style.pointerEvents = "auto";
    btn.style.touchAction = "none";
    btn.style.cursor = "pointer";
    btn.style.webkitUserSelect = "none";
    btn.style.userSelect = "none";

    window.__tcardPrivateHold = {
      holdMs: HOLD_MS,
      open: openPrivateDesk,
      forceOpen: openPrivateDesk,
      surface: btn,
    };
    console.info("[tCard] face hold button ready", btn.id || btn.className, HOLD_MS + "ms");
  }

  function boot() {
    bootSeals();
    bootHold();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
