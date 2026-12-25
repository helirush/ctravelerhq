(function () {
  const HOLD_MS = 3000; /* private long-press — not advertised publicly */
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
        title: "Unity Energy (www.unityenergy.com)",
        body:
          "Unity Energy is an engineering enterprise focused on understanding how electrical energy behaves inside industrial facilities — beyond the meter, inside the load. We measure energy fields, investigate their behavior, and help enterprises improve how electrical systems operate through evidence: Measure · Manage · Exchange · Optimize.",
      },
      {
        id: "cpSealBtn",
        title: "Cognition Partner",
        body:
          "Cognition Partner is Unity’s human–agentic partnership model. The human remains the Traveler — curiosity, judgment, and direction. The partner helps preserve reasoning, challenge assumptions, and keep understanding continuous so discoveries compound instead of restarting from zero. Cognition Partner was used in the development of Unity Energy Behavior Intelligence. A complete tour of our journey can be found at www.cognitionpartner.ai.",
      },
      {
        id: "mxSealBtn",
        title: "Maxwellian System",
        body:
          "The Maxwellian System is our Agentic Cognition Team Console with the Professor — allowing a human Traveler and partner to assume the role of Human–Agentic Team Director, allowing capability multiplication, while preserving company-critical skills, regardless of employee turnover. The Maxwellian System is an extension of Unity Energy Intelligence.",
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
