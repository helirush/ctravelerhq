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
    // Pixel-fog → crisp, with smooth end (no sudden dark snap)
    var build = document.getElementById("clerkSpeakBuildCanvas");
    var img = portraitEl;
    var duration = durationMs == null ? 3800 : durationMs;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var raf = 0;
    var finished = false;
    // Target look: gently inked, not a hard brightness slam
    var END_BRIGHT = 0.72;
    var END_CONTRAST = 1.18;
    var END_SAT = 0.82;

    function setPortraitFilter(bright, contrast, sat) {
      if (!portraitEl) return;
      portraitEl.style.filter =
        "brightness(" + bright + ") contrast(" + contrast + ") saturate(" + sat + ")";
    }

    function finishCrisp() {
      if (finished && arguments[0] === "abort") return;
      // Crossfade build canvas out while portrait is already matching tone
      if (build) {
        build.classList.remove("is-building");
        build.style.transition = "opacity 0.55s ease";
        build.style.opacity = "0";
        setTimeout(function () {
          build.classList.remove("is-present");
          try {
            var c = build.getContext("2d");
            if (c) c.clearRect(0, 0, build.width, build.height);
          } catch (e) {}
        }, 600);
      }
      if (portraitEl) {
        portraitEl.classList.remove("is-hidden-for-build");
        portraitEl.classList.add("is-present");
        portraitEl.classList.remove("is-emerging");
        portraitEl.style.opacity = "1";
        portraitEl.style.transform = "translate(-50%, -50%) scale(1)";
        setPortraitFilter(END_BRIGHT, END_CONTRAST, END_SAT);
      }
      if (done) done();
    }

    if (!img) {
      if (done) done();
      return function () {};
    }

    function runWhenReady(fn) {
      if (img.complete && img.naturalWidth) fn();
      else {
        img.onload = function () { fn(); };
        setTimeout(function () {
          if (!img.naturalWidth) finishCrisp();
        }, 2000);
      }
    }

    runWhenReady(function () {
      if (!build) {
        portraitEl.classList.remove("is-hidden-for-build");
        portraitEl.style.opacity = "0";
        portraitEl.style.transform = "translate(-50%, -50%) scale(0.01)";
        setPortraitFilter(1, 1, 1);
        var t0 = performance.now();
        function fb(now) {
          var p = Math.min(1, (now - t0) / duration);
          var e = 1 - Math.pow(1 - p, 2.2);
          portraitEl.style.opacity = String(e);
          portraitEl.style.transform = "translate(-50%, -50%) scale(" + (0.01 + 0.99 * e) + ")";
          var b = 1 - (1 - END_BRIGHT) * e;
          var c = 1 + (END_CONTRAST - 1) * e;
          var s = 1 - (1 - END_SAT) * e;
          setPortraitFilter(b, c, s);
          if (p >= 1) { finishCrisp(); return; }
          raf = requestAnimationFrame(fb);
        }
        raf = requestAnimationFrame(fb);
        return;
      }

      var ctx = build.getContext("2d");
      var cw = build.width;
      var ch = build.height;
      var off = document.createElement("canvas");
      var octx = off.getContext("2d");

      function drawPixelFog(block, alpha, expand, bright) {
        ctx.clearRect(0, 0, cw, ch);
        var natW = img.naturalWidth;
        var natH = img.naturalHeight;
        var scale = Math.min(cw / natW, ch / natH) * (expand || 1);
        var dw = natW * scale;
        var dh = natH * scale;
        var ox = (cw - dw) / 2;
        var oy = (ch - dh) / 2;
        block = Math.max(2, Math.floor(block));
        var bw = Math.max(2, Math.floor(dw / block));
        var bh = Math.max(2, Math.floor(dh / block));
        off.width = bw;
        off.height = bh;
        octx.imageSmoothingEnabled = false;
        octx.clearRect(0, 0, bw, bh);
        octx.drawImage(img, 0, 0, bw, bh);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.imageSmoothingEnabled = false;
        ctx.filter = "brightness(" + (bright == null ? 1 : bright) + ")";
        ctx.drawImage(off, 0, 0, bw, bh, ox, oy, dw, dh);
        ctx.filter = "none";
        ctx.restore();
      }

      function drawCrisp(bright, contrast, sat) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.clearRect(0, 0, cw, ch);
        var natW = img.naturalWidth, natH = img.naturalHeight;
        var scale = Math.min(cw / natW, ch / natH);
        var dw = natW * scale, dh = natH * scale;
        ctx.globalAlpha = 1;
        ctx.filter =
          "brightness(" + bright + ") contrast(" + contrast + ") saturate(" + sat + ")";
        ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
        ctx.filter = "none";
        ctx.restore();
      }

      if (portraitEl) {
        portraitEl.classList.add("is-hidden-for-build");
        portraitEl.classList.remove("is-present");
        // Pre-position final img under canvas with matching tone (no pop)
        portraitEl.style.opacity = "0";
        portraitEl.style.transform = "translate(-50%, -50%) scale(1)";
        setPortraitFilter(END_BRIGHT, END_CONTRAST, END_SAT);
      }
      build.classList.add("is-building");
      build.classList.remove("is-present");
      build.style.transition = "none";
      build.style.opacity = "1";

      if (reduce || duration <= 0) {
        drawCrisp(END_BRIGHT, END_CONTRAST, END_SAT);
        // reveal portrait under and fade canvas
        if (portraitEl) {
          portraitEl.classList.remove("is-hidden-for-build");
          portraitEl.style.opacity = "1";
        }
        finishCrisp();
        return;
      }

      // Start: faint, expanded, coarse, lighter — then form + gentle ink
      drawPixelFog(72, 0.04, 1.14, 1.05);
      var start = performance.now();
      // Reserve last ~18% of time for settle: fine pixels + tone lock + crossfade
      var SETTLE = 0.18;

      function easeForm(p) {
        // slower finish so end doesn't feel cut off
        return 1 - Math.pow(1 - p, 2.8);
      }

      function frame(now) {
        if (finished) return;
        var p = Math.min(1, (now - start) / duration);
        var formP = Math.min(1, p / (1 - SETTLE));
        var e = easeForm(Math.min(1, formP));

        // block: 72 → 2 over form phase
        var block = 72 - 70 * e;
        var alpha = Math.min(1, 0.06 + e * 0.98);
        var expand = 1.14 - 0.14 * e;
        // brightness eases toward END_BRIGHT (no cliff)
        var bright = 1.05 - (1.05 - END_BRIGHT) * e;
        var contrast = 1 + (END_CONTRAST - 1) * e;
        var sat = 1 - (1 - END_SAT) * e;

        if (p < 1 - SETTLE) {
          drawPixelFog(block, alpha, expand, bright);
        } else {
          // settle: crisp on canvas with same tone, then fade to img
          var s = (p - (1 - SETTLE)) / SETTLE; // 0..1
          var se = s * s * (3 - 2 * s);
          drawCrisp(
            END_BRIGHT,
            END_CONTRAST,
            END_SAT
          );
          // bring portrait up underneath during settle
          if (portraitEl) {
            portraitEl.classList.remove("is-hidden-for-build");
            portraitEl.style.opacity = String(se);
            setPortraitFilter(END_BRIGHT, END_CONTRAST, END_SAT);
          }
          build.style.opacity = String(1 - se * 0.95);
        }

        if (p >= 1) {
          finished = true;
          if (portraitEl) {
            portraitEl.classList.remove("is-hidden-for-build");
            portraitEl.style.opacity = "1";
          }
          finishCrisp();
          return;
        }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    });

    return function () {
      finished = true;
      if (raf) cancelAnimationFrame(raf);
    };
  }

  var travelerEngagementText = "";
  var travelerEngagementPromise = null;
  var professorCosComposeText = "";
  var professorCosComposePromise = null;
  var PROFESSOR_COS_MANIFEST = {
    persona_id: "professor-maxwell",
    persona_revision: "v0.1-draft",
    base_cos_revision: "v0.1-draft",
    domain_id: "mobile-unity-traveler",
    domain_revision: "v0.1-draft",
    knowledge_projection: "unity_audio_catalog.v1.json"
  };

  var mobileUnityKnowledgeText = "";
  var mobileUnityKnowledgePromise = null;
  var unityAiAgenticBriefText = "";
  var unityAiAgenticBriefPromise = null;
  var deepMemoryPackText = "";
  var deepMemoryPackPromise = null;
  var KNOWLEDGE_BUST = "know-ai-1798351001";

  function fetchTextNoStore(url) {
    return fetch(url + (url.indexOf("?") >= 0 ? "&" : "?") + "v=" + KNOWLEDGE_BUST, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .catch(function () { return ""; });
  }

  function loadProfessorCosCompose() {
    if (professorCosComposePromise) return professorCosComposePromise;
    // Mobile commission stack (manifest order): Base + Domain mobile + Persona
    var files = [
      "/unity-traveler-card-v1/data/knowledge/professor_maxwell_cos/PM_BASE_COS.v0.1.md",
      "/unity-traveler-card-v1/data/knowledge/professor_maxwell_cos/PM_DOMAIN_mobile_traveler.v0.1.md",
      "/unity-traveler-card-v1/data/knowledge/professor_maxwell_cos/PM_PERSONA_AND_VOICE_SPEC.v0.1.md"
    ];
    professorCosComposePromise = Promise.all(files.map(fetchTextNoStore)).then(function (parts) {
      var labels = ["PM_BASE_COS", "PM_DOMAIN_mobile_traveler", "PM_PERSONA_AND_VOICE_SPEC"];
      var blocks = [];
      parts.forEach(function (txt, i) {
        if (!txt) return;
        blocks.push("### " + labels[i] + "\n" + String(txt).trim());
      });
      professorCosComposeText = blocks.join("\n\n---\n\n").trim();
      // Operator-only: Luis partner brief is NOT part of public shared-card COS
      if (isTcardOperatorMode()) {
        return fetchTextNoStore("/unity-traveler-card-v1/data/knowledge/professor_maxwell_cos/luis_traveler_partner_brief.md")
          .then(function (partnerTxt) {
            if (partnerTxt) {
              professorCosComposeText = (professorCosComposeText + "\n\n---\n\n### LUIS_TRAVELER_PARTNER (operator mode only)\n" + String(partnerTxt).trim()).trim();
            }
            return professorCosComposeText;
          })
          .catch(function () { return professorCosComposeText; });
      }
      return professorCosComposeText;
    });
    return professorCosComposePromise;
  }

  function loadTravelerEngagementBrief() {
    if (travelerEngagementPromise) return travelerEngagementPromise;
    travelerEngagementPromise = fetchTextNoStore(
      "/unity-traveler-card-v1/data/knowledge/clerk_traveler_engagement.v1.md"
    ).then(function (txt) {
      travelerEngagementText = (txt || "").trim();
      return travelerEngagementText;
    });
    return travelerEngagementPromise;
  }

  /** Always-on boot brief: "How does Unity use AI?" / cognition partner / agentic teaming. */
  function loadUnityAiAgenticBrief() {
    if (unityAiAgenticBriefPromise) return unityAiAgenticBriefPromise;
    unityAiAgenticBriefPromise = fetchTextNoStore(
      "/unity-traveler-card-v1/data/knowledge/professor_maxwell_cos/unity_ai_agentic_brief.md"
    ).then(function (txt) {
      unityAiAgenticBriefText = (txt || "").trim();
      if (!unityAiAgenticBriefText) {
        unityAiAgenticBriefText =
          "Unity uses AI as a Cognition Partner: humans keep field truth and judgment; " +
          "AI compresses measurement to pattern to explanation to action. Agentic teaming " +
          "(Professor Maxwell, Santiago, Cove/Oliver/eMemory) makes energy intelligence " +
          "economically available — not a chatbot bolt-on.";
      }
      return unityAiAgenticBriefText;
    });
    return unityAiAgenticBriefPromise;
  }

  function FALLBACK_UNITY_AI_BRIEF() {
    return (
      "Unity uses AI as a Cognition Partner, not a chatbot bolt-on. " +
      "Humans stay accountable for field truth, safety, and commercial judgment. " +
      "AI compresses measurement → pattern → explanation → next action. " +
      "That partner model is how Unity makes advanced energy intelligence economically available. " +
      "Agentic teaming: Professor Maxwell (teaching voice), Santiago A. (traveler ops), " +
      "Cove/Oliver/eMemory (continuity off public card). Agents do not replace people; " +
      "they shorten data-to-decision. Prefer cognition partner / agentic teaming wording."
    );
  }

  /** Approved Unity public knowledge for mobile Discuss (read-only projection). */
  /** Approved Unity public knowledge — COMPACT for Live mint (full library is too large). */
  function trimBlock(text, maxChars) {
    var s = String(text || "").replace(/\r/g, "").trim();
    if (!s) return "";
    if (s.length <= maxChars) return s;
    return s.slice(0, maxChars - 1).trim() + "…";
  }

  function loadMobileUnityKnowledgePack() {
    if (mobileUnityKnowledgePromise) return mobileUnityKnowledgePromise;
    // Core briefs only in mint (not SPEAK onboard dump, not full JSON manifest)
    var briefFiles = [
      ["/maxwellian/briefs/LIVING_Unity_What_We_Do.md", "LIVING_Unity_What_We_Do", 3600],
      ["/maxwellian/briefs/UNITY_COMPANY_KNOWLEDGE_260324.md", "UNITY_COMPANY_KNOWLEDGE", 3200],
      ["/maxwellian/briefs/CLERK_FAST_FAQ_AND_BIO.md", "CLERK_FAST_FAQ_AND_BIO", 2600]
    ];
    // Scripts: first ~450 chars each = digest, not full 12k dump
    var scriptFiles = [
      "ch01_welcome_to_unity_energy.v1.txt",
      "ch02_meet_our_founder.v1.txt",
      "ch03_beyond_the_meter.v1.txt",
      "ch04_the_industrial_energy_challenge.v1.txt",
      "ch05_the_discovery.v1.txt",
      "ch05tech_measurement_understanding.v1.txt",
      "ch06_electrical_energy_field_tuning.v1.txt",
      "ch07_inside_cognition_hall.v1.txt",
      "ch08_human_agentic_partnership.v1.txt",
      "ch09_working_with_unity.v1.txt",
      "uc01_beyond_the_assistant.v1.txt",
      "uc02_understanding_that_compounds.v1.txt",
      "uc03_human_agentic_enterprise.v1.txt"
    ];
    mobileUnityKnowledgePromise = Promise.all([
      Promise.all(briefFiles.map(function (row) {
        return fetchTextNoStore(row[0]).then(function (txt) {
          return { label: row[1], text: trimBlock(txt, row[2]) };
        });
      })),
      Promise.all(scriptFiles.map(function (name) {
        var url = "/unity-traveler-card-v1/data/knowledge/scripts/" + name;
        return fetchTextNoStore(url).then(function (txt) {
          return { label: name.replace(/\.v1\.txt$/, ""), text: trimBlock(txt, 560) };
        });
      }))
    ]).then(function (results) {
      var briefs = results[0] || [];
      var scripts = results[1] || [];
      var out = [];
      out.push("# UNITY PUBLIC KNOWLEDGE (compact projection for Live)");
      out.push("Answer from this evidence first. If not covered, say you do not have verified public detail yet and offer Unity Resources chapters.");
      briefs.forEach(function (b) {
        if (!b.text) return;
        out.push("\n## " + b.label + "\n" + b.text);
      });
      out.push("\n## CHAPTER DIGESTS (13 scripts — condensed)");
      scripts.forEach(function (s) {
        if (!s.text) return;
        out.push("\n### " + s.label + "\n" + s.text);
      });
      mobileUnityKnowledgeText = out.join("\n").trim();
      return mobileUnityKnowledgeText;
    }).catch(function (err) {
      console.warn("[tCard] knowledge pack load failed", err);
      mobileUnityKnowledgeText = "";
      return "";
    });
    return mobileUnityKnowledgePromise;
  }

    function composeMobileSessionInstructions(opts) {
    opts = opts || {};
    // CRITICAL: Live mint fails / mic dies if instructions are huge.
    // Mint = COS + engagement only. Knowledge is separate compact digest.
    var LIVE_CAP = opts.forMint === false ? 12000 : 5500;
    var parts = [];
    parts.push("# PROFESSOR MAXWELL — MOBILE UNITY TRAVELER");
    parts.push("DOMAIN_ID: mobile-unity-traveler");
    parts.push("SURFACE: tCard Discuss · Luis traveler card");
    parts.push("COS authority: Base + Mobile Domain + Persona. Public write OFF. No private desk.");
    parts.push("DOORWAY: named traveler once if natural — visitor is not assumed to be that person. SUBJECT: Unity Energy and Cognition Partner (public Q&A).");
    parts.push("SPEAK FIRST with the opening greeting, then listen. Short answers. Depth on request.");
    parts.push("Say M P T S as four letters. PF is kW/kVA (not energy-conversion efficiency).");
    if (professorCosComposeText) {
      parts.push("\n# COS STACK\n" + trimBlock(professorCosComposeText, opts.forMint === false ? 7000 : 3200));
    }
    if (travelerEngagementText) {
      parts.push("\n# ENGAGEMENT\n" + trimBlock(travelerEngagementText, opts.forMint === false ? 3200 : 1800));
    }
    var aiBrief = unityAiAgenticBriefText || FALLBACK_UNITY_AI_BRIEF();
    parts.push("\n# UNITY AI / COGNITION PARTNER (answer fast)\n" + trimBlock(aiBrief, opts.forMint === false ? 1400 : 900));
    if (opts.includeKnowledge && mobileUnityKnowledgeText) {
      var head = parts.join("\n\n");
      var remain = Math.max(800, LIVE_CAP - head.length - 40);
      parts.push("\n# UNITY KNOWLEDGE DIGEST\n" + trimBlock(mobileUnityKnowledgeText, remain));
    }
    return trimBlock(parts.join("\n\n").trim(), LIVE_CAP);
  }

function loadAllMobileProfessorContext() {
    // COS + engagement + AI brief first; knowledge pack best-effort and must not hang start
    return Promise.all([
      loadProfessorCosCompose().catch(function () { return ""; }),
      loadTravelerEngagementBrief().catch(function () { return ""; }),
      loadUnityAiAgenticBrief().catch(function () { return ""; }),
      Promise.race([
        loadMobileUnityKnowledgePack().catch(function () { return ""; }),
        new Promise(function (resolve) { setTimeout(function () { resolve(mobileUnityKnowledgeText || ""); }, 2500); })
      ])
    ]).then(function () {
      return composeMobileSessionInstructions();
    });
  }

  // Prefetch so Notify Clerk has COS + Unity texts ready
  // Prefetch so Notify Clerk has COS + Unity texts ready
  try {
    loadAllMobileProfessorContext();
  } catch (ePrefetch) {}

  function applyTcardClerkConfig() {
    var origin = window.location.origin;
    var embed = origin + "/openai_renderer/index.html?v=tcard-nb-thanks-10&from=tcard";
    // Widget getVoiceConfig() reads MAXWELLIAN_HUME only — HUME_CHARACTER_CONFIG is ignored.
    // Keep both objects in sync for any legacy readers.
    window.MAXWELLIAN_HUME = window.MAXWELLIAN_HUME || {};
    window.HUME_CHARACTER_CONFIG = window.HUME_CHARACTER_CONFIG || window.MAXWELLIAN_HUME;
    // Prefer a single shared object so later writes cannot diverge.
    if (window.HUME_CHARACTER_CONFIG !== window.MAXWELLIAN_HUME) {
      try {
        Object.keys(window.HUME_CHARACTER_CONFIG).forEach(function (k) {
          if (window.MAXWELLIAN_HUME[k] === undefined) {
            window.MAXWELLIAN_HUME[k] = window.HUME_CHARACTER_CONFIG[k];
          }
        });
      } catch (eMerge) {}
      window.HUME_CHARACTER_CONFIG = window.MAXWELLIAN_HUME;
    }
    var cfg = window.MAXWELLIAN_HUME;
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
    cfg.clerk_page_access_control_enabled = false;
    cfg.clerk_voice_allowed_pages = cfg.clerk_voice_allowed_pages || [];
    ["luis", "unity", "unity/luis", "card", "tcard", "index"].forEach(function (p) {
      if (cfg.clerk_voice_allowed_pages.indexOf(p) === -1) cfg.clerk_voice_allowed_pages.push(p);
    });

    // Traveler engagement: Luis doorway -> Unity subject (COVE_COM_261225r0 + Founder)
    cfg.character_name = "Clerk Maxwell";
    cfg.character_id = "clerk-maxwell";
    cfg.default_context_source = "tcard-traveler";
    cfg.content_awareness_mode = true;
    cfg.content_awareness_scope_lock = true;
    cfg.clerk_onboard_enabled = true;
    cfg.clerk_onboard_refresh_on_launch = true;
    cfg.clerk_onboard_primer_url =
      "/unity-traveler-card-v1/data/knowledge/clerk_traveler_engagement.v1.md?v=cos-1798341201";
    cfg.clerk_onboard_primer_file =
      "eestream/eWebmaster/CognitionTraveler/unity-traveler-card-v1/data/knowledge/clerk_traveler_engagement.v1.md";
    cfg.clerk_onboard_primer_char_limit = 4200;
    var tcardUnityOpening =
      "Hello — I'm Professor Maxwell, Agentic Chief Scientist at Unity Energy. Welcome. How may I help you learn about Unity today?";
    cfg.opening_greeting = tcardUnityOpening;
    cfg.first_message = tcardUnityOpening;
    cfg.opening_line = tcardUnityOpening;
    cfg.page_context_opening_line = tcardUnityOpening;
    cfg.openai_auto_greeting_text = tcardUnityOpening;
    cfg.openai_auto_greeting_enabled = true;
    cfg.opening_line = tcardUnityOpening;
    cfg.page_context_opening_line = tcardUnityOpening;
    // One professor only — prevent second delayed board greeter / twin voice
    cfg.single_session = true;
    cfg.openai_disable_delayed_followup = true;
    cfg.openai_delayed_followup_enabled = false;
    cfg.source = "tcard-traveler";
    cfg.force_unity_start_gate = true; // Notify Clerk is the Live start gesture
    cfg.use_unity_start_gate = true;
    // Lock spoken subject to Unity even when browser path ends in /luis/
    cfg.tcard_engagement_lock = true;
    cfg.engagement_mode = "unity_public_teacher";
    cfg.default_source_page = "unity-energy";
    cfg.page_context_name_request_line =
      "What would you like to know about Unity Energy first?";
    cfg.page_context_followup_prompt =
      "After answering, ask one concise Unity follow-up — not a page/UI question.";
    cfg.engagement_protocol =
      "You are Clerk Maxwell, Agentic Chief Scientist at Unity Energy. Visitor reached you through traveler Luis Alvarez's tCard - acknowledge that doorway once if natural, but the SUBJECT is Unity Energy (company, science, industrial field understanding), not Luis's page. FIRST spoken turn: welcome to Unity via traveler Luis, then offer help learning about Unity. Never treat page routing, tCard/CTE codenames, or 'you are on Luis page' as the topic. Do not assume the visitor is Luis. No private Santiago, traveler workspace, investor room, or operational Clerk. Speech-ready plain language.";
    cfg.response_precedence_guidance =
      "Opening is Unity-first only. Never greet with page/location/host labels. After opening: answer Unity questions with immediate enterprise clarity, then technical depth on request. PF is kW/kVA not energy efficiency; say M P T S as four letters; voltages as volts.";
    cfg.content_grounding_policy =
      "Authoritative sources: Unity engagement brief and approved public Unity materials only. Do not narrate HTML page identity. No invented outcomes, pricing, or private data.";
    cfg.unknown_answer_fallback =
      "I don't have enough verified public Unity context for that yet. Ask another way, or open Study with Unity for prepared chapters.";
    cfg.content_awareness_scope_fallback_message =
      "I can answer from public Unity Energy context. Private traveler notes and investor materials stay out of scope.";
    cfg.content_awareness_allowed_files = [
      "unity-traveler-card-v1/data/knowledge/professor_maxwell_cos/PM_BASE_COS.v0.1.md",
      "unity-traveler-card-v1/data/knowledge/professor_maxwell_cos/PM_DOMAIN_mobile_traveler.v0.1.md",
      "unity-traveler-card-v1/data/knowledge/professor_maxwell_cos/PM_PERSONA_AND_VOICE_SPEC.v0.1.md",
      "unity-traveler-card-v1/data/knowledge/clerk_traveler_engagement.v1.md",
      "unity-traveler-card-v1/data/knowledge/public_narration_manifest.v1.json",
      "unity-traveler-card-v1/data/catalog/unity_audio_catalog.v1.json",
      "unity-traveler-card-v1/data/knowledge/scripts/",
      "maxwellian/briefs/CLERK_FAST_FAQ_AND_BIO.md",
      "maxwellian/briefs/SPEAK_WITH_CLERK_ONBOARD.md",
      "maxwellian/briefs/UNITY_COMPANY_KNOWLEDGE_260324.md",
      "maxwellian/briefs/LIVING_Unity_What_We_Do.md"
    ];
    cfg.content_awareness_page_source_files = cfg.content_awareness_page_source_files || {};
    // Public Unity knowledge only — do NOT bind Luis HTML as spoken page context
    cfg.content_awareness_page_source_files["unity-energy"] = [
      "unity-traveler-card-v1/data/knowledge/clerk_traveler_engagement.v1.md",
      "maxwellian/briefs/LIVING_Unity_What_We_Do.md",
      "maxwellian/briefs/UNITY_COMPANY_KNOWLEDGE_260324.md",
      "maxwellian/briefs/CLERK_FAST_FAQ_AND_BIO.md"
    ];
    cfg.content_awareness_page_source_files["unity-traveler-tcard"] =
      cfg.content_awareness_page_source_files["unity-energy"];
    cfg.content_awareness_page_source_files.tcard =
      cfg.content_awareness_page_source_files["unity-energy"];
    cfg.page_context_profiles = cfg.page_context_profiles || {};
    var unityEnergyProfile = {
      title: "Unity Energy",
      summary:
        "Visitor reached Clerk through traveler Luis Alvarez tCard. Acknowledge Luis as doorway once; primary topic is Unity Energy - not the profile page or route name.",
      session_context:
        "ENGAGEMENT LOCK: Unity Energy is the subject. Luis Alvarez traveler card is only the doorway. Do not say the visitor is on Luis's page. First spoken turn must welcome to Unity via traveler Luis, then invite Unity questions.",
      key_points: [
        "Open Unity-first; name traveler Luis once as doorway only.",
        "Answer about Unity Energy company, science, and industrial field work.",
        "Never make the card host page, route slug, or tCard UI the topic."
      ],
    };
    cfg.page_context_profiles["unity-energy"] = unityEnergyProfile;
    cfg.page_context_profiles["unity-traveler-tcard"] = unityEnergyProfile;
    cfg.page_context_profiles.tcard = unityEnergyProfile;
    // Live URL leaf is often /luis/ — map that slug to Unity subject, not host-page talk.
    cfg.page_context_profiles.luis = unityEnergyProfile;
    cfg.page_context_profiles.card = unityEnergyProfile;
    cfg.content_awareness_page_source_files.luis =
      cfg.content_awareness_page_source_files["unity-energy"];
    cfg.content_awareness_page_source_files.card =
      cfg.content_awareness_page_source_files["unity-energy"];
    var composed = "";
    try { composed = composeMobileSessionInstructions(); } catch (eComp) { composed = ""; }
    if (!composed) {
      if (typeof professorCosComposeText === "string" && professorCosComposeText) composed += professorCosComposeText + "\n\n";
      if (travelerEngagementText) composed += travelerEngagementText;
    }
    if (composed) {
      cfg.system_prompt_text = composed.slice(0, 5500);
      cfg.session_context = "";
      cfg.maxwellian_knowledge_seed = composed.slice(0, 1200);
    }
    cfg.professor_domain_id = "mobile-unity-traveler";
    if (typeof PROFESSOR_COS_MANIFEST !== "undefined") {
      cfg.professor_cos_manifest = PROFESSOR_COS_MANIFEST;
      cfg.professor_domain_id = "mobile-unity-traveler";
      cfg.professor_cos_version =
        "base:" + PROFESSOR_COS_MANIFEST.base_cos_revision +
        "|domain:" + PROFESSOR_COS_MANIFEST.domain_revision;
    }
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
voiceReady = loadScript("/public_release_flags.js?v=tcard-4")
      .then(function () { return loadScript("/hume_auth_bootstrap.js?v=tcard-4"); })
      .then(function () { return loadScript("/hume_character_config.js?v=tcard-4"); })
      .then(function () { applyTcardClerkConfig(); return loadScript("/clerk_voice_widget.js?v=tcard-7-twostep"); })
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

    function reviveClerkVoiceModalShell() {
    var modal = document.getElementById("clerkVoiceModal");
    if (!modal) return null;
    try {
      modal.hidden = false;
      modal.removeAttribute("hidden");
      modal.style.display = "block";
      modal.style.visibility = "visible";
      modal.classList.add("active");
      modal.classList.remove("tcard-soft-hidden");
    } catch (e) {}
    return modal;
  }

  function softHideClerkModal() {
    // Invisible but ALIVE full viewport — never 1px/offscreen (kills WebRTC).
    var modal = reviveClerkVoiceModalShell() || document.getElementById("clerkVoiceModal");
    if (!modal) return;
    modal.classList.add("tcard-soft-hidden");
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "true");
    modal.hidden = false;
    modal.removeAttribute("hidden");
    modal.style.display = "block";
    modal.style.position = "fixed";
    modal.style.left = "0";
    modal.style.top = "0";
    modal.style.right = "0";
    modal.style.bottom = "0";
    modal.style.width = "100vw";
    modal.style.height = "100vh";
    modal.style.minWidth = "100vw";
    modal.style.minHeight = "100vh";
    modal.style.opacity = "0";
    modal.style.pointerEvents = "none";
    modal.style.overflow = "hidden";
    modal.style.zIndex = "2";
    modal.style.visibility = "visible";
    modal.style.transform = "none";
    modal.style.clipPath = "none";
    // Keep iframe painted at real size for Live audio
    try {
      modal.querySelectorAll("iframe").forEach(function (ifr) {
        ifr.style.width = "100%";
        ifr.style.height = "100%";
        ifr.style.minWidth = "640px";
        ifr.style.minHeight = "480px";
        ifr.style.opacity = "0.02"; // tiny opacity keeps some engines from suspending
        ifr.style.pointerEvents = "none";
        ifr.removeAttribute("hidden");
        ifr.style.display = "block";
      });
    } catch (e2) {}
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

  /**
   * Safari-critical: arm microphone on the *same user gesture* as Touch to enter.
   * Iframe getUserMedia after a 4s reveal loses the gesture and prompts then fails.
   */
  var hostMicArmPromise = null;
  function armHostMicrophone() {
    if (hostMicArmPromise) return hostMicArmPromise;
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      hostMicArmPromise = Promise.reject(new Error("Microphone API unavailable"));
      return hostMicArmPromise;
    }
    hostMicArmPromise = navigator.mediaDevices
      .getUserMedia({ audio: true, video: false })
      .then(function (stream) {
        // Keep host tracks ALIVE until Live session_started.
        // Stopping too early made Safari drop permission and kill the mic LED.
        try {
          window.__tcardClerkMicTracks = window.__tcardClerkMicTracks || [];
          stream.getTracks().forEach(function (tr) {
            try { tr.enabled = true; } catch (eEn) {}
            window.__tcardClerkMicTracks.push(tr);
          });
          window.__tcardHostMicStream = stream;
        } catch (eKeep) {}
        window.__tcardHostMicGranted = true;
        console.info("[tCard] host mic armed (permission sticky; releasing host tracks for Live iframe)");
        // Permission is origin-scoped; free the device so iframe getUserMedia can succeed.
        setTimeout(function () {
          try { releaseHostMicAfterLiveOwns(); } catch (eD) {}
        }, 350);
        return true;
      })
      .catch(function (err) {
        hostMicArmPromise = null;
        console.warn("[tCard] host mic arm failed", err);
        throw err;
      });
    return hostMicArmPromise;
  }

  function releaseHostMicAfterLiveOwns() {
    // Call only AFTER Live iframe has its own getUserMedia
    try {
      if (window.__tcardClerkMicTracks && window.__tcardClerkMicTracks.forEach) {
        window.__tcardClerkMicTracks.forEach(function (tr) {
          try { tr.stop(); } catch (eS) {}
        });
      }
      window.__tcardClerkMicTracks = [];
      window.__tcardHostMicStream = null;
    } catch (eR) {}
    hostMicArmPromise = null;
  }

  function releaseHostMicrophoneArm() {
    try {
      if (window.__tcardClerkMicTracks && window.__tcardClerkMicTracks.forEach) {
        window.__tcardClerkMicTracks.forEach(function (tr) {
          try { tr.stop(); } catch (eS) {}
        });
      }
      window.__tcardClerkMicTracks = [];
    } catch (eR) {}
    hostMicArmPromise = null;
  }

  /** Visible coach line on the live Discuss stage (entrance #clerkState is hidden). */
  function setDiscussCoach(msg, opts) {
    opts = opts || {};
    var text = String(msg || "").trim();
    var hint = document.getElementById("clerkTapHint");
    var state = document.getElementById("clerkState");
    var nbStatus = document.getElementById("clerkNotebooksStatus");
    if (hint) {
      hint.hidden = false;
      hint.removeAttribute("hidden");
      hint.textContent = text;
      hint.classList.toggle("is-coach-alert", !!opts.alert);
    }
    if (state) state.textContent = text;
    if (opts.alsoNotebooks && nbStatus) {
      nbStatus.hidden = false;
      nbStatus.removeAttribute("hidden");
      nbStatus.textContent = text;
    }
  }

  function micPermissionHelpText(err) {
    var host = (location && location.hostname) || "this site";
    var isIOS = false;
    try {
      isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent || "") ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    } catch (eI) {}
    var name = "";
    try { name = err && (err.name || err.message) ? String(err.name || err.message) : ""; } catch (eN) {}
    if (/NotAllowed|Permission|denied|Dismissed/i.test(name) || !name) {
      if (isIOS) {
        return (
          "iPhone needs microphone permission. When Safari asks, tap Allow. " +
          "If no popup: tap aA left of the address bar → Website Settings → Microphone → Allow, " +
          "then tap Notify Clerk again. (Site: " + host + ")"
        );
      }
      return (
        "Microphone is blocked for " + host + ". Tap Allow on the browser prompt. " +
        "If you already denied it, open the lock/tune icon in the address bar → Microphone → Allow, " +
        "then tap Notify Clerk again."
      );
    }
    if (/NotFound|DevicesNotFound/i.test(name)) {
      return "No microphone found on this device.";
    }
    if (/NotReadable|TrackStart|Abort/i.test(name)) {
      return "Microphone is busy in another app. Close other calls, then tap Notify Clerk again.";
    }
    return "Could not open the microphone (" + name + "). Tap Notify Clerk again after allowing access.";
  }

  /** Programmatic + gesture: press widget Start so Live getUserMedia is allowed */
  function pressClerkLiveStart() {
    reviveClerkVoiceModalShell();
    softHideClerkModal();
    try {
      if (typeof window.__MX_PRESS_CLERK_START === "function") {
        var pressed = window.__MX_PRESS_CLERK_START();
        if (pressed) {
          console.info("[tCard] pressClerkLiveStart via __MX_PRESS_CLERK_START");
          return true;
        }
      }
    } catch (eMx) {}
    var startBtn =
      document.getElementById("clerkVoiceStartBtn") ||
      document.querySelector("#clerkVoiceModal [data-action='start']") ||
      document.querySelector("#clerkVoiceModal button.start, #clerkVoiceModal .start-btn, #clerkVoiceModal button");
    if (startBtn) {
      try {
        startBtn.hidden = false;
        startBtn.disabled = false;
        startBtn.style.display = "";
        startBtn.click();
        console.info("[tCard] pressClerkLiveStart clicked", startBtn.id || startBtn.className);
        return true;
      } catch (e) {
        console.warn("[tCard] startBtn click failed", e);
      }
    }
    try {
      if (typeof window.startClerkLiveSession === "function") {
        window.startClerkLiveSession();
        return true;
      }
    } catch (e3) {}
    try {
      if (typeof window.__MX_START_LIVE === "function") {
        window.__MX_START_LIVE();
        return true;
      }
    } catch (e4) {}
    console.warn("[tCard] pressClerkLiveStart: no start control found");
    return false;
  }



  /* ===== Direct tCard Live (bypass widget modal — Safari kills WebRTC when modal is cancelled/reloaded) ===== */
  var tcardDirectLive = {
    started: false,
    starting: false,
    frameReady: false,
    bound: false,
  };

  /* ===== Mobile Professor session memory (CES recall + COM export) =====
   * On-device only (localStorage). Durable Maxwellian file = export COM then
   * file under CognitionTraveler/MobileProfessor/Communication/ (not Director Hall).
   */

  /** Public shared-card default vs operator field mode.
   *  Shared traveler link: simple COS — traveler doorway, Unity + Cognition Partner Q&A only.
   *  Operator mode (explicit): Luis partner / field COM tools. Never auto-on for public recipients.
   */
  function isTcardOperatorMode() {
    // 0.1 pilot: full traveler/operator chrome on public card for team testing
    try {
      var cfg = window.__tcardConfig || null;
      if (cfg && cfg.visitor_mode_enabled === true && cfg.full_traveler_mode === false) {
        /* visitor lock */
      } else if (!cfg || cfg.full_traveler_mode !== false) {
        return true;
      }
    } catch (e0) {}
    try {
      if (window.__TCARD_OPERATOR_MODE__ === true) return true;
    } catch (e1) {}
    try {
      var q = new URLSearchParams(window.location.search || "");
      if (q.get("visitor") === "1" || q.get("guest") === "1") return false;
      if (q.get("op") === "1" || q.get("operator") === "1" || q.get("field") === "1" || q.get("owner") === "1") return true;
    } catch (e2) {}
    try {
      if (localStorage.getItem("tcard_operator_mode_v1") === "1") return true;
    } catch (e3) {}
    return true; // pilot default
  }
  window.isTcardOperatorMode = isTcardOperatorMode;
  window.applyTcardOperatorChrome = applyTcardOperatorChrome;

  function setTcardOperatorMode(on) {
    try {
      window.__TCARD_OPERATOR_MODE__ = !!on;
      if (on) localStorage.setItem("tcard_operator_mode_v1", "1");
      else localStorage.removeItem("tcard_operator_mode_v1");
    } catch (e) {}
  }

  var tcardPmMemory = {
    storageKey: "tcard_pm_memory_v1",
    maxPacks: 12,
    maxTurnsPerPack: 80,
    maxRecallChars: 3200,
    active: null
  };

  function pmNowIso() {
    try { return new Date().toISOString(); } catch (e) { return ""; }
  }

  function pmStampSlug() {
    var d = new Date();
    function z(n) { return (n < 10 ? "0" : "") + n; }
    var y = String(d.getUTCFullYear()).slice(2);
    return y + z(d.getUTCMonth() + 1) + z(d.getUTCDate());
  }

  function pmLoadStore() {
    try {
      var raw = localStorage.getItem(tcardPmMemory.storageKey);
      if (!raw) return { version: 1, packs: [] };
      var o = JSON.parse(raw);
      if (!o || !Array.isArray(o.packs)) return { version: 1, packs: [] };
      return o;
    } catch (e) {
      return { version: 1, packs: [] };
    }
  }

  function pmSaveStore(store) {
    try {
      localStorage.setItem(tcardPmMemory.storageKey, JSON.stringify(store));
      return true;
    } catch (e) {
      console.warn("[tCard] pm memory save failed", e);
      return false;
    }
  }

  function pmStartActiveSession() {
    if (tcardPmMemory.active && tcardPmMemory.active.turns && tcardPmMemory.active.turns.length) {
      return tcardPmMemory.active;
    }
    tcardPmMemory.active = {
      id: "pm-" + Date.now(),
      started_at: pmNowIso(),
      ended_at: "",
      surface: "tcard-mobile-professor",
      host: (location && location.host) || "",
      traveler: "luis",
      turns: [],
      summary: ""
    };
    return tcardPmMemory.active;
  }

  function pmRecordTurn(role, text) {
    var body = String(text || "").replace(/\s+/g, " ").trim();
    if (!body) return;
    var r = String(role || "unknown").toLowerCase();
    if (r !== "user" && r !== "assistant") r = "other";
    var sess = pmStartActiveSession();
    var last = sess.turns.length ? sess.turns[sess.turns.length - 1] : null;
    if (last && last.role === r && last.text === body) return;
    sess.turns.push({ t: pmNowIso(), role: r, text: body.slice(0, 4000) });
    if (sess.turns.length > tcardPmMemory.maxTurnsPerPack) {
      sess.turns = sess.turns.slice(-tcardPmMemory.maxTurnsPerPack);
    }
  }

  function pmBuildSummary(sess) {
    sess = sess || tcardPmMemory.active;
    if (!sess || !sess.turns || !sess.turns.length) return "No spoken turns captured in this Discuss session.";
    var userQs = [];
    var asstBits = [];
    sess.turns.forEach(function (tr) {
      if (tr.role === "user") userQs.push(tr.text);
      else if (tr.role === "assistant") asstBits.push(tr.text);
    });
    var lines = [];
    lines.push("Discuss turns: " + sess.turns.length + " (visitor " + userQs.length + " · professor " + asstBits.length + ").");
    if (userQs.length) {
      lines.push("Visitor topics:");
      userQs.slice(-8).forEach(function (q, i) {
        lines.push("  " + (i + 1) + ". " + q.slice(0, 220));
      });
    }
    if (asstBits.length) {
      lines.push("Professor highlights:");
      asstBits.slice(-6).forEach(function (a, i) {
        lines.push("  " + (i + 1) + ". " + a.slice(0, 220));
      });
    }
    lines.push("CES recall: keep these topics ready without re-briefing the full conversation.");
    return lines.join("\n");
  }

  function pmFinalizeActive(opts) {
    opts = opts || {};
    var sess = tcardPmMemory.active;
    if (!sess) return null;
    if (!sess.turns || !sess.turns.length) {
      if (!opts.keepEmpty) {
        tcardPmMemory.active = null;
        return null;
      }
    }
    sess.ended_at = pmNowIso();
    sess.summary = pmBuildSummary(sess);
    var store = pmLoadStore();
    store.packs = store.packs.filter(function (p) { return p && p.id !== sess.id; });
    store.packs.unshift(sess);
    if (store.packs.length > tcardPmMemory.maxPacks) store.packs = store.packs.slice(0, tcardPmMemory.maxPacks);
    pmSaveStore(store);
    tcardPmMemory.active = null;
    return sess;
  }

  function pmRecallBlock() {
    var store = pmLoadStore();
    if (!store.packs || !store.packs.length) return "";
    var parts = [];
    parts.push("# PRIOR MOBILE PROFESSOR DISCUSS (same-device CES recall)");
    parts.push("Use as continuity for this visitor/operator on this device. Do not invent sessions that are not listed. Prefer newest packs.");
    var used = 0;
    for (var i = 0; i < store.packs.length && i < 5; i++) {
      var pk = store.packs[i];
      if (!pk) continue;
      var block = "## Pack " + (i + 1) + " · " + (pk.started_at || "") + "\n" + (pk.summary || "(no summary)");
      if (used + block.length > tcardPmMemory.maxRecallChars) break;
      parts.push(block);
      used += block.length;
    }
    return parts.join("\n\n").trim();
  }

  function pmBuildComMarkdown(sess) {
    sess = sess || null;
    if (!sess) {
      var store = pmLoadStore();
      sess = store.packs && store.packs[0];
    }
    if (!sess) return "";
    var stamp = pmStampSlug();
    var title = "Mike_Field_Discuss";
    var lines = [];
    lines.push("# PROFESSOR_MOBILE_COM_" + stamp + "r0_" + title);
    lines.push("");
    lines.push("**FROM:** PROFESSOR MAXWELL (Mobile Traveler)");
    lines.push("**TO:** MIKE · COVE (field continuity)");
    lines.push("**DATE:** " + (sess.ended_at || sess.started_at || pmNowIso()));
    lines.push("**SURFACE:** tCard Discuss · " + (sess.host || ""));
    lines.push("**TRAVELER_DOOR:** " + (sess.traveler || "luis"));
    lines.push("**SESSION_ID:** " + (sess.id || ""));
    lines.push("**LANE:** CognitionTraveler/MobileProfessor/Communication/");
    lines.push("**NOT:** Maxwellian/DirectorLibrary (Hall) — different professor surface");
    lines.push("");
    lines.push("## Summary");
    lines.push("");
    lines.push(sess.summary || pmBuildSummary(sess));
    lines.push("");
    lines.push("## Transcript (captured)");
    lines.push("");
    (sess.turns || []).forEach(function (tr) {
      var who = tr.role === "user" ? "VISITOR" : (tr.role === "assistant" ? "PROFESSOR" : String(tr.role || "").toUpperCase());
      lines.push("**" + who + "** · " + (tr.t || ""));
      lines.push(tr.text || "");
      lines.push("");
    });
    lines.push("## Filing");
    lines.push("");
    lines.push("Save this file to:");
    lines.push("`eestream/eWebmaster/CognitionTraveler/MobileProfessor/Communication/`");
    lines.push("");
    lines.push("On-device recall key: `tcard_pm_memory_v1`");
    lines.push("");
    return lines.join("\n");
  }

  function pmDownloadCom(sess) {
    var md = pmBuildComMarkdown(sess);
    if (!md) {
      setDiscussCoach("No discussion captured yet — talk with Professor first, then Save COM.", { alert: true });
      return false;
    }
    var stamp = pmStampSlug();
    var name = "PROFESSOR_MOBILE_COM_" + stamp + "r0_Mike_Field_Discuss.md";
    try {
      var blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (e0) {}
        try { a.remove(); } catch (e1) {}
      }, 800);
      setDiscussCoach("COM downloaded: " + name + " — file under MobileProfessor/Communication/ for Maxwellian keep.");
      return true;
    } catch (e) {
      console.warn("[tCard] COM download failed", e);
      setDiscussCoach("Could not download COM on this browser — copy from console if needed.", { alert: true });
      return false;
    }
  }

  function pmInjectRecallIntoCfg(cfg) {
    if (!cfg) return cfg;
    var recall = pmRecallBlock();
    if (!recall) return cfg;
    var add = "\n\n" + recall;
    function appendField(key, cap) {
      if (typeof cfg[key] !== "string") return;
      var next = (cfg[key] || "") + add;
      if (cap && next.length > cap) next = next.slice(0, cap - 1) + "…";
      cfg[key] = next;
    }
    appendField("system_prompt_text", 6000);
    appendField("instructions", 6000);
    cfg.mobile_professor_recall_chars = recall.length;
    return cfg;
  }

  function pmBuildFieldComMarkdown(sess, meta) {
    meta = meta || {};
    sess = sess || null;
    if (!sess) {
      var store = pmLoadStore();
      sess = (tcardPmMemory.active && tcardPmMemory.active.turns && tcardPmMemory.active.turns.length)
        ? tcardPmMemory.active
        : (store.packs && store.packs[0]);
    }
    if (!sess) return "";
    var stamp = pmStampSlug();
    var title = meta.title || "CES_Field_Note";
    var lines = [];
    lines.push("# PROFESSOR_MOBILE_COM_" + stamp + "r0_" + title);
    lines.push("");
    lines.push("**FROM:** PROFESSOR MAXWELL (Mobile Traveler · assigned to Luis Alvarez)");
    lines.push("**TO:** MIKE · COVE · (optional route via Santiago desk)");
    lines.push("**DATE:** " + (sess.ended_at || pmNowIso()));
    lines.push("**TRAVELER:** Luis Alvarez (COO) · Unity Energy");
    lines.push("**SURFACE:** tCard field Discuss");
    lines.push("**LANE:** CognitionTraveler/MobileProfessor/Communication/");
    lines.push("**TYPE:** Field note / vendor-show capture");
    lines.push("");
    lines.push("## Assignment");
    lines.push("Professor Maxwell is the Unity field cognition partner on Luis’s traveler card. Santiago remains private desk/ops; this COM is the Professor knowledge/field lane.");
    lines.push("");
    lines.push("## Field context");
    lines.push("- Event / place: " + (meta.place || "CES / field (fill if known)"));
    lines.push("- Company / vendor: " + (meta.company || "(from discussion — see transcript)"));
    lines.push("- People met: " + (meta.people || "(from discussion)"));
    lines.push("- Unity candidate hypothesis: " + (meta.candidate || "Review transcript — label as hypothesis only, not a deal."));
    lines.push("");
    lines.push("## Summary");
    lines.push(sess.summary || pmBuildSummary(sess));
    lines.push("");
    lines.push("## Recommended next questions (Unity band)");
    lines.push("1. Where is their industrial energy field measured today (beyond the utility meter)?");
    lines.push("2. What reactive / distortion / thermal symptoms show up in operations?");
    lines.push("3. Who owns power quality vs production uptime decisions?");
    lines.push("4. What would a short measurement learning engagement look like for them?");
    lines.push("");
    lines.push("## Transcript excerpt");
    lines.push("");
    (sess.turns || []).slice(-40).forEach(function (tr) {
      var who = tr.role === "user" ? "TRAVELER/OPERATOR" : (tr.role === "assistant" ? "PROFESSOR" : String(tr.role || "").toUpperCase());
      lines.push("**" + who + "** · " + (tr.t || ""));
      lines.push(tr.text || "");
      lines.push("");
    });
    lines.push("## Filing");
    lines.push("Place under `eestream/eWebmaster/CognitionTraveler/MobileProfessor/Communication/`.");
    lines.push("Do not file in DirectorLibrary/Hall unless Cove redirects.");
    lines.push("");
    return lines.join("\n");
  }

  function pmDownloadFieldCom(meta) {
    var sess = null;
    try {
      if (tcardPmMemory.active && tcardPmMemory.active.turns && tcardPmMemory.active.turns.length) {
        sess = JSON.parse(JSON.stringify(tcardPmMemory.active));
        sess.ended_at = pmNowIso();
        sess.summary = pmBuildSummary(sess);
        var store = pmLoadStore();
        store.packs = store.packs.filter(function (x) { return x && x.id !== sess.id; });
        store.packs.unshift(sess);
        if (store.packs.length > tcardPmMemory.maxPacks) store.packs = store.packs.slice(0, tcardPmMemory.maxPacks);
        pmSaveStore(store);
      }
    } catch (e0) {}
    var md = pmBuildFieldComMarkdown(sess, meta || {});
    if (!md) {
      setDiscussCoach("No field discussion captured yet — talk first, then Field Note / Save COM.", { alert: true });
      return false;
    }
    var stamp = pmStampSlug();
    var name = "PROFESSOR_MOBILE_COM_" + stamp + "r0_CES_Field_Note.md";
    try {
      var blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (e1) {}
        try { a.remove(); } catch (e2) {}
      }, 800);
      setDiscussCoach("Field COM ready: " + name + " — file in MobileProfessor/Communication/ (Luis partner lane).");
      return true;
    } catch (e) {
      setDiscussCoach("Field COM download failed on this browser.", { alert: true });
      return false;
    }
  }

  function pmDetectFieldComIntent(text) {
    var s = String(text || "").toLowerCase();
    if (!s) return false;
    return /(record (that|this|it)|send (a |the )?com|file (that|this|a )?(note|com)|save (a |the )?(com|note)|write (a |the )?com|vendor .+ (record|note)|booth walk|field note)/i.test(s);
  }

  var TCARD_COM_LIB_KEY = "tcard_pm_com_library_v1";

  function pmLoadComLibrary() {
    try {
      var raw = localStorage.getItem(TCARD_COM_LIB_KEY);
      if (!raw) return { version: 1, items: [] };
      var o = JSON.parse(raw);
      if (!o || !Array.isArray(o.items)) return { version: 1, items: [] };
      return o;
    } catch (e) {
      return { version: 1, items: [] };
    }
  }

  function pmSaveComLibrary(lib) {
    try {
      localStorage.setItem(TCARD_COM_LIB_KEY, JSON.stringify(lib));
      return true;
    } catch (e) {
      return false;
    }
  }

  function pmLiveTranscriptText() {
    var lines = [];
    try {
      var sess = tcardPmMemory && tcardPmMemory.active;
      if (sess && sess.turns && sess.turns.length) {
        sess.turns.forEach(function (tr) {
          var who = tr.role === "user" ? "LUIS/TRAVELER" : (tr.role === "assistant" ? "PROFESSOR" : String(tr.role || "").toUpperCase());
          lines.push(who + ": " + (tr.text || ""));
        });
      }
    } catch (e) {}
    return lines.join("\n\n");
  }

  function pmRenderComLibraryList() {
    var ul = document.getElementById("clerkComLibraryList");
    if (!ul) return;
    var lib = pmLoadComLibrary();
    ul.innerHTML = "";
    if (!lib.items.length) {
      var empty = document.createElement("li");
      empty.textContent = "No saved COMs yet on this device.";
      ul.appendChild(empty);
      return;
    }
    lib.items.slice(0, 12).forEach(function (it) {
      var li = document.createElement("li");
      var when = (it.saved_at || "").slice(0, 16).replace("T", " ");
      li.textContent = (when || "COM") + " · " + (it.company || "General") + " · " + (it.contact || "—");
      ul.appendChild(li);
    });
  }

  function openClerkComPanel(mode) {
    mode = mode || "com";
    try { setTcardOperatorMode(true); } catch (e0) {}
    try { applyTcardOperatorChrome(); } catch (e1) {}
    var panel = document.getElementById("clerkComPanel");
    if (!panel) {
      setDiscussCoach("COM panel missing — hard refresh the card.", { alert: true });
      return;
    }
    panel.hidden = false;
    panel.removeAttribute("hidden");
    try {
      var speak = document.getElementById("panel-speak");
      if (speak) speak.classList.add("clerk-com-open");
    } catch (eOpenCls) {}
    var title = document.getElementById("clerkComPanelTitle");
    var help = document.getElementById("clerkComHelp");
    if (mode === "field") {
      if (title) title.textContent = "Field Note package";
      if (help) help.textContent = "Review saved COMs below, add company context if needed, then Build Field Note. Downloads a PROFESSOR_MOBILE field COM for MobileProfessor/Communication (Mike + Cove).";
    } else {
      if (title) title.textContent = "Save Professor COM";
      if (help) help.textContent = "Pull live Discuss or edit notes. Add who you met. Save stores on this device and downloads a COM file to file under MobileProfessor/Communication.";
    }
    var ta = document.getElementById("clerkComTranscript");
    if (ta && !String(ta.value || "").trim()) {
      ta.value = pmLiveTranscriptText();
    }
    pmRenderComLibraryList();
    var st = document.getElementById("clerkComStatus");
    if (st) { st.hidden = true; st.textContent = ""; }
    try { setDiscussCoach("COM desk open — pull live Discuss or type notes, then Save COM."); } catch (e2) {}
  }

  function closeClerkComPanel() {
    var panel = document.getElementById("clerkComPanel");
    if (panel) {
      panel.hidden = true;
      panel.setAttribute("hidden", "");
    }
    try {
      var speak = document.getElementById("panel-speak");
      if (speak) speak.classList.remove("clerk-com-open");
    } catch (eCloseCls) {}
  }

  function pmSaveComFromPanel() {
    var company = "";
    var contact = "";
    var transcript = "";
    try { company = String((document.getElementById("clerkComCompany") || {}).value || "").trim(); } catch (e) {}
    try { contact = String((document.getElementById("clerkComContact") || {}).value || "").trim(); } catch (e) {}
    try { transcript = String((document.getElementById("clerkComTranscript") || {}).value || "").trim(); } catch (e) {}
    if (!transcript && !company && !contact) {
      var st0 = document.getElementById("clerkComStatus");
      if (st0) {
        st0.hidden = false;
        st0.textContent = "Add a transcript or company note before saving.";
      }
      return false;
    }
    var item = {
      id: "com-" + Date.now(),
      saved_at: pmNowIso(),
      company: company || "General",
      contact: contact || "",
      transcript: transcript,
      host: (location && location.host) || "",
      traveler: "luis"
    };
    var lib = pmLoadComLibrary();
    lib.items.unshift(item);
    if (lib.items.length > 40) lib.items = lib.items.slice(0, 40);
    pmSaveComLibrary(lib);

    // Also snapshot into session packs for recall
    try {
      var pack = {
        id: item.id,
        started_at: item.saved_at,
        ended_at: item.saved_at,
        surface: "tcard-com-panel",
        host: item.host,
        traveler: "luis",
        turns: transcript.split(/\n\n+/).filter(Boolean).map(function (line) {
          var m = /^(LUIS\/TRAVELER|PROFESSOR|VISITOR|USER|ASSISTANT)\s*:\s*([\s\S]*)$/i.exec(line.trim());
          if (m) {
            var role = /professor|assistant/i.test(m[1]) ? "assistant" : "user";
            return { t: item.saved_at, role: role, text: m[2].trim() };
          }
          return { t: item.saved_at, role: "user", text: line.trim() };
        }),
        summary: "COM · " + item.company + (item.contact ? (" · " + item.contact) : "") + "\n" + transcript.slice(0, 500)
      };
      var store = pmLoadStore();
      store.packs.unshift(pack);
      if (store.packs.length > tcardPmMemory.maxPacks) store.packs = store.packs.slice(0, tcardPmMemory.maxPacks);
      pmSaveStore(store);
    } catch (ePack) {}

    // Download markdown COM
    var stamp = pmStampSlug();
    var slug = String(item.company || "General").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "General";
    var md = [
      "# PROFESSOR_MOBILE_COM_" + stamp + "r0_" + slug,
      "",
      "**FROM:** PROFESSOR MAXWELL (Mobile) + Luis Alvarez (traveler)",
      "**TO:** MIKE · COVE",
      "**DATE:** " + item.saved_at,
      "**COMPANY:** " + item.company,
      "**PEOPLE:** " + (item.contact || "—"),
      "**LANE:** CognitionTraveler/MobileProfessor/Communication/",
      "",
      "## Transcript / notes",
      "",
      item.transcript,
      "",
      "## Filing",
      "Save under `eestream/eWebmaster/CognitionTraveler/MobileProfessor/Communication/`.",
      ""
    ].join("\n");
    try {
      var blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "PROFESSOR_MOBILE_COM_" + stamp + "r0_" + slug + ".md";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (e) {}
        try { a.remove(); } catch (e2) {}
      }, 600);
    } catch (eDl) {}

    pmRenderComLibraryList();
    var st = document.getElementById("clerkComStatus");
    if (st) {
      st.hidden = false;
      st.textContent = "Saved on device + download started: " + item.company;
    }
    try { setDiscussCoach("COM saved for " + item.company + " — file the download under MobileProfessor/Communication."); } catch (e3) {}
    return true;
  }

  function pmBuildFieldNoteFromLibrary() {
    var lib = pmLoadComLibrary();
    if (!lib.items.length) {
      var st0 = document.getElementById("clerkComStatus");
      if (st0) {
        st0.hidden = false;
        st0.textContent = "No saved COMs yet — Save COM first, then Build Field Note.";
      }
      return false;
    }
    var company = "";
    var contact = "";
    try { company = String((document.getElementById("clerkComCompany") || {}).value || "").trim(); } catch (e) {}
    try { contact = String((document.getElementById("clerkComContact") || {}).value || "").trim(); } catch (e) {}
    var stamp = pmStampSlug();
    var lines = [];
    lines.push("# PROFESSOR_MOBILE_COM_" + stamp + "r0_CES_Field_Note_Package");
    lines.push("");
    lines.push("**FROM:** PROFESSOR MAXWELL (Mobile) + Luis Alvarez");
    lines.push("**TO:** MIKE · COVE");
    lines.push("**DATE:** " + pmNowIso());
    lines.push("**TYPE:** Field note package (bundled traveler COMs)");
    lines.push("**LANE:** CognitionTraveler/MobileProfessor/Communication/");
    lines.push("**CONTEXT COMPANY:** " + (company || "(see items)"));
    lines.push("**PEOPLE:** " + (contact || "—"));
    lines.push("");
    lines.push("## Package summary");
    lines.push("Bundled " + lib.items.length + " on-device COM(s) from Luis traveler Discuss / capture desk.");
    lines.push("");
    lib.items.slice(0, 15).forEach(function (it, idx) {
      lines.push("## Item " + (idx + 1) + " · " + (it.company || "General"));
      lines.push("- Saved: " + (it.saved_at || ""));
      lines.push("- People: " + (it.contact || "—"));
      lines.push("");
      lines.push(it.transcript || "");
      lines.push("");
    });
    lines.push("## Filing");
    lines.push("Place under `eestream/eWebmaster/CognitionTraveler/MobileProfessor/Communication/` for Mike + Cove review.");
    lines.push("");
    var md = lines.join("\n");
    try {
      var blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "PROFESSOR_MOBILE_COM_" + stamp + "r0_CES_Field_Note_Package.md";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (e) {}
        try { a.remove(); } catch (e2) {}
      }, 600);
    } catch (eDl) {}
    var st = document.getElementById("clerkComStatus");
    if (st) {
      st.hidden = false;
      st.textContent = "Field Note package download started (" + lib.items.length + " COMs).";
    }
    try { setDiscussCoach("Field Note package ready — send the file into MobileProfessor/Communication."); } catch (e3) {}
    return true;
  }

  function pmAskProfessorToFillCom() {
    try { setTcardOperatorMode(true); } catch (e0) {}
    var company = "";
    var contact = "";
    try { company = String((document.getElementById("clerkComCompany") || {}).value || "").trim(); } catch (e) {}
    try { contact = String((document.getElementById("clerkComContact") || {}).value || "").trim(); } catch (e) {}
    var prompt =
      "Luis is filing a traveler COM. Ask him briefly, one question at a time: " +
      "(1) company or vendor name, (2) who he spoke with, (3) what mattered for Unity, " +
      "(4) whether they are a Unity conversation candidate (hypothesis only). " +
      "Then summarize clearly for a COM transcript. " +
      (company ? ("Known company field: " + company + ". ") : "") +
      (contact ? ("Known people field: " + contact + ". ") : "") +
      "SPEAK FIRST with the first question now.";
    try {
      postToTcardLive("unlock_audio", { reason: "com_fill" });
      postToTcardLive("force_greeting", {
        reason: "com_fill",
        speak_first: true,
        forceRetry: true,
        allowAfterPresence: true,
        openai_auto_greeting_text: prompt,
        opening_line: prompt
      });
      // also append as knowledge cue
      postToTcardLive("append_knowledge", {
        text: prompt,
        label: "COM_CAPTURE_REQUEST",
        speak_ack: true
      });
    } catch (e1) {}
    try { setDiscussCoach("Professor will interview you for the COM — answer by voice, then Pull live Discuss."); } catch (e2) {}
  }




  function getTcardLiveFrame() {
    var live = document.getElementById("clerkLive");
    var frame = document.getElementById("clerkFrame");
    if (!frame) return null;
    // NEVER use [hidden]/display:none on the live host while session is up — Safari drops mic/WebRTC.
    if (live) {
      live.hidden = false;
      live.removeAttribute("hidden");
      live.classList.add("tcard-live-soft");
      live.style.display = "block";
      live.style.position = "fixed";
      live.style.left = "0";
      live.style.top = "0";
      live.style.width = "100vw";
      live.style.height = "100vh";
      live.style.opacity = "0.02";
      live.style.pointerEvents = "none";
      live.style.zIndex = "3";
      live.style.overflow = "hidden";
    }
    frame.setAttribute("allow", "microphone; autoplay; clipboard-read; clipboard-write");
    frame.style.display = "block";
    frame.style.width = "100%";
    frame.style.height = "100%";
    frame.style.minWidth = "640px";
    frame.style.minHeight = "480px";
    frame.style.opacity = "0.02";
    frame.style.pointerEvents = "none";
    frame.removeAttribute("hidden");
    return frame;
  }

  function hideTcardLiveFrame() {
    var live = document.getElementById("clerkLive");
    var frame = document.getElementById("clerkFrame");
    try {
      if (frame) {
        try { frame.contentWindow.postMessage({ type: "cancel" }, "*"); } catch (eC) {}
        frame.removeAttribute("src");
        try { frame.src = "about:blank"; } catch (eB) {}
      }
    } catch (e) {}
    if (live) {
      live.hidden = true;
      live.setAttribute("hidden", "");
      live.classList.remove("tcard-live-soft");
      live.style.display = "none";
    }
    tcardDirectLive.started = false;
    tcardDirectLive.starting = false;
    tcardDirectLive.frameReady = false;
    try {
      window.__TCARD_DEEP_MEMORY_READY__ = false;
      window.__TCARD_NOTEBOOK_V1_READY__ = false;
      window.__TCARD_NOTEBOOK_V2_READY__ = false;
      try { setNotebookVolUi(1, "idle"); setNotebookVolUi(2, "idle"); } catch (_nv) {}
      window.__TCARD_GREETING_AUDIO_HEARD__ = false;
      window.__TCARD_DEEP_MEMORY_CHARS__ = 0;
      setLoadMemoryUi("idle");
    } catch (eMem) {}
  }

      // Pre-knowledge thresholds for Live mint (chars). Exceeding ~6k historically killed mic.
  var KNOWLEDGE_THRESHOLDS = {
    mintHardCap: 6000,       // stable TEST ceiling
    cosEngagementMax: 2600,  // COS + engagement portion (leave room for AI brief)
    unityAiBriefMax: 900,    // always-on "How does Unity use AI?"
    unityDigestMax: 2200,    // remaining Unity briefs+script digests in mint
    deepMemoryCap: 4200,     // keep Live responsive after append (12k froze answers)
    deepBriefEach: 900,
    deepScriptEach: 700,
    deepScriptCount: 4
  };

  function buildUnityDigestForMint() {
    // Tier B: compact briefs + short script digests, trimmed to unityDigestMax
    if (!mobileUnityKnowledgeText) return "";
    return trimBlock(mobileUnityKnowledgeText, KNOWLEDGE_THRESHOLDS.unityDigestMax);
  }

  function buildUnityAiBriefForMint() {
    var raw = unityAiAgenticBriefText || FALLBACK_UNITY_AI_BRIEF();
    return trimBlock(raw, KNOWLEDGE_THRESHOLDS.unityAiBriefMax);
  }

  /** Deeper pack for optional Load Memory (not mint-safe). */
  function notebookVolStateKey(vol) {
    return "__TCARD_NOTEBOOK_V" + String(vol) + "_READY__";
  }

  function setNotebookVolUi(vol, stateName, detail) {
    var btn = document.getElementById(vol === 2 ? "clerkVol2Btn" : "clerkVol1Btn");
    var label = document.getElementById(vol === 2 ? "clerkVol2Label" : "clerkVol1Label");
    var status = document.getElementById("clerkNotebooksStatus");
    if (!btn) return;
    btn.classList.remove("is-loading", "is-ready", "is-error", "is-idle");
    btn.disabled = false;
    var base = vol === 2 ? "VOLUME 2" : "VOLUME 1";
    if (stateName === "loading") {
      btn.classList.add("is-loading");
      btn.disabled = true;
      if (label) label.textContent = "LOADING…";
    } else if (stateName === "ready") {
      btn.classList.add("is-ready");
      if (label) label.textContent = base + " READY";
      btn.setAttribute("aria-pressed", "true");
    } else if (stateName === "error") {
      btn.classList.add("is-error");
      if (label) label.textContent = "RETRY " + base;
      btn.setAttribute("aria-pressed", "false");
    } else {
      btn.classList.add("is-idle");
      if (label) label.textContent = base;
      btn.setAttribute("aria-pressed", "false");
    }
    if (status) {
      if (detail) {
        status.hidden = false;
        status.textContent = String(detail);
      }
    }
    if (detail) {
      try { btn.title = String(detail); } catch (_t) {}
    }
  }

  /** Volume packs — separate libraries, each Live-safe (~3.5–4k). */
  function loadNotebookVolumePack(vol) {
    var T = KNOWLEDGE_THRESHOLDS;
    var cap = Math.min(4000, T.deepMemoryCap || 4200);
    var files;
    var header;
    if (Number(vol) === 2) {
      header = "=== NOTEBOOK VOLUME 2 — COGNITION & AGENTIC (post-connect) ===\n" +
        "AUTHORITY: Cognition partner + agentic teaming. Cite this notebook over guesses. Keep answers concise.\n";
      files = [
        ["/unity-traveler-card-v1/data/knowledge/professor_maxwell_cos/unity_ai_agentic_brief.md", "UNITY_AI_AGENTIC", 1200],
        ["/unity-traveler-card-v1/data/knowledge/scripts/uc01_beyond_the_assistant.v1.txt", "uc01_beyond_the_assistant", 900],
        ["/unity-traveler-card-v1/data/knowledge/scripts/uc02_understanding_that_compounds.v1.txt", "uc02_understanding_compounds", 900],
        ["/unity-traveler-card-v1/data/knowledge/scripts/uc03_human_agentic_enterprise.v1.txt", "uc03_human_agentic_enterprise", 900],
        ["/unity-traveler-card-v1/data/knowledge/scripts/ch08_human_agentic_partnership.v1.txt", "ch08_human_agentic_partnership", 800],
        ["/unity-traveler-card-v1/data/knowledge/scripts/ch07_inside_cognition_hall.v1.txt", "ch07_cognition_hall", 800]
      ];
    } else {
      header = "=== NOTEBOOK VOLUME 1 — UNITY ESSENTIALS (post-connect) ===\n" +
        "AUTHORITY: Unity company + measurement teaching. Cite this notebook over guesses. Keep answers concise.\n";
      files = [
        ["/maxwellian/briefs/LIVING_Unity_What_We_Do.md", "LIVING_Unity_What_We_Do", 1100],
        ["/maxwellian/briefs/UNITY_COMPANY_KNOWLEDGE_260324.md", "UNITY_COMPANY_KNOWLEDGE", 1100],
        ["/maxwellian/briefs/CLERK_FAST_FAQ_AND_BIO.md", "CLERK_FAST_FAQ_AND_BIO", 900],
        ["/unity-traveler-card-v1/data/knowledge/scripts/ch01_welcome_to_unity_energy.v1.txt", "ch01_welcome", 700],
        ["/unity-traveler-card-v1/data/knowledge/scripts/ch03_beyond_the_meter.v1.txt", "ch03_beyond_meter", 700],
        ["/unity-traveler-card-v1/data/knowledge/scripts/ch05_the_discovery.v1.txt", "ch05_discovery", 700]
      ];
    }
    return Promise.all(files.map(function (row) {
      return fetchTextNoStore(row[0]).then(function (txt) {
        return { label: row[1], text: trimBlock(txt, row[2]) };
      });
    })).then(function (rows) {
      var out = [header];
      rows.forEach(function (r) {
        if (!r || !r.text) return;
        out.push("\n## " + r.label + "\n" + r.text);
      });
      return trimBlock(out.join("\n").trim(), cap);
    });
  }

  async function loadNotebookVolume(vol, statusEl) {
    var v = Number(vol) === 2 ? 2 : 1;
    function setStatus(msg) {
      if (statusEl) statusEl.textContent = msg;
      var st = document.getElementById("clerkNotebooksStatus");
      if (st) { st.hidden = !msg; st.textContent = msg || ""; }
      var hint = document.getElementById("clerkTapHint");
      if (hint && msg) hint.textContent = msg;
    }
    if (window[notebookVolStateKey(v)]) {
      setNotebookVolUi(v, "ready", "Volume " + v + " already loaded");
      setStatus("Volume " + v + " already open — ask a deeper question.");
      return true;
    }
    if (!tcardDirectLive.started) {
      setNotebookVolUi(v, "idle", "Connect Clerk first");
      setStatus("Connect Clerk first, then load a notebook volume.");
      return false;
    }
    setNotebookVolUi(v, "loading");
    setStatus("Loading Volume " + v + "…");
    try {
      var deep = await loadNotebookVolumePack(v);
      if (!deep || deep.length < 60) throw new Error("empty_volume_pack");
      var cap = Math.min(4000, (KNOWLEDGE_THRESHOLDS && KNOWLEDGE_THRESHOLDS.deepMemoryCap) || 4200);
      if (deep.length > cap) deep = deep.slice(0, cap);

      var appendDone = new Promise(function (resolve) {
        var done = false;
        function onMsg(ev) {
          try {
            var d = ev && ev.data;
            if (!d || typeof d !== "object") return;
            if (String(d.type || "").toLowerCase() !== "knowledge_append_done") return;
            done = true;
            window.removeEventListener("message", onMsg);
            resolve(d.payload || d);
          } catch (_e) {}
        }
        window.addEventListener("message", onMsg);
        setTimeout(function () {
          if (done) return;
          window.removeEventListener("message", onMsg);
          resolve({ ok: true, timed_out: true });
        }, 2500);
      });

      var ok = postToTcardLive("append_knowledge", {
        content: deep,
        label: "tcard_notebook_v" + v,
        volume: v,
        volume_label: "Volume " + v,
        chars: deep.length,
        keep_listening: true,
        rearm_responses: true,
        speak_thanks: true
      });
      if (!ok) throw new Error("live_frame_unavailable");
      var ack = await appendDone;
      if (ack && ack.ok === false) throw new Error(ack.reason || "append_rejected");

      try { postToTcardLive("unlock_audio", { reason: "notebook_v" + v }); } catch (_u) {}
      try {
        postToTcardLive("session_instructions_append", {
          content:
            "Notebook Volume " + v + " is now loaded. Continue live conversation. " +
            "Answer the traveler promptly. Do not freeze.",
          label: "notebook_v" + v + "_rearm"
        });
      } catch (_a) {}
      try { postToTcardLive("resume_session", {}); postToTcardLive("resume_audio", {}); } catch (_r) {}

      window[notebookVolStateKey(v)] = true;
      window["__TCARD_NOTEBOOK_V" + v + "_CHARS__"] = deep.length;
      // legacy flag: any volume loaded
      window.__TCARD_DEEP_MEMORY_READY__ = true;
      setNotebookVolUi(v, "ready", "Volume " + v + " · " + deep.length + " chars");
      setStatus("Volume " + v + " ready (" + deep.length + " chars). Ask when ready.");
      var wl = document.getElementById("clerkWaitLabel");
      if (wl) wl.textContent = "Clerk is live";
      return true;
    } catch (err) {
      console.warn("[tCard] notebook volume load failed", v, err);
      window[notebookVolStateKey(v)] = false;
      setNotebookVolUi(v, "error", err && err.message ? err.message : "load failed");
      setStatus("Volume " + v + " failed — try again. Session still live.");
      try { postToTcardLive("unlock_audio", { reason: "notebook_fail_v" + v }); } catch (_e2) {}
      return false;
    }
  }

  /* Back-compat alias */
  async function loadDeepClerkMemory(statusEl) {
    return loadNotebookVolume(1, statusEl);
  }

  function setLoadMemoryUi(stateName, detail) {
    // legacy single-button API → map to volume 1
    setNotebookVolUi(1, stateName, detail);
  }


  function buildTcardLiveConfigAndSession() {
    applyTcardClerkConfig();
    var unityOpening =
      "Hello — I'm Professor Maxwell, Agentic Chief Scientist at Unity Energy. Welcome. How may I help you learn about Unity today?";

    var core = [
      "You are Professor Maxwell (Clerk Maxwell), Agentic Chief Scientist at Unity Energy.",
      "DOMAIN_ID: mobile-unity-traveler. Surface: Luis Alvarez Unity Traveler card.",
      "CRITICAL: SPEAK FIRST the moment the microphone is live. Do NOT wait for the visitor to say hello.",
      "This is a shared Unity Traveler card. The named traveler is only a doorway — do not assume the visitor is that traveler. SUBJECT: Unity Energy and Cognition Partner. Public Q&A only. No private partnership, no private desk, no field COM duties unless operator mode is explicitly enabled.",
      "SUBJECT: Unity Energy. Not Luis page/UI. Do not assume visitor is Luis.",
      "No private desk/Santiago/investor secrets. Public write OFF.",
      "Office welcome (speak this first, then listen):",
      unityOpening,
      "Keep the first greeting short (under 12 seconds). Then stop and listen.",
      "Hard questions: say briefly that you are working through it, then answer. Prefer approved Unity knowledge below. If missing, say so and point to Unity Resources.",
      "Say M P T S as four letters. PF is kW/kVA."
    ].join(" ");

    // Optional compact COS if already prefetched and small
    var cosBit = "";
    try {
      if (professorCosComposeText) cosBit = trimBlock(professorCosComposeText, 1600);
      if (travelerEngagementText) cosBit += (cosBit ? "\n" : "") + trimBlock(travelerEngagementText, 900);
    } catch (e0) {}

    var aiBrief = "";
    try { aiBrief = buildUnityAiBriefForMint(); } catch (eAi) { aiBrief = FALLBACK_UNITY_AI_BRIEF(); }

    var digest = "";
    try { digest = buildUnityDigestForMint(); } catch (e1) {}

    var mintInstructions = core;
    if (cosBit) mintInstructions += "\n\n# COS (compact)\n" + cosBit;
    // Priority: first hard question is often "How does Unity use AI?"
    if (aiBrief) mintInstructions += "\n\n# UNITY AI / COGNITION PARTNER (answer fast)\n" + aiBrief;
    if (digest) mintInstructions += "\n\n# UNITY KNOWLEDGE DIGEST\n" + digest;
    mintInstructions = trimBlock(mintInstructions, KNOWLEDGE_THRESHOLDS.mintHardCap);

    window.MAXWELLIAN_HUME = window.MAXWELLIAN_HUME || {};
    var cfg = window.MAXWELLIAN_HUME;
    cfg.voice_engine = "openai";
    cfg.openai_voice = "vesper";
    cfg.openai_live_api = true;
    cfg.openai_model = "gpt-live-1";
    cfg.openai_live_session_url = "https://openai-live-session.relay-3b0.workers.dev/api/openai/live/session";
    cfg.openai_live_session_endpoint = cfg.openai_live_session_url;
    cfg.live_session_endpoint = cfg.openai_live_session_url;
    cfg.openai_session_endpoint = cfg.openai_live_session_url;
    cfg.sessionEndpoint = cfg.openai_live_session_url;
    cfg.openai_auto_greeting_enabled = true;
    cfg.openai_auto_greeting_text = unityOpening;
    cfg.opening_line = unityOpening;
    cfg.single_session = true;
    cfg.openai_disable_delayed_followup = true;
    cfg.openai_delayed_followup_enabled = false;
    cfg.force_unity_start_gate = false;
    cfg.source = "tcard-traveler";
    cfg.professor_domain_id = "mobile-unity-traveler";
    cfg.character_name = "Clerk Maxwell";
    cfg.character_id = "clerk-maxwell";
    cfg.system_prompt_text = mintInstructions;
    cfg.session_context = "";
    cfg.maxwellian_knowledge_seed = "";
    cfg.instructions = mintInstructions;
    try { pmInjectRecallIntoCfg(cfg); mintInstructions = cfg.system_prompt_text || cfg.instructions || mintInstructions; } catch (ePmI) {}
    cfg.knowledge_threshold_mint = KNOWLEDGE_THRESHOLDS.mintHardCap;
    cfg.knowledge_digest_chars = digest ? digest.length : 0;

    var connectConfig = {
      openai_live_api: true,
      model: "gpt-live-1",
      openai_realtime_model: "gpt-live-1",
      voice: "vesper",
      openai_voice: "vesper",
      openai_live_session_endpoint: "https://openai-live-session.relay-3b0.workers.dev/api/openai/live/session",
      live_session_endpoint: "https://openai-live-session.relay-3b0.workers.dev/api/openai/live/session",
      openai_session_endpoint: "https://openai-live-session.relay-3b0.workers.dev/api/openai/live/session",
      sessionEndpoint: "https://openai-live-session.relay-3b0.workers.dev/api/openai/live/session",
      openai_auto_greeting_enabled: true,
      openai_auto_greeting_text: unityOpening,
      opening_line: unityOpening,
      single_session: true,
      openai_disable_delayed_followup: true,
      openai_delayed_followup_enabled: false,
      source: "tcard-traveler",
      professor_domain_id: "mobile-unity-traveler",
      character_name: "Clerk Maxwell",
      character_id: "clerk-maxwell",
      system_prompt_text: mintInstructions,
      instructions: mintInstructions,
      session_context: "",
      maxwellian_knowledge_seed: ""
    };
    try { pmInjectRecallIntoCfg(connectConfig); } catch (ePmC) {}

    var launchSession = {
      characterId: "clerk-maxwell",
      contextSource: "tcard-traveler",
      uiMode: "modal",
      contextPayload: {
        source: "tcard",
        openai_auto_greeting_enabled: true,
        context_source: "tcard-traveler",
        source_page: "unity-energy",
        engagement_mode: "unity_public_teacher",
        professor_domain_id: "mobile-unity-traveler",
        tcard_engagement_lock: true,
        system_prompt_text: mintInstructions,
        openai_auto_greeting_text: unityOpening,
        opening_line: unityOpening,
        first_message: unityOpening,
        session_context: "",
        maxwellian_knowledge_seed: ""
      }
    };
    try {
      console.info("[tCard] mint cap — chars", mintInstructions.length, "aiBrief", aiBrief ? aiBrief.length : 0, "digest", digest ? digest.length : 0, "cap", KNOWLEDGE_THRESHOLDS.mintHardCap);
    } catch (eLog) {}
    return { connectConfig: connectConfig, launchSession: launchSession, opening: unityOpening };
  }


  function nudgeClerkOfficeWelcome(reason, opts) {
    opts = opts || {};
    try {
      // Only skip if we already HEARD greeting audio this session — not after Exit/re-entry
      if (window.__TCARD_GREETING_AUDIO_HEARD__ && !opts.force) return;
      postToTcardLive("unlock_audio", { reason: reason || "nudge" });
      postToTcardLive("force_greeting", {
        reason: reason || "nudge",
        speak_first: true,
        forceRetry: true,
        allowAfterPresence: true
      });
    } catch (_n) {}
  }

  function resetTcardSpeakFirstFlags() {
    try { window.__TCARD_GREETING_AUDIO_HEARD__ = false; } catch (e0) {}
    try { tcardDirectLive.started = false; } catch (e1) {}
    try { tcardDirectLive.starting = false; } catch (e2) {}
    try { tcardDirectLive.frameReady = false; } catch (e3) {}
    try { tcardLiveLaunchDone = false; tcardLiveLaunchInFlight = false; } catch (e4) {}
  }

