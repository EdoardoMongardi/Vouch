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
    try {
      const previousRanking = results?.map((r) => r.candidate.id);
      const res = await fetch("/api/run-vouch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona, previousRanking }),
      });
      if (!res.ok) {
        console.error("run-vouch failed:", res.status, await res.text());
        return;
      }
      const data = await res.json();
      if (Array.isArray(data?.topThree)) {
        setResults(data.topThree);
        saveLastRound(data.topThree);
      }
    } catch (err) {
      console.error("run-vouch threw:", err);
    } finally {
      setRunning(false);
    }
  }

  async function submitPick(why: string) {
    if (!pickingName) return;
    try {
      const res = await fetch("/api/pick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona, pickedCandidateName: pickingName, whyAnswer: why }),
      });
      if (!res.ok) {
        console.error("pick failed:", res.status, await res.text());
        setPickReply("hm — couldn't tell your Vouch this time. try again?");
        return;
      }
      const data = await res.json();
      if (data.persona) {
        setPersona(data.persona);
        savePersona(data.persona);
      }
      setPickReply(data.reply ?? null);
    } catch (err) {
      console.error("pick threw:", err);
      setPickReply("hm — couldn't tell your Vouch this time. try again?");
    } finally {
      setPickingName(null);
      setOpened(null);
      setTimeout(() => setPickReply(null), 4500);
    }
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
