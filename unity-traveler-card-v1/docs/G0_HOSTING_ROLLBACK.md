# G0 — Hosting Proposal + Rollback

## Phase 1 local (now)

| Item | Value |
|------|-------|
| Server | Existing Founder internal CognitionTraveler **:8802** |
| Bind | `0.0.0.0` / LAN `192.168.7.23` |
| Doc root | `eWebmaster/CognitionTraveler` |
| Card path | `unity-traveler-card-v1/public/...` |
| TLS | none locally (HTTP Founder LAN only) |

Start/status:

```bash
/Users/mdhowell/eestream/eWebmaster/scripts/internal_sites/start_internal_sites.sh
/Users/mdhowell/eestream/eWebmaster/scripts/internal_sites/status_internal_sites.sh
```

## G2 private HTTPS preview (proposed — needs founder approval)

Options (pick one before public):

1. **Cloudflare Tunnel or similar** in front of a dedicated static host directory (preferred isolation)
2. **GitHub Pages** private/org preview or password-gated static host
3. **Subdomain** e.g. `card.unityenergy.com` or `traveler.unityenergy.com` pointing only at exported `public/` build

Requirements for G2:

- HTTPS
- Stable path `/card/luis`
- OG tags for Messages preview
- No coupling to Maxwellian Eye/James routes
- No provider keys in static bundle

**Not authorized yet:** production DNS, public CDN, paid services without Mike approval.

## Rollback plan

1. **Immediate off:** stop linking to card paths; root `CognitionTraveler/index.html` stays the Founder placeholder (never replaced by card as sole root without G3).
2. **Remove preview:** delete or rename `unity-traveler-card-v1/` — zero impact on Eye/James/UE/CP.
3. **Public unpublish (post-G3 if needed):** remove DNS/host object for card host only; HiHello remains external fallback.
4. **Git:** if/when committed on a dedicated branch, revert that branch; do not mix with Eye/James commits.

## Cost / dependencies

| Item | Cost | Notes |
|------|------|-------|
| Local 8802 | $0 | existing |
| Domain/TLS | TBD | founder choice |
| Meet Clerk live | TBD | separate stack + spend caps if enabled |
| Native app / Wallet | $0 Phase 1 | explicitly out of scope |

## Fallback

Until G3 acceptance: **HiHello** remains Luis’s operational share card.
