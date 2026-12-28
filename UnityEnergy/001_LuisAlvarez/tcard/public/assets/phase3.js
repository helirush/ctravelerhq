(function () {
  var HOLD_MS = 3000;

  function $(id) {
    return document.getElementById(id);
  }

  function openPrivateDesk() {
    var root = $("wsRoot");
    var card = $("card") || document.querySelector(".card");
    if (!root) {
      try { console.warn("[tCard] no #wsRoot"); } catch (e0) {}
      return false;
    }

    /* CRITICAL: desk was nested under #clerkComPanel (overflow:hidden, 0×0).
       Always mount as direct child of #card before showing. */
    try {
      if (card && root.parentElement !== card) {
        card.appendChild(root);
        console.info("[tCard] reparented #wsRoot under #card");
      }
    } catch (e1) {}

    try {
      if (window.__cteWorkspace && typeof window.__cteWorkspace.open === "function") {
        window.__cteWorkspace.open();
      }
    } catch (e2) {}

    root.hidden = false;
    try { root.removeAttribute("hidden"); } catch (e3) {}
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");

    var set = function (prop, val) {
      root.style.setProperty(prop, val, "important");
    };
    /* Match .p2-panel: fill card face to INSIDE of gold rim */
    set("display", "flex");
    set("flex-direction", "column");
    set("visibility", "visible");
    set("opacity", "1");
    set("pointer-events", "auto");
    set("position", "absolute");
    set("z-index", "300");
    set("top", "0");
    set("right", "5px");
    set("bottom", "0");
    set("left", "5px");
    set("inset", "0 5px 0 5px");
    set("width", "auto");
    set("height", "100%");
    set("min-width", "0");
    set("min-height", "0");
    set("max-width", "none");
    set("max-height", "none");
    set("margin", "0");
    set("background", "#f4efe4");
    set("border", "0");
    set("border-radius", "var(--radius, 22px)");
    set("transform", "scale(0.97)");
    set("transform-origin", "center center");
    set("box-shadow", "none");
    set("box-sizing", "border-box");
    set("overflow", "hidden");

    var body = root.querySelector(".ws-body");
    if (body) {
      body.style.setProperty("display", "block", "important");
      body.style.setProperty("flex", "1 1 auto", "important");
      body.style.setProperty("overflow", "auto", "important");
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
      try { home.removeAttribute("hidden"); } catch (e5) {}
      home.style.setProperty("display", "block", "important");
    }
    ["wsActivity", "wsDest", "wsNoteForm", "wsAddDestForm", "wsGuidance", "wsGate"].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.hidden = true;
    });

    try {
      var cs = window.getComputedStyle(root);
      var br = root.getBoundingClientRect();
      console.info("[tCard] private desk OPENED", {
        parent: root.parentElement && root.parentElement.id,
        hidden: root.hidden,
        display: cs.display,
        w: br.width,
        h: br.height,
      });
    } catch (e6) {}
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
