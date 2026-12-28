(function () {
  var IDS = ["aboutTravelerClose", "sealExplainClose"];
  function pin(el) {
    if (!el) return;
    el.style.setProperty("position", "absolute", "important");
    el.style.setProperty("top", "0.35rem", "important");
    el.style.setProperty("right", "0.35rem", "important");
    el.style.setProperty("left", "auto", "important");
    el.style.setProperty("bottom", "auto", "important");
    el.style.setProperty("margin", "0px", "important");
    el.style.setProperty("transform", "none", "important");
  }
  function boot() {
    IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.__ueInfoClosePinned) return;
      el.__ueInfoClosePinned = true;
      ["mouseenter", "mouseleave"].forEach(function (ev) {
        el.addEventListener(ev, function () { pin(el); }, true);
      });
      pin(el);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
