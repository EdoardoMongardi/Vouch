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
