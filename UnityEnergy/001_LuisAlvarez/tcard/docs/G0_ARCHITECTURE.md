# G0 — Technical Architecture

## Product hierarchy

1. **Cognition Traveler** — universal digital identity engine (renderer + sharing + schema)
2. **Enterprise configuration** — first: **Unity Traveler** brand pack
3. **Individual public identity** — pilot: Luis Alvarez (`slug: luis`)

Future enterprise packs (USSI, general Cognition Traveler) are out of Phase 1 scope.

## Runtime shape

- Small **static HTTPS-capable web app / PWA**
- Manifest + home-screen icons
- Optional service worker later (owner QR/contact cache) — stub reserved, not required for G0/G1 local
- Lightweight JS enhancement only
- **No App Store app**, no proprietary Bluetooth, no NameDrop claim
- Public card: **no login**
- Edit/publish: authorized operator only (out of band for Phase 1; profiles are files in repo)

## URL model

| Role | Proposed path |
|------|----------------|
| Stable recipient card | `/card/{slug}` → e.g. `/card/luis` |
| Owner controls | `/owner/?id={slug}` |
| Event variant | query `?e=ces2027` (non-identifying attribution) |

**Local Founder map (8802):**  
`/unity-traveler-card-v1/public/card/luis/` until reverse-proxy/pretty paths are added at G2 private preview.

## Public profile schema (v1)

```json
{
  "version": "1.0",
  "public_card_id": "utc-luis-001",
  "enterprise_id": "unity",
  "slug": "luis",
  "display_name": "Luis Alvarez",
  "title": "Chief Operating Officer",
  "approved_photo": "assets/profiles/luis.jpg",
  "public_contact": {
    "phone": "",
    "email": "",
    "linkedin": "",
    "website": ""
  },
  "brand_assets": {
    "gateway_art": "assets/brand/ClerkMaxwell_60423t.png",
    "icon_192": "assets/brand/unity-icon-circle-192.png",
    "icon_512": "assets/brand/unity-icon-circle-512.png",
    "enterprise_name": "Unity Traveler",
    "tagline": "The Future of Industrial Energy"
  },
  "approved_links": [],
  "event_variant": "ces2027",
  "publish_state": "draft",
  "verification": {
    "profile_verified_by_traveler": false,
    "photo_rights_cleared": false,
    "mike_accepted": false,
    "luis_accepted": false
  },
  "meet_clerk": {
    "enabled": false,
    "mode": "omitted",
    "note": "Public demo agent only if separate safe stack exists"
  }
}
```

## Views

1. **Face 01 — Gateway:** Maxwell art, Unity Traveler, tagline, Touch to enter, discreet Save Contact
2. **Face 02 — Traveler:** approved portrait, name, title, contact, Explore my world destinations
3. **Owner:** Share (navigator.share / copy), QR (encodes stable card HTTPS URL), Save Contact (.vcf)

## Security / boundary

- Public profile data **only** in `data/profiles/*.json` + approved public media
- No private identity, session, investigation, customer, Exchange, or terminal data
- No secrets in client bundle
- Meet Clerk: separate public demo identity or omit; never operational Clerk
- No lead collection / marketing trackers in core Phase 1

## Configurable engine

One renderer (`public/assets/card.js` + `card.css`) loads profile JSON by slug.  
Second synthetic profile (`demo`) proves multi-traveler reuse without Unity hardcoding in engine core (enterprise pack is data).

## Rollback

See `G0_HOSTING_ROLLBACK.md`. Card is additive under versioned folder; Founder `CognitionTraveler/index.html` placeholder remains default root.
