# Mobile Professor Maxwell — Traveler lane

**Surface:** Unity Traveler tCard · Discuss with Professor Maxwell (public educator + Founder field use)  
**Not the same as:** Maxwellian Eye / Professor James · Director Hall COS  

## Communication filing

File discussion COMs here:

`CognitionTraveler/MobileProfessor/Communication/`

### Naming (Exchange-aligned)

```text
PROFESSOR_MOBILE_COM_YYMMDDrN_Subject_Slug.md
PROFESSOR_MOBILE_SUMMARY_YYMMDDrN_Subject_Slug.md
```

Examples:
- `PROFESSOR_MOBILE_COM_261227r0_CES_Field_Brief.md`
- `PROFESSOR_MOBILE_SUMMARY_261227r0_Mike_Discuss.md`

### What lives where

| Layer | Path / store | Role |
|-------|----------------|------|
| On-device recall (CES) | Browser `localStorage` key `tcard_pm_memory_v1` | Same phone remembers prior Discuss packs without re-briefing |
| Package session mirror | `unity-traveler-card-v1/data/sessions/` | Optional Founder drop of exported JSON/MD (not auto-written from public GitHub Pages) |
| Durable COM | `MobileProfessor/Communication/` | Human/Clerk files exported COM after field day |
| Hall / Director | `Maxwellian/DirectorLibrary/` | **Do not** mix mobile traveler Discuss here |

### Privacy

Public visitor sessions should not auto-exfiltrate to Unity servers without consent workflow.  
Founder/operator CES use: on-device memory + explicit **Save COM** export is the v1 path.
