(function () {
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
    ["inset", "0.35rem 0.35rem auto auto"],
    ["margin", "0px"],
    ["margin-top", "0px"],
    ["margin-left", "0px"],
    ["margin-right", "0px"],
    ["margin-bottom", "0px"],
    ["width", "2.55rem"],
    ["height", "2.55rem"],
    ["min-width", "2.55rem"],
    ["min-height", "2.55rem"],
    ["max-width", "2.55rem"],
    ["max-height", "2.55rem"],
    ["transform", "none"],
    ["-webkit-transform", "none"],
    ["translate", "0px"],
    ["scale", "1"],
    ["float", "none"],
    ["inset-inline-start", "auto"],
    ["inset-inline-end", "0.35rem"],
    ["inset-block-start", "0.35rem"],
    ["inset-block-end", "auto"]
  ];
  function pin(el) {
    if (!el) return;
    for (var i = 0; i < LOCK.length; i++) {
      try { el.style.setProperty(LOCK[i][0], LOCK[i][1], "important"); } catch (e) {}
    }
  }
  function pinAll() {
    for (var i = 0; i < IDS.length; i++) pin(document.getElementById(IDS[i]));
  }
  function bind(el) {
    if (!el || el.__ueClosePinned) return;
    el.__ueClosePinned = true;
    var evs = ["mouseenter", "mouseover", "mousemove", "mouseleave", "mousedown", "mouseup", "focus", "blur", "touchstart", "touchend", "pointerenter", "pointermove", "pointerleave"];
    for (var i = 0; i < evs.length; i++) {
      el.addEventListener(evs[i], function () { pin(el); }, true);
    }
    pin(el);
  }
  function scan() {
    for (var i = 0; i < IDS.length; i++) bind(document.getElementById(IDS[i]));
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scan);
  } else {
    scan();
  }
  // keep pinned while panels open/close
  try {
    new MutationObserver(function () { scan(); pinAll(); }).observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden"]
    });
  } catch (e) {}
  // belt + suspenders during hover sessions
  setInterval(pinAll, 250);
  window.__uePinCloseButtons = pinAll;
})();
