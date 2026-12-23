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

  function fadeInClerkDark(canvas, img, durationMs, done) {
    // Transparent plate: ONLY stroke pixels fade invisible → Unity dark green.
    // No frame, no filled circle, no background paint.
    if (!canvas || !img) { if (done) done(); return function () {}; }
    var ctx = canvas.getContext("2d");
    var size = canvas.width;
    var duration = durationMs == null ? 2800 : durationMs;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var raf = 0;

    function drawAt(t) {
      // t: 0 = invisible, 1 = full dark-green strokes
      ctx.clearRect(0, 0, size, size);
      if (t <= 0.001) return;
      var scale = Math.min(size / img.naturalWidth, size / img.naturalHeight) * 0.92;
      var w = img.naturalWidth * scale;
      var h = img.naturalHeight * scale;
      // raised ~half inch
      var ox = (size - w) / 2;
      var oy = (size - h) / 2 - size * 0.12;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, t));
      ctx.drawImage(img, ox, oy, w, h);
      ctx.restore();
    }

    if (reduce || duration <= 0) {
      drawAt(1);
      if (done) done();
      return function () {};
    }

    drawAt(0);
    var start = performance.now();
    function easeInOut(p) {
      return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    }
    function frame(now) {
      var p = Math.min(1, (now - start) / duration);
      drawAt(easeInOut(p));
      if (p >= 1) {
        drawAt(1);
        if (done) done();
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return function () { if (raf) cancelAnimationFrame(raf); };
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

  function openClerkInCard(statusEl) {
    function setStatus(msg) {
      if (statusEl) statusEl.textContent = msg;
      var wl = $("clerkWaitLabel");
      if (wl) wl.textContent = msg;
    }
    return ensureClerkVoiceStack().then(function () {
      applyTcardClerkConfig();
      var payload = {
        source: "tcard", enterprise: "unity", traveler: "luis",
        page: "unity-traveler-tcard", autoStart: true,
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
      setStatus(opened ? "Clerk is live — speak when ready" : "Tap Waiting on Clerk");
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
    var bars = $("clerkVoiceBars");
    var cancelReveal = null;
    var clerkImg = null;
    var launching = false;

    buildVoiceBars(bars, 28);
    if (web) { web.hidden = true; web.style.display = "none"; web.removeAttribute("href"); }
    if (state) state.textContent = "Tap Clerk to talk — stays on this card";
    if (live) live.hidden = true;
    if (frame) { try { frame.removeAttribute("src"); } catch (e) {} }

    var img = new Image();
    img.decoding = "async";
    img.onload = function () { clerkImg = img; };
    img.src = "/unity-traveler-card-v1/public/assets/brand/Clerk-LineStroke-darkgreen-transparent.png";
    ensureClerkVoiceStack().catch(function () {});

    function showEngage() {
      launching = false;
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
      if (state) state.textContent = "Tap Clerk to talk — stays on this card";
    }

    function endSession() {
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
          if (clerkImg && canvas) {
            cancelReveal = fadeInClerkDark(canvas, clerkImg, 3000, afterReveal);
          } else if (img.complete && img.naturalWidth) {
            clerkImg = img;
            cancelReveal = fadeInClerkDark(canvas, clerkImg, 3000, afterReveal);
          } else {
            setTimeout(afterReveal, 500);
          }
        }, 480);
      });
    }

    if (start) start.addEventListener("click", beginTalking);
    if (waitBtn) waitBtn.addEventListener("click", function () { openClerkInCard(state); });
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
