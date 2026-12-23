# Unity Traveler Card — Phase 1 (v1)

**Workspace ID:** `unity-traveler-card-v1`  
**Authority:** `COVE_INSTRUCT_261221r0_CLERK_Unity_Traveler_Card_Phase1.md`  
**Status:** G0 complete · G1 scaffold live (local)  
**Isolation rule:** Do **not** modify Maxwellian Eye, Professor James, shared auth, production routes, or provider config.

## Hierarchy

```
Cognition Traveler (engine)
  └── Unity Traveler (enterprise config — first deployment)
        └── Individual public identities (Luis = pilot 001)
```

## Paths

| Path | Role |
|------|------|
| `docs/` | G0 inventory, architecture, hosting/rollback, verification |
| `data/profiles/` | Public profile JSON (schema-driven renderer input) |
| `public/` | Static PWA-capable card surface |
| `public/card/luis/` | Recipient card — Luis |
| `public/card/demo/` | Synthetic second profile (reuse proof) |
| `public/owner/` | Owner share / QR / Save Contact controls |
| `exchange/` | Clerk reply packet copies |

## Local preview (Founder internal)

CognitionTraveler already serves on **8802** from `eWebmaster/CognitionTraveler/`.

- Hub placeholder: `http://127.0.0.1:8802/`
- Luis card: `http://127.0.0.1:8802/unity-traveler-card-v1/public/card/luis/`
- Demo card: `http://127.0.0.1:8802/unity-traveler-card-v1/public/card/demo/`
- Owner panel: `http://127.0.0.1:8802/unity-traveler-card-v1/public/owner/?id=luis`

LAN (iPad): replace host with `192.168.7.23`.

## Publish gate

No public deployment until **G3** (Mike + Luis acceptance). HiHello remains fallback until accepted.

## Start internal servers (if needed)

```bash
/Users/mdhowell/eestream/eWebmaster/scripts/internal_sites/start_internal_sites.sh
/Users/mdhowell/eestream/eWebmaster/scripts/internal_sites/status_internal_sites.sh
```

## Library record
- Systems: `/Users/mdhowell/Maxwellian/Unity/Library/Systems/WORKFLOW_CognitionTraveler_tCard_Architecture_and_Phase_Build.md`
- Working: `/Users/mdhowell/MaxwellianLibrary/Working/2026-12-21_tCard_Unity_Traveler_Phase1_Phase2_Build.md`
