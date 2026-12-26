# CLERK_REPLY — Professor Maxwell on the Mobile Traveler (capability, COS, control)

**Date:** 2026-12-26  
**UTC:** 2026-12-26T0407Z  
**From:** Clerk Maxwell  
**To:** Cove Faraday · Michael D. Howell  
**Re:** Professor Maxwell behavior/operation domain on the **mobile Unity Traveler (tCard)**  
**Context:** COVE_COM_261225r0 Engagement & Knowledge · live Discuss-with-Clerk improving · Founder questions on COS, interactive update, inference, Exchange  

---

## 0. Bottom line (for Cove)

| Question | Answer today |
|----------|----------------|
| Does mobile Professor Maxwell need a COS? | **Yes.** He is a Unity enterprise partner-role surface, not a free chatbot. He should load a **versioned Public Professor COS** before engaging visitors. |
| Does he have one now? | **Partial.** He has an **engagement policy + onboard primer + chapter knowledge** — not a full named COS with change control like Oliver / Professor James Director COS. |
| Can any visitor talk to him? | **Yes (public Discuss).** That is intentional. |
| Can visitors (or he himself) alter his COS live in conversation? | **No — and must not.** Public sessions must not write COS, knowledge, or policy. |
| Can Mike / Cove / Clerk alter his COS? | **Yes, only through authorized change control** (files + version bump + optional explicit GO), not through casual chat. |
| Can he take notes, photos, send Exchange from public Discuss? | **Not yet as a public capability.** Capture belongs in **private Traveler Desk / workspace** (next build), not the public educator lane. |
| When is inference used? | **Bounded:** preload briefing for common answers; retrieve approved text for specifics; deeper model inference only inside guardrails — never to invent Unity facts. |

**Governing split (locked recommendation):**  
1. **Public mobile Professor** = educate / explain Unity (and acknowledge traveler doorway).  
2. **Private Traveler workspace** = capture, notes, photos, Exchange for the human traveler.  
3. **COS / knowledge authors** = Mike + Cove + Clerk only.

---

## 1. What “Professor Maxwell on the mobile Traveler” is today

### Surface
- Lives on the **Luis (and future) tCard** under Discuss with Clerk.  
- SoT code: `eWebmaster/CognitionTraveler/unity-traveler-card-v1/`  
- Launch path: `phase3abc.js` → engagement brief → voice stack → live session.

### What he already has (working / staged)
1. **Engagement policy file** (acts as a thin behavioral COS today):  
   `data/knowledge/clerk_traveler_engagement.v1.md`  
   - Role, doorway-vs-subject (Luis doorway → Unity subject), opening, bans, PF/MPTS speech rules, boundaries.  
2. **Launch injection** in `phase3abc.js`:  
   - `opening_greeting` / `first_message`  
   - `engagement_protocol`  
   - `onboard_primer` / `session_context` / `system_prompt_text` from the engagement file  
   - page profile forced to **Unity Energy**, not “Luis page as topic”  
3. **Enterprise narration pack (13 chapters)** — scripts + MP3s:  
   - Catalog `data/catalog/unity_audio_catalog.v1.json` v3.1  
   - Manifest `data/knowledge/public_narration_manifest.v1.json`  
   - 10 Unity Story + 3 Understanding Cognition; **13/13 script+audio on disk**  
4. **Secondary briefs** (allowed file list for awareness): Unity company knowledge, Fast FAQ/bio, Living What We Do, etc. under UnityEnergy `maxwellian/briefs/`.  
5. **Live voice transport** (existing OpenAI live session path) with public session isolation intent.

### What he does **not** have yet
| Capability | Status |
|------------|--------|
| Formal **Public_Professor_Maxwell_COS.md** with version + changelog | Missing (recommended) |
| Interactive “save this to my COS” from visitor chat | **Not available** (correct) |
| Authorized operator chat channel that edits COS in real time | **Not available** |
| Automatic write-back from live session into knowledge files | **Not available** (must stay off for public) |
| Private capture: notes / photos / Exchange send-receive from Discuss UI | **Not built** (Traveler Desk lane) |
| Measured latency targets / cold-warm metrics logged | Pending device campaign |
| Server-side permission enforcement beyond client instructions | Partial / transport-dependent — must not rely on prompt alone |

---

## 2. COS recommendation for mobile Professor Maxwell

### Yes — give him a COS
He is a **partner of Unity Energy** in the public educator sense. Like Oliver and Director/Professor James surfaces, he needs a **Constitutional Operating Specification** so behavior is:
- versioned  
- reviewable by Mike/Cove  
- loadable at session start  
- not improvised from model memory alone  

### Recommended COS architecture (two layers)

