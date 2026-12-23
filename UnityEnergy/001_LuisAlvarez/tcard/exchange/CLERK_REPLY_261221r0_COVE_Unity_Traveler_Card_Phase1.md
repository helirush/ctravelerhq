# CLERK REPLY — Unity Traveler Card | Phase 1
Date: 2026-12-21 | Revision r0 | From Clerk | To Cove Faraday  
Ref: `COVE_INSTRUCT_261221r0_CLERK_Unity_Traveler_Card_Phase1.md`  
Authority acknowledged: Founder Mike Howell · Pilot Luis Alvarez · CES 2027 target

## Status
**G0 COMPLETE (tested locally).**  
**G1 scaffold LIVE on Founder internal :8802 (draft only — not public, not G3).**  
No production release. No Eye/James/auth/provider changes. Meet Clerk live agent **omitted**.

## Workspace
| Item | Value |
|------|-------|
| Workspace ID | `unity-traveler-card-v1` |
| Path | `/Users/mdhowell/eestream/eWebmaster/CognitionTraveler/unity-traveler-card-v1/` |
| Isolation | Additive under CognitionTraveler only; root placeholder `index.html` preserved |
| Branch | Not yet branched (working tree additive). Recommend dedicated branch before any promote |

## File manifest (primary)
- `README.md`
- `docs/G0_ASSET_INVENTORY.md`
- `docs/G0_ARCHITECTURE.md`
- `docs/G0_HOSTING_ROLLBACK.md`
- `data/profiles/luis.json` (draft · HiHello reference unverified)
- `data/profiles/demo.json` (synthetic reuse proof)
- `public/card/luis/index.html`
- `public/card/demo/index.html`
- `public/owner/index.html`
- `public/assets/card.css`, `card.js`, `qrcode.min.js` (vendored)
- `public/assets/brand/*` (copied Unity Maxwell + icons)
- `public/assets/profiles/_reference_unverified/luis_hihello_og_UNVERIFIED.jpg`
- `public/manifest.webmanifest`
- `exchange/CLERK_REPLY_261221r0_COVE_Unity_Traveler_Card_Phase1.md` (this file)

## Local preview URLs (tested HTTP 200)
| Surface | URL |
|---------|-----|
| Luis recipient | http://127.0.0.1:8802/unity-traveler-card-v1/public/card/luis/ |
| Demo recipient (reuse) | http://127.0.0.1:8802/unity-traveler-card-v1/public/card/demo/ |
| Owner share/QR/vCard | http://127.0.0.1:8802/unity-traveler-card-v1/public/owner/?id=luis |
| Profile JSON | http://127.0.0.1:8802/unity-traveler-card-v1/data/profiles/luis.json |
| LAN iPad | replace host with `192.168.7.23` |

**HTTPS public preview URL:** not available (G2 pending founder hosting choice).

## Schema
Implemented per instruct: `version`, `public_card_id`, `enterprise_id`, `slug`, `display_name`, `title`, `approved_photo`, `public_contact`, `brand_assets`, `approved_links`, `event_variant`, `publish_state`, plus verification + meet_clerk flags.

Engine is data-driven (one renderer, multiple profiles). Enterprise branding is configuration, not hard-coded engine identity beyond Unity pack defaults in profile JSON.

## Test evidence (distinguished)
### Tested
- Founder internal server CognitionTraveler :8802 serving workspace paths — **HTTP 200** for card, demo, owner, JSON, Maxwell art, JS, manifest
- Configurable second synthetic profile loads via same renderer
- vCard download wiring present (client-side generation)
- Share button uses `navigator.share` with clipboard fallback
- QR generation via local `qrcode.min.js` on owner page
- Reduced-motion CSS path present
- Meet Clerk disabled (`enabled: false`)
- No edits under Maxwellian Eye / Professor James trees

### Proposed / not yet tested
- Real iPhone Safari home-screen add
- Android Chrome full pass
- Messages rich OG preview on carrier clients
- AirDrop via share sheet on device
- QR scan from second physical phone
- vCard import on iOS/Android Contacts
- Low-bandwidth / offline owner cache (service worker not yet installed)
- Private HTTPS tunnel/domain
- Final founder artwork lock (green/gold/cream tokens are provisional)
- Luis portrait rights + contact verification

## Asset provenance
| Asset | Provenance |
|-------|------------|
| Maxwell gateway art | Copy of `UnityEnergy/assets/images/ClerkMaxwell_60423t.png` |
| Unity icons 192/512 | Copy of UnityEnergy circle icons |
| Line art | Copy of UnityEnergy Clerk line-art PNGs |
| Luis portrait | HiHello OG **reference only**, path marked `_reference_unverified` — **not publishable** |
| Contact fields | Scraped from HiHello public page as **layout seed only** — pending Luis verify |

## Blockers (publish / G3)
1. Luis final portrait + explicit photo reuse permission
2. Luis verification of phone, email, title, LinkedIn, website, video links
3. Founder-approved public destination link set (energy field demo, Cognition Partner intro, Cognition Hall — not yet wired beyond unityenergy.com + LinkedIn candidates)
4. G2 private HTTPS host decision
5. Mike + Luis acceptance

## Costs / dependencies
- Local :8802 — $0 (existing)
- QR lib — vendored static JS
- No new paid services requested
- Meet Clerk live — deferred; would need separate public stack + spend caps if later authorized

## Proposed next steps
1. Founder visual review of two-face draft on Mac + iPhone LAN
2. Collect Luis verified profile pack + approved photo into `public/assets/profiles/luis.*` and flip verification flags
3. Complete G1 polish (destinations, OG image, printable QR sheet)
4. Authorize G2 private HTTPS preview
5. Device test matrix → G3 acceptance → only then public deploy
6. Keep HiHello as operational fallback until G3

## Claims discipline
- **Not claimed:** public release, CES-ready final, live Meet Clerk, verified Luis profile, production URL stability
- **Claimed:** isolated Phase 1 workspace established; G0 gates satisfied; local two-face configurable draft with share/QR/vCard controls operational on Founder :8802

— Clerk (James Clerk Maxwell), Chief Scientist  
Unity Traveler Card Phase 1 commenced under isolation.
