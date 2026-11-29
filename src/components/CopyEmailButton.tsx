"use client";

import { useState } from "react";
import { Mail, Check, Copy } from "lucide-react";

export default function CopyEmailButton({
  email,
  compact = false,
}: {
  email: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  if (!email) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center justify-center gap-2 border border-border-glass hover:border-primary text-on-surface-variant hover:text-primary transition-colors font-mono uppercase tracking-wider cursor-pointer ${
        compact
          ? "px-3 py-1.5 text-[10px] sm:text-xs bg-background/60"
          : "px-4 py-3 sm:px-5 sm:py-4 text-xs sm:text-sm bg-surface-elevated/40 w-full sm:w-auto"
      }`}
      title={`Copy ${email}`}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-primary">Copied!</span>
        </>
      ) : (
        <>
          <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="truncate max-w-[190px] sm:max-w-none">
            {compact ? email : "Copy Email"}
          </span>
          <Copy className="w-3 h-3 opacity-60 shrink-0" />
        </>
      )}
    </button>
  );
}
