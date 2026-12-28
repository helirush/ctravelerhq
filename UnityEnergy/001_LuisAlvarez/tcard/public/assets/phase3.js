(function () {
  var HOLD_MS = 3000;
  var MOVE_PX = 40;

  function $(id) {
    return document.getElementById(id);
  }

  function overlaysOpen() {
    var face = $("travelerFace");
    if (!face) return false;
    return (
      face.classList.contains("is-details-open") ||
      face.classList.contains("is-about-open") ||
      face.classList.contains("is-action-open")
    );
  }

  function forceWsVisible() {
    var root = $("wsRoot");
    if (!root) return false;
    root.hidden = false;
    try {
      root.removeAttribute("hidden");
    } catch (e0) {}
    root.style.setProperty("display", "flex", "important");
    root.style.setProperty("visibility", "visible", "important");
    root.style.setProperty("opacity", "1", "important");
    root.style.setProperty("pointer-events", "auto", "important");
    root.style.setProperty("z-index", "95", "important");
    return true;
  }

  function openDesk() {
    try {
      if (window.__cteWorkspace && typeof window.__cteWorkspace.open === "function") {
        window.__cteWorkspace.open();
      }
    } catch (e1) {}
    forceWsVisible();
    var root = $("wsRoot");
    var ok = !!(root && !root.hidden);
    if (!ok) {
      try {
        if (window.__tcardNav && typeof window.__tcardNav.showOwner === "function") {
          window.__tcardNav.showOwner();
          ok = true;
        }
      } catch (e2) {}
    }
    try {
      console.info("[tCard] private desk open ->", ok);
    } catch (e3) {}
    return ok;
  }

  function bootSeals() {
    var explain = $("sealExplain");
    if (explain) {
      explain.hidden = true;
      explain.setAttribute("hidden", "");
    }
    var explainClose = $("sealExplainClose");
    if (explainClose)
      explainClose.addEventListener("click", function () {
        if (explain) explain.hidden = true;
      });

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
    var surface =
      $("deskHoldLayer") ||
      document.querySelector("#travelerFace .portrait-frame") ||
      $("portraitStage");
    if (!surface) {
      console.warn("[tCard] desk hold: no surface");
      return;
    }

    var timer = null;
    var holding = false;
    var sx = 0;
    var sy = 0;
    var activeId = null;

    function clearTimer() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function stopHold() {
      holding = false;
      activeId = null;
      clearTimer();
    }

    function fireOpen() {
      if (!holding) return;
      stopHold();
      if (overlaysOpen()) return;
      if (openDesk()) return;
      var n = 0;
      var id = setInterval(function () {
        n += 1;
        if (openDesk() || n > 40) clearInterval(id);
      }, 50);
    }

    function onDown(x, y, id) {
      if (overlaysOpen()) return;
      stopHold();
      holding = true;
      activeId = id;
      sx = x;
      sy = y;
      timer = setTimeout(fireOpen, HOLD_MS);
    }

    function onMove(x, y) {
      if (!holding) return;
      if (Math.abs(x - sx) > MOVE_PX || Math.abs(y - sy) > MOVE_PX) stopHold();
    }

    try {
      surface.style.touchAction = "none";
      surface.style.webkitUserSelect = "none";
      surface.style.userSelect = "none";
      surface.style.webkitTouchCallout = "none";
      surface.style.pointerEvents = "auto";
    } catch (eSt) {}

    surface.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });

    if (window.PointerEvent) {
      /* ONE path only — prevents iOS pointerup canceling while finger still down via dual touch+pointer */
      surface.addEventListener(
        "pointerdown",
        function (ev) {
          if (ev.isPrimary === false) return;
          if (ev.button != null && ev.button !== 0) return;
          try {
            surface.setPointerCapture(ev.pointerId);
          } catch (eCap) {}
          onDown(ev.clientX, ev.clientY, ev.pointerId);
        },
        { passive: true }
      );
      surface.addEventListener(
        "pointermove",
        function (ev) {
          if (activeId != null && ev.pointerId !== activeId) return;
          onMove(ev.clientX, ev.clientY);
        },
        { passive: true }
      );
      surface.addEventListener(
        "pointerup",
        function (ev) {
          if (activeId != null && ev.pointerId !== activeId) return;
          /* If hold already fired, stopHold is no-op; if early release, cancel */
          stopHold();
        },
        { passive: true }
      );
      surface.addEventListener(
        "pointercancel",
        function (ev) {
          if (activeId != null && ev.pointerId !== activeId) return;
          stopHold();
        },
        { passive: true }
      );
      /* Do NOT listen to lostpointercapture for cancel after successful open */
    } else {
      surface.addEventListener(
        "touchstart",
        function (ev) {
          var t = ev.touches && ev.touches[0];
          if (!t) return;
          onDown(t.clientX, t.clientY, "touch");
        },
        { passive: true }
      );
      surface.addEventListener(
        "touchmove",
        function (ev) {
          var t = ev.touches && ev.touches[0];
          if (!t) return;
          onMove(t.clientX, t.clientY);
        },
        { passive: true }
      );
      surface.addEventListener(
        "touchend",
        function () {
          stopHold();
        },
        { passive: true }
      );
      surface.addEventListener("mousedown", function (ev) {
        if (ev.button !== 0) return;
        onDown(ev.clientX, ev.clientY, "mouse");
      });
      surface.addEventListener("mousemove", function (ev) {
        onMove(ev.clientX, ev.clientY);
      });
      surface.addEventListener("mouseup", function () {
        stopHold();
      });
    }

    window.__tcardPrivateHold = {
      holdMs: HOLD_MS,
      open: openDesk,
      surface: surface,
      forceOpen: function () {
        holding = true;
        fireOpen();
      },
    };
    console.info("[tCard] private desk hold armed", surface.id, HOLD_MS + "ms", "pointer=", !!window.PointerEvent);
  }

  function boot() {
    bootSeals();
    bootHold();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
