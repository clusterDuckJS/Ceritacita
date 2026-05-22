import React, { useState, useEffect } from 'react';
import { Post, SelaVideo } from './types';
import MindMap from './components/MindMap';
import MobileHome from './components/MobileHome';
import ArticleList from './components/ArticleList';
import ArticleDetail from './components/ArticleDetail';
import SelaPage from './components/SelaPage';
import AdminDashboard from './components/AdminDashboard';
import { LogIn, Key, Sparkles, AlertCircle, ArrowLeft, RefreshCw, Feather } from 'lucide-react';

export default function App() {
  // Screen and layout states
  const [isMobile, setIsMobile] = useState(false);
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  // Content states
  const [posts, setPosts] = useState<Post[]>([]);
  const [selaVideos, setSelaVideos] = useState<SelaVideo[]>([]);
  const [playlistId, setPlaylistId] = useState('');
  
  // Loaders
  const [dataLoading, setDataLoading] = useState(true);
  const [selaLoading, setSelaLoading] = useState(false);

  // Auth states
  const [authToken, setAuthToken] = useState(localStorage.getItem('cc_admin_token') || '');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Listen to mobile resizing and window history updates
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Fetch posts and Sela configurations
  const fetchAllData = async () => {
    setDataLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }

      // Fetch posts
      const postsRes = await fetch('/api/posts', { headers });
      if (postsRes.ok) {
        const postsData = await postsRes.json();
        setPosts(postsData);
      }

      // Fetch playlist Id configuration
      const configRes = await fetch('/api/sela/config');
      if (configRes.ok) {
        const configData = await configRes.json();
        setPlaylistId(configData.playlistId || '');
      }

    } catch (err) {
      console.error("Error loading application state data:", err);
    } finally {
      setDataLoading(false);
    }
  };

  // Fetch playlist videos specifically
  const fetchPlaylistVideos = async () => {
    setSelaLoading(true);
    try {
      const selaRes = await fetch('/api/sela');
      if (selaRes.ok) {
        const selaData = await selaRes.json();
        setSelaVideos(selaData);
      }
    } catch (err) {
      console.error("Error fetching Sela playlist videos:", err);
    } finally {
      setSelaLoading(false);
    }
  };

  // Check backend session validation
  const checkAdminAuth = async () => {
    if (!authToken) {
      setIsAdminAuthenticated(false);
      return;
    }

    try {
      const res = await fetch('/api/me', {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setIsAdminAuthenticated(data.authenticated);
        if (!data.authenticated) {
          // Token is stale, clear it
          localStorage.removeItem('cc_admin_token');
          setAuthToken('');
        }
      }
    } catch (e) {
      setIsAdminAuthenticated(false);
    }
  };

  // Initialize data loader loop
  useEffect(() => {
    fetchAllData();
    fetchPlaylistVideos();
  }, [authToken]);

  // Auth checker on initialization
  useEffect(() => {
    checkAdminAuth();
  }, [authToken]);

  // Routing navigation helper
  const navigate = (path: string) => {
    window.history.pushState(null, '', path);
    setCurrentPath(path);
    // Smooth scroll page to topmost coordinate instantly
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Back to Homepage trigger
  const handleBackToHome = () => {
    navigate('/');
  };

  // Admin Login Action
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: loginPassword })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.setItem('cc_admin_token', data.token);
        setAuthToken(data.token);
        setIsAdminAuthenticated(true);
        setLoginPassword('');
        showAdminNotif("Log masuk pentadbir berjaya.");
      } else {
        setLoginError(data.error || "Akses ditolak.");
      }
    } catch (err) {
      setLoginError("Isu menyambung pentadbir ke pelayan.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // User Logout
  const handleAdminLogout = () => {
    localStorage.removeItem('cc_admin_token');
    setAuthToken('');
    setIsAdminAuthenticated(false);
    navigate('/');
  };

  const showAdminNotif = (text: string) => {
    console.log("cc_message_admin:", text);
  };

  // ================= ROUTING COORDINATES EVALUATIONS =================
  const isHome = currentPath === '/';
  const isIdeaList = currentPath === '/idea';
  const isRealitiList = currentPath === '/realiti';
  const isSela = currentPath === '/sela';
  const isAdmin = currentPath === '/admin';

  // Extract detail matchers e.g. /idea/mencari-keseimbangan
  const ideaDetailMatch = currentPath.match(/^\/idea\/([a-zA-Z0-9_-]+)$/);
  const realitiDetailMatch = currentPath.match(/^\/realiti\/([a-zA-Z0-9_-]+)$/);

  const activeDetailCategory = ideaDetailMatch ? 'Idea' : (realitiDetailMatch ? 'Realiti' : null);
  const activeDetailSlug = ideaDetailMatch ? ideaDetailMatch[1] : (realitiDetailMatch ? realitiDetailMatch[1] : null);

  // Parse active detail post object
  const activeDetailPost = activeDetailSlug 
    ? posts.find(p => p.slug === activeDetailSlug && p.category.toLowerCase() === activeDetailCategory?.toLowerCase()) 
    : null;

  // Global loading states while boot reading
  if (dataLoading && posts.length === 0) {
    return (
      <div className="w-full h-screen bg-sand flex flex-col items-center justify-center text-charcoal relative">
        <div className="absolute inset-0 paper-grid opacity-30 pointer-events-none" />
        <div className="flex flex-col items-center p-8 text-center relative z-10 select-none">
          <div className="w-10 h-10 rounded-full border-[2.5px] border-crimson/20 border-t-crimson animate-spin mb-6" />
          <h1 className="font-sora text-sm uppercase tracking-[0.4em] font-medium text-charcoal animate-pulse">
            CERITACITA ...
          </h1>
          <p className="text-[11px] uppercase tracking-widest text-[#9E9B95] mt-2 font-mono">
            Memuatkan jurnal pemaparan peribadi
          </p>
        </div>
      </div>
    );
  }

  // ================= VIEWPORT COMPONENT MOUNTS =================

  // Detail View Context Page
  if (activeDetailSlug) {
    if (!activeDetailPost) {
      return (
        <div className="w-full bg-sand min-h-screen text-charcoal flex flex-col items-center justify-center p-6 relative">
          <div className="absolute inset-0 paper-grid opacity-30 pointer-events-none" />
          <div className="bg-paper border border-sand-dark max-w-md w-full p-8 rounded-xl text-center shadow relative z-10">
            <AlertCircle size={32} className="text-crimson mx-auto mb-4" />
            <h2 className="font-sora text-lg font-bold">Artikel Tidak Dijumpai</h2>
            <p className="text-xs text-charcoal/50 mt-2 leading-relaxed">
              Draf penulisan ini mungkin belum diterbitkan secara awam atau alamat slug URL anda salah.
            </p>
            <button 
              onClick={() => navigate(`/${activeDetailCategory?.toLowerCase()}`)}
              className="mt-6 px-4 py-2 bg-charcoal text-white hover:bg-crimson rounded text-xs uppercase tracking-wider font-mono cursor-pointer transition"
            >
              Kembali Ke Senarai
            </button>
          </div>
        </div>
      );
    }
    
    return (
      <ArticleDetail 
        post={activeDetailPost} 
        onBackToList={() => navigate(`/${activeDetailCategory?.toLowerCase()}`)} 
      />
    );
  }

  // Lists View Context Page
  if (isIdeaList) {
    return (
      <ArticleList 
        category="Idea" 
        posts={posts} 
        onNavigate={navigate} 
        onBackToHome={handleBackToHome} 
      />
    );
  }

  if (isRealitiList) {
    return (
      <ArticleList 
        category="Realiti" 
        posts={posts} 
        onNavigate={navigate} 
        onBackToHome={handleBackToHome} 
      />
    );
  }

  // Sela Media Page
  if (isSela) {
    return (
      <SelaPage 
        videos={selaVideos} 
        playlistId={playlistId} 
        onBackToHome={handleBackToHome}
        isLoading={selaLoading}
        onRefresh={fetchPlaylistVideos}
      />
    );
  }

  // Admin tab workspace routing
  if (isAdmin) {
    if (!isAdminAuthenticated) {
      // Secure login card wrapper
      return (
        <div className="w-full min-h-screen bg-sand flex flex-col items-center justify-center px-6 py-12 relative text-charcoal">
          <div className="absolute inset-0 paper-grid opacity-30 pointer-events-none" />
          
          <button 
            onClick={handleBackToHome}
            className="absolute top-8 left-8 flex items-center space-x-2 text-xs uppercase tracking-widest text-[#9E9B95] hover:text-crimson transition duration-300 group cursor-pointer"
          >
            <ArrowLeft size={13} className="group-hover:-translate-x-1 transition-transform" />
            <span>Kembali</span>
          </button>

          <div className="bg-paper border border-sand-dark/65 max-w-md w-full p-8 rounded-xl shadow-[0_12px_40px_rgba(28,27,25,0.06)] relative z-10">
            {/* Minimal logo mark on gate */}
            <div className="flex flex-col items-center text-center mb-8">
              <div className="w-10 h-10 rounded-full bg-crimson/10 text-crimson mb-4 flex items-center justify-center font-serif font-extrabold italic text-xl select-none">
                ج
              </div>
              <h2 className="font-sora font-extrabold text-xl tracking-widest text-charcoal">PORTAL PENTADBIR</h2>
              <span className="text-[10px] uppercase font-mono tracking-widest text-charcoal/40 mt-1.5 block">Log masuk bilik kawalan utama</span>
            </div>

            {loginError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-crimson font-mono mb-6 flex items-center space-x-2 animate-bounce">
                <AlertCircle size={14} className="shrink-0" />
                <span>[ERROR]: {loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-5 text-sm">
              <div>
                <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-semibold mb-2">Kata Laluan Pentadbir</label>
                <div className="relative">
                  <Key size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal/30" />
                  <input 
                    type="password"
                    required
                    placeholder="Masukkan Kata Laluan..."
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson"
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-2.5 bg-crimson hover:bg-crimson-hover disabled:opacity-50 text-white text-xs font-mono tracking-widest uppercase font-semibold rounded shadow transition flex items-center justify-center space-x-2 cursor-pointer mt-2"
              >
                {isLoggingIn ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    <span>Mengesahkan...</span>
                  </>
                ) : (
                  <>
                    <LogIn size={13} />
                    <span>LOG MASUK</span>
                  </>
                )}
              </button>
            </form>

            <div className="text-center mt-8 text-[11px] text-charcoal/45 font-light leading-relaxed border-t border-sand-dark/25 pt-5">
              💡 Kata laluan lalai sistem adalah <b>ceritacita2026</b>.<br />Boleh diubah pada panel kawalan pentadbiran.
            </div>
          </div>
        </div>
      );
    }

    return (
      <AdminDashboard 
        posts={posts} 
        authToken={authToken} 
        playlistId={playlistId} 
        onLogout={handleAdminLogout} 
        onRefreshData={fetchAllData}
      />
    );
  }

  // Base navigation: Render Desktop Mindmap VS Expandable Mobile Panel
  return (
    <div className="w-full h-full min-h-screen bg-sand relative select-none">
      
      {/* Floating Invisible Quick Admin Gateway Trigger (just an elegant touch at bottom corner) */}
      <button 
        onClick={() => navigate('/admin')}
        className="fixed bottom-4 left-4 z-40 p-2 text-charcoal/15 hover:text-crimson/50 transition-colors text-xs font-mono cursor-pointer"
        title="Bilik Kawalan Pentadbir"
      >
        <span>cc_gate_key // 🔑</span>
      </button>

      {/* Conditional responsive rendering */}
      {isMobile ? (
        <MobileHome onNavigate={navigate} />
      ) : (
        <MindMap onNavigate={navigate} />
      )}
    </div>
  );
}