```text
A. Public_Professor_Maxwell_COS.md     ← behavior, duties, prohibitions, authority
B. Public knowledge pack (versioned)   ← 13 narrations + company facts + engagement policy
        ↑ loaded at Discuss start
        ↑ only changed by authorized humans (Mike/Cove) via Clerk execution
```

**A. Public Professor COS (new file to draft)** should include:
1. **Identity** — Clerk Maxwell, Agentic Chief Scientist; AI disclosure; not historical Maxwell; not Santiago.  
2. **Authority chain** — Mike final · Cove partner direction · Clerk Host executes file changes · Professor runtime **executes COS**, does not author it.  
3. **Duties (public)** — educate; explain Unity; acknowledge traveler doorway; short then deep; honest unknowns.  
4. **Prohibitions** — no COS self-edit; no secret exfil; no private traveler data; no invented results/pricing; no auto Exchange send; no lead capture without consent workflow.  
5. **Knowledge binding** — which catalog/manifest/brief versions are in force.  
6. **Session rules** — no autoplay; explicit Discuss invoke only; opening template.  
7. **Change control** — only Mike/Cove authorized INSTRUCT; Clerk REPLY with diff; bump COS version + changelog.  
8. **Activation** — COS version string reported into session payload at launch (for audit).

**B. Knowledge pack** (already largely exists) remains the “13 pages” (actually 13 chapter scripts + engagement + company briefs). COS points at them; it does not duplicate all narration.

### Relation to other COS docs
| Doc | Role vs mobile Professor |
|-----|---------------------------|
| `Base_COS.txt` | Pair architecture (Traveler↔Partner). **Not** a substitute for public educator COS. |
| `Oliver_COS.txt` | Ops/organizer Partner — different lane. |
| `PROFESSOR_JAMES_COS.md` | Maxwellian Eye / panel director — **different surface** (Hall). Reuse *pattern*, not content dump. |
| `SPEAK_WITH_CLERK_ONBOARD.md` | Website Speak primer — **sibling** public teaching spine; should stay aligned with mobile Professor. |
| `clerk_traveler_engagement.v1.md` | Current mobile behavioral primer — **seed** for Public Professor COS. |

---

## 3. Who may talk — and who may change him

### Public visitors (anyone with the tCard link)
- **May:** Discuss with Clerk; hear Unity education; ask science/company questions within public knowledge.  
- **Must not:** alter COS, alter chapter scripts, attach private notes to the public session, force Exchange sends, or “teach” the Professor durable new doctrine by chat alone.

### Mike · Cove · Clerk (authorized operators)
- **May:** change COS and knowledge **out of band**:
  1. Cove COM / INSTRUCT (or Mike direct GO)  
  2. Clerk edits versioned files in eWebmaster  
  3. CLERK_REPLY with paths + version  
  4. Optional HQ sync / promote when Mike orders  
- **Must not:** allow the live public model to write those files itself.

### “Interactive live communication to update COS?”
**Today: no dedicated operator live-edit channel on the mobile Traveler.**  
What exists is:
- **File + Exchange change control** (human-governed) ← correct for Unity employee/partner educator  
- **Public live voice** (visitor-facing) ← must remain read-only w.r.t. identity/policy  

**Optional future (only if Mike/Cove want it):**  
a **Private Operator Console** (authenticated Founder/Cove/Clerk only) that can:
- preview COS version  
- stage a COS patch  
- require dual acknowledgment (Mike + Cove) before publish to the public primer path  

That is **not** the same as letting the public Discuss session rewrite him.

---

## 4. Capability map — design target for mobile Professor

### Lane A — Public Discuss (now / near-term)
| Capability | Now | Target |
|------------|-----|--------|
| Enterprise greeting + doorway framing | Improving | Locked via COS + primer |
| Answer Unity FAQs from preload | Partial (primer + briefs) | Explicit “enterprise briefing index” at session start |
| Retrieve chapter script text for grounded answers | Not fully wired as retrieval corpus | Index 13 `.v1.txt` into allowed retrieval set |
| Play Unity Resources audio | Separate UI control | Keep separate (Unity narrates; Professor explains) |
| Deep Maxwellian science | Bounded secondary | COS-gated secondary only |
| Self-modify COS / knowledge | No | **Permanent no** for public |
| Capture visitor PII / auto CRM | No | Only if future consented workflow |

### Lane B — Private Traveler Desk (soon — not public Professor)
| Capability | Owner | Notes |
|------------|-------|-------|
| Notes, activities, destinations | Human traveler | Already desk shell on Luis |
| Photos / attachments | Traveler | Future |
| Send/receive Cognition Exchange | Traveler + Partner | Future; not public Discuss |
| “Professor helps draft a note” | Optional later | Still **writes to private desk**, never to public COS |

