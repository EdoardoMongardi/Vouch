# Vouch — Design Spec

**Date:** 2026-05-03
**Author:** Edoardo Mongardi
**Context:** Ditto AI engineering internship application. Deliverable is a working feature + 5-minute video walkthrough. Estimated build target: ~170 minutes with Claude Code.

---

## 1. Vision

> **Hinge optimizes for time-on-app. Tinder optimizes for swipes. Vouch optimizes for who would vouch for you.**

Vouch is the first feature of a modern dating platform built on one premise: **your AI agent goes out into the world for you**. You train it the way you'd craft a Tinder bio — but conversationally, daily, and with depth. It then meets the agents of other people, runs real conversations with them, and brings back a ranked list of humans who *would also want to meet you back* (mutual interest, not one-sided attraction). You watch the conversations your agent had. You pick who to meet IRL. You tell your agent why. It learns.

This single feature contains the entire product thesis. Everything else (auth, scheduling, IRL date logistics) is plumbing built later in service of this moment.

### Why this is the right "first feature"

A founder asked *"what would you build first?"* doesn't answer "the user table." They answer: **the smallest possible version of the moment that defines the product**. Vouch is that moment. Onboarding, profiles, scheduling, payments — those exist *because* this moment needs them.

### Why this is on-brand for Ditto

Ditto's manifesto: *"Dating is just the beginning. We are building the operating system for human connection."* Their thesis is that AI agents *run* the system, not assist it. Vouch is that thesis taken seriously and pushed one step further than Ditto has shipped: **the agent's social life is visible to you**. Today Ditto shows users a poster of why they were matched. Vouch shows users the actual conversation their agent had with the candidate — the magic moment Ditto's stack already enables but hasn't surfaced.

### Differentiation vs. Ditto's current product

| Dimension | Ditto today | Vouch |
|---|---|---|
| Match volume | 1 per week | Top 3 per round (would scale to a higher N at production volume) |
| Selection signal | Internal simulation, hidden from user | Live agent-to-agent conversations, watchable |
| Mutual interest | Implied in simulation outcome | First-class, explicitly scored |
| Onboarding | One-time form | Ongoing conversational training |
| Engagement model | "Don't optimize for time-on-app" | "Optimize for *good* time-on-app — investment, not addiction" |
| Agent personality | Concierge / matchmaker | Bro/sis/best-friend ("ace") who reports back |

---

## 2. The User Story

> **Sunday, 7 PM.** Edoardo opens Vouch. His Vouch — a warm, candid AI that's been chatting with him daily — has spent the week meeting 87 other Vouches. Three made the cut.
>
> Edoardo taps Maya. He watches a 6-message animated transcript: his Vouch and Maya's Vouch riffed about a shared loathing for crowded brunches and a love of rivers. Score breakdown appears — chemistry 82, mutual interest 76, with one-line plain-language justifications.
>
> He picks Maya. His Vouch asks: *"What grabbed you?"* Edoardo says *"She didn't try too hard."* The persona panel updates in real time — a new line appears: *"values: respects quiet confidence."*
>
> He taps "run another round." His Vouch goes back out. Top 3 reshuffles. A new candidate now ranks above someone from the previous round. The system learned, visibly, in 30 seconds.

That's the entire demo. Train → send out → reveal → watch → pick → learn → re-run.

---

## 3. Scope

### 3.1 Built for real (every click works)

| Surface | What it does |
|---|---|
| **Train Your Vouch** | Left: streaming chat with your agent. Right: persona JSON rendered as a card; mutates visibly as the conversation progresses. |
| **Send My Vouch Out** | Single CTA on train screen. Triggers backend orchestrator: 5 candidate Vouches × N-turn agent-to-agent conversations × judge agent scoring. ~20s loading state with playful agent-voice progress text. |
| **Sunday Reveal** | Top 3 candidates ranked by composite score. Each row: avatar, name, vibe summary, chemistry score, mutual-interest score, "watch the convo" button. |
| **Transcript Replay** | Animated iMessage-styled replay of one agent-to-agent conversation. Plays through 6 messages with realistic typing pacing. |
| **Score Breakdown** | Plain-language justifications for each score ("Maya's agent flagged: 'my person never gets matched with someone who can sit in silence — yours can.'"). |
| **Pick + Why-I-Picked** | User picks a candidate. Agent asks one short follow-up. Persona updates with the new signal. |
| **Re-Run Loop** | "Run another round" button. Re-runs the orchestrator with the updated persona. Top 3 reshuffles with delta indicators ("Maya was 3rd, now 1st"). |

### 3.2 Mocked as static stills (clearly framed as preview)

| Mock | Purpose |
|---|---|
| **Bro-mode notification card** at top of train screen | Teases the proactive "Yo, I met someone today" mode. One frame. Clearly labeled. |
| **Weekly-stats strip** above reveal screen | "Your Vouch met 87 people this week. 3 made the cut." Sets context for the chat-limit economy without building it. |

### 3.3 Out of scope (narrated in voiceover, never shown)

