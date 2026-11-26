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
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [is3DMode, setIs3DMode] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Drag tracking refs for Android & Pointer devices
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const hasMovedRef = useRef(false);
  const lastSwipeTimeRef = useRef(0);

  // Filter out any without images just to be safe
  const validCerts = certificates.filter(c => c.image);

  const playSound = useCallback(() => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      // Cyberpunk/Mechanical slide sound
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(300, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.1);
      
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
      
      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.1);
    } catch {
      // Ignore audio errors on strict mobile autoplay environments
    }
  }, []);

  const nextSlide = useCallback(() => {
    const slider = document.getElementById('slider');
    if (!slider) return;
    playSound();
    const slides = slider.querySelectorAll('.slide');
    const slideLength = slides.length - 1;
    const lastElem = slides[slides.length - 1];
    if (lastElem) lastElem.classList.add("active");
    slider.classList.add("transfomer");
    setTimeout(function(){
      const currentSlides = slider.querySelectorAll('.slide');
      const slicedSlide = currentSlides[slideLength];
      if (slicedSlide) slider.prepend(slicedSlide);
      document.querySelector(".slide.active")?.classList.remove("active");
      slider.classList.remove("transfomer");

      // Update active front certificate index
      const front = slider.querySelector('.slide:last-child');
      if (front) {
        const idx = parseInt(front.getAttribute('data-idx') || '0', 10);
        setActiveIndex(idx);
      }
    }, 300);
  }, [playSound]);

  const prevSlide = useCallback(() => {
    const slider = document.getElementById('slider');
    if (!slider) return;
    playSound();
    const slides = slider.querySelectorAll('.slide');
    const slicedSlide = slides[0];
    if (slicedSlide) {
      slicedSlide.classList.add("active");
      slider.append(slicedSlide);
    }
    setTimeout(function(){
      const currentSlides = slider.querySelectorAll('.slide');
      currentSlides[currentSlides.length - 1]?.classList.remove("active");

      // Update active front certificate index
      const front = slider.querySelector('.slide:last-child');
      if (front) {
        const idx = parseInt(front.getAttribute('data-idx') || '0', 10);
        setActiveIndex(idx);
      }
    }, 50);
  }, [playSound]);

  const toggle3DMode = useCallback(() => {
    const slider = document.getElementById('slider');
    if (!slider) return;
    setIs3DMode(prev => {
      const next = !prev;
      if (next) {
        slider.classList.add('_3D');
      } else {
        slider.classList.remove('_3D');
      }
      return next;
    });
  }, []);

  // Unified Pointer & Touch Drag Handlers (Fully Android Compatible)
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

    // Check gesture threshold
    if (Math.hypot(deltaX, deltaY) > 8) {
      hasMovedRef.current = true;
    }

    const now = Date.now();
    // 35px threshold tuned for Android screens & desktops
    if (Math.abs(deltaX) > 35 && now - lastSwipeTimeRef.current > 260) {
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

  const handleSlideClick = (cert: Certificate) => {
    // If user was actively dragging on touch/mouse, avoid opening modal
    if (hasMovedRef.current) return;
    setSelectedCert(cert);
  };

  useEffect(() => {
    const slider = document.getElementById('slider');
    if (!slider) return;

    // Initialize initial active index
    const front = slider.querySelector('.slide:last-child');
    if (front) {
      const idx = parseInt(front.getAttribute('data-idx') || '0', 10);
      setActiveIndex(idx);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.keyCode === 17) {
        slider.classList.remove("_3D");
        setIs3DMode(false);
        document.querySelector(".key.ctrl")?.classList.add("active");
      }
      if (e.ctrlKey && e.key === 'Enter') {
        const slides = slider.querySelectorAll('.slide');
        const frontSlide = slides[slides.length - 1];
        if (frontSlide) {
          const idx = parseInt(frontSlide.getAttribute('data-idx') || '0', 10);
          setSelectedCert(validCerts[idx]);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.which === 17) {
        slider.classList.add("_3D");
        setIs3DMode(true);
        document.querySelector(".key.ctrl")?.classList.remove("active");
      }
      if (e.key === 'Escape') {
        setSelectedCert(null);
      }
      if (e.which === 39 || e.which === 40) {
        nextSlide();
      }
      if (e.which === 37 || e.which === 38) {
        prevSlide();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
    };
  }, [nextSlide, prevSlide, validCerts]);

  if (validCerts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center w-full min-h-[300px] py-12 text-on-surface-variant font-mono text-sm uppercase">
        [ No Certificates Uploaded Yet ]
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-[540px] sm:min-h-[620px] md:min-h-[660px] py-6 sm:py-8 relative overflow-hidden perspective-[2000px] select-none">
      
      {/* Floating Left & Right Cursor Navigation Chevrons (Thumb-friendly on Android) */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          prevSlide();
        }}
        className="absolute left-2 sm:left-4 md:left-8 lg:left-12 top-1/2 -translate-y-1/2 z-30 p-3 sm:p-4 rounded-full bg-surface-elevated/90 border border-primary/40 hover:border-primary hover:bg-primary/20 text-primary transition-all backdrop-blur-md shadow-[0_0_20px_rgba(0,0,0,0.8)] hover:shadow-[0_0_25px_rgba(201,42,42,0.6)] group active:scale-90 cursor-pointer touch-manipulation min-w-[44px] min-h-[44px] flex items-center justify-center"
        aria-label="Previous Certificate"
        title="Previous Certificate"
      >
        <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 group-hover:-translate-x-0.5 transition-transform" />
      </button>

      <button
        onClick={(e) => {
          e.stopPropagation();
          nextSlide();
        }}
        className="absolute right-2 sm:right-4 md:right-8 lg:right-12 top-1/2 -translate-y-1/2 z-30 p-3 sm:p-4 rounded-full bg-surface-elevated/90 border border-primary/40 hover:border-primary hover:bg-primary/20 text-primary transition-all backdrop-blur-md shadow-[0_0_20px_rgba(0,0,0,0.8)] hover:shadow-[0_0_25px_rgba(201,42,42,0.6)] group active:scale-90 cursor-pointer touch-manipulation min-w-[44px] min-h-[44px] flex items-center justify-center"
        aria-label="Next Certificate"
        title="Next Certificate"
      >
        <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 group-hover:translate-x-0.5 transition-transform" />
      </button>

      {/* Unified Drag-Enabled Slider Stage (Single DOM Tree across Desktop & Android) */}
      <motion.div 
        animate={{ 
          x: selectedCert ? (typeof window !== 'undefined' && window.innerWidth >= 1024 ? -220 : 0) : 0,
          scale: selectedCert ? (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 0.9 : 1) : 1
        }}
        transition={{ type: "spring", stiffness: 200, damping: 25 }}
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
          <div id="slider" className="_3D">
            {validCerts.map((cert, idx) => (
              <div 
                className="slide cursor-grab active:cursor-grabbing" 
                key={cert.id} 
                data-idx={idx} 
                onClick={() => handleSlideClick(cert)}
                title="Tap or click to view details • Swipe to rotate"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={cert.image} 
                  alt={cert.title} 
                  draggable={false} 
                />
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Interactive Drag & Perspective Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-4 sm:mt-6 z-20 px-4">
        <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-surface-elevated/90 border border-border-glass text-[11px] sm:text-xs font-mono text-on-surface-variant backdrop-blur-md shadow-md">
          <MoveHorizontal className="w-3.5 h-3.5 text-primary animate-pulse shrink-0" />
          <span className="hidden sm:inline">SWIPE / DRAG HORIZONTALLY TO ROTATE</span>
          <span className="sm:hidden">SWIPE TO ROTATE</span>
          <span className="text-white font-bold ml-1">
            [{String(activeIndex + 1).padStart(2, '0')} / {String(validCerts.length).padStart(2, '0')}]
          </span>
        </div>

        <button
          onClick={toggle3DMode}
          className="flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-surface-elevated/90 border border-primary/40 hover:border-primary text-[11px] sm:text-xs font-mono uppercase tracking-wider text-white hover:text-primary transition-all backdrop-blur-md shadow-md active:scale-95 cursor-pointer touch-manipulation min-h-[36px]"
        >
          <Layers className="w-3.5 h-3.5 text-primary" />
          <span>{is3DMode ? "3D STACK" : "FLAT STACK"}</span>
        </button>
      </div>
      
      {/* Legend & Keyboard Controller (Desktop only) */}
      <div className={`keyboard transition-opacity duration-300 ${selectedCert ? 'opacity-0 pointer-events-none' : 'opacity-100'} hidden xl:block`}>
        <div className="flex items-end mb-4">
          <div 
            onClick={toggle3DMode} 
            className={`key ctrl ${!is3DMode ? 'active' : ''}`}
            title="Click to toggle 3D mode"
          >
            Ctrl
          </div>
          <div className="arrows flex flex-col items-center"> 
            <div onClick={prevSlide} className="key up mb-1" title="Previous">&uarr;</div>
            <div className="flex gap-1">
              <div onClick={prevSlide} className="key left" title="Previous">&larr;</div>
              <div onClick={nextSlide} className="key down" title="Next">&darr;</div>
              <div onClick={nextSlide} className="key right" title="Next">&rarr;</div>
            </div>
          </div>
        </div>
        <p className="text-xs leading-relaxed mt-2 text-on-surface-variant">
          Click & Drag with cursor <br/>
          Or use <kbd className="text-primary font-bold">Chevrons</kbd> / <kbd className="text-primary font-bold">Arrows</kbd> <br/>
          Click any card to inspect credential
        </p>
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
                onClick={() => setSelectedCert(null)}
                className="absolute top-4 right-4 text-on-surface-variant hover:text-primary transition-colors p-1"
                aria-label="Close"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="p-8 pb-0 mt-2">
                <span className="text-technical-label bg-primary/15 text-primary px-3 py-1 border border-primary/30 mb-3 inline-flex items-center gap-1.5 text-xs font-mono">
                  <Sparkles className="w-3 h-3" />
                  {selectedCert.type}
                </span>
                <h3 className="text-xl font-heading uppercase text-foreground mb-2 leading-snug">{selectedCert.title}</h3>
                <div className="flex flex-col gap-0.5 text-xs font-mono text-on-surface-variant">
                  <span className="text-primary font-bold">{selectedCert.issuer}</span>
                  <span>{selectedCert.date}</span>
                </div>
              </div>

              <div className="p-8 pt-4 flex-1 flex flex-col justify-between">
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

      {/* Mobile & Tablet Modal Sheet (Android Touch Optimized) */}
      <AnimatePresence>
        {selectedCert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedCert(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-6 lg:hidden"
          >
            <motion.div
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface/95 backdrop-blur-xl border border-primary/50 shadow-2xl p-5 sm:p-6 relative rounded-t-2xl sm:rounded-xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
            >
              <button 
                onClick={() => setSelectedCert(null)} 
                className="absolute top-4 right-4 text-on-surface-variant hover:text-white p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>

              <span className="text-[10px] font-mono uppercase text-primary border border-primary/30 px-2.5 py-0.5 rounded bg-primary/10 inline-block mb-2">
                {selectedCert.type}
              </span>
              <h3 className="text-base sm:text-lg font-heading uppercase text-foreground mb-1 pr-8 leading-snug">{selectedCert.title}</h3>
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
