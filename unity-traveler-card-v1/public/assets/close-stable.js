(function () {
  // SAFE pin — no MutationObserver attribute loop, no setInterval thrash.
  var IDS = [
    "aboutTravelerClose",
    "sealExplainClose",
    "muStudyClose",
    "muCognitionClose",
    "muOpportunitiesClose",
    "muInvestorClose",
    "travelerDetailsExit",
    "urCloseBtn"
  ];
  var LOCK = [
    ["position", "absolute"],
    ["top", "0.35rem"],
    ["right", "0.35rem"],
    ["left", "auto"],
    ["bottom", "auto"],
    ["margin", "0px"],
    ["width", "2.55rem"],
    ["height", "2.55rem"],
    ["min-width", "2.55rem"],
    ["min-height", "2.55rem"],
    ["max-width", "2.55rem"],
    ["max-height", "2.55rem"],
    ["transform", "none"],
    ["-webkit-transform", "none"],
    ["float", "none"]
  ];
  var pinning = false;

  function pin(el) {
    if (!el || pinning) return;
    pinning = true;
    try {
      for (var i = 0; i < LOCK.length; i++) {
        el.style.setProperty(LOCK[i][0], LOCK[i][1], "important");
      }
      // drop inset shorthand — it fights top/right in some engines
      el.style.removeProperty("inset");
    } catch (e) {}
    pinning = false;
  }

  function pinAll() {
    for (var i = 0; i < IDS.length; i++) {
      pin(document.getElementById(IDS[i]));
    }
  }

  function bind(el) {
    if (!el || el.__ueClosePinned) return;
    el.__ueClosePinned = true;
    // hover/focus only — NOT mousemove (that floods main thread)
    ["mouseenter", "mouseleave", "focus", "blur", "touchstart"].forEach(function (ev) {
      el.addEventListener(ev, function () { pin(el); }, true);
    });
    pin(el);
  }

  function scan() {
    for (var i = 0; i < IDS.length; i++) bind(document.getElementById(IDS[i]));
  }

  function boot() {
    scan();
    pinAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  // Re-pin when panels open/close only (class/hidden on known roots) — childList only, no attributes
  try {
    var roots = ["aboutTravelerPanel", "sealExplain", "muStudyHost", "muCognitionHost", "muOpportunitiesHost", "muInvestorHost", "panel-resources"];
    var obs = new MutationObserver(function () {
      // debounce
      if (obs._t) clearTimeout(obs._t);
      obs._t = setTimeout(function () { scan(); pinAll(); }, 50);
    });
    roots.forEach(function (id) {
      var n = document.getElementById(id);
      if (n) obs.observe(n, { attributes: true, attributeFilter: ["hidden", "class"] });
    });
  } catch (e) {}

  window.__uePinCloseButtons = pinAll;
})();
