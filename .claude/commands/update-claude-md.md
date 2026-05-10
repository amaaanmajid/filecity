Review recent work and update CLAUDE.md with any new learnings. Do the following:

1. Read the current CLAUDE.md
2. Look at files modified recently (git diff or recent edits in this session)
3. Identify anything that is NOT already documented but would help a future Claude instance:
   - New constraints discovered (e.g. "Neo4j returns null for missing properties — always use COALESCE")
   - Tricky implementation details (e.g. "Three.js mesh IDs must match Neo4j elementId not internal id")
   - Gotchas or bugs fixed and why
   - New env vars added
   - Changed API contracts
4. Add a concise entry under the relevant section in CLAUDE.md — no fluff, just the facts
5. If a whole new section is needed, add it

Do NOT duplicate what's already there. Do NOT add generic advice. Only add things that are non-obvious and discovered through actually building this project.
