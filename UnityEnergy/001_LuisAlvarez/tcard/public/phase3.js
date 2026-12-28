(function () {
  var HOLD_MS = 3000;

  function $(id) {
    return document.getElementById(id);
  }

  function openPrivateDesk() {
    /* 1) Prefer workspace API */
    try {
      if (window.__cteWorkspace && typeof window.__cteWorkspace.open === "function") {
        window.__cteWorkspace.open();
      }
    } catch (e0) {}

    /* 2) Always force the desk shell on — no silent failures */
    var root = $("wsRoot");
    if (root) {
      root.hidden = false;
      root.removeAttribute("hidden");
      root.setAttribute("aria-hidden", "false");
      root.style.cssText = [
        "display:flex !important",
        "visibility:visible !important",
        "opacity:1 !important",
        "pointer-events:auto !important",
        "position:absolute !important",
        "z-index:200 !important",
        "inset:10px !important",
        "top:10px !important",
        "right:10px !important",
        "bottom:10px !important",
        "left:10px !important",
        "width:auto !important",
        "height:auto !important",
        "background:#f3ead8 !important",
      ].join(";");
    }

    /* 3) Show home screen if present */
    ["wsHome", "wsActivity", "wsDest", "wsNoteForm", "wsAddDestForm", "wsGuidance"].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      if (id === "wsHome") {
        el.hidden = false;
        el.style.display = "";
      } else {
        el.hidden = true;
      }
    });

    try {
      console.info("[tCard] private desk OPENED", !!root, root && root.hidden);
    } catch (e1) {}
    return !!root;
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
    /* If pointer leaves the face, cancel (finger slid off) */
    btn.addEventListener("pointerleave", up, { passive: true });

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
