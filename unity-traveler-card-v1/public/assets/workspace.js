
(function () {
  function $(id) {
    return document.getElementById(id);
  }

  function fitDeskToCard() {
    var root = document.getElementById("wsRoot");
    var card = document.getElementById("card");
    if (!root) return;
    if (root.hidden && !root.classList.contains("is-open")) return;
    // Force full cover of card interior (inside gold rim) — placeholder may be blank but shell fills
    var set = function (prop, val) { root.style.setProperty(prop, val, "important"); };
    set("position", "absolute");
    set("top", "10px");
    set("right", "10px");
    set("bottom", "10px");
    set("left", "10px");
    set("inset", "auto");
    set("width", "auto");
    set("height", "auto");
    set("max-width", "none");
    set("max-height", "none");
    set("min-width", "0");
    set("min-height", "0");
    set("margin", "0");
    set("transform", "scale(0.97)");
    set("transform-origin", "center center");
    set("box-sizing", "border-box");
    set("overflow", "hidden");
    set("border-radius", "14px");
    set("border", "1.5px solid #c7a24a");
    set("background", "#f3ead8");
    set("z-index", "80");
    set("display", "flex");
    set("flex-direction", "column");
    // If card metrics available, pin exact pixel box (beats aspect-ratio quirks)
    if (card) {
      var w = card.clientWidth;
      var h = card.clientHeight;
      if (w > 40 && h > 40) {
        set("width", (w - 20) + "px");
        set("height", (h - 20) + "px");
        set("right", "auto");
        set("bottom", "auto");
        set("left", "10px");
        set("top", "10px");
      }
    }
  }


  var CES_ACTIVITY_ID = "ces-2027";

  var state = {
    unlocked: false,
    screen: "home",
    cfg: null,
    activities: [],
    destinations: [],
    notes: [],
    guidance: [],
    archivedActivities: [],
    activeActivityId: CES_ACTIVITY_ID,
    activeDestId: null,
    saving: false,
    draftNote: null,
  };

  function storageKey() {
    var c = state.cfg || window.__tcardConfig || {};
    var w = c.workspace || {};
    return w.storage_key || "cte_desk_luis_v1";
  }

  function uid(prefix) {
    return (prefix || "id") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setStatus(msg) {
    var el = $("wsStatus");
    if (el) el.textContent = msg || "";
  }

  function setNoteStatus(msg) {
    var el = $("wsNoteStatus");
    if (el) el.textContent = msg || "";
  }

  function defaultActivities() {
    return [
      {
        id: CES_ACTIVITY_ID,
        title: "CES 2027",
        location: "Las Vegas",
        dates: "January 6–9, 2027",
        status: "active",
        configurable: true,
      },
    ];
  }

  function loadLocal() {
    try {
      var raw = localStorage.getItem(storageKey());
      if (!raw) return;
      var data = JSON.parse(raw);
      if (Array.isArray(data.activities)) state.activities = data.activities;
      if (Array.isArray(data.destinations)) state.destinations = data.destinations;
      if (Array.isArray(data.notes)) state.notes = data.notes;
      if (Array.isArray(data.guidance)) state.guidance = data.guidance;
      if (Array.isArray(data.archivedActivities)) state.archivedActivities = data.archivedActivities;
      if (data.draftNote) state.draftNote = data.draftNote;
    } catch (e) {}
  }

  function payload() {
    return {
      version: "desk-1.0",
      traveler_id: "luis",
      activities: state.activities,
      destinations: state.destinations,
      notes: state.notes,
      guidance: state.guidance,
      archivedActivities: state.archivedActivities,
      draftNote: state.draftNote,
      saved_at: new Date().toISOString(),
    };
  }

  /** Durable write: localStorage first, then optional server mirror. Confirm before UI success. */
  function durableWrite() {
    var body = payload();
    try {
      localStorage.setItem(storageKey(), JSON.stringify(body));
    } catch (e) {
      return Promise.reject(new Error("local_storage_failed"));
    }
    // Optional library/server mirror (static :8802 has no writer — failure is non-fatal if local ok)
    var mirrorUrl =
      (state.cfg && state.cfg.workspace && state.cfg.workspace.desk_write_url) ||
      "/unity-traveler-card-v1/api/desk-write";
    return fetch(mirrorUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    })
      .then(function (r) {
        if (r && r.ok) return { ok: true, where: "local+server" };
        return { ok: true, where: "local", server: "unavailable" };
      })
      .catch(function () {
        return { ok: true, where: "local", server: "unavailable" };
      });
  }

  function sessionOk() {
    try {
      var s = sessionStorage.getItem(storageKey() + "_session");
      if (!s) return false;
      var o = JSON.parse(s);
      return !!(o && o.exp && Date.now() < o.exp);
    } catch (e) {
      return false;
    }
  }

  function setSession(minutes) {
    var ms = (minutes || 60) * 60 * 1000;
    sessionStorage.setItem(
      storageKey() + "_session",
      JSON.stringify({ exp: Date.now() + ms, at: new Date().toISOString() })
    );
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(storageKey() + "_session");
    } catch (e) {}
    state.unlocked = false;
  }

  function notesForDest(destId) {
    return (state.notes || []).filter(function (n) {
      return n.destination_id === destId && n.activity_id === state.activeActivityId;
    });
  }

  function destById(id) {
    return (state.destinations || []).find(function (d) {
      return d.id === id;
    });
  }

  function updateHomeMeta() {
    var c = state.cfg || window.__tcardConfig || {};
    var w = c.workspace || {};
    var a = (state.activities || [])[0] || w.active_assignment || {};
    if ($("wsProfileName") && w.display_name) $("wsProfileName").textContent = w.display_name;
    if ($("wsProfileRole") && w.display_role) $("wsProfileRole").textContent = w.display_role;
    if ($("wsAgentName") && w.agentic_partner) $("wsAgentName").textContent = w.agentic_partner;
    if ($("wsAssignTitle") && a.title) $("wsAssignTitle").textContent = a.title;
    if ($("wsAssignMeta")) {
      var bits = [];
      if (a.location) bits.push(a.location);
      if (a.dates) bits.push(a.dates);
      if (bits.length) $("wsAssignMeta").textContent = bits.join(" · ");
    }
    var n = (state.destinations || []).filter(function (d) {
      return d.activity_id === CES_ACTIVITY_ID && !d.archived;
    }).length;
    var vc = $("wsDestCount");
    if (vc) vc.textContent = n ? n + " destinations" : "Destinations";
  }

  function showScreen(name) {
    state.screen = name;
    var map = {
      home: "wsHome",
      activity: "wsActivity",
      dest: "wsDest",
      note: "wsNoteForm",
      addDest: "wsAddDestForm",
      guidance: "wsGuidance",
    };
    Object.keys(map).forEach(function (k) {
      var el = $(map[k]);
      if (el) el.hidden = map[k] !== map[name];
    });
    var title = $("wsTitle");
    var sub = $("wsSub");
    if (name === "home") {
      if (title) title.textContent = "Traveler Desk";
      if (sub) sub.textContent = "Luis Alvarez · Santiago A.";
      updateHomeMeta();
    } else if (name === "activity") {
      if (title) title.textContent = "Current Activity";
      if (sub) sub.textContent = "CES 2027 destinations";
      renderDestList();
    } else if (name === "dest") {
      if (title) title.textContent = "Destination";
      renderDestDetail();
    } else if (name === "note") {
      if (title) title.textContent = "Conversation note";
      if (sub) sub.textContent = "Save writes durable desk record";
    } else if (name === "addDest") {
      if (title) title.textContent = "Unplanned destination";
    } else if (name === "guidance") {
      if (title) title.textContent = "Team Guidance";
      renderGuidance();
    }
  }

  function renderDestList() {
    var ul = $("wsDestList");
    if (!ul) return;
    ul.innerHTML = "";
    var list = (state.destinations || [])
      .filter(function (d) {
        return d.activity_id === state.activeActivityId && !d.archived;
      })
      .slice()
      .sort(function (a, b) {
        return (a.rank || 99) - (b.rank || 99);
      });
    if ($("wsActivityTitle")) $("wsActivityTitle").textContent = "CES 2027";
    if ($("wsActivityMeta")) $("wsActivityMeta").textContent = list.length + " destinations · private";
    list.forEach(function (d) {
      var count = notesForDest(d.id).length;
      var li = document.createElement("li");
      li.innerHTML =
        '<span class="ws-ico" aria-hidden="true">◇</span>' +
        "<div><strong>" +
        escapeHtml(d.name || "Company") +
        '</strong><div class="meta">' +
        (d.rank ? "#" + d.rank + " · " : "") +
        escapeHtml(d.booth || d.category || "") +
        (d.priority ? " · " + escapeHtml(d.priority) : "") +
        " · " +
        count +
        " note" +
        (count === 1 ? "" : "s") +
        "</div></div>";
      li.addEventListener("click", function () {
        state.activeDestId = d.id;
        showScreen("dest");
      });
      ul.appendChild(li);
    });
  }

  function renderDestDetail() {
    var d = destById(state.activeDestId);
    if (!d) return;
    if ($("wsDestName")) $("wsDestName").textContent = d.name || "Company";
    if ($("wsDestMeta")) {
      var bits = [];
      if (d.booth) bits.push(d.booth);
      if (d.hall) bits.push(d.hall);
      if (d.category) bits.push(d.category);
      if (d.source) bits.push(d.source);
      $("wsDestMeta").textContent = bits.join(" · ");
    }
    if ($("wsDestWhy")) $("wsDestWhy").textContent = d.why || d.instructions || d.notes || "";
    var notes = notesForDest(d.id).slice().sort(function (a, b) {
      return String(b.timestamp || "").localeCompare(String(a.timestamp || ""));
    });
    if ($("wsNoteCount")) $("wsNoteCount").textContent = notes.length + " note" + (notes.length === 1 ? "" : "s");
    if ($("wsSub")) $("wsSub").textContent = notes.length + " conversation notes";
    var ul = $("wsNoteList");
    if (!ul) return;
    ul.innerHTML = "";
    notes.forEach(function (n) {
      var classes = (n.classifications || []).join(", ") || "—";
      var li = document.createElement("li");
      li.innerHTML =
        '<span class="ws-ico" aria-hidden="true">✎</span>' +
        "<div><strong>" +
        escapeHtml(n.contact_name || "Note") +
        '</strong><div class="meta">' +
        escapeHtml(n.timestamp || "") +
        " · " +
        escapeHtml(classes) +
        '</div><div class="meta">' +
        escapeHtml((n.transcript || "").slice(0, 140)) +
        ((n.transcript || "").length > 140 ? "…" : "") +
        "</div></div>";
      ul.appendChild(li);
    });
  }

  function openNoteForm() {
    var d = destById(state.activeDestId);
    if (!d) return;
    if ($("wsNoteCompany")) $("wsNoteCompany").value = d.name || "";
    if ($("wsNoteContact")) $("wsNoteContact").value = (state.draftNote && state.draftNote.contact_name) || "";
    if ($("wsNoteBody")) $("wsNoteBody").value = (state.draftNote && state.draftNote.transcript) || "";
    ["wsClassCustomer", "wsClassPartner", "wsClassInvestor"].forEach(function (id) {
      var el = $(id);
      if (el) el.checked = false;
    });
    if (state.draftNote && Array.isArray(state.draftNote.classifications)) {
      state.draftNote.classifications.forEach(function (c) {
        if (c === "Customer" && $("wsClassCustomer")) $("wsClassCustomer").checked = true;
        if (c === "Partner" && $("wsClassPartner")) $("wsClassPartner").checked = true;
        if (c === "Investor" && $("wsClassInvestor")) $("wsClassInvestor").checked = true;
      });
    }
    setNoteStatus("");
    showScreen("note");
  }

  function collectClassifications() {
    var out = [];
    if ($("wsClassCustomer") && $("wsClassCustomer").checked) out.push("Customer");
    if ($("wsClassPartner") && $("wsClassPartner").checked) out.push("Partner");
    if ($("wsClassInvestor") && $("wsClassInvestor").checked) out.push("Investor");
    return out;
  }

  function saveNote() {
    if (state.saving) return;
    var d = destById(state.activeDestId);
    if (!d) return;
    var body = (($("wsNoteBody") && $("wsNoteBody").value) || "").trim();
    if (!body) {
      setNoteStatus("Enter a note before saving");
      return;
    }
    var note = {
      id: uid("note"),
      activity_id: state.activeActivityId,
      destination_id: d.id,
      company: d.name,
      contact_name: (($("wsNoteContact") && $("wsNoteContact").value) || "").trim(),
      transcript: body,
      classifications: collectClassifications(),
      author: "Luis Alvarez",
      timestamp: new Date().toISOString(),
    };
    state.draftNote = {
      destination_id: d.id,
      contact_name: note.contact_name,
      transcript: body,
      classifications: note.classifications,
    };
    state.saving = true;
    setNoteStatus("Saving…");
    var btn = $("wsSaveNote");
    if (btn) btn.disabled = true;

    // optimistic hold — only commit after durableWrite resolves ok
    var prev = state.notes.slice();
    state.notes = prev.concat([note]);
    durableWrite()
      .then(function (res) {
        state.saving = false;
        if (btn) btn.disabled = false;
        if (!res || !res.ok) {
          state.notes = prev;
          setNoteStatus("Save failed — draft kept. Retry.");
          return;
        }
        state.draftNote = null;
        setNoteStatus("Saved · " + (res.where || "local"));
        setStatus("Note saved for " + (d.name || "company"));
        showScreen("dest");
      })
      .catch(function () {
        state.saving = false;
        if (btn) btn.disabled = false;
        state.notes = prev;
        setNoteStatus("Save failed — draft kept. Retry.");
      });
  }

  function renderGuidance() {
    var ul = $("wsGuidanceList");
    if (!ul) return;
    var list = (state.guidance || [])
      .filter(function (g) {
        return g.activity_id === state.activeActivityId;
      })
      .slice()
      .sort(function (a, b) {
        return String(b.timestamp || "").localeCompare(String(a.timestamp || ""));
      });
    if ($("wsGuidanceCount")) $("wsGuidanceCount").textContent = list.length + " updates";
    ul.innerHTML = "";
    list.forEach(function (g) {
      var li = document.createElement("li");
      li.innerHTML =
        '<span class="ws-ico" aria-hidden="true">✎</span>' +
        "<div><strong>" +
        escapeHtml(g.author || "Team") +
        '</strong><div class="meta">' +
        escapeHtml(g.timestamp || "") +
        (g.destination_id ? " · dest " + escapeHtml(g.destination_id) : "") +
        '</div><div class="meta">' +
        escapeHtml(g.body || "") +
        "</div></div>";
      ul.appendChild(li);
    });
  }

  function saveGuidance() {
    var author = (($("wsGuidanceAuthor") && $("wsGuidanceAuthor").value) || "").trim() || "Team";
    var body = (($("wsGuidanceBody") && $("wsGuidanceBody").value) || "").trim();
    if (!body) {
      setStatus("Guidance text required");
      return;
    }
    var g = {
      id: uid("guide"),
      activity_id: state.activeActivityId,
      author: author,
      body: body,
      destination_id: (($("wsGuidanceDest") && $("wsGuidanceDest").value) || "").trim() || null,
      timestamp: new Date().toISOString(),
    };
    var prev = state.guidance.slice();
    state.guidance = prev.concat([g]);
    durableWrite()
      .then(function (res) {
        if (!res || !res.ok) {
          state.guidance = prev;
          setStatus("Guidance save failed — retry");
          return;
        }
        if ($("wsGuidanceBody")) $("wsGuidanceBody").value = "";
        setStatus("Guidance saved");
        renderGuidance();
      })
      .catch(function () {
        state.guidance = prev;
        setStatus("Guidance save failed — retry");
      });
  }

  function importDestinations() {
    setStatus("Importing CES shortlist…");
    var c = state.cfg || window.__tcardConfig || {};
    var w = c.workspace || {};
    var url = w.vendors_url || "/unity-traveler-card-v1/data/workspace/luis_vendors.v1.json";
    return fetch(url + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.vendors)) {
          setStatus("Import failed");
          return;
        }
        var byId = {};
        (state.destinations || []).forEach(function (d) {
          byId[d.id] = d;
        });
        var merged = data.vendors.map(function (v) {
          var local = byId[v.id];
          var row = {
            id: v.id,
            activity_id: CES_ACTIVITY_ID,
            name: v.name,
            category: v.category || "",
            booth: v.booth || "",
            hall: v.hall || "",
            rank: v.rank != null ? v.rank : 99,
            priority: v.status || "",
            source: data.source || "CES shortlist",
            why: v.why || "",
            instructions: v.notes || "",
            fit: v.fit || "",
            unplanned: false,
            archived: false,
          };
          if (local) {
            row.unplanned = !!local.unplanned;
            row.archived = !!local.archived;
            if (local.name) row.name = local.name;
          }
          return row;
        });
        // keep pure local unplanned destinations
        (state.destinations || []).forEach(function (d) {
          if (!data.vendors.some(function (v) {
            return v.id === d.id;
          })) {
            merged.push(d);
          }
        });
        merged.sort(function (a, b) {
          return (a.rank || 99) - (b.rank || 99);
        });
        state.destinations = merged;
        if (!state.activities.length) state.activities = defaultActivities();
        return durableWrite().then(function () {
          updateHomeMeta();
          setStatus("Destinations imported · " + state.destinations.length);
          var rm = $("wsRefreshMeta");
          if (rm) rm.textContent = "Updated " + new Date().toLocaleTimeString();
        });
      })
      .catch(function () {
        setStatus("Import failed (network)");
      });
  }

  function addUnplannedDest() {
    var name = (($("wsNewDestName") && $("wsNewDestName").value) || "").trim();
    if (!name) {
      setStatus("Company name required");
      return;
    }
    var d = {
      id: uid("dest"),
      activity_id: state.activeActivityId,
      name: name,
      booth: (($("wsNewDestBooth") && $("wsNewDestBooth").value) || "").trim(),
      instructions: (($("wsNewDestNotes") && $("wsNewDestNotes").value) || "").trim(),
      rank: 900 + (state.destinations.length || 0),
      unplanned: true,
      archived: false,
      source: "unplanned",
    };
    state.destinations = (state.destinations || []).concat([d]);
    durableWrite().then(function () {
      if ($("wsNewDestName")) $("wsNewDestName").value = "";
      if ($("wsNewDestBooth")) $("wsNewDestBooth").value = "";
      if ($("wsNewDestNotes")) $("wsNewDestNotes").value = "";
      setStatus("Destination added");
      state.activeDestId = d.id;
      showScreen("dest");
    });
  }

  function openDesk() {
    state.unlocked = true;
    var c = state.cfg || window.__tcardConfig || {};
    var w = c.workspace || {};
    setSession(w.session_minutes || 60);
    showDeskShell();
    if (!state.activities.length) state.activities = defaultActivities();
    showScreen("home");
    if (!(state.destinations || []).length) importDestinations();
    else updateHomeMeta();
  }

  function closeDesk() {
    var root = $("wsRoot");
    if (!root) return;
    root.hidden = true;
    root.classList.remove("is-open");
    root.setAttribute("hidden", "");
    root.style.setProperty("display", "none", "important");
    root.style.setProperty("visibility", "hidden", "important");
    root.style.setProperty("pointer-events", "none", "important");
  }

  function showDeskShell() {
    var root = $("wsRoot");
    if (!root) return;
    var card = $("card") || document.querySelector(".card");
    try {
      if (card && root.parentElement !== card) card.appendChild(root);
    } catch (eRep) {}
    root.hidden = false;
    try { root.removeAttribute("hidden"); } catch (eH) {}
    root.classList.add("is-open");
    var set = function (prop, val) { root.style.setProperty(prop, val, "important"); };
    set("display", "flex");
    set("flex-direction", "column");
    set("visibility", "visible");
    set("opacity", "1");
    set("pointer-events", "auto");
    set("position", "absolute");
    set("z-index", "300");
    set("top", "0");
    set("right", "3px");
    set("bottom", "0");
    set("left", "3px");
    set("inset", "0 3px 0 3px");
    set("width", "auto");
    set("height", "100%");
    set("background", "#f4efe4");
    set("border", "0");
    set("border-radius", "var(--radius, 22px)");
    try { fitDeskToCard(); } catch (e) {}
  }

  function lockAndClose() {
    clearSession();
    closeDesk();
  }

  function boot() {
    state.cfg = window.__tcardConfig || null;
    if (!state.activities.length) state.activities = defaultActivities();
    loadLocal();
    if (sessionOk()) state.unlocked = true;

    window.__cteWorkspace = {
      open: function () {
        openDesk();
      },
      close: closeDesk,
      lock: lockAndClose,
      isOpen: function () {
        var root = $("wsRoot");
        return !!(root && !root.hidden);
      },
    };

    (function bindDeskExit() {
      var btn = $("wsLockBtn");
      if (!btn) return;
      var handler = function (ev) {
        if (ev) {
          ev.preventDefault();
          ev.stopPropagation();
        }
        lockAndClose();
      };
      btn.addEventListener("click", handler, true);
      btn.addEventListener("pointerup", handler, true);
      btn.style.pointerEvents = "auto";
      btn.style.cursor = "pointer";
      btn.style.zIndex = "100";
    })();

    // Emergency Department → private desk (was unwired after desk rewrite)
    if ($("wsOpenBtn"))
      $("wsOpenBtn").addEventListener("click", function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        openDesk();
      });

    if ($("wsGoActivity"))
      $("wsGoActivity").addEventListener("click", function () {
        state.activeActivityId = CES_ACTIVITY_ID;
        showScreen("activity");
      });
    if ($("wsBackHome")) $("wsBackHome").addEventListener("click", function () {
      showScreen("home");
    });
    if ($("wsBackHomeFromAdd"))
      $("wsBackHomeFromAdd").addEventListener("click", function () {
        showScreen("home");
      });
    if ($("wsBackActivity"))
      $("wsBackActivity").addEventListener("click", function () {
        showScreen("activity");
      });
    if ($("wsBackActivityFromG"))
      $("wsBackActivityFromG").addEventListener("click", function () {
        showScreen("activity");
      });
    if ($("wsBackDest"))
      $("wsBackDest").addEventListener("click", function () {
        showScreen("dest");
      });
    if ($("wsRefreshIntel")) $("wsRefreshIntel").addEventListener("click", importDestinations);
    if ($("wsAddDest"))
      $("wsAddDest").addEventListener("click", function () {
        showScreen("addDest");
      });
    if ($("wsSaveDest")) $("wsSaveDest").addEventListener("click", addUnplannedDest);
    if ($("wsNewNote")) $("wsNewNote").addEventListener("click", openNoteForm);
    if ($("wsSaveNote")) $("wsSaveNote").addEventListener("click", saveNote);
    if ($("wsGoGuidance"))
      $("wsGoGuidance").addEventListener("click", function () {
        showScreen("guidance");
      });
    if ($("wsSaveGuidance")) $("wsSaveGuidance").addEventListener("click", saveGuidance);
    if ($("wsGoEmergency"))
      $("wsGoEmergency").addEventListener("click", function () {
        closeDesk();
        if (window.__tcardNav && window.__tcardNav.showOwner) window.__tcardNav.showOwner();
      });

    // Public card must not expose private desk APIs
    try {
      Object.defineProperty(window, "__ctePrivateDesk", {
        value: { publicAccess: false },
        writable: false,
      });
    } catch (e) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
