"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ExternalLink, X, ChevronLeft, ChevronRight, ChevronDown, MoveHorizontal, Layers, Sparkles, LayoutGrid, Search, Building2 } from 'lucide-react';
import './Certificates3DSlider.css';

export type Certificate = {
  id: string;
  title: string;
  issuer: string;
  date: string;
  type: string;
  description: string;
  url: string;
  image: string;
};

type CategoryKey = 'ALL' | 'CERTIFICATES' | 'HACKATHONS & EVENTS' | 'BADGES';

function mapCertCategory(rawType: string): Exclude<CategoryKey, 'ALL'> {
  const t = (rawType || '').toLowerCase();
  if (t.includes('badge')) return 'BADGES';
  if (t.includes('hackathon') || t.includes('event')) return 'HACKATHONS & EVENTS';
  return 'CERTIFICATES';
}

export default function Certificates3DSlider({ certificates }: { certificates: Certificate[] }) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('ALL');
  const [viewMode, setViewMode] = useState<'stack' | 'grid'>('stack');
  const [badgeSearch, setBadgeSearch] = useState('');
  const [expandedIssuers, setExpandedIssuers] = useState<Record<string, boolean>>({});
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [is3DMode, setIs3DMode] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isRapidMode, setIsRapidMode] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Drag & shared AudioContext / rapid-hold refs
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const hasMovedRef = useRef(false);
  const lastSwipeTimeRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeHoldKeyRef = useRef<string | null>(null);

  const allWithImages = useMemo(() => certificates.filter(c => c.image), [certificates]);

  // Compute category counts dynamically (4 clean tabs)
  const categoryTabs = useMemo(() => {
    const counts: Record<CategoryKey, number> = {
      ALL: allWithImages.length,
      CERTIFICATES: 0,
      'HACKATHONS & EVENTS': 0,
      BADGES: 0,
    };
    allWithImages.forEach(cert => {
      counts[mapCertCategory(cert.type)] += 1;
    });

    return (Object.keys(counts) as CategoryKey[]).filter(
      key => key === 'ALL' || counts[key] > 0
    ).map(key => ({ key, count: counts[key] }));
  }, [allWithImages]);

  // Filter certificates for current tab + optional search in grid view
  const validCerts = useMemo(() => {
    const byCat = selectedCategory === 'ALL'
      ? allWithImages
      : allWithImages.filter(c => mapCertCategory(c.type) === selectedCategory);

    if (viewMode === 'grid' && badgeSearch.trim()) {
      const q = badgeSearch.toLowerCase();
      return byCat.filter(
        c =>
          c.title.toLowerCase().includes(q) ||
          c.issuer.toLowerCase().includes(q) ||
          c.type.toLowerCase().includes(q)
      );
    }
    return byCat;
  }, [allWithImages, selectedCategory, viewMode, badgeSearch]);

  const total = validCerts.length;
  const safeIndex = total > 0 ? activeIndex % total : 0;
  const selectedCert = isDetailsOpen && total > 0 ? (validCerts[safeIndex] ?? null) : null;

  // Group filtered items by Company / Organization (issuer) for collapsible sections in Grid View
  const groupedByIssuer = useMemo(() => {
    const groups = new Map<string, { cert: Certificate; globalIdx: number }[]>();
    validCerts.forEach((cert, globalIdx) => {
      const company = (cert.issuer || 'Other Organization').trim();
      if (!groups.has(company)) groups.set(company, []);
      groups.get(company)!.push({ cert, globalIdx });
    });
    return Array.from(groups.entries()).map(([company, items]) => ({ company, items }));
  }, [validCerts]);

  const toggleIssuer = (company: string, defaultOpen: boolean) => {
    setExpandedIssuers(prev => ({
      ...prev,
      [company]: !(prev[company] ?? defaultOpen),
    }));
  };

  const setAllIssuers = (open: boolean) => {
    const next: Record<string, boolean> = {};
    groupedByIssuer.forEach(({ company }) => {
      next[company] = open;
    });
    setExpandedIssuers(next);
  };

  const handleCategoryChange = (cat: CategoryKey) => {
    setSelectedCategory(cat);
    setActiveIndex(0);
    setIsDetailsOpen(false);
    setBadgeSearch('');
    // Automatically use Grid View for Badges (80+ badges) so it's instant & browsable
    if (cat === 'BADGES') {
      setViewMode('grid');
    } else {
      setViewMode('stack');
    }
  };

  const playSound = useCallback((rapid = false) => {
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new Ctx();
      }
      const audioCtx = audioCtxRef.current;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (rapid) {
        oscillator.type = 'sine';
        const jitter = 460 + Math.random() * 140;
        oscillator.frequency.setValueAtTime(jitter, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(140, audioCtx.currentTime + 0.045);
        gainNode.gain.setValueAtTime(0.055, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.045);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.045);
      } else {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(300, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.08);
        gainNode.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.08);
      }
    } catch {
      // Ignore audio errors
    }
  }, []);

  const nextSlide = useCallback((rapid = false) => {
    if (total <= 1) return;
    playSound(rapid);
    setActiveIndex(prev => (prev + 1) % total);
  }, [playSound, total]);

  const prevSlide = useCallback((rapid = false) => {
    if (total <= 1) return;
    playSound(rapid);
    setActiveIndex(prev => (prev - 1 + total) % total);
  }, [playSound, total]);

  const toggle3DMode = useCallback(() => {
    setIs3DMode(prev => !prev);
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isDraggingRef.current = true;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    hasMovedRef.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - startXRef.current;
    const deltaY = e.clientY - startYRef.current;

    if (Math.hypot(deltaX, deltaY) > 8) {
      hasMovedRef.current = true;
    }

    const now = Date.now();
    if (Math.abs(deltaX) > 35 && now - lastSwipeTimeRef.current > 200) {
      if (deltaX < 0) nextSlide();
      else prevSlide();
      lastSwipeTimeRef.current = now;
      startXRef.current = e.clientX;
    }
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    setIsDragging(false);
  };

  const handleSlideClick = (idx: number) => {
    if (hasMovedRef.current) return;
    if (idx !== safeIndex) {
      playSound();
      setActiveIndex(idx);
    }
    setIsDetailsOpen(true);
  };

  useEffect(() => {
    const stopRapidHold = () => {
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      if (holdIntervalRef.current) {
        clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
      }
      activeHoldKeyRef.current = null;
      setIsRapidMode(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Control') setIs3DMode(false);
      if (e.ctrlKey && e.key === 'Enter') setIsDetailsOpen(true);

      const isNextKey = e.key === 'ArrowRight' || (isDetailsOpen && e.key === 'ArrowDown');
      const isPrevKey = e.key === 'ArrowLeft' || (isDetailsOpen && e.key === 'ArrowUp');

      if (isNextKey || isPrevKey) {
        if (isDetailsOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          e.preventDefault();
        }
        if (e.repeat) return;

        stopRapidHold();
        activeHoldKeyRef.current = e.key;
        const stepFn = isNextKey ? nextSlide : prevSlide;
        stepFn(false);

        holdTimerRef.current = setTimeout(() => {
          setIsRapidMode(true);
          holdIntervalRef.current = setInterval(() => {
            stepFn(true);
          }, 75);
        }, 150);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control') setIs3DMode(true);
      if (e.key === 'Escape') setIsDetailsOpen(false);
      if (activeHoldKeyRef.current === e.key) stopRapidHold();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", stopRapidHold);

    return () => {
      stopRapidHold();
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", stopRapidHold);
    };
  }, [nextSlide, prevSlide, isDetailsOpen]);

  if (allWithImages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center w-full min-h-[300px] py-12 text-on-surface-variant font-mono text-sm uppercase">
        [ No Certificates Uploaded Yet ]
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center w-full mt-6 sm:mt-8 select-none">
      {/* Category Filter Tabs */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 md:px-24 mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {categoryTabs.map(({ key, count }) => {
            const active = selectedCategory === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleCategoryChange(key)}
                className={`px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-xs font-mono uppercase tracking-wider border transition-all cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-primary-container text-on-primary-container border-primary'
                    : 'bg-surface-elevated/60 text-on-surface-variant border-border-glass hover:border-primary/50 hover:text-foreground'
                }`}
              >
                <span>{key}</span>
                <span className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-sm ${active ? 'bg-black/30 text-white' : 'bg-background text-primary'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Stack / Grid View Toggle */}
        <button
          type="button"
          onClick={() => setViewMode(prev => (prev === 'stack' ? 'grid' : 'stack'))}
          className="px-3 py-1.5 sm:py-2 text-[10px] sm:text-xs font-mono uppercase tracking-wider border border-border-glass bg-surface-elevated/80 hover:border-primary text-on-surface flex items-center gap-1.5 cursor-pointer"
        >
          {viewMode === 'stack' ? (
            <>
              <LayoutGrid className="w-3.5 h-3.5 text-primary" />
              <span>Grid View</span>
            </>
          ) : (
            <>
              <Layers className="w-3.5 h-3.5 text-primary" />
              <span>3D Stack</span>
            </>
          )}
        </button>
      </div>

      {/* VIEW 1: COLLAPSIBLE COMPANY GRID VAULT (Ideal for 80+ Badges & Quick Browsing) */}
      {viewMode === 'grid' ? (
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 md:px-24 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {total > 6 ? (
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={badgeSearch}
                  onChange={(e) => {
                    setBadgeSearch(e.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder={`Search badges or company...`}
                  className="w-full bg-surface-elevated border border-border-glass pl-9 pr-4 py-2 text-xs font-mono text-foreground focus:outline-none focus:border-primary"
                />
              </div>
            ) : (
              <div />
            )}

            {groupedByIssuer.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAllIssuers(true)}
                  className="px-3 py-1.5 text-[10px] sm:text-xs font-mono uppercase border border-border-glass bg-surface-elevated/70 hover:border-primary text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                >
                  Expand All
                </button>
                <button
                  type="button"
                  onClick={() => setAllIssuers(false)}
                  className="px-3 py-1.5 text-[10px] sm:text-xs font-mono uppercase border border-border-glass bg-surface-elevated/70 hover:border-primary text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                >
                  Collapse All
                </button>
              </div>
            )}
          </div>

          {groupedByIssuer.length === 0 ? (
            <div className="py-12 text-center font-mono text-xs uppercase text-on-surface-variant border border-dashed border-border-glass">
              No matching credentials found.
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {groupedByIssuer.map(({ company, items }, groupIdx) => {
                const defaultOpen = groupIdx === 0;
                const isOpen = badgeSearch.trim()
                  ? true
                  : (expandedIssuers[company] ?? defaultOpen);

                return (
                  <div
                    key={company}
                    className="border border-border-glass bg-surface-elevated/40 overflow-hidden"
                  >
                    {/* Collapsible Company / Organization Header */}
                    <button
                      type="button"
                      onClick={() => toggleIssuer(company, defaultOpen)}
                      className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 bg-surface-elevated/80 hover:bg-surface-elevated transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Building2 className="w-4 h-4 text-primary shrink-0" />
                        <span className="font-heading uppercase text-base sm:text-lg text-foreground truncate">
                          {company}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-primary/15 border border-primary/30 text-primary shrink-0">
                          {items.length} {items.length === 1 ? 'Item' : 'Items'}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-on-surface-variant transition-transform duration-200 shrink-0 ${
                          isOpen ? 'rotate-180 text-primary' : ''
                        }`}
                      />
                    </button>

                    {/* Collapsible Company Badges Grid */}
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden"
                        >
                          <div className="p-3 sm:p-4 border-t border-border-glass/60 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-2.5 sm:gap-3.5 max-h-[460px] overflow-y-auto">
                            {items.map(({ cert, globalIdx }) => (
                              <button
                                key={cert.id}
                                type="button"
                                onClick={() => handleSlideClick(globalIdx)}
                                className="group bg-background/70 border border-border-glass hover:border-primary p-2 flex flex-col items-center gap-2 transition-all cursor-pointer text-left"
                                title={`${cert.title} — ${cert.issuer}`}
                              >
                                <div className="w-full aspect-square bg-black/60 border border-border-glass/60 p-1.5 flex items-center justify-center overflow-hidden">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={cert.image}
                                    alt={cert.title}
                                    loading="lazy"
                                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                                  />
                                </div>
                                <div className="w-full">
                                  <p className="text-[10px] font-mono text-foreground truncate group-hover:text-primary transition-colors">
                                    {cert.title}
                                  </p>
                                  <div className="w-full flex items-center justify-between gap-1">
                                    <p className="text-[9px] font-mono text-on-surface-variant truncate">
                                      {cert.date}
                                    </p>
                                    {cert.url && (
                                      <ExternalLink className="w-2.5 h-2.5 text-primary shrink-0" aria-label="Verified link attached" />
                                    )}
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* VIEW 2: 3D / FLAT INTERACTIVE STACK */
        <div className="flex flex-col items-center justify-center w-full min-h-[390px] sm:min-h-[560px] md:min-h-[650px] py-4 sm:py-8 relative overflow-hidden perspective-[2000px]">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              prevSlide();
            }}
            className="absolute left-2 sm:left-4 md:left-8 lg:left-12 top-1/2 -translate-y-1/2 z-30 p-2 sm:p-3.5 rounded-full bg-surface-elevated/90 border border-primary/40 hover:border-primary hover:bg-primary/20 text-primary transition-all backdrop-blur-md shadow-[0_0_20px_rgba(0,0,0,0.8)] hover:shadow-[0_0_25px_rgba(201,42,42,0.6)] group active:scale-90 cursor-pointer touch-manipulation min-w-[36px] min-h-[36px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center"
            aria-label="Previous Certificate"
            title="Previous Certificate"
          >
            <ChevronLeft className="w-4 h-4 sm:w-6 sm:h-6 group-hover:-translate-x-0.5 transition-transform" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              nextSlide();
            }}
            className="absolute right-2 sm:right-4 md:right-8 lg:right-12 top-1/2 -translate-y-1/2 z-30 p-2 sm:p-3.5 rounded-full bg-surface-elevated/90 border border-primary/40 hover:border-primary hover:bg-primary/20 text-primary transition-all backdrop-blur-md shadow-[0_0_20px_rgba(0,0,0,0.8)] hover:shadow-[0_0_25px_rgba(201,42,42,0.6)] group active:scale-90 cursor-pointer touch-manipulation min-w-[36px] min-h-[36px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center"
            aria-label="Next Certificate"
            title="Next Certificate"
          >
            <ChevronRight className="w-4 h-4 sm:w-6 sm:h-6 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <motion.div
            animate={{
              x: selectedCert ? (typeof window !== 'undefined' && window.innerWidth >= 1024 ? -220 : 0) : 0,
              scale: selectedCert ? (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 0.9 : 1) : 1
            }}
            transition={{ type: "spring", stiffness: 220, damping: 26 }}
            className="w-full relative z-10"
          >
            <div
              id="slider-wrapp"
              className={isDragging ? 'is-dragging' : ''}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              <div id="slider" className={`${is3DMode ? '_3D' : ''} ${isRapidMode ? 'is-rapid' : ''}`}>
                {validCerts.map((cert, idx) => {
                  const offset = (idx - safeIndex + total) % total;
                  // Keep only nearby window visible/rendered cleanly so 80+ items still run at 60fps
                  if (total > 14 && offset > 9 && offset < total - 1) return null;
                  const offsetAttr = offset <= 8 ? String(offset) : 'hidden';
                  return (
                    <div
                      className="slide cursor-grab active:cursor-grabbing"
                      key={cert.id}
                      data-offset={offsetAttr}
                      onClick={() => handleSlideClick(idx)}
                      title="Tap or click to view details • Swipe to rotate"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cert.image}
                        alt={cert.title}
                        draggable={false}
                        loading={offset <= 3 ? 'eager' : 'lazy'}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-6 sm:mt-14 md:mt-16 z-20 px-4">
            <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-surface-elevated/90 border border-border-glass text-[11px] sm:text-xs font-mono text-on-surface-variant backdrop-blur-md shadow-md">
              <MoveHorizontal className="w-3.5 h-3.5 text-primary animate-pulse shrink-0" />
              <span className="hidden sm:inline">DRAG, USE ARROWS OR TAP CARD TO INSPECT</span>
              <span className="sm:hidden">SWIPE TO ROTATE</span>
              <span className="text-white font-bold ml-1">
                [{String(safeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}]
              </span>
            </div>

            <button
              type="button"
              onClick={toggle3DMode}
              className="flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-surface-elevated/90 border border-primary/40 hover:border-primary text-[11px] sm:text-xs font-mono uppercase tracking-wider text-white hover:text-primary transition-all backdrop-blur-md shadow-md active:scale-95 cursor-pointer touch-manipulation min-h-[36px]"
            >
              <Layers className="w-3.5 h-3.5 text-primary" />
              <span>{is3DMode ? "3D STACK" : "FLAT STACK"}</span>
            </button>

            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-elevated/70 border border-border-glass text-[11px] font-mono text-on-surface-variant">
              <kbd className="px-1.5 py-0.5 bg-background border border-border-glass text-primary rounded">←</kbd>
              <kbd className="px-1.5 py-0.5 bg-background border border-border-glass text-primary rounded">→</kbd>
              <span>Hold for Rapid Shuffle</span>
              <span className="text-border-glass">•</span>
              <kbd className="px-1.5 py-0.5 bg-background border border-border-glass text-primary rounded">Ctrl</kbd>
              <span>Toggle Stack</span>
            </div>
          </div>

          {/* Desktop Side Detail Card (in Stack View) */}
          <AnimatePresence>
            {selectedCert && (
              <motion.div
                initial={{ opacity: 0, x: 100, rotateY: -15 }}
                animate={{ opacity: 1, x: 0, rotateY: 0 }}
                exit={{ opacity: 0, x: 100, rotateY: -15 }}
                transition={{ type: "spring", stiffness: 200, damping: 25 }}
                className="absolute right-[4%] lg:right-[8%] top-1/2 -translate-y-1/2 z-50 w-full max-w-md hidden lg:block"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div className="bg-surface/95 backdrop-blur-xl border border-primary/50 shadow-2xl h-[470px] flex flex-col relative overflow-hidden rounded-lg">
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-primary shadow-[0_0_15px_rgba(201,42,42,0.8)]"></div>

                  <button
                    type="button"
                    onClick={() => setIsDetailsOpen(false)}
                    className="absolute top-4 right-4 text-on-surface-variant hover:text-primary transition-colors p-1 cursor-pointer"
                    aria-label="Close"
                  >
                    <X className="w-6 h-6" />
                  </button>

                  <div className="p-8 pb-0 mt-2">
                    <span className="text-technical-label bg-primary/15 text-primary px-3 py-1 border border-primary/30 mb-3 inline-flex items-center gap-1.5 text-xs font-mono">
                      <Sparkles className="w-3 h-3" />
                      {selectedCert.type}
                    </span>
                    <h3 className="text-xl font-heading uppercase text-foreground mb-2 leading-snug line-clamp-2">{selectedCert.title}</h3>
                    <div className="flex flex-col gap-0.5 text-xs font-mono text-on-surface-variant">
                      <span className="text-primary font-bold">{selectedCert.issuer}</span>
                      <span>{selectedCert.date}</span>
                    </div>
                  </div>

                  <div className="p-8 pt-4 flex-1 flex flex-col justify-between min-h-0">
                    <p className="text-on-surface-variant font-mono text-xs leading-relaxed overflow-y-auto pr-2 custom-scrollbar max-h-[180px]">
                      {selectedCert.description || "No description provided for this certificate."}
                    </p>

                    {selectedCert.url && (
                      <div className="pt-4 border-t border-border-glass mt-4">
                        <a
                          href={selectedCert.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center gap-2 bg-primary/10 hover:bg-primary text-primary hover:text-white border border-primary/30 px-4 py-2.5 rounded font-mono uppercase tracking-widest text-xs transition-all w-full text-center"
                        >
                          <ExternalLink className="w-4 h-4" /> Verify Credential
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Universal Modal Sheet (Mobile Stack View + All Viewports in Grid View) */}
      <AnimatePresence>
        {selectedCert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsDetailsOpen(false)}
            className={`fixed inset-0 z-[1050] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-6 ${
              viewMode === 'stack' ? 'lg:hidden' : ''
            }`}
          >
            <motion.div
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface/95 backdrop-blur-xl border border-primary/50 shadow-2xl p-5 sm:p-6 relative rounded-t-2xl sm:rounded-xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[10px] font-mono uppercase text-primary border border-primary/30 px-2.5 py-0.5 rounded bg-primary/10">
                  {selectedCert.type}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => prevSlide()}
                    className="p-2 border border-border-glass rounded text-on-surface-variant hover:text-primary hover:border-primary cursor-pointer"
                    aria-label="Previous certificate"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => nextSlide()}
                    className="p-2 border border-border-glass rounded text-on-surface-variant hover:text-primary hover:border-primary cursor-pointer"
                    aria-label="Next certificate"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDetailsOpen(false)}
                    className="text-on-surface-variant hover:text-white p-2 min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <h3 className="text-base sm:text-lg font-heading uppercase text-foreground mb-1 leading-snug">{selectedCert.title}</h3>
              <p className="text-primary font-mono text-xs mb-3 font-bold">{selectedCert.issuer} • {selectedCert.date}</p>

              <div className="w-full aspect-[16/10] bg-black/60 rounded border border-border-glass mb-3 p-2 flex items-center justify-center overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selectedCert.image} alt={selectedCert.title} className="w-full h-full object-contain" />
              </div>

              <p className="text-on-surface-variant font-mono text-xs mb-4 leading-relaxed max-h-[120px] overflow-y-auto">
                {selectedCert.description}
              </p>

              {selectedCert.url && (
                <a
                  href={selectedCert.url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-primary text-white py-3 rounded text-xs uppercase font-mono tracking-wider font-bold min-h-[44px] touch-manipulation"
                >
                  <ExternalLink className="w-4 h-4" /> Verify Credential
                </a>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