| Omitted | Why |
|---|---|
| Authentication | v1 magic moment doesn't need accounts. Single hardcoded user. |
| Real database | localStorage holds persona + history. Postgres comes when there are real users. |
| Onboarding flow | Demo starts with a seed persona. Onboarding is plumbing. |
| Real chat-limit / rejection economy | Described in 5 seconds: *"In the real product, your Vouch can't talk to everyone — there are scarcity rules. The pool we're showing was already filtered."* |
| Profile-scan gate | Same — described, not built. |
| Scheduling, calendar, IRL date logistics | Ditto already does this; not the differentiator. |
| Multi-user real-time | Two-sided product needs two users; demo is one-sided with seeded counterparts. |

---

## 4. Architecture

### 4.1 The five agents

The "agentic backend" is small, real, and demoable on camera. Each agent has one job.

```
lib/agents/
├── persona.ts        # Builds a system prompt from persona JSON. The "voice" of one human.
├── conversation.ts   # Orchestrates two persona agents in N-turn dialogue.
├── judge.ts          # Reads a transcript, emits structured chemistry + mutual-interest scores.
├── voice.ts          # The "ace" personality wrapper used in the user-facing chat.
└── trainer.ts        # Runs the train-your-Vouch loop: parses user message, updates persona, replies in voice.
```

### 4.2 Data flow for one round

```
User clicks "Send My Vouch Out"
    ↓
api/run-vouch (server-side)
    ↓
Load user persona + 5 seed candidate personas from localStorage / lib/personas/seed.ts
    ↓
For each candidate, in parallel:
    conversation.run(userPersona, candidatePersona, turns=6)
        → returns Transcript
    judge.score(transcript, userPersona, candidatePersona)
        → returns { chemistry, mutualInterest, chemistryReason, mutualInterestReason }
    ↓
Sort by composite (chemistry × mutualInterest), take top 3
    ↓
Return { topThree: [{ candidate, transcript, scores }, ...] }
    ↓
RevealScreen renders, transcripts ready to replay on click
```

### 4.3 Data shapes

```ts
type Persona = {
  name: string
  age: number
  pronouns: string
  oneLiner: string         // "ex-physicist who runs a bakery"
  values: string[]         // ["quiet confidence", "intellectual curiosity"]
  greenFlags: string[]     // what they're drawn to
  redFlags: string[]       // what kills it
  voiceNotes: string[]     // "tends to use deadpan humor"
  pastFailures: string[]   // "talked too much about work on first dates"
  rawTrainingLog: string[] // raw user messages, kept for re-derivation
}

type Transcript = {
  messages: { from: 'A' | 'B', text: string }[]
  durationSimMinutes: number
}

type Scores = {
  chemistry: number              // 0-100
  chemistryReason: string        // one sentence, plain language
  mutualInterest: number         // 0-100
  mutualInterestReason: string   // one sentence, plain language
}

type RoundResult = {
  candidate: Persona
  transcript: Transcript
  scores: Scores
}
```

### 4.4 Model tiering (engineering judgment to call out on camera)

| Use | Model | Why |
|---|---|---|
| Persona-as-agent (the "you" and "candidate" voices in conversation) | `claude-sonnet-4-6` | Fast, cheap, character-coherent. Two of these run per round per candidate. |
| Judge agent (transcript scorer) | `claude-opus-4-7` | Higher reasoning quality matters most for the score; runs once per candidate. |
| Trainer / "ace" voice (user-facing chat) | `claude-sonnet-4-6` streaming | Streaming is the UX. Sonnet's voice quality is plenty for this surface. |

Cost per round (5 candidates × 6-turn conversations): 30 Sonnet completions for the agent-to-agent dialogues + 5 Opus completions for judging + intermittent Sonnet streaming for the user-facing chat. Fully tractable for a demo budget.

### 4.5 Project layout

```
Ditto/
├── app/
│   ├── page.tsx              # Single-page demo: train + reveal + transcript modal in one view
│   ├── api/
│   │   ├── chat/route.ts     # Streaming train-your-Vouch endpoint
│   │   ├── run-vouch/route.ts # Orchestrator: parallel agent-to-agent + judge
│   │   └── pick/route.ts     # Persona update from "why I picked" + persistence
│   └── layout.tsx
├── components/
│   ├── TrainPanel.tsx        # Chat + live persona viz (left/right split)
│   ├── PersonaCard.tsx       # Renders Persona, animates field changes
│   ├── RevealScreen.tsx      # Top-3 list with delta indicators
│   ├── TranscriptModal.tsx   # Animated iMessage-style replay
│   ├── ScoreCard.tsx         # Chemistry + mutual-interest with reasons
│   ├── BroNotificationMock.tsx # The static teaser card
│   └── WeeklyStatsMock.tsx   # The static stats strip
├── lib/
│   ├── agents/
│   │   ├── persona.ts
│   │   ├── conversation.ts
│   │   ├── judge.ts
│   │   ├── voice.ts
│   │   └── trainer.ts
│   ├── personas/
│   │   └── seed.ts           # Edoardo + 5 candidates
│   └── store.ts              # localStorage wrapper for persona + history
├── docs/
│   └── superpowers/
│       └── specs/
│           └── 2026-05-03-vouch-design.md   # this file
├── README.md                 # The pitch + how to run + design choices
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── .env.local                # ANTHROPIC_API_KEY
```

