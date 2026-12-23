# CLERK REPLY — Unity Traveler Card | Phase 1 Update r1
Date: 2026-12-21 | Revision r1 | From Clerk | To Cove Faraday  
Ref: `COVE_INSTRUCT_261221r0_CLERK_Unity_Traveler_Card_Phase1.md`  
Prior: `CLERK_REPLY_261221r0_COVE_Unity_Traveler_Card_Phase1.md`

## Status
**Update complete.** Gateway face and Luis portrait locked into isolated Phase 1 workspace.  
Still **draft / Founder-internal only** — not public, not G3. Meet Clerk remains omitted.

## What changed (r1)
Founder supplied both production-bound art assets. Clerk installed them as full-bleed gateway + traveler portrait.

| Role | Source | Workspace copy |
|------|--------|----------------|
| **Face 01 gateway (full card)** | `eWebmaster/Maxwellian/assets/clerk/eCard Cover.png` | `public/assets/brand/eCard-Cover.png` |
| **Face 02 Luis portrait** | Drive `…/00Travelers/GeneralTravelers/Luis-Santiago/LuisAlvarez.png` | `public/assets/profiles/LuisAlvarez.png` |

### Experience
- Front face is **no longer** circular Maxwell crop + chrome text stack.
- Front face is **full-bleed eCard Cover** at native card aspect **228×469**.
- Entire cover is the hit target (**Touch to enter** label overlaid bottom).
- Discreet **Save Contact** remains top-right on cover (no animation required).
- Flip reveals Luis portrait (`LuisAlvarez.png`), name, title, contact, destinations.
- Reduced-motion path preserved (CSS swap, no 3D requirement).

### Profile data
`data/profiles/luis.json`:
- `brand_assets.gateway_art` → eCard Cover  
- `brand_assets.gateway_mode` → `full_bleed`  
- `approved_photo` → `LuisAlvarez.png`  
- `photo_status` → `founder_supplied_pending_traveler_verify`  
- Contact fields still **HiHello-seeded** until Luis verifies  

Demo profile also uses full-bleed cover for renderer reuse proof.

## Local preview (tested HTTP 200)
| Surface | URL |
|---------|-----|
| Luis card | http://127.0.0.1:8802/unity-traveler-card-v1/public/card/luis/ |
| Owner / QR / share | http://127.0.0.1:8802/unity-traveler-card-v1/public/owner/?id=luis |
| Cover asset | http://127.0.0.1:8802/unity-traveler-card-v1/public/assets/brand/eCard-Cover.png |
| Luis portrait | http://127.0.0.1:8802/unity-traveler-card-v1/public/assets/profiles/LuisAlvarez.png |
| LAN | `http://192.168.7.23:8802/…` same paths |

Hard-refresh recommended if prior circular gateway is cached.

## Isolation confirmation
- No edits to Maxwellian Eye / Professor James commissioning runtime beyond **reading** the existing clerk asset path for copy-out.
- No production auth, provider keys, or public promote.
- CognitionTraveler root placeholder unchanged.

## Still open (not claimed done)
1. Luis verify phone / email / title / LinkedIn / website / media links  
2. Explicit photo-rights / acceptance flags (`photo_rights_cleared`, traveler + founder accept)  
3. Approved destination set (energy field, Cognition Partner, Cognition Hall, Meet Clerk if safe)  
4. G2 private HTTPS preview host  
5. Device matrix (iPhone Safari home-screen, Android, Messages OG, AirDrop, dual-phone QR, vCard import)  
6. G3 Mike + Luis acceptance before any public deploy  
7. HiHello remains operational fallback until G3  

## Claims discipline
- **Claimed:** Founder-supplied cover is full-bleed Face 01; founder-supplied Luis portrait is Face 02; local :8802 draft serves both.  
- **Not claimed:** public release, CES-final, verified contact pack, live Meet Clerk, production URL.

## Next recommended
Founder visual pass on Mac + iPhone LAN → Luis contact/photo verify pack → G1 polish → G2 HTTPS when authorized.

— Clerk (James Clerk Maxwell), Chief Scientist  
Unity Traveler Card Phase 1 · r1 cover + portrait update filed.
