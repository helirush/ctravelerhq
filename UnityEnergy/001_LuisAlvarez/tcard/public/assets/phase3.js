(function () {
  const HOLD_MS = 3500;
  const MOVE_PX = 12;

  function $(id) {
    return document.getElementById(id);
  }

  function boot() {
    const stage = $("portraitStage");
    const explain = $("sealExplain");
    const explainTitle = $("sealExplainTitle");
    const explainBody = $("sealExplainBody");
    const explainClose = $("sealExplainClose");

    function showExplain(title, body) {
      if (!explain) return;
      if (explainTitle) explainTitle.textContent = title;
      if (explainBody) explainBody.textContent = body;
      explain.hidden = false;
    }

    function hideExplain() {
      if (explain) explain.hidden = true;
    }

    if (explainClose) explainClose.addEventListener("click", hideExplain);

    const seals = [
      {
        id: "unitySealBtn",
        title: "Unity Energy",
        body: "Enterprise identity of this tCard. Unity is the dominant seal. Final U + three-phase-bar artwork pending Founder delivery — provisional mark shown.",
      },
      {
        id: "cpSealBtn",
        title: "Cognition Partner",
        body: "Cognition Partner is the human–AI partnership product. On a public tCard this mark is subordinate to Unity and opens a short explanation only — not a private partner session.",
      },
      {
        id: "mxSealBtn",
        title: "Maxwellian AI",
        body: "Maxwellian Network mark. Subordinate capability identity under Unity on traveler cards. Final logo placement awaits Founder-supplied assets.",
      },
    ];

    seals.forEach(function (s) {
      const el = $(s.id);
      if (!el) return;
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        showExplain(s.title, s.body);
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
        if (window.__tcardNav && window.__tcardNav.showOwner) {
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
