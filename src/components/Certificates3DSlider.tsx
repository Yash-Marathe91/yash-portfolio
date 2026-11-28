"use client";

import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ExternalLink, X, ChevronLeft, ChevronRight, MoveHorizontal, Layers, Sparkles } from 'lucide-react';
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

export default function Certificates3DSlider({ certificates }: { certificates: Certificate[] }) {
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

  const validCerts = certificates.filter(c => c.image);
  const total = validCerts.length;
  const selectedCert = isDetailsOpen && total > 0 ? (validCerts[activeIndex % total] ?? null) : null;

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
        // Snappy mechanical card-shuffle tick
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
      // Ignore audio errors on strict mobile autoplay environments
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

  // Unified Pointer & Touch Drag Handlers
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
      if (deltaX < 0) {
        nextSlide();
      } else {
        prevSlide();
      }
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
    if (idx !== activeIndex) {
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

      if (e.key === 'Control') {
        setIs3DMode(false);
      }
      if (e.ctrlKey && e.key === 'Enter') {
        setIsDetailsOpen(true);
      }

      const isNextKey = e.key === 'ArrowRight' || (isDetailsOpen && e.key === 'ArrowDown');
      const isPrevKey = e.key === 'ArrowLeft' || (isDetailsOpen && e.key === 'ArrowUp');

      if (isNextKey || isPrevKey) {
        if (isDetailsOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          e.preventDefault();
        }
        // Ignore OS repeat events since our own high-speed interval drives holding
        if (e.repeat) return;

        stopRapidHold();
        activeHoldKeyRef.current = e.key;
        const stepFn = isNextKey ? nextSlide : prevSlide;
        stepFn(false);

        // After short initial hold delay, rapid-shuffle every 75ms
        holdTimerRef.current = setTimeout(() => {
          setIsRapidMode(true);
          holdIntervalRef.current = setInterval(() => {
            stepFn(true);
          }, 75);
        }, 150);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control') {
        setIs3DMode(true);
      }
      if (e.key === 'Escape') {
        setIsDetailsOpen(false);
      }
      if (activeHoldKeyRef.current === e.key) {
        stopRapidHold();
      }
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

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center w-full min-h-[300px] py-12 text-on-surface-variant font-mono text-sm uppercase">
        [ No Certificates Uploaded Yet ]
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-[390px] sm:min-h-[560px] md:min-h-[650px] py-4 sm:py-8 relative overflow-hidden perspective-[2000px] select-none">

      {/* Floating Left & Right Cursor Navigation Chevrons */}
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

      {/* Pure React Offset-Driven Slider Stage (Never gets stuck) */}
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
              const offset = (idx - activeIndex + total) % total;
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
                    loading="eager"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* Interactive Drag & Perspective Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-6 sm:mt-14 md:mt-16 z-20 px-4">
        <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-surface-elevated/90 border border-border-glass text-[11px] sm:text-xs font-mono text-on-surface-variant backdrop-blur-md shadow-md">
          <MoveHorizontal className="w-3.5 h-3.5 text-primary animate-pulse shrink-0" />
          <span className="hidden sm:inline">DRAG, USE ARROWS OR TAP CARD TO INSPECT</span>
          <span className="sm:hidden">SWIPE TO ROTATE</span>
          <span className="text-white font-bold ml-1">
            [{String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}]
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
          <span>Navigate</span>
          <span className="text-border-glass">•</span>
          <kbd className="px-1.5 py-0.5 bg-background border border-border-glass text-primary rounded">Ctrl</kbd>
          <span>Toggle Stack</span>
        </div>
      </div>

      {/* Desktop Detail Card */}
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

      {/* Mobile & Tablet Modal Sheet */}
      <AnimatePresence>
        {selectedCert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsDetailsOpen(false)}
            className="fixed inset-0 z-[1050] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-6 lg:hidden"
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
