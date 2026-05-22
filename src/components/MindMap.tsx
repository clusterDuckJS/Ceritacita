import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ArrowUpRight } from 'lucide-react';

interface MindMapProps {
  onNavigate: (route: string) => void;
}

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
    if (step < 1 && nodeName === 'cerita') return;
    if (step < 2 && (nodeName === 'idea' || nodeName === 'realiti')) return;
    if (step < 3 && nodeName === 'sela') return;

    if (nodeName === 'cerita') {
      setIsCeritaActive(!isCeritaActive);
      return;
    }

    setZoomedNode(nodeName);
    // Delay routing to let zoom transition finalize (750ms)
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
      originY = '27%';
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

  // Parallax transform calculation for elements
  const getParallaxStyle = (depth: number) => {
    if (zoomedNode) return {};
    return {
      transform: `translate(${mousePos.x * depth * 15}px, ${mousePos.y * depth * 15}px)`,
      transition: 'transform 0.2s cubic-bezier(0.25, 1, 0.5, 1)'
    };
  };

  // Safe lengths for SVG dashed animations
  const p1Visible = step >= 1;
  const p2Visible = step >= 2;
  const p3Visible = step >= 3;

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
        
        {/* Top Header Information */}
        <div className="absolute top-8 left-10 flex flex-col">
          <span className="text-xs uppercase tracking-[0.3em] font-medium text-charcoal/40">Jurnal Reflektif</span>
          <span className="text-sm font-light text-charcoal/80 mt-1 font-sora">Antara Rasa dan Realiti</span>
        </div>

        {/* Top Scroll Indicator */}
        <div className="absolute top-8 right-10 flex items-center space-x-6 text-xs text-charcoal/40 font-mono">
          <div className="flex flex-col items-end">
            <span>PROGRES</span>
            <span className="text-crimson font-medium text-sm mt-0.5">{Math.round(scrollProgress)}%</span>
          </div>
          <div className="w-16 h-[2px] bg-charcoal/10 relative overflow-hidden">
            <div 
              className="absolute left-0 top-0 h-full bg-crimson transition-all duration-150"
              style={{ width: `${scrollProgress}%` }}
            />
          </div>
        </div>

        {/* Centered Instructions with scroll hint */}
        <AnimatePresence>
          {step === 0 && (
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
          className="relative w-full max-w-[1200px] h-[800px] transition-all duration-300"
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

            {/* Path 1: Ceritacita -> Cerita. Curve path: (500,400) to (320,350) */}
            {p1Visible && (
              <path 
                d="M 500 400 C 440 400, 380 350, 323 350" 
                fill="none" 
                stroke="#4a7c59" 
                strokeWidth={isCeritaActive ? "2.5" : "1.5"}
                className="animated-path"
                markerEnd="url(#marker-arrow)"
              />
            )}

            {/* Path 2a: Cerita -> Idea. Curve path: (320,350) to (163,220) */}
            {p2Visible && (
              <path 
                d="M 320 350 C 260 350, 200 220, 163 220" 
                fill="none" 
                stroke={isCeritaActive ? "#4a7c59" : "#c4beb3"} 
                strokeWidth="1.5"
                className="animated-path-delay-1"
                markerEnd={isCeritaActive ? "url(#marker-arrow)" : "url(#marker-arrow-dim)"}
              />
            )}

            {/* Path 2b: Cerita -> Realiti. Curve path: (320,350) to (163,480) */}
            {p2Visible && (
              <path 
                d="M 320 350 C 260 350, 200 480, 163 480" 
                fill="none" 
                stroke={isCeritaActive ? "#4a7c59" : "#c4beb3"} 
                strokeWidth="1.5"
                className="animated-path-delay-1"
                markerEnd={isCeritaActive ? "url(#marker-arrow)" : "url(#marker-arrow-dim)"}
              />
            )}

            {/* Path 3: Ceritacita -> Sela. Curve path: (500,400) to (717,400) */}
            {p3Visible && (
              <path 
                d="M 500 400 C 580 400, 640 400, 717 400" 
                fill="none" 
                stroke="#8c6b5d" 
                strokeWidth="1.5"
                className="animated-path-delay-2"
                markerEnd="url(#marker-arrow)"
              />
            )}
          </svg>

          {/* 2. Interactive Nodes Nodes Layer */}
          
          {/* Node 1: CENTER NODE - CERITACITA */}
          <div 
            className="absolute left-[500px] top-[400px] -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
            style={getParallaxStyle(0.3)}
          >
            <div className="flex flex-col items-center">
              {/* Vertical Calligraphic Layout based on uploaded design */}
              <div className="bg-crimson text-white ring-8 ring-crimson/10 shadow-xl border border-white/10 w-48 h-48 rounded-full flex flex-col items-center justify-center space-y-3 p-6 text-center select-none">
                {/* Jawi/Arabic Typography Styled vector graphic decoration */}
                <div className="relative w-16 h-20 flex flex-col items-center justify-center scale-75 -my-2">
                  {/* Calligraphy marks (diamonds) */}
                  <div className="absolute top-0 right-1 w-2 w-2 bg-sand-light rotate-45" />
                  <div className="absolute top-3 right-0.5 w-2 w-2 bg-sand-light rotate-45" />
                  <div className="absolute bottom-4 left-0.5 w-2 w-2 bg-sand-light rotate-45" />
                  <div className="absolute bottom-7 left-1.5 w-2 w-2 bg-sand-light rotate-45" />
                  
                  {/* Calligraphic letter styling curves representation */}
                  <svg className="w-12 h-16 text-white" viewBox="0 0 60 100" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
                    {/* Artistic symbolics resembling vertical script curves of Malay calligraph */}
                    <path d="M 50 15 C 20 10, 10 30, 35 45 C 50 55, 10 60, 20 85" />
                    <path d="M 40 45 C 10 40, 20 65, 45 75" />
                  </svg>
                </div>

                {/* Vertical Separator Line in white/opacity style */}
                <div className="w-[1.5px] h-6 bg-white/20" />

                {/* Spaced Elegant Primary Logo text */}
                <h1 className="text-xs font-semibold tracking-[0.4em] text-white uppercase pl-1.5">
                  CERITACITA
                </h1>
              </div>
            </div>
          </div>

          {/* Node 2: LEFT BRANCH 1 - CERITA CARD */}
          <AnimatePresence>
            {p1Visible && (
              <motion.button 
                initial={{ opacity: 0, scale: 0.85, x: '-50%', y: '-50%' }}
                animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }}
                exit={{ opacity: 0, scale: 0.85 }}
                onClick={() => handleNodeClick('cerita', '')}
                className={`absolute left-[320px] top-[350px] pointer-events-auto rounded-full px-8 py-5 border flex flex-col items-center cursor-pointer transition-all duration-300 text-center ${
                  isCeritaActive 
                    ? 'bg-crimson border-crimson text-white shadow-lg shadow-crimson/10' 
                    : 'bg-paper border-sand-dark text-charcoal hover:border-crimson hover:shadow-md'
                }`}
                style={getParallaxStyle(0.6)}
              >
                <span className={`text-[9px] uppercase tracking-[0.25em] ${isCeritaActive ? 'text-white/70' : 'text-charcoal/40'}`}>Meneroka</span>
                <span className="font-sora text-base font-semibold tracking-wide mt-1">Cerita</span>
                <div className={`w-4 h-[1px] my-2 transition-colors duration-300 ${isCeritaActive ? 'bg-white/40' : 'bg-crimson/30'}`} />
                <span className={`text-[9px] uppercase tracking-widest ${isCeritaActive ? 'text-white/70' : 'text-charcoal/50'}`}>Idea & Realiti</span>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Node 3: SUB-BRANCH LEFT A1 - IDEA */}
          <AnimatePresence>
            {p2Visible && (
              <motion.button 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ 
                  opacity: isCeritaActive ? 1 : 0.6, 
                  scale: isCeritaActive ? 1.05 : 0.95,
                  x: '-50%', 
                  y: '-50%',
                  borderColor: isCeritaActive ? '#4a7c59' : '#e5e0d8'
                }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => handleNodeClick('idea', '/idea')}
                className={`absolute left-[160px] top-[220px] pointer-events-auto bg-paper border-[1.5px] p-5 rounded-full w-32 shadow-[0_4px_15px_rgba(28,27,25,0.02)] cursor-pointer text-center group transition-all duration-300 ${
                  isCeritaActive ? 'hover:shadow-[0_8px_25px_rgba(74,124,89,0.12)] hover:border-crimson hover:bg-crimson hover:text-white' : 'opacity-40 hover:opacity-100'
                }`}
                style={getParallaxStyle(0.8)}
              >
                <div className="absolute top-3.5 right-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-crimson group-hover:text-white">
                  <ArrowUpRight size={13} />
                </div>
                <span className="text-[8px] uppercase tracking-[0.2em] text-crimson font-semibold group-hover:text-white/80">Bahagian A1</span>
                <h3 className="font-sora text-sm font-semibold text-charcoal mt-1 group-hover:text-white transition-colors">Idea</h3>
                <p className="text-[9px] text-charcoal/50 font-light mt-1.5 leading-relaxed group-hover:text-white/70">Impian & Pemikiran</p>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Node 4: SUB-BRANCH LEFT A2 - REALITI */}
          <AnimatePresence>
            {p2Visible && (
              <motion.button 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ 
                  opacity: isCeritaActive ? 1 : 0.6, 
                  scale: isCeritaActive ? 1.05 : 0.95,
                  x: '-50%', 
                  y: '-50%',
                  borderColor: isCeritaActive ? '#4a7c59' : '#e5e0d8'
                }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => handleNodeClick('realiti', '/realiti')}
                className={`absolute left-[160px] top-[480px] pointer-events-auto bg-paper border-[1.5px] p-5 rounded-full w-32 shadow-[0_4px_15px_rgba(28,27,25,0.02)] cursor-pointer text-center group transition-all duration-300 ${
                  isCeritaActive ? 'hover:shadow-[0_8px_25px_rgba(74,124,89,0.12)] hover:border-crimson hover:bg-crimson hover:text-white' : 'opacity-40 hover:opacity-100'
                }`}
                style={getParallaxStyle(0.8)}
              >
                <div className="absolute top-3.5 right-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-crimson group-hover:text-white">
                  <ArrowUpRight size={13} />
                </div>
                <span className="text-[8px] uppercase tracking-[0.2em] text-crimson font-semibold group-hover:text-white/80">Bahagian A2</span>
                <h3 className="font-sora text-sm font-semibold text-charcoal mt-1 group-hover:text-white transition-colors">Realiti</h3>
                <p className="text-[9px] text-charcoal/50 font-light mt-1.5 leading-relaxed group-hover:text-white/70">Kenyataan & Kejadian</p>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Node 5: RIGHT BRANCH 2 - SELA */}
          <AnimatePresence>
            {p3Visible && (
              <motion.button 
                initial={{ opacity: 0, scale: 0.85, x: '-50%', y: '-50%' }}
                animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }}
                exit={{ opacity: 0, scale: 0.85 }}
                onClick={() => handleNodeClick('sela', '/sela')}
                className="absolute left-[720px] top-[400px] pointer-events-auto bg-paper border-[1.5px] border-sand-dark hover:border-terracotta p-7 rounded-full w-40 shadow-[0_4px_20px_rgba(28,27,25,0.02)] hover:shadow-[0_10px_30px_rgba(140,107,93,0.08)] cursor-pointer text-center group transition-all duration-300"
                style={getParallaxStyle(0.7)}
              >
                <div className="absolute top-4 right-5 opacity-0 group-hover:opacity-100 transition-opacity text-terracotta">
                  <ArrowUpRight size={13} />
                </div>
                <span className="text-[8px] uppercase tracking-[0.2em] text-terracotta font-semibold">Bahagian B</span>
                <h2 className="font-sora text-base font-bold text-charcoal mt-1 group-hover:text-terracotta transition-colors">Sela</h2>
                <div className="w-5 h-[1px] bg-charcoal/15 my-2 mx-auto group-hover:bg-terracotta/50 transition-colors" />
                <p className="text-[9px] text-charcoal/50 font-light leading-relaxed group-hover:text-terracotta/70">Video, Jeda & Karya</p>
              </motion.button>
            )}
          </AnimatePresence>

        </div>

      </div>
    </div>
  );
}
