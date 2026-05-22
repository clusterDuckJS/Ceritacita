import React, { useState } from 'react';
import { Post } from '../types';
import { Search, Calendar, Film, ArrowLeft, Hourglass } from 'lucide-react';

interface ArticleListProps {
  category: 'Idea' | 'Realiti';
  posts: Post[];
  onNavigate: (route: string) => void;
  onBackToHome: () => void;
}

export default function ArticleList({ category, posts, onNavigate, onBackToHome }: ArticleListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'latest' | 'oldest'>('latest');

  // Filter and sort posts
  const filteredPosts = posts
    .filter((post) => {
      const matchCategory = post.category.toLowerCase() === category.toLowerCase();
      const matchSearch = 
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.content.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    })
    .sort((a, b) => {
      const timeA = new Date(a.publishedAt).getTime();
      const timeB = new Date(b.publishedAt).getTime();
      return sortOrder === 'latest' ? timeB - timeA : timeA - timeB;
    });

  // Simple reading time estimator helper
  const getReadTime = (content: string) => {
    const text = content.replace(/<[^>]*>/g, '');
    const words = text.split(/\s+/).length;
    const minutes = Math.ceil(words / 150); // Assuming 150 words per minute average reading speed
    return `${minutes} min bacaan`;
  };

  // Human date helper in Malay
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
    <div className="w-full bg-sand min-h-screen text-charcoal pb-24">
      {/* Visual background elements */}
      <div className="absolute inset-0 paper-grid opacity-30 pointer-events-none" />
      
      {/* Top Breadcrumb & Return Layout */}
      <div className="max-w-4xl mx-auto px-6 pt-12 relative z-10 flex items-center justify-between">
        <button 
          onClick={onBackToHome}
          className="flex items-center space-x-2.5 text-xs uppercase tracking-widest text-charcoal/50 hover:text-crimson transition-colors group cursor-pointer"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
          <span>Peta Minda</span>
        </button>
        
        {/* Swapper button to the coordinate opposing categories */}
        <button
          onClick={() => onNavigate(category === 'Idea' ? '/realiti' : '/idea')}
          className="text-xs font-sora font-medium text-crimson hover:underline underline-offset-4 cursor-pointer"
        >
          Lihat Bahagian {category === 'Idea' ? 'Realiti' : 'Idea'} &rarr;
        </button>
      </div>

      {/* Main Category Header and introduction */}
      <div className="max-w-4xl mx-auto px-6 mt-10 relative z-10">
        <div className="flex items-center space-x-3 mb-3">
          <span className="text-xs uppercase tracking-[0.3em] text-crimson font-semibold">
            Bahagian {category === 'Idea' ? 'A1' : 'A2'}
          </span>
          <div className="w-8 h-[1px] bg-crimson" />
        </div>
        
        <h1 className="font-sora text-4xl font-extrabold tracking-tight md:text-5xl text-charcoal">
          {category}
        </h1>
        
        <p className="text-sm font-light text-charcoal/60 mt-4 leading-relaxed max-w-xl">
          {category === 'Idea' 
            ? 'Sebuah ruangan yang dikhaskan untuk pendedahan minda, konsep masa depan, impian murni, dan falsafah yang merentas sempadan pemikiran kita.' 
            : 'Tulisan bercorak refleksi harian menceritakan situasi seadanya, pengalaman duniawi di hadapan mata, dan penerimaan reality kehidupan.'}
        </p>
      </div>

      {/* Search and Sort layout actions */}
      <div className="max-w-4xl mx-auto px-6 mt-12 relative z-10 flex flex-col md:flex-row gap-4 items-center justify-between border-y border-sand-dark/20 py-6 bg-paper/30 rounded-lg">
        {/* Search Bar */}
        <div className="relative w-full md:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/30" size={16} />
          <input 
            type="text"
            placeholder="Cari artikel di sini..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-paper/80 border border-sand-dark/55 rounded-md text-sm text-charcoal placeholder-charcoal/30 focus:outline-none focus:border-crimson focus:bg-paper transition-all"
          />
        </div>

        {/* Sorting Dropdowns */}
        <div className="flex items-center space-x-3 self-end md:self-auto text-xs font-mono">
          <span className="text-charcoal/40 uppercase">SUSUN:</span>
          <button 
            onClick={() => setSortOrder('latest')}
            className={`px-3 py-1.5 rounded transition ${sortOrder === 'latest' ? 'bg-charcoal text-white' : 'bg-paper text-charcoal hover:bg-sand-dark/20'}`}
          >
            TERBAHARU
          </button>
          <button 
            onClick={() => setSortOrder('oldest')}
            className={`px-3 py-1.5 rounded transition ${sortOrder === 'oldest' ? 'bg-charcoal text-white' : 'bg-paper text-charcoal hover:bg-sand-dark/20'}`}
          >
            TERLAMA
          </button>
        </div>
      </div>

      {/* Articles Grid list */}
      <div className="max-w-4xl mx-auto px-6 mt-12 relative z-10">
        {filteredPosts.length === 0 ? (
          <div className="text-center py-20 bg-paper border border-dashed border-sand-dark/60 rounded-lg">
            <p className="text-sm font-light text-charcoal/50 font-sora italic">
              Tiada tulisan ditemui buat masa ini.
            </p>
          </div>
        ) : (
          <div className="grid gap-12 md:grid-cols-2">
            {filteredPosts.map((post) => (
              <div 
                key={post.slug} 
                onClick={() => onNavigate(`/${category.toLowerCase()}/${post.slug}`)}
                className="group flex flex-col cursor-pointer bg-paper border border-sand-dark/40 overflow-hidden rounded-lg transition-all duration-300 hover:shadow-[0_12px_32px_rgba(28,27,25,0.06)] hover:-translate-y-1"
              >
                {/* Cover Image aspect crop */}
                <div className="aspect-video w-full overflow-hidden bg-sand-dark relative">
                  <img 
                    src={post.coverImage} 
                    alt={post.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                  />
                  {/* YouTube Embedded marker overlay */}
                  {post.youtubeLink && (
                    <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-crimson text-white flex items-center justify-center shadow-md">
                      <Film size={14} />
                    </div>
                  )}

                  {/* Status Indicator for draft posts in admin mode */}
                  {post.status === 'Draft' && (
                    <div className="absolute top-3 left-3 bg-charcoal text-white text-[10px] tracking-wider uppercase px-2 py-0.5 rounded font-semibold font-mono">
                      Draf
                    </div>
                  )}
                </div>

                {/* Info and Titles */}
                <div className="p-6 flex flex-col justify-between flex-1">
                  <div>
                    <div className="flex items-center space-x-4 text-xs font-mono text-charcoal/40 mb-3">
                      <div className="flex items-center space-x-1">
                        <Calendar size={12} />
                        <span>{formatDateMalay(post.publishedAt)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Hourglass size={12} />
                        <span>{getReadTime(post.content)}</span>
                      </div>
                    </div>

                    <h2 className="font-sora text-xl font-bold tracking-tight text-charcoal group-hover:text-crimson transition-colors line-clamp-2">
                      {post.title}
                    </h2>

                    {/* Naive abstract parser by stripping HTML tags from body */}
                    <p className="text-xs font-light text-charcoal/60 mt-3 line-clamp-3 leading-relaxed">
                      {post.content.replace(/<[^>]*>/g, '').substring(0, 160)}...
                    </p>
                  </div>

                  <span className="text-xs font-sora font-medium text-crimson group-hover:underline underline-offset-4 mt-6 block">
                    Baca tulisan penuh &rarr;
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
