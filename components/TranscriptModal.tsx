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

  useEffect(() => {
    if (!result) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [result, onClose]);

  if (!result) return null;

  const allRevealed = revealed >= result.transcript.messages.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-card border border-border rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-scale-in shadow-2xl shadow-black/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-shrink-0 px-6 py-4 border-b border-border flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-semibold tracking-tight">
              {userName}'s Vouch met {result.candidate.name}'s Vouch
            </h2>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              {result.transcript.durationSimMinutes} simulated minutes · {result.candidate.oneLiner}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-muted hover:text-paper text-xs uppercase tracking-wider transition-colors"
            aria-label="Close transcript"
          >
            esc
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="px-6 py-5 space-y-3">
            {result.transcript.messages.slice(0, revealed).map((m, i) => (
              <div key={i} className={`flex animate-fade-in ${m.from === "A" ? "justify-end" : "justify-start"}`}>
                <div className="max-w-[82%]">
                  <div className="text-[10px] uppercase tracking-[0.12em] text-muted mb-1 px-1 font-medium">
                    {m.from === "A" ? `${userName}'s Vouch` : `${result.candidate.name}'s Vouch`}
                  </div>
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-[13.5px] leading-relaxed ${
                      m.from === "A"
                        ? "bg-paper text-ink rounded-br-md"
                        : "bg-ink/60 border border-border text-paper rounded-bl-md"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {allRevealed && (
            <div className="animate-fade-in">
              <div className="px-6 py-5 border-t border-border bg-ink/30">
                <ScoreCard scores={result.scores} candidateName={result.candidate.name} userName={userName} />
              </div>
            </div>
          )}
        </div>

        {allRevealed && (
          <div className="flex-shrink-0 px-6 py-4 border-t border-border flex items-center justify-between gap-4 bg-card animate-fade-in">
            <span className="text-xs text-muted">picking is irreversible for this round</span>
            <button
              onClick={() => onPick(result.candidate.name)}
              className="bg-accent text-ink px-5 py-2.5 rounded-lg text-sm font-semibold tracking-tight hover:bg-accent/90 active:scale-[0.98] transition-all shadow-lg shadow-accent/20"
            >
              pick {result.candidate.name} →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
