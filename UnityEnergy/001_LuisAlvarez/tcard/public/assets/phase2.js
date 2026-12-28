(function () {
  function $(id) {
    return document.getElementById(id);
  }

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) return "—";
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function openPanel(name) {
    var speak = $("panel-speak");
    // Leaving Discuss with Clerk → pause (keep alive), do not tear down
    if (speak && !speak.hidden && name !== "speak") {
      try {
        if (typeof window.__tcardSpeakPause === "function") window.__tcardSpeakPause();
      } catch (ePauseLeave) {}
    }
    document.querySelectorAll(".p2-panel").forEach(function (p) {
      p.hidden = true;
    });
    var el = $("panel-" + name);
    if (el) el.hidden = false;
    if (name === "speak") {
      try {
        if (typeof window.__tcardSpeakOnOpen === "function") window.__tcardSpeakOnOpen();
      } catch (e2) {}
    }
    if (name === "listen") {
      try {
        if (window.__meetUnity && window.__meetUnity.closeDrawers) window.__meetUnity.closeDrawers();
        else if (window.__meetUnity && window.__meetUnity.showIndex) window.__meetUnity.showIndex();
      } catch (e3) {}
    }
  }

  function closePanels() {
    var speak = $("panel-speak");
    if (speak && !speak.hidden) {
      try {
        if (typeof window.__tcardSpeakPause === "function") window.__tcardSpeakPause();
      } catch (ePause) {}
    }
    try {
      if (window.__meetUnity && typeof window.__meetUnity.closeDrawers === "function") {
        window.__meetUnity.closeDrawers();
      }
    } catch (eDraw) {}
    document.querySelectorAll(".p2-panel").forEach(function (p) {
      p.hidden = true;
    });
    var audio = $("unityAudio");
    if (audio && !audio.paused) audio.pause();
    var cog = $("muCogAudio");
    if (cog && !cog.paused) {
      try { cog.pause(); } catch (eCog) {}
    }
  }

  function bootMeetUnity() {
    var FALLBACK_CHAPTERS = [
      {id:"ch01",collection:"unity-story",order:1,title:"Welcome to Unity Energy",subtitle:"Who we are",audio:"/unity-traveler-card-v1/public/assets/audio/unity-ch01-welcome-1798110474.mp3",duration_sec:49.8},
      {id:"ch02",collection:"unity-story",order:2,title:"Meet Our Founder",subtitle:"The human behind the work",audio:"/unity-traveler-card-v1/public/assets/audio/unity-ch02-meet-founder-1798141439.mp3",duration_sec:62.2},
      {id:"ch03",collection:"unity-story",order:3,title:"Beyond the Meter",subtitle:"Why the meter is not the whole story",audio:"/unity-traveler-card-v1/public/assets/audio/unity-ch03-beyond-meter-1798110644.mp3",duration_sec:55.2},
      {id:"ch04",collection:"unity-story",order:4,title:"The Industrial Energy Challenge",subtitle:"Hidden stress inside complex electrical systems",audio:"/unity-traveler-card-v1/public/assets/audio/unity-ch04-industrial-challenge-1798110745.mp3",duration_sec:60.8},
      {id:"ch05",collection:"unity-story",order:5,title:"The Discovery",subtitle:"From a 2001 observation to Unity’s foundation",audio:"/unity-traveler-card-v1/public/assets/audio/unity-ch05-the-discovery-1798110874.mp3",duration_sec:58.1},
      {id:"ch05tech",collection:"unity-story",order:6,title:"Understanding Our Technology",subtitle:"Measurement, eSTREAM, and engineering intelligence",audio:"/unity-traveler-card-v1/public/assets/audio/unity-ch05tech-measurement-1798110938.mp3",duration_sec:59.9},
      {id:"ch06",collection:"unity-story",order:7,title:"Electrical Energy Field Tuning",subtitle:"Multiparameter tuning under real load",audio:"/unity-traveler-card-v1/public/assets/audio/unity-ch06-field-tuning-1798110987.mp3",duration_sec:59.4},
      {id:"ch07",collection:"unity-story",order:8,title:"Inside Cognition Hall",subtitle:"Where humans and intelligence compound understanding",audio:"/unity-traveler-card-v1/public/assets/audio/unity-ch07-cognition-hall-1798111156.mp3",duration_sec:58.8},
      {id:"ch08",collection:"unity-story",order:9,title:"The Human–Agentic Partnership",subtitle:"Traveler and Cognition Partner together",audio:"/unity-traveler-card-v1/public/assets/audio/unity-ch08-human-agentic-1798111201.mp3",duration_sec:58.9},
      {id:"ch09",collection:"unity-story",order:10,title:"Working with Unity",subtitle:"Engineering the future of industrial energy",audio:"/unity-traveler-card-v1/public/assets/audio/unity-ch09-working-with-unity-1798111267.mp3",duration_sec:57.9},
      {id:"uc01",collection:"understanding-cognition",order:1,local_order:1,title:"Beyond the Assistant",subtitle:"From Q&A to continuous partnership",audio:"/unity-traveler-card-v1/public/assets/audio/uc/uc01-beyond-the-assistant-1798111310.mp3",duration_sec:58.2},
      {id:"uc02",collection:"understanding-cognition",order:2,local_order:2,title:"Understanding That Compounds",subtitle:"Preserve reasoning · reenter without reconstruction",audio:"/unity-traveler-card-v1/public/assets/audio/uc/uc02-understanding-compounds-1798111356.mp3",duration_sec:52.9},
      {id:"uc03",collection:"understanding-cognition",order:3,local_order:3,title:"The Human–Agentic Enterprise",subtitle:"Travelers, partners, and shared investigation",audio:"/unity-traveler-card-v1/public/assets/audio/uc/uc03-human-agentic-enterprise-1798111401.mp3",duration_sec:56.5}
    ];

    var allChapters = FALLBACK_CHAPTERS.slice();

    function chapterDisplayNum(ch) {
      if (ch.local_order != null) return String(ch.local_order).padStart(2, "0");
      return String(ch.order || 0).padStart(2, "0");
    }

    function pauseAllLaneAudio(exceptEl) {
      document.querySelectorAll("#unityAudio, #muCogAudio").forEach(function (a) {
        try {
          if (exceptEl && a === exceptEl) return;
          if (!a.paused) a.pause();
        } catch (e) {}
      });
    }

    function openDiscussFromStudy() {
      pauseAllLaneAudio();
      openPanel("speak");
    }

    /** One self-contained chapter lane (Study or Cognition) */
    function createChapterLane(cfg) {
      var list = $(cfg.listId);
      var audio = $(cfg.audioId);
      var playBtn = $(cfg.playId);
      var seek = $(cfg.seekId);
      var elapsed = $(cfg.elapsedId);
      var durationEl = $(cfg.durationId);
      var status = $(cfg.statusId);
      var indexView = $(cfg.indexId);
      var chapterView = $(cfg.chapterId);
      var missing = $(cfg.missingId);
      var lead = $(cfg.leadId);
      var chapters = [];
      var idx = 0;
      var posKey = cfg.posKey;
      var collectionId = cfg.collectionId;
      var kickerPrefix = cfg.kickerPrefix || "";

      function setStatus(msg) {
        if (status) status.textContent = msg || "";
      }

      function filterChapters() {
        chapters = allChapters
          .filter(function (c) {
            return c.collection === collectionId;
          })
          .slice()
          .sort(function (a, b) {
            return (a.order || 0) - (b.order || 0);
          });
      }

      function sheetRoot() {
        if (!chapterView) return null;
        return chapterView.closest(".mu-drawer-sheet") || chapterView.closest(".mu-drawer-host");
      }
      function setChapterMode(on) {
        var sheet = sheetRoot();
        if (sheet) sheet.classList.toggle("is-chapter-open", !!on);
        if (indexView) {
          indexView.hidden = !!on;
          indexView.setAttribute("aria-hidden", on ? "true" : "false");
        }
        if (chapterView) {
          chapterView.hidden = !on;
          chapterView.setAttribute("aria-hidden", on ? "false" : "true");
        }
      }

      function showIndex() {
        setChapterMode(false);
        if (audio && !audio.paused) {
          audio.pause();
          if (playBtn) playBtn.textContent = "Play";
        }
      }

      function showChapter(i) {
        if (!chapters.length) return;
        idx = Math.max(0, Math.min(chapters.length - 1, i));
        var ch = chapters[idx];
        setChapterMode(true);
        var k = $(cfg.kickerId);
        var t = $(cfg.titleId);
        var s = $(cfg.subId);
        if (k) k.textContent = kickerPrefix + "Chapter " + chapterDisplayNum(ch);
        if (t) t.textContent = ch.title || "";
        if (s) s.textContent = ch.subtitle || "";
        var prev = $(cfg.prevId);
        var next = $(cfg.nextId);
        if (prev) prev.disabled = idx <= 0;
        if (next) next.disabled = idx >= chapters.length - 1;

        if (audio) {
          audio.pause();
          audio.removeAttribute("src");
          audio.load();
        }
        if (playBtn) {
          playBtn.disabled = !ch.audio;
          playBtn.textContent = "Play";
          playBtn.setAttribute("aria-pressed", "false");
        }
        var stopB = cfg.stopId ? $(cfg.stopId) : null;
        if (stopB) stopB.disabled = !ch.audio;
        if (seek) {
          seek.value = "0";
          seek.max = "0";
          seek.disabled = !ch.audio;
        }
        if (elapsed) elapsed.textContent = "0:00";
        if (durationEl) durationEl.textContent = ch.duration_sec ? fmt(ch.duration_sec) : "—";
        if (missing) missing.hidden = !!ch.audio;

        if (ch.audio && audio) {
          audio.src = ch.audio;
          audio.load();
          try {
            var store = JSON.parse(localStorage.getItem(posKey) || "{}");
            var pos = store[ch.id];
            if (pos && pos > 0) {
              audio.addEventListener(
                "loadedmetadata",
                function once() {
                  audio.removeEventListener("loadedmetadata", once);
                  if (pos < (audio.duration || 0) - 0.5) audio.currentTime = pos;
                }
              );
            }
          } catch (e) {}
        }
      }

      function savePos() {
        if (!audio || !chapters[idx]) return;
        try {
          var store = JSON.parse(localStorage.getItem(posKey) || "{}");
          store[chapters[idx].id] = audio.currentTime || 0;
          localStorage.setItem(posKey, JSON.stringify(store));
        } catch (e) {}
      }

      function renderIndex() {
        list = $(cfg.listId) || list;
        if (!list) {
          setStatus("Chapter list missing — hard refresh");
          return;
        }
        filterChapters();
        list.innerHTML = "";
        chapters.forEach(function (ch, i) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "mu-ch-btn" + (ch.audio ? " is-available" : " is-unavailable");
          btn.setAttribute("role", "listitem");
          btn.dataset.chapterId = ch.id || "";
          btn.innerHTML =
            '<span class="mu-ch-num">' +
            chapterDisplayNum(ch) +
            '</span><span class="mu-ch-text"><strong>' +
            (ch.title || "") +
            "</strong><span>" +
            (ch.subtitle || "") +
            (ch.audio && ch.duration_sec ? " · " + fmt(ch.duration_sec) : "") +
            '</span></span><span class="mu-ch-flag">' +
            (ch.audio ? "Listen" : "Soon") +
            "</span>";
          btn.addEventListener("click", function () {
            showChapter(i);
          });
          list.appendChild(btn);
        });
        var nReady = chapters.filter(function (c) {
          return c.audio;
        }).length;
        if (lead) {
          if (nReady >= chapters.length && chapters.length) {
            lead.textContent =
              chapters.length + " audio chapters · " + (cfg.leadLabel || "Listen with Unity");
          } else {
            lead.textContent =
              chapters.length +
              " chapters · " +
              (cfg.leadLabel || "") +
              " · missing audio marked Soon";
          }
        }
        setStatus("");
      }

      function syncPlayLabel() {
        if (!playBtn || !audio) return;
        if (!audio.paused) {
          playBtn.textContent = "Pause";
          playBtn.setAttribute("aria-pressed", "true");
        } else if ((audio.currentTime || 0) > 0.35 && isFinite(audio.duration) && audio.currentTime < audio.duration - 0.25) {
          playBtn.textContent = "Resume";
          playBtn.setAttribute("aria-pressed", "false");
        } else {
          playBtn.textContent = "Play";
          playBtn.setAttribute("aria-pressed", "false");
        }
      }

      function stopPlayback() {
        if (!audio) return;
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch (e) {}
        if (seek) seek.value = "0";
        if (elapsed) elapsed.textContent = "0:00";
        savePos();
        syncPlayLabel();
      }

      if (playBtn && audio) {
        playBtn.addEventListener("click", function () {
          if (!chapters[idx] || !chapters[idx].audio) return;
          // pause the other lane only — never re-trigger this lane
          pauseAllLaneAudio(audio);
          if (audio.paused) {
            audio.play()
              .then(function () {
                syncPlayLabel();
              })
              .catch(function () {
                setStatus("Playback blocked — tap Play again");
                syncPlayLabel();
              });
          } else {
            audio.pause();
            savePos();
            syncPlayLabel();
          }
        });
        audio.addEventListener("timeupdate", function () {
          if (elapsed) elapsed.textContent = fmt(audio.currentTime || 0);
          if (seek && isFinite(audio.duration)) {
            seek.max = String(audio.duration);
            seek.value = String(audio.currentTime || 0);
          }
          if (!audio.paused) syncPlayLabel();
        });
        audio.addEventListener("loadedmetadata", function () {
          if (durationEl) durationEl.textContent = fmt(audio.duration || 0);
          if (seek) seek.max = String(audio.duration || 0);
          syncPlayLabel();
        });
        audio.addEventListener("play", syncPlayLabel);
        audio.addEventListener("playing", syncPlayLabel);
        audio.addEventListener("ended", function () {
          savePos();
          syncPlayLabel();
        });
        audio.addEventListener("pause", function () {
          savePos();
          syncPlayLabel();
        });
      }
      var stopBtn = cfg.stopId ? $(cfg.stopId) : null;
      if (stopBtn) {
        stopBtn.addEventListener("click", function () {
          if (!chapters[idx] || !chapters[idx].audio) return;
          stopPlayback();
        });
      }
      if (seek && audio) {
        seek.addEventListener("input", function () {
          var v = parseFloat(seek.value || "0");
          if (isFinite(v)) audio.currentTime = v;
        });
      }
      $(cfg.backId) && $(cfg.backId).addEventListener("click", showIndex);
      $(cfg.prevId) &&
        $(cfg.prevId).addEventListener("click", function () {
          if (idx > 0) showChapter(idx - 1);
        });
      $(cfg.nextId) &&
        $(cfg.nextId).addEventListener("click", function () {
          if (idx < chapters.length - 1) showChapter(idx + 1);
        });
      (cfg.discussIds || []).forEach(function (id) {
        var b = $(id);
        if (b) b.addEventListener("click", openDiscussFromStudy);
      });

      return {
        renderIndex: renderIndex,
        showIndex: showIndex,
        showChapter: showChapter,
        pause: function () {
          if (audio && !audio.paused) {
            audio.pause();
            savePos();
            syncPlayLabel();
          }
        },
        stop: stopPlayback,
      };
    }

    var studyLane = createChapterLane({
      collectionId: "unity-story",
      listId: "muChapterList",
      audioId: "unityAudio",
      playId: "audioPlayBtn",
      stopId: "audioStopBtn",
      seekId: "audioSeek",
      elapsedId: "audioElapsed",
      durationId: "audioDuration",
      statusId: "audioStatus",
      indexId: "muIndex",
      chapterId: "muChapter",
      missingId: "muMissing",
      leadId: "muLead",
      kickerId: "muChKicker",
      titleId: "muChTitle",
      subId: "muChSub",
      prevId: "muPrev",
      nextId: "muNext",
      backId: "muBackIndex",
      posKey: "cte.unity.story.pos.v1",
      kickerPrefix: "Listen · ",
      leadLabel: "Listen with Unity",
      discussIds: ["muDiscussClerkBtn", "muDiscussClerkBtnChapter"],
    });

    var cognitionLane = createChapterLane({
      collectionId: "understanding-cognition",
      listId: "muCogChapterList",
      audioId: "muCogAudio",
      playId: "muCogPlayBtn",
      stopId: "muCogStopBtn",
      seekId: "muCogSeek",
      elapsedId: "muCogElapsed",
      durationId: "muCogDuration",
      statusId: "muCogStatus",
      indexId: "muCogIndex",
      chapterId: "muCogChapter",
      missingId: "muCogMissing",
      leadId: "muCogLead",
      kickerId: "muCogChKicker",
      titleId: "muCogChTitle",
      subId: "muCogChSub",
      prevId: "muCogPrev",
      nextId: "muCogNext",
      backId: "muCogBackIndex",
      posKey: "cte.unity.cognition.pos.v1",
      kickerPrefix: "Understanding Cognition · ",
      leadLabel: "Understanding Cognition",
      discussIds: ["muCogDiscussClerkBtn", "muCogDiscussClerkBtnChapter"],
    });

    fetch("/unity-traveler-card-v1/data/catalog/unity_audio_catalog.v1.json", { cache: "no-store" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        if (data && Array.isArray(data.chapters) && data.chapters.length) {
          allChapters = data.chapters.map(function (ch) {
            var c = Object.assign({}, ch);
            if (!c.collection) {
              c.collection = String(c.id || "").indexOf("uc") === 0 ? "understanding-cognition" : "unity-story";
            }
            // Cognition panel uses local order 1..3
            if (c.collection === "understanding-cognition" && c.local_order != null) {
              c.order = c.local_order;
            } else if (c.collection === "understanding-cognition" && c.order >= 10) {
              c.order = c.order - 9;
              c.local_order = c.order;
            }
            return c;
          });
        } else if (data && Array.isArray(data.topics)) {
          allChapters = data.topics.map(function (t, i) {
            var coll = t.id && String(t.id).indexOf("uc") === 0 ? "understanding-cognition" : "unity-story";
            return {
              id: t.id,
              order: t.order || i + 1,
              title: t.title,
              subtitle: "",
              audio: t.available === false ? null : t.src,
              duration_sec: t.duration_sec,
              collection: coll,
            };
          });
        }
        if (!allChapters.length) allChapters = FALLBACK_CHAPTERS.slice();
        studyLane.renderIndex();
        studyLane.showIndex();
        cognitionLane.renderIndex();
        cognitionLane.showIndex();
      })
      .catch(function () {
        allChapters = FALLBACK_CHAPTERS.slice();
        studyLane.renderIndex();
        studyLane.showIndex();
        cognitionLane.renderIndex();
        cognitionLane.showIndex();
      });

    // Home drawers
    var panel = $("panel-listen");
    var home = $("muHome");
    var studyHost = $("muStudyHost");
    var cognitionHost = $("muCognitionHost");
    var examplesHost = $("muExamplesHost");
    var opportunitiesHost = $("muOpportunitiesHost");
    var investorHost = $("muInvestorHost");
    var studyBtn = $("muStudyBtn");
    var cognitionBtn = $("muCognitionBtn");
    var examplesBtn = $("muExamplesBtn");
    var opportunitiesBtn = $("muOpportunitiesBtn");
    var investorBtn = $("muInvestorBtn");
    var studyClose = $("muStudyClose");
    var cognitionClose = $("muCognitionClose");
    var examplesClose = $("muExamplesClose");
    var opportunitiesClose = $("muOpportunitiesClose");
    var investorClose = $("muInvestorClose");

    function setUrHomeChrome(visible) {
      var chrome = panel ? panel.querySelector(".ur-home-chrome") : document.querySelector("#panel-listen .ur-home-chrome");
      if (chrome) {
        chrome.hidden = !visible;
        chrome.setAttribute("aria-hidden", visible ? "false" : "true");
        /* display:grid !important on .ur-home-chrome beats [hidden] — must force */
        if (visible) {
          chrome.style.removeProperty("display");
          chrome.style.removeProperty("visibility");
          chrome.style.removeProperty("pointer-events");
          chrome.style.removeProperty("z-index");
        } else {
          chrome.style.setProperty("display", "none", "important");
          chrome.style.setProperty("visibility", "hidden", "important");
          chrome.style.setProperty("pointer-events", "none", "important");
          chrome.style.setProperty("z-index", "0", "important");
        }
      }
      var foot = panel ? panel.querySelector(":scope > .ue-panel-foot") : null;
      if (!foot && panel) {
        var kids = panel.children;
        for (var i = 0; i < kids.length; i++) {
          if (kids[i].classList && kids[i].classList.contains("ue-panel-foot")) {
            foot = kids[i];
            break;
          }
        }
      }
      if (foot) {
        foot.hidden = !visible;
        if (visible) {
          foot.style.removeProperty("display");
          foot.style.removeProperty("visibility");
        } else {
          foot.style.setProperty("display", "none", "important");
          foot.style.setProperty("visibility", "hidden", "important");
        }
      }
    }

    function bindDrawerCloses() {
      [
        "muStudyClose",
        "muCognitionClose",
        "muExamplesClose",
        "muOpportunitiesClose",
        "muInvestorClose",
        "muExViewerClose",
      ].forEach(function (id) {
        var b = $(id);
        if (!b || b.getAttribute("data-drawer-close-bound") === "1") return;
        b.setAttribute("data-drawer-close-bound", "1");
        b.addEventListener(
          "click",
          function (e) {
            try {
              e.preventDefault();
              e.stopPropagation();
            } catch (e0) {}
            if (id === "muExViewerClose") {
              try {
                if (window.__meetUnity && window.__meetUnity.closeDrawers) {
                  /* closeDrawers already closes viewer first when wrapped */
                }
              } catch (e1) {}
            }
            closeDrawers();
          },
          true
        );
      });
    }

    function closeDrawers() {
      pauseAllLaneAudio();
      if (studyHost) studyHost.hidden = true;
      if (cognitionHost) cognitionHost.hidden = true;
      if (examplesHost) examplesHost.hidden = true;
      if (opportunitiesHost) opportunitiesHost.hidden = true;
      if (investorHost) investorHost.hidden = true;
      if (home) home.hidden = false;
      setUrHomeChrome(true);
      if (panel) {
        panel.classList.remove("is-study-open");
        panel.classList.remove("is-cognition-open");
        panel.classList.remove("is-examples-open");
        panel.classList.remove("is-opportunities-open");
        panel.classList.remove("is-investor-open");
      }
      [studyBtn, cognitionBtn, examplesBtn, opportunitiesBtn, investorBtn].forEach(function (b) {
        if (!b) return;
        b.setAttribute("aria-expanded", "false");
        b.classList.remove("is-active");
      });
      studyLane.showIndex();
      cognitionLane.showIndex();
    }

    function openNamedDrawer(which) {
      closeDrawers();
      if (home) home.hidden = true;
      if (which === "study") {
        openStudy();
        return;
      }
      if (which === "cognition") {
        openCognition();
        return;
      }
      if (which === "examples") {
        openExamples();
        return;
      }
      var host = which === "opportunities" ? opportunitiesHost : investorHost;
      var btn = which === "opportunities" ? opportunitiesBtn : investorBtn;
      var cls = which === "opportunities" ? "is-opportunities-open" : "is-investor-open";
      setUrHomeChrome(false);
      if (host) host.hidden = false;
      if (panel) panel.classList.add(cls);
      if (btn) {
        btn.setAttribute("aria-expanded", "true");
        btn.classList.add("is-active");
      }
    }

    function openStudy() {
      pauseAllLaneAudio();
      if (cognitionHost) cognitionHost.hidden = true;
      if (examplesHost) examplesHost.hidden = true;
      if (opportunitiesHost) opportunitiesHost.hidden = true;
      if (investorHost) investorHost.hidden = true;
      [cognitionBtn, examplesBtn, opportunitiesBtn, investorBtn].forEach(function (b) {
        if (!b) return;
        b.setAttribute("aria-expanded", "false");
        b.classList.remove("is-active");
      });
      if (home) home.hidden = true;
      setUrHomeChrome(false);
      if (studyHost) studyHost.hidden = false;
      if (panel) {
        panel.classList.add("is-study-open");
        panel.classList.remove("is-cognition-open");
        panel.classList.remove("is-examples-open");
        panel.classList.remove("is-opportunities-open");
        panel.classList.remove("is-investor-open");
      }
      if (studyBtn) {
        studyBtn.setAttribute("aria-expanded", "true");
        studyBtn.classList.add("is-active");
      }
      studyLane.renderIndex();
      studyLane.showIndex();
    }

    function openCognition() {
      pauseAllLaneAudio();
      if (studyHost) studyHost.hidden = true;
      if (examplesHost) examplesHost.hidden = true;
      if (opportunitiesHost) opportunitiesHost.hidden = true;
      if (investorHost) investorHost.hidden = true;
      [studyBtn, examplesBtn, opportunitiesBtn, investorBtn].forEach(function (b) {
        if (!b) return;
        b.setAttribute("aria-expanded", "false");
        b.classList.remove("is-active");
      });
      if (home) home.hidden = true;
      setUrHomeChrome(false);
      if (cognitionHost) cognitionHost.hidden = false;
      if (panel) {
        panel.classList.add("is-cognition-open");
        panel.classList.remove("is-study-open");
        panel.classList.remove("is-examples-open");
        panel.classList.remove("is-opportunities-open");
        panel.classList.remove("is-investor-open");
      }
      if (cognitionBtn) {
        cognitionBtn.setAttribute("aria-expanded", "true");
        cognitionBtn.classList.add("is-active");
      }
      cognitionLane.renderIndex();
      cognitionLane.showIndex();
    }

    function openExamples() {
      pauseAllLaneAudio();
      if (studyHost) studyHost.hidden = true;
      if (cognitionHost) cognitionHost.hidden = true;
      if (opportunitiesHost) opportunitiesHost.hidden = true;
      if (investorHost) investorHost.hidden = true;
      [studyBtn, cognitionBtn, opportunitiesBtn, investorBtn].forEach(function (b) {
        if (!b) return;
        b.setAttribute("aria-expanded", "false");
        b.classList.remove("is-active");
      });
      if (home) home.hidden = true;
      setUrHomeChrome(false);
      if (examplesHost) examplesHost.hidden = false;
      if (panel) {
        panel.classList.add("is-examples-open");
        panel.classList.remove("is-study-open");
        panel.classList.remove("is-cognition-open");
        panel.classList.remove("is-opportunities-open");
        panel.classList.remove("is-investor-open");
      }
      if (examplesBtn) {
        examplesBtn.setAttribute("aria-expanded", "true");
        examplesBtn.classList.add("is-active");
      }
    }

    if (studyBtn)
      studyBtn.addEventListener("click", function () {
        if (studyHost && !studyHost.hidden) closeDrawers();
        else openStudy();
      });
    if (cognitionBtn)
      cognitionBtn.addEventListener("click", function () {
        if (cognitionHost && !cognitionHost.hidden) closeDrawers();
        else openCognition();
      });
    if (examplesBtn)
      examplesBtn.addEventListener("click", function () {
        if (examplesHost && !examplesHost.hidden) closeDrawers();
        else openExamples();
      });
    if (studyClose) studyClose.addEventListener("click", closeDrawers);
    if (cognitionClose) cognitionClose.addEventListener("click", closeDrawers);
    if (examplesClose) examplesClose.addEventListener("click", closeDrawers);
    if (opportunitiesClose) opportunitiesClose.addEventListener("click", closeDrawers);
    if (investorClose) investorClose.addEventListener("click", closeDrawers);
    if (opportunitiesBtn)
      opportunitiesBtn.addEventListener("click", function () {
        if (opportunitiesHost && !opportunitiesHost.hidden) closeDrawers();
        else openNamedDrawer("opportunities");
      });
    if (investorBtn)
      investorBtn.addEventListener("click", function () {
        if (investorHost && !investorHost.hidden) closeDrawers();
        else openNamedDrawer("investor");
      });

    closeDrawers();

    // Review Examples gallery + viewer
    (function bootExamplesGallery() {
      var list = $("muExamplesList");
      var status = $("muExamplesStatus");
      var viewer = $("muExViewer");
      var stage = $("muExViewerStage");
      var titleEl = $("muExViewerTitle");
      var noteEl = $("muExViewerNote");
      var closeBtn = $("muExViewerClose");
      var toggleWrap = $("muExToggle");
      var toggleA = $("muExToggleA");
      var toggleB = $("muExToggleB");
      var items = [];
      var active = null;
      var toggleSide = "a";

      var FALLBACK = [
        {id:"energy-field-behavior-1500",title:"1,500 kVA Energy Field Behavior",kind:"gif",src:"/unity-traveler-card-v1/public/assets/examples/12moComposite_1500kva_HAD_ScrantonRVAF_221214r1.gif",thumb:"/unity-traveler-card-v1/public/assets/examples/12moComposite_1500kva_HAD_ScrantonRVAF_221214r1.gif",note:"12-month composite · verified 1,500 kVA source evidence"},
        {id:"five-unit-showcase",title:"5-unit Showcase",kind:"video",src:"/unity-traveler-card-v1/public/assets/examples/5UnitShowcase_iPhone.mp4",thumb:"/unity-traveler-card-v1/public/assets/examples/2500tuned995.png",note:"iPhone-ready showcase video"},
        {id:"mpts-energy-field-tuner",title:"MPTS Energy Field Tuner",kind:"image",src:"/unity-traveler-card-v1/public/assets/examples/H240isoView.png",thumb:"/unity-traveler-card-v1/public/assets/examples/H240isoView.png",note:"Isometric MPTS energy field view"},
        {id:"tuned-untuned-fields",title:"Tuned and Untuned Energy Fields",kind:"toggle",src_a:"/unity-traveler-card-v1/public/assets/examples/2500untuned739.png",src_b:"/unity-traveler-card-v1/public/assets/examples/2500tuned995.png",label_a:"UnTuned Energy",label_b:"Tuned Energy",thumb:"/unity-traveler-card-v1/public/assets/examples/2500untuned739.png",note:"Toggle between untuned and tuned field displays"},
        {id:"ue-example-24h-energycloud-on-off",title:"24-Hour Energy Cloud · Unity ON/OFF",kind:"video",src:"/unity-traveler-card-v1/public/assets/examples/UE_24hour-EnergyCloud_UnityON-OFF.mp4",thumb:"/unity-traveler-card-v1/public/assets/examples/UE_24hour-EnergyCloud_UnityON-OFF_thumb.jpg",note:"24-hour Energy Cloud sequence · Unity ON vs OFF"}
      ];

      function setExStatus(m) { if (status) status.textContent = m || ""; }

      function stopStageMedia() {
        if (!stage) return;
        stage.querySelectorAll("video").forEach(function (v) {
          try { v.pause(); } catch (e) {}
        });
      }

      function closeViewer() {
        stopStageMedia();
        active = null;
        applyLandscapeStage(false);
        tryUnlockOrientation();
        if (viewer) viewer.hidden = true;
        if (list) list.hidden = false;
        if (toggleWrap) toggleWrap.hidden = true;
        if (stage) stage.innerHTML = "";
        if (examplesHost) examplesHost.classList.remove("is-viewer-open");
        if (panel) panel.classList.remove("is-ex-viewer-full");
      }

      /* No forced landscape/CSS rotate — phone orientation owns the view */
      function isLandscapeStudy() { return false; }
      function fitLandscapeMedia() {}
      function applyLandscapeStage() {
        if (!stage) return;
        stage.classList.remove("is-landscape-forced");
        if (viewer) viewer.classList.remove("is-landscape-study");
        if (examplesHost) examplesHost.classList.remove("is-landscape-study");
        if (panel) panel.classList.remove("is-landscape-study");
      }
      function tryLockLandscape() {}
      function tryUnlockOrientation() {}

      function paintToggle() {
        if (!active || active.kind !== "toggle" || !stage) return;
        var src = toggleSide === "b" ? active.src_b : active.src_a;
        var lab = toggleSide === "b" ? (active.label_b || "Tuned") : (active.label_a || "UnTuned");
        applyLandscapeStage();
        stage.innerHTML =
          '<div class="mu-ex-land-wrap"><img class="mu-ex-media" src="' + src + '" alt="' + lab + '" /></div>';
        if (toggleA) toggleA.classList.toggle("is-on", toggleSide === "a");
        if (toggleB) toggleB.classList.toggle("is-on", toggleSide === "b");
        if (noteEl) noteEl.textContent = lab + (active.note ? " · " + active.note : "");
      }

      function openViewer(item) {
        if (!item || !viewer || !stage) return;
        stopStageMedia();
        active = item;
        toggleSide = "a";
        if (list) list.hidden = true;
        viewer.hidden = false;
        if (examplesHost) examplesHost.classList.add("is-viewer-open");
        if (panel) panel.classList.add("is-ex-viewer-full");
        if (titleEl) titleEl.textContent = item.title || "Example";
        if (toggleWrap) toggleWrap.hidden = item.kind !== "toggle";
        if (toggleA && item.label_a) toggleA.textContent = item.label_a;
        if (toggleB && item.label_b) toggleB.textContent = item.label_b;

        applyLandscapeStage();

        if (item.kind === "video") {
          stage.innerHTML =
            '<video class="mu-ex-media" controls playsinline webkit-playsinline preload="metadata" src="' +
            item.src +
            '"></video>';
          if (noteEl) noteEl.textContent = item.note || "Video example";
        } else if (item.kind === "toggle") {
          paintToggle();
        } else {
          stage.innerHTML =
            '<div class="mu-ex-land-wrap"><img class="mu-ex-media" src="' +
            (item.src || item.thumb) +
            '" alt="' +
            (item.title || "") +
            '" /></div>';
          if (noteEl) noteEl.textContent = item.note || "";
        }
      }

      function renderThumbs() {
        if (!list) return;
        list.innerHTML = "";
        items.forEach(function (item) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "mu-thumb-card";
          btn.setAttribute("role", "listitem");
          var thumb = item.thumb || item.src || item.src_a || "";
          var kind = item.kind || "image";
          btn.innerHTML =
            '<span class="mu-thumb-frame">' +
            (kind === "video"
              ? '<span class="mu-thumb-play" aria-hidden="true">▶</span>'
              : "") +
            '<img src="' +
            thumb +
            '" alt="" loading="lazy" />' +
            "</span>" +
            '<span class="mu-thumb-copy"><strong>' +
            (item.title || "Example") +
            "</strong><em>" +
            (item.note || kind) +
            "</em></span>";
          btn.addEventListener("click", function () {
            openViewer(item);
          });
          list.appendChild(btn);
        });
        setExStatus(items.length + " studies · tap to open · Exit to return");
      }

      if (closeBtn) closeBtn.addEventListener("click", closeViewer);
      if (toggleA) toggleA.addEventListener("click", function () {
        toggleSide = "a";
        paintToggle();
      });
      if (toggleB) toggleB.addEventListener("click", function () {
        toggleSide = "b";
        paintToggle();
      });

      var _openExamples = openExamples;
      openExamples = function () {
        closeViewer();
        _openExamples();
      };
      var _closeDrawers = closeDrawers;
      closeDrawers = function () {
        closeViewer();
        _closeDrawers();
      };
      window.__meetUnity = window.__meetUnity || {};
      window.__meetUnity.closeDrawers = closeDrawers;
      window.__meetUnity.openExamples = openExamples;

      fetch("/unity-traveler-card-v1/data/catalog/unity_examples_catalog.v1.json", { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (data && Array.isArray(data.items) && data.items.length) items = data.items;
          else items = FALLBACK.slice();
          renderThumbs();
        })
        .catch(function () {
          items = FALLBACK.slice();
          renderThumbs();
          setExStatus("Offline example list · " + items.length + " studies");
        });
    })();

    window.__meetUnity = {
      showIndex: studyLane.showIndex,
      showChapter: studyLane.showChapter,
      closeDrawers: closeDrawers,
      openStudy: openStudy,
      openCognition: openCognition,
      openExamples: openExamples,
    };

  }

  function bootPhase2() {
    var listenBtn = $("listenUnityBtn");
    var speakBtn = $("speakClerkBtn");
    if (listenBtn) {
      listenBtn.addEventListener("click", function () {
        openPanel("listen");
      });
    }
    if (speakBtn) {
      speakBtn.addEventListener("click", function () {
        openPanel("speak");
      });
    }
    document.querySelectorAll("[data-close-panel]").forEach(function (btn) {
      btn.addEventListener("click", closePanels);
    });
    // Common Close on Unity Resources / Speak (must work even without data-close-panel)
    ["urCloseBtn", "clerkReturnBtn"].forEach(function (id) {
      var b = $(id);
      if (!b) return;
      b.addEventListener("click", function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        closePanels();
      });
    });
    bootMeetUnity();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootPhase2);
  } else {
    bootPhase2();
  }
})();
