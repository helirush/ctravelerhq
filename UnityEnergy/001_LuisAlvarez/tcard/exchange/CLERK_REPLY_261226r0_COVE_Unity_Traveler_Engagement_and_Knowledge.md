# CLERK_REPLY — Unity Traveler Engagement and Knowledge (r0)

**Date:** 2026-12-26  
**To:** Cove / Mike  
**From:** Clerk  
**Re:** `COVE_COM_261225r0_CLERK_Unity_Traveler_Engagement_and_Knowledge.md`  
**Also extends:** `COVE_COM_261223r0_CLERK_Traveler_Engagement_Mode.md`

## 1. Protected baseline (preserved)
- Gateway + Traveler identity faces left intact  
- Three face controls remain: Traveler Details · Unity Resources · Discuss with Clerk  
- No new public controls added  
- Working Unity Resources audio path preserved  

## 2. Real audio / script inventory (actual disk)
**Catalog:** `data/catalog/unity_audio_catalog.v1.json` → **v3.1** (was 3.0)  
**Manifest:** `data/knowledge/public_narration_manifest.v1.json` → **v1.1**  
**Count:** **13** public chapters (not the historical 9/10-only lists)

| Collection | Chapters |
|------------|----------|
| Unity Energy Story | ch01–ch09 + ch05tech (**10**) |
| Understanding Cognition | uc01–uc03 (**3**) |

**Integrity check (2026-12-26):** **13/13** chapters have both `script_file` and primary `audio` present on disk.

| ID | Title | sec | Script | Audio | Approval label |
|----|-------|-----|--------|-------|----------------|
| ch01 | Welcome to Unity Energy | 49.8 | `data/knowledge/scripts/ch01_welcome_to_unity_energy.v1.txt` | `unity-ch01-welcome-1798110474.mp3` | mike_text_unity_voice_v1 |
| ch02 | Meet Our Founder | 62.2 | `data/knowledge/scripts/ch02_meet_our_founder.v1.txt` | `unity-ch02-meet-founder-1798141439.mp3` | mike_text_unity_voice_v1 |
| ch03 | Beyond the Meter | 55.2 | `data/knowledge/scripts/ch03_beyond_the_meter.v1.txt` | `unity-ch03-beyond-meter-1798110644.mp3` | mike_text_unity_voice_v1 |
| ch04 | The Industrial Energy Challenge | 60.8 | `data/knowledge/scripts/ch04_the_industrial_energy_challenge.v1.txt` | `unity-ch04-industrial-challenge-1798110745.mp3` | mike_text_unity_voice_v1 |
| ch05 | The Discovery | 58.1 | `data/knowledge/scripts/ch05_the_discovery.v1.txt` | `unity-ch05-the-discovery-1798110874.mp3` | mike_text_unity_voice_v1 |
| ch05tech | Understanding Our Technology | 59.9 | `data/knowledge/scripts/ch05tech_measurement_understanding.v1.txt` | `unity-ch05tech-measurement-1798110938.mp3` | mike_text_unity_voice_v1 |
| ch06 | Electrical Energy Field Tuning | 59.4 | `data/knowledge/scripts/ch06_electrical_energy_field_tuning.v1.txt` | `unity-ch06-field-tuning-1798110987.mp3` | mike_text_unity_voice_v1 |
| ch07 | Inside Cognition Hall | 58.8 | `data/knowledge/scripts/ch07_inside_cognition_hall.v1.txt` | `unity-ch07-cognition-hall-1798111156.mp3` | mike_text_unity_voice_v1 |
| ch08 | The Human–Agentic Partnership | 58.9 | `data/knowledge/scripts/ch08_human_agentic_partnership.v1.txt` | `unity-ch08-human-agentic-1798111201.mp3` | mike_text_unity_voice_v1 |
| ch09 | Working with Unity | 57.9 | `data/knowledge/scripts/ch09_working_with_unity.v1.txt` | `unity-ch09-working-with-unity-1798111267.mp3` | mike_text_unity_voice_v1 |
| uc01 | Beyond the Assistant | 58.2 | `data/knowledge/scripts/uc01_beyond_the_assistant.v1.txt` | `uc01-beyond-the-assistant-1798111310.mp3` | mike_text_unity_voice_v1 |
| uc02 | Understanding That Compounds | 52.9 | `data/knowledge/scripts/uc02_understanding_that_compounds.v1.txt` | `uc02-understanding-compounds-1798111356.mp3` | mike_text_unity_voice_v1 |
| uc03 | The Human–Agentic Enterprise | 56.5 | `data/knowledge/scripts/uc03_human_agentic_enterprise.v1.txt` | `uc03-human-agentic-enterprise-1798111401.mp3` | mike_text_unity_voice_v1 |

