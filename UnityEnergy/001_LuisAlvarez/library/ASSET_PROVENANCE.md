# Luis Alvarez tCard — Asset Provenance

Staging root: `ctravelerhq/UnityEnergy/001_LuisAlvarez`  
Dev SoT (build here first): `eestream/eWebmaster/CognitionTraveler/unity-traveler-card-v1`

## The two Clerk images (live card draw)

| Role on card | Runtime path (dev) | Staging library copy | Master / derivation |
|---|---|---|---|
| **Front Speak medallion** (tap to talk) | `tcard/public/assets/brand/unity-maxwell-button-darkring-web.png` | `library/clerk/unity-maxwell-button-darkring-web.png` | Master: `eLogos/unity-maxwell-button.png` → darkened ring derivative `unity-maxwell-button-darkring.png` → web 900px |
| **Speak fade-in professor** (invisible → dark green strokes) | `tcard/public/assets/brand/Clerk-LineStroke-darkgreen-transparent.png` | `library/clerk/Clerk-LineStroke-darkgreen-transparent.png` | Derived from `Clerk-LineARTr2.png` (line art); paper removed; strokes recolored Unity dark green `#0f3d2e`; transparent plate (no frame) |

### Code that draws them
- Medallion: `tcard/public/card/luis/index.html` → `#clerkStartBtn` img src  
- Fade professor: `tcard/public/assets/phase3abc.js` → `img.src = ...Clerk-LineStroke-darkgreen-transparent.png`

### Related Clerk plates (not primary live pair)
- `ClerkMaxwell_60423t.png` — photographic/line Maxwell (earlier pixel path)
- `Clerk-FaceStroke-darkgreen-transparent.png` — face-only from medallion button (ring excluded)
- `unity-maxwell-button.png` — full-res medallion master in brand

## Traveler / product art
- Portrait: `library/traveler/LuisAlvarez.png` ← `public/assets/profiles/LuisAlvarez.png` (`luis.json` `approved_photo`)
- Gateway cover: `library/traveler/eCard-Cover.png`
- Seals: `library/seals/seal-*.png`
- Icons: `library/icons/unity-icon-circle-*.png`

## Voice stack note (not fully vendored here)
In-card Speak loads same-origin Unity stack via CognitionTraveler symlinks in eWebmaster:
`clerk_voice_widget.js`, `hume_character_config.js`, `openai_renderer/`, etc.  
Those live under UnityEnergy in eWebmaster; promote separately when HQ voice packaging is defined.
