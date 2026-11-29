import Link from "next/link";
import { Terminal, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-4 py-24">
      <div className="max-w-lg w-full border border-primary/40 bg-surface-elevated/80 p-6 sm:p-10 flex flex-col gap-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-primary">
          <Terminal className="w-4 h-4" />
          <span>SYSTEM ERROR // 404</span>
        </div>
        <h1 className="text-4xl sm:text-6xl font-heading uppercase text-foreground leading-none">
          Route Not Found
        </h1>
        <p className="font-mono text-xs sm:text-sm text-on-surface-variant leading-relaxed">
          &gt; The requested endpoint does not exist on this server node. Verify the path or return to root.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary px-6 py-3 font-mono text-xs uppercase tracking-widest transition-colors w-full sm:w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Portfolio</span>
        </Link>
      </div>
    </main>
  );
}
