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

  function openDesk() {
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

    /* Single hold target: portrait frame (not nested canvas/stage). */
    var surface =
      document.querySelector("#travelerFace .portrait-frame") ||
      document.querySelector(".face-traveler .portrait-frame") ||
      document.querySelector(".portrait-frame") ||
      $("portraitStage");

    if (!surface) {
      console.warn("[tCard] long-press: no portrait surface");
      return;
    }

    var timer = null;
    var holding = false;
    var sx = 0;
    var sy = 0;
    var pid = null;

    function stop() {
      holding = false;
      pid = null;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function fire() {
      if (!holding) return;
      stop();
      if (overlaysOpen()) return;
      if (openDesk()) return;
      var n = 0;
      var id = setInterval(function () {
        n += 1;
        if (openDesk() || n > 30) clearInterval(id);
      }, 40);
    }

    function down(ev) {
      if (ev.isPrimary === false) return;
      if (ev.button != null && ev.button !== 0) return;
      if (overlaysOpen()) return;
      var t = ev.target;
      if (t && t.closest && t.closest(".corner-seal, #cpSealBtn, #mxSealBtn, #unitySealBtn")) return;

      hideExplain();
      stop();
      holding = true;
      pid = ev.pointerId != null ? ev.pointerId : 1;
      sx = ev.clientX;
      sy = ev.clientY;
      try {
        surface.setPointerCapture(pid);
      } catch (e) {}
      timer = setTimeout(fire, HOLD_MS);
    }

    function move(ev) {
      if (!holding) return;
      if (pid != null && ev.pointerId != null && ev.pointerId !== pid) return;
      if (Math.abs(ev.clientX - sx) > MOVE_PX || Math.abs(ev.clientY - sy) > MOVE_PX) stop();
    }

    function up(ev) {
      if (pid != null && ev.pointerId != null && ev.pointerId !== pid) return;
      try {
        if (pid != null) surface.releasePointerCapture(pid);
      } catch (e) {}
      stop();
    }

    surface.style.touchAction = "manipulation";
    surface.style.webkitUserSelect = "none";
    surface.style.userSelect = "none";
    surface.style.webkitTouchCallout = "none";
    surface.style.pointerEvents = "auto";

    surface.addEventListener("pointerdown", down, { passive: true });
    surface.addEventListener("pointermove", move, { passive: true });
    surface.addEventListener("pointerup", up, { passive: true });
    surface.addEventListener("pointercancel", up, { passive: true });
    surface.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });

    /* Fallback path if Pointer Events missing */
    if (!window.PointerEvent) {
      var th = false;
      var tsx = 0;
      var tsy = 0;
      var tt = null;
      surface.addEventListener(
        "touchstart",
        function (ev) {
          if (overlaysOpen()) return;
          var p = ev.touches && ev.touches[0];
          if (!p) return;
          th = true;
          tsx = p.clientX;
          tsy = p.clientY;
          if (tt) clearTimeout(tt);
          tt = setTimeout(function () {
            if (!th) return;
            th = false;
            holding = true;
            fire();
          }, HOLD_MS);
        },
        { passive: true }
      );
      surface.addEventListener(
        "touchmove",
        function (ev) {
          if (!th) return;
          var p = ev.touches && ev.touches[0];
          if (!p) return;
          if (Math.abs(p.clientX - tsx) > MOVE_PX || Math.abs(p.clientY - tsy) > MOVE_PX) {
            th = false;
            if (tt) clearTimeout(tt);
            tt = null;
          }
        },
        { passive: true }
      );
      surface.addEventListener(
        "touchend",
        function () {
          th = false;
          if (tt) clearTimeout(tt);
          tt = null;
        },
        { passive: true }
      );
    }

    window.__tcardPrivateHold = { holdMs: HOLD_MS, open: openDesk };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
