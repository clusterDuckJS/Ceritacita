import React from 'react';
import { Post } from '../types';
import { Calendar, Tag, ArrowLeft, Clock, Film } from 'lucide-react';

interface ArticleDetailProps {
  post: Post;
  onBackToList: () => void;
}

export default function ArticleDetail({ post, onBackToList }: ArticleDetailProps) {
  
  // Custom Regex YouTube URL parser to capture individual Video ID
  const getYouTubeEmbedId = (url?: string): string | null => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const embedId = getYouTubeEmbedId(post.youtubeLink);

  // Read time calculation
  const getReadTime = (content: string) => {
    const text = content.replace(/<[^>]*>/g, '');
    const words = text.split(/\s+/).length;
    const minutes = Math.ceil(words / 150);
    return `${minutes} min bacaan`;
  };

  // Human date format in Malay
  const formatDateMalay = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
      return date.toLocaleDateString('ms-MY', options);
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <article className="w-full bg-sand min-h-screen text-charcoal pb-32 relative">
      <div className="absolute inset-0 paper-grid opacity-30 pointer-events-none" />

      {/* Top back navigation */}
      <div className="max-w-[720px] mx-auto px-6 pt-16 relative z-10">
        <button 
          onClick={onBackToList}
          className="flex items-center space-x-2.5 text-xs uppercase tracking-widest text-charcoal/50 hover:text-crimson transition-colors group cursor-pointer"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
          <span>Kembali ke Senarai</span>
        </button>
      </div>

      {/* Article Meta Header */}
      <header className="max-w-[720px] mx-auto px-6 mt-12 relative z-10 text-center">
        {/* Category tag */}
        <div className="inline-flex items-center space-x-2 bg-paper border border-sand-dark px-3.5 py-1.5 rounded-full text-xs font-mono font-medium text-crimson mb-6 select-none shadow-sm">
          <Tag size={11} className="text-crimson" />
          <span>BAHAGIAN {post.category.toUpperCase()}</span>
          {post.status === 'Draft' && (
            <>
              <span className="text-charcoal/25">•</span>
              <span className="text-charcoal text-[9px] font-bold tracking-wider uppercase">DRAF</span>
            </>
          )}
        </div>

        {/* Title of the reflective work */}
        <h1 className="font-sora text-3.5xl font-extrabold tracking-tight md:text-4xl text-charcoal leading-tight">
          {post.title}
        </h1>

        {/* Descriptive reading parameters */}
        <div className="flex items-center justify-center space-x-6 text-xs text-charcoal/50 font-mono mt-6 border-b border-sand-dark/20 pb-8">
          <div className="flex items-center space-x-1.5">
            <Calendar size={13} className="opacity-80" />
            <span>{formatDateMalay(post.publishedAt)}</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Clock size={13} className="opacity-80" />
            <span>{getReadTime(post.content)}</span>
          </div>
        </div>
      </header>

      {/* Featured Cover Image frame (#7 requirement) */}
      <div className="max-w-4xl mx-auto px-6 mt-12 relative z-10">
        <div className="w-full aspect-video md:aspect-[21/9] rounded-xl overflow-hidden shadow-lg border border-sand-dark/30 bg-sand-dark">
          <img 
            src={post.coverImage} 
            alt={post.title} 
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover animate-fade-in"
          />
        </div>
      </div>

      {/* Article Prose content body */}
      <div className="max-w-[720px] mx-auto px-6 mt-12 relative z-10">
        
        {/* Render HTML prose (classes mapped directly inside index.css for absolute stylistic precision) */}
        <div 
          className="article-body font-inter selection:bg-crimson/10 selection:text-crimson"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {/* Conditionally embed safe YouTube player framework (#7, #8 requirements) */}
        {embedId ? (
          <div className="mt-16 border border-sand-dark/60 bg-paper p-5 rounded-lg shadow-sm">
            <div className="flex items-center space-x-2 mb-4">
              <Film size={15} className="text-crimson" />
              <span className="text-xs font-sora font-medium uppercase tracking-wider text-charcoal/70">Kandungan Audio Visual</span>
            </div>
            <div className="w-full aspect-video rounded-md overflow-hidden bg-black shadow-md">
              <iframe 
                className="w-full h-full border-0"
                src={`https://www.youtube.com/embed/${embedId}?modestbranding=1&rel=0`}
                title={`Pemain video Ceritacita: ${post.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          </div>
        ) : null}

        {/* Postscript reflection separator */}
        <div className="mt-20 border-t border-sand-dark/30 pt-10 flex flex-col items-center text-center">
          <div className="w-1.5 h-1.5 rounded-full bg-crimson" />
          <p className="text-xs text-charcoal/40 font-mono italic mt-4">
            Terima kasih sudi meluangkan masa sejenak bersama rasa dan realiti.
          </p>
        </div>

      </div>
    </article>
  );
}
