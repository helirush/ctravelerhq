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
    const biz = c.business || {};
    const per = c.personal || {};
    const lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${profile.display_name || ""}`,
      `N:${(profile.display_name || "").split(" ").slice(-1)[0] || ""};${(profile.display_name || "").split(" ").slice(0, -1).join(" ") || ""};;;`,
      `TITLE:${profile.title || ""}`,
      `ORG:${(profile.brand_assets && profile.brand_assets.enterprise_label) || "Unity Energy"}`,
    ];
    var bizPhone = biz.phone || c.phone;
    var bizEmail = biz.email || c.email;
    if (bizPhone) lines.push(`TEL;TYPE=WORK,VOICE:${bizPhone}`);
    if (bizEmail) lines.push(`EMAIL;TYPE=INTERNET,WORK:${bizEmail}`);
    if (per.phone) lines.push(`TEL;TYPE=CELL,HOME:${per.phone}`);
    if (per.email) lines.push(`EMAIL;TYPE=INTERNET,HOME:${per.email}`);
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
    const contact = Object.assign({}, profile.public_contact || {});
    // Luis LinkedIn — always wire for Traveler Information panel
    if (!contact.linkedin) {
      var liLink = (profile.approved_links || []).find(function (L) {
        return L && (L.id === "linkedin" || /linkedin/i.test(String(L.href || "") + String(L.label || "")));
      });
      contact.linkedin = (liLink && liLink.href) || "https://www.linkedin.com/in/luis-alvarez-183559";
    }
    if (String(profile.slug || profile.public_card_id || "").toLowerCase().indexOf("luis") >= 0) {
      contact.linkedin = contact.linkedin || "https://www.linkedin.com/in/luis-alvarez-183559";
    }

    setText("enterpriseLabel", brand.enterprise_label || "UNITY ENERGY");
    setText("enterpriseName", brand.enterprise_name || "Unity Traveler");
    setText("tagline", brand.tagline || "");
    setText("personNameText", profile.display_name || "");
    setText("personName", profile.display_name || ""); // fallback if text span missing
    var nameText = document.getElementById("personNameText");
    if (nameText) nameText.textContent = profile.display_name || "";
    setText("personTitle", profile.title || "");
    var aboutLead = document.getElementById("aboutTravelerLead");
    if (aboutLead) aboutLead.textContent = profile.display_name || "Traveler";
    var aboutRole = document.getElementById("aboutTravelerRole");
    if (aboutRole) {
      var ent = (profile.brand_assets && profile.brand_assets.enterprise_label) || "Unity Energy";
      aboutRole.textContent = (profile.title || "Traveler") + " · " + ent.replace(/_/g, " ");
    }
    var aboutCopy = document.getElementById("aboutTravelerCopy");
    if (aboutCopy && (profile.about_traveler || profile.about || profile.bio)) {
      aboutCopy.textContent = profile.about_traveler || profile.about || profile.bio;
    }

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
      if (detSub) {
        detSub.hidden = true;
        detSub.textContent = "";
      }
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
        /* Longer/thicker/more-separated bars; pad size stays peer-matched via CSS */
        /* Three bars: near-black like LinkedIn/WA fill; thicker + more gap; disc unchanged */
        exchange: '<svg viewBox="0 0 24 24" width="' + ICO + '" height="' + ICO + '" fill="none" stroke="#050a08" stroke-width="3.15" stroke-linecap="round" aria-hidden="true"><line x1="3.25" y1="3.5" x2="20.75" y2="3.5"/><line x1="3.25" y1="12" x2="20.75" y2="12"/><line x1="3.25" y1="20.5" x2="20.75" y2="20.5"/></svg>',
        whatsapp: '<svg viewBox="0 0 24 24" width="' + ICO + '" height="' + ICO + '" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>',
      };
      function appendContact(item) {
        const li = document.createElement("li");
        li.className = "contact-item contact-item--" + item.kind + (item.account ? " contact-item--" + item.account : "");
        if (item.pending) li.classList.add("is-pending-row");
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
        var sub = item.sub ? '<span class="contact-sub">' + item.sub + "</span>" : "";
        a.innerHTML =
          '<span class="contact-ico">' +
          (iconSvg[item.kind] || "") +
          '</span><span class="contact-label-stack"><span class="contact-label">' +
          item.label +
          "</span>" +
          sub +
          "</span>";
        li.appendChild(a);
        contactList.appendChild(li);
      }
      function appendAccountHeading(label) {
        var li = document.createElement("li");
        li.className = "contact-item contact-item--account-head";
        li.setAttribute("role", "presentation");
        li.innerHTML = '<span class="contact-account-label">' + label + "</span>";
        contactList.appendChild(li);
      }
      function appendAccountBlock(accountKey, acct, fallbackPhone, fallbackEmail) {
        acct = acct || {};
        var phone = (acct.phone || fallbackPhone || "").trim();
        var email = (acct.email || fallbackEmail || "").trim();
        var label = acct.label || (accountKey === "personal" ? "Personal" : "Company Business");
        var showPhone = acct.show_phone !== false;
        if (accountKey === "personal" && acct.show_phone === false) showPhone = false;
        // Row sublabels (not a repeat of the section head)
        var phoneSub =
          acct.phone_sub ||
          (accountKey === "business" ? "Unity Energy" : "");
        var emailSub =
          acct.email_sub ||
          (accountKey === "business"
            ? "Company email"
            : accountKey === "personal"
              ? "Human–agentic email · Luis & Santiago"
              : "");
        appendAccountHeading(label);
        if (showPhone) {
          if (phone) {
            appendContact({
              kind: "phone",
              account: accountKey,
              href: "tel:" + String(phone).replace(/[^\d+]/g, ""),
              label: phone,
              sub: phoneSub,
            });
          } else if (accountKey !== "personal") {
            appendContact({
              kind: "phone",
              account: accountKey,
              href: "",
              label: "Mobile pending",
              sub: phoneSub || "not published yet",
              pending: true,
            });
          }
        }
        if (email) {
          appendContact({
            kind: "email",
            account: accountKey,
            href: "mailto:" + email,
            label: email,
            sub: emailSub,
          });
        } else {
          appendContact({
            kind: "email",
            account: accountKey,
            href: "",
            label: "Email pending",
            sub: emailSub || "not published yet",
            pending: true,
          });
        }
      }
      // Stacked Company Business + Personal (email-only) accounts
      contactList.classList.add("contact-list--stacked-accounts");
      var biz = contact.business || null;
      var per = contact.personal || null;
      if (biz || per || contact.layout === "stack_accounts") {
        appendAccountBlock(
          "business",
          biz || { label: "Company Business", phone: contact.phone, email: contact.email },
          contact.phone,
          contact.email
        );
        appendAccountBlock("personal", per || { label: "Personal", show_phone: false }, "", "");
      } else {
        if (contact.phone) {
          appendContact({ kind: "phone", href: "tel:" + String(contact.phone).replace(/[^\d+]/g, ""), label: contact.phone });
        }
        if (contact.email) {
          appendContact({ kind: "email", href: "mailto:" + contact.email, label: contact.email });
        }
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
          // LinkedIn: never leave pending on Luis traveler card
          if (kind === "linkedin" && !href) {
            href = (contact && contact.linkedin) || "https://www.linkedin.com/in/luis-alvarez-183559";
          }
          if (href) {
            a.href = href;
            a.title = label;
            if (/^https?:/i.test(href)) {
              a.target = "_blank";
              a.setAttribute("data-external", "1");
            }
            a.style.pointerEvents = "auto";
            a.style.cursor = "pointer";
            // Ensure click opens even if a parent intercepts
            a.addEventListener("click", function (ev) {
              if (!a.href || a.href === "#" || a.classList.contains("is-pending")) return;
              // allow default navigation; only stop if something else broke href
              if (kind === "linkedin") {
                try {
                  if (!/^https?:/i.test(a.getAttribute("href") || "")) {
                    ev.preventDefault();
                    window.open("https://www.linkedin.com/in/luis-alvarez-183559", "_blank", "noopener,noreferrer");
                  }
                } catch (eLi) {}
              }
            }, true);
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
        var waUrl = (contact.whatsapp || "").trim();
        if (!waUrl && (contact.business && contact.business.phone)) {
          waUrl = "https://wa.me/" + String(contact.business.phone).replace(/[^\d]/g, "");
        } else if (!waUrl && contact.phone) {
          waUrl = "https://wa.me/" + String(contact.phone).replace(/[^\d]/g, "");
        }
        li.appendChild(socialLink("whatsapp", waUrl, contact.whatsapp_label || "WhatsApp"));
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
      // Re-bind LinkedIn on Traveler Information hub (Luis)
      try {
        var liUrl = (contact && contact.linkedin) || "https://www.linkedin.com/in/luis-alvarez-183559";
        hub.querySelectorAll("a.contact-social--linkedin").forEach(function (a) {
          a.href = liUrl;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.classList.remove("is-pending");
          a.style.pointerEvents = "auto";
          a.style.cursor = "pointer";
          a.title = "Luis on LinkedIn";
        });
      } catch (eHubLi) {}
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
      if (!cfg) return localPath;
      // Prefer explicit public share URL (Luis traveler on Unity website)
      var explicit = (cfg.public_share_url_luis || "").trim();
      if (explicit && /^https:\/\//i.test(explicit)) {
        return explicit.replace(/\/?$/, "/");
      }
      var base = (cfg.public_base_url || "").trim().replace(/\/$/, "");
      var stable = (cfg.stable_paths && cfg.stable_paths.luis_tcard) || "/unity/luis/";
      if (base && /^https:\/\//i.test(base)) {
        // Canonical traveler path on public origin — never encode localhost for visitor QR
        var path = String(stable).charAt(0) === "/" ? stable : "/" + stable;
        if (path.slice(-1) !== "/") path += "/";
        return base + path;
      }
      return localPath;
    }

    function applyShareUrl(url, cfg) {
      shareUrl = url;
      setText("qrPersonName", profile.display_name || "");
      setText("qrPersonTitle", profile.title || "");
      if (cardShareUrlEl) cardShareUrlEl.textContent = shareUrl;
      var leg = document.getElementById("cardShareUrlLegacy");
      if (leg) leg.textContent = shareUrl;
      if (qrUrlWarn) {
        const isLocal = /localhost|127\.0\.0\.1/i.test(shareUrl);
        if (isLocal) {
          qrUrlWarn.hidden = false;
          qrUrlWarn.textContent =
            "Provisional QR encodes this device origin. Set data/tcard.config.json public_base_url to canonical HTTPS before visitor phones scan.";
        } else {
          qrUrlWarn.hidden = true;
          qrUrlWarn.textContent = "";
        }
      }
      qrBuilt = false;
      if (cardQrHost) cardQrHost.innerHTML = "";
      // Rebuild if panel already open / QR host visible
      try { ensureCardQr(); } catch (_) {}
    }

    // Load config then set QR target
    fetch("/unity-traveler-card-v1/data/tcard.config.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (cfg) {
        tcardConfig = cfg || {};
        window.__tcardConfig = tcardConfig;
        applyShareUrl(resolveShareUrl(tcardConfig), tcardConfig);
        try { if (typeof applyTravelerActionGate === "function") applyTravelerActionGate(); } catch (eG) {}
        try { if (typeof window.applyTcardOperatorChrome === "function") window.applyTcardOperatorChrome(); } catch (eC) {}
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

    function ensureCardQr(force) {
      if (!cardQrHost || !shareUrl) return;
      if (!force && qrBuilt && cardQrHost.querySelector("canvas, img, table")) {
        // Keep existing only if it looks drawn (canvas not empty white)
        try {
          var c0 = cardQrHost.querySelector("canvas");
          if (c0) {
            var ctx0 = c0.getContext && c0.getContext("2d");
            if (ctx0) {
              var px = ctx0.getImageData(Math.floor(c0.width / 2), Math.floor(c0.height / 2), 1, 1).data;
              // If center is pure white, treat as blank and rebuild
              if (!(px[0] > 250 && px[1] > 250 && px[2] > 250 && px[3] > 200)) return;
            } else return;
          } else if (cardQrHost.querySelector("table")) {
            return;
          }
        } catch (eKeep) {
          return;
        }
      }
      cardQrHost.innerHTML = "";
      cardQrHost.classList.add("td-hub-qr-box");
      qrBuilt = false;
      if (window.QRCode) {
        // Fixed 160 square — never CSS-stretch modules
        // eslint-disable-next-line no-new
        new window.QRCode(cardQrHost, {
          text: shareUrl,
          width: 160,
          height: 160,
          colorDark: "#0a2e22",
          colorLight: "#ffffff",
          correctLevel: window.QRCode.CorrectLevel.M,
        });
        try {
          // Prefer canvas/img; hide duplicate table only when canvas/img exists
          var graphic = cardQrHost.querySelector("canvas") || cardQrHost.querySelector("img");
          if (graphic) {
            graphic.style.cssText =
              "width:160px;height:160px;max-width:160px;max-height:160px;display:block;margin:0 auto;";
            cardQrHost.querySelectorAll("table").forEach(function (t) {
              t.style.display = "none";
            });
          } else {
            // Table-only fallback: keep table, force square layout via CSS class
            cardQrHost.classList.add("td-hub-qr-table-mode");
            var tbl = cardQrHost.querySelector("table");
            if (tbl) {
              tbl.style.width = "160px";
              tbl.style.height = "160px";
              tbl.style.borderCollapse = "collapse";
              tbl.style.margin = "0 auto";
            }
          }
        } catch (eQr) {}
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
        // ALWAYS show Contact Information first — Action stays closed
        try {
          var ap0 = document.getElementById("travelerActionPanel");
          if (ap0) {
            ap0.hidden = true;
            ap0.setAttribute("hidden", "");
            ap0.classList.remove("is-open");
            ap0.style.setProperty("display", "none", "important");
            ap0.style.setProperty("visibility", "hidden", "important");
            ap0.style.setProperty("pointer-events", "none", "important");
            ap0.style.setProperty("z-index", "-1", "important");
          }
          travelerFace.classList.remove("is-action-open");
        } catch (eActClose) {}
        try { if (typeof setActionPanelOpen === "function") setActionPanelOpen(false); } catch (eAP) {}
        // Force QR after panel is visible — drawing while hidden yields a blank canvas
        qrBuilt = false;
        setTimeout(function () {
          try { ensureCardQr(true); } catch (eQ) {}
        }, 30);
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
    var travelerDetailsExit = document.getElementById("travelerDetailsExit");
    // Bound after Action panel helpers so Close also dismisses Action
    function bindTravelerDetailsExit() {
      if (!travelerDetailsExit || travelerDetailsExit.__tcardExitBound) return;
      travelerDetailsExit.__tcardExitBound = true;
      travelerDetailsExit.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        try { setActionPanelOpen(false); } catch (eA) {}
        setDetailsOpen(false);
      });
    }
    bindTravelerDetailsExit();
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
      tdExchangeSaveBtn.addEventListener("click", function (ev) {
        // Dev notice only — do not download vCard / open OS share-download sheet (double-activate)
        if (ev) {
          ev.preventDefault();
          ev.stopPropagation();
        }
        if (typeof window.__tcardExchangeDevPopup === "function") window.__tcardExchangeDevPopup();
        else alert("The Agentic Partner Exchange channel is currently under development.");
      });
    }
    if (tdCopyLinkBtn) tdCopyLinkBtn.addEventListener("click", function () { copyTravelerLink(tdCopyLinkBtn); });

    // —— Traveler Action panel (Send tools) — owner only; visitors grayed ——
    function isTravelerActionOwner() {
      // 0.1 pilot: FULL traveler tools on public card until visitor mode ships
      try {
        var cfg = window.__tcardConfig || tcardConfig || null;
        if (cfg && cfg.visitor_mode_enabled === true && cfg.full_traveler_mode === false) {
          // visitor lock active — fall through to gates
        } else if (!cfg || cfg.full_traveler_mode !== false) {
          return true; // default FULL traveler (testing with Luis team)
        }
      } catch (eCfg) {
        return true;
      }
      try {
        if (typeof window.isTcardOperatorMode === "function" && window.isTcardOperatorMode()) return true;
      } catch (e0) {}
      try {
        var q = new URLSearchParams(window.location.search || "");
        if (q.get("op") === "1" || q.get("owner") === "1" || q.get("action") === "1" || q.get("field") === "1") return true;
        if (q.get("visitor") === "1" || q.get("guest") === "1") return false;
      } catch (e1) {}
      try {
        if (localStorage.getItem("tcard_operator_mode_v1") === "1") return true;
        if (localStorage.getItem("tcard_owner_action_v1") === "1") return true;
      } catch (e2) {}
      try {
        var h = String(window.location.hostname || "");
        if (h === "localhost" || h === "127.0.0.1" || /^192\.168\./.test(h) || /^10\./.test(h)) return true;
      } catch (e3) {}
      return true; // pilot default full traveler
    }

    function setActionPanelOpen(open) {
      if (!travelerActionPanel) return;
      if (open && !isTravelerActionOwner()) {
        open = false;
      }
      if (open) {
        travelerActionPanel.hidden = false;
        travelerActionPanel.removeAttribute("hidden");
        travelerActionPanel.classList.add("is-open");
        travelerActionPanel.style.setProperty("display", "flex", "important");
        travelerActionPanel.style.setProperty("visibility", "visible", "important");
        travelerActionPanel.style.setProperty("pointer-events", "auto", "important");
        travelerActionPanel.style.setProperty("opacity", "1", "important");
        travelerActionPanel.style.setProperty("z-index", "80", "important");
        if (travelerFace) travelerFace.classList.add("is-action-open");
        try { wireTravelerActionClose(); } catch (eW) {}
        if (tdActionOpenBtn) tdActionOpenBtn.setAttribute("aria-expanded", "true");
      } else {
        travelerActionPanel.hidden = true;
        travelerActionPanel.setAttribute("hidden", "");
        travelerActionPanel.classList.remove("is-open");
        travelerActionPanel.style.setProperty("display", "none", "important");
        travelerActionPanel.style.setProperty("visibility", "hidden", "important");
        travelerActionPanel.style.setProperty("pointer-events", "none", "important");
        travelerActionPanel.style.setProperty("opacity", "0", "important");
        travelerActionPanel.style.setProperty("z-index", "-1", "important");
        if (travelerFace) travelerFace.classList.remove("is-action-open");
        if (tdActionOpenBtn) tdActionOpenBtn.setAttribute("aria-expanded", "false");
      }
    }

    function applyTravelerActionGate() {
      var owner = isTravelerActionOwner();
      if (tdHubActionBar) tdHubActionBar.classList.toggle("is-visitor-locked", !owner);
      if (tdActionOpenBtn) {
        tdActionOpenBtn.disabled = !owner;
        tdActionOpenBtn.classList.toggle("is-disabled", !owner);
        tdActionOpenBtn.setAttribute("aria-disabled", owner ? "false" : "true");
        tdActionOpenBtn.title = owner
          ? "Traveler Action — send contact / eCard / Exchange"
          : "Traveler Action is available to the card owner only";
      }
      if (tdActionVisitorNote) tdActionVisitorNote.hidden = owner;
      if (!owner) setActionPanelOpen(false);
    }

    if (tdActionOpenBtn) {
      tdActionOpenBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (!isTravelerActionOwner()) {
          applyTravelerActionGate();
          return;
        }
        var open = !(travelerActionPanel && !travelerActionPanel.hidden);
        setActionPanelOpen(open);
      });
    }
    // Robust Action Close — capture + delegation (STABLE close CSS must not swallow)
    function wireTravelerActionClose() {
      var closeBtn = document.getElementById("travelerActionClose");
      var panel = document.getElementById("travelerActionPanel");
      if (closeBtn && !closeBtn.__tcardActionCloseWired) {
        closeBtn.__tcardActionCloseWired = true;
        closeBtn.style.pointerEvents = "auto";
        closeBtn.style.zIndex = "999";
        ["click", "touchend", "pointerup"].forEach(function (evName) {
          closeBtn.addEventListener(
            evName,
            function (ev) {
              ev.preventDefault();
              ev.stopPropagation();
              if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
              setActionPanelOpen(false);
            },
            true
          );
        });
      }
      if (panel && !panel.__tcardActionCloseDelegated) {
        panel.__tcardActionCloseDelegated = true;
        panel.addEventListener(
          "click",
          function (ev) {
            var t = ev.target;
            if (!t) return;
            var hit =
              (t.id === "travelerActionClose") ||
              (t.closest && t.closest("#travelerActionClose"));
            if (!hit) return;
            ev.preventDefault();
            ev.stopPropagation();
            setActionPanelOpen(false);
          },
          true
        );
      }
    }
    wireTravelerActionClose();
    applyTravelerActionGate();
    window.__tcardApplyActionGate = applyTravelerActionGate;
    window.__tcardSetActionPanelOpen = setActionPanelOpen;
    window.__tcardWireTravelerActionClose = wireTravelerActionClose;
    // BOOT: force Action closed so Contact Information is never covered
    try { setActionPanelOpen(false); } catch (eBoot) {}


    // Closing Contact Information also closes Action
    var _setDetailsOpen = setDetailsOpen;
    setDetailsOpen = function (open) {
      if (!open) setActionPanelOpen(false);
      _setDetailsOpen(open);
    };

    var _setFace = setFace;
    setFace = function (face) {
      if (face !== "traveler") setDetailsOpen(false);
      _setFace(face);
    };
    if (window.__tcardNav) window.__tcardNav.setFace = setFace;



    
    // —— Info hero panel (About traveler + seal icons share master) ——
    var aboutHit = document.getElementById("aboutTravelerHit");
    var aboutPanel = document.getElementById("aboutTravelerPanel");
    var aboutClose = document.getElementById("aboutTravelerClose");
    var aboutTitleEl = document.getElementById("aboutTravelerTitle");
    var aboutStack = document.getElementById("aboutTravelerCopyStack");
    var aboutWeb = document.getElementById("aboutTravelerWeb");
    var INFO_HERO = {
      traveler: {
        title: "About the traveler",
        paragraphs: [
          "Luis has spent decades building expertise across telecommunications, national security and large-scale enterprise operations, including work with AT&T.",
          "Today, as COO of Unity Energy, he brings that experience to an enterprise focused on advancing industrial electrical energy and operational performance.",
          "Working with Santiago, his Agentic Partner, Luis combines real-world judgment with persistent human-agentic reasoning to drive results and new discovery."
        ],
        web: ""
      },
      cognition: {
        title: "Cognition Partner",
        paragraphs: [
          "Cognition Partner is Unity’s human–agentic partnership model. The human remains the Traveler — curiosity, judgment, and direction.",
          "The partner helps preserve reasoning, challenge assumptions, and keep understanding continuous so discoveries compound instead of restarting from zero.",
          "Cognition Partner was used in the development of Unity Energy Behavior Intelligence."
        ],
        web: "www.cognitionpartner.ai"
      },
      unity: {
        title: "Unity Energy",
        paragraphs: [
          "Unity Energy is an engineering enterprise focused on understanding how electrical energy behaves inside industrial facilities — beyond the meter, inside the load.",
          "We measure energy fields, investigate their behavior, and help enterprises improve how electrical systems operate through evidence: Measure · Manage · Exchange · Optimize.",
          "Our public home on the web is where visitors can explore the work and the enterprise behind this Traveler card."
        ],
        web: "www.unityenergy.com"
      },
      maxwellian: {
        title: "Maxwellian Systems",
        paragraphs: [
          "Maxwellian Systems is our Agentic Cognition Team Console with the Professor — the Cognition Hall where a human Traveler and partner work as a Human–Agentic Team Director.",
          "It multiplies capability while preserving company-critical skills, even as people and roles change over time.",
          "Maxwellian Systems extends Unity Energy Intelligence into how agentic teams think, direct, and remember together."
        ],
        web: ""
      }
    };
    function fillInfoHero(key) {
      var cfg = INFO_HERO[key] || INFO_HERO.traveler;
      if (aboutTitleEl) aboutTitleEl.textContent = cfg.title || "";
      if (aboutStack) {
        aboutStack.innerHTML = "";
        (cfg.paragraphs || []).forEach(function (t) {
          var p = document.createElement("p");
          p.className = "about-traveler-copy";
          p.textContent = t;
          aboutStack.appendChild(p);
        });
      }
      if (aboutWeb) {
        var w = (cfg.web || "").trim();
        if (w) {
          aboutWeb.hidden = false;
          aboutWeb.textContent = w;
          // make tappable if it looks like a host
          aboutWeb.setAttribute("data-web", w);
          aboutWeb.setAttribute("role", "link");
          aboutWeb.tabIndex = 0;
        } else {
          aboutWeb.hidden = true;
          aboutWeb.textContent = "";
          aboutWeb.removeAttribute("data-web");
          aboutWeb.removeAttribute("role");
          aboutWeb.removeAttribute("tabindex");
        }
      }
      if (aboutClose) aboutClose.setAttribute("aria-label", "Close " + (cfg.title || "panel"));
      if (aboutPanel) aboutPanel.setAttribute("data-info-key", key || "traveler");
    }
    function setAboutOpen(open, key) {
      var face = document.getElementById("travelerFace");
      var panel = document.getElementById("aboutTravelerPanel");
      var hit = document.getElementById("aboutTravelerHit");
      if (!face || !panel) return;
      if (open) {
        try {
          face.classList.remove("is-details-open");
          var host = document.getElementById("travelerDetailsHost");
          var det = document.getElementById("travelerDetailsPanel");
          var detBtn = document.getElementById("travelerDetailsBtn");
          if (host) host.classList.remove("is-open");
          if (det) det.hidden = true;
          if (detBtn) {
            detBtn.classList.remove("is-active");
            detBtn.setAttribute("aria-expanded", "false");
          }
        } catch (e) {}
        fillInfoHero(key || "traveler");
        face.classList.add("is-about-open");
        panel.hidden = false;
        panel.removeAttribute("hidden");
        panel.classList.add("is-open");
        if (hit) hit.setAttribute("aria-expanded", key === "traveler" || !key ? "true" : "false");
      } else {
        face.classList.remove("is-about-open");
        panel.hidden = true;
        panel.setAttribute("hidden", "");
        panel.classList.remove("is-open");
        if (hit) hit.setAttribute("aria-expanded", "false");
      }
    }
    window.__tcardInfoHero = {
      open: function (key) { setAboutOpen(true, key || "traveler"); },
      close: function () { setAboutOpen(false); },
      isOpen: function () {
        var face = document.getElementById("travelerFace");
        return !!(face && face.classList.contains("is-about-open"));
      }
    };
    // Website line tap → open https
    if (aboutWeb) {
      aboutWeb.addEventListener("click", function () {
        var w = (aboutWeb.getAttribute("data-web") || aboutWeb.textContent || "").trim();
        if (!w) return;
        var href = w.indexOf("http") === 0 ? w : "https://" + w.replace(/^\/\//, "");
        try { window.open(href, "_blank", "noopener,noreferrer"); } catch (e) {}
      });
    }
    // Capture-phase so dock/overlays cannot swallow the name tap
    document.addEventListener(
      "click",
      function (ev) {
        var t = ev.target;
        if (!t || !t.closest) return;
        if (t.closest("#aboutTravelerClose") || t.closest(".about-traveler-close")) {
          ev.preventDefault();
          ev.stopPropagation();
          setAboutOpen(false);
          return;
        }
        if (t.closest("#aboutTravelerHit") || t.closest(".person-name-hit")) {
          ev.preventDefault();
          ev.stopPropagation();
          var face = document.getElementById("travelerFace");
          var open = !(face && face.classList.contains("is-about-open") && (aboutPanel && aboutPanel.getAttribute("data-info-key") === "traveler"));
          if (face && face.classList.contains("is-about-open") && aboutPanel && aboutPanel.getAttribute("data-info-key") !== "traveler") {
            setAboutOpen(true, "traveler");
            return;
          }
          setAboutOpen(open, "traveler");
          return;
        }
      },
      true
    );
    // When opening details, close about
    if (typeof setDetailsOpen === "function") {
      var _setDetailsOpenAbout = setDetailsOpen;
      setDetailsOpen = function (open) {
        if (open) setAboutOpen(false);
        _setDetailsOpenAbout(open);
      };
    }
    if (typeof setFace === "function") {
      var _setFaceAbout2 = setFace;
      setFace = function (face) {
        if (face !== "traveler") setAboutOpen(false);
        _setFaceAbout2(face);
      };
      if (window.__tcardNav) window.__tcardNav.setFace = setFace;
    }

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
