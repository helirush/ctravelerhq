# G0 — Asset Inventory

**Date:** 2026-12-21  
**Agent:** Clerk  
**Workspace:** `unity-traveler-card-v1`

## Surfaces (do not break)

| Surface | Port | Root | Notes |
|---------|------|------|-------|
| FounderHub | 8800 | `scripts/internal_sites/hub` | leave intact |
| UnityEnergy | 8801 | `eWebmaster/UnityEnergy` | brand source only (copy out) |
| CognitionTraveler | 8802 | `eWebmaster/CognitionTraveler` | **card host root**; placeholder `index.html` preserved |
| CognitionPartner | 8803 | `cpwebsite-rev2` | approved public links only later |
| CognitionExchange | 8804 | CECenter | Exchange only — not card runtime |
| Maxwellian | 8805 | `eWebmaster/Maxwellian` | **Eye / Professor James live here — DO NOT MODIFY** |
| Enterprise | 8765 | eWebmaster root | leave intact |

## Brand assets copied into workspace

Copied from `UnityEnergy/assets/images/` into `public/assets/brand/`:

| File | Use |
|------|-----|
| `ClerkMaxwell_60423t.png` | Face 01 gateway portrait (Professor Maxwell) |
| `Clerk-LineART-accent-composite-3layer.png` | optional line-art accent |
| `Clerk-LineARTr2.png` | optional line-art accent |
| `unity-icon-circle-192.png` | PWA / home-screen icon |
| `unity-icon-circle-512.png` | PWA / home-screen icon |
| `maxwellian.png` | secondary mark |

## Missing / pending founder decision

| Asset | Status |
|-------|--------|
| Final Unity green/gold/cream lock tokens for card chrome | provisional CSS tokens set; founder may refine |
| Official UElogo in active tree | only found under UnityEnergy `zARCHIVE` — need approved logo export |
| Luis approved portrait (rights-cleared) | **BLOCKER for publish** — HiHello OG held as `_reference_unverified` only |
| Luis verified phone/email/title/LinkedIn/website/video links | **pending Luis verify** (HiHello reference captured) |
| OneDrive `BusinessCardART` | directory empty |
| Printable QR kit artwork | not started (G1/G2) |
| Public Meet Clerk safe pack | optional; omit live agent until separate safe stack |

## Reference only (not approved for publish)

- HiHello card: `https://hihello.com/p/83c6dbda-6ff4-4a3d-bfe1-fdfb42688043`
- OG image cached: `public/assets/profiles/_reference_unverified/luis_hihello_og_UNVERIFIED.jpg`
- HiHello-visible fields (UNVERIFIED until Luis/Mike sign-off):
  - Name: Luis Alvarez
  - Title: COO @ Unity Energy
  - Email (page scrape): `luis@unityenergy.com`
  - Phone (page scrape): `+1 321 431 5322`
  - LinkedIn: `https://linkedin.com/in/luis-alvarez-183559`
  - Website: `https://unityenergy.com/`
  - Two LinkedIn activity/video-style posts present on card

## Isolation confirmation

- No edits under `eWebmaster/Maxwellian/eye`, `professor-james`, `ProfessorJames`, or `data/eye`
- No production auth / provider key changes
- Card lives only under `CognitionTraveler/unity-traveler-card-v1/`
