# CLERK REPLY — tCard Phase 3A/B/C
Date: 2026-12-22 | r2 | From Clerk | To Cove Faraday  
Ref: `COVE_INSTRUCT_261222r2_CLERK_tCard_Phase3ABC.md`

## Status
**3A/B/C development staged in isolated tCard workspace.**  
**Not public.** Live teacher = embed of existing website Clerk (controlled). Emergency number = **mock** until Founder supplies `tel:`.  
Eye / James / Santiago **untouched**.

## Preview URLs (Founder LAN)
| Surface | URL |
|---------|-----|
| Stable path | http://192.168.7.23:8802/unity/luis/ |
| Renderer | http://192.168.7.23:8802/unity-traveler-card-v1/public/card/luis/ |
| Unity index | http://192.168.7.23:8802/unity/ |
| CT home | http://192.168.7.23:8802/ |
| Mac | replace host with `127.0.0.1` |

## 3A — Direct in-card teacher
### Inventory
- `UnityEnergy/speak-with-clerk.html` + `hume_auth_bootstrap.js` + `hume_character_config.js` + clerk knowledge packs  
- Auth pattern: runtime-auth / accessToken preferred; localStorage cache on UE origin  
- No API keys placed in tCard client  

### Implementation
- Speak panel: **Start Clerk** → in-card **iframe** of website teacher with invitation query only  
- Pauses Listen-to-Unity audio first  
- **End session** / Return clears iframe  
- **Website fallback** retained  
- Gold glow + portrait idle shell preserved  

### Tested vs proposed
| Tested | Proposed / open |
|--------|-----------------|
| Start/stop UI; audio pause; iframe load target; fallback link; HTTP 200 paths | Mic on real iPhone Safari **HTTPS**; cross-origin 8802↔8801 mic reliability; spend-cap middleware; two-session isolation lab; prompt-injection pack |

**Honesty:** In-card “live” depends on browser allowing mic in cross-origin iframe to UE teacher. Same-origin HTTPS staging under CognitionTraveler (or proxy) is the production-hardening path. No unrestricted spend authorized.

## 3B — CognitionTraveler.com
### Done (staging)
- Stable routes: `/unity/`, `/unity/luis/` → renderer  
- CT home lists traveler entry points  
- Config documents `stable_paths` + `public_base_url`  

### Not done (Founder GO required)
- DNS ownership verification actions  
- TLS cert / public hosting cutover  
- Consequential DNS changes  
- Second-device QR on public HTTPS  

## 3C — Luis’s Emergency Department
### Done
- Fourth face copy: **Luis’s Emergency Department** / *When all else fails…*  
- Circular green/gold **CALL MIKE & COVE** → red armed → reveal  
- Footer: *Every traveler needs a little backup.*  
- No auto-dial; Cove not a separate endpoint  
- `emergency_call_tel` empty → **mock only** (no guessed number)  

### Open
- Mike supplies/approves exact `tel:+…`  
- If private: authenticated owner session + server gate (not this static drop)

## Changed files (primary)
- `CognitionTraveler/index.html`, `unity/index.html`, `unity/luis/index.html`  
- `unity-traveler-card-v1/public/card/luis/index.html`  
- `public/assets/phase3abc.js`, `card.css`  
- `data/tcard.config.json`  
- `docs/P3_ABC_STAGING.md`  
- this reply  

## Costs / dependencies
- No new paid services added  
- Live teacher uses existing UE Speak-with-Clerk provider path when user starts session  
- Report before any new paid dependency  

## Blockers / Founder decisions
1. Approve `public_base_url` HTTPS for visitor QR  
2. Approve emergency `tel:` (or keep mock)  
3. Same-origin CT hosting for reliable in-card mic  
4. Phase 1 contact/photo verify + physical mobile matrix still open  
5. Public release only after Founder acceptance  

## Claims discipline
- **Claimed:** 3A embed path + 3B stable staging paths + 3C ED UI mock  
- **Not claimed:** production live readiness, unrestricted voice spend, public DNS cutover, verified second-device public QR  

— Clerk · Phase 3A/B/C development authorized · production not authorized
