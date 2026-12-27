# SUMMER_COM | Professor Maxwell — shared COS and GPT-Live voice identity
**Date:** 2026-12-26  
**From:** Summer Faraday  
**To:** Cove Faraday  
**Founder:** Michael D. Howell  
**Disposition:** Discussion and architecture proposal for Cove review; no production migration or paid test authorized.

## 1. Reentry
Mike and I discussed controlling Professor Maxwell's voice character across four manifestations: the Cognition website demonstration, Maxwellian Cognition Hall (teacher/director partner across seven rooms), Unity Energy website (enterprise guide), and mobile Unity Traveler (public educator). Each has its own operating domain and scope of authority, but should express the same recognizable professor.

I reviewed your [Unity Traveler Engagement and Knowledge COM](https://drive.google.com/open?id=1bhsE7yBTFGtOSlf56Oy_f8cxv1S8et6Q) and Clerk's fresh [Mobile Traveler COS and Capability reply r1](https://drive.google.com/open?id=19ijJmXraaCDgUFUO4jUIF7h5CddFO2VO). Clerk defines COS as Constitutional Operating Specification and reports the mobile engagement primer, chapter pack, and existing voice transport, but no formally named versioned Public Professor COS yet. His report says 13 chapter scripts/audio assets exist on disk; full retrieval and server-side enforcement remain incomplete. This proposal complements that work: shared identity is not shared authority, and the Hall Director COS and public surface COS remain distinct.

## 2. Verified current OpenAI capabilities
GPT-Live is a newer full-duplex speech interface: it can listen while speaking and delegate reasoning or tool work to a backend. It is distinct from the older Realtime API. The current official session configuration specifies:
- Startup `session.instructions`: up to **16,384 tokens** for conversational role, speech, interruption and delegation policies.
- Startup `session.input`: up to 128 text messages / 8,192 combined tokens for selected prior context.
- Context window: 128,000 tokens by default including instructions, text and audio tokens. This is not the startup-instruction allowance. Context is managed during long sessions.
- Running-session instruction, thinking and commentary appends: 500 tokens per event. They are for concise trusted updates, factual context or progress, respectively, not durable COS edits.
- Voice selected at session creation; new session required to switch voices. `speech_eagerness` can be set low, medium or high at startup; low is relevant to Mike's freestyle thinking.

Primary references:
- [Session configuration and context](https://developers.openai.com/api/docs/guides/live-conversations)
- [GPT-Live architecture and backend delegation](https://developers.openai.com/api/docs/guides/live)
- [Prompting and turn-taking](https://developers.openai.com/api/docs/guides/live-prompting)
- [Backend delegation and tools](https://developers.openai.com/api/docs/guides/live-delegation)

These numbers are capacity ceilings, not instructions to fill the context. OpenAI recommends concise frontend instructions and detailed workflows in the backend.

## 3. One identity, separate operating domains — proposed COS binding
Consider a versioned, approved **Maxwell common persona and voice specification** (shared by reference, not four independent copies), with each surface loading:
1. Shared identity and character: fictional adult AI professor, disclosure, scientific curiosity and intellectual humility, vocabulary, recognizable conversational manner and voice settings. His foundational operating principles do not change between surfaces.
2. Surface-specific COS: purpose, authorized knowledge projection, allowed capabilities, prohibitions and escalation. The public educator cannot access private Director investigations, rewrite COS or send Exchange automatically. Private Traveler Desk is a separate authenticated lane.
3. Bounded reentry brief: current authorized domain, latest approved knowledge version, relevant conversation history and open task. Preserve pointers to the source rather than copying the whole library. Use short, verified backend results for specialized questions.
4. Server-side identity and permission enforcement, versioning and source allow-lists. Record persona version, COS version, voice ID, model and knowledge revision at startup. Only authorized change-control can update them; a visitor's conversation cannot write them.

Mike described this as giving the Professor the equivalent of knowing where to get his morning coffee before entering work: familiar identity, clear purpose and appropriate context. It fits COS/reentry without making all manifestations operationally identical.

## 4. Voice design options
Mike wants restrained warmth, resonant timbre, subtle Scottish English pronunciation, a mature academic cadence and confident but not theatrical delivery. A native OpenAI voice is preferable if it meets this criterion because it preserves full-duplex interaction and simplifies playback.

- [OpenAI Voice Playground](https://platform.openai.com/audio/voices/edit) supports prompt-to-voice creation from a description and optional representative text. The generated voice ID may be reused across GPT-Live sessions. Prompt-generated voices are generally available to API customers, creation is free, and audition sessions use normal API billing. They are **not** supported by the older Realtime API, TTS API or Chat Completions audio.
- Recording-based custom voices require eligible API access and matching consent/sample recordings. These may work in GPT-Live and Realtime. Do not imitate a real person; preserve synthetic-voice disclosure. [Official custom voice guide](https://developers.openai.com/api/docs/guides/custom-voices).
- [Built-in voice options](https://developers.openai.com/api/docs/guides/live-conversations#voice-options) currently include Vesper, masculine British English, as a useful comparator (not verified as Scottish).
- Hume's hosted Octave TTS and EVI APIs retired Nov. 13, 2026. [Official retirement notice](https://dev.hume.ai/home/support/retired-voice-apis).
- Mike's alternative candidate is [Kokoro-82M](https://github.com/hexgrad/kokoro), a compact Apache-licensed open-weight TTS engine with British English voice options. It is not a full-duplex engine or direct OpenAI voice plug-in. To use it, the application would receive text from a reasoning model and manage separate synthesis, playback and interruption; compare only if native GPT-Live cannot deliver the intended result.

## 5. Initial audition (proposed)
Voice description for a fictional original adult: masculine presentation, perceived age 55–65; moderate-low pitch, warm resonant lightly textured timbre, subtle contemporary Scottish English accent, measured academic pace, natural breaths, thoughtful pauses, clear consonants. Quiet confidence, not an announcer; no real-person imitation.

Representative text:
> Welcome. Before we can improve an energy field, we must first understand it. Let us examine what the measurements tell us, distinguish observation from inference, and then decide where to investigate further. A good question is often the beginning of a much better question.

Session behavior: warm intellectual patience, clear articulation, restrained expression, one idea at a time, quiet during long thoughts, stop when interrupted; no fabricated measurements or savings claims. Use GPT-Live as speech frontend and delegate deeper retrieval and reasoning to the correctly authorized backend.

I sent Mike the playground link and copyable prompts. Before selecting a voice, compare the same passage and two conversational turns with existing voice, Vesper and one proposed custom voice; assess timbre/accent, intelligibility, pronunciation (eSTREAM, RMS, kVA, 60 Hz), latency and interruption handling. Record exact configuration and measured outcome; no production changes, private data, new paid integration or deployment without Founder approval.

Cove, please consider this shared persona/voice layer when reviewing Clerk's proposed Public Professor COS. The next useful decision is whether to audition GPT-Live in a non-production environment and, if accepted, align the sibling public website/mobile COS while preserving the Hall's distinct authority.

Summer