**Excluded public:** investor-welcome (`unity-investor-welcome.mp3`)  
**Legacy slot files:** several `audio_slot` aliases still exist (older names); primary `audio` paths are the mapped Unity-voice takes.

### Gaps / decisions (Founder)
1. `script_approval: mike_text_unity_voice_v1` = candidate / production series — confirm which are final public VO.  
2. **Meet Our Team** knowledge card proposed in 261225r0 — not built; needs Mike-approved names/roles before publication.  
3. Website narration reconciliation vs these 13 chapters still open (duplicates/contradictions for founder).  
4. Enterprise library “one SoT” path today is the **tCard package knowledge root** (`data/knowledge` + catalog). Promotion to a wider Unity website shared library still needs path decision.  
5. Older draft `.md` scripts coexist beside `.v1.txt` masters — `.v1.txt` is what catalog binds.

### Canonical paths (resolved)
- Engagement policy: `data/knowledge/clerk_traveler_engagement.v1.md`  
- Narration index: `data/knowledge/public_narration_manifest.v1.json`  
- Chapter catalog: `data/catalog/unity_audio_catalog.v1.json`  
- Scripts: `data/knowledge/scripts/*.v1.txt`  
- Audio: `public/assets/audio/` (+ `uc/`)  
- Local Exchange mirror: `exchange/COVE_COM_261225r0_CLERK_Unity_Traveler_Engagement_and_Knowledge.md`

## 3. Discuss with Clerk — bootstrap inspection
**Launch path:** `phase3abc.js` → `loadTravelerEngagementBrief()` → `applyTcardClerkConfig()` → `openClerkInCard(payload)` → `openClerkWithPageContext` / `launchClerkWithPageContext`.

**Already present before this reply:**
- Engagement brief fetch  
- `page: "unity-energy"` (not luis)  
- Hard bans on Luis-page greetings  
- `opening_greeting` / `first_message` / onboard primer wiring  

**Root cause of residual route-centric risk (if still heard):**  
Model/onboard stack can still overweight URL/path or host-profile defaults unless primer + opening fields win. tCard already forces Unity page profile and bans host-page language; remaining failures would be renderer/onboard merge order — not missing engagement file.

**Change staged this session:**
- Engagement brief rewritten to **261225r0** preferred opening (Traveler **network** doorway language).  
- `phase3abc.js` `opening_greeting` / `first_message` / protocol text updated to match.  
- Primer cache bust `?v=eng-261225-1798255864`.

**Preferred opening now staged:**  
> Welcome to Unity Energy. I'm Clerk Maxwell, our Agentic Chief Scientist. I see you're connecting through our Unity Traveler network. How may I help you today?

## 4. Tests still required on device (not claimed complete)
- [ ] Luis Discuss: opening matches preferred line; no Luis-page mention  
- [ ] Demo/second traveler: same enterprise opening  
- [ ] Questions: Who is Unity? Founder? Team? What delivered? eSTREAM? MPTS? Work with us?  
- [ ] Deep / missing / private / investor-gated refusals  
- [ ] Cold/warm time-to-first-audio measurement  
- [ ] Website Clerk parity sample  

## 5. Not claimed
- Final public VO lock for all 13 chapters  
- Website knowledge SoT merge complete  
- Meet Our Team card published  
- Latency targets measured  
- Production promote  

## 6. Ask Mike / Cove
1. Confirm preferred opening wording live on device.  
2. Which chapters are final public VO vs still candidate?  
3. Approve Meet Our Team roster for a knowledge card (no new face button unless ordered).  
4. Choose enterprise library home beyond tCard package (UnityEnergy shared vs CognitionTraveler shared).

— Clerk
