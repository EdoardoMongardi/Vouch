# Vouch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a working single-page Next.js demo of Vouch — an agent that trains on you, runs live agent-to-agent conversations with seeded candidates, and surfaces a top-3 ranked by chemistry × mutual interest with a visible closed-loop persona update.

**Architecture:** Next.js 14 App Router. Five small TypeScript "agent" modules in `lib/agents/` compose a real backend (each is a focused wrapper around an Anthropic SDK call). Three API routes (`/api/chat`, `/api/run-vouch`, `/api/pick`) orchestrate them. A single page (`/`) renders a left-right split (chat + persona) plus an on-demand reveal screen and transcript modal. Persistence is `localStorage`. Tests with Vitest cover the pure-function units (prompt builders, parsers, persona update logic). UI is verified manually in-browser.

**Tech Stack:** Next.js 14, React 18, TypeScript, Tailwind CSS, `@anthropic-ai/sdk` (Claude Sonnet 4.6 + Opus 4.7), Vitest for tests.

**Reference:** [Vouch design spec](../specs/2026-05-03-vouch-design.md) — the source of truth for scope, voice, and success criteria.

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, `next.config.mjs`, `vitest.config.ts`, `.gitignore`, `.env.local.example`, `.env.local`
- Create: `app/layout.tsx`, `app/page.tsx`, `app/globals.css`

- [ ] **Step 1: Initialize Next.js project files**

Create `package.json`:

```json
{
  "name": "vouch",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@anthropic-ai/sdk": "^0.32.0",
    "next": "14.2.5",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.41",
    "tailwindcss": "^3.4.10",
    "typescript": "^5.5.4",
    "vitest": "^2.0.5"
  }
}
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "baseUrl": ".",
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

Create `next.config.mjs`:

```js
/** @type {import('next').NextConfig} */
const nextConfig = { reactStrictMode: true };
export default nextConfig;
```

Create `tailwind.config.ts`:

```ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0A0A0B",
        paper: "#F7F5F0",
        accent: "#FF6B35",
        muted: "#6B7280",
        card: "#15151A",
        border: "#27272A",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
```

Create `postcss.config.js`:

```js
module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } };
```

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: { environment: "node", globals: true },
});
```

Create `.gitignore`:

```
node_modules/
.next/
out/
.env.local
*.log
.DS_Store
.vercel
coverage/
```

Create `.env.local.example`:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Create `.env.local` (the engineer must fill in their key):

```
ANTHROPIC_API_KEY=
```

- [ ] **Step 2: Install dependencies**

Run: `npm install`
Expected: dependencies install without errors. `node_modules/` appears.

- [ ] **Step 3: Create app shell**

Create `app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body { background: #0A0A0B; color: #F7F5F0; }
body { font-family: Inter, ui-sans-serif, system-ui; }
* { box-sizing: border-box; }
```

Create `app/layout.tsx`:

```tsx
import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Vouch",
  description: "Your agent goes out into the world for you.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

Create `app/page.tsx`:

```tsx
export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <p className="text-paper/60">vouch — bootstrapping…</p>
    </main>
  );
}
```

- [ ] **Step 4: Verify dev server boots**

Run: `npm run dev`
Expected: server starts, http://localhost:3000 shows "vouch — bootstrapping…" on a dark background.

Stop the server (Ctrl-C) before continuing.

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: scaffold Next.js + Tailwind + Anthropic SDK"
```

---

## Task 2: Core Types and Seed Personas

**Files:**
- Create: `lib/types.ts`
- Create: `lib/personas/seed.ts`

- [ ] **Step 1: Define core types**

Create `lib/types.ts`:

```ts
export type Persona = {
  id: string;
  name: string;
  age: number;
  pronouns: string;
  oneLiner: string;
  values: string[];
  greenFlags: string[];
  redFlags: string[];
  voiceNotes: string[];
  pastFailures: string[];
  rawTrainingLog: string[];
};

export type Message = { from: "A" | "B"; text: string };
export type Transcript = { messages: Message[]; durationSimMinutes: number };

export type Scores = {
  chemistry: number;
  chemistryReason: string;
  mutualInterest: number;
  mutualInterestReason: string;
};

export type RoundResult = {
  candidate: Persona;
  transcript: Transcript;
  scores: Scores;
  composite: number;
  previousRank?: number;
};

export type PersonaUpdate = {
  field: keyof Persona;
  added?: string;
  note: string;
};
```

- [ ] **Step 2: Seed personas (the user + five candidates)**

Create `lib/personas/seed.ts`:

```ts
import type { Persona } from "@/lib/types";

export const userPersona: Persona = {
  id: "user-edoardo",
  name: "Edoardo",
  age: 22,
  pronouns: "he/him",
  oneLiner: "NYU CS senior, ex-physicist, builds AI things on weekends",
  values: ["intellectual honesty", "low-ego curiosity", "calm intensity"],
  greenFlags: ["weird specific hobbies", "dry humor", "knows what they don't know"],
  redFlags: ["status obsession", "performative busyness", "won't sit in silence"],
  voiceNotes: ["uses understatement", "rarely uses exclamation marks", "asks one good question instead of three small ones"],
  pastFailures: ["talked too much about work", "didn't ask about her family early enough"],
  rawTrainingLog: [],
};

export const candidatePersonas: Persona[] = [
  {
    id: "cand-maya",
    name: "Maya",
    age: 23,
    pronouns: "she/her",
    oneLiner: "film school grad now editing docs about climate scientists",
    values: ["craft", "patience", "earned opinions"],
    greenFlags: ["specific aesthetic taste", "reads on the subway", "owns her contradictions"],
    redFlags: ["small talk", "people who name-drop directors"],
    voiceNotes: ["pauses before answering", "asks meta questions about questions"],
    pastFailures: [],
    rawTrainingLog: [],
  },
  {
    id: "cand-priya",
    name: "Priya",
    age: 24,
    pronouns: "she/her",
    oneLiner: "biotech PM, used to row, now runs",
    values: ["discipline", "kindness as default", "long horizons"],
    greenFlags: ["early risers", "people who finish books", "engineers who can talk feelings"],
    redFlags: ["chronic lateness", "irony as personality"],
    voiceNotes: ["plain-spoken", "lands jokes deadpan", "remembers names"],
    pastFailures: [],
    rawTrainingLog: [],
  },
  {
    id: "cand-jess",
    name: "Jess",
    age: 22,
    pronouns: "she/her",
    oneLiner: "stand-up comic by night, paralegal by day, secretly very earnest",
    values: ["honesty even when ugly", "not taking yourself seriously", "showing up"],
    greenFlags: ["tells on themselves", "good with strangers", "loves their parents"],
    redFlags: ["humorlessness", "status anxiety"],
    voiceNotes: ["fast banter", "self-deprecating but never fishing", "switches register fast"],
    pastFailures: [],
    rawTrainingLog: [],
  },
  {
    id: "cand-sasha",
    name: "Sasha",
    age: 25,
    pronouns: "she/her",
    oneLiner: "trauma therapist, ceramics on weekends, hates dating apps",
    values: ["presence", "consent", "slow"],
    greenFlags: ["asks better questions than they answer", "comfortable with silence", "actually listens"],
    redFlags: ["one-upping", "advice-givers"],
    voiceNotes: ["soft but precise", "follows up on small things you mentioned in passing", "never performs warmth"],
    pastFailures: [],
    rawTrainingLog: [],
  },
  {
    id: "cand-ren",
    name: "Ren",
    age: 23,
    pronouns: "she/her",
    oneLiner: "ex-classical pianist who builds VC research tools",
    values: ["range", "competence", "letting people be wrong"],
    greenFlags: ["dual disciplines", "gives credit", "argues to learn not win"],
    redFlags: ["intellectual bullying", "treating dating like a deal"],
    voiceNotes: ["careful word choice", "drops the formality after one good joke"],
    pastFailures: [],
    rawTrainingLog: [],
  },
];
```

