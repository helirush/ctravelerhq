# CLERK THREAD — Unity Traveler tCard (Luis) · CTE UI / Voice / Examples
**Date (UTC):** 2026-12-24 00:46  
**Thread role:** Continuity handoff for Oz/Clerk on Luis Alvarez Traveler eCard  
**Dev SoT:** `/Users/mdhowell/eestream/eWebmaster/CognitionTraveler/unity-traveler-card-v1/`  
**Do not edit:** `/Users/mdhowell/uewebsite/` without explicit promote  
**Staging serve:** `http://127.0.0.1:8802/unity/luis/` (or card path under unity-traveler-card-v1)  
**Secure mic / voice tests:** prefer `127.0.0.1` or HTTPS — not bare `http://192.168.x`

---

## Product intent (binding)
- Public **Unity Energy Traveler ID / CTE** card for **Luis Alvarez**
- Faces: Gateway → Traveler → QR / ED / panels
- **Speak with Clerk stays in-card** (Energy Story / `clerk_voice_widget` pattern) — never full-page snap to Unity website stamp
- **Meet with Unity** = company education shelf (chapters + examples), not a blank list
- **Traveler details** = contact drawer (phone/email/LinkedIn/X/Exchange)
- **Exchange (guest)** = **email only** until Traveler membership unlocks partner/agent path
- Governance: build in eWebmaster; Maxwellian/eStream layers separate; no Eye/James/prod secrets in client

---

## What this thread delivered

### Gateway (page 1)
- Replaced full-bleed placeholder cover with cream gradient + **UnityTraveler-Pg1Maxwell** art
- Quote under art (italic): *Understanding begins where measurement meets curiosity.*
- Attribution upright: **— A MAXWELLIAN PRINCIPLE —**
- Art sized/shifted (+20%, +50px); quote/attr +10% and moved with art
- Save Contact + Touch to enter retained
- Profile `brand_assets.gateway_art` points at cache-busted Maxwell PNG

### Traveler face (page 2) identity & chrome
- Background: `UnityTravelerBackground` fit **100%×100%** to card perimeter
- Removed upper-left “Unity Energy / Traveler ID Information” text; Unity seal kept top-right
- Luis portrait: new art; **no green/gold platform** under photo (art has own rim)
- CP + Maxwellian corner seals: new button art; size iterated (locked `!important` was the earlier “nothing changed” bug); currently ~**75px** with outward/up nudges
- Portrait+seals group lifted; seals further out/up
- Name centered large; gold title **pill removed** → thin divider under name; title plain uppercase
- Name/title/partner spacing iterated; divider length ~130% of name; stack raised under portrait
- Agentic Partner: Times italic, “Agentic Partner: Santiago”
- Hold-portrait hint **removed**
- Contacts moved into **Traveler details** drawer (not always on face)
- Meet with Unity / Discuss with Clerk → **cream-gold pills** matching Traveler Details / Save Contact
- Footer: **Save Contact**, **Traveler Data** (was QR data), **Back to Gateway** (underline removed; soft hover)
- Shared hover/press on cream pills

### Traveler details drawer
- Button same width language as Save Contact
- Opens flush under **Luis name line**; hides **COO title + Santiago** while open; fills to bottom
- Contents: phone, email, LinkedIn, X, Exchange (trio equal)
- Exchange icon: **three bars** on same circular pad (no circle-in-icon / no check)
- Top X close removed; **Close details** only
- Gold cream panel language (not green wash)
- Phone/email rows nudged down 10px

### Exchange (Luis ↔ Santiago)
- Full inquiry sheet (not “under development” dead end)
- Guest path: **email only**
  - Name + message → **Open mail draft & send** → `luis@unityenergy.com`
  - Hit Send in mail app
- **Partner exchange · members only** locked; explains membership required
- Badge: Email only · guest path
- Future: MMS alert path noted, not wired

