"use client";

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ExternalLink, ChevronDown, Eye, X, FolderGit2, Code2, CheckCircle2, Briefcase, Calendar } from 'lucide-react';

export type MilestoneProject = {
  id?: string;
  title: string;
  description: string;
  stack?: string[];
  github?: string;
  demo?: string;
};

export type MilestoneItem = {
  id: string;
  title: string;
  issuer: string;
  date: string;
  type: string;
  description: string;
  url?: string;
  image?: string;
  projects?: MilestoneProject[];
};

type MilestoneProps = {
  item: MilestoneItem;
};

export default function ExpandableMilestone({ item }: MilestoneProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const hasCertificate = Boolean(item.image);
  const hasProjects = Boolean(item.projects && item.projects.length > 0);

  return (
    <>
      <motion.div 
        layout
        onClick={() => setIsOpen(!isOpen)}
        className={`flex flex-col border transition-all duration-300 gap-4 sm:gap-6 cursor-pointer group relative overflow-hidden rounded-sm ${
          isOpen 
            ? 'border-primary/60 bg-surface-elevated/70 shadow-[0_0_30px_rgba(201,42,42,0.15)] p-4 sm:p-7' 
            : 'border-border-glass hover:border-primary/40 hover:bg-surface-elevated/40 p-4 sm:p-7'
        }`}
      >
        {/* Subtle accent bar on active */}
        <div className={`absolute top-0 left-0 w-1.5 h-full transition-colors duration-300 ${
          isOpen ? 'bg-primary' : 'bg-transparent group-hover:bg-primary/40'
        }`} />

        {/* Milestone Header Summary */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pl-2">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-primary font-mono text-xs tracking-wider uppercase flex items-center gap-1.5 font-bold">
                <Briefcase className="w-3.5 h-3.5" />
                {item.issuer}
              </span>
              {hasCertificate && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/10 border border-primary/30 text-primary flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Certificate Available
                </span>
              )}
              {hasProjects && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-container border border-border-glass text-on-surface-variant flex items-center gap-1">
                  <FolderGit2 className="w-3 h-3 text-primary" />
                  {item.projects!.length} {item.projects!.length === 1 ? 'Project' : 'Projects'} Attached
                </span>
              )}
            </div>
            <h3 className="text-lg sm:text-2xl font-heading uppercase text-foreground group-hover:text-primary transition-colors flex items-center gap-2 sm:gap-3">
              {item.title}
              <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="text-on-surface-variant">
                <ChevronDown className="w-5 h-5" />
              </motion.div>
            </h3>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-technical-code text-on-surface-variant flex items-center gap-1.5 text-xs font-mono">
              <Calendar className="w-3.5 h-3.5" />
              {item.date}
            </span>
            <span className="text-technical-label bg-surface-container px-3 py-1 border border-border-glass uppercase text-xs">
              {item.type}
            </span>
          </div>
        </div>

        {/* Expanded Detailed View */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col gap-8 border-t border-border-glass pt-6 mt-2 pl-2 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Dual-column: Certificate Display & Internship Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Certificate Showcase Column */}
                {hasCertificate && (
                  <div className="lg:col-span-5 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-primary uppercase tracking-widest font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-primary" /> Verified Certificate
                      </span>
                      <button
                        onClick={() => setIsLightboxOpen(true)}
                        className="text-xs font-mono text-on-surface-variant hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Fullscreen
                      </button>
                    </div>

                    <div 
                      onClick={() => setIsLightboxOpen(true)}
                      className="relative group/cert rounded border border-border-glass bg-black/80 overflow-hidden cursor-pointer hover:border-primary/60 transition-all shadow-lg aspect-[4/3] flex items-center justify-center p-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img 
                        src={item.image} 
                        alt={`${item.title} Certificate`} 
                        className="w-full h-full object-contain rounded group-hover/cert:scale-[1.02] transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/cert:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-mono text-xs uppercase tracking-widest backdrop-blur-[2px]">
                        <Eye className="w-4 h-4" /> Click to Enlarge
                      </div>
                    </div>

                    {item.url && (
                      <a 
                        href={item.url} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="inline-flex items-center justify-center gap-2 bg-surface-container hover:bg-primary hover:text-white text-on-surface border border-border-glass hover:border-primary px-4 py-2 text-xs font-mono uppercase tracking-widest transition-all rounded w-full text-center mt-1 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Verify Credential Source
                      </a>
                    )}
                  </div>
                )}

                {/* Internship Overview & Information Column */}
                <div className={hasCertificate ? "lg:col-span-7 flex flex-col gap-4" : "lg:col-span-12 flex flex-col gap-4"}>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-mono text-primary uppercase tracking-widest font-bold">
                      // Internship Overview & Impact
                    </span>
                    <h4 className="text-lg font-heading uppercase text-foreground">
                      {item.title} at {item.issuer}
                    </h4>
                  </div>

                  <p className="text-on-surface-variant font-mono text-sm leading-relaxed whitespace-pre-line">
                    {item.description || "No description provided."}
                  </p>

                  {!hasCertificate && item.url && (
                    <a 
                      href={item.url} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="inline-flex items-center gap-2 text-primary hover:text-foreground transition-colors font-mono uppercase tracking-widest text-xs w-fit mt-2 cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" /> View Credential / Verification
                    </a>
                  )}
                </div>
              </div>

              {/* Associated Deliverables & Projects */}
              {hasProjects && (
                <div className="flex flex-col gap-4 pt-6 border-t border-border-glass">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-mono text-primary uppercase tracking-widest font-bold flex items-center gap-2">
                      <FolderGit2 className="w-4 h-4 text-primary" />
                      Associated Projects & Deliverables
                    </span>
                    <span className="text-[11px] font-mono text-on-surface-variant">
                      Built during this tenure
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {item.projects!.map((project, pIdx) => (
                      <div 
                        key={project.id || pIdx}
                        className="flex flex-col justify-between p-5 rounded bg-surface/90 border border-border-glass hover:border-primary/50 transition-all hover:bg-surface-elevated/90 gap-4 group/prj shadow-sm"
                      >
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between">
                            <h5 className="font-heading uppercase text-base text-foreground group-hover/prj:text-primary transition-colors flex items-center gap-2">
                              <Code2 className="w-4 h-4 text-primary shrink-0" />
                              {project.title}
                            </h5>
                          </div>
                          <p className="text-on-surface-variant font-mono text-xs leading-relaxed">
                            {project.description}
                          </p>
                        </div>

                        <div className="flex flex-col gap-3 pt-3 border-t border-border-glass/60">
                          {project.stack && project.stack.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {project.stack.map((tech) => (
                                <span 
                                  key={tech}
                                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-container border border-border-glass text-on-surface-variant"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center gap-3">
                            {project.github && (
                              <a
                                href={project.github.startsWith('http') ? project.github : `https://github.com/${project.github}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-primary hover:text-white transition-colors cursor-pointer"
                              >
                                <ExternalLink className="w-3.5 h-3.5" /> Repository
                              </a>
                            )}
                            {project.demo && (
                              <a
                                href={project.demo}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-on-surface hover:text-primary transition-colors cursor-pointer"
                              >
                                <ExternalLink className="w-3.5 h-3.5" /> Live Demo
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* High-Resolution Certificate Lightbox Modal */}
      <AnimatePresence>
        {isLightboxOpen && item.image && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsLightboxOpen(false)}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 cursor-pointer"
          >
            <div 
              className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center justify-center cursor-default"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setIsLightboxOpen(false)}
                className="absolute -top-12 right-0 text-white hover:text-primary transition-colors p-2 font-mono text-sm flex items-center gap-2 cursor-pointer"
              >
                <X className="w-6 h-6" /> Close Preview
              </button>
              
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image}
                alt={`${item.title} Certificate`}
                className="max-w-full max-h-[80vh] object-contain rounded border border-border-glass shadow-2xl"
              />

              <div className="mt-4 flex items-center justify-between w-full max-w-3xl px-6 py-3 bg-surface/90 border border-border-glass rounded text-xs font-mono text-on-surface-variant backdrop-blur-md">
                <span className="text-white font-bold">{item.title} — {item.issuer}</span>
                {item.url && (
                  <a href={item.url} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5" /> Verify Link
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