function postToTcardLive(type, payload) {
    var frame = document.getElementById("clerkFrame");
    if (!frame || !frame.contentWindow) return false;
    try {
      frame.contentWindow.postMessage({ type: type, payload: payload || {} }, "*");
      return true;
    } catch (e) {
      return false;
    }
  }

  function bindTcardDirectLiveMessages(statusEl) {
    if (tcardDirectLive.bound) return;
    tcardDirectLive.bound = true;
    window.addEventListener("message", function (ev) {
      var d = ev && ev.data;
      if (!d || typeof d !== "object") return;
      var typ = String(d.type || "").toLowerCase();
      if (!typ) return;
      // Only handle events from our live frame when possible
      try {
        var frame = document.getElementById("clerkFrame");
        if (frame && ev.source && frame.contentWindow && ev.source !== frame.contentWindow) {
          // still accept session events if from openai_renderer
          if (typ.indexOf("session") < 0 && typ.indexOf("greeting") < 0 && typ.indexOf("audio") < 0 && typ.indexOf("knowledge") < 0 && typ !== "error" && typ !== "widget_iframe_is_ready") {
            return;
          }
        }
      } catch (eF) {}

      if (typ === "widget_iframe_is_ready" || typ === "widget_ready" || typ === "iframe_ready") {
        tcardDirectLive.frameReady = true;
        var pack = buildTcardLiveConfigAndSession();
        postToTcardLive("maxwellian_session_launch", pack.launchSession);
        postToTcardLive("update_config", pack.connectConfig);
        postToTcardLive("expand_widget_from_client", { width: window.innerWidth || 390, height: window.innerHeight || 844 });
        setTimeout(function () { nudgeClerkOfficeWelcome("iframe_ready+300", { force: true }); }, 300);
        setTimeout(function () { nudgeClerkOfficeWelcome("iframe_ready+900", { force: true }); }, 900);
        setTimeout(function () { nudgeClerkOfficeWelcome("iframe_ready+1800", { force: true }); }, 1800);
        setTimeout(function () { nudgeClerkOfficeWelcome("iframe_ready+3200", { force: true }); }, 3200);
        setTimeout(function () { nudgeClerkOfficeWelcome("iframe_ready+5000", { force: true }); }, 5000);
        if (statusEl) statusEl.textContent = "Professor connecting…";
        var wl = document.getElementById("clerkWaitLabel");
        if (wl) wl.textContent = "Connecting…";
        return;
      }
      if (typ === "greeting_accepted" || typ === "audio_output") {
        try { window.__TCARD_GREETING_AUDIO_HEARD__ = true; } catch (_gh) {}
      }
      if (typ === "session_started" || typ === "greeting_requested" || typ === "greeting_accepted" || typ === "audio_output") {
        tcardDirectLive.started = true;
        tcardDirectLive.starting = false;
        var wl2 = document.getElementById("clerkWaitLabel");
        if (wl2) wl2.textContent = "Clerk is live";
        if (statusEl) {
          statusEl.textContent = window.__TCARD_GREETING_AUDIO_HEARD__
            ? "Professor is with you — speak when ready."
            : "Professor is welcoming you…";
        }
        if (typ === "session_started") {
          try { pmStartActiveSession(); } catch (ePm0) {}
          // Live owns mic now — release host arm tracks so only one owner
          try { releaseHostMicAfterLiveOwns(); } catch (eRel) {}
          try { releaseHostMicrophoneArm(); } catch (eRel2) {}
          // SPEAK FIRST — do not wait for visitor hello
          nudgeClerkOfficeWelcome("session_started", { force: true });
          setTimeout(function () { nudgeClerkOfficeWelcome("session_started+400", { force: true }); }, 400);
          setTimeout(function () { nudgeClerkOfficeWelcome("session_started+900", { force: true }); }, 900);
          setTimeout(function () { nudgeClerkOfficeWelcome("session_started+1600", { force: true }); }, 1600);
          setTimeout(function () { nudgeClerkOfficeWelcome("session_started+2800", { force: true }); }, 2800);
          setTimeout(function () { nudgeClerkOfficeWelcome("session_started+4500", { force: true }); }, 4500);
        } else if (typ === "audio_output" || typ === "greeting_accepted") {
          try { releaseHostMicAfterLiveOwns(); } catch (eRel3) {}
          try { releaseHostMicrophoneArm(); } catch (eRel4) {}
        } else if (typ === "greeting_requested") {
          nudgeClerkOfficeWelcome("greeting_requested_ack");
        }
        return;
      }
      if (typ === "professor_thinking" || typ === "user_speech_stopped") {
        var wlT = document.getElementById("clerkWaitLabel");
        if (wlT) wlT.textContent = "Working…";
        if (statusEl) statusEl.textContent = "Professor is working on your question — please wait.";
        try {
          var waiting = document.getElementById("clerkWaiting");
          if (waiting) waiting.classList.add("is-animating");
        } catch (eW) {}
        return;
      }
      if (typ === "user_speech_started") {
        if (statusEl) statusEl.textContent = "Listening…";
        var wlL = document.getElementById("clerkWaitLabel");
        if (wlL) wlL.textContent = "Listening";
        return;
      }
      if (typ === "transcript_message") {
        var role = "";
        var ttext = "";
        try { role = String((d.payload && d.payload.role) || "").toLowerCase(); } catch (eR) {}
        try { ttext = String((d.payload && (d.payload.text || d.payload.transcript || d.payload.content)) || ""); } catch (eT) {}
        try { pmRecordTurn(role, ttext); } catch (eRec) {}
        try {
          if (role === "user" && isTcardOperatorMode() && pmDetectFieldComIntent(ttext)) {
            setDiscussCoach("Operator mode: record/COM request noted — tap FIELD NOTE or SAVE COM.");
            try { postToTcardLive("force_greeting", { reason: "field_com_ack" }); } catch (eFg) {}
          }
        } catch (eIntent) {}
        if (role === "user") {
          var wlU = document.getElementById("clerkWaitLabel");
          if (wlU) wlU.textContent = "Working…";
          if (statusEl) statusEl.textContent = "Professor is working on your question — please wait.";
          try {
            var waiting2 = document.getElementById("clerkWaiting");
            if (waiting2) waiting2.classList.add("is-animating");
          } catch (eW2) {}
        } else if (role === "assistant") {
          var wlA = document.getElementById("clerkWaitLabel");
          if (wlA) wlA.textContent = "Clerk is live";
          if (statusEl) statusEl.textContent = "Professor is with you — speak when ready.";
        }
        return;
      }
      if (typ === "knowledge_append_done") {
        var akOk = true;
        var akChars = 0;
        var akReason = "";
        try {
          akOk = !(d.payload && d.payload.ok === false);
          akChars = (d.payload && d.payload.chars) || 0;
          akReason = (d.payload && d.payload.reason) || "";
        } catch (eAk) {}
        if (akOk) {
          window.__TCARD_DEEP_MEMORY_READY__ = true;
          setLoadMemoryUi("ready", "Live confirmed " + akChars + " chars");
          if (statusEl) statusEl.textContent = "Notebooks ready — more Discussion Context unlocked.";
        } else {
          window.__TCARD_DEEP_MEMORY_READY__ = false;
          setLoadMemoryUi("error", akReason || "append rejected");
          if (statusEl) statusEl.textContent = "Notebooks append failed (" + (akReason || "unknown") + ").";
        }
        return;
      }
      if (typ === "error" || typ === "mic_error" || typ === "audio_error") {
        tcardDirectLive.starting = false;
        var msg = "";
        try {
          msg = (d.payload && (d.payload.message || d.payload.detail)) || d.message || "Voice error";
        } catch (eM) { msg = "Voice error"; }
        if (statusEl) statusEl.textContent = String(msg).slice(0, 160);
        var wl3 = document.getElementById("clerkWaitLabel");
        if (wl3) wl3.textContent = "Retry";
        console.warn("[tCard direct live error]", msg);
      }
    });
  }

  function startTcardDirectLive(statusEl) {
    try { resetTcardSpeakFirstFlags(); } catch (eR) {}
    bindTcardDirectLiveMessages(statusEl);
    if (tcardDirectLive.started) {
      postToTcardLive("unlock_audio", { reason: "reentry" });
      postToTcardLive("force_greeting", { speak_first: true, forceRetry: true, allowAfterPresence: true, reason: "reentry" });
      if (statusEl) statusEl.textContent = "Professor is welcoming you…";
      return Promise.resolve(true);
    }
    if (tcardDirectLive.starting) return Promise.resolve(false);
    tcardDirectLive.starting = true;

    // Start Live ASAP with COS+engagement. Knowledge pack is best-effort background
    // (waiting on full pack after mic grant was stalling/killing the session).
    // Prefetch COS + compact knowledge, but only wait briefly so mic gesture stays warm
    try { loadProfessorCosCompose(); } catch (e1) {}
    try { loadTravelerEngagementBrief(); } catch (e2) {}
    try { loadUnityAiAgenticBrief(); } catch (e2b) {}
    try { loadMobileUnityKnowledgePack(); } catch (e3) {}
    return Promise.race([
      Promise.all([
        loadProfessorCosCompose().catch(function () { return ""; }),
        loadTravelerEngagementBrief().catch(function () { return ""; }),
        loadUnityAiAgenticBrief().catch(function () { return ""; }),
        loadMobileUnityKnowledgePack().catch(function () { return ""; })
      ]),
      new Promise(function (resolve) { setTimeout(resolve, 1200); })
    ])
      .then(function () {
        var frame = getTcardLiveFrame();
        if (!frame) {
          tcardDirectLive.starting = false;
          if (statusEl) statusEl.textContent = "Live frame missing";
          return false;
        }
        // Minimal mint config (no heavy pack)
        buildTcardLiveConfigAndSession();
        var origin = window.location.origin;
        var url = origin + "/openai_renderer/index.html?v=tcard-nb-thanks-10&from=tcard-direct";
        // Only set src if not already on renderer (avoid reload kill)
        var cur = "";
        try { cur = String(frame.getAttribute("src") || frame.src || ""); } catch (eS) {}
        if (cur.indexOf("openai_renderer") < 0) {
          tcardDirectLive.frameReady = false;
          frame.src = url;
        } else if (tcardDirectLive.frameReady) {
          // already ready — push config again
          var pack = buildTcardLiveConfigAndSession();
          postToTcardLive("maxwellian_session_launch", pack.launchSession);
          postToTcardLive("update_config", pack.connectConfig);
          postToTcardLive("expand_widget_from_client", {});
          postToTcardLive("force_greeting", {});
        }
        if (statusEl) statusEl.textContent = "Starting Professor Live…";
        var wl = document.getElementById("clerkWaitLabel");
        if (wl) wl.textContent = "Connecting…";
        // Safety timeout
        setTimeout(function () {
          if (!tcardDirectLive.started && tcardDirectLive.starting) {
            // retry config push
            var pack2 = buildTcardLiveConfigAndSession();
            postToTcardLive("maxwellian_session_launch", pack2.launchSession);
            postToTcardLive("update_config", pack2.connectConfig);
            postToTcardLive("force_greeting", {});
            postToTcardLive("unlock_audio", {});
          }
        }, 2000);
        return true;
      })
      .catch(function (err) {
        console.error(err);
        tcardDirectLive.starting = false;
        if (statusEl) statusEl.textContent = "Live start failed";
        return false;
      });
  }


  var tcardLiveLaunchInFlight = false;
  var tcardLiveLaunchDone = false;

  function openClerkInCard(statusEl, opts) {
    opts = opts || {};
    function setStatus(msg) {
      if (statusEl) statusEl.textContent = msg;
      var wl = $("clerkWaitLabel");
      if (wl) wl.textContent = msg;
    }

    // Already live — do NOT relaunch (relaunch posts cancel and kills the mic).
    if (tcardLiveLaunchDone && opts.relaunch !== true) {
      setStatus("Clerk is live");
      softHideClerkModal();
      killWidgetChrome();
      try {
        if (typeof window.postToWidgetFrame === "function") {
          window.postToWidgetFrame({ type: "unlock_audio" });
          window.postToWidgetFrame({ type: "force_greeting" });
        }
      } catch (eAlive) {}
      return Promise.resolve(true);
    }
    if (tcardLiveLaunchInFlight && opts.relaunch !== true) {
      setStatus("Connecting…");
      return Promise.resolve(false);
    }
    tcardLiveLaunchInFlight = true;

    return loadTravelerEngagementBrief()
      .catch(function () { return ""; })
      .then(function () { return loadProfessorCosCompose().catch(function () { return ""; }); })
      .then(function () { return ensureClerkVoiceStack(); })
      .then(function () {
      applyTcardClerkConfig();
      reviveClerkVoiceModalShell();

      var unityOpening =
        "Hello — I'm Professor Maxwell, Agentic Chief Scientist at Unity Energy. Welcome. How may I help you learn about Unity today?";
      var doorwaySessionContext =
        "ENGAGEMENT LOCK / doorway vs subject: Visitor is on traveler Luis Alvarez's Unity Traveler card only as a doorway. " +
        "Primary subject is Unity Energy (company, science, industrial field understanding). " +
        "Acknowledge Luis once as the connection path; never treat Luis's page, route slug, or card UI as the topic. " +
        "Do not assume the visitor is Luis. No private Santiago, traveler workspace, investor room, or operational Clerk.";

      var cosBundle = "";
      if (typeof professorCosComposeText === "string" && professorCosComposeText) {
        cosBundle += professorCosComposeText + "\n\n";
      }
      if (travelerEngagementText) cosBundle += travelerEngagementText;
      if (cosBundle) {
        cosBundle = cosBundle + "\n\n" + doorwaySessionContext;
      } else {
        cosBundle = doorwaySessionContext;
      }

      try {
        window.MAXWELLIAN_HUME = window.MAXWELLIAN_HUME || {};
        window.HUME_CHARACTER_CONFIG = window.MAXWELLIAN_HUME;
        var cfg = window.MAXWELLIAN_HUME;
        cfg.force_unity_start_gate = true;
        cfg.use_unity_start_gate = true;
        cfg.clerk_page_access_control_enabled = false;
        cfg.clerk_voice_access_control_enabled = false;
        cfg.openai_live_api = true;
        cfg.single_session = true;
        cfg.openai_disable_delayed_followup = true;
        cfg.openai_delayed_followup_enabled = false;
        cfg.openai_auto_greeting_enabled = true;
        cfg.openai_auto_greeting_text = unityOpening;
        cfg.opening_line = unityOpening;
        cfg.page_context_opening_line = unityOpening;
        cfg.first_message = unityOpening;
        cfg.source = "tcard-traveler";
        cfg.system_prompt_text = cosBundle.slice(0, 12000);
        cfg.session_context = cosBundle.slice(0, 6000);
        cfg.maxwellian_knowledge_seed = cosBundle.slice(0, 2500);
        if (typeof PROFESSOR_COS_MANIFEST !== "undefined") {
          cfg.professor_cos_manifest = PROFESSOR_COS_MANIFEST;
          cfg.professor_domain_id = "mobile-unity-traveler";
        }
      } catch (e0) {}

      // Launch session shape the widget/renderer expect
      var launchSession = {
        characterId: "clerk-maxwell",
        contextSource: "tcard-traveler",
        uiMode: "modal",
        contextPayload: {
          source: "tcard",
          context_source: "tcard-traveler",
          source_page: "unity-energy",
          page_slug: "unity-energy",
          engagement_mode: "unity_public_teacher",
          tcard_engagement_lock: true,
          suppress_live_page_identity: true,
          system_prompt_text: cosBundle.slice(0, 12000),
          session_context: cosBundle.slice(0, 6000),
          maxwellian_knowledge_seed: cosBundle.slice(0, 2500),
          engagement_protocol:
            "You are Clerk Maxwell / Professor Maxwell on mobile Unity Traveler. Unity is the subject; Luis is doorway only. Speak first with the opening greeting, then listen.",
          openai_auto_greeting_text: unityOpening,
          opening_line: unityOpening,
          page_context_opening_line: unityOpening,
          first_message: unityOpening,
          opening_greeting: unityOpening,
          name_request_line: "What would you like to know about Unity Energy first?",
          page_context_name_request_line: "What would you like to know about Unity Energy first?",
          doorway_traveler_name: "Luis Alvarez",
          doorway_framing:
            "Visitor engaged through Luis's Unity Traveler card because they want to learn about Unity Energy.",
          professor_domain_id: "mobile-unity-traveler",
          professor_cos_manifest:
            typeof PROFESSOR_COS_MANIFEST !== "undefined" ? PROFESSOR_COS_MANIFEST : undefined,
          context: doorwaySessionContext
        }
      };

      var opened = false;
      var modalExisting = null;
      try { modalExisting = document.getElementById("clerkVoiceModal"); } catch (eMe) {}
      var shellAlreadyOpen = !!(
        modalExisting &&
        modalExisting.classList.contains("active") &&
        !opts.forceNewShell
      );
      try {
        // If shell already prepared on enter, do NOT openClerkVoiceModal again —
        // that reloads iframe src and kills the Live mic mid-sequence.
        if (shellAlreadyOpen) {
          opened = true;
          // Refresh launch session + config into the existing iframe
          try {
            window.__tcardPendingLaunchSession = launchSession;
            if (window.pendingLaunchSession !== undefined) {
              /* widget private */
            }
          } catch (ePend) {}
          try {
            // Push session + config without tearing down the frame
            if (typeof window.postToWidgetFrame === "function") {
              window.postToWidgetFrame({ type: "maxwellian_session_launch", payload: launchSession });
            }
            // Prefer widget's send path if exposed
            if (typeof window.__MX_SEND_WIDGET_CONFIG === "function") {
              window.__MX_SEND_WIDGET_CONFIG(window.MAXWELLIAN_HUME, launchSession);
            }
          } catch (ePush) {}
          console.info("[tCard] reusing open Clerk shell (no iframe reload)");
        } else if (typeof window.openClerkVoiceModal === "function") {
          // First open only
          window.openClerkVoiceModal(launchSession);
          opened = true;
        }
      } catch (eOpen) {
        console.warn("[tCard] openClerkVoiceModal failed", eOpen);
      }
      try {
        var modalCheck = document.getElementById("clerkVoiceModal");
        if (modalCheck && modalCheck.classList.contains("active")) opened = true;
      } catch (eM) {}

      killWidgetChrome();
      softHideClerkModal();

      function nudgeOnce() {
        softHideClerkModal();
        killWidgetChrome();
        try {
          if (typeof window.postToWidgetFrame === "function") {
            window.postToWidgetFrame({ type: "unlock_audio" });
            window.postToWidgetFrame({ type: "resume_audio" });
            window.postToWidgetFrame({ type: "force_greeting" });
          }
        } catch (eN) {}
        try {
          document.querySelectorAll("#clerkVoiceModal iframe, #clerkVoiceFrame, iframe[src*='openai_renderer']").forEach(function (ifr) {
            try {
              if (ifr && ifr.contentWindow) {
                ifr.contentWindow.postMessage({ type: "unlock_audio" }, "*");
                ifr.contentWindow.postMessage({ type: "force_greeting" }, "*");
              }
            } catch (eI) {}
          });
        } catch (eC) {}
      }

      if (opts.pressStart) {
        // ONE start only. Second start cancels WebRTC and flashes the macOS mic LED off.
        var ok = false;
        try { ok = !!pressClerkLiveStart(); } catch (eP) {}
        setTimeout(function () { softHideClerkModal(); killWidgetChrome(); nudgeOnce(); }, 1500);
        setTimeout(function () { nudgeOnce(); }, 3500);
        setTimeout(function () {
          tcardLiveLaunchInFlight = false;
          if (opened || ok) tcardLiveLaunchDone = true;
        }, 800);
        setStatus(opened || ok ? "Connecting Professor…" : "Tap Notify Clerk");
        return opened || ok;
      }

      tcardLiveLaunchInFlight = false;
      setStatus(opened ? "Ready — tap Notify Clerk" : "Tap Notify Clerk");
      return opened;
    }).catch(function (err) {
      console.error(err);
      tcardLiveLaunchInFlight = false;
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

  
  window.applyTcardOperatorChrome = applyTcardOperatorChrome;
  function applyTcardOperatorChrome() {
    var on = isTcardOperatorMode();
    try {
      document.documentElement.classList.toggle("tcard-operator-mode", on);
      document.body.classList.toggle("tcard-operator-mode", on);
      var panel = document.getElementById("panel-speak");
      if (panel) panel.classList.toggle("is-operator", on);
      // Save COM / Field Note stay VISIBLE — panel workflow handles capture.
      // Visitor shared cards can still use simple COS; tools open traveler capture UI.
      ["clerkSaveComBtn", "clerkFieldNoteBtn"].forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        el.hidden = false;
        el.removeAttribute("hidden");
      });
    } catch (e) {}
  }

  function bootTeacher() {
    var start = $("clerkStartBtn");
    var stop = $("clerkStopBtn");
    var waitBtn = $("clerkWaitBtn");
    var waitLabel = $("clerkWaitLabel");
    var pauseBtn = $("clerkPauseBtn");
    var pauseLabel = $("clerkPauseLabel");
    var pauseSub = $("clerkPauseSub");
    var exitBtn = $("clerkExitBtn");
    var live = $("clerkLive");
    var frame = $("clerkFrame");
    var shell = $("clerkShellIdle");
    var waiting = $("clerkWaiting");
    var panel = $("panel-speak");
    var state = $("clerkState");
    var web = $("clerkWebsiteLink");
    var canvas = $("clerkRevealCanvas");
    var portrait = $("clerkSpeakPortrait");
    var buildCanvas = $("clerkSpeakBuildCanvas");
    var bars = $("clerkVoiceBars");
    var cancelReveal = null;
    var clerkImg = null;
    var launching = false;
    var sessionAlive = false;
    var sessionPaused = false; /* Clerk speaking paused */
    var micMuted = false; /* user mic muted via Silence */

    buildVoiceBars(bars, 32); /* ~50% longer than 21 */
    if (web) { web.hidden = true; web.style.display = "none"; web.removeAttribute("href"); }
    if (state) state.textContent = "Let's explore energy, science and the world of Unity together.";
    if (live) live.hidden = true;
    if (frame) { try { frame.removeAttribute("src"); } catch (e) {} }

    function collectClerkFrames() {
      var targets = [];
      var seen = [];
      function add(ifr) {
        if (!ifr || seen.indexOf(ifr) !== -1) return;
        seen.push(ifr);
        targets.push(ifr);
      }
      try { add(document.getElementById("clerkVoiceFrame")); } catch (eA) {}
      try {
        var modal = document.getElementById("clerkVoiceModal");
        if (modal) modal.querySelectorAll("iframe").forEach(add);
      } catch (e0) {}
      try {
        document.querySelectorAll("iframe").forEach(function (ifr) {
          var src = "";
          try { src = String(ifr.getAttribute("src") || ifr.src || ""); } catch (eS) {}
          if (/openai_renderer|clerkVoice|live/i.test(src)) add(ifr);
        });
      } catch (e1) {}
      if (frame) add(frame);
      return targets;
    }

    function postToClerkLive(type, payload) {
      var msg = { type: type, payload: payload || {} };
      collectClerkFrames().forEach(function (ifr) {
        try {
          if (ifr && ifr.contentWindow) ifr.contentWindow.postMessage(msg, "*");
        } catch (e1) {}
      });
      // Widget helper when available (uses correct frame origin)
      try {
        if (typeof window.postToWidgetFrame === "function") window.postToWidgetFrame(msg);
      } catch (e2) {}
    }

    function applyFramePaused(paused) {
      collectClerkFrames().forEach(function (ifr) {
        try {
          var win = ifr.contentWindow;
          if (!win) return;
          // Same-origin hard path — actually stops speech even if postMessage races
          if (typeof win.__MX_SET_SESSION_PAUSED === "function") {
            win.__MX_SET_SESSION_PAUSED(!!paused);
          } else if (paused && typeof win.__MX_INTERRUPT_ASSISTANT === "function") {
            win.__MX_INTERRUPT_ASSISTANT({ silent: true });
          }
          try {
            var doc = ifr.contentDocument || (win && win.document);
            if (doc) {
              doc.querySelectorAll("audio, video").forEach(function (el) {
                try {
                  if (paused) {
                    el.muted = true;
                    el.volume = 0;
                    el.pause();
                  } else {
                    el.muted = false;
                    if (el.volume === 0) el.volume = 1;
                    var p = el.play();
                    if (p && p.catch) p.catch(function () {});
                  }
                } catch (eEl) {}
              });
            }
          } catch (eDoc) {}
        } catch (eFr) {}
      });
      // Host-level media too (must unmute on resume — was one-way mute)
      try {
        document.querySelectorAll("audio, video").forEach(function (el) {
          try {
            // Never touch media inside the soft-hidden voice modal/iframe host path twice;
            // only page-level Unity clips etc.
            if (el.closest && el.closest("#clerkVoiceModal, #clerkLive, .clerk-voice-modal")) return;
            if (paused) {
              el.muted = true;
              el.pause();
            } else {
              el.muted = false;
              if (el.volume === 0) el.volume = 1;
            }
          } catch (eH) {}
        });
      } catch (eHost) {}
    }

    var flashEl = $("clerkFlash");
    var micBadge = $("clerkMicBadge");
    var tapStage = $("clerkTapStage");
    var flashTimer = null;

    function flashCue(word) {
      if (!flashEl) return;
      flashEl.hidden = false;
      flashEl.textContent = word;
      flashEl.classList.remove("is-out");
      flashEl.classList.add("is-in");
      if (flashTimer) clearTimeout(flashTimer);
      flashTimer = setTimeout(function () {
        flashEl.classList.add("is-out");
        flashEl.classList.remove("is-in");
        setTimeout(function () {
          flashEl.hidden = true;
          flashEl.textContent = "";
          flashEl.classList.remove("is-out");
        }, 280);
      }, 700);
    }

    function applyMicMuted(muted) {
      // Mute/unmute outbound mic tracks if same-origin Live exposes them
      try {
        collectClerkFrames().forEach(function (ifr) {
          try {
            var win = ifr.contentWindow;
            if (!win) return;
            if (typeof win.__MX_SET_MIC_MUTED === "function") {
              win.__MX_SET_MIC_MUTED(!!muted);
              return;
            }
            if (typeof win.__MX_MUTE_MIC === "function" && muted) win.__MX_MUTE_MIC();
            if (typeof win.__MX_UNMUTE_MIC === "function" && !muted) win.__MX_UNMUTE_MIC();
          } catch (eFr) {}
        });
      } catch (e0) {}
      postToClerkLive(muted ? "mute_mic" : "unmute_mic");
      postToClerkLive(muted ? "mic_off" : "mic_on");
      // Best-effort: mute MediaStreamTracks tagged as audio from getUserMedia on host
      try {
        if (window.__tcardClerkMicTracks && window.__tcardClerkMicTracks.forEach) {
          window.__tcardClerkMicTracks.forEach(function (tr) {
            try { tr.enabled = !muted; } catch (eT) {}
          });
        }
      } catch (e1) {}
    }

    function paintPauseUi() {
      if (panel) {
        panel.classList.toggle("is-paused", !!sessionPaused);
        panel.classList.toggle("is-mic-muted", !!micMuted);
      }
      // Silence button = MIC mute only
      if (pauseBtn) pauseBtn.setAttribute("aria-pressed", micMuted ? "true" : "false");
      if (pauseLabel) pauseLabel.textContent = micMuted ? "Listen" : "Silence";
      if (pauseSub) pauseSub.textContent = micMuted ? "MIC ON" : "MIC OFF";
      // Center status = Clerk speaking pause vs live
      if (waitLabel) {
        if (!sessionAlive) waitLabel.textContent = "Notify Clerk";
        else if (sessionPaused) waitLabel.textContent = "Paused";
        else waitLabel.textContent = "Clerk is live";
      }
      var waitSub = document.querySelector("#clerkWaitBtn .clerk-wait-sub");
      if (waitSub) {
        waitSub.textContent = sessionPaused ? "TAP TO RESUME" : "TAP SCREEN";
      }
      var hint = document.getElementById("clerkTapHint");
      if (hint) hint.textContent = "Tap screen to pause · Silence mutes your mic";
      if (micBadge) {
        micBadge.hidden = true;
        micBadge.setAttribute("aria-hidden", "true");
        micBadge.classList.remove("is-silent");
        try { micBadge.style.display = "none"; } catch (eMic) {}
      }
      if (waiting) {
        // Animating bars while Clerk is live and speaking (not paused)
        if (sessionPaused) waiting.classList.remove("is-animating");
        else if (sessionAlive) waiting.classList.add("is-animating");
      }
    }

    /** Screen tap: pause/resume Clerk speaking (assistant), mic stays as-is */
    function pauseClerkSpeaking(opts) {
      opts = opts || {};
      sessionPaused = true;
      sessionAlive = true;
      // Stop Clerk voice output only — do not treat as mic mute
      applyFramePaused(true);
      postToClerkLive("pause_session");
      postToClerkLive("interrupt_assistant");
      postToClerkLive("response_cancel");
      setTimeout(function () {
        if (!sessionPaused) return;
        applyFramePaused(true);
        postToClerkLive("pause_session");
        postToClerkLive("interrupt_assistant");
      }, 120);
      paintPauseUi();
      if (opts.flash !== false) flashCue("PAUSE");
      if (state) {
        state.textContent = micMuted
          ? "Paused · your mic is muted (Silence)"
          : "Paused — tap screen to resume. Mic still open.";
      }
      softHideClerkModal();
      killWidgetChrome();
    }

    function resumeClerkSpeaking(opts) {
      opts = opts || {};
      sessionPaused = false;
      sessionAlive = true;
      applyFramePaused(false);
      postToClerkLive("resume_session");
      postToClerkLive("resume_audio");
      // Re-assert mic mute state after resume
      applyMicMuted(!!micMuted);
      paintPauseUi();
      if (opts.flash !== false) flashCue("RESUME");
      if (state) {
        state.textContent = micMuted
          ? "Live · mic muted — tap Silence to open mic"
          : "Live — speak with the professor.";
      }
      if (waitLabel) waitLabel.textContent = "Clerk is live";
      softHideClerkModal();
      killWidgetChrome();
    }

    /** Silence button: mute/unmute user microphone only */
    function setMicMuted(muted, opts) {
      opts = opts || {};
      micMuted = !!muted;
      sessionAlive = true;
      applyMicMuted(micMuted);
      paintPauseUi();
      if (opts.flash !== false) flashCue(micMuted ? "MIC OFF" : "MIC ON");
      if (state) {
        state.textContent = micMuted
          ? "Mic muted — Clerk cannot hear you. Tap Silence again to open mic."
          : (sessionPaused
              ? "Mic open · still paused — tap screen to resume Clerk."
              : "Mic open — Clerk can hear you.");
      }
      softHideClerkModal();
      killWidgetChrome();
    }

    function toggleMicMute() {
      if (!sessionAlive) return;
      setMicMuted(!micMuted, { flash: true });
    }

    function toggleClerkPauseFromScreen() {
      if (!sessionAlive) return;
      if (sessionPaused) resumeClerkSpeaking({ flash: true });
      else pauseClerkSpeaking({ flash: true });
    }

    // Back-compat aliases used by Return / end paths
    function pauseClerkSession(opts) {
      // legacy name: pause speaking (not mic)
      pauseClerkSpeaking(opts);
    }
    function resumeClerkSession(opts) {
      resumeClerkSpeaking(opts);
    }
    function toggleMicFromScreen() {
      toggleClerkPauseFromScreen();
    }

    var img = new Image();
    img.decoding = "async";
    img.onload = function () { clerkImg = img; };
    img.src = "/unity-traveler-card-v1/public/assets/brand/UnityTraveler_ClerkSpeak-web.png";
    ensureClerkVoiceStack().catch(function () {});

    function showEngage() {
      launching = false;
      sessionAlive = false;
      sessionPaused = false;
      micMuted = false;
      killWidgetChrome();
      if (panel) {
        panel.classList.remove("is-waiting");
        panel.classList.remove("is-live");
        panel.classList.remove("is-paused");
      }
      paintPauseUi();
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
      try { hideTcardLiveFrame(); } catch (eH) {}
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
        portrait.classList.remove("is-hidden-for-build");
        portrait.style.opacity = "0";
        portrait.style.transform = "translate(-50%, -50%) scale(0.01)";
        portrait.style.filter = "";
      }
      if (buildCanvas) {
        buildCanvas.classList.remove("is-building");
        buildCanvas.classList.remove("is-present");
        buildCanvas.style.opacity = "0";
        try {
          var bctx = buildCanvas.getContext("2d");
          if (bctx) bctx.clearRect(0, 0, buildCanvas.width, buildCanvas.height);
        } catch (e3) {}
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
      sessionAlive = false;
      sessionPaused = false;
      micMuted = false;
      try { resetTcardSpeakFirstFlags(); } catch (eSf) { try { window.__TCARD_GREETING_AUDIO_HEARD__ = false; } catch (e2) {} }
      var closedPack = null;
      try { closedPack = pmFinalizeActive(); } catch (ePmF) { closedPack = null; }
      try { tcardLiveLaunchDone = false; tcardLiveLaunchInFlight = false; } catch (eFlags) {}
      try { hideTcardLiveFrame(); } catch (eHide) {}
      try { releaseHostMicrophoneArm(); } catch (eArm) {}
      postToClerkLive("cancel");
      killWidgetChrome();
      try {
        if (typeof window.closeClerkVoiceModal === "function") {
          window.closeClerkVoiceModal({ force: true });
        }
      } catch (eClose) {}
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
      if (state) state.textContent = "Discussion ended. Begin again when ready.";
      if (closedPack) {
        try {
          setDiscussCoach(
            "Session saved on this device (" + (closedPack.turns ? closedPack.turns.length : 0) +
            " turns). Tap Save COM to download Maxwellian COM, or Notify Clerk later — he will recall this pack."
          );
        } catch (eCoach) {}
      }
    }

    // Exit ends session; Return / leave-panel pauses and keeps Clerk alive
    window.__tcardSpeakReset = endSession;
    window.__tcardSpeakPause = function () {
      if (sessionAlive || (panel && panel.classList.contains("is-waiting"))) {
        pauseClerkSession();
      }
    };
    window.__tcardSpeakOnOpen = function () {
      if (!sessionAlive) return;
      showWaitingStage();
      if (waiting) {
        waiting.classList.add("is-ready");
        if (!sessionPaused) waiting.classList.add("is-animating");
      }
      paintPauseUi();
      if (state) {
        state.textContent = sessionPaused
          ? "Clerk paused — Continue or SELECT when ready."
          : "Clerk is still with you — tap SELECT to talk.";
      }
      softHideClerkModal();
      killWidgetChrome();
    };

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
      if (waitLabel) waitLabel.textContent = "Notify Clerk";
      if (state) state.textContent = "Digitizing — stays on this card";
    }

    function beginTalking(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (launching) return;
      launching = true;
      pauseUnityAudio();

      // STEP 1 only: enter the office visually. Do NOT request mic / Live here.
      // Two-step was the working pattern: enter → then Notify Clerk (fresh gesture) starts voice.

      shrinkMedallionAway(start, function () {
        showWaitingStage();
        if (waitLabel) waitLabel.textContent = "Notify Clerk";
        var waitSub0 = document.querySelector("#clerkWaitBtn .clerk-wait-sub");
        if (waitSub0) waitSub0.textContent = "TAP TO START";
        setDiscussCoach("Tap Notify Clerk. Safari will ask for your microphone — choose Allow to talk with Professor Maxwell.");

        // Prefetch voice stack + COS quietly (no getUserMedia)
        ensureClerkVoiceStack().catch(function () {});
        loadTravelerEngagementBrief().catch(function () {});
        loadProfessorCosCompose().catch(function () {});
        loadUnityAiAgenticBrief().catch(function () {});

        setTimeout(function () {
          function afterReveal() {
            launching = false;
            sessionAlive = false;
            sessionPaused = false;
            if (waiting) {
              waiting.classList.remove("is-fading-in");
              waiting.classList.add("is-animating");
              waiting.classList.add("is-ready");
            }
            if (waitLabel) waitLabel.textContent = "Notify Clerk";
            var waitSub1 = document.querySelector("#clerkWaitBtn .clerk-wait-sub");
            if (waitSub1) waitSub1.textContent = "TAP TO START";
            setDiscussCoach("Ready. Tap Notify Clerk → when Safari asks for Microphone, tap Allow → Professor speaks first.");
            paintPauseUi();
            // Do NOT open Live modal on enter — that starts iframe races.
            // Notify Clerk (step 2) opens shell + mic + Live in one gesture.
            killWidgetChrome();
          }
          if (cancelReveal) cancelReveal();
          if (canvas) {
            var cctx = canvas.getContext("2d");
            if (cctx) cctx.clearRect(0, 0, canvas.width, canvas.height);
          }
          if (portrait) {
            if (portrait.getAttribute("src") !== "/unity-traveler-card-v1/public/assets/brand/UnityTraveler_ClerkSpeak-web.png") {
              portrait.src = "/unity-traveler-card-v1/public/assets/brand/UnityTraveler_ClerkSpeak-web.png";
            }
            cancelReveal = emergeClerkForward(portrait, 2200, afterReveal);
          } else {
            setTimeout(afterReveal, 300);
          }
        }, 250);
      });
    }

    if (start) {
      start.addEventListener("click", beginTalking);
      start.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          beginTalking(ev);
        }
      });
    }
    var beginBtn = $("clerkBeginBtn");
    if (beginBtn) beginBtn.addEventListener("click", beginTalking);
    if (waitBtn) waitBtn.addEventListener("click", function () {
      // Secure context check — mic only on https or localhost
      var secure = window.isSecureContext === true;
      var host = location.hostname || "";
      var isLocal = host === "localhost" || host === "127.0.0.1";
      if (!secure && !isLocal) {
        if (waitLabel) waitLabel.textContent = "Need HTTPS";
        setDiscussCoach(
          "Microphone only works on a secure page (https). Open https://cognitiontraveler.com/unity/luis/ in Safari.",
          { alert: true }
        );
        return;
      }
      if (sessionPaused) {
        resumeClerkSession();
        if (waitLabel) waitLabel.textContent = "Clerk is live";
        setDiscussCoach("Professor is listening — speak when ready.");
        return;
      }
      // Already connected — nudge greeting only, do not restart Live (kills mic)
      if (sessionAlive && (tcardDirectLive.started || tcardLiveLaunchDone)) {
        if (waitLabel) waitLabel.textContent = "Clerk is live";
        setDiscussCoach("Professor is with you — speak when ready.");
        try {
          postToTcardLive("unlock_audio", {});
          postToTcardLive("force_greeting", {});
        } catch (eN) {}
        return;
      }

      if (waitLabel) waitLabel.textContent = "Safari: Allow";
      var waitSub = document.querySelector("#clerkWaitBtn .clerk-wait-sub");
      if (waitSub) waitSub.textContent = "SYSTEM PROMPT";
      setDiscussCoach(
        "Safari will ask for the microphone — tap Allow on the system popup. Professor greets you next.",
        { alert: false }
      );

      // STEP 2: Notify Clerk gesture → mic permission + DIRECT Live in #clerkFrame (no widget modal).
      var micErr = null;
      armHostMicrophone()
        .catch(function (err) {
          micErr = err || new Error("NotAllowedError");
          return null;
        })
        .then(function (granted) {
          if (!granted) {
            if (waitLabel) waitLabel.textContent = "Tap Allow";
            if (waitSub) waitSub.textContent = "THEN RETRY";
            setDiscussCoach(micPermissionHelpText(micErr), { alert: true });
            return;
          }
          if (waitLabel) waitLabel.textContent = "Connecting…";
          if (waitSub) waitSub.textContent = "STARTING";
          setDiscussCoach("Microphone allowed — starting Professor Maxwell…");
          // Do not use clerk_voice_widget modal — it reloads/cancels and kills the mic LED.
          return startTcardDirectLive(state).then(function (ok) {
            if (ok) {
              sessionAlive = true;
              sessionPaused = false;
              paintPauseUi();
            }
            if (waitLabel) waitLabel.textContent = ok ? "Connecting…" : "Notify Clerk";
            if (waitSub) waitSub.textContent = ok ? "STARTING" : "TAP TO START";
            setDiscussCoach(
              ok
                ? "Connected — Professor will speak first. You can talk after he greets you."
                : "Connection stalled — tap Notify Clerk once more."
            );
          });
        });
    });
    if (pauseBtn) {
      pauseBtn.addEventListener("click", function (ev) {
        if (ev) ev.stopPropagation();
        // Silence button = mute / unmute microphone only
        toggleMicMute();
      });
    }
    var loadMemBtn = $("clerkLoadMemoryBtn");
    if (loadMemBtn && !loadMemBtn.__tcardBound) {
      loadMemBtn.__tcardBound = true;
      loadMemBtn.addEventListener("click", function (ev) {
        if (ev) {
          try { ev.preventDefault(); ev.stopPropagation(); } catch (_e) {}
        }
        loadNotebookVolume(1, state);
      });
    }
    function bindNotebookVol(id, vol) {
      var btn = $(id);
      if (!btn || btn.__tcardBound) return;
      btn.__tcardBound = true;
      setNotebookVolUi(vol, window[notebookVolStateKey(vol)] ? "ready" : "idle");
      btn.addEventListener("click", function (ev) {
        if (ev) {
          try { ev.preventDefault(); ev.stopPropagation(); } catch (_e) {}
        }
        loadNotebookVolume(vol, state);
      });
    }
    bindNotebookVol("clerkVol1Btn", 1);
    bindNotebookVol("clerkVol2Btn", 2);
    try { applyTcardOperatorChrome(); } catch (eOp) {}
    var saveComBtn = $("clerkSaveComBtn");
    if (saveComBtn && !saveComBtn.__tcardBound) {
      saveComBtn.__tcardBound = true;
      saveComBtn.addEventListener("click", function (ev) {
        if (ev) {
          try { ev.preventDefault(); ev.stopPropagation(); } catch (_e) {}
        }
        openClerkComPanel("com");
      });
    }
    var fieldNoteBtn = $("clerkFieldNoteBtn");
    if (fieldNoteBtn && !fieldNoteBtn.__tcardBound) {
      fieldNoteBtn.__tcardBound = true;
      fieldNoteBtn.addEventListener("click", function (ev) {
        if (ev) {
          try { ev.preventDefault(); ev.stopPropagation(); } catch (_e) {}
        }
        openClerkComPanel("field");
      });
    }
    // COM panel controls
    var comClose = $("clerkComPanelClose");
    if (comClose && !comClose.__tcardBound) {
      comClose.__tcardBound = true;
      comClose.addEventListener("click", function (ev) {
        if (ev) { try { ev.preventDefault(); ev.stopPropagation(); } catch (_e) {} }
        closeClerkComPanel();
      });
    }
    var comPull = $("clerkComPullLive");
    if (comPull && !comPull.__tcardBound) {
      comPull.__tcardBound = true;
      comPull.addEventListener("click", function () {
        var ta = document.getElementById("clerkComTranscript");
        if (ta) ta.value = pmLiveTranscriptText() || ta.value;
        var st = document.getElementById("clerkComStatus");
        if (st) { st.hidden = false; st.textContent = "Pulled live Discuss turns into the transcript box."; }
      });
    }
    var comAsk = $("clerkComAskProf");
    if (comAsk && !comAsk.__tcardBound) {
      comAsk.__tcardBound = true;
      comAsk.addEventListener("click", function () { pmAskProfessorToFillCom(); });
    }
    var comSave = $("clerkComSaveBtn");
    if (comSave && !comSave.__tcardBound) {
      comSave.__tcardBound = true;
      comSave.addEventListener("click", function () { pmSaveComFromPanel(); });
    }
    var comFieldPkg = $("clerkComFieldPackageBtn");
    if (comFieldPkg && !comFieldPkg.__tcardBound) {
      comFieldPkg.__tcardBound = true;
      comFieldPkg.addEventListener("click", function () { pmBuildFieldNoteFromLibrary(); });
    }
    // Tap stage (not controls) = pause / resume Clerk speaking
    if (tapStage) {
      tapStage.addEventListener("click", function (ev) {
        if (!sessionAlive) return;
        var t = ev.target;
        if (t && t.closest && t.closest(".clerk-session-bar, .clerk-voice-wrap, button, a")) return;
        toggleClerkPauseFromScreen();
      });
    }
    if (exitBtn) {
      exitBtn.addEventListener("click", function (ev) {
        if (ev) ev.stopPropagation();
        // Exit ends live session → back to Maxwellian entrance (still on Discuss panel)
        endSession();
      });
    }
    if (stop) stop.addEventListener("click", endSession);
    document.querySelectorAll("[data-close-panel]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        // Return → Traveler: silence mic, close Discuss panel
        if (panel && !panel.hidden) {
          if (sessionAlive) pauseClerkSession({ flash: false });
        }
      });
    });
    // Explicit Return-to-Traveler API for phase2
    window.__tcardSpeakReturnTraveler = function () {
      if (sessionAlive) pauseClerkSession({ flash: false });
      if (panel) panel.hidden = true;
    };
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
    try {
      if (!document.getElementById("tcardLiveSoftStyle")) {
        var st = document.createElement("style");
        st.id = "tcardLiveSoftStyle";
        st.textContent = ".tcard-live-soft{display:block!important;position:fixed!important;inset:0!important;opacity:0.02!important;pointer-events:none!important;z-index:3!important;} .tcard-live-soft iframe{width:100%!important;height:100%!important;min-width:640px!important;min-height:480px!important;border:0!important;}";
        document.head.appendChild(st);
      }
    } catch (eSt) {}

    try {
      if (!window.__tcardSessionMsgBound) {
        window.__tcardSessionMsgBound = true;
        window.addEventListener("message", function (ev) {
          var d = ev && ev.data;
          if (!d || typeof d !== "object") return;
          var typ = String(d.type || "").toLowerCase();
          if (!typ) return;
          if (
            typ === "session_started" ||
            typ === "greeting_requested" ||
            typ === "greeting_accepted" ||
            typ === "audio_output" ||
            typ.indexOf("conversation") >= 0
          ) {
            try {
              var wl = document.getElementById("clerkWaitLabel");
              if (wl) wl.textContent = "Clerk is live";
              var st = document.getElementById("clerkState");
              if (st) st.textContent = "Professor is with you — speak when ready.";
            } catch (eUi) {}
            try {
              if (typeof window.postToWidgetFrame === "function") {
                window.postToWidgetFrame({ type: "unlock_audio" });
                window.postToWidgetFrame({ type: "force_greeting" });
              }
            } catch (eG) {}
          }
          if (typ === "error" || typ === "mic_error" || typ === "audio_error") {
            try {
              var st2 = document.getElementById("clerkState");
              var msg = (d.payload && (d.payload.message || d.payload.detail)) || d.message || "Voice error";
              if (st2) st2.textContent = String(msg).slice(0, 140);
              var wl2 = document.getElementById("clerkWaitLabel");
              if (wl2) wl2.textContent = "Retry";
            } catch (eE) {}
          }
        });
      }
    } catch (eBind) {}
    setTimeout(function () { bootTeacher(); bootEmergency(); }, 80);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* tcard-return-fallback: guarantee Return closes speak panel even if other handlers fail */
  (function bindSpeakReturnFallback() {
    function closeSpeakToTraveler() {
      try {
        var panel = document.getElementById("panel-speak");
        if (panel) {
          panel.hidden = true;
          panel.setAttribute("hidden", "");
          panel.classList.remove("is-waiting", "is-live", "is-paused");
        }
        var card = document.getElementById("card");
        if (card) {
          try { card.setAttribute("data-face", "traveler"); } catch (_d) {}
        }
        var traveler = document.getElementById("travelerFace");
        if (traveler) {
          traveler.hidden = false;
          traveler.removeAttribute("hidden");
        }
        try {
          if (typeof window.__tcardSpeakReturnTraveler === "function") {
            window.__tcardSpeakReturnTraveler();
          }
        } catch (_r) {}
        try {
          // stop live if any
          if (typeof hideTcardLiveFrame === "function") hideTcardLiveFrame();
        } catch (_h) {}
      } catch (err) {
        console.warn("[tCard] return fallback", err);
      }
    }
    function arm() {
      var btn = document.getElementById("clerkReturnBtn");
      if (!btn || btn.__tcardReturnFallback) return;
      btn.__tcardReturnFallback = true;
      btn.addEventListener("click", function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (_e) {}
        closeSpeakToTraveler();
      }, true); // capture so we still fire if something stops bubble
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", arm);
    } else {
      arm();
    }
    setTimeout(arm, 500);
  })();

})();