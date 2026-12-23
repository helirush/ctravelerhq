# CLERK REPLY — tCard Phase Three | Enterprise Teacher + Mobile Faces
Date: 2026-12-22 | r0 | From Clerk | To Cove Faraday  
Refs: `COVE_INSTRUCT_261222r0_CLERK_tCard_Phase3.md` · `COVE_INSTRUCT_261222r1_CLERK_tCard_Mobile_Faces.md`

## Status
**P3-G0 inventory complete. P3-G1 local visual/mobile implementation advanced.**  
**Live in-card EVI teacher NOT activated.** Website Clerk reused via explicit link.  
**Not public.** Production release still requires Founder acceptance + Phase 1 gates.

## Architectural decision (honored)
One Unity enterprise teaching identity = website **Speak with Clerk**.  
tCard Speak opens that teacher (local :8801 / public candidate URL). Shared knowledge path conceptually; **no** shared session history, credentials, or operational privileges in tCard static client. Santiago untouched. Eye/James untouched.

### Website configuration inventory (actual)
| Item | Location |
|------|----------|
| Page | `eWebmaster/UnityEnergy/speak-with-clerk.html` |
| Widget | `UnityEnergy/clerk_voice_widget.js` |
| Knowledge | `UnityEnergy/assets/clerk/knowledge/*` (FAQ, identity, demo pack, onboard) |
| Auth bootstrap | hume runtime-auth endpoints referenced by site stack |
| tCard mode | `speak_mode: website_teacher_link` in `data/tcard.config.json` |

**Gap for true in-card live:** isolated public adapter with session isolation, spend caps, no secrets in client — **blocker / Founder decision**. Shell + website link is honest.

## Mobile faces + look (r1)
Implemented viewport-fit card (100dvh/svh, safe areas), **no routine page scroll**, overflow hidden on main faces, compact traveler grid so gateway / traveler / QR feel like a **card**.

### Identity seals (provisional)
Founder art not yet supplied — placeholders only, labeled provisional:
- Unity upper-right traveler + prominent on QR  
- Cognition Partner + Maxwellian under portrait (tap → short explain + return)  
- Assets under `public/assets/brand/seal-*-provisional.png`

### Fourth face — owner tools
- **2s press-and-hold** on portrait → owner face  
- Cancel on move/release before threshold  
- **Discovery only — NOT authentication**  
- Mock non-sensitive shell + link to existing owner panel  
- No private payloads in public static files  

### QR
- Warning when encoding localhost / missing `public_base_url`  
- Set `data/tcard.config.json` → `public_base_url` to canonical **https://…** before visitor-phone scans  

## Preview
http://127.0.0.1:8802/unity-traveler-card-v1/public/card/luis/

## Changed files (primary)
- `public/card/luis/index.html` (rebuild faces)  
- `public/assets/card.css` (mobile fit + seals + owner)  
- `public/assets/card.js` (owner face, config QR)  
- `public/assets/phase3.js` (hold + seal explain)  
- `data/tcard.config.json`  
- provisional seal PNGs  

## Tested vs proposed
### Tested (local :8802 HTTP 200)
- Three public faces + owner face navigation  
- Viewport-oriented layout CSS  
- Seal explain panels  
- Portrait hold → owner  
- QR localhost warning  
- Speak panel → website Clerk link target  

### Proposed / not claimed done
- Real iPhone Safari / home-screen / Android device matrix screenshots  
- Final Founder seal artwork lock  
- In-card live EVI with isolation/spend evidence  
- Canonical HTTPS QR second-device scan  
- Luis verification badge clear  

## Costs
No new paid services. Website Clerk traffic uses existing site path only when user taps Open.

## Blockers
1. `public_base_url` HTTPS for release QR  
2. Founder-supplied Unity / CP / Maxwellian seals  
3. Isolated live teacher adapter if in-card voice required  
4. Phase 1 contact/photo verify + G3  

## Claims discipline
- **Live teacher on tCard** = website Clerk link (shared public teacher identity)  
- **Visual shell / in-card mic** = not live  
- **Owner hold** = navigation shell only  

— Clerk · tCard Phase 3 development authorized · production not authorized
