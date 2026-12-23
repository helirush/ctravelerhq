(function () {
  const CATALOG_URL = "/unity-traveler-card-v1/data/catalog/unity_audio_catalog.v1.json";
  const POS_KEY = "tcard.unity.audio.pos.v1";

  function $(id) {
    return document.getElementById(id);
  }

  function fmt(t) {
    if (!isFinite(t) || t < 0) return "0:00";
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function loadPos() {
    try {
      return JSON.parse(localStorage.getItem(POS_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function savePos(id, t) {
    const all = loadPos();
    all[id] = t;
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(all));
    } catch (_) {}
  }

  function openPanel(name) {
    document.querySelectorAll(".p2-panel").forEach(function (p) {
      p.hidden = true;
    });
    // Always clear prior Speak session before showing traveler tools
    try { if (typeof window.__tcardSpeakReset === "function") window.__tcardSpeakReset(); } catch (e) {}
    const el = $("panel-" + name);
    if (el) el.hidden = false;
    if (name === "speak") {
      try { if (typeof window.__tcardSpeakReset === "function") window.__tcardSpeakReset(); } catch (e2) {}
    }
  }

  function closePanels() {
    document.querySelectorAll(".p2-panel").forEach(function (p) {
      p.hidden = true;
    });
    try { if (typeof window.__tcardSpeakReset === "function") window.__tcardSpeakReset(); } catch (e) {}
  }

  async function bootPhase2() {
    const listenBtn = $("listenUnityBtn");
    const speakBtn = $("speakClerkBtn");
    if (!listenBtn && !speakBtn) return;

    const audio = $("unityAudio");
    const topicList = $("audioTopicList");
    const playBtn = $("audioPlayBtn");
    const seek = $("audioSeek");
    const timeEl = $("audioTime");
    const titleEl = $("audioNowTitle");
    const statusEl = $("audioStatus");

    let catalog = { topics: [] };
    let current = null;

    try {
      const res = await fetch(CATALOG_URL, { cache: "no-store" });
      if (res.ok) catalog = await res.json();
    } catch (_) {
      if (statusEl) statusEl.textContent = "Catalog unavailable";
    }

    function setStatus(msg) {
      if (statusEl) statusEl.textContent = msg || "";
    }

    function renderTopics() {
      if (!topicList) return;
      topicList.innerHTML = "";
      (catalog.topics || []).forEach(function (topic) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "p2-topic" + (topic.available ? "" : " is-unavailable");
        btn.textContent = topic.title + (topic.available ? "" : " · unavailable");
        btn.disabled = !topic.available;
        btn.title = topic.available
          ? topic.description || topic.title
          : "No approved recording in catalog yet";
        if (topic.available) {
          btn.addEventListener("click", function () {
            selectTopic(topic);
          });
        }
        topicList.appendChild(btn);
      });
    }

    function selectTopic(topic) {
      if (!audio || !topic || !topic.available || !topic.audio_uri) {
        setStatus("Topic not available");
        return;
      }
      // single source only
      audio.pause();
      current = topic;
      if (titleEl) titleEl.textContent = topic.title;
      audio.src = topic.audio_uri;
      const pos = loadPos()[topic.id];
      const onMeta = function () {
        audio.removeEventListener("loadedmetadata", onMeta);
        if (seek) {
          seek.max = String(audio.duration || 0);
          seek.value = "0";
        }
        if (pos && pos > 0 && pos < (audio.duration || 0) - 0.5) {
          audio.currentTime = pos;
          setStatus("Resumed near " + fmt(pos));
        } else {
          setStatus("Ready · " + fmt(audio.duration || topic.duration_sec || 0));
        }
        updateTime();
      };
      audio.addEventListener("loadedmetadata", onMeta);
      audio.load();
      if (playBtn) playBtn.textContent = "Play";
    }

    function updateTime() {
      if (!audio) return;
      const cur = audio.currentTime || 0;
      const dur = audio.duration || (current && current.duration_sec) || 0;
      if (timeEl) timeEl.textContent = fmt(cur) + " / " + fmt(dur);
      if (seek && isFinite(dur) && dur > 0) {
        seek.max = String(dur);
        if (!seek._dragging) seek.value = String(cur);
      }
      if (current && !audio.paused) savePos(current.id, cur);
    }

    if (playBtn && audio) {
      playBtn.addEventListener("click", function () {
        if (!current) {
          setStatus("Select an available topic");
          return;
        }
        if (audio.paused) {
          audio.play().then(function () {
            playBtn.textContent = "Pause";
            setStatus("Playing");
          }).catch(function () {
            setStatus("Playback blocked — tap Play again");
          });
        } else {
          audio.pause();
          playBtn.textContent = "Play";
          if (current) savePos(current.id, audio.currentTime || 0);
          setStatus("Paused at " + fmt(audio.currentTime || 0));
        }
      });
    }

    if (seek && audio) {
      seek.addEventListener("pointerdown", function () {
        seek._dragging = true;
      });
      seek.addEventListener("pointerup", function () {
        seek._dragging = false;
      });
      seek.addEventListener("input", function () {
        if (!current) return;
        const v = Number(seek.value || 0);
        audio.currentTime = v;
        updateTime();
        savePos(current.id, v);
      });
      audio.addEventListener("timeupdate", updateTime);
      audio.addEventListener("ended", function () {
        if (playBtn) playBtn.textContent = "Play";
        if (current) savePos(current.id, 0);
        setStatus("Ended");
      });
      audio.addEventListener("pause", function () {
        if (current) savePos(current.id, audio.currentTime || 0);
      });
    }

    renderTopics();

    if (listenBtn) {
      listenBtn.addEventListener("click", function () {
        // stop any prior audio when opening
        openPanel("listen");
        setStatus("Select a topic · one audio source at a time · no autoplay");
      });
    }

    if (speakBtn) {
      speakBtn.addEventListener("click", function () {
        if (audio && !audio.paused) {
          audio.pause();
          if (playBtn) playBtn.textContent = "Play";
          if (current) savePos(current.id, audio.currentTime || 0);
        }
        openPanel("speak");
      });
    }

    document.querySelectorAll("[data-close-panel]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (audio && !audio.paused) {
          audio.pause();
          if (playBtn) playBtn.textContent = "Play";
          if (current) savePos(current.id, audio.currentTime || 0);
        }
        closePanels();
      });
    });

    // Speak shell — non-live only
    const micBtn = $("clerkMicBtn");
    const clerkState = $("clerkState");
    if (micBtn) {
      micBtn.addEventListener("click", function () {
        if (clerkState) {
          clerkState.textContent =
            "Live voice not activated on tCard (P2-G0). Public Clerk requires isolated transport + Founder approval. Shell only — no microphone session started.";
        }
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootPhase2);
  } else {
    bootPhase2();
  }
})();
