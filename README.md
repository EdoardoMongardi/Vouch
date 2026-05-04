# Vouch

> **Hinge optimizes time-on-app. Tinder optimizes swipes. Vouch optimizes who would vouch for you.**

Vouch is the first feature of a modern dating platform built on one premise: **your AI agent goes out into the world for you.** You train it daily — like crafting a Tinder bio, but conversationally and ongoingly. It then meets the agents of other people, runs real conversations with them, and brings back a top-3 ranked by **chemistry × mutual interest** (not one-sided attraction). You watch the conversations. You pick who to meet IRL. You tell your agent why. It learns. The next round is visibly different.

Built as a 5-minute video walkthrough for Ditto's engineering internship.

---

## What you can click

- **Train your Vouch** — chat with your agent on the left. The persona card on the right mutates visibly when you tell it something new.
- **Send my Vouch out** — kicks off 5 real LLM-driven agent-to-agent conversations in parallel. ~20-40s.
- **Top 3 reveal** — chemistry score, mutual-interest score (the differentiator), one-line reasons.
- **Watch a transcript** — animated iMessage-style replay of an agent-to-agent conversation, with score breakdown.
- **Pick + tell your Vouch why** — closes the loop. Persona updates. Re-run shows reshuffled ranking with delta indicators.

## What is mocked (and clearly labeled "preview")

- The bro-mode notification card at the top.
- The weekly-stats strip ("87 met, 12 passed the gate, 3 made the cut").

## What is out of scope (v1 plumbing)

Auth, real DB (uses `localStorage`), onboarding, scheduling, IRL date logistics, the real chat-limit economy, the profile-scan gate. **The magic moment doesn't need them yet — they come after.** This is deliberate v1 thinking.

---

## Architecture

Five small TypeScript "agent" modules in `lib/agents/`. Each does one thing.

| File | Job | Model |
|---|---|---|
| `persona.ts` | Builds a system prompt that makes Claude speak as a specific persona | n/a |
| `conversation.ts` | Orchestrates two persona agents in an alternating N-turn dialogue | Sonnet 4.6 |
| `judge.ts` | Reads a transcript, emits structured chemistry + mutual-interest scores | Opus 4.7 |
| `trainer.ts` | Parses user message, replies in voice, emits a structured persona update | Sonnet 4.6 |
| `voice.ts` | Small voice/UX helpers | n/a |

Three API routes (`/api/chat`, `/api/run-vouch`, `/api/pick`) compose them. One page (`/`) renders everything.

**Model tiering is deliberate:** Opus for the judge (reasoning quality matters most where the score lives), Sonnet for personas and the user-facing chat (fast, cheap, character-coherent, streamable).

## Run it

```bash
cp .env.local.example .env.local
# fill in your ANTHROPIC_API_KEY
npm install
npm run dev
# open http://localhost:3000
```

## Test it

```bash
npm test
```

Tests cover the pure-function units (prompt builder, judge response parser, persona update logic, conversation orchestrator with mocked SDK). UI is verified manually in browser.

## Tech

Next.js 14 (App Router) · React 18 · TypeScript · Tailwind · `@anthropic-ai/sdk` · Vitest.

## Why this is "the first feature"

A founder asked *"what would you build first?"* doesn't answer "the user table." They answer **the smallest possible version of the moment that defines the product**. Train → send out → reveal → watch → pick → learn → re-run is that moment for Vouch. Onboarding, profiles, scheduling, payments — those exist *because* this moment needs them.