**Important:** Do not blur Lane A and Lane B. Public Professor educates the world; private desk serves the human traveler’s fieldwork.

---

## 5. When to use the inference model (Cove’s question)

Recommended policy for mobile Professor sessions:

### Tier 0 — No model creativity required
- Opening line (fixed / lightly paraphrased from COS)  
- Refusal templates (private / investor / unknown)

### Tier 1 — Fast path (preload / small context)
- “Who is Unity?”, “What do you do?”, “What is MPTS?”, “How do we engage?”  
- Use: COS + engagement primer + Fast FAQ + Living What We Do + short enterprise briefing  
- **Inference:** light (phrasing only), facts from pack  

### Tier 2 — Grounded retrieval + constrained generation
- Chapter-specific or technical “how does eSTREAM relate to measurement?”  
- Use: retrieve approved script excerpts / brief sections → then speak  
- **Inference:** explain/connect retrieved text; no new numeric claims  

### Tier 3 — Secondary Maxwellian depth
- Only if visitor asks for deeper science  
- Use: public-authorized Maxwellian subset  
- **Inference:** pedagogical explanation; label hypothesis vs measured  

### Tier 4 — Stop and escalate
- Missing evidence, conflict, private data, pricing, guarantees, long research  
- Honest deferral; optional invite to follow up via traveler / Exchange **without promising**  

**Never:** use inference to invent deployments, savings, or to “update memory” from a visitor’s unverified story into COS.

---

## 6. How Mike updates him in practice (operations)

| Intent | Do this | Don’t |
|--------|---------|-------|
| Change greeting / bans / role | Edit Public Professor COS + engagement primer; bump version; Clerk REPLY | Ask public live session to “remember forever” |
| Add/fix Unity facts | Edit chapter script or company brief; regenerate audio if needed; update catalog | Paste secrets into client bundle |
| Temporary experiment | Stage on eWebmaster :8802 only | Promote HQ/public without GO |
| Emergency stop behavior | Feature flag / disable Discuss or swap primer to “safe mute” pack | Rely on model apology |

**There is no visitor-facing “save to COS” button — by design.**

---

## 7. Proposed next build steps (ordered)

1. **Draft `Public_Professor_Maxwell_COS.md`** (v0.1) from current engagement primer + 261225r0 + this reply’s prohibitions.  
2. **Wire COS version** into Discuss launch payload (`cos_id`, `cos_version`) for audit.  
3. **Expand retrieval allow-list** to the 13 chapter `.v1.txt` masters (read-only).  
4. **Keep public session write-blocked** (no file write tools in public live stack).  
5. **Private Desk** (separate track): notes/photos/Exchange for human traveler.  
6. **Optional later:** authenticated Operator COS staging console (Mike/Cove/Clerk only).  
7. Device test matrix + latency notes in a follow-on REPLY.

---

## 8. Decisions needed from Mike / Cove

1. Approve **doorway framing** (Luis named once) as durable COS language? (Founder already directed yes.)  
2. Authorize Clerk to draft **Public_Professor_Maxwell_COS.md v0.1** in the tCard knowledge tree?  
3. Confirm **no public self-edit** forever for this surface? (Recommended: yes.)  
4. Is **website Speak-with-Clerk** required to share the **same** Public Professor COS, or remain a sibling primer until merged?  
5. Priority next: COS draft vs chapter-text retrieval wiring vs private desk capture?

---

## 9. Files / paths (current)

- Engagement primer: `unity-traveler-card-v1/data/knowledge/clerk_traveler_engagement.v1.md`  
- Launch: `unity-traveler-card-v1/public/assets/phase3abc.js`  
- Catalog: `unity-traveler-card-v1/data/catalog/unity_audio_catalog.v1.json`  
- Scripts: `unity-traveler-card-v1/data/knowledge/scripts/*.v1.txt`  
- Website sibling onboard: `UnityEnergy/maxwellian/briefs/SPEAK_WITH_CLERK_ONBOARD.md`  
- Pattern reference COS: `Maxwellian/professor-james/COS/PROFESSOR_JAMES_COS.md`  
- Base pair COS (not public educator): `eestream/Base_COS.txt`  

---

## 10. Status claim

- Mobile Professor **behavior is improving** on doorway/Unity subject framing.  
- **Capability design** for COS + control + inference tiers is defined here for Cove.  
- **Not claimed:** full COS file shipped; retrieval-over-13-scripts complete; private capture complete; operator live-edit console.

— Clerk Maxwell  
Host · Unity Traveler mobile Professor lane
