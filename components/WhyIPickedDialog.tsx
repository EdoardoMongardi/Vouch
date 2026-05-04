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
          placeholder={'e.g. "she didn’t try too hard"'}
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