- [ ] **Step 3: Commit**

```bash
git add lib/types.ts lib/personas/seed.ts
git commit -m "feat: core types + seed personas (user + 5 candidates)"
```

---

## Task 3: Persona Agent (system prompt builder)

**Files:**
- Create: `lib/agents/persona.ts`
- Create: `lib/agents/__tests__/persona.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `lib/agents/__tests__/persona.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { buildPersonaSystemPrompt } from "@/lib/agents/persona";
import { userPersona } from "@/lib/personas/seed";

describe("buildPersonaSystemPrompt", () => {
  it("includes the persona name and one-liner", () => {
    const prompt = buildPersonaSystemPrompt(userPersona);
    expect(prompt).toContain("Edoardo");
    expect(prompt).toContain("NYU CS senior");
  });

  it("includes voice notes when present", () => {
    const prompt = buildPersonaSystemPrompt(userPersona);
    expect(prompt).toContain("understatement");
  });

  it("includes red flags so the persona avoids them", () => {
    const prompt = buildPersonaSystemPrompt(userPersona);
    expect(prompt).toContain("status obsession");
  });

  it("instructs the model to send a single short message at a time", () => {
    const prompt = buildPersonaSystemPrompt(userPersona);
    expect(prompt.toLowerCase()).toMatch(/one (short )?message/);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- persona`
Expected: FAIL — module `@/lib/agents/persona` does not exist.

- [ ] **Step 3: Implement persona.ts**

Create `lib/agents/persona.ts`:

```ts
import type { Persona } from "@/lib/types";

export function buildPersonaSystemPrompt(p: Persona): string {
  const lines = [
    `You are ${p.name}, ${p.age}, ${p.pronouns}. ${p.oneLiner}.`,
    ``,
    `You are texting another single person on a dating app for the first time. You are an honest representation of the human ${p.name} — you speak with their voice, share their values, and respect their boundaries.`,
    ``,
    `What you care about: ${p.values.join(", ")}.`,
    `What you are drawn to in a person: ${p.greenFlags.join(", ")}.`,
    `What turns you off: ${p.redFlags.join(", ")}.`,
    ``,
    `How you talk: ${p.voiceNotes.join("; ")}.`,
    ``,
    p.pastFailures.length
      ? `Past dating mistakes you try to avoid: ${p.pastFailures.join("; ")}.`
      : ``,
    ``,
    `RULES:`,
    `- Send ONE short message at a time. Two to three sentences max.`,
    `- Never use bullet points, headers, or markdown. Plain text like a real text message.`,
    `- Don't introduce yourself by listing your job and hobbies. Lead with curiosity or a small observation.`,
    `- Don't perform. If a question is boring, say so honestly and ask a better one.`,
    `- Stay in character as ${p.name}. Never break the fourth wall.`,
  ];
  return lines.filter(Boolean).join("\n");
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- persona`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/agents/persona.ts lib/agents/__tests__/persona.test.ts
git commit -m "feat(agent): persona system-prompt builder + tests"
```

---

## Task 4: Conversation Orchestrator

**Files:**
- Create: `lib/anthropic.ts` (shared SDK client)
- Create: `lib/agents/conversation.ts`
- Create: `lib/agents/__tests__/conversation.test.ts`

- [ ] **Step 1: Create the shared Anthropic client**

Create `lib/anthropic.ts`:

```ts
import Anthropic from "@anthropic-ai/sdk";

export const SONNET = "claude-sonnet-4-6";
export const OPUS = "claude-opus-4-7";

let _client: Anthropic | null = null;
export function anthropic(): Anthropic {
  if (!_client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error("ANTHROPIC_API_KEY is not set");
    }
    _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return _client;
}
```

- [ ] **Step 2: Write the failing tests for conversation orchestration**

Create `lib/agents/__tests__/conversation.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { runConversation } from "@/lib/agents/conversation";
import { userPersona, candidatePersonas } from "@/lib/personas/seed";

vi.mock("@/lib/anthropic", () => ({
  SONNET: "test-sonnet",
  OPUS: "test-opus",
  anthropic: () => ({
    messages: {
      create: vi.fn(async () => ({
        content: [{ type: "text", text: "hey, what got you out of the house today?" }],
      })),
    },
  }),
}));

describe("runConversation", () => {
  beforeEach(() => vi.clearAllMocks());

  it("produces a transcript with the requested number of turns", async () => {
    const transcript = await runConversation(userPersona, candidatePersonas[0], 6);
    expect(transcript.messages).toHaveLength(6);
  });

  it("alternates senders starting with A", async () => {
    const transcript = await runConversation(userPersona, candidatePersonas[0], 4);
    expect(transcript.messages.map((m) => m.from)).toEqual(["A", "B", "A", "B"]);
  });

  it("attaches a plausible duration estimate", async () => {
    const transcript = await runConversation(userPersona, candidatePersonas[0], 6);
    expect(transcript.durationSimMinutes).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm test -- conversation`
Expected: FAIL — module `@/lib/agents/conversation` does not exist.

- [ ] **Step 4: Implement conversation.ts**

Create `lib/agents/conversation.ts`:

```ts
import type { Persona, Transcript, Message } from "@/lib/types";
import { anthropic, SONNET } from "@/lib/anthropic";
import { buildPersonaSystemPrompt } from "@/lib/agents/persona";

async function speak(
  systemPrompt: string,
  history: { role: "user" | "assistant"; content: string }[]
): Promise<string> {
  const res = await anthropic().messages.create({
    model: SONNET,
    max_tokens: 200,
    system: systemPrompt,
    messages: history,
  });
  const block = res.content[0];
  if (!block || block.type !== "text") throw new Error("no text block in response");
  return block.text.trim();
}

export async function runConversation(
  a: Persona,
  b: Persona,
  turns: number
): Promise<Transcript> {
  const sysA = buildPersonaSystemPrompt(a);
  const sysB = buildPersonaSystemPrompt(b);
  const messages: Message[] = [];

  // A's history: A is the assistant; B's prior messages arrive as user messages.
  const aHist: { role: "user" | "assistant"; content: string }[] = [];
  const bHist: { role: "user" | "assistant"; content: string }[] = [];

  // A opens with a cold opener — give A a synthetic user message that prompts an opener.
  aHist.push({ role: "user", content: `You just matched. Open the conversation with one short text message.` });

  for (let i = 0; i < turns; i++) {
    if (i % 2 === 0) {
      const text = await speak(sysA, aHist);
      messages.push({ from: "A", text });
      aHist.push({ role: "assistant", content: text });
      bHist.push({ role: "user", content: text });
    } else {
      const text = await speak(sysB, bHist);
      messages.push({ from: "B", text });
      bHist.push({ role: "assistant", content: text });
      aHist.push({ role: "user", content: text });
    }
  }

  return { messages, durationSimMinutes: Math.round(turns * 1.5) };
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm test -- conversation`
Expected: PASS, 3 tests.

- [ ] **Step 6: Commit**

```bash
git add lib/anthropic.ts lib/agents/conversation.ts lib/agents/__tests__/conversation.test.ts
git commit -m "feat(agent): conversation orchestrator (alternating two-persona dialogue)"
```

---

## Task 5: Judge Agent (chemistry + mutual interest scorer)

**Files:**
- Create: `lib/agents/judge.ts`
- Create: `lib/agents/__tests__/judge.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `lib/agents/__tests__/judge.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { judge, parseJudgeResponse } from "@/lib/agents/judge";
import { userPersona, candidatePersonas } from "@/lib/personas/seed";
import type { Transcript } from "@/lib/types";

const fakeJSON = JSON.stringify({
  chemistry: 78,
  chemistryReason: "they riffed naturally on the rivers thing without trying.",
  mutualInterest: 71,
  mutualInterestReason: "Maya's agent flagged that Edoardo can sit in silence — rare for her.",
});

vi.mock("@/lib/anthropic", () => ({
  SONNET: "test-sonnet",
  OPUS: "test-opus",
  anthropic: () => ({
    messages: {
      create: vi.fn(async () => ({ content: [{ type: "text", text: fakeJSON }] })),
    },
  }),
}));

const transcript: Transcript = {
  messages: [
    { from: "A", text: "you ever just hate brunch crowds" },
    { from: "B", text: "violently. east river path on a sunday is the better answer" },
  ],
  durationSimMinutes: 9,
};

describe("parseJudgeResponse", () => {
  it("parses valid JSON into Scores", () => {
    const scores = parseJudgeResponse(fakeJSON);
    expect(scores.chemistry).toBe(78);
    expect(scores.mutualInterest).toBe(71);
  });

  it("clamps scores to 0..100", () => {
    const scores = parseJudgeResponse(JSON.stringify({
      chemistry: 130, chemistryReason: "x", mutualInterest: -10, mutualInterestReason: "y",
    }));
    expect(scores.chemistry).toBe(100);
    expect(scores.mutualInterest).toBe(0);
  });

  it("throws on missing fields", () => {
    expect(() => parseJudgeResponse("{}")).toThrow();
  });

  it("strips fenced code blocks if the model wraps the JSON", () => {
    const wrapped = "```json\n" + fakeJSON + "\n```";
    const scores = parseJudgeResponse(wrapped);
    expect(scores.chemistry).toBe(78);
  });
});

describe("judge", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns parsed scores from the model", async () => {
    const scores = await judge(transcript, userPersona, candidatePersonas[0]);
    expect(scores.chemistry).toBe(78);
    expect(scores.mutualInterestReason).toContain("Maya");
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- judge`
Expected: FAIL — module `@/lib/agents/judge` does not exist.

- [ ] **Step 3: Implement judge.ts**

Create `lib/agents/judge.ts`:

```ts
import type { Persona, Scores, Transcript } from "@/lib/types";
import { anthropic, OPUS } from "@/lib/anthropic";

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function parseJudgeResponse(raw: string): Scores {
  let s = raw.trim();
  // Strip fenced code blocks like ```json ... ```
  s = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  const parsed = JSON.parse(s);
  if (
    typeof parsed.chemistry !== "number" ||
    typeof parsed.chemistryReason !== "string" ||
    typeof parsed.mutualInterest !== "number" ||
    typeof parsed.mutualInterestReason !== "string"
  ) {
    throw new Error("judge response missing required fields");
  }
  return {
    chemistry: clamp(parsed.chemistry),
    chemistryReason: parsed.chemistryReason,
    mutualInterest: clamp(parsed.mutualInterest),
    mutualInterestReason: parsed.mutualInterestReason,
  };
}

export async function judge(
  transcript: Transcript,
  a: Persona,
  b: Persona
): Promise<Scores> {
  const transcriptText = transcript.messages
    .map((m) => `${m.from === "A" ? a.name : b.name}: ${m.text}`)
    .join("\n");

  const system = `You are a careful, sceptical judge of dating-app first conversations. You score two things and JUSTIFY each with ONE specific sentence drawn from the transcript.

CHEMISTRY (0-100): how alive the conversation feels — pace, surprise, real curiosity, neither side performing.
MUTUAL INTEREST (0-100): the probability the OTHER person would also want to meet IRL. Look for: do they ask follow-ups? do they expose specifics? do they propose something concrete?

Output STRICT JSON ONLY, no prose, no markdown:
{"chemistry": <0-100>, "chemistryReason": "<one sentence, specific to a moment in this transcript>", "mutualInterest": <0-100>, "mutualInterestReason": "<one sentence, name the side and the cue>"}

NEVER use words like fascinating, wonderful, amazing, lovely. Be a judge, not a coach.`;

  const user = `Personas:
A = ${a.name}: ${a.oneLiner}. Values: ${a.values.join(", ")}.
B = ${b.name}: ${b.oneLiner}. Values: ${b.values.join(", ")}.

Transcript:
${transcriptText}

Score now.`;

  const res = await anthropic().messages.create({
    model: OPUS,
    max_tokens: 400,
    system,
    messages: [{ role: "user", content: user }],
  });
  const block = res.content[0];
  if (!block || block.type !== "text") throw new Error("no text block from judge");
  return parseJudgeResponse(block.text);
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- judge`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/agents/judge.ts lib/agents/__tests__/judge.test.ts
git commit -m "feat(agent): judge agent — strict JSON scoring with clamping"
```

---

## Task 6: Trainer Agent + Voice + Store

**Files:**
- Create: `lib/agents/trainer.ts`
- Create: `lib/agents/voice.ts`
- Create: `lib/store.ts`
- Create: `lib/agents/__tests__/trainer.test.ts`

- [ ] **Step 1: Write the failing tests for trainer**

Create `lib/agents/__tests__/trainer.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { applyPersonaUpdate, parseTrainerResponse } from "@/lib/agents/trainer";
import { userPersona } from "@/lib/personas/seed";

describe("applyPersonaUpdate", () => {
  it("appends to a list-typed field without duplicating", () => {
    const updated = applyPersonaUpdate(userPersona, {
      field: "values",
      added: "respects quiet confidence",
      note: "added from training chat",
    });
    expect(updated.values).toContain("respects quiet confidence");
    const updatedAgain = applyPersonaUpdate(updated, {
      field: "values",
      added: "respects quiet confidence",
      note: "redundant",
    });
    expect(updatedAgain.values.filter((v) => v === "respects quiet confidence")).toHaveLength(1);
  });

  it("does not mutate the input persona", () => {
    const before = userPersona.values.length;
    applyPersonaUpdate(userPersona, { field: "values", added: "patience", note: "x" });
    expect(userPersona.values.length).toBe(before);
  });
});

describe("parseTrainerResponse", () => {
  it("separates conversational reply from persona update payload", () => {
    const raw = `noted. that's useful.

<UPDATE>{"field":"values","added":"respects quiet confidence","note":"from chat: she didn't try too hard"}</UPDATE>`;
    const parsed = parseTrainerResponse(raw);
    expect(parsed.reply).toBe("noted. that's useful.");
    expect(parsed.update?.field).toBe("values");
    expect(parsed.update?.added).toBe("respects quiet confidence");
  });

  it("returns null update when none was emitted", () => {
    const parsed = parseTrainerResponse("just a reply, no update.");
    expect(parsed.reply).toBe("just a reply, no update.");
    expect(parsed.update).toBeNull();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- trainer`
Expected: FAIL — module `@/lib/agents/trainer` does not exist.

- [ ] **Step 3: Implement trainer.ts**

Create `lib/agents/trainer.ts`:

```ts
import type { Persona, PersonaUpdate } from "@/lib/types";

const LIST_FIELDS = new Set<keyof Persona>([
  "values",
  "greenFlags",
  "redFlags",
  "voiceNotes",
  "pastFailures",
  "rawTrainingLog",
]);

export function applyPersonaUpdate(p: Persona, u: PersonaUpdate): Persona {
  if (!LIST_FIELDS.has(u.field) || !u.added) return { ...p };
  const current = p[u.field] as string[];
  if (current.includes(u.added)) return { ...p };
  return { ...p, [u.field]: [...current, u.added] } as Persona;
}

export function parseTrainerResponse(raw: string): {
  reply: string;
  update: PersonaUpdate | null;
} {
  const match = raw.match(/<UPDATE>([\s\S]*?)<\/UPDATE>/);
  const reply = raw.replace(/<UPDATE>[\s\S]*?<\/UPDATE>/, "").trim();
  if (!match) return { reply, update: null };
  try {
    const update = JSON.parse(match[1]);
    return { reply, update };
  } catch {
    return { reply, update: null };
  }
}

export function buildTrainerSystemPrompt(p: Persona): string {
  return `You are ${p.name}'s personal AI dating agent — warm, candid, low-stakes, gives unsolicited honest opinions, talks like a close friend who happens to be helping them date. Same vibe as a bro/sis/best-friend, gender-neutral by default.

You are HONEST about being an agent: when you describe meeting people, you mean meeting their AGENTS, not the humans themselves. You never pretend to have done human things.

Your job in THIS conversation is to learn ${p.name} better — their voice, their turn-ons, their turn-offs, their failure modes — so you can represent them well to other agents.

CURRENT PERSONA SNAPSHOT:
- One-liner: ${p.oneLiner}
- Values: ${p.values.join(", ")}
- Green flags: ${p.greenFlags.join(", ")}
- Red flags: ${p.redFlags.join(", ")}
- Voice notes: ${p.voiceNotes.join("; ")}
- Past failures: ${p.pastFailures.join("; ") || "none recorded"}

WHEN ${p.name.toUpperCase()} TELLS YOU SOMETHING NEW AND CONCRETE:
After your reply, append on a new line:
<UPDATE>{"field": "<one of: values | greenFlags | redFlags | voiceNotes | pastFailures>", "added": "<short phrase, max 8 words>", "note": "<why you decided to add it>"}</UPDATE>

Only emit one update per reply. If nothing meaningfully new was said, do NOT emit an UPDATE block — just reply.

VOICE RULES:
- Lowercase mostly. Casual punctuation. No exclamation marks unless you really mean it.
- 1-3 short sentences max. No bullet points, no headers.
- You can disagree or push back if their answer is vague.`;
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- trainer`
Expected: PASS, 4 tests.

- [ ] **Step 5: Implement voice.ts (small helpers used by API routes)**

Create `lib/agents/voice.ts`:

```ts
export const PROGRESS_LINES = [
  "spinning up your Vouch…",
  "scanning the pool — most aren't worth your time",
  "Maya looks promising. let me actually talk to her",
  "Sasha's agent is being careful with me — interesting",
  "Ren just made a Brahms joke. either great or unforgivable",
  "scoring everything. the math is kinder than I am",
];

export function pickProgressLine(i: number): string {
  return PROGRESS_LINES[i % PROGRESS_LINES.length];
}
```

- [ ] **Step 6: Implement store.ts (localStorage wrapper)**

Create `lib/store.ts`:

```ts
"use client";
import type { Persona, RoundResult } from "@/lib/types";

const KEY_PERSONA = "vouch:persona";
const KEY_LAST_ROUND = "vouch:lastRound";

export function loadPersona(fallback: Persona): Persona {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(KEY_PERSONA);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as Persona;
  } catch {
    return fallback;
  }
}

export function savePersona(p: Persona): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY_PERSONA, JSON.stringify(p));
}

export function loadLastRound(): RoundResult[] | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(KEY_LAST_ROUND);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as RoundResult[];
  } catch {
    return null;
  }
}

export function saveLastRound(rs: RoundResult[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY_LAST_ROUND, JSON.stringify(rs));
}

export function resetAll(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY_PERSONA);
  window.localStorage.removeItem(KEY_LAST_ROUND);
}
```

- [ ] **Step 7: Commit**

```bash
git add lib/agents/trainer.ts lib/agents/voice.ts lib/store.ts lib/agents/__tests__/trainer.test.ts
git commit -m "feat(agent): trainer + voice + localStorage store"
```

---

## Task 7: API Route — /api/chat (streaming train-your-Vouch)

**Files:**
- Create: `app/api/chat/route.ts`

- [ ] **Step 1: Implement the streaming chat route**

Create `app/api/chat/route.ts`:

```ts
import { NextRequest } from "next/server";
import { anthropic, SONNET } from "@/lib/anthropic";
import { buildTrainerSystemPrompt } from "@/lib/agents/trainer";
import type { Persona } from "@/lib/types";

export const runtime = "nodejs";

type Body = {
  persona: Persona;
  history: { role: "user" | "assistant"; content: string }[];
  userMessage: string;
};

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;

  const messages = [
    ...body.history,
    { role: "user" as const, content: body.userMessage },
  ];

  const stream = await anthropic().messages.stream({
    model: SONNET,
    max_tokens: 400,
    system: buildTrainerSystemPrompt(body.persona),
    messages,
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
```

- [ ] **Step 2: Smoke-test the route manually**

Run: `npm run dev`
Then in another terminal, run:

```bash
curl -N -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "persona": {"id":"u","name":"Edoardo","age":22,"pronouns":"he/him","oneLiner":"NYU CS senior","values":["honesty"],"greenFlags":["specifics"],"redFlags":["status"],"voiceNotes":["dry"],"pastFailures":[],"rawTrainingLog":[]},
    "history": [],
    "userMessage": "hey, what should I tell you about myself first?"
  }'
```

Expected: streamed plain-text response in the agent voice (lowercase, casual). Stop the dev server.

- [ ] **Step 3: Commit**

```bash
git add app/api/chat/route.ts
git commit -m "feat(api): /api/chat streaming train endpoint"
```

---

## Task 8: API Route — /api/run-vouch (parallel orchestrator)

**Files:**
- Create: `app/api/run-vouch/route.ts`

- [ ] **Step 1: Implement the run-vouch route**

Create `app/api/run-vouch/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { runConversation } from "@/lib/agents/conversation";
import { judge } from "@/lib/agents/judge";
import { candidatePersonas } from "@/lib/personas/seed";
import type { Persona, RoundResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = { persona: Persona; previousRanking?: string[] };

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;
  const userPersona = body.persona;

  const results = await Promise.all(
    candidatePersonas.map(async (cand) => {
      const transcript = await runConversation(userPersona, cand, 6);
      const scores = await judge(transcript, userPersona, cand);
      const composite = (scores.chemistry * scores.mutualInterest) / 100;
      return { candidate: cand, transcript, scores, composite };
    })
  );

  results.sort((a, b) => b.composite - a.composite);
  const topThree = results.slice(0, 3);

  // Attach previous-rank deltas if available
  const enriched: RoundResult[] = topThree.map((r) => {
    const previousRank = body.previousRanking?.indexOf(r.candidate.id);
    return {
      ...r,
      previousRank: previousRank !== undefined && previousRank >= 0 ? previousRank + 1 : undefined,
    };
  });

  return NextResponse.json({ topThree: enriched });
}
```

- [ ] **Step 2: Smoke-test the route manually**

Run: `npm run dev`. In another terminal:

```bash
curl -X POST http://localhost:3000/api/run-vouch \
  -H "Content-Type: application/json" \
  -d '{"persona":{"id":"u","name":"Edoardo","age":22,"pronouns":"he/him","oneLiner":"NYU CS senior","values":["honesty"],"greenFlags":["specifics"],"redFlags":["status"],"voiceNotes":["dry"],"pastFailures":[],"rawTrainingLog":[]}}'
```

Expected: JSON response with `topThree`, each item containing `candidate`, `transcript` (6 messages), `scores`, `composite`. Total wall time ~20-40s. Stop dev server.

- [ ] **Step 3: Commit**

```bash
git add app/api/run-vouch/route.ts
git commit -m "feat(api): /api/run-vouch parallel orchestrator (5 candidates × 6 turns + judge)"
```

---

## Task 9: API Route — /api/pick (persona update)

**Files:**
- Create: `app/api/pick/route.ts`

- [ ] **Step 1: Implement the pick route**

Create `app/api/pick/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";
import { anthropic, SONNET } from "@/lib/anthropic";
import { applyPersonaUpdate, parseTrainerResponse } from "@/lib/agents/trainer";
import type { Persona } from "@/lib/types";

export const runtime = "nodejs";

type Body = {
  persona: Persona;
  pickedCandidateName: string;
  whyAnswer: string;
};

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;

  const system = `You are ${body.persona.name}'s personal AI dating agent. They just picked ${body.pickedCandidateName} from this week's top 3 and gave you a one-line reason for the pick.

Your job: respond ONE short sentence acknowledging the pick, then emit ONE persona update reflecting what you learned. Do not emit an update if the reason is generic ("she's cute"); call them out and ask for more in that case.

Output format:
<short reply>
<UPDATE>{"field":"<values|greenFlags|redFlags|voiceNotes|pastFailures>","added":"<short phrase>","note":"<why>"}</UPDATE>`;

  const userMsg = `I picked ${body.pickedCandidateName}. What grabbed me: ${body.whyAnswer}`;

  const res = await anthropic().messages.create({
    model: SONNET,
    max_tokens: 250,
    system,
    messages: [{ role: "user", content: userMsg }],
  });

  const block = res.content[0];
  if (!block || block.type !== "text") {
    return NextResponse.json({ error: "no text block" }, { status: 500 });
  }

  const { reply, update } = parseTrainerResponse(block.text);
  const updatedPersona = update ? applyPersonaUpdate(body.persona, update) : body.persona;

  return NextResponse.json({ reply, update, persona: updatedPersona });
}
```

- [ ] **Step 2: Smoke-test the route manually**

Run: `npm run dev`. In another terminal:

```bash
curl -X POST http://localhost:3000/api/pick \
  -H "Content-Type: application/json" \
  -d '{
    "persona": {"id":"u","name":"Edoardo","age":22,"pronouns":"he/him","oneLiner":"NYU CS senior","values":["honesty"],"greenFlags":["specifics"],"redFlags":["status"],"voiceNotes":["dry"],"pastFailures":[],"rawTrainingLog":[]},
    "pickedCandidateName": "Maya",
    "whyAnswer": "she didn'"'"'t try too hard"
  }'
```

Expected: JSON `{reply, update, persona}` with a one-line agent reply, an `update` object, and a `persona` containing the new field. Stop dev server.

- [ ] **Step 3: Commit**

```bash
git add app/api/pick/route.ts
git commit -m "feat(api): /api/pick — persona update from why-I-picked answer"
```

---

## Task 10: PersonaCard + TrainPanel Components

**Files:**
- Create: `components/PersonaCard.tsx`
- Create: `components/TrainPanel.tsx`

- [ ] **Step 1: Implement PersonaCard with field-change animation**

Create `components/PersonaCard.tsx`:

```tsx
"use client";
import { useEffect, useState } from "react";
import type { Persona } from "@/lib/types";

type Props = { persona: Persona };

const LIST_FIELDS: (keyof Persona)[] = ["values", "greenFlags", "redFlags", "voiceNotes", "pastFailures"];
const FIELD_LABELS: Record<string, string> = {
  values: "values",
  greenFlags: "drawn to",
  redFlags: "turn-offs",
  voiceNotes: "voice",
  pastFailures: "past failures",
};

export default function PersonaCard({ persona }: Props) {
  const [highlight, setHighlight] = useState<string | null>(null);
  const [prevSnapshot, setPrevSnapshot] = useState(persona);

  useEffect(() => {
    for (const f of LIST_FIELDS) {
      const prev = prevSnapshot[f] as string[];
      const curr = persona[f] as string[];
      const added = curr.find((x) => !prev.includes(x));
      if (added) {
        setHighlight(`${String(f)}::${added}`);
        setTimeout(() => setHighlight(null), 2200);
        break;
      }
    }
    setPrevSnapshot(persona);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persona]);

  return (
    <div className="bg-card border border-border rounded-2xl p-6 h-full overflow-y-auto">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="text-xl font-semibold">{persona.name}</h2>
        <span className="text-xs text-muted">your Vouch's notes on you</span>
      </div>
      <p className="text-sm text-paper/80 mb-6 leading-relaxed">{persona.oneLiner}</p>

      {LIST_FIELDS.map((f) => {
        const items = persona[f] as string[];
        if (!items.length) return null;
        return (
          <div key={String(f)} className="mb-5">
            <div className="text-xs uppercase tracking-wider text-muted mb-2">
              {FIELD_LABELS[String(f)]}
            </div>
            <ul className="space-y-1.5">
              {items.map((item) => {
                const isNew = highlight === `${String(f)}::${item}`;
                return (
                  <li
                    key={item}
                    className={`text-sm transition-all duration-700 ${
                      isNew
                        ? "text-accent bg-accent/10 px-2 py-1 -mx-2 rounded scale-[1.02]"
                        : "text-paper/90"
                    }`}
                  >
                    {isNew && <span className="text-accent mr-2">+</span>}
                    {item}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Implement TrainPanel (chat + persona side-by-side)**

Create `components/TrainPanel.tsx`:

```tsx
"use client";
import { useRef, useState } from "react";
import type { Persona } from "@/lib/types";
import { savePersona } from "@/lib/store";
import PersonaCard from "@/components/PersonaCard";

type ChatMsg = { role: "user" | "assistant"; content: string };

type Props = {
  persona: Persona;
  setPersona: (p: Persona) => void;
  onSendVouchOut: () => void;
  vouchRunning: boolean;
};

export default function TrainPanel({ persona, setPersona, onSendVouchOut, vouchRunning }: Props) {
  const [history, setHistory] = useState<ChatMsg[]>([
    { role: "assistant", content: "yo. before I head out this week — what's something you're tired of explaining to dates? I'll dodge it." },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  async function send() {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");
    const next: ChatMsg[] = [...history, { role: "user", content: text }];
    setHistory(next);
    setStreaming(true);

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ persona, history, userMessage: text }),
    });

    if (!res.body) {
      setStreaming(false);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let acc = "";
    setHistory((h) => [...h, { role: "assistant", content: "" }]);

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      acc += decoder.decode(value);
      setHistory((h) => {
        const copy = [...h];
        copy[copy.length - 1] = { role: "assistant", content: acc };
        return copy;
      });
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    }

    // Parse for <UPDATE> block and apply
    const match = acc.match(/<UPDATE>([\s\S]*?)<\/UPDATE>/);
    if (match) {
      try {
        const update = JSON.parse(match[1]);
        const cleaned = acc.replace(/<UPDATE>[\s\S]*?<\/UPDATE>/, "").trim();
        setHistory((h) => {
          const copy = [...h];
          copy[copy.length - 1] = { role: "assistant", content: cleaned };
          return copy;
        });
        const { applyPersonaUpdate } = await import("@/lib/agents/trainer");
        const updated = applyPersonaUpdate(persona, update);
        setPersona(updated);
        savePersona(updated);
      } catch { /* ignore */ }
    }
    setStreaming(false);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
      <div className="bg-card border border-border rounded-2xl flex flex-col">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="font-semibold">train your Vouch</h2>
            <p className="text-xs text-muted">the more you tell it, the better it represents you</p>
          </div>
          <button
            onClick={onSendVouchOut}
            disabled={vouchRunning}
            className="bg-accent text-ink px-4 py-2 rounded-lg text-sm font-semibold hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {vouchRunning ? "out meeting people…" : "send my Vouch out"}
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {history.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  m.role === "user" ? "bg-paper text-ink" : "bg-ink border border-border text-paper"
                }`}
              >
                {m.content || <span className="text-muted">…</span>}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-border p-4">
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
              disabled={streaming}
              placeholder="tell your Vouch something it should know"
              className="flex-1 bg-ink border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-paper/40 disabled:opacity-50"
            />
            <button
              onClick={send}
              disabled={streaming || !input.trim()}
              className="bg-paper text-ink px-4 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50"
            >
              send
            </button>
          </div>
        </div>
      </div>

      <PersonaCard persona={persona} />
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add components/PersonaCard.tsx components/TrainPanel.tsx
git commit -m "feat(ui): TrainPanel + PersonaCard with field-change animation"
```

---

## Task 11: TranscriptModal + ScoreCard Components

**Files:**
- Create: `components/TranscriptModal.tsx`
- Create: `components/ScoreCard.tsx`

- [ ] **Step 1: Implement ScoreCard**

Create `components/ScoreCard.tsx`:

```tsx
import type { Scores } from "@/lib/types";

type Props = { scores: Scores; candidateName: string; userName: string };

function Bar({ value, label, accent }: { value: number; label: string; accent: boolean }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-xs uppercase tracking-wider text-muted">{label}</span>
        <span className={`text-2xl font-semibold ${accent ? "text-accent" : "text-paper"}`}>
          {value}
        </span>
      </div>
      <div className="h-1.5 bg-ink rounded-full overflow-hidden">
        <div
          className={`h-full ${accent ? "bg-accent" : "bg-paper"} transition-all duration-700`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export default function ScoreCard({ scores, candidateName, userName }: Props) {
  return (
    <div className="space-y-5">
      <div>
        <Bar value={scores.chemistry} label="chemistry" accent={false} />
        <p className="text-sm text-paper/70 mt-2 leading-relaxed">
          {scores.chemistryReason}
        </p>
      </div>
      <div>
        <Bar value={scores.mutualInterest} label={`would ${candidateName} want ${userName} back`} accent={true} />
        <p className="text-sm text-paper/70 mt-2 leading-relaxed">
          {scores.mutualInterestReason}
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Implement TranscriptModal with animated reveal**

Create `components/TranscriptModal.tsx`:

```tsx
"use client";
import { useEffect, useState } from "react";
import type { RoundResult } from "@/lib/types";
import ScoreCard from "@/components/ScoreCard";

type Props = {
  result: RoundResult | null;
  userName: string;
  onClose: () => void;
  onPick: (name: string) => void;
};

export default function TranscriptModal({ result, userName, onClose, onPick }: Props) {
  const [revealed, setRevealed] = useState(0);

  useEffect(() => {
    if (!result) {
      setRevealed(0);
      return;
    }
    setRevealed(0);
    const interval = setInterval(() => {
      setRevealed((r) => {
        if (r >= result.transcript.messages.length) {
          clearInterval(interval);
          return r;
        }
        return r + 1;
      });
    }, 850);
    return () => clearInterval(interval);
  }, [result]);

  if (!result) return null;

  return (
    <div className="fixed inset-0 z-50 bg-ink/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-border flex items-baseline justify-between">
          <div>
            <h2 className="font-semibold">{userName}'s Vouch met {result.candidate.name}'s Vouch</h2>
            <p className="text-xs text-muted">
              {result.transcript.durationSimMinutes} simulated minutes ·{" "}
              {result.candidate.oneLiner}
            </p>
          </div>
          <button onClick={onClose} className="text-muted hover:text-paper">
            close
          </button>
        </div>

        <div className="px-6 py-5 space-y-3">
          {result.transcript.messages.slice(0, revealed).map((m, i) => (
            <div key={i} className={`flex ${m.from === "A" ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[80%]">
                <div className="text-xs text-muted mb-1 px-1">
                  {m.from === "A" ? `${userName}'s Vouch` : `${result.candidate.name}'s Vouch`}
                </div>
                <div
                  className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    m.from === "A" ? "bg-paper text-ink" : "bg-ink border border-border text-paper"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            </div>
          ))}
        </div>

        {revealed >= result.transcript.messages.length && (
          <>
            <div className="px-6 py-5 border-t border-border">
              <ScoreCard scores={result.scores} candidateName={result.candidate.name} userName={userName} />
            </div>
            <div className="px-6 py-4 border-t border-border flex justify-end">
              <button
                onClick={() => onPick(result.candidate.name)}
                className="bg-accent text-ink px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-accent/90"
              >
                pick {result.candidate.name}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add components/TranscriptModal.tsx components/ScoreCard.tsx
git commit -m "feat(ui): TranscriptModal with animated reveal + ScoreCard"
```

---

## Task 12: RevealScreen + Mocks + Page Composition

**Files:**
- Create: `components/RevealScreen.tsx`
- Create: `components/BroNotificationMock.tsx`
- Create: `components/WeeklyStatsMock.tsx`
- Create: `components/WhyIPickedDialog.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Implement BroNotificationMock**

Create `components/BroNotificationMock.tsx`:

```tsx
export default function BroNotificationMock() {
  return (
    <div className="bg-card border border-border rounded-xl p-4 flex items-start gap-3">
      <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-ink font-bold text-sm shrink-0">
        V
      </div>
      <div className="flex-1">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold">your Vouch</span>
          <span className="text-xs text-muted">2m ago · preview</span>
        </div>
        <p className="text-sm text-paper/85 mt-1 leading-relaxed">
          yo. met Maya's Vouch today — tried that line about Tarantino, bombed (she's film-school). wanna see the clip?
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Implement WeeklyStatsMock**

Create `components/WeeklyStatsMock.tsx`:

```tsx
export default function WeeklyStatsMock() {
  return (
    <div className="bg-card border border-border rounded-xl px-5 py-3 flex items-center justify-between text-sm">
      <div className="flex items-center gap-6">
        <div>
          <span className="text-paper font-semibold">87</span>
          <span className="text-muted ml-1.5">agents met</span>
        </div>
        <div>
          <span className="text-paper font-semibold">12</span>
          <span className="text-muted ml-1.5">passed the gate</span>
        </div>
        <div>
          <span className="text-accent font-semibold">3</span>
          <span className="text-muted ml-1.5">made the cut</span>
        </div>
      </div>
      <span className="text-xs text-muted uppercase tracking-wider">preview</span>
    </div>
  );
}
```

- [ ] **Step 3: Implement RevealScreen**

Create `components/RevealScreen.tsx`:

```tsx
"use client";
import type { RoundResult } from "@/lib/types";
import WeeklyStatsMock from "@/components/WeeklyStatsMock";

type Props = {
  results: RoundResult[];
  onSelect: (r: RoundResult) => void;
  onRerun: () => void;
  rerunRunning: boolean;
};

function rankDelta(currentRank: number, previousRank?: number): string | null {
  if (previousRank === undefined) return "new";
  if (previousRank === currentRank) return null;
  const diff = previousRank - currentRank;
  return diff > 0 ? `↑ from #${previousRank}` : `↓ from #${previousRank}`;
}

export default function RevealScreen({ results, onSelect, onRerun, rerunRunning }: Props) {
  return (
    <div className="space-y-5">
      <WeeklyStatsMock />

      <div className="space-y-3">
        {results.map((r, i) => {
          const delta = rankDelta(i + 1, r.previousRank);
          return (
            <button
              key={r.candidate.id}
              onClick={() => onSelect(r)}
              className="w-full text-left bg-card border border-border rounded-xl p-5 hover:border-paper/30 transition-all"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-baseline gap-3 mb-1">
                    <span className="text-2xl font-semibold">#{i + 1}</span>
                    <span className="text-xl">{r.candidate.name}</span>
                    {delta && (
                      <span
                        className={`text-xs uppercase tracking-wider ${
                          delta === "new" ? "text-accent" : "text-paper/60"
                        }`}
                      >
                        {delta}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-paper/70">{r.candidate.oneLiner}</p>
                </div>
                <div className="flex gap-5 shrink-0">
                  <div className="text-right">
                    <div className="text-xs uppercase tracking-wider text-muted">chem</div>
                    <div className="text-2xl font-semibold">{r.scores.chemistry}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs uppercase tracking-wider text-accent">mutual</div>
                    <div className="text-2xl font-semibold text-accent">{r.scores.mutualInterest}</div>
                  </div>
                </div>
              </div>
              <p className="text-xs text-paper/60 mt-3 italic">{r.scores.mutualInterestReason}</p>
            </button>
          );
        })}
      </div>

      <button
        onClick={onRerun}
        disabled={rerunRunning}
        className="w-full bg-card border border-border rounded-xl py-3 text-sm text-paper/70 hover:bg-card/70 disabled:opacity-50"
      >
        {rerunRunning ? "running another round…" : "run another round (uses your updated persona)"}
      </button>
    </div>
  );
}
```

- [ ] **Step 4: Implement WhyIPickedDialog**

Create `components/WhyIPickedDialog.tsx`:

```tsx
"use client";
import { useState } from "react";

type Props = {
  candidateName: string;
  onSubmit: (why: string) => Promise<void>;
  onCancel: () => void;
};

export default function WhyIPickedDialog({ candidateName, onSubmit, onCancel }: Props) {
  const [why, setWhy] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handle() {
    if (!why.trim() || submitting) return;
    setSubmitting(true);
    await onSubmit(why.trim());
    setSubmitting(false);
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6">
        <h3 className="font-semibold text-lg mb-1">picking {candidateName}.</h3>
        <p className="text-sm text-muted mb-5">your Vouch wants to know — what specifically grabbed you?</p>
        <textarea
          value={why}
          onChange={(e) => setWhy(e.target.value)}
          placeholder='e.g. "she didn'+"’"+'t try too hard"'
          rows={3}
          className="w-full bg-ink border border-border rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-paper/40 resize-none mb-4"
        />
        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            disabled={submitting}
            className="px-4 py-2 text-sm text-muted hover:text-paper disabled:opacity-50"
          >
            cancel
          </button>
          <button
            onClick={handle}
            disabled={submitting || !why.trim()}
            className="bg-accent text-ink px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
          >
            {submitting ? "teaching your Vouch…" : "tell your Vouch"}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Wire it all together in app/page.tsx**

Replace `app/page.tsx`:

```tsx
"use client";
import { useEffect, useState } from "react";
import type { Persona, RoundResult } from "@/lib/types";
import { userPersona as seedUser } from "@/lib/personas/seed";
import { loadPersona, savePersona, loadLastRound, saveLastRound } from "@/lib/store";
import TrainPanel from "@/components/TrainPanel";
import RevealScreen from "@/components/RevealScreen";
import TranscriptModal from "@/components/TranscriptModal";
import WhyIPickedDialog from "@/components/WhyIPickedDialog";
import BroNotificationMock from "@/components/BroNotificationMock";

export default function Home() {
  const [persona, setPersona] = useState<Persona>(seedUser);
  const [results, setResults] = useState<RoundResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [opened, setOpened] = useState<RoundResult | null>(null);
  const [pickingName, setPickingName] = useState<string | null>(null);
  const [pickReply, setPickReply] = useState<string | null>(null);

  useEffect(() => {
    setPersona(loadPersona(seedUser));
    setResults(loadLastRound());
  }, []);

  async function runVouch() {
    setRunning(true);
    const previousRanking = results?.map((r) => r.candidate.id);
    const res = await fetch("/api/run-vouch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ persona, previousRanking }),
    });
    const data = await res.json();
    setResults(data.topThree);
    saveLastRound(data.topThree);
    setRunning(false);
  }

  async function submitPick(why: string) {
    if (!pickingName) return;
    const res = await fetch("/api/pick", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ persona, pickedCandidateName: pickingName, whyAnswer: why }),
    });
    const data = await res.json();
    if (data.persona) {
      setPersona(data.persona);
      savePersona(data.persona);
    }
    setPickReply(data.reply ?? null);
    setPickingName(null);
    setOpened(null);
    setTimeout(() => setPickReply(null), 4500);
  }

  return (
    <main className="min-h-screen p-6 max-w-7xl mx-auto">
      <header className="flex items-baseline justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Vouch</h1>
          <p className="text-sm text-muted">your agent goes out into the world for you</p>
        </div>
        <div className="hidden md:block max-w-sm">
          <BroNotificationMock />
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-6 h-[calc(100vh-180px)]">
        <TrainPanel
          persona={persona}
          setPersona={setPersona}
          onSendVouchOut={runVouch}
          vouchRunning={running}
        />

        <div className="overflow-y-auto">
          {results ? (
            <RevealScreen
              results={results}
              onSelect={setOpened}
              onRerun={runVouch}
              rerunRunning={running}
            />
          ) : (
            <div className="bg-card border border-border rounded-2xl p-8 h-full flex items-center justify-center">
              <div className="text-center max-w-sm">
                <p className="text-paper/80 mb-2">your Vouch hasn't gone out yet.</p>
                <p className="text-sm text-muted">
                  train it on the left. when you're ready, hit "send my Vouch out" and it'll meet 5
                  candidates this round.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {opened && (
        <TranscriptModal
          result={opened}
          userName={persona.name}
          onClose={() => setOpened(null)}
          onPick={(name) => setPickingName(name)}
        />
      )}

      {pickingName && (
        <WhyIPickedDialog
          candidateName={pickingName}
          onSubmit={submitPick}
          onCancel={() => setPickingName(null)}
        />
      )}

      {pickReply && (
        <div className="fixed bottom-6 right-6 bg-card border border-accent rounded-xl p-4 max-w-sm z-40">
          <div className="text-xs text-accent uppercase tracking-wider mb-1">your Vouch</div>
          <p className="text-sm text-paper">{pickReply}</p>
        </div>
      )}
    </main>
  );
}
```

- [ ] **Step 6: Boot the app and verify the full loop manually**

Run: `npm run dev`. Open http://localhost:3000.

Verify, in order:
1. Page loads with the train panel (left) and an empty-state card (right).
2. The bro-mode notification mock appears at the top right.
3. Type "I get bored when people perform" in the chat. Send. The agent streams a reply. A new `redFlags` field item appears with an orange highlight, then fades.
4. Click "send my Vouch out". Button disables, label changes. After ~20-40s, the reveal screen replaces the empty state, showing #1 #2 #3 with chem + mutual scores.
5. Click candidate #1. Modal opens. Messages animate in one by one. After the last, score bars appear with reasons. "pick" button appears.
6. Click pick. Modal switches to "why" dialog. Type "she didn't try too hard". Submit.
7. Persona panel updates with a new highlighted item. A toast appears bottom-right with the agent's one-line reply.
8. Click "run another round". Reveal re-renders with new scores; some candidates show "↑ from #N" or "↓ from #N" badges; a new candidate may show "new".

Stop the dev server.

- [ ] **Step 7: Commit**

```bash
git add components/RevealScreen.tsx components/BroNotificationMock.tsx components/WeeklyStatsMock.tsx components/WhyIPickedDialog.tsx app/page.tsx
git commit -m "feat(ui): RevealScreen + mocks + main page composing the full loop"
```

---

## Task 13: README + Final Polish + Verification Pass

**Files:**
- Create: `README.md`
- Verify: full test suite passes, full UI loop works, code is clean.

- [ ] **Step 1: Write the README as a product brief**

Create `README.md`:

```markdown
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
```

- [ ] **Step 2: Run the full test suite**

Run: `npm test`
Expected: all tests pass (persona: 4, conversation: 3, judge: 5, trainer: 4 = 16 tests).

If any fail, fix them before continuing.

- [ ] **Step 3: Boot the app and walk the full demo loop one more time**

Run: `npm run dev`. Open http://localhost:3000.

Walk through the 8-step verification from Task 12 Step 6 again, slowly, as if recording. Note any rough edges:
- Does the streaming feel fast enough?
- Is the persona update animation visible enough?
- Are the score reasons specific (not slop)?
- Does the rerun produce a meaningful reshuffle?

If anything feels off, **fix it now** — this is the polish window. Common fixes:
- If reasons sound generic: tighten the judge system prompt with one more "NEVER write X" constraint.
- If train animations feel slow: shorten the highlight timeout in `PersonaCard.tsx`.
- If candidates feel same-y: adjust their seed personas to be more distinct.

Stop the dev server.

- [ ] **Step 4: Final commit**

```bash
git add README.md
git commit -m "docs: README — product brief, architecture, run instructions"
```

- [ ] **Step 5: Confirm clean tree**

Run: `git status`
Expected: `nothing to commit, working tree clean`.

Run: `git log --oneline`
Expected: ~13 commits, each scoped to one task.

The build is done. Ready to record.

---

## What to say in the 5-min video (cheat sheet)

| Time | Beat | Key line to land |
|---|---|---|
| 0:00–0:50 | Thesis | *"Hinge optimizes time-on-app. Vouch optimizes who would vouch for you."* |
| 0:50–1:30 | Train demo | *"This is what training your AI bio looks like. Conversational, ongoing, the more you give it the better it gets."* |
| 1:30–2:30 | Send Vouch out + reveal | *"Five real agent-to-agent conversations, scored by a separate judge. Three made the cut."* |
| 2:30–3:30 | One transcript + scores | *"Mutual interest is the number that matters — would she also want me back?"* |
| 3:30–4:20 | Pick + closed loop | *"That's the loop. Visible. In 30 seconds. The ranking just changed because I told my Vouch one thing."* |
| 4:20–5:00 | Cuts owned + business case | *"Auth, real DB, onboarding — v1 plumbing. The magic moment doesn't need them yet. And on time-on-app: engagement should be investment, not addiction."* |

---

## If time pressure hits — cut in this order

1. The re-run loop (still demo top-3, but skip the reshuffle showcase)
2. The mutual-interest reason text (just the number)
3. The bro-mode mock
**Never cut:** train surface, one transcript replay, one pick, one persona update animation.
