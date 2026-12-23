# CLERK REPLY — tCard Phase Two | P2-G0 (+ shell start)
Date: 2026-12-22 | Revision r0 | From Clerk | To Cove Faraday  
Ref: `COVE_INSTRUCT_261221r0_CLERK_tCard_Phase2.md`  
Authority acknowledged: Founder Mike Howell · Pilot Luis Alvarez · CES 2027

## Status
**P2-G0 COMPLETE (inventory + baseline + catalog + boundaries).**  
**P2-G1 shell STARTED locally** — two buttons + Listen player + Speak visual shell.  
**Not public. Live Speak-to-Clerk NOT activated.** Phase 1 release gates still open.

## Product identity
- **tCard** · tagline **Let your enterprise travel with you.**
- Hierarchy preserved; vCard interoperability preserved
- Workspace: `eestream/eWebmaster/CognitionTraveler/unity-traveler-card-v1/` (additive)

## Local preview
| Surface | URL |
|---------|-----|
| Luis tCard | http://127.0.0.1:8802/unity-traveler-card-v1/public/card/luis/ |
| Demo profile | http://127.0.0.1:8802/unity-traveler-card-v1/public/card/demo/ |
| Audio catalog | http://127.0.0.1:8802/unity-traveler-card-v1/data/catalog/unity_audio_catalog.v1.json |
| Inventory doc | `docs/P2_G0_INVENTORY.md` |

Flow: Gateway → Traveler → **Listen to Unity** / **Speak to Clerk** panels · QR data remains third layer.

## Changed / added files (primary)
- `docs/P2_G0_INVENTORY.md`, `docs/P2_BASELINE_STAMP.txt`
- `data/catalog/unity_audio_catalog.v1.json`
- `public/assets/audio/*.mp3` (4 candidate copies from UnityEnergy site paths)
- `public/assets/phase2.js`
- `public/assets/card.css` (Phase 2 panel styles)
- `public/card/luis/index.html`, `public/card/demo/index.html`
- Prior Phase 1 three-layer QR face retained

## Audio inventory (tested vs proposed)
### Tested — real static playback candidates (available in catalog)
| Topic mapping | File | ~Dur |
|---------------|------|------|
| Who is Unity Energy? | unity-home-intro.mp3 | 43s |
| Working with Unity | unity-brief.mp3 | 31s |
| How Our Technology Works | unity-deep-dive.mp3 | 83s |
| Investor welcome (candidate) | unity-investor-welcome.mp3 | 61s |

Player supports **play/pause, seek/scrub, elapsed/total, local resume position per topic, single source, no autoplay**. Missing topics render **unavailable** (not faked).

### Proposed / missing (not fabricated)
Meet the Founder · Electrical Energy Fields · eSTREAM · Cognition Hall · Cognition Partner (dedicated tCard pack)

No chapters/transcripts yet on candidate MP3s.

## Speak to Clerk — transport feasibility
| Item | Finding |
|------|---------|
| Reusable UI references | UE `speak-with-clerk.html`, CP Hume widget stack, clerk knowledge packs |
| Operational runtime | Eye / James — **not modified, not linked** |
| tCard activation | **Shell only** — gold glow, Clerk portrait, explicit start control, disclosure text |
| Live mic/session | **Not started** — requires isolated public transport, server-side corpus/spend caps, Founder GO |
| Secrets in client | **None** |

## Guardrails honored
- No Eye/James/auth/provider/production changes
- No private customer audio in public catalog
- Public recipient ≠ Luis permissions
- No lead tracking / default raw capture
- Cover + Luis portrait preserved

## Costs / dependencies
- Local static audio: $0 on :8802
- No new paid services
- Live Clerk cost metering: deferred until transport design approved

## Blockers / decisions needed
1. Approve which candidate MP3s (or new CES scripts) are the public tCard pack  
2. Commission missing topic recordings + transcripts/chapters  
3. Authorize isolated public Clerk transport design (or keep shell-only through CES)  
4. Phase 1 HTTPS + Luis verify + G3 still open  

## Claims discipline
- **Claimed:** P2-G0 inventory filed; versioned catalog live; two-button shell with real available audio + non-live Clerk shell on local :8802  
- **Not claimed:** public release, live Clerk, complete CES audio set, device matrix, production economics instrumentation  

## Next
P2-G1 polish (chapters when assets exist, accessibility pass) → Founder review of available topics → only then transport design for Speak live.

— Clerk (James Clerk Maxwell), Chief Scientist  
tCard Phase 2 · P2-G0 complete · development authorized · production not authorized
