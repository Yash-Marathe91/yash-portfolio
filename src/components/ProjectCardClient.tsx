"use client";

import { useState, useEffect } from "react";
import {
  Code,
  Star,
  GitFork,
  ExternalLink,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  FileText,
} from "lucide-react";
import { Project } from "@/data/projects";
import { trackEvent } from "@/lib/analytics";

interface RepoData {
  stargazers_count?: number;
  forks_count?: number;
  updated_at?: string;
  description?: string;
}

export interface RepoPreview {
  kind: "readme";
  title: string;
  snippet: string;
  fullContent: string;
}

interface ProjectCardClientProps {
  project: Project;
  index: number;
  repoData: RepoData | null;
  repoPreview: RepoPreview | null;
  githubUrl: string;
}

function renderInlineMarkdown(text: string) {
  const cleaned = text.replace(/!\[[^\]]*\]\([^)]*\)/g, "").trim();
  const tokens = cleaned.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 bg-surface-container border border-border-glass font-mono text-xs text-primary"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="text-foreground font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    }
    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noreferrer"
          className="text-primary underline underline-offset-2 hover:text-foreground"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

function FormattedMarkdown({ content }: { content: string }) {
  const sanitized = content
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<img[^>]*>/gi, "")
    .replace(/<\/?(?:div|p|span|center|br|align)[^>]*>/gi, "\n");

  const blocks = sanitized.split(/(```[\s\S]*?```)/g);

  return (
    <div className="flex flex-col gap-3 text-sm sm:text-base text-on-surface-variant leading-relaxed">
      {blocks.map((block, bIdx) => {
        if (block.startsWith("```") && block.endsWith("```")) {
          const lines = block.slice(3, -3).split("\n");
          const codeBody = (lines[0]?.match(/^[a-zA-Z0-9_-]+$/) ? lines.slice(1) : lines).join("\n").trim();
          return (
            <pre
              key={bIdx}
              className="p-3.5 bg-[#0b0a0f] border border-border-glass font-mono text-xs text-on-surface overflow-x-auto leading-relaxed"
            >
              <code>{codeBody}</code>
            </pre>
          );
        }

        return block
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line.length > 0 && !line.startsWith("[![") && line !== "---")
          .map((line, lIdx) => {
            const key = `${bIdx}-${lIdx}`;
            if (line.startsWith("### ")) {
              return (
                <h4 key={key} className="font-heading uppercase text-lg text-primary mt-2">
                  {renderInlineMarkdown(line.slice(4))}
                </h4>
              );
            }
            if (line.startsWith("## ")) {
              return (
                <h3 key={key} className="font-heading uppercase text-xl text-foreground border-b border-border-glass/60 pb-1 mt-3">
                  {renderInlineMarkdown(line.slice(3))}
                </h3>
              );
            }
            if (line.startsWith("# ")) {
              return (
                <h2 key={key} className="font-heading uppercase text-2xl text-foreground mt-2">
                  {renderInlineMarkdown(line.slice(2))}
                </h2>
              );
            }
            if (/^[-*+]\s+/.test(line)) {
              return (
                <div key={key} className="flex items-start gap-2 pl-2">
                  <span className="text-primary mt-1.5 text-xs">▸</span>
                  <span>{renderInlineMarkdown(line.replace(/^[-*+]\s+/, ""))}</span>
                </div>
              );
            }
            if (/^\d+\.\s+/.test(line)) {
              const num = line.match(/^(\d+)\.\s+/)?.[1];
              return (
                <div key={key} className="flex items-start gap-2 pl-2">
                  <span className="font-mono text-xs text-primary mt-1">{num}.</span>
                  <span>{renderInlineMarkdown(line.replace(/^\d+\.\s+/, ""))}</span>
                </div>
              );
            }
            return <p key={key}>{renderInlineMarkdown(line)}</p>;
          });
      })}
    </div>
  );
}

