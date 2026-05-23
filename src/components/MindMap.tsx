import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ArrowUpRight } from 'lucide-react';

interface MindMapProps {
  onNavigate: (route: string) => void;
}

const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

export default function MindMap({ onNavigate }: MindMapProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [step, setStep] = useState(0); // 0: Ceritacita, 1: Cerita revealed, 2: Idea & Realiti, 3: Sela revealed
  const [isCeritaActive, setIsCeritaActive] = useState(false);
  const [zoomedNode, setZoomedNode] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Measure page scroll inside the desktop mind map panel
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const maxScroll = (document.documentElement.scrollHeight || 3000) - window.innerHeight;
      if (maxScroll <= 0) return;
      
      const pct = Math.min(100, Math.max(0, (scrollY / maxScroll) * 100));
      setScrollProgress(pct);

      // Determine steps threshold
      if (pct < 25) {
        setStep(0);
      } else if (pct >= 25 && pct < 55) {
        setStep(1);
      } else if (pct >= 55 && pct < 85) {
        setStep(2);
      } else {
        setStep(3);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Run initially
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Parallax mouse position
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (zoomedNode) return; // Disable parallax during zoom
      const { innerWidth, innerHeight } = window;
      const x = (e.clientX - innerWidth / 2) / (innerWidth / 2);
      const y = (e.clientY - innerHeight / 2) / (innerHeight / 2);
      setMousePos({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [zoomedNode]);

  // Click handler to zoom and navigate
  const handleNodeClick = (nodeName: string, route: string) => {
    // Relaxed scroll limits for optimal clickability and natural UX
    if (nodeName === 'cerita' && scrollProgress < 10) return;
    if ((nodeName === 'idea' || nodeName === 'realiti') && (scrollProgress < 20 || !isCeritaActive)) return;
    if (nodeName === 'sela' && scrollProgress < 45) return;

    if (nodeName === 'cerita') {
      setIsCeritaActive(!isCeritaActive);
      return;
    }

    setZoomedNode(nodeName);
    // Delay routing to let zoom transition finalize (850ms)
    setTimeout(() => {
      onNavigate(route);
      setZoomedNode(null);
    }, 850);
  };

  // Get zoom transformation styles
  const getZoomStyle = () => {
    if (!zoomedNode) return {};
    
    // Coordinates targeting the nodes
    // Center: (500, 400), Cerita: (320, 350), Idea: (160, 220), Realiti: (160, 480), Sela: (720, 400)
    let originX = '50%';
    let originY = '50%';
    
    if (zoomedNode === 'idea') {
      originX = '16%';
      originY = '27.5%';
    } else if (zoomedNode === 'realiti') {
      originX = '16%';
      originY = '60%';
    } else if (zoomedNode === 'sela') {
      originX = '72%';
      originY = '50%';
    }

    return {
      transformOrigin: `${originX} ${originY}`,
      transform: 'scale(5.5)',
      opacity: 0,
      transition: 'all 0.85s cubic-bezier(0.7, 0, 0.3, 1)',
    };
  };

  // Helper to generate smooth responsive styles for the interactive nodes
  const getNodeStyle = (depth: number, progressFactor: number, baseLeft: string, baseTop: string) => {
    const isZoomed = zoomedNode !== null;
    const parallaxX = isZoomed ? 0 : mousePos.x * depth * 12;
    const parallaxY = isZoomed ? 0 : mousePos.y * depth * 12;
    const scale = 0.88 + 0.12 * progressFactor;
    
    // We use a baseline opacity of 0.45 so all nodes are beautifully readable at any scroll stage,
    // scaling up to 1.0 when active/revealed.
    const opacity = 0.45 + 0.55 * progressFactor;
    
    return {
      left: baseLeft,
      top: baseTop,
      opacity: opacity,
      transform: `translate(calc(-50% + ${parallaxX}px), calc(-50% + ${parallaxY}px)) scale(${scale})`,
      pointerEvents: (progressFactor > 0.15 || isCeritaActive || baseLeft === '50%') ? ('auto' as const) : ('none' as const),
      transition: 'opacity 0.4s ease-out, transform 0.25s cubic-bezier(0.25, 1, 0.5, 1)',
    };
  };

  // Dynamic continuous progress factors to bind opacity, scale, and line drawings to scroll
  // Range 5% to 25%: Ceritacita to Cerita
  const p1 = clamp((scrollProgress - 5) / 20, 0, 1);
  
  // Range 10% to 30%: Cerita node fade-in
  const n2 = clamp((scrollProgress - 10) / 20, 0, 1);

  // Range 20% to 45%: Cerita to Idea/Realiti lines
  const p2 = clamp((scrollProgress - 20) / 25, 0, 1);

  // Range 25% to 50%: Idea and Realiti nodes fade-in
  const n34 = clamp((scrollProgress - 25) / 25, 0, 1);

  // Range 40% to 65%: Ceritacita to Sela line
  const p3 = clamp((scrollProgress - 40) / 25, 0, 1);

  // Range 45% to 70%: Sela node fade-in
  const n5 = clamp((scrollProgress - 45) / 25, 0, 1);

  return (
    <div 
      className="relative w-full text-charcoal bg-sand"
      style={{ height: '320vh' }} // Created scrolling footprint to drive progress
      ref={containerRef}
      id="desktop-mind-map"
    >
      {/* Sticky Fullscreen Canvas Frame */}
      <div className="sticky top-0 left-0 w-full h-screen overflow-hidden flex flex-col items-center justify-center">
        
        {/* Subtle decorative grid overlay resembling paper grains */}
        <div className="absolute inset-0 paper-grid opacity-60 pointer-events-none" />

        {/* Ambient background glowing orbs */}
        <div className="absolute top-[20%] left-[15%] w-96 h-96 rounded-full bg-sand-light blur-[100px] opacity-40 mix-blend-multiply pointer-events-none" />
        <div className="absolute bottom-[20%] right-[15%] w-96 h-96 rounded-full bg-sand-light blur-[100px] opacity-40 mix-blend-multiply pointer-events-none" />
        
        {/* Top Header Information & Navigation */}
        <header className="absolute top-8 left-6 right-6 md:left-10 md:right-10 flex flex-col md:flex-row items-center justify-between gap-4 z-30">
          <div className="flex flex-col items-center md:items-start text-center md:text-left select-none pointer-events-auto cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <h1 className="text-xl font-bold tracking-[0.25em] text-charcoal font-sora uppercase">Ceritacita</h1>
            <span className="text-xs italic text-charcoal/50 mt-0.5">Antara Rasa dan Realiti</span>
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-5 md:gap-6 pointer-events-auto">
            <nav className="flex items-center gap-4 md:gap-6 text-[11px] font-semibold tracking-widest text-[#6b665d] uppercase font-sora bg-paper/75 backdrop-blur-md px-6 py-2.5 rounded-full border border-sand-dark/30 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <button 
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="hover:text-crimson cursor-pointer transition-colors"
                id="nav-beranda-desktop"
              >
                Beranda
              </button>
              <button 
                onClick={() => onNavigate('/idea')}
                className="hover:text-crimson cursor-pointer transition-colors"
                id="nav-idea-desktop"
              >
                Idea
              </button>
              <button 
                onClick={() => onNavigate('/realiti')}
                className="hover:text-crimson cursor-pointer transition-colors"
                id="nav-realiti-desktop"
              >
                Realiti
              </button>
              <button 
                onClick={() => onNavigate('/sela')}
                className="hover:text-crimson cursor-pointer transition-colors"
                id="nav-sela-desktop"
              >
                Sela
              </button>
              <div className="w-[1.2px] h-3 bg-charcoal/15" />
              <button 
                onClick={() => onNavigate('/admin')}
                className="text-crimson hover:text-crimson font-bold flex items-center gap-1 cursor-pointer transition-transform duration-200 hover:scale-105"
                title="Bilik Kawalan Pentadbir"
                id="nav-admin-desktop"
              >
                <span>Pentadbir</span>
                <span className="text-xs">🔑</span>
              </button>
            </nav>

            {/* Fused Scroll Percentage Progress bar */}
            <div className="hidden lg:flex items-center space-x-4 text-[10px] text-charcoal/40 font-mono bg-paper/40 px-4 py-2 bg-paper/50 backdrop-blur border border-sand-dark/20 rounded-full select-none">
              <span>PROGRES</span>
              <span className="text-crimson font-bold text-[11px]">{Math.round(scrollProgress)}%</span>
              <div className="w-12 h-[2px] bg-charcoal/10 relative overflow-hidden rounded">
                <div 
                  className="absolute left-0 top-0 h-full bg-crimson transition-all duration-150"
                  style={{ width: `${scrollProgress}%` }}
                />
              </div>
            </div>
          </div>
        </header>

        {/* Centered Instructions with scroll hint */}
        <AnimatePresence>
          {scrollProgress < 15 && (
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 0.7, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.6 }}
              className="absolute bottom-24 flex flex-col items-center pointer-events-none select-none text-center"
            >
              <span className="text-xs font-sora font-light tracking-[0.25em] text-charcoal/60 uppercase">
                Skrol ke bawah untuk meneroka
              </span>
              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                className="mt-3 text-crimson"
              >
                <ChevronDown size={18} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Canvas containing Mind Map Nodes */}
        <div 
          className="relative w-full max-w-[1000px] aspect-[1000/800] transition-all duration-300"
          style={getZoomStyle()}
        >
          {/* 1. Connecting curved lines Layer using SVG Bezier Connectors */}
          <svg 
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 1000 800"
          >
            {/* SVG Mark Definition for Crimson Arrowheads */}
            <defs>
              <marker 
                id="marker-arrow" 
                viewBox="0 0 10 10" 
                refX="8" 
                refY="5" 
                markerWidth="6" 
                markerHeight="6" 
                orient="auto-start-reverse"
              >
                <path d="M 0 2 L 10 5 L 0 8 z" fill="#4a7c59" />
              </marker>
              <marker 
                id="marker-arrow-dim" 
                viewBox="0 0 10 10" 
                refX="8" 
                refY="5" 
                markerWidth="6" 
                markerHeight="6" 
                orient="auto-start-reverse"
              >
                <path d="M 0 2 L 10 5 L 0 8 z" fill="#c4beb3" />
              </marker>
            </defs>

            {/* Path 1: Ceritacita -> Cerita. Stopped outside the right edge of Cerita pill */}
            <path 
              d="M 500 400 C 460 400, 420 370, 395 365" 
              fill="none" 
              stroke="#4a7c59" 
              strokeWidth={isCeritaActive ? "2.5" : "1.5"}
              markerEnd="url(#marker-arrow)"
              style={{
                strokeDasharray: '1000',
                strokeDashoffset: 1000 - p1 * 1000,
                opacity: p1,
                transition: 'stroke-dashoffset 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease, stroke-width 0.3s ease'
              }}
            />

            {/* Path 2a: Cerita -> Idea. Stopped outside top-right boundary of Idea circle */}
            <path 
              d="M 320 350 C 260 350, 230 275, 212 262" 
              fill="none" 
              stroke={isCeritaActive ? "#4a7c59" : "#c4beb3"} 
              strokeWidth="1.5"
              markerEnd={isCeritaActive ? "url(#marker-arrow)" : "url(#marker-arrow-dim)"}
              style={{
                strokeDasharray: '1000',
                strokeDashoffset: 1000 - p2 * 1000,
                opacity: p2,
                transition: 'stroke-dashoffset 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease'
              }}
            />

            {/* Path 2b: Cerita -> Realiti. Stopped outside top-right boundary of Realiti circle */}
            <path 
              d="M 320 350 C 260 350, 230 425, 212 438" 
              fill="none" 
              stroke={isCeritaActive ? "#4a7c59" : "#c4beb3"} 
              strokeWidth="1.5"
              markerEnd={isCeritaActive ? "url(#marker-arrow)" : "url(#marker-arrow-dim)"}
              style={{
                strokeDasharray: '1000',
                strokeDashoffset: 1000 - p2 * 1000,
                opacity: p2,
                transition: 'stroke-dashoffset 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease'
              }}
            />

            {/* Path 3: Ceritacita -> Sela. Stopped outside left boundary of Sela circle */}
            <path 
              d="M 500 400 C 550 400, 600 400, 643 400" 
              fill="none" 
              stroke="#8c6b5d" 
              strokeWidth="1.5"
              markerEnd="url(#marker-arrow)"
              style={{
                strokeDasharray: '1000',
                strokeDashoffset: 1000 - p3 * 1000,
                opacity: p3,
                transition: 'stroke-dashoffset 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease'
              }}
            />
          </svg>

          {/* 2. Interactive Nodes Nodes Layer */}
          
          {/* Node 1: CENTER NODE - CERITACITA */}
          <div 
            className="absolute pointer-events-auto z-20"
            style={getNodeStyle(0.3, 1, '50%', '50%')}
          >
            <div className="flex flex-col items-center">
              {/* Vertical Calligraphic Layout based on uploaded design */}
              <div className="bg-paper border border-sand-dark shadow-[0_15px_50px_rgba(40,38,36,0.06)] rounded-full flex flex-col items-center justify-center text-center select-none w-72 h-72 ring-8 ring-sand-light/50 p-6 relative">
                {/* Two Stacked Calligraphy Symbols from user's authentic design */}
                <div className="flex flex-col items-center -space-y-4 mt-2">
                  {/* Symbol 1 */}
                  <div className="relative w-[70px] h-[72px] flex items-center justify-center">
                    {/* Diamonds */}
                    <div className="absolute top-0 right-1.5 flex flex-col items-center -space-y-[1px]">
                      <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                      <div className="flex space-x-[2px] -mt-[0.5px]">
                        <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                        <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                      </div>
                    </div>
                    <div className="absolute top-1/2 -translate-y-1/2 left-0 flex flex-col space-y-[4px]">
                      <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                      <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                    </div>
                    <div className="absolute bottom-2 right-2 flex flex-col space-y-[4px]">
                      <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                      <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                    </div>
                    
                    {/* Calligraphy curves */}
                    <svg className="w-14 h-[64px] text-charcoal" viewBox="0 0 60 100" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round">
                      <path d="M 50 15 C 20 10, 10 30, 35 45 C 50 55, 10 60, 20 85" />
                      <path d="M 40 45 C 10 40, 20 65, 45 75" />
                    </svg>
                  </div>

                  {/* Symbol 2 */}
                  <div className="relative w-[70px] h-[72px] flex items-center justify-center">
                    {/* Diamonds */}
                    <div className="absolute top-0 right-1.5 flex flex-col items-center -space-y-[1px]">
                      <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                      <div className="flex space-x-[2px] -mt-[0.5px]">
                        <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                        <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                      </div>
                    </div>
                    <div className="absolute top-1/2 -translate-y-1/2 left-0 flex flex-col space-y-[4px]">
                      <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                      <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                    </div>
                    <div className="absolute bottom-2 right-2 flex flex-col space-y-[4px]">
                      <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                      <div className="w-[5px] h-[5px] bg-[#BA1E25] rotate-45" />
                    </div>
                    
                    {/* Calligraphy curves */}
                    <svg className="w-14 h-[64px] text-charcoal" viewBox="0 0 60 100" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round">
                      <path d="M 50 15 C 20 10, 10 30, 35 45 C 50 55, 10 60, 20 85" />
                      <path d="M 40 45 C 10 40, 20 65, 45 75" />
                    </svg>
                  </div>
                </div>

                {/* Spaced Elegant Primary Logo text */}
                <h1 className="text-[11px] font-bold tracking-[0.55em] text-charcoal uppercase pl-1.5 mt-5 mb-3 select-none">
                  CERITACITA
                </h1>

                {/* Vertical Separator Line in Red/Crimson Brand Style */}
                <div className="w-0.5 h-10 bg-[#BA1E25]" />
              </div>
            </div>
          </div>

          {/* Node 2: LEFT BRANCH 1 - CERITA CARD */}
          <div 
            className="absolute z-10"
            style={getNodeStyle(0.6, n2, '32%', '43.75%')}
          >
            <button 
              onClick={() => handleNodeClick('cerita', '')}
              className={`rounded-full px-8 py-5 border flex flex-col items-center cursor-pointer transition-all duration-300 text-center hover:scale-105 active:scale-95 ${
                isCeritaActive 
                  ? 'bg-crimson border-crimson text-white shadow-lg shadow-crimson/10' 
                  : 'bg-paper border-sand-dark text-charcoal hover:border-crimson hover:shadow-md'
              }`}
            >
              <span className={`text-[9px] uppercase tracking-[0.25em] ${isCeritaActive ? 'text-white/70' : 'text-charcoal/40'}`}>Meneroka</span>
              <span className="font-sora text-base font-semibold tracking-wide mt-1">Cerita</span>
              <div className={`w-4 h-[1px] my-2 transition-colors duration-300 ${isCeritaActive ? 'bg-white/40' : 'bg-crimson/30'}`} />
              <span className={`text-[9px] uppercase tracking-widest ${isCeritaActive ? 'text-white/70' : 'text-charcoal/50'}`}>Idea & Realiti</span>
            </button>
          </div>

          {/* Node 3: SUB-BRANCH LEFT A1 - IDEA */}
          <div 
            className="absolute z-10"
            style={getNodeStyle(0.8, n34, '16%', '27.5%')}
          >
            <button 
              onClick={() => handleNodeClick('idea', '/idea')}
              disabled={!isCeritaActive}
              className={`bg-paper border-[1.5px] p-5 rounded-full w-32 shadow-[0_4px_15px_rgba(28,27,25,0.02)] cursor-pointer text-center group transition-all duration-300 hover:scale-105 active:scale-95 ${
                isCeritaActive 
                  ? 'border-clay/50 hover:shadow-[0_8px_25px_rgba(74,124,89,0.12)] hover:border-crimson hover:bg-crimson hover:text-white' 
                  : 'border-sand-dark/60 bg-paper/90 cursor-not-allowed'
              }`}
            >
              <div className="absolute top-3.5 right-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-crimson group-hover:text-white">
                <ArrowUpRight size={13} />
              </div>
              <span className={`text-[8px] uppercase tracking-[0.2em] font-semibold transition-colors ${isCeritaActive ? 'text-crimson group-hover:text-white/80' : 'text-charcoal/50'}`}>Bahagian A1</span>
              <h3 className="font-sora text-sm font-semibold text-charcoal mt-1 group-hover:text-white transition-colors">Idea</h3>
              <p className="text-[9px] text-charcoal/60 font-light mt-1.5 leading-relaxed group-hover:text-white/70">Impian & Pemikiran</p>
            </button>
          </div>

          {/* Node 4: SUB-BRANCH LEFT A2 - REALITI */}
          <div 
            className="absolute z-10"
            style={getNodeStyle(0.8, n34, '16%', '60%')}
          >
            <button 
              onClick={() => handleNodeClick('realiti', '/realiti')}
              disabled={!isCeritaActive}
              className={`bg-paper border-[1.5px] p-5 rounded-full w-32 shadow-[0_4px_15px_rgba(28,27,25,0.02)] cursor-pointer text-center group transition-all duration-300 hover:scale-105 active:scale-95 ${
                isCeritaActive 
                  ? 'border-clay/50 hover:shadow-[0_8px_25px_rgba(74,124,89,0.12)] hover:border-crimson hover:bg-crimson hover:text-white' 
                  : 'border-sand-dark/60 bg-paper/90 cursor-not-allowed'
              }`}
            >
              <div className="absolute top-3.5 right-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-crimson group-hover:text-white">
                <ArrowUpRight size={13} />
              </div>
              <span className={`text-[8px] uppercase tracking-[0.2em] font-semibold transition-colors ${isCeritaActive ? 'text-crimson group-hover:text-white/80' : 'text-charcoal/50'}`}>Bahagian A2</span>
              <h3 className="font-sora text-sm font-semibold text-charcoal mt-1 group-hover:text-white transition-colors">Realiti</h3>
              <p className="text-[9px] text-charcoal/60 font-light mt-1.5 leading-relaxed group-hover:text-white/70">Kenyataan & Kejadian</p>
            </button>
          </div>

          {/* Node 5: RIGHT BRANCH 2 - SELA */}
          <div 
            className="absolute z-10"
            style={getNodeStyle(0.7, n5, '72%', '50%')}
          >
            <button 
              onClick={() => handleNodeClick('sela', '/sela')}
              className="bg-paper border-[1.5px] border-sand-dark hover:border-terracotta p-7 rounded-full w-40 shadow-[0_4px_20px_rgba(28,27,25,0.02)] hover:shadow-[0_10px_30px_rgba(140,107,93,0.08)] cursor-pointer text-center group transition-all duration-300 hover:scale-105 active:scale-95"
            >
              <div className="absolute top-4 right-5 opacity-0 group-hover:opacity-100 transition-opacity text-terracotta">
                <ArrowUpRight size={13} />
              </div>
              <span className="text-[8px] uppercase tracking-[0.2em] text-terracotta font-semibold">Bahagian B</span>
              <h2 className="font-sora text-base font-bold text-charcoal mt-1 group-hover:text-terracotta transition-colors">Sela</h2>
              <div className="w-5 h-[1px] bg-charcoal/15 my-2 mx-auto group-hover:bg-terracotta/50 transition-colors" />
              <p className="text-[9px] text-charcoal/50 font-light leading-relaxed group-hover:text-terracotta/70">Video, Jeda & Karya</p>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
