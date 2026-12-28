(function () {
  const HOLD_MS = 3000; /* private long-press — not advertised publicly */
  const MOVE_PX = 14;

  function $(id) {
    return document.getElementById(id);
  }

  function openPrivateWorkspace() {
    // Prefer Traveler Desk; fall back to Emergency Department face
    try {
      if (window.__cteWorkspace && typeof window.__cteWorkspace.open === "function") {
        window.__cteWorkspace.open();
        return true;
      }
    } catch (e0) {}
    try {
      if (window.__tcardNav && typeof window.__tcardNav.showOwner === "function") {
        window.__tcardNav.showOwner();
        return true;
      }
    } catch (e1) {}
    return false;
  }

  function boot() {
    const stage = $("portraitStage");
    const frame = document.querySelector(".face-traveler .portrait-frame") || document.querySelector(".portrait-frame");
    const block = document.querySelector(".face-traveler .portrait-block") || document.querySelector(".portrait-block");
    const canvas = $("travelerPortrait");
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

    // Portrait press-and-hold → private Traveler Workspace (discovery only, NOT auth)
    var targets = [stage, frame, block, canvas].filter(Boolean);
    if (!targets.length) {
      console.warn("[tCard] private workspace long-press: no portrait target");
      return;
    }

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

    function fireOpen() {
      if (!holding) return;
      clearHold();
      // Don't open desk while Contact Information / About overlays are up
      try {
        var face = $("travelerFace");
        if (
          face &&
          (face.classList.contains("is-details-open") ||
            face.classList.contains("is-about-open") ||
            face.classList.contains("is-action-open"))
        ) {
          return;
        }
      } catch (eFace) {}
      var ok = openPrivateWorkspace();
      if (!ok) {
        // workspace.js may still be booting — retry briefly
        var tries = 0;
        var id = setInterval(function () {
          tries += 1;
          if (openPrivateWorkspace() || tries > 20) clearInterval(id);
        }, 50);
      }
    }

    function onDown(ev) {
      if (ev.button != null && ev.button !== 0) return;
      hideExplain();
      const pt = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      startX = pt.clientX;
      startY = pt.clientY;
      holding = true;
      if (timer) clearTimeout(timer);
      timer = setTimeout(fireOpen, HOLD_MS);
    }

    function onMove(ev) {
      if (!holding) return;
      const pt = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      const dx = Math.abs(pt.clientX - startX);
      const dy = Math.abs(pt.clientY - startY);
      if (dx > MOVE_PX || dy > MOVE_PX) clearHold();
    }

    targets.forEach(function (el) {
      try {
        el.style.webkitUserSelect = "none";
        el.style.userSelect = "none";
        el.style.webkitTouchCallout = "none";
        el.style.touchAction = "manipulation";
        el.style.pointerEvents = "auto";
      } catch (eStyle) {}

      el.addEventListener("pointerdown", onDown, { passive: true });
      el.addEventListener("pointerup", clearHold, { passive: true });
      el.addEventListener("pointercancel", clearHold, { passive: true });
      el.addEventListener("pointerleave", clearHold, { passive: true });
      el.addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("touchstart", onDown, { passive: true });
      el.addEventListener("touchend", clearHold, { passive: true });
      el.addEventListener("touchcancel", clearHold, { passive: true });
      el.addEventListener("touchmove", onMove, { passive: true });
      el.addEventListener("mousedown", onDown);
      el.addEventListener("mouseup", clearHold);
      el.addEventListener("mouseleave", clearHold);
      el.addEventListener("mousemove", onMove);
    });

    window.__tcardPrivateHold = {
      holdMs: HOLD_MS,
      open: openPrivateWorkspace,
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
