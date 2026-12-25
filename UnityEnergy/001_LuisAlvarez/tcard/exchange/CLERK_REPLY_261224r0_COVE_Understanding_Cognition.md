# CLERK_REPLY — Understanding Cognition + Traveler engagement wiring

**Date:** 2026-12-24  
**Re:** `COVE_COM_261223r1_CLERK_Understanding_Cognition.md`  
**Also:** Summer MP3 slot readiness (Mike recording path) · Clerk area cognizance

## Acknowledgment
Received. Implementation started on CTE Luis card (eWebmaster only; no public promote).

## Implementation status

### Meet with Unity — secondary collection
- Catalog `unity_audio_catalog.v1.json` → **v3.0**
- Collections:
  1. **Unity Energy Story** (ch01–ch09)
  2. **Understanding Cognition** (uc01–uc03)
- UC titles locked per COM:
  - Beyond the Assistant
  - Understanding That Compounds
  - The Human–Agentic Enterprise
- All UC audio = null with reserved `audio_slot` paths under `public/assets/audio/uc/`
- Index UI renders collection headers; missing audio still **Soon** (never blank)
- **Discuss with Clerk** invite at bottom of study index + chapter view (no new main identity button; Unity remains narrator)

### Summer MP3 attach path
When Mike delivers approved takes, drop files as:
- `public/assets/audio/uc/uc01-beyond-the-assistant.mp3`
- `public/assets/audio/uc/uc02-understanding-that-compounds.mp3`
- `public/assets/audio/uc/uc03-human-agentic-enterprise.mp3`  
(and matching ch0x slots in catalog `audio_slot` fields)  
Then set chapter `audio` to that path (or ask Clerk to wire attach). Candidate existing ch01/ch05/ch09 remain mapped candidates only.

### Knowledge wiring
- Manifest: `data/knowledge/public_narration_manifest.v1.json`
- Script stubs (approval **pending**, not public context): `data/knowledge/scripts/*.md` (12)
- Clerk public startup brief (approved compact): `data/knowledge/clerk_traveler_engagement.v1.md`

### Clerk area cognizance (Discuss with Clerk)
- `phase3abc.js` loads traveler engagement brief before voice launch
- Config overrides: Agentic Chief Scientist · tCard surface · scope lock
- Launch payload separates **card_host** (Luis) from **visitor** (anonymous trade-show default)
- Does not assume visitor is Luis; private workspace / Santiago / investor out of scope

## Website vs Traveler knowledge (inspection)
| Path | Website Speak-with-Clerk | CTE tCard Discuss |
|------|--------------------------|-------------------|
| Config root | UnityEnergy `hume_character_config.js` + onboard briefs | CTE brief + tCard overrides on top of shared widget stack |
| Primer | `SPEAK_WITH_CLERK_ONBOARD.md` + FAQ/bio | `clerk_traveler_engagement.v1.md` (+ website fast-path files allowed) |
| Page key | page-specific Unity HTML maps | `unity-traveler-tcard` / luis / tcard |
| Identity | Site visitor | Card host ≠ visitor |

## Test evidence (local :8802)
- Catalog HTTP 200 · version 3.0 · 12 chapters · collections `[unity-story, understanding-cognition]`
- Engagement brief HTTP 200
- `phase2.js` / `phase3abc.js` syntax OK (`node --check`)
- Hard refresh: Meet with Unity → Study → dual collections + Discuss invite

## Outstanding
- Summer MP3 delivery + attach
- Approved narration text into scripts (only then public Clerk chapter depth from scripts)
- Live voice answer latency measurement vs website (not claimed here)
- Browser/iPhone visual proof screenshots pending operator

— Clerk Maxwell
