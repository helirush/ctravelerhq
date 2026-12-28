(function () {
  var HOLD_MS = 3000;
  var MOVE_PX = 36;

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
    var opened = false;
    try {
      if (window.__cteWorkspace && typeof window.__cteWorkspace.open === "function") {
        window.__cteWorkspace.open();
        opened = true;
      }
    } catch (e1) {}
    /* Always force shell visible — open() can no-op if API race */
    if (forceWsVisible()) opened = true;
    if (!opened) {
      try {
        if (window.__tcardNav && typeof window.__tcardNav.showOwner === "function") {
          window.__tcardNav.showOwner();
          opened = true;
        }
      } catch (e2) {}
    }
    try {
      console.info("[tCard] private desk open", opened, !!$("wsRoot"), $("wsRoot") && !$("wsRoot").hidden);
    } catch (e3) {}
    return opened;
  }

  function bootSeals() {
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
  }

  function bootHold() {
    var surface =
      $("deskHoldLayer") ||
      document.querySelector("#travelerFace .portrait-frame") ||
      $("portraitStage") ||
      $("travelerPortrait");

    if (!surface) {
      console.warn("[tCard] desk hold: no surface");
      return;
    }

    var timer = null;
    var holding = false;
    var sx = 0;
    var sy = 0;
    var armed = false;

    function clearTimer() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function stopHold() {
      holding = false;
      armed = false;
      clearTimer();
    }

    function fire() {
      if (!holding) return;
      holding = false;
      clearTimer();
      if (overlaysOpen()) return;
      if (openDesk()) return;
      var n = 0;
      var id = setInterval(function () {
        n += 1;
        if (openDesk() || n > 40) clearInterval(id);
      }, 50);
    }

    function startHold(clientX, clientY) {
      if (overlaysOpen()) return;
      stopHold();
      holding = true;
      armed = true;
      sx = clientX || 0;
      sy = clientY || 0;
      timer = setTimeout(fire, HOLD_MS);
    }

    function moveHold(clientX, clientY) {
      if (!holding) return;
      if (Math.abs(clientX - sx) > MOVE_PX || Math.abs(clientY - sy) > MOVE_PX) stopHold();
    }

    /* Pointer path */
    surface.addEventListener(
      "pointerdown",
      function (ev) {
        if (ev.isPrimary === false) return;
        if (ev.button != null && ev.button !== 0) return;
        try {
          surface.setPointerCapture(ev.pointerId);
        } catch (eCap) {}
        startHold(ev.clientX, ev.clientY);
      },
      { passive: true }
    );
    surface.addEventListener(
      "pointermove",
      function (ev) {
        moveHold(ev.clientX, ev.clientY);
      },
      { passive: true }
    );
    surface.addEventListener(
      "pointerup",
      function () {
        stopHold();
      },
      { passive: true }
    );
    surface.addEventListener(
      "pointercancel",
      function () {
        stopHold();
      },
      { passive: true }
    );

    /* Touch path ALWAYS (iOS Safari long-press reliability) */
    surface.addEventListener(
      "touchstart",
      function (ev) {
        var t = ev.touches && ev.touches[0];
        if (!t) return;
        startHold(t.clientX, t.clientY);
      },
      { passive: true }
    );
    surface.addEventListener(
      "touchmove",
      function (ev) {
        var t = ev.touches && ev.touches[0];
        if (!t) return;
        moveHold(t.clientX, t.clientY);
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
    surface.addEventListener(
      "touchcancel",
      function () {
        stopHold();
      },
      { passive: true }
    );

    /* Mouse fallback */
    surface.addEventListener("mousedown", function (ev) {
      if (ev.button !== 0) return;
      startHold(ev.clientX, ev.clientY);
    });
    surface.addEventListener("mousemove", function (ev) {
      moveHold(ev.clientX, ev.clientY);
    });
    surface.addEventListener("mouseup", function () {
      stopHold();
    });
    surface.addEventListener("mouseleave", function () {
      stopHold();
    });

    surface.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });

    try {
      surface.style.touchAction = "none";
      surface.style.webkitUserSelect = "none";
      surface.style.userSelect = "none";
      surface.style.webkitTouchCallout = "none";
      surface.style.pointerEvents = "auto";
    } catch (eSt) {}

    window.__tcardPrivateHold = {
      holdMs: HOLD_MS,
      open: openDesk,
      surface: surface,
      forceOpen: function () {
        holding = true;
        fire();
      },
    };
    console.info("[tCard] private desk hold armed on", surface.id || surface.className, HOLD_MS + "ms");
  }

  function boot() {
    bootSeals();
    bootHold();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