### Meet with Unity
- Root cause of blank list earlier: missing `#muChapterList` (fixed; 9 chapters + fallback)
- Home no longer wall-of-chapters / page scrollbar
- Four entry pills:
  1. **Study with Unity** → 9-chapter shelf + player (Listen/Soon)
  2. **Review Examples with Unity** → thumbnail gallery
  3. **Explore Opportunities** → placeholder shelf
  4. **Investor Resources** → gated placeholder (investor audio stays excluded from public catalog)
- Study drawer: chapters list scrollbar chrome hidden

### Review Examples gallery (4 studies)
Assets under `public/assets/examples/` + catalog `data/catalog/unity_examples_catalog.v1.json`:
1. **2500 Energy Field Behavior** — GIF (`12moComposite_…gif`)
2. **5-unit Showcase** — MP4
3. **MPTS Energy Field Tuner** — PNG iso
4. **Tuned and Untuned Energy Fields** — toggle UnTuned ↔ Tuned PNGs
- Thumbnail grid → one study at a time
- Viewer **full Meet card** until **Exit** (grid/header hidden)
- GIF + Tuned/UnTuned: **landscape long-view** (90° in portrait + “Rotate iPhone” hint; natural fill in landscape; orientation.lock best-effort)

### Clerk voice (status from thread + prior continuity)
- Must stay in-card; Energy Story widget pattern
- SELECT/live path was fragile (chrome kill vs session); prefer soft-hide modal, secure context
- CT HTTPS :8442 was not reliably up earlier; test mic on 127.0.0.1
- Not the focus of the latest UI polish stretch — do not regress in-card rule

### ED / Workspace (prior + still in tree)
- ED: Mike `561-212-0822`, hold ~3.5s, CALL MIKE & COVE
- Gate2 workspace present (vendors/notes/ED); long-press/workspace rules per latest Founder direction in prior summaries

---

## Key paths
```
unity-traveler-card-v1/
  public/card/luis/index.html
  public/assets/card.css
  public/assets/card.js
  public/assets/phase2.js
  public/assets/phase3.js
  public/assets/phase3abc.js
  public/assets/examples/*          # gallery media
  public/assets/brand/*             # Maxwell gateway, seals, background
  public/assets/profiles/LuisAlvarez-*.png
  data/profiles/luis.json
  data/catalog/unity_audio_catalog.v1.json
  data/catalog/unity_examples_catalog.v1.json
  data/tcard.config.json
  exchange/                         # CLERK replies + this thread
```

---

## Open / next (not finished in this thread)
1. Founder GO: public HTTPS QR, full VO scripts for remaining Meet chapters
2. Traveler membership unlock for partner/agent Exchange (copy→transmit)
3. Wire real X URL + Santiago exchange URL when approved
4. Explore Opportunities / Investor Resources real content
5. Example gallery: more studies; Cove icons; eStream landscape reports
6. Validate landscape studies on physical iPhone Safari
7. Clerk live voice SELECT reliability + CT HTTPS if LAN phone mic needed
8. Gate3 Drive folder work only on explicit GO

---

## Paste block for NEW thread (give to Clerk first message)
```
CLERK HANDOFF — continue Luis Unity Traveler tCard (CTE).
Read exchange file: CLERK_THREAD_*_Unity_Traveler_tCard_Luis_CTE_UI_Voice_Examples.md
Workspace: /Users/mdhowell/eestream/eWebmaster/CognitionTraveler/unity-traveler-card-v1/
Serve/test: http://127.0.0.1:8802/unity/luis/
Rules: eWebmaster only; no uewebsite without promote; Speak stays in-card; Exchange guest = email only.
Latest state: Gateway Maxwell+principle; Traveler cream UI + details drawer; Meet home 4 pills; Examples gallery 4 studies full-card viewer; landscape force on field GIF + tuned/untuned; seals/portrait/background done.
Continue from Founder next instruct without rebuilding solved UI.
```

— Clerk
