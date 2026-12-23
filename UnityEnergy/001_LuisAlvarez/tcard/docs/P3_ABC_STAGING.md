# tCard Phase 3A/B/C Staging Notes

**Instruct:** `COVE_INSTRUCT_261222r2_CLERK_tCard_Phase3ABC.md`  
**Date:** 2026-12-22

## 3A — In-card teacher
- **Identity:** Unity website Speak with Clerk (`eWebmaster/UnityEnergy/speak-with-clerk.html` + hume bootstrap/runtime-auth on UE host)
- **tCard activation:** `Start Clerk` loads that page in an in-card iframe with invite query (`from=tcard&enterprise=unity&traveler=luis`)
- **Audio:** Unity Listen pauses before start
- **Stop/Return:** iframe cleared (`about:blank`)
- **Fallback:** Website fallback link
- **Secrets:** none in tCard static files; tokens via UE runtime-auth if page requests them
- **Risk:** cross-origin iframe mic on mixed ports (8802 vs 8801) may be limited by browser; production wants same-origin HTTPS under CognitionTraveler or reverse proxy
- **Not done:** dedicated spend-cap middleware on CT host; multi-session load test evidence pack

## 3B — CognitionTraveler.com paths (staging on :8802)
| Path | Role |
|------|------|
| `/` | CT home |
| `/unity/` | Unity enterprise traveler index |
| `/unity/luis/` | Stable Luis tCard entry → renderer |
| `/unity-traveler-card-v1/public/card/luis/` | Direct renderer |

**LAN test:** `http://192.168.7.23:8802/unity/luis/`  
**Public:** set `public_base_url` to `https://cognitiontraveler.com` (or actual) after DNS/TLS Founder GO  
**DNS:** not modified by this commission  

## 3C — Emergency Department
- Portrait hold 2s → fourth face
- CALL MIKE & COVE → red/armed → reveal
- `emergency_call_tel` empty → mock only
- No auto-dial; Cove not a separate callable endpoint
