import React, { useState } from 'react';
import { SelaVideo } from '../types';
import { Play, ArrowLeft, Search, Calendar, Film, X } from 'lucide-react';

interface SelaPageProps {
  videos: SelaVideo[];
  playlistId: string;
  onBackToHome: () => void;
  isLoading: boolean;
  onRefresh: () => void;
}

export default function SelaPage({ videos, playlistId, onBackToHome, isLoading, onRefresh }: SelaPageProps) {
  const [selectedVideo, setSelectedVideo] = useState<SelaVideo | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Filter videos based on title search
  const filteredVideos = videos.filter((vid) => 
    vid.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full bg-sand min-h-screen text-charcoal pb-32 relative">
      <div className="absolute inset-0 paper-grid opacity-30 pointer-events-none" />

      {/* Top navigation header */}
      <div className="max-w-6xl mx-auto px-6 pt-12 relative z-10 flex items-center justify-between">
        <button 
          onClick={onBackToHome}
          className="flex items-center space-x-2.5 text-xs uppercase tracking-widest text-charcoal/50 hover:text-crimson transition-colors group cursor-pointer"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
          <span>Peta Minda</span>
        </button>

        {/* Sync action trigger to scrape YouTube updates */}
        <button 
          onClick={onRefresh}
          disabled={isLoading}
          className="flex items-center space-x-1.5 text-xs font-mono uppercase tracking-wider text-crimson hover:text-crimson-hover disabled:opacity-50 transition-colors cursor-pointer"
        >
          <span className={`${isLoading ? 'animate-spin' : ''}`}>⚡</span>
          <span>{isLoading ? 'Menyelaras...' : 'Selaras Playlist'}</span>
        </button>
      </div>

      {/* Hero Header introducing Section B */}
      <div className="max-w-6xl mx-auto px-6 mt-10 relative z-10">
        <div className="flex items-center space-x-3 mb-3">
          <span className="text-xs uppercase tracking-[0.3em] text-crimson font-semibold">Bahagian B</span>
          <div className="w-8 h-[1px] bg-crimson" />
        </div>
        <h1 className="font-sora text-4xl font-extrabold tracking-tight md:text-5xl text-charcoal">
          Sela
        </h1>
        <p className="text-sm font-light text-charcoal/60 mt-4 leading-relaxed max-w-xl">
          Himpunan jeda, karya visual, senandung santai, dan video refleksi peribadi. Diambil secara langsung dari senarai main YouTube tanpa sebarang gangguan iklan luaran.
        </p>
      </div>

      {/* Search and Playlist Indicator bar */}
      <div className="max-w-6xl mx-auto px-6 mt-12 relative z-10 flex flex-col sm:flex-row gap-4 justify-between items-center border-y border-sand-dark/20 py-5">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/30 font-light" size={14} />
          <input 
            type="text"
            placeholder="Cari lagu/jeda..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 bg-paper/85 border border-sand-dark/55 rounded-md text-xs text-charcoal placeholder-charcoal/30 focus:outline-none focus:border-crimson focus:bg-paper transition-all"
          />
        </div>

        {/* Playlist ID footprint display */}
        <div className="flex items-center space-x-2 text-xs text-charcoal/40 font-mono">
          <span>YOUTUBE PLAYLIST:</span>
          <a 
            href={`https://www.youtube.com/playlist?list=${playlistId}`}
            target="_blank" 
            rel="noopener noreferrer"
            className="text-crimson hover:underline"
          >
            {playlistId.substring(0, 10)}...
          </a>
        </div>
      </div>

      {/* Grid playlist display */}
      <div className="max-w-6xl mx-auto px-6 mt-12 relative z-10">
        {isLoading ? (
          <div className="text-center py-24 flex flex-col items-center">
            <div className="w-8 h-8 rounded-full border-[2.5px] border-crimson/20 border-t-crimson animate-spin" />
            <p className="text-xs font-mono text-charcoal/50 mt-5 uppercase tracking-widest">
              Menarik senarai karya dari YouTube...
            </p>
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="text-center py-20 bg-paper border border-dashed border-sand-dark/50 rounded-lg">
            <p className="text-sm font-light text-charcoal/40 italic font-sora">
              Tiada senarai video sela ditemui. Sila cuba selaras semula.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filteredVideos.map((video) => (
              <div 
                key={video.id}
                onClick={() => setSelectedVideo(video)}
                className="group flex flex-col bg-paper rounded-lg overflow-hidden border border-sand-dark/40 shadow-sm cursor-pointer transition-all duration-300 hover:shadow-md hover:-translate-y-0.5"
              >
                {/* Image frame */}
                <div className="aspect-video w-full bg-sand-dark overflow-hidden relative">
                  <img 
                    src={video.thumbnail} 
                    alt={video.title} 
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                    loading="lazy"
                  />
                  {/* Center Play Icon circle Overlay */}
                  <div className="absolute inset-0 bg-charcoal/15 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-crimson text-white flex items-center justify-center scale-90 group-hover:scale-100 transition-transform shadow-md">
                      <Play size={16} fill="white" className="ml-0.5" />
                    </div>
                  </div>
                </div>

                {/* Information cards details */}
                <div className="p-4.5 flex flex-col justify-between flex-1">
                  <h3 className="font-sora text-sm font-semibold tracking-tight text-charcoal group-hover:text-crimson line-clamp-2 transition-colors">
                    {video.title}
                  </h3>
                  
                  <div className="flex items-center space-x-1 text-[10px] text-charcoal/40 font-mono mt-4">
                    <Calendar size={10} />
                    <span>{video.publishedAt}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Detail modal overlay for fullscreen Youtube Embedding player */}
      {selectedVideo && (
        <div className="fixed inset-0 bg-charcoal/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-paper border border-sand-dark rounded-xl w-full max-w-3xl overflow-hidden shadow-2xl relative animate-fade-in">
            {/* Close button */}
            <button 
              onClick={() => setSelectedVideo(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-charcoal/5 hover:bg-charcoal/10 flex items-center justify-center text-charcoal transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>

            {/* Embedded Responsive player frame */}
            <div className="w-full aspect-video bg-black">
              <iframe 
                className="w-full h-full border-0"
                src={`https://www.youtube.com/embed/${selectedVideo.id}?autoplay=1&rel=0&modestbranding=1`}
                title={`Pemain video Sela: ${selectedVideo.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>

            {/* Title and metadata details in footer */}
            <div className="p-6">
              <div className="flex items-center space-x-2 text-xs font-mono text-crimson font-medium mb-1.5 uppercase tracking-wider">
                <Film size={11} />
                <span>Karya Seni Sela</span>
              </div>
              <h2 className="font-sora text-lg font-bold text-charcoal leading-snug">
                {selectedVideo.title}
              </h2>
              <p className="text-[11px] text-charcoal/50 font-mono mt-2.5">
                Diterbitkan pada: <span className="text-charcoal/75">{selectedVideo.publishedAt}</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
