# CLERK_REPLY — Meet with Unity blank fix (r3 Voice Library)

**Date:** 2026-12-23  
**Re:** `COVE_INSTRUCT_261223r3_CLERK_Meet_with_Unity_Voice_Library.md`

## Root cause
HTML listen panel still had legacy `#audioTopicList` only; JS paints `#muChapterList` → **blank screen**. Catalog already had 9 chapters (HTTP 200).

## Fix
- Restored Meet with Unity shell with `#muChapterList` + chapter player
- Catalog 9 titles always listed (Listen / Soon)
- Fallback chapter list if fetch fails
- Instruct mirrored

## Test
Hard refresh → Meet with Unity → **9 rows**, not empty.

— Clerk
