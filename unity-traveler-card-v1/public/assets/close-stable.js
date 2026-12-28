(function () {
  // ONLY About traveler + seal explain (info cards). Do not touch Resources or front chrome.
  var IDS = ["aboutTravelerClose", "sealExplainClose"];
  var LOCK = [
    ["position", "absolute"],
    ["top", "0.35rem"],
    ["right", "0.35rem"],
    ["left", "auto"],
    ["bottom", "auto"],
    ["margin", "0px"],
    ["width", "2.55rem"],
    ["height", "2.55rem"],
    ["transform", "none"],
    ["-webkit-transform", "none"]
  ];
  function pin(el) {
    if (!el) return;
    for (var i = 0; i < LOCK.length; i++) {
      try { el.style.setProperty(LOCK[i][0], LOCK[i][1], "important"); } catch (e) {}
    }
    try { el.style.removeProperty("inset"); } catch (e2) {}
  }
  function boot() {
    IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.__ueInfoClosePinned) return;
      el.__ueInfoClosePinned = true;
      ["mouseenter", "mouseleave", "focus", "blur"].forEach(function (ev) {
        el.addEventListener(ev, function () { pin(el); }, true);
      });
      pin(el);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
