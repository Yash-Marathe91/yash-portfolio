"use client";

import { useState, useEffect } from "react";
import { FileText, X, Download, ExternalLink } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

export default function ResumeModalButton({ url }: { url: string }) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const handleOpen = () => {
    trackEvent("resume_download", "Hero Resume Preview");
    setIsOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="magnetic flex items-center justify-center gap-2 border border-border-glass text-on-surface px-5 py-3 sm:px-7 sm:py-4 uppercase hover:bg-surface-elevated hover:border-primary transition-colors w-full sm:w-auto text-center cursor-pointer"
      >
        <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
        <span>Resume</span>
      </button>

      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-[1060] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[86vh] bg-surface-elevated border border-primary/40 shadow-[0_0_60px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-border-glass bg-background/90">
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-primary" />
                <span className="font-mono text-xs sm:text-sm uppercase tracking-widest text-foreground">
                  Curriculum Vitae // PDF Preview
                </span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent("resume_download", "Hero Resume Download")}
                  className="inline-flex items-center gap-1.5 bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 border border-border-glass hover:border-primary text-on-surface px-2.5 py-1.5 text-[11px] font-mono uppercase transition-colors"
                  title="Open in new tab"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">New Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 border border-border-glass text-on-surface-variant hover:text-primary hover:border-primary transition-colors cursor-pointer"
                  aria-label="Close resume modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-[#0b0a0e] relative flex flex-col">
              <iframe
                src={`${url}#view=FitH`}
                title="Resume Preview"
                className="w-full h-full border-0"
              />
              <div className="sm:hidden p-3 border-t border-border-glass bg-background/95 text-center">
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full bg-primary-container text-on-primary-container py-2.5 text-xs font-mono uppercase tracking-widest"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open Full PDF on Mobile
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
