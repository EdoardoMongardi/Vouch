"use client";
import { useEffect, useRef, useState } from "react";

type Props = {
  candidateName: string;
  onSubmit: (why: string) => Promise<void>;
  onCancel: () => void;
};

export default function WhyIPickedDialog({ candidateName, onSubmit, onCancel }: Props) {
  const [why, setWhy] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, submitting]);

  async function handle() {
    if (!why.trim() || submitting) return;
    setSubmitting(true);
    await onSubmit(why.trim());
    setSubmitting(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
      onClick={() => !submitting && onCancel()}
    >
      <div
        className="bg-card border border-border rounded-2xl max-w-md w-full p-6 animate-scale-in shadow-2xl shadow-black/60"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-semibold text-lg tracking-tight mb-1">picking {candidateName}.</h3>
        <p className="text-sm text-muted mb-5 leading-relaxed">
          your Vouch wants to know — what specifically grabbed you?
        </p>
        <textarea
          ref={textareaRef}
          value={why}
          onChange={(e) => setWhy(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handle();
          }}
          placeholder={'e.g. "she didn’t try too hard"'}
          rows={3}
          disabled={submitting}
          className="w-full bg-ink border border-border rounded-lg px-4 py-3 text-sm placeholder:text-muted focus:outline-none focus:border-paper/30 focus:bg-ink/80 resize-none mb-4 disabled:opacity-50 transition-colors"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-muted uppercase tracking-wider">⌘ + ⏎ to send</span>
          <div className="flex gap-2">
            <button
              onClick={onCancel}
              disabled={submitting}
              className="px-4 py-2 text-sm text-muted hover:text-paper disabled:opacity-50 transition-colors"
            >
              cancel
            </button>
            <button
              onClick={handle}
              disabled={submitting || !why.trim()}
              className="bg-accent text-ink px-5 py-2 rounded-lg text-sm font-semibold tracking-tight hover:bg-accent/90 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-accent/20"
            >
              {submitting ? "teaching your Vouch…" : "tell your Vouch"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
