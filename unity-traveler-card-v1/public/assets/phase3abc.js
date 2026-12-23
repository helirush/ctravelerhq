(function () {
  function $(id) { return document.getElementById(id); }

  function pauseUnityAudio() {
    var audio = $("unityAudio");
    var playBtn = $("audioPlayBtn");
    if (audio && !audio.paused) {
      audio.pause();
      if (playBtn) playBtn.textContent = "Play";
    }
  }

  function buildVoiceBars(host, n) {
    if (!host) return;
    host.innerHTML = "";
    for (var i = 0; i < n; i++) host.appendChild(document.createElement("span"));
  }

  function emergeClerkForward(portraitEl, durationMs, done) {
    // Clerk comes from a tiny distant point → full forward presence
    if (!portraitEl) { if (done) done(); return function () {}; }
    var duration = durationMs == null ? 2600 : durationMs;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var raf = 0;
    var finished = false;

    function setT(t) {
      // t 0..1
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      // slight overshoot ease toward 1
      var s = 0.06 + (1 - 0.06) * e;
      var o = Math.min(1, e * 1.15);
      portraitEl.style.opacity = String(o);
      portraitEl.style.transform = "translate(-50%, -50%) scale(" + s + ")";
    }

    portraitEl.classList.remove("is-present");
    portraitEl.classList.add("is-emerging");
    setT(0);

    if (reduce || duration <= 0) {
      setT(1);
      portraitEl.classList.add("is-present");
      portraitEl.classList.remove("is-emerging");
      if (done) done();
      return function () {};
    }

    var start = performance.now();
    function frame(now) {
      if (finished) return;
      var p = Math.min(1, (now - start) / duration);
      setT(p);
      if (p >= 1) {
        finished = true;
        setT(1);
        portraitEl.classList.add("is-present");
        portraitEl.classList.remove("is-emerging");
        if (done) done();
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return function () {
      finished = true;
      if (raf) cancelAnimationFrame(raf);
    };
  }

  function applyTcardClerkConfig() {
    var origin = window.location.origin;
    var embed = origin + "/openai_renderer/index.html?v=tcard-incard-2&from=tcard";
    window.HUME_CHARACTER_CONFIG = window.HUME_CHARACTER_CONFIG || {};
    var cfg = window.HUME_CHARACTER_CONFIG;
    cfg.voice_engine = "openai";
    cfg.openai_voice = "vesper";
    cfg.openai_live_api = true;
    cfg.openai_model = cfg.openai_model || "gpt-live-1";
    cfg.embed_url = embed;
    cfg.openai_embed_url = embed;
    cfg.openai_live_session_url = "https://openai-live-session.relay-3b0.workers.dev/api/openai/live/session";
    cfg.openai_realtime_session_url = "https://openai-live-session.relay-3b0.workers.dev/api/openai/realtime/session";
    cfg.require_hume_runtime_auth = false;
    cfg.openai_fallback = false;
    cfg.clerk_voice_access_control_enabled = false;
    cfg.clerk_voice_allowed_pages = cfg.clerk_voice_allowed_pages || [];
    ["luis", "unity", "unity/luis", "card", "tcard", "index"].forEach(function (p) {
      if (cfg.clerk_voice_allowed_pages.indexOf(p) === -1) cfg.clerk_voice_allowed_pages.push(p);
    });
    return cfg;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      if (document.querySelector('script[data-tcard-voice="' + src + '"]')) { resolve(); return; }
      var s = document.createElement("script");
      s.src = src; s.async = false; s.dataset.tcardVoice = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error("load fail " + src)); };
      document.head.appendChild(s);
    });
  }

  var voiceReady = null;
  function ensureClerkVoiceStack() {
    if (voiceReady) return voiceReady;
    applyTcardClerkConfig();
    voiceReady = loadScript("/public_release_flags.js?v=tcard-2")
      .then(function () { return loadScript("/hume_auth_bootstrap.js?v=tcard-2"); })
      .then(function () { return loadScript("/hume_character_config.js?v=tcard-2"); })
      .then(function () { applyTcardClerkConfig(); return loadScript("/clerk_voice_widget.js?v=tcard-2"); })
      .then(function () { applyTcardClerkConfig(); return true; });
    return voiceReady;
  }

  
  function killWidgetChrome() {
    // Hide floating orb only. Do NOT destroy #clerkVoiceModal — Live needs it.
    try {
      document.querySelectorAll(
        ".clerk-floating-launcher-wrap, .clerk-floating-launcher, #clerkFloatingLauncher, [class*='floating-launcher']"
      ).forEach(function (el) {
        try { el.remove(); } catch (e1) {
          el.style.display = "none";
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
        }
      });
      softHideClerkModal();
    } catch (e) {}
  }

  function softHideClerkModal() {
    // Invisible but alive: iframe/WebRTC can run; tCard UI stays on top
    var modal = document.getElementById("clerkVoiceModal");
    if (!modal) return;
    modal.classList.add("tcard-soft-hidden");
    modal.setAttribute("aria-hidden", "true");
    modal.style.opacity = "0";
    modal.style.pointerEvents = "none";
    // keep it in layout tree but off-screen so browsers don't freeze media as aggressively
    modal.style.position = "fixed";
    modal.style.left = "-10000px";
    modal.style.top = "0";
    modal.style.width = "1px";
    modal.style.height = "1px";
    modal.style.overflow = "hidden";
    modal.style.zIndex = "-1";
  }

  function softShowClerkModalForDebug() {
    var modal = document.getElementById("clerkVoiceModal");
    if (!modal) return;
    modal.classList.remove("tcard-soft-hidden");
    modal.style.left = "";
    modal.style.top = "";
    modal.style.width = "";
    modal.style.height = "";
    modal.style.opacity = "";
    modal.style.pointerEvents = "";
    modal.style.zIndex = "";
  }

  /** Programmatic + gesture: press widget Start so Live getUserMedia is allowed */
  function pressClerkLiveStart() {
    softHideClerkModal();
    var startBtn = document.getElementById("clerkVoiceStartBtn");
    if (startBtn) {
      try {
        startBtn.click();
        return true;
      } catch (e) {
        console.warn("[tCard] startBtn click failed", e);
      }
    }
    // Fallback: dispatch on any waiting label button inside modal
    var alt = document.querySelector("#clerkVoiceModal button, #clerkVoiceModal [data-action='start']");
    if (alt) {
      try { alt.click(); return true; } catch (e2) {}
    }
    return false;
  }


  function openClerkInCard(statusEl, opts) {
    opts = opts || {};
    function setStatus(msg) {
      if (statusEl) statusEl.textContent = msg;
      var wl = $("clerkWaitLabel");
      if (wl) wl.textContent = msg;
    }
    return ensureClerkVoiceStack().then(function () {
      applyTcardClerkConfig();
      // Allow Live without a second in-widget gate when traveler already tapped SELECT
      try {
        window.HUME_CHARACTER_CONFIG = window.HUME_CHARACTER_CONFIG || {};
        window.HUME_CHARACTER_CONFIG.force_unity_start_gate = false;
        window.HUME_CHARACTER_CONFIG.openai_live_api = true;
      } catch (e0) {}

      var payload = {
        source: "tcard",
        enterprise: "unity",
        traveler: "luis",
        page: "unity-traveler-tcard",
        autoStart: true,
        force_unity_start_gate: false,
        closeExistingSession: opts.relaunch !== false,
        context: { product: "tCard", traveler: "Luis Alvarez" }
      };
      var opened = false;
      try {
        if (typeof window.openClerkWithPageContext === "function")
          opened = !!window.openClerkWithPageContext(payload);
      } catch (e) { console.warn(e); }
      if (!opened) {
        try {
          if (typeof window.launchClerkWithPageContext === "function")
            opened = !!window.launchClerkWithPageContext(payload);
        } catch (e2) { console.warn(e2); }
      }
      if (!opened) {
        try {
          if (typeof window.openClerkVoiceModal === "function") {
            window.openClerkVoiceModal(payload);
            opened = true;
          }
        } catch (e3) { console.warn(e3); }
      }

      // Hide orb + soft-hide modal chrome (session stays)
      killWidgetChrome();
      setTimeout(killWidgetChrome, 80);
      setTimeout(killWidgetChrome, 500);

      if (opts.pressStart) {
        // Must run in same user-gesture turn when possible
        var ok = pressClerkLiveStart();
        setTimeout(pressClerkLiveStart, 200);
        setTimeout(pressClerkLiveStart, 800);
        setStatus(ok || opened ? "Clerk speaking…" : "Starting Clerk…");
        return opened || ok;
      }

      setStatus(opened ? "Clerk live" : "Tap SELECT to speak");
      return opened;
    }).catch(function (err) {
      console.error(err);
      setStatus("Clerk voice failed to load");
      return false;
    });
  }

  function shrinkMedallionAway(btn, done) {
    if (!btn) { if (done) done(); return; }
    btn.classList.add("is-shrinking-away");
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      btn.style.visibility = "hidden";
      if (done) done();
    }
    btn.addEventListener("transitionend", finish, { once: true });
    setTimeout(finish, 420);
  }

  function bootTeacher() {
    var start = $("clerkStartBtn");
    var stop = $("clerkStopBtn");
    var waitBtn = $("clerkWaitBtn");
    var waitLabel = $("clerkWaitLabel");
    var live = $("clerkLive");
    var frame = $("clerkFrame");
    var shell = $("clerkShellIdle");
    var waiting = $("clerkWaiting");
    var panel = $("panel-speak");
    var state = $("clerkState");
    var web = $("clerkWebsiteLink");
    var canvas = $("clerkRevealCanvas");
    var portrait = $("clerkSpeakPortrait");
    var bars = $("clerkVoiceBars");
    var cancelReveal = null;
    var clerkImg = null;
    var launching = false;

    buildVoiceBars(bars, 18);
    if (web) { web.hidden = true; web.style.display = "none"; web.removeAttribute("href"); }
    if (state) state.textContent = "Tap Clerk to begin a discussion";
    if (live) live.hidden = true;
    if (frame) { try { frame.removeAttribute("src"); } catch (e) {} }

    var img = new Image();
    img.decoding = "async";
    img.onload = function () { clerkImg = img; };
    img.src = "/unity-traveler-card-v1/public/assets/brand/UnityTraveler_ClerkSpeak-web.png";
    ensureClerkVoiceStack().catch(function () {});

    function showEngage() {
      launching = false;
      killWidgetChrome();
      if (panel) {
        panel.classList.remove("is-waiting");
        panel.classList.remove("is-live");
      }
      if (shell) {
        shell.hidden = false;
        shell.style.display = "";
        shell.style.visibility = "";
        shell.style.opacity = "";
      }
      if (waiting) {
        waiting.hidden = true;
        waiting.setAttribute("hidden", "");
        waiting.style.display = "none";
        waiting.style.visibility = "hidden";
        waiting.classList.remove("is-animating");
        waiting.classList.remove("is-fading-in");
        waiting.classList.remove("is-ready");
        waiting.classList.add("is-reset-hidden");
      }
      if (live) {
        live.hidden = true;
        live.setAttribute("hidden", "");
      }
      if (frame) {
        try { frame.src = "about:blank"; } catch (e) {}
      }
      if (cancelReveal) { cancelReveal(); cancelReveal = null; }
      if (portrait) {
        portrait.classList.remove("is-emerging");
        portrait.classList.remove("is-present");
        portrait.style.opacity = "0";
        portrait.style.transform = "translate(-50%, -50%) scale(0.06)";
      }
      // wipe professor canvas so it cannot ghost under medallion
      if (canvas) {
        try {
          var cx = canvas.getContext("2d");
          if (cx) cx.clearRect(0, 0, canvas.width, canvas.height);
        } catch (e2) {}
      }
      if (start) {
        start.classList.remove("is-shrinking-away");
        start.style.visibility = "";
        start.style.transform = "";
        start.style.opacity = "";
        start.disabled = false;
      }
      if (stop) {
        // X only belongs in waiting session
        stop.style.display = "";
      }
      if (waitLabel) waitLabel.textContent = "Waiting on Clerk";
      if (state) state.textContent = "Tap Clerk to begin a discussion";
    }

    function endSession() {
      killWidgetChrome();
      showEngage();
      try {
        var modal = document.getElementById("clerkVoiceModal");
        if (modal) {
          modal.classList.remove("active");
          modal.setAttribute("hidden", "");
          modal.style.display = "none";
        }
        // common widget overlays
        document.querySelectorAll(
          ".clerk-voice-modal, #clerkVoiceModal, .cvw-modal, .clerk-floating-launcher, #clerkFloatingLauncher, [data-clerk-launcher], .clerk-launcher"
        ).forEach(function (el) {
          el.classList.remove("active", "open", "is-open");
          el.setAttribute("hidden", "");
          el.style.display = "none";
        });
      } catch (e) {}
    }

    // Public reset for Return / re-open Speak
    window.__tcardSpeakReset = endSession;

    function showWaitingStage() {
      if (shell) {
        shell.hidden = true;
        shell.setAttribute("hidden", "");
      }
      if (waiting) {
        waiting.hidden = false;
        waiting.removeAttribute("hidden");
        waiting.classList.remove("is-reset-hidden");
        waiting.style.display = "flex";
        waiting.style.visibility = "visible";
        waiting.style.opacity = "1";
        waiting.classList.remove("is-animating");
        waiting.classList.remove("is-ready");
        waiting.classList.add("is-fading-in");
      }
      if (panel) { panel.classList.add("is-waiting"); panel.classList.remove("is-live"); }
      if (waitLabel) waitLabel.textContent = "Connecting to Clerk…";
      if (state) state.textContent = "Digitizing — stays on this card";
    }

    function beginTalking(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (launching) return;
      launching = true;
      pauseUnityAudio();

      // Shrink medallion away (do NOT scale up)
      shrinkMedallionAway(start, function () {
        showWaitingStage();
        if (waitLabel) waitLabel.textContent = "Maxwell arriving…";
        if (state) state.textContent = "Professor fading in…";
        // Pause after button clears, then fade Maxwell light → full dark
        setTimeout(function () {
          function afterReveal() {
            if (waiting) {
              waiting.classList.remove("is-fading-in");
              waiting.classList.add("is-animating");
              waiting.classList.add("is-ready");
            }
            if (waitLabel) waitLabel.textContent = "Clerk live";
            openClerkInCard(state).then(function (ok) {
              launching = false;
              if (ok && waitLabel) waitLabel.textContent = "Clerk live";
            });
          }
          if (cancelReveal) cancelReveal();
          // clear canvas first (nothing)
          if (canvas) {
            var cctx = canvas.getContext("2d");
            if (cctx) cctx.clearRect(0, 0, canvas.width, canvas.height);
          }
          if (portrait) {
            // ensure latest art
            if (portrait.getAttribute("src") !== "/unity-traveler-card-v1/public/assets/brand/UnityTraveler_ClerkSpeak-web.png") {
              portrait.src = "/unity-traveler-card-v1/public/assets/brand/UnityTraveler_ClerkSpeak-web.png";
            }
            cancelReveal = emergeClerkForward(portrait, 2600, afterReveal);
          } else {
            setTimeout(afterReveal, 400);
          }
        }, 480);
      });
    }

    if (start) start.addEventListener("click", beginTalking);
    if (waitBtn) waitBtn.addEventListener("click", function () {
      // Secure context check — mic only on https or localhost
      var secure = window.isSecureContext === true;
      var host = location.hostname || "";
      var isLocal = host === "localhost" || host === "127.0.0.1";
      if (!secure && !isLocal) {
        if (state) {
          state.textContent = "Mic needs https or 127.0.0.1 — open http://127.0.0.1:8802/unity/luis/";
        }
        if (waitLabel) waitLabel.textContent = "Use 127.0.0.1";
        return;
      }
      if (waitLabel) waitLabel.textContent = "Connecting…";
      openClerkInCard(state, { pressStart: true, relaunch: true }).then(function (ok) {
        if (waitLabel) waitLabel.textContent = ok ? "Clerk speaking…" : "Retry SELECT";
      });
    });
    if (stop) stop.addEventListener("click", endSession);
    document.querySelectorAll("[data-close-panel]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (panel && !panel.hidden) endSession();
      });
    });
  }

  function bootEmergency() {
    var btn = $("edCallBtn");
    var reveal = $("edReveal");
    var dial = $("edDialLink");
    var phoneDisp = $("edPhoneDisplay");
    var cancel = $("edCancelBtn");
    var face = $("ownerFace");
    var cfgPhone = (window.__tcardConfig && window.__tcardConfig.emergency_call_tel) || "tel:+15612120822";
    var approved = !!(cfgPhone && /^tel:\+?[0-9\-()\s]+$/.test(cfgPhone));
    var digits = String(cfgPhone || "").replace(/\D/g, "");
    var display = "561-212-0822";
    if (digits.length === 11 && digits.charAt(0) === "1") {
      display = digits.slice(1, 4) + "-" + digits.slice(4, 7) + "-" + digits.slice(7);
    } else if (digits.length === 10) {
      display = digits.slice(0, 3) + "-" + digits.slice(3, 6) + "-" + digits.slice(6);
    }
    if (phoneDisp) phoneDisp.textContent = display;
    if (dial && approved) dial.href = cfgPhone;
    function openDialStage() {
      if (btn) btn.classList.add("is-armed");
      if (reveal) reveal.hidden = false;
      if (face) face.classList.add("is-dialing");
    }
    function closeDialStage() {
      if (btn) btn.classList.remove("is-armed");
      if (reveal) reveal.hidden = true;
      if (face) face.classList.remove("is-dialing");
    }
    function placeCall() {
      if (!approved || !cfgPhone) return;
      window.location.href = cfgPhone;
    }
    if (btn) {
      btn.addEventListener("click", function () {
        var already = face && face.classList.contains("is-dialing");
        openDialStage();
        if (already) placeCall();
      });
    }
    if (cancel) cancel.addEventListener("click", closeDialStage);
    var back = $("ownerBackTravelerBtn");
    if (back) back.addEventListener("click", closeDialStage);
  }

  function boot() {
    setTimeout(function () { bootTeacher(); bootEmergency(); }, 80);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