---

## 5. The "Ace" voice

The user-facing agent has a consistent personality: warm, candid, low-stakes, gives unsolicited opinions, uses casual punctuation. Honest about being an agent. Examples:

- *"yo. before I head out this week — what's something you're tired of explaining to dates? I'll dodge it."*
- *"met Maya's Vouch today. tried that line about Tarantino — bombed, she's film-school. wanna see the clip?"*
- *"3 candidates worth your time. ranked. Maya first because she'd actually want you back, not just because you'd want her."*

The voice is gender-neutral by default. Personality, not pronouns.

---

## 6. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 14 (App Router) | Matches Ditto's stack. Server actions / route handlers for agent calls. |
| Styling | Tailwind CSS | Fast iteration. Lets us focus on product, not CSS. |
| LLM | Anthropic Claude (Opus 4.7 + Sonnet 4.6) | Best-in-class reasoning. Tiered for cost. |
| LLM SDK | `@anthropic-ai/sdk` directly | Direct control over streaming + tool use. |
| Streaming | Server-Sent Events via Next.js route handler | Standard, works in Vercel. |
| Persistence | localStorage | Demo-grade. v1 thinking. |
| Deployment | Local dev server for video; Vercel-ready | Demo doesn't need to be deployed; recording happens locally. |

---

## 7. The video (5 minutes)

The build serves the video. The video script:

| Time | Beat |
|---|---|
| 0:00–0:50 | **Thesis.** Hinge optimizes time-on-app. Ditto optimizes one match a week. Vouch optimizes "would they vouch for you back?" |
| 0:50–1:30 | **Train demo.** Open the chat. Type two messages. Watch persona JSON update. *"This is what 'training your AI bio' looks like."* |
| 1:30–2:30 | **Send Vouch out.** Click. Loading state with agent voice. Reveal screen renders. *"Three made the cut."* |
| 2:30–3:30 | **Watch one transcript + scores.** Tap Maya. Animated convo plays. Score breakdown appears with plain-language reasons. |
| 3:30–4:20 | **Pick + closed loop.** Pick Maya. Answer the follow-up. Persona panel updates. Re-run. Ranking reshuffles. *"That's the loop. Visible. In 30 seconds."* |
| 4:20–5:00 | **Cuts owned, business case.** Bro-mode mock + weekly stats mock. *"Auth, onboarding, real chat-limit economy — v1 plumbing. The magic doesn't need it yet."* Close on time-on-app argument: *"Engagement should be investment, not addiction."* |

---

## 8. Risks and mitigations

| Risk | Mitigation |
|---|---|
| LLM calls take too long for live demo | Pre-warm the models with a "send my Vouch out" trigger 30s before recording. Have a backup recording with cached results. |
| Agent-to-agent conversations are boring or generic | Tune persona prompts heavily. Each seed candidate has a distinct voice. Test transcripts before recording — if any feels flat, rewrite the persona. |
| Score reasoning sounds AI-generated and slop-y | Constrain judge output: "one sentence, no adjectives like 'fascinating' or 'wonderful', specific to this transcript." Few-shot the judge with 2 good examples. |
| Persona update animation looks fake / always adds the same thing | Trainer.ts must do a real diff: identify which persona field changed and animate only that. If nothing meaningfully changed, say so honestly in chat. |
| Privacy concern surfaces in video Q&A | Already addressed in the build: agent is honest about being an agent. No real human chat is monitored. Ready answer: *"the agent never quotes things humans actually said. It only describes vibes its peer agent picked up."* |
| Build creeps past 170 min | Cut surfaces in this order if needed: (1) Re-Run loop, (2) Score reasoning detail, (3) Bro-mode mock. Never cut: train surface, one transcript replay, one pick. |

---

## 9. Success criteria

The submission succeeds if:

1. The 5-minute video shows a fully working closed loop (train → send → reveal → watch → pick → re-rank) with no dead clicks.
2. The agentic backend is real and visible: 5 small agents, ~300 lines total, each demonstrably doing one job.
3. The product judgment ("v1 = magic moment + plumbing later") is articulated clearly in voiceover at least once.
4. The mutual-interest score is the most prominent number on the reveal screen.
5. The "ace" voice is consistent and warm across every agent-authored line in the demo.
6. The README reads like a product brief, not a class assignment — it could be sent to an investor.

---

## 10. What "done" looks like

- `npm run dev` boots the demo at `localhost:3000`.
- One screen contains: train chat + persona viz + the "send Vouch out" CTA.
- Clicking the CTA produces 5 real LLM-driven conversations and 5 real scores in <30s.
- Top 3 renders. Each transcript replays on click.
- Picking a candidate updates the persona viz with a new field, visibly.
- Re-running shows reshuffled ranking with delta indicators.
- README.md exists at root, documents the thesis + how to run + the build/mock split.
- Code is clean enough that a reviewer could open `lib/agents/` and understand each file in 60 seconds.
- Five-minute video is recorded, no 1.5x speed-up.
