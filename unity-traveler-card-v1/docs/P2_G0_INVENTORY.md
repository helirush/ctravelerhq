# tCard Phase 2 — P2-G0 Inventory

**Date:** 2026-12-22  
**Authority:** `COVE_INSTRUCT_261221r0_CLERK_tCard_Phase2.md`  
**Workspace:** `unity-traveler-card-v1`

## Baseline / rollback
- Baseline stamp: `docs/P2_BASELINE_STAMP.txt`
- Additive only under CognitionTraveler `unity-traveler-card-v1/`
- Rollback: remove Phase 2 panels/JS/catalog/audio copies; Phase 1 three-layer card remains
- Do **not** modify Maxwellian Eye, Professor James, production auth/providers

## Product continuity preserved
- Full-bleed eCard Cover · Luis portrait · pixel reveal · three layers (gateway / traveler / QR)
- Save Contact · QR · share URL · reduced motion · demo profile reuse

## Audio inventory (reusable)

### Copied into tCard preview (real static files)
| File | ~Duration | Source |
|------|-----------|--------|
| `unity-home-intro.mp3` | 43s | `UnityEnergy/assets/audio/` |
| `unity-brief.mp3` | 31s | same |
| `unity-deep-dive.mp3` | 83s | same |
| `unity-investor-welcome.mp3` | 61s | investor-center audio |

**Status:** `candidate_existing_site_asset` — already on UnityEnergy site paths; **not** newly authored; still need Founder pack approval for public tCard CES set.

### Also found (not copied / not mapped yet)
- FosterFarms customer how-to / site overview MP3s (customer-private — **not** for public tCard)
- `eAudio/UnitySpeak/` CognitionPartner page1–5 narrations + Clerk voice tests
- Curl welcome Cognition Hall MP3 under Maxwellian assets (needs rights/scope review)

### Missing vs Cove candidate topic list
| Topic | Status |
|-------|--------|
| Meet the Founder | missing dedicated approved short |
| Understanding Electrical Energy Fields | missing |
| Unity eSTREAM | missing |
| Cognition Hall | missing short public pack |
| Cognition Partner | CP page MP3s exist off-path; not approved for tCard pack |

## Clerk / voice transport inventory
| Asset | Path | Notes |
|-------|------|-------|
| Speak-with-Clerk page | `UnityEnergy/speak-with-clerk.html` | public demo surface |
| Clerk knowledge packs | `UnityEnergy/assets/clerk/knowledge/` | FAQ, identity, demo pack, onboard |
| CP Hume widget stack | `CognitionPartner/.../assets/unity/clerk/` | `clerk_voice_widget.js`, `clerk_hume_config.json`, `hume_auth_bootstrap.js` |
| Operational runtime | Maxwellian Eye / James | **DO NOT wire tCard into this** |

### Transport feasibility (P2-G0 judgment)
- **Live public Speak-to-Clerk on tCard is NOT activated.**
- Existing Hume/EVI paths appear tied to site configs that may expose operational coupling if reused naively.
- **P2-G0 decision:** ship **visual Clerk shell only** (non-live), labeled preview; no mic auto-start; no secrets in tCard client.
- Safe isolated public transport with spend caps + corpus separation = **blocker / Founder decision** before P2-G2 live.

## Knowledge / permission boundaries
- Public recipient must never inherit Luis permissions
- No Exchange, terminal, private customer, unrestricted library
- tCard client: no API keys
- Clerk role on card: enterprise SME only (not Santiago Cognition Partner)

## Costs
- Static Listen audio: hosting/bandwidth only (local :8802 = $0)
- Live Clerk: not enabled; would need model + audio unit metering + caps (see Agentic Operating Economics instruct) before external activation
- No new paid services requested in P2-G0

## Gaps summary
1. CES topic pack incomplete (several titles missing approved audio)
2. No transcripts/chapters yet on candidate MP3s
3. Live Clerk public isolation not proven — shell only
4. Phase 1 HTTPS / device matrix still open
5. Luis contact verify + photo rights still open from Phase 1
