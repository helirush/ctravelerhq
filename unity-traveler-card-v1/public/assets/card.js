(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function profileUrl(slug) {
    // Workspace-rooted path works from card/* and owner/* under CognitionTraveler :8802
    return `/unity-traveler-card-v1/data/profiles/${slug}.json`;
  }

  function absFromCard(rel) {
    if (!rel) return "";
    return new URL(rel, window.location.href).href;
  }

  function initials(name) {
    return String(name || "?")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("");
  }

  function vcardFor(profile) {
    const c = profile.public_contact || {};
    const lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${profile.display_name || ""}`,
      `N:${(profile.display_name || "").split(" ").slice(-1)[0] || ""};${(profile.display_name || "").split(" ").slice(0, -1).join(" ") || ""};;;`,
      `TITLE:${profile.title || ""}`,
      `ORG:${(profile.brand_assets && profile.brand_assets.enterprise_label) || "Unity Energy"}`,
    ];
    if (c.phone) lines.push(`TEL;TYPE=CELL:${c.phone}`);
    if (c.email) lines.push(`EMAIL;TYPE=INTERNET:${c.email}`);
    if (c.website) lines.push(`URL:${c.website}`);
    if (c.linkedin) lines.push(`URL;TYPE=LinkedIn:${c.linkedin}`);
    lines.push("END:VCARD");
    return lines.join("\r\n");
  }

  function downloadVCard(profile) {
    const blob = new Blob([vcardFor(profile)], { type: "text/vcard;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${profile.slug || "traveler"}.vcf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value || "";
  }

  /** Pixelated → crisp portrait; uniform linear build (default 3s linear pixel reveal). */
  function pixelRevealPortrait(canvas, img, durationMs) {
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const size = canvas.width;
    // Default 4s uniform build
    const duration = Math.max(0, durationMs == null ? 3000 : durationMs);
    let raf = 0;
    let lastBlocks = -1;

    // Reuse one offscreen canvas for uniform full-frame pixelation
    const off = document.createElement("canvas");
    const octx = off.getContext("2d");

    function drawCrisp() {
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, size, size);
      const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      const x = (size - w) / 2;
      const y = (size - h) / 2;
      ctx.drawImage(img, x, y, w, h);
    }

    function drawPixel(blocks) {
      const b = Math.max(3, Math.min(size, Math.floor(blocks)));
      if (b === lastBlocks) return;
      lastBlocks = b;
      off.width = b;
      off.height = b;
      // Cover-fit into b×b, then nearest-neighbor upscale → uniform mosaic
      const scale = Math.max(b / img.naturalWidth, b / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      const x = (b - w) / 2;
      const y = (b - h) / 2;
      octx.imageSmoothingEnabled = false;
      octx.clearRect(0, 0, b, b);
      octx.drawImage(img, x, y, w, h);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(off, 0, 0, size, size);
    }

    function drawInitialsFallback() {
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "#0f3d2c";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#f4efe3";
      ctx.font = "bold 180px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(initials(img.alt || "T"), size / 2, size / 2 + 10);
    }

    if (!img.naturalWidth) {
      drawInitialsFallback();
      return function cancel() {};
    }

    if (reduceMotion || duration === 0) {
      drawCrisp();
      return function cancel() {};
    }

    const start = performance.now();
    // Discrete steps so resolution climbs evenly (not ease-rushed)
    const minBlocks = 4;
    const maxBlocks = Math.min(size, 256);
    const steps = 36; // ~36 uniform resolution rungs across the full duration

    function frame(now) {
      const p = Math.min(1, (now - start) / duration);
      // LINEAR progress — whole face sharpens together at constant pace
      const step = Math.min(steps, Math.floor(p * steps));
      const t = step / steps;
      const blocks = Math.round(minBlocks + (maxBlocks - minBlocks) * t);
      if (p >= 1) {
        drawCrisp();
        return;
      }
      drawPixel(blocks);
      raf = requestAnimationFrame(frame);
    }

    drawPixel(minBlocks);
    raf = requestAnimationFrame(frame);
    return function cancel() {
      if (raf) cancelAnimationFrame(raf);
    };
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      if (!src) {
        reject(new Error("no photo"));
        return;
      }
      const img = new Image();
      img.decoding = "async";
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error("photo load failed"));
      };
      img.src = src;
    });
  }

  function renderRecipient(profile) {
    window.__tcardActiveProfile = profile;
    const brand = profile.brand_assets || {};
    const contact = profile.public_contact || {};

    setText("enterpriseLabel", brand.enterprise_label || "UNITY ENERGY");
    setText("enterpriseName", brand.enterprise_name || "Unity Traveler");
    setText("tagline", brand.tagline || "");
    setText("personName", profile.display_name || "");
    setText("personTitle", profile.title || "");

    const partner = profile.agentic_partner || {};
    const partnerLine = document.getElementById("agenticPartnerLine");
    if (partnerLine) {
      var pname = partner.name || "";
      var label = partner.label || "";
      if (pname && (!label || label.indexOf(":") < 0)) {
        label = "Agentic Partner: " + pname;
      } else if (!label && pname) {
        label = "Agentic Partner: " + pname;
      }
      if (label) {
        partnerLine.hidden = false;
        partnerLine.textContent = label;
      } else {
        partnerLine.hidden = true;
        partnerLine.textContent = "";
      }
      var detSub = document.getElementById("travelerDetailsSub");
      if (detSub) detSub.textContent = "With Agentic Partner Exchange Channel";
    }

    const gateway = document.getElementById("gatewayArt");
    if (gateway && brand.gateway_art) {
      gateway.src = absFromCard(brand.gateway_art);
      gateway.alt = "Professor James Clerk Maxwell";
    }

    const canvas = document.getElementById("travelerPortrait");
    const photoUrl = profile.approved_photo ? absFromCard(profile.approved_photo) : "";
    let portraitImg = null;
    let cancelReveal = null;

    // Preload portrait so Enter can start reveal immediately
    if (photoUrl) {
      loadImage(photoUrl)
        .then(function (img) {
          img.alt = profile.display_name || "Traveler";
          portraitImg = img;
          // idle gateway-side: keep canvas blank/green until enter
          if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
          }
        })
        .catch(function () {
          portraitImg = null;
        });
    }

    // Draft/pending verification badge removed from traveler face (Founder request)
    const badge = document.getElementById("verifyBadge");
    if (badge) {
      badge.hidden = true;
      badge.textContent = "";
    }

    const contactList = document.getElementById("contactList");
    if (contactList) {
      contactList.innerHTML = "";
      contactList.classList.add("contact-list--icons");
      const ICO = 20;
      const iconSvg = {
        phone: '<svg viewBox="0 0 24 24" width="' + ICO + '" height="' + ICO + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.81.36 1.6.68 2.34a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.74-1.74a2 2 0 0 1 2.11-.45c.74.32 1.53.55 2.34.68A2 2 0 0 1 22 16.92z"/></svg>',
        email: '<svg viewBox="0 0 24 24" width="' + ICO + '" height="' + ICO + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
        linkedin: '<svg viewBox="0 0 24 24" width="' + ICO + '" height="' + ICO + '" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5C4.98 4.88 3.86 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.5 8.5h4V23h-4V8.5zM8.5 8.5h3.8v2h.05c.53-1 1.82-2.05 3.75-2.05 4.01 0 4.75 2.64 4.75 6.07V23h-4v-5.9c0-1.41-.03-3.22-1.96-3.22-1.96 0-2.26 1.53-2.26 3.12V23h-4V8.5z"/></svg>',
        x: '<svg viewBox="0 0 24 24" width="' + ICO + '" height="' + ICO + '" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.74l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
        exchange: '<svg viewBox="0 0 24 24" width="' + ICO + '" height="' + ICO + '" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" aria-hidden="true"><line x1="5" y1="6.5" x2="19" y2="6.5"/><line x1="5" y1="12" x2="19" y2="12"/><line x1="5" y1="17.5" x2="19" y2="17.5"/></svg>',
      };
      function appendContact(item) {
        const li = document.createElement("li");
        li.className = "contact-item contact-item--" + item.kind;
        const a = document.createElement("a");
        a.className = "contact-link";
        a.rel = "noopener noreferrer";
        if (item.href) {
          a.href = item.href;
          if (item.href.indexOf("http") === 0) a.target = "_blank";
        } else {
          a.href = "#";
          a.classList.add("is-pending");
          a.setAttribute("aria-disabled", "true");
          a.addEventListener("click", function (ev) { ev.preventDefault(); });
        }
        a.innerHTML = '<span class="contact-ico">' + (iconSvg[item.kind] || "") + '</span><span class="contact-label">' + item.label + "</span>";
        li.appendChild(a);
        contactList.appendChild(li);
      }
      if (contact.phone) {
        appendContact({ kind: "phone", href: "tel:" + String(contact.phone).replace(/[^\d+]/g, ""), label: contact.phone });
      }
      if (contact.email) {
        appendContact({ kind: "email", href: "mailto:" + contact.email, label: contact.email });
      }
      const xUrl = contact.x || contact.twitter || contact.x_url || "";
      const exchangeLabel = contact.exchange_label || "Exchange";
      if (contact.linkedin || xUrl || contact.show_x !== false) {
        const li = document.createElement("li");
        li.className = "contact-item contact-item--socials";
        function socialLink(kind, href, label) {
          const a = document.createElement("a");
          a.className = "contact-link contact-social contact-social--" + kind;
          a.rel = "noopener noreferrer";
          a.setAttribute("aria-label", label);
          if (href) {
            a.href = href;
            if (href.indexOf("http") === 0) a.target = "_blank";
          } else {
            a.href = "#";
            a.classList.add("is-pending");
            a.title = label + (kind === "exchange" ? " — currently under development" : " — URL pending");
            a.addEventListener("click", function (ev) {
              ev.preventDefault();
              if (kind === "exchange" && typeof window.__tcardExchangeDevPopup === "function") {
                window.__tcardExchangeDevPopup();
              }
            });
          }
          a.innerHTML = '<span class="contact-ico">' + (iconSvg[kind] || "") + '</span><span class="contact-label">' + label + "</span>";
          return a;
        }
        if (contact.linkedin) li.appendChild(socialLink("linkedin", contact.linkedin, "LinkedIn"));
        li.appendChild(socialLink("x", xUrl, "X"));
        li.appendChild(socialLink("exchange", "", exchangeLabel));
        contactList.appendChild(li);
      }
    }
    // Mirror contacts into Traveler Workspace hub
    (function syncContactHub() {
      var face = document.getElementById("contactList");
      var hub = document.getElementById("contactListHub");
      if (!face || !hub) return;
      hub.innerHTML = face.innerHTML;
      hub.className = "contact-list contact-list--icons contact-list--details";
    })();

    const dest = document.getElementById("destinations");
    if (dest) {
      dest.innerHTML = "";
      (profile.approved_links || []).forEach((link) => {
        const a = document.createElement("a");
        a.href = link.href;
        a.textContent = link.label;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        dest.appendChild(a);
      });
      if (profile.meet_clerk && profile.meet_clerk.enabled) {
        const a = document.createElement("a");
        a.href = profile.meet_clerk.href || "#";
        a.textContent = profile.meet_clerk.label || "Meet Clerk";
        dest.appendChild(a);
      }
    }

    const card = document.getElementById("card");
    const enterBtn = document.getElementById("enterBtn");
    const backBtn = document.getElementById("backBtn");
    const qrDataBtn = document.getElementById("qrDataBtn");
    const backToTravelerBtn = document.getElementById("backToTravelerBtn");
    const qrToGatewayBtn = document.getElementById("qrToGatewayBtn");
    const copyCardUrlBtn = document.getElementById("copyCardUrlBtn");
    const cardShareUrlEl = document.getElementById("cardShareUrl");
    const cardQrHost = document.getElementById("cardQrCode");
    const qrUrlWarn = document.getElementById("qrUrlWarn");
    let qrBuilt = false;
    let shareUrl = "";
    let tcardConfig = null;

    function pathCardUrl() {
      try {
        return new URL(
          window.location.pathname.replace(/\/index\.html?$/, "/") || window.location.pathname,
          window.location.origin
        ).href;
      } catch (_) {
        return window.location.href.split("?")[0].split("#")[0];
      }
    }

    function resolveShareUrl(cfg) {
      const localPath = pathCardUrl();
      const base = (cfg && cfg.public_base_url || "").trim().replace(/\/$/, "");
      if (base && /^https:\/\//i.test(base)) {
        // Map local card path under workspace onto public origin
        try {
          const u = new URL(localPath);
          return base + u.pathname + (u.search || "");
        } catch (_) {
          return base + "/card/luis/";
        }
      }
      return localPath;
    }

    function applyShareUrl(url, cfg) {
      shareUrl = url;
      setText("qrPersonName", profile.display_name || "");
      setText("qrPersonTitle", profile.title || "");
      if (cardShareUrlEl) cardShareUrlEl.textContent = shareUrl;
      if (qrUrlWarn) {
        const isLocal = /localhost|127\.0\.0\.1/i.test(shareUrl) || !(cfg && cfg.public_base_url);
        if (isLocal) {
          qrUrlWarn.hidden = false;
          qrUrlWarn.textContent =
            "Provisional QR encodes this device origin. Set data/tcard.config.json public_base_url to canonical HTTPS before visitor phones scan.";
        } else {
          qrUrlWarn.hidden = true;
        }
      }
      qrBuilt = false;
      if (cardQrHost) cardQrHost.innerHTML = "";
    }

    // Load config then set QR target
    fetch("/unity-traveler-card-v1/data/tcard.config.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (cfg) {
        tcardConfig = cfg || {};
        window.__tcardConfig = tcardConfig;
        applyShareUrl(resolveShareUrl(tcardConfig), tcardConfig);
        const clerkA = document.getElementById("clerkWebsiteLink");
        if (clerkA) {
          // Unity website root HTTPS voice (same stack as Energy Field Story)
          const path = tcardConfig.website_clerk_url_lan_path || "/speak-with-clerk.html";
          const port = tcardConfig.website_clerk_port != null ? tcardConfig.website_clerk_port : 8441;
          const proto = tcardConfig.website_clerk_protocol || "https";
          const pub = tcardConfig.website_clerk_url_public_candidate || "https://unityenergy.com/speak-with-clerk.html";
          const host = window.location.hostname || "127.0.0.1";
          const lan =
            host === "localhost" ||
            host === "127.0.0.1" ||
            /^192\.168\./.test(host) ||
            /^10\./.test(host) ||
            /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
          clerkA.href = lan ? proto + "://" + host + ":" + port + path : pub;
        }
      })
      .catch(function () {
        applyShareUrl(pathCardUrl(), null);
      });

    applyShareUrl(pathCardUrl(), null);

    function ensureCardQr() {
      if (!cardQrHost || qrBuilt || !shareUrl) return;
      cardQrHost.innerHTML = "";
      if (window.QRCode) {
        // eslint-disable-next-line no-new
        new window.QRCode(cardQrHost, {
          text: shareUrl,
          width: 180,
          height: 180,
          correctLevel: window.QRCode.CorrectLevel.M,
        });
        qrBuilt = true;
      } else {
        cardQrHost.innerHTML =
          '<p class="meta" style="padding:0.5rem;text-align:center">QR library loading…<br><strong style="font-size:0.7rem;word-break:break-all">' +
          shareUrl +
          "</strong></p>";
      }
    }

    function startPortraitReveal() {
      if (cancelReveal) cancelReveal();
      if (!canvas) return;
      if (portraitImg) {
        cancelReveal = pixelRevealPortrait(canvas, portraitImg, 3000);
        return;
      }
      if (!photoUrl) {
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const size = canvas.width;
        ctx.clearRect(0, 0, size, size);
        ctx.fillStyle = "#0f3d2c";
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = "#f4efe3";
        ctx.font = "bold 180px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(initials(profile.display_name || "T"), size / 2, size / 2 + 10);
        return;
      }
      loadImage(photoUrl).then(function (img) {
        img.alt = profile.display_name || "Traveler";
        portraitImg = img;
        cancelReveal = pixelRevealPortrait(canvas, portraitImg, 3000);
      });
    }

    function setFace(face) {
      if (!card) return;
      card.setAttribute("data-face", face);
      if (face === "traveler") {
        startPortraitReveal();
      } else if (face === "qr") {
        ensureCardQr();
      } else if (face === "gateway" || face === "owner") {
        if (face === "gateway" && cancelReveal) cancelReveal();
        if (face === "gateway" && canvas) {
          const ctx = canvas.getContext("2d");
          if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    }

    function showTraveler() {
      setFace("traveler");
    }
    function showGateway() {
      setFace("gateway");
    }
    function showQr() {
      setFace("qr");
    }
    function showOwner() {
      setFace("owner");
    }

    // Expose navigation for phase3 long-press / owner tools
    window.__tcardNav = {
      showTraveler: showTraveler,
      showGateway: showGateway,
      showQr: showQr,
      showOwner: showOwner,
      setFace: setFace,
      getShareUrl: function () { return shareUrl; },
    };

    if (enterBtn) enterBtn.addEventListener("click", showTraveler);
    if (backBtn) backBtn.addEventListener("click", showGateway);
    if (qrDataBtn) qrDataBtn.addEventListener("click", showQr);
    if (backToTravelerBtn) backToTravelerBtn.addEventListener("click", showTraveler);
    if (qrToGatewayBtn) qrToGatewayBtn.addEventListener("click", showGateway);

    const ownerBackTravelerBtn = document.getElementById("ownerBackTravelerBtn");
    const ownerBackGatewayBtn = document.getElementById("ownerBackGatewayBtn");
    const ownerOpenShareBtn = document.getElementById("ownerOpenShareBtn");
    if (ownerBackTravelerBtn) ownerBackTravelerBtn.addEventListener("click", showTraveler);
    if (ownerBackGatewayBtn) ownerBackGatewayBtn.addEventListener("click", showGateway);
    if (ownerOpenShareBtn) ownerOpenShareBtn.addEventListener("click", showQr);
    if (copyCardUrlBtn) {
      copyCardUrlBtn.addEventListener("click", async function () {
        try {
          await navigator.clipboard.writeText(shareUrl);
          copyCardUrlBtn.textContent = "Copied";
          setTimeout(function () {
            copyCardUrlBtn.textContent = "Copy link";
          }, 1200);
        } catch (_) {
          alert(shareUrl);
        }
      });
    }

    document.querySelectorAll("[data-action='save-contact']").forEach((btn) => {
      btn.addEventListener("click", () => downloadVCard(profile));
    });

    // —— Traveler Details / Workspace hub ——
    const travelerFace = document.getElementById("travelerFace");
    const travelerDetailsBtn = document.getElementById("travelerDetailsBtn");
    const travelerDetailsPanel = document.getElementById("travelerDetailsPanel");
    const travelerDetailsHost = document.getElementById("travelerDetailsHost");

    function setDetailsOpen(open) {
      if (!travelerFace) return;
      if (open) {
        travelerFace.classList.add("is-details-open");
        if (travelerDetailsHost) travelerDetailsHost.classList.add("is-open");
        if (travelerDetailsPanel) travelerDetailsPanel.hidden = false;
        if (travelerDetailsBtn) {
          travelerDetailsBtn.classList.add("is-active");
          travelerDetailsBtn.setAttribute("aria-expanded", "true");
        }
        ensureCardQr();
      } else {
        travelerFace.classList.remove("is-details-open");
        if (travelerDetailsHost) travelerDetailsHost.classList.remove("is-open");
        if (travelerDetailsPanel) travelerDetailsPanel.hidden = true;
        if (travelerDetailsBtn) {
          travelerDetailsBtn.classList.remove("is-active");
          travelerDetailsBtn.setAttribute("aria-expanded", "false");
        }
      }
    }
    function toggleDetails() {
      var open = !(travelerFace && travelerFace.classList.contains("is-details-open"));
      setDetailsOpen(open);
    }
    if (travelerDetailsBtn) {
      travelerDetailsBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        toggleDetails();
      });
    }
    // Prefer hub over legacy QR face when showQr is called
    var _showQrFace = showQr;
    showQr = function () {
      if (travelerDetailsPanel) {
        setFace("traveler");
        setDetailsOpen(true);
        ensureCardQr();
        return;
      }
      _showQrFace();
    };
    if (window.__tcardNav) window.__tcardNav.showQr = showQr;

    async function shareTcardLink() {
      var url = shareUrl || pathCardUrl();
      var payload = {
        title: (profile.display_name || "Traveler") + " · Unity Traveler",
        text: (profile.display_name || "Traveler") + " — " + (profile.title || "Unity Traveler"),
        url: url,
      };
      try {
        if (navigator.share) {
          await navigator.share(payload);
        } else {
          await navigator.clipboard.writeText(url);
          return "copied";
        }
        return "shared";
      } catch (err) {
        try {
          await navigator.clipboard.writeText(url);
          return "copied";
        } catch (_) {
          alert(url);
          return "alert";
        }
      }
    }
    async function copyTravelerLink(btn) {
      var url = shareUrl || pathCardUrl();
      try {
        await navigator.clipboard.writeText(url);
        if (btn) {
          var prev = btn.querySelector(".cta-pill-label");
          var el = prev || btn;
          var old = el.textContent;
          el.textContent = "Copied";
          setTimeout(function () { el.textContent = old; }, 1200);
        }
      } catch (_) {
        alert(url);
      }
    }
    var tdSendTcardBtn = document.getElementById("tdSendTcardBtn");
    var tdSendBothBtn = document.getElementById("tdSendBothBtn");
    var tdExchangeSaveBtn = document.getElementById("tdExchangeSaveBtn");
    var tdCopyLinkBtn = document.getElementById("tdCopyLinkBtn");
    if (tdSendTcardBtn) tdSendTcardBtn.addEventListener("click", function () { shareTcardLink(); });
    if (tdSendBothBtn) {
      tdSendBothBtn.addEventListener("click", function () {
        downloadVCard(profile);
        shareTcardLink();
      });
    }
    if (tdExchangeSaveBtn) {
      tdExchangeSaveBtn.addEventListener("click", function () {
        downloadVCard(profile);
        if (typeof window.__tcardExchangeDevPopup === "function") window.__tcardExchangeDevPopup();
        else alert("Exchange channel is currently under development.");
      });
    }
    if (tdCopyLinkBtn) tdCopyLinkBtn.addEventListener("click", function () { copyTravelerLink(tdCopyLinkBtn); });

    var _setFace = setFace;
    setFace = function (face) {
      if (face !== "traveler") setDetailsOpen(false);
      _setFace(face);
    };
    if (window.__tcardNav) window.__tcardNav.setFace = setFace;

    window.__tcardExchangeDevPopup = function () {
      var existing = document.querySelector(".exchange-dev-popup");
      if (existing) existing.remove();
      var wrap = document.createElement("div");
      wrap.className = "exchange-dev-popup";
      wrap.innerHTML = '<div class="exchange-dev-popup-card"><p class="exchange-dev-popup-msg">The Agentic Partner Exchange channel is currently under development.</p><button type="button" class="exchange-dev-popup-ok">OK</button></div>';
      var host = travelerDetailsPanel || travelerFace || document.getElementById("card") || document.body;
      host.appendChild(wrap);
      wrap.querySelector(".exchange-dev-popup-ok").addEventListener("click", function () { wrap.remove(); });
      wrap.addEventListener("click", function (ev) { if (ev.target === wrap) wrap.remove(); });
    };

    const params = new URLSearchParams(window.location.search);
    const faceParam = params.get("face");
    if (faceParam === "traveler") showTraveler();
    else if (faceParam === "qr") showQr();
    else if (faceParam === "owner") showOwner();
    else setFace("gateway");
  }

  async function bootRecipient(slug) {
    const res = await fetch(profileUrl(slug), { cache: "no-store" });
    if (!res.ok) throw new Error(`Profile load failed: ${slug} (${res.status})`);
    const profile = await res.json();
    renderRecipient(profile);
    document.title = `${profile.display_name || "Traveler"} · Unity Traveler`;
    return profile;
  }

  // Owner helpers
  function cardPublicUrl(slug) {
    // Prefer same-origin card path relative to owner page
    return new URL(`../card/${slug}/`, window.location.href).href;
  }

  async function bootOwner(slug) {
    const res = await fetch(profileUrl(slug), { cache: "no-store" });
    if (!res.ok) throw new Error(`Profile load failed: ${slug}`);
    const profile = await res.json();
    const url = cardPublicUrl(slug);
    setText("ownerName", profile.display_name || slug);
    setText("ownerTitle", profile.title || "");
    setText("shareUrl", url);

    const status = document.getElementById("ownerStatus");
    if (status) {
      status.textContent = `publish_state=${profile.publish_state || "draft"} · contact=${profile.contact_status || "n/a"} · photo=${profile.photo_status || "n/a"}`;
    }

    // QR via remote API-free canvas library? Use Google Charts-free approach:
    // simple QR using qrcode.js CDN optional — offline fallback = large URL text.
    const qrHost = document.getElementById("qrCode");
    if (qrHost && window.QRCode) {
      qrHost.innerHTML = "";
      // qrcodejs API
      // eslint-disable-next-line no-new
      new window.QRCode(qrHost, {
        text: url,
        width: 240,
        height: 240,
        correctLevel: window.QRCode.CorrectLevel.M,
      });
    } else if (qrHost) {
      qrHost.innerHTML = `<p class="meta">QR library offline. Share URL:<br><strong>${url}</strong></p>`;
    }

    const shareBtn = document.getElementById("shareBtn");
    if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        const payload = {
          title: `${profile.display_name} · Unity Traveler`,
          text: `${profile.display_name} — ${profile.title || "Unity Traveler"}`,
          url,
        };
        try {
          if (navigator.share) {
            await navigator.share(payload);
          } else {
            await navigator.clipboard.writeText(url);
            shareBtn.textContent = "Link copied";
            setTimeout(() => (shareBtn.textContent = "Share my card"), 1600);
          }
        } catch (err) {
          try {
            await navigator.clipboard.writeText(url);
            shareBtn.textContent = "Link copied";
          } catch (_) {
            alert(url);
          }
        }
      });
    }

    document.querySelectorAll("[data-action='save-contact']").forEach((btn) => {
      btn.addEventListener("click", () => downloadVCard(profile));
    });

    const copyBtn = document.getElementById("copyUrlBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(url);
        copyBtn.textContent = "Copied";
        setTimeout(() => (copyBtn.textContent = "Copy link"), 1200);
      });
    }

    return profile;
  }

  window.UnityTravelerCard = {
    bootRecipient,
    bootOwner,
    downloadVCard,
    cardPublicUrl,
  };
})();
