(function () {
  const HOLD_MS = 3000; /* private long-press — not advertised publicly */
  const MOVE_PX = 12;

  function $(id) {
    return document.getElementById(id);
  }

  function boot() {
    const stage = $("portraitStage");
    const explain = $("sealExplain");
    // Legacy sealExplain popup retired — master About/Info hero panel owns content
    function hideExplain() {
      if (explain) explain.hidden = true;
    }
    if (explain) {
      explain.hidden = true;
      explain.setAttribute("hidden", "");
    }
    var explainClose = $("sealExplainClose");
    if (explainClose) explainClose.addEventListener("click", hideExplain);

    function openInfo(key) {
      hideExplain();
      if (window.__tcardInfoHero && typeof window.__tcardInfoHero.open === "function") {
        window.__tcardInfoHero.open(key);
        return;
      }
      // Fallback if card.js not ready
      var face = $("travelerFace");
      var panel = $("aboutTravelerPanel");
      if (face && panel) {
        face.classList.add("is-about-open");
        panel.hidden = false;
        panel.classList.add("is-open");
      }
    }

    const seals = [
      { id: "unitySealBtn", key: "unity" },
      { id: "cpSealBtn", key: "cognition" },
      { id: "mxSealBtn", key: "maxwellian" },
    ];

    seals.forEach(function (s) {
      const el = $(s.id);
      if (!el) return;
      el.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        openInfo(s.key);
      });
    });

    // Portrait press-and-hold → owner face (discovery only, NOT auth)
    if (!stage) return;
    let timer = null;
    let startX = 0;
    let startY = 0;
    let holding = false;

    function clearHold() {
      holding = false;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function onDown(ev) {
      hideExplain();
      const pt = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      startX = pt.clientX;
      startY = pt.clientY;
      holding = true;
      timer = setTimeout(function () {
        if (!holding) return;
        clearHold();
        // Long-press face → Traveler Workspace (no PIN). ED via workspace button.
        if (window.__cteWorkspace && typeof window.__cteWorkspace.open === "function") {
          window.__cteWorkspace.open();
        } else if (window.__tcardNav && window.__tcardNav.showOwner) {
          window.__tcardNav.showOwner();
        }
      }, HOLD_MS);
    }

    function onMove(ev) {
      if (!holding) return;
      const pt = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      const dx = Math.abs(pt.clientX - startX);
      const dy = Math.abs(pt.clientY - startY);
      if (dx > MOVE_PX || dy > MOVE_PX) clearHold();
    }

    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointerup", clearHold);
    stage.addEventListener("pointercancel", clearHold);
    stage.addEventListener("pointerleave", clearHold);
    stage.addEventListener("pointermove", onMove);
    // prevent callout on long press iOS
    stage.style.webkitUserSelect = "none";
    stage.style.userSelect = "none";
    stage.style.touchAction = "manipulation";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