export default function ProjectCardClient({
  project,
  index,
  repoData,
  repoPreview,
  githubUrl,
}: ProjectCardClientProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const images = (project.images || []).filter(Boolean);
  const hasImages = images.length > 0;
  const projectCode = `PRJ-${String(index + 1).padStart(2, "0")}`;
  const description = project.description || repoData?.description || "";
  const fullDetails =
    project.longDescription ||
    (repoPreview?.kind === "readme" ? repoPreview.fullContent : description);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  return (
    <>
      <article className="group relative bg-surface-elevated border border-border-glass flex flex-col hover:border-primary/50 transition-all duration-300 h-full overflow-hidden">
        {/* 16:9 Visual Frame: Uploaded Photo OR README/Code Preview */}
        <div
          onClick={() => {
            trackEvent("project_open", project.title);
            setIsModalOpen(true);
          }}
          className="relative w-full aspect-video bg-[#09080c] border-b border-border-glass overflow-hidden cursor-pointer"
        >
          {hasImages ? (
            <>
              <img
                src={images[0]}
                alt={project.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#161616] via-transparent to-black/40 opacity-80" />
            </>
          ) : repoPreview ? (
            <div className="w-full h-full flex flex-col bg-[#0b0a0f] text-left">
              {/* Mini File Window Top Bar */}
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#141219] border-b border-border-glass/80 shrink-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                  <FileText className="w-3 h-3 text-primary shrink-0" />
                  <span className="font-mono text-[9px] sm:text-[10px] text-on-surface truncate">
                    {repoPreview.title}
                  </span>
                </div>
                <span className="font-mono text-[8px] uppercase text-primary/70 shrink-0">
                  {projectCode}
                </span>
              </div>
              {/* Code / README Snippet */}
              <pre className="p-2 sm:p-2.5 font-mono text-[8px] sm:text-[9.5px] leading-relaxed text-on-surface-variant/85 overflow-hidden whitespace-pre-wrap break-words flex-1 select-none">
                {repoPreview.snippet}
              </pre>
              <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#0b0a0f] to-transparent pointer-events-none" />
            </div>
          ) : (
            <div className="w-full h-full bg-[#09080c]" />
          )}

          {/* Category & Index Badges (shown over photos or blueprint) */}
          {(hasImages || !repoPreview) && (
            <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5 z-10 pointer-events-none">
              <span className="font-mono text-[9px] tracking-wider uppercase bg-black/80 backdrop-blur-md border border-primary/30 text-primary px-1.5 py-0.5">
                {projectCode}
              </span>
              {project.category && (
                <span className="font-mono text-[9px] tracking-wider uppercase bg-black/80 backdrop-blur-md border border-border-glass text-on-surface px-1.5 py-0.5 truncate max-w-[60%]">
                  {project.category}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Compact Card Body */}
        <div className="p-3 sm:p-4 flex flex-col flex-1 gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <h3
              onClick={() => setIsModalOpen(true)}
              className="text-base sm:text-lg xl:text-xl font-heading uppercase text-foreground group-hover:text-primary transition-colors cursor-pointer leading-snug line-clamp-2"
            >
              {project.title}
            </h3>
          </div>

          <p className="text-xs sm:text-sm text-on-surface-variant line-clamp-2 flex-grow leading-relaxed">
            {description}
          </p>

          {/* Compact GitHub Metrics + Category */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-on-surface-variant">
            {repoData ? (
              <div className="flex items-center gap-2.5">
                <span className="flex items-center gap-1">
                  <Star className="w-3 h-3 text-primary-container" />
                  {repoData.stargazers_count ?? 0}
                </span>
                <span className="flex items-center gap-1">
                  <GitFork className="w-3 h-3 text-primary-container" />
                  {repoData.forks_count ?? 0}
                </span>
              </div>
            ) : (
              <span />
            )}
            <span className="text-primary/80 uppercase truncate max-w-[110px]">
              {project.category || ""}
            </span>
          </div>

          {/* Tech Stack (Capped at 3 for compact 2/4-col cards) */}
          <div className="flex flex-wrap gap-1.5 mt-auto">
            {project.stack.slice(0, 3).map((tech) => (
              <span
                key={tech}
                className="text-[9px] sm:text-[10px] font-mono uppercase bg-surface-container px-2 py-0.5 border border-border-glass text-on-surface truncate max-w-[95px]"
              >
                {tech}
              </span>
            ))}
            {project.stack.length > 3 && (
              <span className="text-[9px] sm:text-[10px] font-mono uppercase bg-surface-container px-1.5 py-0.5 border border-border-glass text-primary">
                +{project.stack.length - 3}
              </span>
            )}
          </div>

          {/* Compact Action Bar */}
          <div className="pt-2.5 border-t border-border-glass/70 flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              {project.demo && (
                <a
                  href={project.demo}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent("project_demo", project.title)}
                  className="inline-flex items-center gap-1 bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary px-2 py-1 text-[10px] font-mono uppercase tracking-wider transition-colors"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Demo</span>
                </a>
              )}
              {project.github && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent("project_code", project.title)}
                  className="inline-flex items-center gap-1 border border-border-glass hover:border-primary text-on-surface hover:text-primary px-2 py-1 text-[10px] font-mono uppercase tracking-wider transition-colors"
                >
                  <Code className="w-3 h-3" />
                  <span>Code</span>
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                trackEvent("project_open", project.title);
                setActiveImageIdx(0);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
              title="Inspect Case Study"
            >
              <span>Info</span>
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Hover Glow */}
        <div className="absolute inset-0 bg-glow-red opacity-0 group-hover:opacity-50 mix-blend-screen transition-opacity pointer-events-none blur-3xl" />
      </article>

      {/* Case Study Detail Modal */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-[1050] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl bg-surface-elevated border border-primary/40 shadow-[0_0_60px_rgba(0,0,0,0.9)] overflow-hidden my-auto max-h-[90vh] flex flex-col"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-border-glass bg-background/80">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs text-primary border border-primary/30 px-2 py-0.5 shrink-0">
                  {projectCode}
                </span>
                <span className="font-mono text-xs uppercase text-on-surface-variant truncate">
                  {project.category || "Full Stack"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 border border-border-glass text-on-surface-variant hover:text-primary hover:border-primary transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto p-6 flex flex-col gap-6">
              {/* Gallery if uploaded images exist */}
              {hasImages && (
                <div className="flex flex-col gap-3">
                  <div className="relative w-full aspect-video bg-black border border-border-glass overflow-hidden">
                    <img
                      src={images[activeImageIdx] || images[0]}
                      alt={`${project.title} preview ${activeImageIdx + 1}`}
                      className="w-full h-full object-contain"
                    />
                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveImageIdx((prev) =>
                              prev === 0 ? images.length - 1 : prev - 1
                            )
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/75 border border-border-glass text-white hover:border-primary cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveImageIdx((prev) => (prev + 1) % images.length)
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/75 border border-border-glass text-white hover:border-primary cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>

                  {images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {images.map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setActiveImageIdx(i)}
                          className={`w-20 aspect-video border overflow-hidden shrink-0 cursor-pointer transition-all ${
                            activeImageIdx === i
                              ? "border-primary opacity-100"
                              : "border-border-glass opacity-55 hover:opacity-90"
                          }`}
                        >
                          <img
                            src={img}
                            alt={`Thumbnail ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <h2 className="text-3xl sm:text-4xl font-heading uppercase text-foreground">
                  {project.title}
                </h2>
                {repoData && (
                  <div className="flex flex-wrap gap-5 mt-3 text-xs font-mono text-on-surface-variant">
                    <span className="flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-primary" />
                      {repoData.stargazers_count ?? 0} Stars
                    </span>
                    <span className="flex items-center gap-1.5">
                      <GitFork className="w-3.5 h-3.5 text-primary" />
                      {repoData.forks_count ?? 0} Forks
                    </span>
                  </div>
                )}
              </div>

              {/* Description / Case Study */}
              {fullDetails && <FormattedMarkdown content={fullDetails} />}

              {/* Highlights */}
              {project.highlights && project.highlights.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-mono uppercase tracking-widest text-primary">
                    Key Highlights &amp; Metrics
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {project.highlights.map((h, i) => (
                      <span
                        key={i}
                        className="text-xs font-mono bg-primary/10 border border-primary/30 text-primary px-3 py-1.5"
                      >
                        ✦ {h}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Complete Tech Stack */}
              {project.stack.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-mono uppercase tracking-widest text-on-surface-variant">
                    Technology Stack
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {project.stack.map((tech) => (
                      <span
                        key={tech}
                        className="text-xs font-mono uppercase bg-surface-container px-3 py-1 border border-border-glass text-on-surface"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-border-glass bg-background/80 flex flex-wrap items-center justify-end gap-3">
              {project.github && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 border border-border-glass hover:border-primary text-on-surface hover:text-primary px-4 py-2.5 text-xs font-mono uppercase tracking-wider transition-colors"
                >
                  <Code className="w-4 h-4" />
                  <span>View Source</span>
                </a>
              )}
              {project.demo && (
                <a
                  href={project.demo}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary px-5 py-2.5 text-xs font-mono uppercase tracking-wider transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Launch Live Demo</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
