(function () {
  const EXPANDED_WIDTH = 188;
  const EXPANDED_HEIGHT = 188;
  const COLLAPSED_WIDTH = 188;
  const COLLAPSED_HEIGHT = 188;
  const SHOW_STATUS = new URLSearchParams(window.location.search).get("debug_status") === "1";
  const ASSISTANT_ACTIVITY_DEFAULT_HOLD_MS = 1800;
  const ASSISTANT_ACTIVITY_RELEASE_MS = 520;
  const ASSISTANT_INTERRUPT_MIN_WORDS = 2;
  const ASSISTANT_INTERRUPT_MIN_CHARS = 8;
  const ASSISTANT_INTERRUPT_FILLER_PATTERN = /^(uh|um|hmm|mm+|ah+|oh+|er+|huh|uh-huh|mhm)$/i;
  const DEFAULT_MODEL = "gpt-live-1";
  // Deeper GPT-Live masculine default for Professor Maxwell (was vesper)
  const DEFAULT_VOICE = "stone";
  const DEFAULT_SESSION_ENDPOINT = "/api/openai/realtime/session";
  const DEFAULT_LIVE_SESSION_ENDPOINT = "/api/openai/live/session";
  const DEFAULT_CENTER_VISUAL = "/UnityEnergy/assets/images/Clerk-LineARTr2.png";
  const DEFAULT_DELAYED_FOLLOWUP_SECONDS = 10;
  const DELAYED_FOLLOWUP_RETRY_MS = 1200;
  const state = {
    config: null,
    launchSession: null,
    peerConnection: null,
    dataChannel: null,
    mediaStream: null,
    remoteAudio: null,
    connected: false,
    connecting: false,
    assistantSpeaking: false,
    assistantSpeechStartedAt: 0,
    remoteAudioPlaying: false,
    activeResponseAudio: new Set(),
    transcriptBuffers: new Map(),
    outputTextBuffers: new Map(),
    hasSentInitialGreeting: false,
    greetingAudioHeard: false,
    greetingAttempts: 0,
    liveSessionStarted: false, // GPT-Live: wait for session.started before commands
    hasSentDelayedFollowup: false,
    hasReceivedUserInput: false,
    listeningForUser: false,
    sessionPaused: false,
    knowledgeLibrary: [], // post-connect notebook volumes (Live-durable via conversation items)
    knowledgeLibraryText: "",
  };

  const orbEl = document.getElementById("orb");
  const orbFaceEl = document.getElementById("orbFace");
  const voiceActivityEl = document.getElementById("voiceActivity");
  const statusEl = document.getElementById("status");
  let assistantActivityTimer = null;
  let delayedFollowupTimer = null;
  const transparentVisualCache = new Map();
  const debugLog = [];
  const DEBUG_MAX = 120;

  function dbg(kind, detail) {
    try {
      const entry = {
        t: Date.now(),
        iso: new Date().toISOString(),
        kind: String(kind || ""),
        detail: detail && typeof detail === "object" ? detail : { value: detail },
      };
      debugLog.push(entry);
      if (debugLog.length > DEBUG_MAX) debugLog.shift();
      // Always mirror to console so Safari Web Inspector captures it
      try {
        console.log("[MX-LIVE]", entry.kind, entry.detail);
      } catch (_c) {}
      try {
        window.__MX_RENDERER_DEBUG = {
          log: debugLog.slice(),
          state: snapshotDebugState(),
        };
      } catch (_w) {}
    } catch (_e) {}
  }

  function snapshotDebugState() {
    try {
      return {
        connected: state.connected,
        connecting: state.connecting,
        dc: state.dataChannel ? state.dataChannel.readyState : "none",
        liveSessionStarted: state.liveSessionStarted,
        hasSentInitialGreeting: state.hasSentInitialGreeting,
        greetingAudioHeard: state.greetingAudioHeard,
        greetingAttempts: state.greetingAttempts,
        hasReceivedUserInput: state.hasReceivedUserInput,
        assistantSpeaking: state.assistantSpeaking,
        remoteAudioPlaying: state.remoteAudioPlaying,
        remoteAudioPaused: state.remoteAudio ? state.remoteAudio.paused : null,
        remoteAudioMuted: state.remoteAudio ? state.remoteAudio.muted : null,
        model: state.config && (state.config.openai_realtime_model || state.config.model),
        liveEndpoint:
          state.config &&
          (state.config.openai_live_session_endpoint || state.config.sessionEndpoint),
        autoGreet: state.config && state.config.openai_auto_greeting_enabled,
        opener: state.config && (state.config.openai_auto_greeting_text || state.config.opening_line),
        scriptHref: (document.currentScript && document.currentScript.src) || "",
        location: String(window.location.href || ""),
      };
    } catch (_e) {
      return { error: String(_e && _e.message) };
    }
  }

  function dumpDebug() {
    const payload = {
      when: new Date().toISOString(),
      state: snapshotDebugState(),
      log: debugLog.slice(),
    };
    try {
      window.__MX_RENDERER_DEBUG = payload;
    } catch (_e) {}
    try {
      console.log("[MX-LIVE-DUMP]", JSON.stringify(payload, null, 2));
    } catch (_e2) {
      console.log("[MX-LIVE-DUMP]", payload);
    }
    return payload;
  }
  try {
    window.__MX_DUMP_VOICE = dumpDebug;
  } catch (_e) {}

  function coerceText(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function hasObjectKeys(value) {
    return Boolean(value && typeof value === "object" && Object.keys(value).length > 0);
  }

  function setStatus(message, isError) {
    if (!statusEl) return;
    const text = coerceText(message) || "Ready";
    statusEl.textContent = text;
    statusEl.classList.toggle("visible", SHOW_STATUS || Boolean(isError));
    statusEl.style.borderColor = isError
      ? "rgba(220, 120, 120, 0.5)"
      : "rgba(190, 220, 120, 0.35)";
  }

  function setOrbActive(active) {
    if (!orbEl) return;
    orbEl.classList.toggle("idle", !active);
  }

  function syncVoiceActivity() {
    if (!voiceActivityEl) return;
    const speaking = Boolean(state.assistantSpeaking);
    const listening = Boolean(state.listeningForUser) && !speaking;
    voiceActivityEl.classList.toggle("active", speaking);
    voiceActivityEl.classList.toggle("listening", listening);
    voiceActivityEl.setAttribute(
      "aria-label",
      speaking ? "Clerk speaking" : listening ? "Clerk listening" : "Clerk idle"
    );
  }

  function clearAssistantActivityTimer() {
    if (!assistantActivityTimer) return;
    window.clearTimeout(assistantActivityTimer);
    assistantActivityTimer = null;
  }
  function clearDelayedFollowupTimer() {
    if (!delayedFollowupTimer) return;
    window.clearTimeout(delayedFollowupTimer);
    delayedFollowupTimer = null;
  }

  function markAssistantActivity(holdMs) {
    state.assistantSpeaking = true;
    state.listeningForUser = false;
    syncVoiceActivity();
    clearAssistantActivityTimer();
    const holdDuration = Number.isFinite(holdMs)
      ? Math.max(300, Math.floor(holdMs))
      : ASSISTANT_ACTIVITY_DEFAULT_HOLD_MS;
    assistantActivityTimer = window.setTimeout(function () {
      if (state.activeResponseAudio.size > 0 || state.remoteAudioPlaying) {
        markAssistantActivity(holdDuration);
        return;
      }
      state.assistantSpeaking = false;
      state.listeningForUser = state.connected;
      syncVoiceActivity();
    }, holdDuration);
  }

  function getLaunchContextTokens(config, launchSession) {
    const cfg = config && typeof config === "object" ? config : {};
    const session = launchSession && typeof launchSession === "object" ? launchSession : {};
    const contextPayload =
      session.contextPayload && typeof session.contextPayload === "object"
        ? session.contextPayload
        : {};
    const query = new URLSearchParams(window.location.search || "");
    return [
      coerceText(contextPayload.source_page),
      coerceText(contextPayload.context_source),
      coerceText(contextPayload.context),
      coerceText(contextPayload.entry_point),
      coerceText(session.contextSource),
      coerceText(session.legacyContext),
      coerceText(query.get("source_page")),
      coerceText(query.get("context_source")),
      coerceText(query.get("context")),
      coerceText(query.get("entry_point")),
      coerceText(contextPayload.clerk_visual_theme),
      coerceText(cfg.clerk_visual_theme),
    ]
      .map(function (token) {
        return token.toLowerCase();
      })
      .filter(Boolean);
  }

  function isContactPageContext(config, launchSession) {
    const tokens = getLaunchContextTokens(config, launchSession);
    if (tokens.length === 0) return false;
    return tokens.some(function (token) {
      return /(^|[^a-z])contact(?:-|_)?us([^a-z]|$)/i.test(token) || token === "contact";
    });
  }

  function syncContactVisualMode(config, launchSession) {
    const contactMode = isContactPageContext(config, launchSession);
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.toggle("contact-mode", contactMode);
    }
  }

  function normalizeInterruptTranscript(text) {
    return coerceText(text)
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isIntentionalInterruptTranscript(text) {
    const normalized = normalizeInterruptTranscript(text);
    if (!normalized) return false;
    if (normalized.length < ASSISTANT_INTERRUPT_MIN_CHARS) return false;
    if (ASSISTANT_INTERRUPT_FILLER_PATTERN.test(normalized)) return false;
    const words = normalized.split(" ").filter(Boolean);
    return words.length >= ASSISTANT_INTERRUPT_MIN_WORDS;
  }

  function maybeCancelAssistantForTranscript(transcript) {
    const t = coerceText(transcript);
    if (!t) return;
    const lower = t.toLowerCase();
    const tour =
      /\b(tour|show me around|walk me through|work domains?|seven domains?|orient(ation| me)?|give me (a |the )?tour)\b/.test(
        lower
      );
    if (tour) {
      try {
        if (state.dataChannel && state.dataChannel.readyState === "open") {
          state.dataChannel.send(JSON.stringify({ type: "response.cancel" }));
        }
      } catch (_e) {}
      try {
        state.assistantSpeaking = false;
        state.activeResponseAudio.clear();
        state.scriptedSpeakActive = false;
        clearAssistantActivityTimer();
        syncVoiceActivity();
      } catch (_e2) {}
      postToParent("maxwellian_tour_intent", { text: t, source: "user_transcript" });
      return;
    }
  }

  
  function resolveCenterVisual(config, launchSession) {
    const cfg = config && typeof config === "object" ? config : {};
    const session = launchSession && typeof launchSession === "object" ? launchSession : {};
    const contextPayload =
      session.contextPayload && typeof session.contextPayload === "object"
        ? session.contextPayload
        : {};
    if (!hasObjectKeys(cfg) && !hasObjectKeys(contextPayload)) {
      return "";
    }
    return coerceText(
      contextPayload.openai_center_visual_url ||
      cfg.openai_center_visual_url ||
      contextPayload.character_avatar_url ||
      cfg.character_avatar_url ||
      DEFAULT_CENTER_VISUAL
    );
  }

  function shouldAlphaKeyLineArt(url) {
    const normalized = coerceText(url).toLowerCase();
    return normalized.includes("clerk-lineartr2.png");
  }

  function buildAlphaKeyedLineArtSource(url, onReady) {
    const sourceUrl = coerceText(url);
    if (!sourceUrl || typeof onReady !== "function") return;
    if (!shouldAlphaKeyLineArt(sourceUrl)) {
      onReady(sourceUrl);
      return;
    }
    if (transparentVisualCache.has(sourceUrl)) {
      onReady(transparentVisualCache.get(sourceUrl));
      return;
    }
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = function () {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth || image.width || 0;
        canvas.height = image.naturalHeight || image.height || 0;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx || canvas.width < 2 || canvas.height < 2) {
          onReady(sourceUrl);
          return;
        }
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = imageData.data;
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];
          const luminance = (r + g + b) / 3;
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          if (luminance > 214 && chroma < 24) {
            if (luminance >= 238) {
              pixels[i + 3] = 0;
              continue;
            }
            const fade = (luminance - 214) / 24;
            const alpha = Math.max(0, Math.floor(255 * (1 - fade * 1.7)));
            if (alpha < pixels[i + 3]) {
              pixels[i + 3] = alpha;
            }
          }
        }
        ctx.putImageData(imageData, 0, 0);
        const keyedSource = canvas.toDataURL("image/png");
        transparentVisualCache.set(sourceUrl, keyedSource);
        onReady(keyedSource);
      } catch (_err) {
        onReady(sourceUrl);
      }
    };
    image.onerror = function () {
      onReady(sourceUrl);
    };
    image.src = sourceUrl;
  }

  function applyCenterVisual(config, launchSession) {
    if (!orbEl || !orbFaceEl) return;
    const candidate = resolveCenterVisual(config, launchSession);
    if (!candidate) {
      orbEl.classList.remove("has-face");
      try {
        orbFaceEl.removeAttribute("src");
      } catch (_err) {}
      return;
    }
    let resolved = candidate;
    try {
      resolved = new URL(candidate, window.location.href).toString();
    } catch (_err) {}
    buildAlphaKeyedLineArtSource(resolved, function (finalSource) {
      if (orbFaceEl.dataset.srcResolved === resolved && orbEl.classList.contains("has-face")) {
        return;
      }
      orbEl.classList.remove("has-face");
      orbFaceEl.dataset.srcResolved = resolved;
      orbFaceEl.onload = function () {
        orbEl.classList.add("has-face");
      };
      orbFaceEl.onerror = function () {
        orbEl.classList.remove("has-face");
      };
      orbFaceEl.src = finalSource || resolved;
    });
  }

  function postToParent(type, payload) {
    if (!window.parent) return;
    window.parent.postMessage({ type: type, payload: payload }, "*");
  }

  function sanitizeVoiceErrorMessage(rawMessage) {
    let message = coerceText(rawMessage);
    if (!message) return "Unknown OpenAI live voice error.";
    if (/Unsupported method|Error code:\s*501|do not support this operation/i.test(message)) {
      return (
        "Voice API server is not running (HTTP 501 on POST). " +
        "Run: python3 openai_realtime_server.py --port 8600 from UnityEnergy, " +
        "then use http://127.0.0.1:8600/UnityEnergy/contact-us.html"
      );
    }
    if (message.indexOf("<html") >= 0 || message.indexOf("<!DOCTYPE") >= 0) {
      return "Voice session endpoint returned an HTML error page. Start openai_realtime_server.py on port 8600.";
    }
    return message;
  }

  function postError(errorLike) {
    const message = sanitizeVoiceErrorMessage(
      coerceText(errorLike && errorLike.message) ||
        coerceText(typeof errorLike === "string" ? errorLike : "") ||
        "Unknown OpenAI live voice error."
    );
    postToParent("error", { message: message, source: "openai-live-renderer" });
    setStatus(message, true);
  }

  function emitCollapsedFrame() {
    postToParent("resize_frame", {
      width: COLLAPSED_WIDTH,
      height: COLLAPSED_HEIGHT,
    });
    postToParent("collapse_widget");
  }

  function emitExpandedFrame() {
    postToParent("resize_frame", {
      width: EXPANDED_WIDTH,
      height: EXPANDED_HEIGHT,
    });
    postToParent("expand_widget");
  }

  function normalizeTurnDetection(rawConfig) {
    const source = rawConfig && typeof rawConfig === "object" ? rawConfig : {};
    const vadType = coerceText(source.type);
    const threshold = Number(source.threshold);
    const prefixPaddingMs = Number(source.prefix_padding_ms || source.prefixPaddingMs);
    const silenceDurationMs = Number(source.silence_duration_ms || source.silenceDurationMs);
    const result = {
      type: "server_vad",
      create_response: true,
      interrupt_response: true,
    };
    if (vadType) {
      result.type = vadType;
    }
    if (Number.isFinite(threshold)) {
      result.threshold = Math.max(0, Math.min(1, threshold));
    }
    if (Number.isFinite(prefixPaddingMs)) {
      result.prefix_padding_ms = Math.max(0, Math.floor(prefixPaddingMs));
    }
    if (Number.isFinite(silenceDurationMs)) {
      result.silence_duration_ms = Math.max(50, Math.floor(silenceDurationMs));
    }
    if (typeof source.create_response === "boolean") {
      result.create_response = source.create_response;
    }
    if (typeof source.interrupt_response === "boolean") {
      result.interrupt_response = source.interrupt_response;
    }
    return result;
  }

  function resolveModel(config) {
    const candidate = coerceText(
      config && (
        config.model ||
        config.openai_model ||
        config.openai_realtime_model
      )
    );
    return candidate || DEFAULT_MODEL;
  }

  function resolveVoice(config) {
    const candidate = coerceText(
      config && (
        config.voice ||
        config.openai_voice ||
        config.voice_id
      )
    );
    return candidate || DEFAULT_VOICE;
  }

  function resolveSessionEndpoint(config) {
    const livePreferred = String(
      (config && (config.openai_live_session_endpoint || config.openai_live_session_url || config.liveSessionEndpoint)) || ""
    ).trim();
    const configured = String(
      (config && (config.sessionEndpoint || config.openai_session_endpoint || config.openai_session_url)) || ""
    ).trim();
    // Prefer explicit live endpoint when present (public production path).
    if (livePreferred) return livePreferred;
    if (configured) return configured;
    // On public hosts, never default to a relative API that GitHub Pages cannot POST.
    try {
      const host = String((window.location && window.location.hostname) || "").toLowerCase();
      const isLocal = host === "localhost" || host === "127.0.0.1" || host === "";
      if (!isLocal) return "https://openai-live-session.relay-3b0.workers.dev/api/openai/live/session";
    } catch (_e) {}
    return DEFAULT_SESSION_ENDPOINT;
  }

  function buildSessionEndpointCandidates(primaryEndpoint) {
    const primary = String(primaryEndpoint || "").trim() || DEFAULT_SESSION_ENDPOINT;
    const out = [];
    const push = (u) => {
      const s = String(u || "").trim();
      if (!s) return;
      if (out.indexOf(s) === -1) out.push(s);
    };
    let host = "";
    let origin = "";
    try {
      host = String((window.location && window.location.hostname) || "").toLowerCase();
      origin = String((window.location && window.location.origin) || "");
    } catch (_e) {}
    const isLocal = host === "localhost" || host === "127.0.0.1";

    push(primary);

    // Absolute primary on production: keep it; add workers.dev live/realtime siblings if same family missing.
    const isAbs = /^https?:\/\//i.test(primary);
    if (!isLocal) {
      // PUBLIC / PRODUCTION — never touch 127.0.0.1 (that "resets" the path and breaks Clerk/Curl/Claire).
      if (!isAbs) {
        // Relative /api/... on GitHub Pages cannot accept POST session minting.
        push("https://openai-live-session.relay-3b0.workers.dev/api/openai/live/session");
        push("https://openai-live-session.relay-3b0.workers.dev/api/openai/realtime/session");
        if (origin) {
          push(origin.replace(/\/$/, "") + (primary.charAt(0) === "/" ? primary : "/" + primary));
        }
      } else {
        if (primary.indexOf("/api/openai/live/session") !== -1) push(primary.replace("/api/openai/live/session", "/api/openai/realtime/session"));
        if (primary.indexOf("/api/openai/realtime/session") !== -1) push(primary.replace("/api/openai/realtime/session", "/api/openai/live/session"));
        push("https://openai-live-session.relay-3b0.workers.dev/api/openai/live/session");
        push("https://openai-live-session.relay-3b0.workers.dev/api/openai/realtime/session");
      }
      return out;
    }

    // LOCAL DEV ONLY — allow :8600 voice server candidates
    if (!isAbs) {
      push("http://127.0.0.1:8600" + (primary.charAt(0) === "/" ? primary : "/" + primary));
      push("http://localhost:8600" + (primary.charAt(0) === "/" ? primary : "/" + primary));
      push("http://127.0.0.1:8600/api/openai/live/session");
      push("http://127.0.0.1:8600/api/openai/realtime/session");
      push("http://localhost:8600/api/openai/live/session");
      push("http://localhost:8600/api/openai/realtime/session");
    } else {
      push("http://127.0.0.1:8600/api/openai/live/session");
      push("http://127.0.0.1:8600/api/openai/realtime/session");
    }
    return out;
  }
  function appendInstructionBlock(blocks, value) {
    const text = coerceText(value);
    if (!text) return;
    if (blocks.includes(text)) return;
    blocks.push(text);
  }

  function buildInstructionText(config, launchSession) {
    const cfg = config && typeof config === "object" ? config : {};
    const session = launchSession && typeof launchSession === "object" ? launchSession : {};
    const contextPayload =
      session.contextPayload && typeof session.contextPayload === "object"
        ? session.contextPayload
        : {};
    const voiceInstructionSet =
      coerceText(contextPayload.openai_voice_instruction_set) ||
      coerceText(cfg.openai_voice_instruction_set);
    const voiceStyleHint =
      coerceText(contextPayload.openai_voice_style_hint) ||
      coerceText(cfg.openai_voice_style_hint) ||
      coerceText(cfg.voice_style_hint);
    const systemPromptBlock =
      coerceText(contextPayload.system_prompt_text) ||
      coerceText(cfg.system_prompt_text) ||
      coerceText(cfg.systemPrompt) ||
      coerceText(cfg.instructions);
    const sessionContextBlock = coerceText(contextPayload.session_context);
    const blocks = [];
    appendInstructionBlock(blocks, systemPromptBlock);
    appendInstructionBlock(blocks, sessionContextBlock);
    if (!sessionContextBlock) {
      appendInstructionBlock(blocks, coerceText(contextPayload.response_precedence_guidance));
      appendInstructionBlock(blocks, coerceText(contextPayload.knowledge_reference_spine));
      appendInstructionBlock(blocks, coerceText(contextPayload.voltage_unit_speech_rule));
      appendInstructionBlock(blocks, coerceText(contextPayload.response_style_hint));
      appendInstructionBlock(blocks, coerceText(contextPayload.engagement_protocol));
      appendInstructionBlock(blocks, coerceText(contextPayload.maxwellian_knowledge_seed));
    }
    appendInstructionBlock(
      blocks,
      coerceText(contextPayload.likely_user_intent)
        ? `Likely user intent: ${coerceText(contextPayload.likely_user_intent)}`
        : ""
    );
    appendInstructionBlock(
      blocks,
      coerceText(contextPayload.source_page)
        ? `Current page context: ${coerceText(contextPayload.source_page)}`
        : ""
    );
    appendInstructionBlock(
      blocks,
      coerceText(contextPayload.context)
        ? `Conversation context source: ${coerceText(contextPayload.context)}`
        : ""
    );
    appendInstructionBlock(blocks, voiceInstructionSet ? `Voice instruction set: ${voiceInstructionSet}` : "");
    appendInstructionBlock(blocks, voiceStyleHint ? `Voice style guidance: ${voiceStyleHint}` : "");
    if (isSingleClerkSession(cfg)) {
      appendInstructionBlock(
        blocks,
        "IDENTITY LOCK: You are the only Professor Maxwell / Clerk in this meeting. " +
          "Never answer as a second clerk, a generic website greeter, or an unknowing assistant. " +
          "Use Maxwellian knowledge in session_context. One voice only. " +
          "Speak first with ONE short greeting as soon as the session is live — do not wait for the traveler to say hello. " +
          "After that single greeting, stop and listen."
      );
    }
    // GPT-Live speak-first seed: model should open without waiting for user speech
    // or for client commentary (belt-and-suspenders with session.commentary.append).
    if (shouldAutoGreet(cfg)) {
      const openLine =
        coerceText(cfg.openai_auto_greeting_text) ||
        coerceText(cfg.opening_line) ||
        coerceText(contextPayload.openai_auto_greeting_text) ||
        "Come in, sit down. Hello — I am Professor Maxwell. How are you today? Let's get started. How may I help you?";
      appendInstructionBlock(
        blocks,
        "OFFICE OPENING (REQUIRED): You are Professor Maxwell in your study. " +
          "When the live session starts the traveler is already present with microphone on. " +
          "YOU MUST SPEAK FIRST immediately — do not wait for them. " +
          "Welcome them into your office, invite them to sit, introduce yourself as Professor Maxwell, " +
          "and offer to help with their questions. Then stop and listen. " +
          "Opening to convey: " +
          openLine
      );
    }
    return blocks.join("\n\n");
  }

  function shouldAutoGreet(config) {
    if (!config || typeof config !== "object") return true;
    if (typeof config.openai_auto_greeting_enabled === "boolean") {
      return config.openai_auto_greeting_enabled;
    }
    return true;
  }
  function shouldSendDelayedFollowup(config) {
    if (!config || typeof config !== "object") return true;
    if (typeof config.openai_delayed_followup_enabled === "boolean") {
      return config.openai_delayed_followup_enabled;
    }
    return true;
  }
  function resolveDelayedFollowupDelaySeconds(config) {
    const rawSeconds = Number(
      config && (
        config.openai_delayed_followup_seconds ||
        config.delayed_followup_seconds
      )
    );
    if (!Number.isFinite(rawSeconds)) return DEFAULT_DELAYED_FOLLOWUP_SECONDS;
    return Math.max(4, Math.min(30, Math.floor(rawSeconds)));
  }
  function toTitleCaseWords(value) {
    const text = coerceText(value);
    if (!text) return "";
    return text
      .split(" ")
      .filter(Boolean)
      .map(function (word) {
        if (!word) return "";
        return `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
      })
      .join(" ");
  }
  function resolvePageContextName(config, launchSession) {
    const cfg = config && typeof config === "object" ? config : {};
    const session = launchSession && typeof launchSession === "object" ? launchSession : {};
    const contextPayload =
      session.contextPayload && typeof session.contextPayload === "object"
        ? session.contextPayload
        : {};
    const rawPageContext = coerceText(
      contextPayload.page_context_title ||
      contextPayload.source_page ||
      contextPayload.context_source ||
      session.contextSource ||
      contextPayload.context
    )
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (rawPageContext) return toTitleCaseWords(rawPageContext);
    const contactMode = isContactPageContext(cfg, session);
    return contactMode ? "Contact Us" : "This Page";
  }
  function resolveWelcomeBoardName(config, launchSession) {
    const pageName = resolvePageContextName(config, launchSession);
    if (!pageName) return "Unity Energy";
    if (/unity energy/i.test(pageName)) return pageName;
    return `Unity Energy ${pageName}`;
  }

  function buildAutoGreetingInstructions(config, launchSession) {
    const cfg = config && typeof config === "object" ? config : {};
    const session = launchSession && typeof launchSession === "object" ? launchSession : {};
    const contextPayload =
      session.contextPayload && typeof session.contextPayload === "object"
        ? session.contextPayload
        : {};
    const configuredGreeting =
      coerceText(contextPayload.openai_auto_greeting_text) ||
      coerceText(cfg.openai_auto_greeting_text) ||
      coerceText(cfg.opening_line);
    const single = isSingleClerkSession(cfg);
    if (single) {
      // Primary Professor Maxwell only — one short open, then listen. No generic board twin.
      const line =
        configuredGreeting ||
        "Hello traveler — Professor Maxwell here. How may I help you on this board?";
      return (
        "You are the sole Professor Maxwell / Clerk voice in this room. " +
        "There is no second agent. Speak ONE short greeting only, then stop and listen. " +
        "Do not invent a second hello. Do not role-play a different clerk. Greeting: " +
        line
      );
    }
    const boardName = resolveWelcomeBoardName(cfg, session);
    const pageName = resolvePageContextName(cfg, session);
    const greetingLine =
      configuredGreeting ||
      `Hello, welcome to the ${boardName} website board.`;
    return `${greetingLine} In one calm sentence ask how the visitor is doing. In one calm sentence ask if there is anything you can help with on the ${pageName} page. Keep the tone respectful and polite. Do not start explaining mission, vision, products, or technical details unless the visitor asks first.`;
  }
  function buildDelayedFollowupInstructions(config, launchSession) {
    const cfg = config && typeof config === "object" ? config : {};
    const session = launchSession && typeof launchSession === "object" ? launchSession : {};
    const contextPayload =
      session.contextPayload && typeof session.contextPayload === "object"
        ? session.contextPayload
        : {};
    const followupText =
      coerceText(contextPayload.openai_delayed_followup_text) ||
      coerceText(cfg.openai_delayed_followup_text) ||
      "Do you mind if I share some things with you on this page?";
    const declineText =
      coerceText(contextPayload.openai_decline_followup_text) ||
      coerceText(cfg.openai_decline_followup_text) ||
      "May I ask your name, who you're with, and what brings you to the site today?";
    return `If the visitor has been silent, politely ask this in one short sentence: "${followupText}" If the visitor declines, respond respectfully and ask: "${declineText}" Then wait for the visitor response.`;
  }
  function scheduleDelayedFollowupIfNeeded(overrideDelayMs) {
    if (state.hasSentDelayedFollowup || state.hasReceivedUserInput) return;
    if (!state.dataChannel || state.dataChannel.readyState !== "open") return;
    // Single-Clerk lock: eStream / Maxwellian bar must never fire a second scripted voice
    try {
      var cfg = state.config || {};
      var launch = state.launchSession || {};
      var src = String((launch && launch.contextPayload && launch.contextPayload.source) || cfg.source || cfg.entryPoint || "");
      if (cfg.single_session === true || cfg.openai_disable_delayed_followup === true) return;
      if (/estream|maxwellian|audio-only/i.test(src)) return;
    } catch (_e) {}
    if (!shouldSendDelayedFollowup(state.config)) return;
    clearDelayedFollowupTimer();
    const delayMs = Number.isFinite(overrideDelayMs)
      ? Math.max(500, Math.floor(overrideDelayMs))
      : resolveDelayedFollowupDelaySeconds(state.config) * 1000;
    delayedFollowupTimer = window.setTimeout(function () {
      delayedFollowupTimer = null;
      if (state.hasSentDelayedFollowup || state.hasReceivedUserInput) return;
      if (!state.dataChannel || state.dataChannel.readyState !== "open") return;
      if (state.activeResponseAudio.size > 0 || state.remoteAudioPlaying || state.assistantSpeaking) {
        scheduleDelayedFollowupIfNeeded(DELAYED_FOLLOWUP_RETRY_MS);
        return;
      }
      const instructions = buildDelayedFollowupInstructions(state.config, state.launchSession);
      if (!instructions) return;
      try {
        state.dataChannel.send(
          JSON.stringify({
            type: "response.create",
            response: {
              modalities: ["text", "audio"],
              instructions: instructions,
            },
          })
        );
        state.hasSentDelayedFollowup = true;
      } catch (_err) {}
    }, delayMs);
  }

  function isSingleClerkSession(config) {
    const cfg = config && typeof config === "object" ? config : state.config || {};
    if (cfg.single_session === true || cfg.openai_disable_delayed_followup === true) return true;
    return /estream|maxwellian|audio-only/i.test(String(cfg.source || ""));
  }

  function isBenignRealtimeError(message) {
    // Keep commentary/instructions path errors soft — retries handle greeting
    return /cancel|cancelled|canceled|abort|interrupted|no active response|nothing to cancel|response not found|unknown event|invalid event|instructions\.append|commentary\.append|not supported|already has|active response|conversation already|delegation_id/i.test(
      String(message || "")
    );
  }

  function ensureRemoteAudioPlaying() {
    try {
      if (!state.remoteAudio) return;
      // Keep element attached (Safari)
      try {
        if (!state.remoteAudio.isConnected && document.body) {
          document.body.appendChild(state.remoteAudio);
        }
      } catch (_a) {}
      state.remoteAudio.muted = false;
      state.remoteAudio.volume = 1;
      if (state.remoteAudio.srcObject) {
        try {
          state.remoteAudio.srcObject.getAudioTracks().forEach(function (tr) {
            try { tr.enabled = true; } catch (_t) {}
          });
        } catch (_tr) {}
      }
      var p = state.remoteAudio.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          dbg("play_ok", { paused: state.remoteAudio.paused });
        }).catch(function (err) {
          dbg("play_fail", { message: String((err && err.message) || err || "") });
        });
      }
    } catch (_e) {
      dbg("play_throw", { message: String((_e && _e.message) || _e || "") });
    }
  }

  function resolveGreetingLine() {
    return (
      coerceText(
        (state.config && (state.config.openai_auto_greeting_text || state.config.opening_line)) ||
          "Come in, sit down. Hello — I am Professor Maxwell. How are you today? Let's get started. How may I help you?"
      ) ||
      "Come in, sit down. Hello — I am Professor Maxwell. How are you today? Let's get started. How may I help you?"
    );
  }

  /**
   * GPT-Live: unprompted speech via commentary/instructions + optional presence user turn.
   * Wait for session.started before application commands when possible.
   */
  function sendAutoGreetingIfNeeded(opts) {
    opts = opts && typeof opts === "object" ? opts : {};
    if (state.greetingAudioHeard) {
      dbg("greet_skip", { reason: "audio_heard" });
      return;
    }
    if (state.hasSentInitialGreeting && !opts.forceRetry) {
      dbg("greet_skip", { reason: "already_sent" });
      return;
    }
    if (!state.dataChannel || state.dataChannel.readyState !== "open") {
      dbg("greet_skip", { reason: "dc_not_open", dc: state.dataChannel && state.dataChannel.readyState });
      return;
    }
    if (state.liveSessionStarted === false && !opts.forceRetry) {
      dbg("greet_skip", { reason: "await_session_started" });
      return;
    }
    if (!shouldAutoGreet(state.config) && !opts.forceRetry) {
      dbg("greet_skip", { reason: "auto_greet_disabled" });
      return;
    }
    // Presence-injection user_text must not block greeting retries
    if (state.hasReceivedUserInput && !opts.forceRetry && !opts.allowAfterPresence) {
      dbg("greet_skip", { reason: "user_already_spoke" });
      return;
    }
    if (state.remoteAudioPlaying) {
      dbg("greet_skip", { reason: "remote_audio_playing" });
      return;
    }

    const single = isSingleClerkSession(state.config);
    const openerLine = resolveGreetingLine();
    const eventId = "mx_hello_" + String(Date.now()) + "_" + String(state.greetingAttempts || 0);
    const attempt = (state.greetingAttempts || 0) + 1;
    try {
      ensureRemoteAudioPlaying();

      // 1) Live commentary — model should speak the office welcome now
      state.dataChannel.send(
        JSON.stringify({
          type: "session.commentary.append",
          event_id: eventId,
          delegation_id: null,
          content:
            "The traveler just entered your office and the microphone is on. " +
            "Speak first now as Professor Maxwell. Welcome them in, invite them to sit, " +
            "introduce yourself, and offer help. Do not wait for them. Then stop and listen. " +
            "Convey: " +
            openerLine,
        })
      );

      // 2) Live instructions append — explicit speak-now
      state.dataChannel.send(
        JSON.stringify({
          type: "session.instructions.append",
          event_id: eventId + "_inst",
          delegation_id: null,
          content:
            "SPEAK NOW. The traveler is present with microphone live. " +
            "Deliver this welcome as Professor Maxwell, then wait: " +
            openerLine,
        })
      );

      // 3) Presence user-turn (stimulates a response if Live is waiting for input)
      if (opts.forceRetry || attempt >= 1) {
        try {
          state.dataChannel.send(
            JSON.stringify({
              type: "conversation.item.create",
              item: {
                type: "message",
                role: "user",
                content: [
                  {
                    type: "input_text",
                    text:
                      "I've just walked into your office and turned on my microphone. " +
                      "Please welcome me as Professor Maxwell and help me get started.",
                  },
                ],
              },
            })
          );
          state.dataChannel.send(
            JSON.stringify({
              type: "response.create",
              response: {
                modalities: ["text", "audio"],
                instructions:
                  "You are Professor Maxwell. The traveler just entered your office. " +
                  "Speak first with a warm welcome. " + openerLine,
              },
            })
          );
        } catch (_rt) {}
      }

      state.hasSentInitialGreeting = true;
      state.greetingRequestedAt = Date.now();
      state.greetingAttempts = attempt;
      dbg("greet_sent", {
        attempt: attempt,
        forceRetry: Boolean(opts.forceRetry),
        liveSessionStarted: state.liveSessionStarted,
        opener: openerLine.slice(0, 100),
        path: "commentary+instructions+presence",
      });
      postToParent("greeting_requested", {
        single: single,
        retry: Boolean(opts.forceRetry),
        attempt: attempt,
        path: "office_presence",
      });
      if (!single) {
        try { scheduleDelayedFollowupIfNeeded(); } catch (_e) {}
      }
    } catch (_err) {
      state.hasSentInitialGreeting = false;
      try {
        postToParent("greeting_failed", { message: String((_err && _err.message) || _err || "send_failed") });
      } catch (_p) {}
    }
  }

  function scheduleGreetingUntilHeard() {
    var delays = [80, 350, 800, 1400, 2200, 3500, 5500];
    delays.forEach(function (ms, idx) {
      window.setTimeout(function () {
        try {
          if (state.greetingAudioHeard) return;
          if (!state.dataChannel || state.dataChannel.readyState !== "open") return;
          state.hasSentInitialGreeting = false;
          state.hasReceivedUserInput = false; // never wait on visitor for office welcome
          sendAutoGreetingIfNeeded({ forceRetry: true, allowAfterPresence: true });
          postToParent("greeting_retry", { reason: "schedule", attempt: idx + 1 });
        } catch (_e) {}
      }, ms);
    });
  }


  async function createEphemeralSession(config, launchSession) {
    const endpoint = resolveSessionEndpoint(config);
    const model = resolveModel(config);
    const voice = resolveVoice(config);
    const endpointCandidates = buildSessionEndpointCandidates(endpoint);
    const temperature = Number(config && config.temperature);
    const requestBody = {
      model: model,
      voice: voice,
      modalities: ["text", "audio"],
      instructions: buildInstructionText(config, launchSession),
      turn_detection: normalizeTurnDetection(config && config.turnDetection),
      input_audio_transcription: { model: "gpt-4o-mini-transcribe" },
    };
    if (Number.isFinite(temperature)) {
      requestBody.temperature = Math.max(0, Math.min(2, temperature));
    }
    let lastErrorMessage = "";
    for (let index = 0; index < endpointCandidates.length; index += 1) {
      const candidateEndpoint = endpointCandidates[index];
      try {
        const response = await fetch(candidateEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });
        const payload = await response.json().catch(function () { return {}; });
        if (response.ok) {
          return payload;
        }
        lastErrorMessage =
          coerceText(payload && payload.error && payload.error.message) ||
          `OpenAI session endpoint failed with status ${response.status}.`;
        // Continue to next candidate on static-host method failures (GH Pages 501)
        // and common gateway errors so production can fall through to workers.dev relay.
        if (
          response.status === 404 ||
          response.status === 405 ||
          response.status === 501 ||
          response.status === 502 ||
          response.status === 503 ||
          response.status === 0
        ) {
          continue;
        }
        // If more candidates remain, keep trying instead of hard-failing the whole chain.
        if (index < endpointCandidates.length - 1) {
          continue;
        }
        throw new Error(lastErrorMessage);
      } catch (error) {
        lastErrorMessage =
          coerceText(error && error.message) ||
          lastErrorMessage ||
          "Failed to create OpenAI realtime session.";
      }
    }
    throw new Error(lastErrorMessage || "Failed to create OpenAI realtime session.");
  }

  function resolveConnectionToken(config, sessionPayload) {
    const payload = sessionPayload && typeof sessionPayload === "object" ? sessionPayload : {};
    const fromSession =
      coerceText(
        payload.client_secret &&
          typeof payload.client_secret === "object"
          ? payload.client_secret.value
          : payload.client_secret
      ) ||
      coerceText(payload.ephemeral_key);
    if (fromSession) return fromSession;

    const auth = config && config.auth && typeof config.auth === "object" ? config.auth : {};
    const fromConfig = coerceText(
      auth.value ||
      auth.accessToken ||
      auth.apiKey
    );
    if (fromConfig) return fromConfig;
    return "";
  }


  async function startRealtimeSession() {
    if (state.connecting || state.connected) return;
    if (!state.config || typeof state.config !== "object") return;
    if (!window.RTCPeerConnection) {
      postError("WebRTC is not available in this browser.");
      return;
    }

    state.connecting = true;
    state.hasSentInitialGreeting = false;
    state.greetingAudioHeard = false;
    state.greetingAttempts = 0;
    state.liveSessionStarted = false;
    state.hasSentDelayedFollowup = false;
    state.hasReceivedUserInput = false;
    state.assistantSpeaking = false;
    state.listeningForUser = false;
    state.assistantSpeechStartedAt = 0;
    state.remoteAudioPlaying = false;
    try { clearDelayedFollowupTimer(); } catch (_e) {}
    try { clearAssistantActivityTimer(); } catch (_e) {}
    try { syncVoiceActivity(); } catch (_e) {}
    setStatus("Connecting Clerk voice session…", false);
    setOrbActive(true);

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      state.mediaStream = mediaStream;

      const peerConnection = new RTCPeerConnection();
      state.peerConnection = peerConnection;

      const remoteAudio = document.createElement("audio");
      remoteAudio.id = "mxRemoteAudio";
      remoteAudio.autoplay = true;
      remoteAudio.playsInline = true;
      remoteAudio.setAttribute("playsinline", "");
      remoteAudio.setAttribute("webkit-playsinline", "");
      remoteAudio.muted = false;
      remoteAudio.volume = 1;
      // Safari: element must be in the document to reliably play WebRTC audio
      try {
        remoteAudio.style.cssText =
          "position:fixed;left:-2px;top:-2px;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1;";
        document.body.appendChild(remoteAudio);
      } catch (_ra) {}
      state.remoteAudio = remoteAudio;
      remoteAudio.addEventListener("playing", function () {
        state.remoteAudioPlaying = true;
        state.greetingAudioHeard = true;
        markAssistantActivity(2200);
        postToParent("audio_output", { type: "remote_audio_playing" });
        dbg("remote_playing", { paused: remoteAudio.paused, muted: remoteAudio.muted });
      });
      remoteAudio.addEventListener("pause", function () {
        state.remoteAudioPlaying = false;
        markAssistantActivity(800);
      });
      remoteAudio.addEventListener("ended", function () {
        state.remoteAudioPlaying = false;
        markAssistantActivity(800);
      });

      peerConnection.ontrack = function (event) {
        const stream =
          event.streams && event.streams[0]
            ? event.streams[0]
            : new MediaStream([event.track]);
        remoteAudio.srcObject = stream;
        ensureRemoteAudioPlaying();
        // Retry play a few times — iframe autoplay can lag the user gesture
        [50, 200, 500, 1000].forEach(function (ms) {
          window.setTimeout(ensureRemoteAudioPlaying, ms);
        });
        dbg("remote_track", {
          kind: event.track && event.track.kind,
          muted: event.track && event.track.muted,
          enabled: event.track && event.track.enabled,
        });
        postToParent("audio_output", { type: "remote_track" });
      };

      mediaStream.getTracks().forEach(function (track) {
        peerConnection.addTrack(track, mediaStream);
      });

      const dataChannel = peerConnection.createDataChannel("oai-events");
      state.dataChannel = dataChannel;
      dataChannel.addEventListener("open", function () {
        dbg("dc_open", { readyState: dataChannel.readyState });
        try { sendSessionUpdate(); } catch (_e) {}
        setStatus("Vesper Live channel open — waiting for session.started…", false);
        ensureRemoteAudioPlaying();
        // Do NOT greet yet — GPT-Live ignores commands before session.started
        // Fallback: if session.started never arrives, greet after 600ms anyway
        window.setTimeout(function () {
          try {
            if (state.liveSessionStarted || state.greetingAudioHeard) return;
            state.liveSessionStarted = true; // unblock
            dbg("session_started_fallback", { afterMs: 600 });
            postToParent("session_started", { channel: "open_fallback" });
            scheduleGreetingUntilHeard();
          } catch (_e) {}
        }, 600);
      });
      dataChannel.addEventListener("message", function (messageEvent) {
        let parsed = null;
        try {
          parsed = JSON.parse(messageEvent.data);
        } catch (_err) {
          dbg("dc_parse_fail", { raw: String(messageEvent && messageEvent.data).slice(0, 120) });
          return;
        }
        handleRealtimeEvent(parsed);
      });
      dataChannel.addEventListener("error", function (event) {
        postError(event && event.error ? event.error : "Live data channel error.");
      });

      const offer = await peerConnection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: false,
      });
      await peerConnection.setLocalDescription(offer);

      await new Promise(function (resolve) {
        let settled = false;
        const finish = function () {
          if (settled) return;
          settled = true;
          resolve();
        };
        if (peerConnection.iceGatheringState === "complete") {
          finish();
          return;
        }
        peerConnection.addEventListener("icecandidate", function (event) {
          if (!event.candidate) finish();
        });
        peerConnection.addEventListener("icegatheringstatechange", function () {
          if (peerConnection.iceGatheringState === "complete") finish();
        });
        // Prefer speed: start Live once we have enough ICE, don't wait full 6s
        setTimeout(finish, 2500);
      });
      await new Promise(function (r) { setTimeout(r, 80); });

      const offerSdp =
        (peerConnection.localDescription && peerConnection.localDescription.sdp) || "";
      if (!coerceText(offerSdp) || offerSdp.length < 200 || offerSdp.indexOf("m=audio") < 0) {
        throw new Error(
          "WebRTC SDP offer incomplete (len=" + offerSdp.length + "). Allow microphone and retry."
        );
      }

      const liveEndpoint =
        coerceText(state.config.openai_live_session_endpoint) ||
        coerceText(state.config.live_session_endpoint) ||
        (typeof DEFAULT_LIVE_SESSION_ENDPOINT !== "undefined"
          ? DEFAULT_LIVE_SESSION_ENDPOINT
          : "/api/openai/live/session");
      const instructions = buildInstructionText(state.config, state.launchSession);
      const model = resolveModel(state.config) || "gpt-live-1";
      const voice = resolveVoice(state.config) || "vesper";
      // Same-origin relative /api/... fails with HTTP 501 under plain http.server (e.g. :8001).
      // Try 8600 candidates so voice works even if the page was opened on another local port.
      const liveEndpointCandidates = buildSessionEndpointCandidates(liveEndpoint);
      const mintProfile =
        coerceText(state.config.mint_profile) ||
        coerceText(state.config.session_profile) ||
        coerceText(state.config.profile) ||
        (coerceText(state.config.character_id).indexOf("clerk") >= 0 ||
        coerceText(state.config.source).indexOf("maxwell") >= 0 ||
        coerceText(state.config.active_work_domain)
          ? "professor-maxwell"
          : "");
      const liveBody = JSON.stringify({
        sdp: offerSdp,
        model: model,
        voice: voice,
        instructions: instructions,
        profile: mintProfile || undefined,
        mint_profile: mintProfile || undefined,
        character_id: coerceText(state.config.character_id) || undefined,
        character_name: coerceText(state.config.character_name) || undefined,
        source: coerceText(state.config.source) || undefined,
        active_work_domain: coerceText(state.config.active_work_domain) || undefined,
      });
      let liveResponse = null;
      let liveText = "";
      let livePayload = null;
      let lastLiveError = null;
      for (let i = 0; i < liveEndpointCandidates.length; i += 1) {
        const endpointCandidate = liveEndpointCandidates[i];
        try {
          const response = await fetch(endpointCandidate, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: liveBody,
          });
          const responseText = await response.text();
          let parsed = null;
          try {
            parsed = JSON.parse(responseText);
          } catch (_e) {
            parsed = null;
          }
          const raw = coerceText(responseText);
          const looksLikeStaticServer =
            response.status === 501 ||
            /Unsupported method|Error code:\s*501|do not support this operation/i.test(raw) ||
            (response.status >= 400 && raw.indexOf("<html") >= 0 && !parsed);
          if (looksLikeStaticServer) {
            lastLiveError = {
              status: response.status,
              text: raw,
              endpoint: endpointCandidate,
              static: true,
            };
            continue;
          }
          liveResponse = response;
          liveText = responseText;
          livePayload = parsed;
          break;
        } catch (fetchErr) {
          lastLiveError = {
            status: 0,
            text: coerceText(fetchErr && fetchErr.message) || "fetch failed",
            endpoint: endpointCandidate,
            static: false,
          };
        }
      }
      if (!liveResponse) {
        const hint =
          "Voice session could not start (HTTP 501). Public pages must use the Live relay endpoint; local dev needs openai_realtime_server.py on :8600.";
        if (lastLiveError && lastLiveError.static) {
          throw new Error(hint);
        }
        throw new Error(
          hint +
            (lastLiveError && lastLiveError.text
              ? " Last attempt: " + lastLiveError.text
              : "")
        );
      }
      if (!liveResponse.ok) {
        let msg =
          (livePayload && livePayload.error && (livePayload.error.message || livePayload.error)) ||
          "";
        const raw = coerceText(liveText);
        // python -m http.server returns HTML 501 for POST — wrong process.
        if (!msg && /Unsupported method|Error code: 501|do not support this operation/i.test(raw)) {
          msg =
            "Voice session could not start (HTTP 501). Public pages must use the Live relay endpoint; local dev needs openai_realtime_server.py on :8600.";
        } else if (!msg && raw && raw.indexOf("<html") >= 0) {
          msg =
            "Live session endpoint returned HTML instead of JSON (HTTP " +
            liveResponse.status +
            "). Start openai_realtime_server.py on port 8600.";
        } else if (!msg) {
          msg = raw || ("Live session create failed (" + liveResponse.status + ").");
        }
        throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
      }
      const answerSdp =
        (livePayload && livePayload.transport && livePayload.transport.sdp) ||
        (livePayload && livePayload.sdp) ||
        "";
      if (!coerceText(answerSdp)) {
        throw new Error("Live session response missing SDP answer.");
      }
      await peerConnection.setRemoteDescription({ type: "answer", sdp: answerSdp });
      state.connected = true;
      state.connecting = false;
      state.listeningForUser = true;
      setOrbActive(true);
      setStatus("Vesper Live connected.", false);
      ensureRemoteAudioPlaying();
      dbg("live_sdp_answer", {
        session_id:
          livePayload && livePayload.session && livePayload.session.id
            ? livePayload.session.id
            : "",
        sdp_len: String(answerSdp).length,
        dc: state.dataChannel ? state.dataChannel.readyState : "none",
        model: model,
        voice: voice,
      });
      postToParent("session_started", {
        session_id:
          livePayload && livePayload.session && livePayload.session.id
            ? livePayload.session.id
            : "",
      });
      // If datachannel already open, start greeting cadence now
      try {
        if (state.dataChannel && state.dataChannel.readyState === "open") {
          scheduleGreetingUntilHeard();
        }
      } catch (_sg) {}
      emitExpandedFrame();
    } catch (err) {
      state.connecting = false;
      state.connected = false;
      postError(err);
      try { closeRealtimeSession(); } catch (_e) {}
    }
  }

  function closeRealtimeSession() {
    if (state.dataChannel) {
      try {
        state.dataChannel.close();
      } catch (_err) {}
      state.dataChannel = null;
    }
    if (state.peerConnection) {
      try {
        state.peerConnection.close();
      } catch (_err) {}
      state.peerConnection = null;
    }
    if (state.mediaStream) {
      state.mediaStream.getTracks().forEach(function (track) {
        try {
          track.stop();
        } catch (_err) {}
      });
      state.mediaStream = null;
    }
    if (state.remoteAudio && state.remoteAudio.srcObject) {
      try {
        const tracks = state.remoteAudio.srcObject.getTracks();
        tracks.forEach(function (track) { track.stop(); });
      } catch (_err) {}
      state.remoteAudio.srcObject = null;
    }
    state.connected = false;
    state.connecting = false;
    state.assistantSpeaking = false;
    state.assistantSpeechStartedAt = 0;
    state.remoteAudioPlaying = false;
    state.activeResponseAudio.clear();
    state.transcriptBuffers.clear();
    state.outputTextBuffers.clear();
    state.hasSentInitialGreeting = false;
    state.greetingAudioHeard = false;
    state.greetingAttempts = 0;
    state.liveSessionStarted = false;
    state.hasSentDelayedFollowup = false;
    state.hasReceivedUserInput = false;
    state.listeningForUser = false;
    clearDelayedFollowupTimer();
    clearAssistantActivityTimer();
    setOrbActive(false);
    syncVoiceActivity();
    setStatus("Session closed.", false);
    emitCollapsedFrame();
  }

  function postTranscript(role, text) {
    const normalizedText = coerceText(text);
    if (!normalizedText) return;
    postToParent("transcript_message", { role: role, text: normalizedText });
  }

  function handleRealtimeEvent(event) {
    if (!event || typeof event !== "object") return;
    const type = coerceText(event.type);
    if (!type) return;
    dbg("dc_event", {
      type: type,
      keys: Object.keys(event).slice(0, 12),
      message: coerceText(event.message) || coerceText(event.error && event.error.message),
      content_preview: coerceText(event.content || event.delta || event.transcript).slice(0, 80),
    });

    // GPT-Live session bootstrap
    if (type === "session.started" || type === "session_started") {
      state.liveSessionStarted = true;
      state.connected = true;
      state.connecting = false;
      ensureRemoteAudioPlaying();
      setStatus("Live session started — Clerk greeting…", false);
      postToParent("session_started", {
        session_id: (event.session && event.session.id) || "",
        live: true,
      });
      scheduleGreetingUntilHeard();
      return;
    }
    if (type === "session.commentary.appended" || type === "session.instructions.appended") {
      // Server accepted the Live command — unlock audio; do NOT stop retries yet
      ensureRemoteAudioPlaying();
      setStatus("Greeting command accepted…", false);
      postToParent("greeting_accepted", { type: type });
      return;
    }
    if (
      type === "session.output_transcript.delta" ||
      type === "session.output_transcript.done" ||
      type === "session.output_audio.delta" ||
      type === "session.output_audio.done" ||
      type === "session.audio_start" ||
      type === "session.audio_end"
    ) {
      // Live is actually producing assistant speech/text
      state.greetingAudioHeard = true;
      ensureRemoteAudioPlaying();
      markAssistantActivity(type.indexOf("end") >= 0 || type.indexOf("done") >= 0 ? 800 : 2200);
      postToParent("audio_output", { type: type });
      if (type === "session.output_transcript.delta" || type === "session.output_transcript.done") {
        const t = coerceText(event.delta || event.transcript || event.text);
        if (t) postTranscript("assistant", t);
      }
      return;
    }

    if (type === "error") {
      const nestedError = event.error && typeof event.error === "object" ? event.error : {};
      const message =
        coerceText(event.message) ||
        coerceText(nestedError.message) ||
        coerceText(nestedError.type) ||
        "OpenAI realtime error event received.";
      // Benign cancel noise must not surface as a traveler-facing Voice error
      // (especially the pre-hello response.cancel race).
      if (isBenignRealtimeError(message)) {
        setStatus(message, false);
        return;
      }
      postError(message);
      return;
    }

    if (type === "conversation.item.input_audio_transcription.completed") {
      state.hasReceivedUserInput = true;
      clearDelayedFollowupTimer();
      state.listeningForUser = state.connected;
      syncVoiceActivity();
      maybeCancelAssistantForTranscript(event.transcript);
      postTranscript("user", event.transcript);
      return;
    }

    if (type === "response.audio.delta") {
      const responseId = coerceText(event.response_id || event.item_id || "assistant");
      if (!state.activeResponseAudio.has(responseId)) {
        state.activeResponseAudio.add(responseId);
        state.assistantSpeechStartedAt = Date.now();
        state.greetingAudioHeard = true;
        ensureRemoteAudioPlaying();
        postToParent("audio_output", { type: type, response_id: responseId });
      }
      markAssistantActivity(1700);
      return;
    }

    if (type === "response.audio.done" || type === "response.done") {
      const doneResponseId = coerceText(event.response_id || event.item_id);
      if (doneResponseId) {
        state.activeResponseAudio.delete(doneResponseId);
      } else if (type === "response.done") {
        state.activeResponseAudio.clear();
      }
      if (state.activeResponseAudio.size > 0 || state.remoteAudioPlaying) {
        markAssistantActivity(1400);
      } else {
        state.assistantSpeechStartedAt = 0;
        markAssistantActivity(ASSISTANT_ACTIVITY_RELEASE_MS);
        if (state.scriptedSpeakActive) {
          state.scriptedSpeakActive = false;
          postToParent("audio_end", { reason: "response_done" });
          postToParent("scripted_speak_done", { reason: "response_done" });
        }
      }
      return;
    }

    if (type === "response.audio_transcript.delta") {
      const key = coerceText(event.response_id || event.item_id || "assistant");
      const current = state.transcriptBuffers.get(key) || "";
      state.transcriptBuffers.set(key, `${current}${event.delta || ""}`);
      markAssistantActivity(1300);
      return;
    }

    if (type === "response.audio_transcript.done") {
      const key = coerceText(event.response_id || event.item_id || "assistant");
      const fromEvent = coerceText(event.transcript);
      const buffered = coerceText(state.transcriptBuffers.get(key));
      postTranscript("assistant", fromEvent || buffered);
      state.transcriptBuffers.delete(key);
      return;
    }

    if (type === "response.output_text.delta") {
      const key = coerceText(event.response_id || event.item_id || "assistant-text");
      const current = state.outputTextBuffers.get(key) || "";
      state.outputTextBuffers.set(key, `${current}${event.delta || ""}`);
      markAssistantActivity(1100);
      return;
    }

    if (type === "response.output_text.done") {
      const key = coerceText(event.response_id || event.item_id || "assistant-text");
      const fromEvent = coerceText(event.text);
      const buffered = coerceText(state.outputTextBuffers.get(key));
      postTranscript("assistant", fromEvent || buffered);
      state.outputTextBuffers.delete(key);
      return;
    }

    if (type === "input_audio_buffer.speech_started") {
      if (state.sessionPaused) return;
      // Before the professor has greeted, treat early VAD as noise — do not block SPEAK FIRST.
      if (state.greetingAudioHeard || state.hasSentInitialGreeting) {
        state.hasReceivedUserInput = true;
      }
      clearDelayedFollowupTimer();
      state.listeningForUser = state.connected;
      syncVoiceActivity();
      postToParent("user_speech_started", {});
      return;
    }

    if (type === "input_audio_buffer.speech_stopped") {
      if (state.sessionPaused) return;
      state.listeningForUser = state.connected;
      syncVoiceActivity();
      // If notebooks were loaded post-connect, pin them into this answer turn
      try {
        var lib = coerceText(state.knowledgeLibraryText);
        if (
          lib &&
          state.dataChannel &&
          state.dataChannel.readyState === "open" &&
          !state.assistantSpeaking
        ) {
          var pin = lib.length > 3200 ? lib.slice(-3200) : lib;
          state.dataChannel.send(
            JSON.stringify({
              type: "session.instructions.append",
              event_id: "mx_nb_pin_" + String(Date.now()),
              delegation_id: null,
              content:
                "ANSWER USING NOTEBOOK CONTEXT when relevant (do not ignore):\n" +
                pin +
                "\nPrefer notebook facts over generic guesses. If missing, say so briefly.",
            })
          );
        }
      } catch (_pin) {}
      // Parent shows patience cue while model forms a hard answer
      postToParent("user_speech_stopped", {});
      postToParent("professor_thinking", { reason: "speech_stopped" });
      return;
    }
  }

  function isLiveApi(config) {
    const cfg = config && typeof config === "object" ? config : state.config || {};
    if (cfg.openai_live_api === false) return false;
    const model = coerceText(cfg.openai_realtime_model || cfg.model || "");
    if (String(model).indexOf("gpt-live") >= 0) return true;
    if (coerceText(cfg.openai_live_session_endpoint) || coerceText(cfg.live_session_endpoint)) return true;
    // Default Clerk eWebmaster path uses Live.
    return true;
  }

  function sendSessionUpdate() {
    if (!state.dataChannel || state.dataChannel.readyState !== "open") return;
    // Live: session already configured server-side with Vesper + instructions.
    if (isLiveApi(state.config)) return;
    const config = state.config && typeof state.config === "object" ? state.config : {};
    const launchSession = state.launchSession && typeof state.launchSession === "object" ? state.launchSession : {};
    try {
      state.dataChannel.send(
        JSON.stringify({
          type: "session.update",
          session: {
            voice: resolveVoice(config),
            instructions: buildInstructionText(config, launchSession),
          },
        })
      );
    } catch (_err) {}
  }


  function applyConfig(payload) {
    state.config = payload && typeof payload === "object" ? Object.assign({}, payload) : {};
    syncContactVisualMode(state.config, state.launchSession);
    applyCenterVisual(state.config, state.launchSession);
  }

  function applyLaunchSession(payload) {
    state.launchSession = payload && typeof payload === "object" ? payload : null;
    syncContactVisualMode(state.config, state.launchSession);
    applyCenterVisual(state.config, state.launchSession);
    if (state.connected) {
      sendSessionUpdate();
      // Do not re-greet on launch after connect — prevents second overlapping voice
      if (!state.hasSentInitialGreeting) sendAutoGreetingIfNeeded();
    }
  }

  function setSessionPaused(paused) {
    state.sessionPaused = !!paused;
    try {
      if (state.mediaStream) {
        state.mediaStream.getAudioTracks().forEach(function (track) {
          track.enabled = !state.sessionPaused;
        });
      }
    } catch (_mic) {}
    // Mute inbound WebRTC audio so speech actually stops while session is held
    try {
      if (state.peerConnection) {
        state.peerConnection.getReceivers().forEach(function (recv) {
          try {
            if (recv && recv.track) recv.track.enabled = !state.sessionPaused;
          } catch (_rt) {}
        });
        state.peerConnection.getSenders().forEach(function (snd) {
          try {
            if (snd && snd.track && snd.track.kind === "audio") {
              snd.track.enabled = !state.sessionPaused;
            }
          } catch (_st) {}
        });
      }
    } catch (_pc) {}
    try {
      if (state.remoteAudio) {
        if (state.sessionPaused) {
          state.remoteAudio.muted = true;
          state.remoteAudio.volume = 0;
          try {
            state.remoteAudio.pause();
          } catch (_p) {}
        } else {
          state.remoteAudio.muted = false;
          if (state.remoteAudio.volume === 0) state.remoteAudio.volume = 1;
          ensureRemoteAudioPlaying();
        }
      }
    } catch (_aud) {}
    if (state.sessionPaused) {
      try {
        interruptAssistantSoft({ silent: true });
      } catch (_i) {}
      try {
        if (state.dataChannel && state.dataChannel.readyState === "open") {
          state.dataChannel.send(JSON.stringify({ type: "input_audio_buffer.clear" }));
        }
      } catch (_clr) {}
      state.listeningForUser = false;
      state.assistantSpeaking = false;
      state.remoteAudioPlaying = false;
      clearAssistantActivityTimer();
      setOrbActive(false);
      syncVoiceActivity();
      setStatus("Paused — session held", false);
      postToParent("session_paused", { paused: true });
    } else {
      state.listeningForUser = state.connected;
      syncVoiceActivity();
      setStatus("Listening…", false);
      postToParent("session_paused", { paused: false });
    }
  }

  function interruptAssistantSoft(opts) {
    opts = opts && typeof opts === "object" ? opts : {};
    // Cancel current assistant response without tearing down the WebRTC session.
    if (!state.dataChannel || state.dataChannel.readyState !== "open") return false;
    try {
      state.dataChannel.send(JSON.stringify({ type: "response.cancel" }));
    } catch (_err) {}
    try {
      state.activeResponseAudio.clear();
      state.assistantSpeaking = false;
      state.assistantSpeechStartedAt = 0;
      state.remoteAudioPlaying = false;
      state.scriptedSpeakActive = false;
      clearAssistantActivityTimer();
      setOrbActive(false);
      syncVoiceActivity();
      // silent: used when preempting for the next scripted line (do not resolve parent waiters)
      if (!opts.silent) {
        postToParent("audio_end", { reason: "interrupt" });
        postToParent("scripted_speak_done", { reason: "interrupt" });
      } else {
        postToParent("assistant_interrupted", { reason: "preempt" });
      }
    } catch (_e2) {}
    return true;
  }

  function speakScriptedLine(payload) {
    const p = payload && typeof payload === "object" ? payload : {};
    const text = coerceText(p.text || p.line || p.instructions);
    if (!text) {
      postToParent("scripted_speak_done", { reason: "empty" });
      return false;
    }
    if (!state.dataChannel || state.dataChannel.readyState !== "open") {
      // Ensure session is up, then parent can retry
      try { if (!state.connected) startRealtimeSession(); } catch (_e) {}
      postToParent("scripted_speak_done", { reason: "not_connected", retry: true });
      return false;
    }
    if (p.cancel_current !== false) {
      try { interruptAssistantSoft({ silent: true }); } catch (_e) {}
    }
    // Mark so delayed follow-ups do not talk over the tour
    try {
      state.hasReceivedUserInput = true;
      clearDelayedFollowupTimer();
    } catch (_e2) {}
    const exact = p.exact !== false;
    const instructions = exact
      ? (
          "GUIDED TOUR LINE — speak now as Clerk Maxwell / Professor Maxwell. " +
          "Say the following content in your natural voice; stay faithful to the meaning and keep it concise. " +
          "Do not add a long preamble, menu of options, or questions unless the line itself ends with a question. " +
          "After finishing this line, stop and listen. Line: " + text
        )
      : text;
    try {
      // Cancel anything in flight, then ONE short speak request.
      try {
        state.dataChannel.send(JSON.stringify({ type: "response.cancel" }));
      } catch (_rc) {}
      const exactLine =
        "HOST SCRIPT LINE — speak these words only in character as Clerk Maxwell, then STOP and wait. " +
        "Do not look anything up. Do not add preamble. Do not offer a menu. WORDS: " +
        text;
      state.dataChannel.send(
        JSON.stringify({
          type: "response.create",
          response: {
            modalities: ["text", "audio"],
            instructions: exactLine,
          },
        })
      );
      // Live nudge: instructions append as backup for gpt-live paths
      try {
        if (isLiveApi(state.config)) {
          state.dataChannel.send(
            JSON.stringify({
              type: "session.instructions.append",
              event_id: "mx_tour_line_" + String(Date.now()),
              delegation_id: null,
              content: "Speak first now. " + exactLine,
            })
          );
        }
      } catch (_ap) {}
      state.scriptedSpeakActive = true;
      markAssistantActivity(2000);
      postToParent("scripted_speak_start", { text: text.slice(0, 160) });
      return true;
    } catch (_err) {
      postToParent("scripted_speak_done", { reason: "send_failed" });
      return false;
    }
  }


  function handleUserTypedText(payload) {
    const p = payload && typeof payload === "object" ? payload : {};
    const text = coerceText(p.text || p.message || p.content || payload);
    if (!text) {
      postToParent("user_text_done", { ok: false, reason: "empty" });
      return false;
    }
    if (!state.dataChannel || state.dataChannel.readyState !== "open") {
      postToParent("user_text_done", { ok: false, reason: "not_connected" });
      postError("Voice session is not connected yet — press Start and wait for Clerk, then Send.");
      return false;
    }
    const isPresence = /\[SYSTEM PRESENCE\]|walked into your office|microphone is on|just entered/i.test(text);
    try {
      // Presence cues must NOT cancel the greeting path or mark user as having spoken first
      if (!isPresence) {
        try { interruptAssistantSoft(); } catch (_i) {}
        state.hasReceivedUserInput = true;
      }
      state.dataChannel.send(
        JSON.stringify({
          type: "conversation.item.create",
          item: {
            type: "message",
            role: "user",
            content: [{ type: "input_text", text: text }],
          },
        })
      );
      // Live + Realtime: also push commentary so presence always yields speech
      if (isPresence) {
        try {
          state.dataChannel.send(
            JSON.stringify({
              type: "session.commentary.append",
              event_id: "mx_presence_" + String(Date.now()),
              delegation_id: null,
              content:
                "Traveler is present with mic on. Speak first now as Professor Maxwell. " +
                resolveGreetingLine(),
            })
          );
          state.dataChannel.send(
            JSON.stringify({
              type: "session.instructions.append",
              event_id: "mx_presence_inst_" + String(Date.now()),
              delegation_id: null,
              content: "SPEAK NOW — office welcome: " + resolveGreetingLine(),
            })
          );
        } catch (_lv) {}
        try {
          sendAutoGreetingIfNeeded({ forceRetry: true, allowAfterPresence: true });
        } catch (_g) {}
      }
      state.dataChannel.send(
        JSON.stringify({
          type: "response.create",
          response: {
            modalities: ["text", "audio"],
            instructions: isPresence
              ? ("Professor Maxwell office welcome now: " + resolveGreetingLine())
              : undefined,
          },
        })
      );
      markAssistantActivity(1500);
      postToParent("user_text_accepted", { text: text.slice(0, 200), presence: isPresence });
      if (!isPresence) {
        setStatus("You → Clerk: " + text.slice(0, 80) + (text.length > 80 ? "…" : ""), false);
      } else {
        setStatus("Office presence sent — Professor should greet now…", false);
      }
      return true;
    } catch (_err) {
      postToParent("user_text_done", { ok: false, reason: "send_failed" });
      postError("Could not send typed message to Clerk.");
      return false;
    }
  }

  function onParentMessage(event) {
    const data = event && event.data && typeof event.data === "object" ? event.data : null;
    if (!data || !data.type) return;
    switch (data.type) {
      case "maxwellian_session_launch":
        applyLaunchSession(data.payload);
        break;
      case "update_config":
        applyConfig(data.payload);
        // One professor only: never a second WebRTC. Config owns the sole start.
        if (state.connected) {
          try { sendSessionUpdate(); } catch (_e) {}
          try { sendAutoGreetingIfNeeded(); } catch (_e2) {}
        } else if (state.connecting) {
          // Config arrived while first start is in flight — do not start again.
          // Greeting will fire once from the in-flight start when channel opens.
        } else {
          startRealtimeSession();
        }
        break;
      case "expand_widget_from_client":
        emitExpandedFrame();
        // CRITICAL: do NOT start WebRTC from expand — that raced update_config and
        // spawned a second "dumb" Clerk (generic board) beside the primary professor.
        try {
          var ecfg = state.config || {};
          if (ecfg.single_session === true || ecfg.openai_disable_delayed_followup === true) break;
          if (/estream|maxwellian|audio-only/i.test(String(ecfg.source || ""))) break;
        } catch (_es) {}
        if (!state.connected && !state.connecting) startRealtimeSession();
        break;
      case "send_window_size":
        break;
      case "scripted_speak":
      case "maxwellian_scripted_speak":
      case "clerk_speak_line":
        speakScriptedLine(data.payload || data);
        break;
      case "user_text":
      case "send_user_text":
      case "typed_message":
      case "maxwellian_user_text":
        handleUserTypedText(data.payload || data);
        break;
      case "force_greeting":
      case "maxwellian_force_greeting":
        try {
          // Until first greeting audio is heard, NEVER wait for the visitor.
          // Ambient VAD noise used to set hasReceivedUserInput and kill the welcome.
          if (state.greetingAudioHeard) break;
          if (state.remoteAudioPlaying || state.activeResponseAudio.size > 0) break;
          ensureRemoteAudioPlaying();
          state.hasSentInitialGreeting = false;
          // Clear false "user already spoke" from mic noise so SPEAK FIRST can fire.
          state.hasReceivedUserInput = false;
          state.liveSessionStarted = true;
          if (state.connected) {
            sendAutoGreetingIfNeeded({ forceRetry: true, allowAfterPresence: true });
          } else if (!state.connecting) {
            startRealtimeSession();
          }
        } catch (_fg) {}
        break;
      case "unlock_audio":
      case "resume_audio":
        if (!state.sessionPaused) ensureRemoteAudioPlaying();
        break;
      case "append_knowledge":
      case "maxwellian_append_knowledge":
      case "session_instructions_append":
        try {
          var ak = data.payload && typeof data.payload === "object" ? data.payload : data;
          var content = coerceText(ak.content || ak.text || ak.instructions || "");
          var label = coerceText(ak.label) || "notebook";
          if (!content) {
            postToParent("knowledge_append_done", { ok: false, reason: "empty" });
            break;
          }
          if (!state.dataChannel || state.dataChannel.readyState !== "open") {
            postToParent("knowledge_append_done", { ok: false, reason: "dc_not_open" });
            break;
          }
          state.liveSessionStarted = true;
          // Keep each volume compact for Live turn-taking
          var maxAppend = 3800;
          var clipped = content.length > maxAppend ? content.slice(0, maxAppend) : content;

          // Persist in renderer so every later answer can pull it
          try {
            if (!Array.isArray(state.knowledgeLibrary)) state.knowledgeLibrary = [];
            state.knowledgeLibrary.push({ label: label, text: clipped, at: Date.now() });
            // Keep a rolling combined library (cap total ~7.5k so answers stay fast)
            var combined = state.knowledgeLibrary
              .map(function (k) {
                return "### " + k.label + "\n" + k.text;
              })
              .join("\n\n");
            if (combined.length > 7500) combined = combined.slice(combined.length - 7500);
            state.knowledgeLibraryText = combined;
          } catch (_store) {}

          var akId = "mx_know_" + String(Date.now());

          // A) instructions.append — soft cue (may be ephemeral on Live)
          try {
            state.dataChannel.send(
              JSON.stringify({
                type: "session.instructions.append",
                event_id: akId + "_inst",
                delegation_id: null,
                content:
                  "NOTEBOOK LOADED (" +
                  label +
                  "). You MUST use this material for later answers when relevant. " +
                  "Do not read it aloud now. Knowledge follows:\n\n" +
                  clipped,
              })
            );
          } catch (_i) {}

          // B) Durable path for Live: park notebook in conversation history as a user context item
          //    (session.update is a no-op on Live; history is what the model actually sees next turn)
          try {
            state.dataChannel.send(
              JSON.stringify({
                type: "conversation.item.create",
                item: {
                  type: "message",
                  role: "user",
                  content: [
                    {
                      type: "input_text",
                      text:
                        "[NOTEBOOK INJECTION — " +
                        label +
                        " — DO NOT READ ALOUD]\n" +
                        "Professor Maxwell internal reference loaded. Use as authority for Unity answers.\n\n" +
                        clipped,
                    },
                  ],
                },
              })
            );
          } catch (_c) {}

          // C) Spoken ack — visitor handed him a notebook volume
          try {
            if (!state.assistantSpeaking && state.activeResponseAudio.size === 0) {
              var volWord = "my notebooks";
              try {
                if (ak.volume === 1 || ak.volume === 2 || ak.volume === "1" || ak.volume === "2") {
                  volWord = "Volume " + String(ak.volume) + " of my notebooks";
                } else if (ak.volume_label) {
                  volWord = String(ak.volume_label) + " of my notebooks";
                }
                var lm = String(label || "").match(/v(?:ol(?:ume)?)?\s*_?(\d)/i) || String(label || "").match(/(\d)/);
                if (lm && lm[1]) volWord = "Volume " + lm[1] + " of my notebooks";
                else if (/v2|volume\s*2|cognition/i.test(String(label || ""))) volWord = "Volume 2 of my notebooks";
                else if (/v1|volume\s*1|essential|deep_memory|notebook/i.test(String(label || ""))) volWord = "Volume 1 of my notebooks";
              } catch (_vw) {}
              state.dataChannel.send(
                JSON.stringify({
                  type: "response.create",
                  response: {
                    modalities: ["text", "audio"],
                    instructions:
                      "SPEAK NOW in one short warm sentence only. " +
                      "Thank the traveler for handing you " + volWord + ". " +
                      "Example tone: Thanks for handing me " + volWord + " — I'm ready when you are. " +
                      "Do not summarize the notebook. Do not read notebook contents. Then stop and listen.",
                  },
                })
              );
            }
          } catch (_resp) {}

          try {
            if (state.sessionPaused) setSessionPaused(false);
          } catch (_sp) {}
          try {
            ensureRemoteAudioPlaying();
          } catch (_au) {}

          dbg("knowledge_append", {
            label: label,
            chars: clipped.length,
            libraryChars: (state.knowledgeLibraryText || "").length,
            path: "instructions+conversation.item",
          });
          postToParent("knowledge_append_done", {
            ok: true,
            label: label,
            chars: clipped.length,
            library_chars: (state.knowledgeLibraryText || "").length,
          });
          setStatus("Notebook loaded (" + clipped.length + " chars) — ready", false);
        } catch (_ak) {
          postToParent("knowledge_append_done", {
            ok: false,
            reason: String((_ak && _ak.message) || _ak || "append_failed"),
          });
        }
        break;
case "pause_session":
        setSessionPaused(true);
        break;
      case "resume_session":
        setSessionPaused(false);
        break;
      case "interrupt_assistant":
      case "response_cancel":
        // Ignore soft cancels before any greeting audio — they cause empty-cancel errors
        // and make the traveler think voice died while Clerk is actually listening.
        try {
          if (!state.hasSentInitialGreeting && !state.assistantSpeaking && state.activeResponseAudio.size === 0) {
            break;
          }
        } catch (_ig) {}
        interruptAssistantSoft();
        break;
      case "cancel":
        state.sessionPaused = false;
        try { state.knowledgeLibrary = []; state.knowledgeLibraryText = ""; } catch (_kl) {}
        closeRealtimeSession();
        break;
      default:
        break;
    }
  }

  window.addEventListener("message", onParentMessage);
  try {
    window.__MX_SET_SESSION_PAUSED = setSessionPaused;
    window.__MX_INTERRUPT_ASSISTANT = interruptAssistantSoft;
  } catch (_exp) {}
  setStatus("Waiting for session config…", false);
  syncVoiceActivity();
  emitCollapsedFrame();
  syncContactVisualMode(state.config, state.launchSession);
  applyCenterVisual(state.config, state.launchSession);
  postToParent("widget_iframe_is_ready");
})();
