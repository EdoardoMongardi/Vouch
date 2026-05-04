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
