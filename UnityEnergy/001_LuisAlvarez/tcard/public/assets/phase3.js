(function () {
  /* Private Traveler Desk gate — long-press face (discovery only, NOT auth) */
  var HOLD_MS = 3000;
  var MOVE_PX = 48; /* finger jitter on phones cancels if too tight */

  function $(id) {
    return document.getElementById(id);
  }

  function faceBlocked() {
    var face = $("travelerFace");
    if (!face) return false;
    return (
      face.classList.contains("is-details-open") ||
      face.classList.contains("is-about-open") ||
      face.classList.contains("is-action-open")
    );
  }

  function openPrivateWorkspace() {
    try {
      if (window.__cteWorkspace && typeof window.__cteWorkspace.open === "function") {
        window.__cteWorkspace.open();
        /* confirm desk actually visible */
        var root = $("wsRoot");
        if (root && root.hidden) {
          root.hidden = false;
          root.removeAttribute("hidden");
          root.style.setProperty("display", "flex", "important");
          root.style.setProperty("visibility", "visible", "important");
          root.style.setProperty("opacity", "1", "important");
          root.style.setProperty("pointer-events", "auto", "important");
          root.style.setProperty("z-index", "90", "important");
        }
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
    var explain = $("sealExplain");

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

    /*
     * ONE hold surface only (outer portrait-block).
     * Prior multi-target (stage+frame+canvas) cancelled on pointerleave
     * when the finger micro-moved between nested elements.
     */
    var surface =
      document.querySelector(".face-traveler .portrait-block") ||
      document.querySelector(".portrait-block") ||
      document.querySelector(".face-traveler .portrait-frame") ||
      $("portraitStage") ||
      $("travelerPortrait");

    if (!surface) {
      console.warn("[tCard] private workspace long-press: no portrait surface");
      return;
    }

    var timer = null;
    var holding = false;
    var startX = 0;
    var startY = 0;
    var activePointerId = null;
    var openedThisHold = false;

    function clearHold(reason) {
      holding = false;
      openedThisHold = false;
      activePointerId = null;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      try {
        surface.classList.remove("is-desk-holding");
      } catch (eCls) {}
    }

    function fireOpen() {
      if (!holding || openedThisHold) return;
      if (faceBlocked()) {
        clearHold("blocked-overlay");
        return;
      }
      openedThisHold = true;
      holding = false;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      try {
        surface.classList.remove("is-desk-holding");
      } catch (eCls2) {}

      var ok = openPrivateWorkspace();
      if (!ok) {
        var tries = 0;
        var id = setInterval(function () {
          tries += 1;
          if (openPrivateWorkspace() || tries > 40) clearInterval(id);
        }, 50);
      }
      /* Haptic if available */
      try {
        if (navigator.vibrate) navigator.vibrate(30);
      } catch (eV) {}
    }

    function onPointerDown(ev) {
      if (ev.isPrimary === false) return;
      if (ev.button != null && ev.button !== 0) return;
      if (faceBlocked()) return;
      /* Ignore seal buttons inside frame */
      var t = ev.target;
      if (t && t.closest && t.closest(".corner-seal, .seal-unity-btn, #cpSealBtn, #mxSealBtn, #unitySealBtn")) {
        return;
      }

      hideExplain();
      clearHold("restart");
      holding = true;
      openedThisHold = false;
      activePointerId = ev.pointerId != null ? ev.pointerId : 1;
      startX = ev.clientX;
      startY = ev.clientY;

      try {
        surface.setPointerCapture(activePointerId);
      } catch (eCap) {}

      try {
        surface.classList.add("is-desk-holding");
      } catch (eHold) {}

      timer = setTimeout(fireOpen, HOLD_MS);
    }

    function onPointerMove(ev) {
      if (!holding) return;
      if (activePointerId != null && ev.pointerId != null && ev.pointerId !== activePointerId) return;
      var dx = Math.abs(ev.clientX - startX);
      var dy = Math.abs(ev.clientY - startY);
      if (dx > MOVE_PX || dy > MOVE_PX) clearHold("moved");
    }

    function onPointerUp(ev) {
      if (activePointerId != null && ev.pointerId != null && ev.pointerId !== activePointerId) return;
      try {
        if (activePointerId != null) surface.releasePointerCapture(activePointerId);
      } catch (eRel) {}
      if (!openedThisHold) clearHold("up");
      else {
        holding = false;
        activePointerId = null;
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      }
    }

    /* Do NOT clear on pointerleave — capture owns the gesture */
    function onPointerCancel(ev) {
      if (activePointerId != null && ev.pointerId != null && ev.pointerId !== activePointerId) return;
      clearHold("cancel");
    }

    try {
      surface.style.webkitUserSelect = "none";
      surface.style.userSelect = "none";
      surface.style.webkitTouchCallout = "none";
      surface.style.touchAction = "none"; /* block pan/zoom steal during hold */
      surface.style.pointerEvents = "auto";
      surface.style.position = surface.style.position || "relative";
    } catch (eStyle) {}

    surface.addEventListener("pointerdown", onPointerDown, { passive: true });
    surface.addEventListener("pointermove", onPointerMove, { passive: true });
    surface.addEventListener("pointerup", onPointerUp, { passive: true });
    surface.addEventListener("pointercancel", onPointerCancel, { passive: true });
    /* lostcapture = OS took gesture */
    surface.addEventListener(
      "lostpointercapture",
      function () {
        if (holding && !openedThisHold) clearHold("lostcapture");
      },
      { passive: true }
    );

    /* Fallback for very old WebKit without PointerEvent */
    if (!window.PointerEvent) {
      var touchTimer = null;
      var touchHolding = false;
      var tx = 0;
      var ty = 0;
      surface.addEventListener(
        "touchstart",
        function (ev) {
          if (faceBlocked()) return;
          var pt = ev.touches && ev.touches[0];
          if (!pt) return;
          touchHolding = true;
          tx = pt.clientX;
          ty = pt.clientY;
          if (touchTimer) clearTimeout(touchTimer);
          touchTimer = setTimeout(function () {
            if (!touchHolding) return;
            touchHolding = false;
            holding = true;
            fireOpen();
          }, HOLD_MS);
        },
        { passive: true }
      );
      surface.addEventListener(
        "touchmove",
        function (ev) {
          if (!touchHolding) return;
          var pt = ev.touches && ev.touches[0];
          if (!pt) return;
          if (Math.abs(pt.clientX - tx) > MOVE_PX || Math.abs(pt.clientY - ty) > MOVE_PX) {
            touchHolding = false;
            if (touchTimer) clearTimeout(touchTimer);
            touchTimer = null;
          }
        },
        { passive: true }
      );
      surface.addEventListener(
        "touchend",
        function () {
          touchHolding = false;
          if (touchTimer) clearTimeout(touchTimer);
          touchTimer = null;
        },
        { passive: true }
      );
    }

    /* Context menu on long-press can steal iOS gesture */
    surface.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });

    window.__tcardPrivateHold = {
      holdMs: HOLD_MS,
      open: openPrivateWorkspace,
      surface: surface,
      /* test helper */
      forceOpen: function () {
        holding = true;
        openedThisHold = false;
        fireOpen();
      },
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
