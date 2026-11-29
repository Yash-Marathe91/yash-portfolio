export default function Loading() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 gap-4">
      <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-primary">
        <span className="h-2.5 w-2.5 rounded-full bg-primary animate-ping" />
        <span>Initializing Portfolio Core...</span>
      </div>
      <div className="w-48 h-1 bg-surface-container overflow-hidden border border-border-glass">
        <div className="h-full w-1/2 bg-primary animate-pulse" />
      </div>
    </div>
  );
}
