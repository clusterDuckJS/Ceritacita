import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Music, Sparkles, Footprints, ArrowRight } from 'lucide-react';

interface MobileHomeProps {
  onNavigate: (route: string) => void;
}

export default function MobileHome({ onNavigate }: MobileHomeProps) {
  const [isCeritaExpanded, setIsCeritaExpanded] = useState(false);

  return (
    <div className="w-full min-h-[calc(100vh-60px)] px-6 py-10 flex flex-col justify-between bg-sand text-charcoal relative">
      <div className="absolute inset-0 paper-grid opacity-30 pointer-events-none" />
      
      {/* 1. Header Area with the iconic calligraphy accent */}
      <div className="relative z-10 flex flex-col items-center mt-4 text-center">
        {/* Minimalist calligraphic mark */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-8 h-8 rounded-full bg-crimson/10 flex items-center justify-center text-crimson">
            <span className="font-serif italic font-bold text-lg select-none">ج</span>
          </div>
          <div className="w-[1px] h-6 bg-crimson mt-2" />
        </div>

        <h1 className="font-sora text-3xl font-extrabold tracking-[0.3em] pl-3 text-charcoal">
          CERITACITA
        </h1>
        <p className="text-xs uppercase tracking-[0.2em] text-charcoal/40 mt-3 font-medium">
          Antara Rasa dan Realiti
        </p>
      </div>

      {/* 2. Menu Navigation Sections (Accordion & Cards) */}
      <div className="relative z-10 my-12 space-y-4 max-w-md mx-full w-full self-center">
        
        {/* SECTION A: CERITA (EXPANDABLE ACCORDION) */}
        <div className="bg-paper border border-sand-dark/60 rounded-lg overflow-hidden transition-all duration-300 shadow-[0_4px_12px_rgba(28,27,25,0.02)]">
          <button 
            onClick={() => setIsCeritaExpanded(!isCeritaExpanded)}
            className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none"
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded bg-[#ECE8DB] text-crimson flex items-center justify-center">
                <Sparkles size={16} />
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-crimson font-medium block">Bahagian A</span>
                <span className="font-sora text-base font-semibold text-charcoal">Himpunan Cerita</span>
              </div>
            </div>
            <div className="text-charcoal/50">
              {isCeritaExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>
          </button>

          {/* Expanded Inner Sub-nodes (Idea and Realiti) */}
          {isCeritaExpanded && (
            <div className="border-t border-sand-dark/40 bg-[#FAF9F3] divide-y divide-sand-dark/20 animate-fade-in">
              {/* SUB-NODE A1: IDEA */}
              <button 
                onClick={() => onNavigate('/idea')}
                className="w-full px-8 py-4.5 flex items-center justify-between hover:bg-sand-light/30 text-left active:bg-sand-light/50"
              >
                <div>
                  <h4 className="font-sora text-sm font-semibold text-charcoal">A1. Idea</h4>
                  <p className="text-[11px] text-charcoal/50 font-light mt-0.5">Mimpi, konsep, dan pemikiran reflektif</p>
                </div>
                <div className="text-crimson">
                  <ArrowRight size={14} />
                </div>
              </button>

              {/* SUB-NODE A2: REALITI */}
              <button 
                onClick={() => onNavigate('/realiti')}
                className="w-full px-8 py-4.5 flex items-center justify-between hover:bg-sand-light/30 text-left active:bg-sand-light/50"
              >
                <div>
                  <h4 className="font-sora text-sm font-semibold text-charcoal">A2. Realiti</h4>
                  <p className="text-[11px] text-charcoal/50 font-light mt-0.5">Kenyataan hidup dan peristiwa harian</p>
                </div>
                <div className="text-crimson">
                  <ArrowRight size={14} />
                </div>
              </button>
            </div>
          )}
        </div>

        {/* SECTION B: SELA (DIRECT LAYOUT LINK CARD) */}
        <button 
          onClick={() => onNavigate('/sela')}
          className="w-full bg-paper border border-sand-dark/60 rounded-lg px-6 py-5 flex items-center justify-between text-left shadow-[0_4px_12px_rgba(28,27,25,0.02)] active:translate-y-[1px] transition-transform"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded bg-[#ECE8DB] text-crimson flex items-center justify-center">
              <Music size={15} />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-crimson font-medium block">Bahagian B</span>
              <span className="font-sora text-base font-semibold text-charcoal">Sela</span>
            </div>
          </div>
          <div className="text-crimson">
            <ArrowRight size={14} />
          </div>
        </button>

        {/* SECTION C: PORTAL PENTADBIR */}
        <button 
          onClick={() => onNavigate('/admin')}
          className="w-full bg-[#faf9f3] border border-crimson/25 hover:border-crimson rounded-lg px-6 py-4 flex items-center justify-between text-left shadow-sm transition-all active:translate-y-[1px]"
          id="nav-admin-mobile"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded bg-crimson/10 text-crimson flex items-center justify-center">
              <span className="text-sm">🔑</span>
            </div>
            <div>
              <span className="text-[9px] uppercase tracking-[0.15em] text-crimson font-bold block">Sistem Utama</span>
              <span className="font-sora text-xs font-semibold text-charcoal">Portal Pentadbir</span>
            </div>
          </div>
          <div className="text-crimson text-[11px] font-mono font-medium">
            Masuk &rarr;
          </div>
        </button>

      </div>

      {/* 3. Footer Zen Quote */}
      <div className="relative z-10 text-center pb-4 max-w-sm mx-auto">
        <p className="text-xs italic text-charcoal/50 leading-relaxed">
          "Dalam sela waktu dan kekerasan realiti, tulisan menjadi ruang henti yang menyembuhkan."
        </p>
      </div>
    </div>
  );
}
