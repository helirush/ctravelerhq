# C Traveler HQ — layout (mobile Traveler package)

**GitHub:** https://github.com/helirush/ctravelerhq
**SoT develop:** `eestream/eWebmaster/CognitionTraveler/`
**Public host:** cognitiontraveler.com (GitHub Pages)

## Top level

| Path | Role |
|------|------|
| `unity-traveler-card-v1/` | Canonical mobile Traveler / tCard package (sync target from SoT) |
| `unity/luis/` | Stable short URL redirect to package Luis card |
| `UnityEnergy/001_LuisAlvarez/tcard/` | Mirror of package for Luis-named HQ path (keep in sync) |
| `LINKS.md` | Founder access links |
| `docs/HQ_LAYOUT.md` | This map |
| `index.html` / `CNAME` / `.nojekyll` | Pages root |
| `openai_renderer/` | Clerk Live WebRTC iframe (required for Discuss on public site) |
| `maxwellian/briefs/` | Compact Unity knowledge briefs for Live mint |

## Inside `unity-traveler-card-v1/`

| Path | Role |
|------|------|
| `public/card/luis/` | Luis public tCard |
| `public/assets/` | card.js/css, phase*.js, brand, audio, icons |
| `data/catalog/` | Audio/examples catalogs (versioned JSON) |
| `data/knowledge/` | Engagement policy, narration manifest, chapter scripts |
| `data/profiles/` | Traveler profile JSON |
| `exchange/` | Clerk-Cove packet copies for this package |
| `docs/` | G0/architecture notes |
| `scripts/` | Package helpers |

## Sync rule

1. Edit only in eWebmaster SoT.
2. rsync package to ctravelerhq/unity-traveler-card-v1/ and Luis tcard mirror.
3. **Always ship real files (not symlinks) for Live deps at HQ root:**
   - `openai_renderer/` from `eWebmaster/UnityEnergy/openai_renderer/` (exclude `*.bak*`)
   - `maxwellian/briefs/` from UnityEnergy briefs (materialize; CT path is often symlink-only)
4. Commit and git push origin main on ctravelerhq.
5. Live mint CORS must include `https://cognitiontraveler.com` in `eestream/infrastructure/openai-live-session-worker` (redeploy Worker after origin changes).
6. Never commit _local_archive/, bak files, secrets, or private desk workspace dumps.

## Depth lanes (keep separate)

- Public educator (Professor Maxwell / Discuss): data/knowledge + phase3abc.js
- Unity narration: data/catalog + public/assets/audio + data/knowledge/scripts
- Private Traveler Desk: future private paths; not mixed into public knowledge
- Exchange traffic: Drive Communication + package exchange/ mirrors
