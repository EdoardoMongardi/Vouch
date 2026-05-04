"use client";
import { useEffect, useRef, useState } from "react";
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

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1 py-1">
      <span className="w-1.5 h-1.5 rounded-full bg-muted animate-pulse-dot" style={{ animationDelay: "0ms" }} />
      <span className="w-1.5 h-1.5 rounded-full bg-muted animate-pulse-dot" style={{ animationDelay: "160ms" }} />
      <span className="w-1.5 h-1.5 rounded-full bg-muted animate-pulse-dot" style={{ animationDelay: "320ms" }} />
    </span>
  );
}

export default function TrainPanel({ persona, setPersona, onSendVouchOut, vouchRunning }: Props) {
  const [history, setHistory] = useState<ChatMsg[]>([
    { role: "assistant", content: "yo — what actually happened today? a meeting that went weird, a small win, a story from class, anything you'd tell a friend over a beer. tell me one thing and I'll find a way to bring it up when it fits." },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [history]);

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
    }

    let working: Persona = persona;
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
        working = applyPersonaUpdate(working, update);
      } catch { /* ignore */ }
    }
    if (!working.rawTrainingLog.includes(text)) {
      const TRAINING_LOG_CAP = 30;
      const nextLog = [...working.rawTrainingLog, text].slice(-TRAINING_LOG_CAP);
      working = { ...working, rawTrainingLog: nextLog };
    }
    setPersona(working);
    savePersona(working);
    setStreaming(false);
    inputRef.current?.focus();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full min-h-0">
      {/* CHAT CARD */}
      <div className="bg-card border border-border rounded-2xl flex flex-col h-full min-h-0 overflow-hidden shadow-2xl shadow-black/40">
        <div className="flex-shrink-0 px-6 py-4 border-b border-border flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-semibold tracking-tight">train your Vouch</h2>
            <p className="text-xs text-muted mt-0.5">the more you tell it, the better it represents you</p>
          </div>
          <button
            onClick={onSendVouchOut}
            disabled={vouchRunning}
            className="bg-accent text-ink px-4 py-2 rounded-lg text-sm font-semibold tracking-tight hover:bg-accent/90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all whitespace-nowrap shadow-lg shadow-accent/20"
          >
            {vouchRunning ? "out meeting people…" : "send my Vouch out"}
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-4">
          {history.map((m, i) => (
            <div
              key={i}
              className={`flex animate-fade-in ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[88%] px-4 py-2.5 rounded-2xl text-[13.5px] leading-relaxed ${
                  m.role === "user"
                    ? "bg-paper text-ink rounded-br-md"
                    : "bg-ink/60 border border-border text-paper rounded-bl-md"
                }`}
              >
                {m.content || <TypingDots />}
              </div>
            </div>
          ))}
        </div>

        <div className="flex-shrink-0 border-t border-border p-4 bg-card/80">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
              disabled={streaming}
              placeholder="tell your Vouch something it should know"
              className="flex-1 bg-ink border border-border rounded-lg px-4 py-2.5 text-sm placeholder:text-muted focus:outline-none focus:border-paper/30 focus:bg-ink/80 disabled:opacity-50 transition-colors"
            />
            <button
              onClick={send}
              disabled={streaming || !input.trim()}
              className="bg-paper text-ink px-4 py-2.5 rounded-lg text-sm font-semibold tracking-tight hover:bg-paper/90 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              send
            </button>
          </div>
        </div>
      </div>

      {/* PERSONA CARD */}
      <div className="h-full min-h-0 overflow-hidden">
        <PersonaCard persona={persona} />
      </div>
    </div>
  );
}
