# C Traveler HQ (`ctravelerhq`)

Private headquarters for **Cognition Traveler** identity cards.

- **Domain:** [cognitiontraveler.com](https://cognitiontraveler.com) (private entrance; not a public portal yet)
- **Develop:** `eestream/eWebmaster/CognitionTraveler/unity-traveler-card-v1`
- **Stage / Git host:** this repo
- **Pilot:** Unity Energy · `001_LuisAlvarez`

## Live test paths (after Pages + DNS)

| URL | Purpose |
|-----|---------|
| `/` | Private entrance (no traveler register yet) |
| `/unity/luis/` | Stable Luis path |
| `/unity-traveler-card-v1/public/card/luis/` | Operable tCard package |

## Layout

```
UnityEnergy/001_LuisAlvarez/   # traveler HQ package (library + tcard + data)
unity-traveler-card-v1/        # symlink → …/tcard (URL path compatibility)
unity/luis/                    # stable redirect
CNAME                          # cognitiontraveler.com
```

## Workflow

1. Build in eWebmaster  
2. Stage traveler-ready files into `UnityEnergy/<enterprise>/<traveler>/`  
3. Push this repo for iPhone / HTTPS test host  
4. Public expose only on Founder GO
