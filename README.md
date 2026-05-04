# Vouch

**Your AI agent goes out into the world for you.**

Vouch is a single-feature demo of a modern dating platform. You train an AI agent on yourself — conversationally, like crafting a Tinder bio but ongoing. The agent then meets the agents of other people, runs real conversations with them, and brings back a top-3 ranked by **chemistry × mutual interest** (the probability they'd want you back, not just one-sided attraction). You watch the actual transcripts. You pick who to meet IRL. You tell your agent why. The persona updates. The next round is visibly different.

Built as a 5-minute video walkthrough for an engineering internship at [Ditto](https://ditto.ai).

> *"Hinge optimizes time-on-app. Tinder optimizes swipes. Vouch optimizes who would vouch for you."*

---

## Quick start

```bash
cp .env.local.example .env.local
# fill in your ANTHROPIC_API_KEY (Claude Sonnet 4.6 + Opus 4.7 access required)
npm install
npm run dev
# open http://localhost:3000
```

Test the pure-function units (prompt builder, judge parser, persona update applier, conversation orchestrator with mocked SDK):

```bash
npm test
```

---

## Demo flow

1. **Train your Vouch.** Chat with the agent on the left. The persona card on the right mutates visibly when you tell it something new. Voice input is supported (Chrome / Edge / Safari).
2. **Send my Vouch out.** Kicks off 5 real LLM-driven agent-to-agent conversations in parallel (~20–40s).
3. **Top-3 reveal.** Chemistry score, mutual-interest score (the differentiator), and one-line plain-language reasons.
4. **Watch a transcript.** Animated iMessage-style replay of one agent-to-agent conversation, with the score breakdown after the last message.
5. **Pick + tell your Vouch why.** Closes the loop. Persona updates. Re-run shows a reshuffled ranking with delta indicators (`↑ from #2`, `new`, etc.).

The single most important behavior: **whatever you tell your agent during training shows up in the next round of agent-to-agent conversations**, naturally, because the conversation prompt treats your most recent training notes as "fresh — top of mind."

---

## High-level architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                         BROWSER (React)                          │
│  ┌────────────────┐  ┌──────────────┐  ┌────────────────────┐    │
│  │  TrainPanel    │  │ RevealScreen │  │  TranscriptModal   │    │
│  │  (chat UI +    │  │ (top-3 list) │  │  (animated replay  │    │
│  │   voice input) │  │              │  │   + score card)    │    │
│  └───────┬────────┘  └──────┬───────┘  └─────────┬──────────┘    │
│          │                  │                    │               │
│          │   localStorage: persona, last round   │               │
│          │                  │                    │               │
└──────────┼──────────────────┼────────────────────┼───────────────┘
           │                  │                    │
           ▼                  ▼                    │
   POST /api/chat     POST /api/run-vouch          │
   (streaming)        (parallel orchestrator)      │
           │                  │                    │
           ▼                  ▼                    │
┌──────────────────────────────────────────────────────────────────┐
│                     AGENT LAYER (lib/agents/)                    │
│                                                                  │
│   trainer.ts  ──►  Sonnet  ─── streams reply, emits <UPDATE>     │
│                                                                  │
│   For each of 5 candidates, in parallel:                         │
│     persona.ts(user) ╲                                           │
│                       ├─►  conversation.ts  ─► 6-turn dialog     │
│     persona.ts(cand) ╱                                           │
│                                                                  │
│     judge.ts  ──►  Opus  ─── strict JSON: chemistry +            │
│                              mutual-interest scores              │
│                                                                  │
│   POST /api/pick                                                 │
│     trainer.ts  ──►  Sonnet  ─── reply + emits persona update    │
└──────────────────────────────────────────────────────────────────┘
```

Four small TypeScript agent modules, each with one responsibility:

| File | Job | Model |
|---|---|---|
| `lib/agents/persona.ts` | Builds a system prompt that makes Claude speak as a specific persona. Splits the user's training notes into FRESH (last 3 — top of mind today) vs. BACKGROUND. | n/a |
| `lib/agents/conversation.ts` | Orchestrates two persona agents in alternating dialogue. Each side gets a separate role-flipped history so neither sees the other's instructions. | Sonnet 4.6 |
| `lib/agents/judge.ts` | Reads a transcript, emits structured chemistry + mutual-interest scores. Hardened: strips `` ```json `` fences, validates required fields, clamps to 0–100. | Opus 4.7 |
| `lib/agents/trainer.ts` | Builds the user-facing chat prompt, parses `<UPDATE>{...}</UPDATE>` blocks from streamed replies, applies persona updates immutably. | Sonnet 4.6 |

Three API routes (`/api/chat`, `/api/run-vouch`, `/api/pick`) compose them. One page (`app/page.tsx`) renders the whole demo.

### Engineering choices worth naming

- **Model tiering is deliberate.** Opus runs the judge — that's where reasoning quality matters most because the score is what users trust. Sonnet runs personas and the user-facing chat — fast, cheap, character-coherent, streams cleanly.
- **`Promise.allSettled` over `Promise.all`** in the parallel orchestrator. One slow or failed LLM call doesn't kill the whole round; the user still sees a useful top-N from the branches that succeeded.
- **Strict JSON parsing on judge output**, with fence-stripping and field-validation, because LLMs occasionally wrap JSON in code fences or hallucinate fields even under "STRICT JSON ONLY" instructions.
- **Streaming + in-band error sentinel** on `/api/chat`, so a mid-stream failure surfaces to the UI as text rather than a torn-down ReadableStream the consumer can't recover from.
- **Immutable persona updates** with deduplication, so the same training signal can't be double-counted across rounds.
- **TDD on the pure-function units** (prompt builder, judge response parser, persona update applier, conversation orchestrator with mocked SDK). UI is verified manually in-browser.

---

## Scope

### Built for real (every click works)

- Train Your Vouch — streaming chat + live persona-card mutation
- Send My Vouch Out — 5 real agent-to-agent conversations + 5 judge passes, parallel
- Top-3 reveal with chemistry + mutual-interest scores and plain-language reasons
- Transcript replay (animated iMessage style) + score breakdown
- Pick + Why-I-Picked → persona update → re-run shows reshuffled ranking with delta indicators
- Voice input via the Web Speech API (gracefully hidden in unsupported browsers)

### Mocked as static "preview" frames (clearly labeled)

- Bro-mode notification card at the top right
- Weekly-stats strip ("87 met, 12 passed the gate, 3 made the cut")

### Deliberately out of scope (v1 plumbing)

Auth, real database (uses `localStorage`), onboarding, scheduling, IRL date logistics, the real chat-limit economy, the profile-scan gate. **The magic moment doesn't need them yet — they come after.**

---

## Tech

Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · `@anthropic-ai/sdk` (Claude Sonnet 4.6 + Opus 4.7) · Vitest · Web Speech API.

---

## Why this is "the first feature"

A founder asked *"what would you build first?"* doesn't answer "the user table." They answer **the smallest possible version of the moment that defines the product**. Train → send out → watch → pick → learn → re-run is that moment for Vouch. Onboarding, profiles, scheduling, payments — those exist *because* this moment needs them.

---

## Process artifacts

The design spec and the 13-task implementation plan that drove this build live in [`docs/superpowers/`](docs/superpowers). They are kept in the repo for transparency about how the project was scoped, planned, and executed end-to-end with AI tooling acting as a velocity multiplier under explicit human direction.
