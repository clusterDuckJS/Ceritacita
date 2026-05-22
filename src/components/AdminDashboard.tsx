import React, { useState, useEffect } from 'react';
import { Post, SelaVideo } from '../types';
import { 
  Plus, Eye, Edit2, Trash2, Save, FileText, Settings, Key, 
  HelpCircle, Image, Film, Sparkles, Check, Globe, File, ArrowLeft, LogOut, ChevronRight
} from 'lucide-react';

interface AdminDashboardProps {
  posts: Post[];
  authToken: string;
  playlistId: string;
  onLogout: () => void;
  onRefreshData: () => void;
}

// Curation list of high quality aesthetic images from unsplash for quick selection
const PRESET_COVERS = [
  { url: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?q=80&w=1200", label: "Library" },
  { url: "https://images.unsplash.com/photo-1455390582262-044cdead277a?q=80&w=1200", label: "Handwriting" },
  { url: "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?q=80&w=1200", label: "KL Rain" },
  { url: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?q=80&w=1200", label: "Candle Zen" },
  { url: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?q=80&w=1200", label: "Shadow" },
  { url: "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?q=80&w=1200", label: "Coffee" },
  { url: "https://images.unsplash.com/photo-1516979187457-637abb4f9353?q=80&w=1200", label: "Aesthetic Books" },
  { url: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?q=80&w=1200", label: "Rustic Workspace" }
];

export default function AdminDashboard({ posts, authToken, playlistId, onLogout, onRefreshData }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'posts' | 'new-post' | 'sela-config' | 'change-password' | 'docs'>('posts');
  
  // Post states
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  
  // Form states
  const [formData, setFormData] = useState({
    category: 'Idea' as 'Idea' | 'Realiti',
    title: '',
    slug: '',
    coverImage: PRESET_COVERS[0].url,
    youtubeLink: '',
    content: '',
    status: 'Draft' as 'Draft' | 'Published',
    publishedAt: new Date().toISOString().substring(0, 16) // datetime-local format
  });

  // Password change states
  const [pwdState, setPwdState] = useState({ current: '', new: '', confirm: '' });
  
  // Sela playlist state
  const [playlistInput, setPlaylistInput] = useState(playlistId);

  // Status/feedback messages
  const [notif, setNotif] = useState<{ type: 'ok' | 'err' | null, text: string }>({ type: null, text: '' });
  const [uploadLoading, setUploadLoading] = useState(false);

  // Sync inputs with playlistId prop
  useEffect(() => {
    setPlaylistInput(playlistId);
  }, [playlistId]);

  // Handle Notifications helper
  const showNotif = (text: string, type: 'ok' | 'err' = 'ok') => {
    setNotif({ type, text });
    setTimeout(() => setNotif({ type: null, text: '' }), 5000);
  };

  // Auto slug generator from title
  const handleTitleChange = (title: string, isEditing: boolean) => {
    const updated = { ...formData, title };
    if (!isEditing || !formData.slug) {
      // transform unicode or spaces to hyphens
      const autoSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '') // remove weird chars
        .replace(/\s+/g, '-') // convert spaces to hyphens
        .replace(/-+/g, '-'); // collapse multiple hyphens
      updated.slug = autoSlug;
    }
    setFormData(updated);
  };

  // Base64 File Uploader handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadLoading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const response = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
          },
          body: JSON.stringify({
            fileName: file.name,
            base64Data: reader.result as string
          })
        });

        const data = await response.json();
        if (response.ok && data.success) {
          setFormData(prev => ({ ...prev, coverImage: data.url }));
          showNotif("Fail imej berjaya dimuat naik secara langsung!");
        } else {
          showNotif(data.error || "Gagal memuat naik imej", "err");
        }
      } catch (err) {
        showNotif("Ralat semasa menyambung fail ke pelayan", "err");
      } finally {
        setUploadLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Rich Text Markup helper insertion
  const insertMarkupToken = (tokenType: 'h2' | 'h3' | 'b' | 'i' | 'ul' | 'ol' | 'link') => {
    const textarea = document.getElementById('richtext-editor') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end);

    let replacement = '';
    switch (tokenType) {
      case 'h2':
        replacement = `<h2>${selected || 'Tajuk Seksyen'}</h2>`;
        break;
      case 'h3':
        replacement = `<h3>Sub-tajuk Seksyen</h3>`;
        break;
      case 'b':
        replacement = `<strong>${selected || 'Teks Tebal'}</strong>`;
        break;
      case 'i':
        replacement = `<em>${selected || 'Teks Senget'}</em>`;
        break;
      case 'ul':
        replacement = `\n<ul>\n  <li>${selected || 'Senarai item 1'}</li>\n  <li>Senarai item 2</li>\n</ul>\n`;
        break;
      case 'ol':
        replacement = `\n<ol>\n  <li>${selected || 'Langkah satu'}</li>\n  <li>Langkah dua</li>\n</ol>\n`;
        break;
      case 'link':
        replacement = `<a href="https://alamat.com" target="_blank">${selected || 'Klik pautan'}</a>`;
        break;
    }

    const newContent = text.substring(0, start) + replacement + text.substring(end);
    setFormData(prev => ({ ...prev, content: newContent }));
    
    // Focus back on text field
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + replacement.length, start + replacement.length);
    }, 50);
  };

  // Core actions CRUD: Save or Edit Post
  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.slug) {
      showNotif("Tajuk dan Slug tidak boleh dibiarkan kosong.", "err");
      return;
    }

    const payload = {
      ...formData,
      publishedAt: new Date(formData.publishedAt).toISOString()
    };

    const isExist = !!editingPost;
    const url = isExist ? `/api/posts/${editingPost.slug}` : '/api/posts';
    const method = isExist ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (response.ok && data.success) {
        showNotif(isExist ? "Artikel berjaya dikemas kini!" : "Artikel baharu berjaya diterbitkan!");
        setEditingPost(null);
        // Clear form
        setFormData({
          category: 'Idea',
          title: '',
          slug: '',
          coverImage: PRESET_COVERS[0].url,
          youtubeLink: '',
          content: '',
          status: 'Draft',
          publishedAt: new Date().toISOString().substring(0, 16)
        });
        setActiveTab('posts');
        onRefreshData();
      } else {
        showNotif(data.error || "Isu menyimpan artikel", "err");
      }
    } catch (err) {
      showNotif("Gagal menyambung ke pelayan API", "err");
    }
  };

  // Triggers post editing state
  const handleStartEdit = (post: Post) => {
    setEditingPost(post);
    setFormData({
      category: post.category,
      title: post.title,
      slug: post.slug,
      coverImage: post.coverImage,
      youtubeLink: post.youtubeLink || '',
      content: post.content,
      status: post.status,
      publishedAt: new Date(post.publishedAt).toISOString().substring(0, 16)
    });
    setActiveTab('new-post');
  };

  // Action Delete Post
  const handleDeletePost = async (slug: string) => {
    if (!window.confirm("Adakah anda pasti mahu memadam artikel ini secara kekal?")) return;

    try {
      const response = await fetch(`/api/posts/${slug}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      const data = await response.json();
      if (response.ok && data.success) {
        showNotif("Artikel berjaya dipadam!");
        onRefreshData();
      } else {
        showNotif(data.error || "Gagal memadam artikel.", "err");
      }
    } catch (err) {
      showNotif("Ralat menyambung ke pelayan", "err");
    }
  };

  // Action Sela Playlist settings save
  const handleSavePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistInput) {
      showNotif("Playlist YouTube ID diperlukan.", "err");
      return;
    }

    try {
      const response = await fetch('/api/sela/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ playlistId: playlistInput })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        showNotif("ID Playlist Sela berjaya disimpan!");
        onRefreshData();
      } else {
        showNotif(data.error || "Isu menyimpan konfigurasi sela", "err");
      }
    } catch (err) {
      showNotif("Gagal melakukan aksi penyambungan ke pelayan", "err");
    }
  };

  // Action password transformation change
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdState.new !== pwdState.confirm) {
      showNotif("Kata laluan baharu tidak sepadan.", "err");
      return;
    }
    if (pwdState.new.length < 5) {
      showNotif("Kata laluan baharu mestilah sekurang-kurangnya 5 aksara.", "err");
      return;
    }

    try {
      const response = await fetch('/api/admin/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          currentPassword: pwdState.current,
          newPassword: pwdState.new
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        showNotif("Kata laluan pentadbir berjaya dikemaskini!");
        setPwdState({ current: '', new: '', confirm: '' });
      } else {
        showNotif(data.error || "Isu mengemas kini kata laluan.", "err");
      }
    } catch (err) {
      showNotif("Gagal menyambung aksi tukar kata laluan", "err");
    }
  };

  return (
    <div className="w-full bg-sand min-h-screen text-charcoal pb-32">
      <div className="absolute inset-0 paper-grid opacity-30 pointer-events-none" />

      {/* Admin Panel Header */}
      <div className="bg-charcoal text-paper relative z-10 py-5 border-b border-charcoal-light shadow-md">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-9 h-9 rounded bg-crimson flex items-center justify-center text-white text-sm font-semibold shadow">
              CP
            </div>
            <div>
              <h1 className="font-sora font-semibold text-lg hover:text-crimson transition-colors">Ceritacita Admin</h1>
              <span className="text-[10px] uppercase font-mono tracking-widest text-[#9E9B95]">Papan Kawalan Utama</span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <span className="text-xs text-[#9E9B95] font-mono select-none hidden sm:inline">AUTHENTICATED • ADMIN</span>
            <button 
              onClick={onLogout}
              className="px-4 py-2 bg-paper/10 border border-paper/10 hover:bg-crismlin hover:border-crimson hover:bg-crimson hover:text-white rounded text-xs tracking-wider transition duration-300 flex items-center space-x-1.5 cursor-pointer"
            >
              <LogOut size={13} />
              <span>Keluar Sesi</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Administrative Screen body Workspace */}
      <div className="max-w-6xl mx-auto px-6 mt-12 relative z-10">
        
        {/* Global Action Notifications Banner */}
        {notif.type && (
          <div className={`p-4 rounded-lg border mb-8 flex items-center justify-between text-xs font-mono transition-all animate-pulse ${
            notif.type === 'ok' ? 'bg-[#E3F2E4] border-[#C3E4C6] text-emerald-800' : 'bg-[#F2E5E3] border-[#E4C7C3] text-crimson'
          }`}>
            <span>[NOTIFIKASI]: {notif.text}</span>
            <button onClick={() => setNotif({ type: null, text: '' })} className="font-bold underline cursor-pointer">TUTUP</button>
          </div>
        )}

        {/* Outer Split layout: left navigations, right actions dashboards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* LEFT SIDE: PANEL NAVIGATION TABS */}
          <nav className="flex flex-col space-y-2.5 md:col-span-1">
            <button 
              onClick={() => { setActiveTab('posts'); setEditingPost(null); }}
              className={`w-full text-left px-5 py-3.5 rounded-lg border text-xs font-mono uppercase tracking-wider transition-all cursor-pointer flex items-center justify-between ${
                activeTab === 'posts' 
                  ? 'bg-charcoal border-charcoal text-paper font-semibold shadow' 
                  : 'bg-paper border-sand-dark text-charcoal hover:bg-paper/80'
              }`}
            >
              <div className="flex items-center space-x-2">
                <FileText size={13} />
                <span>Senarai Artikel</span>
              </div>
              <ChevronRight size={12} className={activeTab === 'posts' ? 'text-crimson' : 'opacity-30'} />
            </button>

            <button 
              onClick={() => {
                setActiveTab('new-post');
                setEditingPost(null);
                setFormData({
                  category: 'Idea',
                  title: '',
                  slug: '',
                  coverImage: PRESET_COVERS[0].url,
                  youtubeLink: '',
                  content: '',
                  status: 'Draft',
                  publishedAt: new Date().toISOString().substring(0, 16)
                });
              }}
              className={`w-full text-left px-5 py-3.5 rounded-lg border text-xs font-mono uppercase tracking-wider transition-all cursor-pointer flex items-center justify-between ${
                activeTab === 'new-post' 
                  ? 'bg-charcoal border-charcoal text-paper font-semibold shadow' 
                  : 'bg-paper border-sand-dark text-charcoal hover:bg-paper/80'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Plus size={13} />
                <span>{editingPost ? 'Edit Artikel' : 'Tulis Artikel'}</span>
              </div>
              <ChevronRight size={12} className={activeTab === 'new-post' ? 'text-crimson' : 'opacity-30'} />
            </button>

            <button 
              onClick={() => setActiveTab('sela-config')}
              className={`w-full text-left px-5 py-3.5 rounded-lg border text-xs font-mono uppercase tracking-wider transition-all cursor-pointer flex items-center justify-between ${
                activeTab === 'sela-config' 
                  ? 'bg-charcoal border-charcoal text-paper font-semibold shadow' 
                  : 'bg-paper border-sand-dark text-charcoal hover:bg-paper/80'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Settings size={13} />
                <span>Config Sela</span>
              </div>
              <ChevronRight size={12} className={activeTab === 'sela-config' ? 'text-crimson' : 'opacity-30'} />
            </button>

            <button 
              onClick={() => setActiveTab('change-password')}
              className={`w-full text-left px-5 py-3.5 rounded-lg border text-xs font-mono uppercase tracking-wider transition-all cursor-pointer flex items-center justify-between ${
                activeTab === 'change-password' 
                  ? 'bg-charcoal border-charcoal text-paper font-semibold shadow' 
                  : 'bg-paper border-sand-dark text-charcoal hover:bg-paper/80'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Key size={13} />
                <span>Ganti Laluan</span>
              </div>
              <ChevronRight size={12} className={activeTab === 'change-password' ? 'text-crimson' : 'opacity-30'} />
            </button>

            <button 
              onClick={() => setActiveTab('docs')}
              className={`w-full text-left px-5 py-3.5 rounded-lg border text-xs font-mono uppercase tracking-wider transition-all cursor-pointer flex items-center justify-between ${
                activeTab === 'docs' 
                  ? 'bg-charcoal border-charcoal text-paper font-semibold shadow' 
                  : 'bg-paper border-sand-dark text-charcoal hover:bg-paper/80'
              }`}
            >
              <div className="flex items-center space-x-2">
                <HelpCircle size={13} />
                <span>Dokumentasi</span>
              </div>
              <ChevronRight size={12} className={activeTab === 'docs' ? 'text-crimson' : 'opacity-30'} />
            </button>
          </nav>

          {/* RIGHT SIDE: VIEWPORT CONTEXT PANEL */}
          <div className="md:col-span-3 bg-paper border border-sand-dark/60 rounded-xl p-6 sm:p-8 shadow-sm">
            
            {/* TAB 1: LIST POSTS GRID */}
            {activeTab === 'posts' && (
              <div>
                <div className="flex items-center justify-between border-b border-sand-dark pb-5 mb-6">
                  <div>
                    <h2 className="font-sora text-xl font-bold">Semua Artikel Refleksi</h2>
                    <p className="text-xs text-charcoal/50 mt-1">Idea & Realiti yang tersimpan di dalam pangkalan data</p>
                  </div>
                  <span className="text-xs bg-crimson/10 text-crimson font-mono px-3 py-1 rounded font-semibold">{posts.length} Post</span>
                </div>

                {posts.length === 0 ? (
                  <div className="text-center py-16 border border-dashed border-sand-dark/60 rounded-lg">
                    <p className="text-xs italic text-charcoal/40 font-sora">Tiada tulisan dijumpai lagi. Klik tab 'Tulis Artikel' untuk memula karya pertama.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-sand-dark/35">
                    {posts.map((post) => (
                      <div key={post.slug} className="py-4 flex items-center justify-between gap-4 group">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2.5 mb-1.5">
                            <span className={`text-[9px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded ${
                              post.category === 'Idea' ? 'bg-sky-50 text-sky-700' : 'bg-amber-50 text-amber-700'
                            }`}>{post.category}</span>
                            <span className={`text-[9px] uppercase tracking-wider font-mono px-2 py-0.5 rounded ${
                              post.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-500'
                            }`}>{post.status === 'Published' ? 'Diterbit' : 'Draf'}</span>
                          </div>
                          
                          <h3 className="font-sora text-sm font-semibold truncate text-charcoal group-hover:text-crimson transition-colors">{post.title}</h3>
                          <p className="text-[10px] text-charcoal/40 font-mono tracking-tight mt-1">Slug: {post.slug} • Tarikh: {new Date(post.publishedAt).toLocaleDateString('ms-MY')}</p>
                        </div>

                        {/* Action buttons list */}
                        <div className="flex items-center space-x-2">
                          <button 
                            onClick={() => handleStartEdit(post)}
                            title="Edit Artikel"
                            className="p-2 bg-sand-light hover:bg-crimson/10 hover:text-crimson rounded text-charcoal/70 transition cursor-pointer"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button 
                            onClick={() => handleDeletePost(post.slug)}
                            title="Padam Artikel"
                            className="p-2 bg-sand-light hover:bg-red-50 hover:text-red-700 rounded text-charcoal/70 transition cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: POST CREATION & FORM HANDLERS */}
            {activeTab === 'new-post' && (
              <div>
                <div className="flex items-center justify-between border-b border-sand-dark pb-5 mb-6">
                  <div>
                    <h2 className="font-sora text-xl font-bold">{editingPost ? 'Sunting Artikel' : 'Tulis Karya Refleksi'}</h2>
                    <p className="text-xs text-charcoal/50 mt-1">Rangka dan terbitkan entri refleksi</p>
                  </div>
                  {editingPost && (
                    <button 
                      onClick={() => { setEditingPost(null); setActiveTab('posts'); }}
                      className="text-xs text-crimson flex items-center space-x-1 font-mono uppercase cursor-pointer"
                    >
                      <ArrowLeft size={12} />
                      <span>Batal Edit</span>
                    </button>
                  )}
                </div>

                <form onSubmit={handleSavePost} className="space-y-6 text-sm">
                  {/* Category Selection Dropdown */}
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5">Kategori / Bahagian</label>
                    <select 
                      value={formData.category}
                      onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value as 'Idea' | 'Realiti' }))}
                      className="w-full px-3 py-2 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson text-xs font-mono font-semibold"
                    >
                      <option value="Idea">IDEA (Bahagian A1)</option>
                      <option value="Realiti">REALITI (Bahagian A2)</option>
                    </select>
                  </div>

                  {/* Title of Post */}
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5">Tajuk Artikel</label>
                    <input 
                      type="text"
                      required
                      placeholder="Masukkan tajuk artikel yang melambangkan rasa..."
                      value={formData.title}
                      onChange={(e) => handleTitleChange(e.target.value, !!editingPost)}
                      className="w-full px-4 py-2 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson"
                    />
                  </div>

                  {/* Slug Identifier */}
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5">Slug Artikel (Beralamat URL)</label>
                    <input 
                      type="text"
                      required
                      placeholder="contoh: tajuk-artikel-saya"
                      value={formData.slug}
                      onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}
                      className="w-full px-4 py-2 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson font-mono text-xs"
                    />
                  </div>

                  {/* Cover Image Upload vs curations preset */}
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5">Hiasan Imej Sampul (Cover Image)</label>
                    
                    {/* Prest selection thumbnails */}
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 mb-3">
                      {PRESET_COVERS.map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, coverImage: preset.url }))}
                          className={`relative aspect-video rounded overflow-hidden border cursor-pointer ${
                            formData.coverImage === preset.url ? 'border-crimson border-2 ring-1 ring-crimson/50' : 'border-sand-dark hover:border-charcoal'
                          }`}
                        >
                          <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 items-center">
                      <input 
                        type="text"
                        placeholder="Masukkan pautan URL imej luaran..."
                        value={formData.coverImage}
                        onChange={(e) => setFormData(prev => ({ ...prev, coverImage: e.target.value }))}
                        className="flex-1 w-full px-4 py-2 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson font-mono text-xs"
                      />
                      
                      {/* Local Upload file picker */}
                      <div className="relative shrink-0 w-full sm:w-auto">
                        <input 
                          type="file" 
                          id="file-upload" 
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden" 
                        />
                        <label 
                          htmlFor="file-upload"
                          className="w-full sm:w-auto px-4 py-2 bg-charcoal text-white hover:bg-crimson rounded text-xs tracking-wider transition font-mono flex items-center justify-center space-x-1.5 cursor-pointer"
                        >
                          <Image size={13} />
                          <span>{uploadLoading ? 'Memproses...' : 'Muat Naik'}</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Optional Youtube Link embed marker */}
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5">Pautan Video YouTube (Pilihan)</label>
                    <input 
                      type="url"
                      placeholder="Masukkan YouTube Watch URL jika ada (contoh: https://www.youtube.com/watch?v=dQw4w9WgXcQ)"
                      value={formData.youtubeLink}
                      onChange={(e) => setFormData(prev => ({ ...prev, youtubeLink: e.target.value }))}
                      className="w-full px-4 py-2 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson font-mono text-xs"
                    />
                  </div>

                  {/* WYSIWYG Tag-Assisted Editor Wrapper (#6 requirement) */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium">Kandungan / Isi Artikel (Kod HTML)</label>
                      
                      {/* Assist buttons formatting toolbar */}
                      <div className="flex items-center space-x-1 overflow-x-auto p-1 bg-sand-light rounded">
                        <button type="button" onClick={() => insertMarkupToken('h2')} className="px-2 py-1 hover:bg-paper rounded text-[10px] font-mono font-bold transition">H1</button>
                        <button type="button" onClick={() => insertMarkupToken('h3')} className="px-2 py-1 hover:bg-paper rounded text-[10px] font-mono font-bold transition">H2</button>
                        <button type="button" onClick={() => insertMarkupToken('b')} className="px-2 py-1 hover:bg-paper rounded text-[10px] font-mono font-bold transition">TEBAL</button>
                        <button type="button" onClick={() => insertMarkupToken('i')} className="px-2 py-1 hover:bg-paper rounded text-[10px] font-mono font-bold transition">SENGET</button>
                        <button type="button" onClick={() => insertMarkupToken('ul')} className="px-2 py-1 hover:bg-paper rounded text-[10px] font-mono font-bold transition">UL</button>
                        <button type="button" onClick={() => insertMarkupToken('ol')} className="px-2 py-1 hover:bg-paper rounded text-[10px] font-mono font-bold transition">OL</button>
                        <button type="button" onClick={() => insertMarkupToken('link')} className="px-2 py-1 hover:bg-paper rounded text-[10px] font-mono font-bold transition">LINK</button>
                      </div>
                    </div>

                    <textarea 
                      id="richtext-editor"
                      required
                      rows={14}
                      value={formData.content}
                      onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                      placeholder="Tulis refleksi pemikiran anda di sini. Boleh gabungkan perenggan, senarai, atau tajuk berformat HTML..."
                      className="w-full px-4 py-3 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson font-mono text-xs leading-relaxed"
                    />

                    {/* Previews panel */}
                    <div className="mt-4 p-5 bg-[#FAF9F6] border border-sand-dark/40 rounded-lg">
                      <span className="text-[10px] font-mono font-bold text-crimson uppercase block border-b border-sand-dark/20 pb-2 mb-3">Previu Artikel Semasa:</span>
                      <div className="editor-preview font-inter text-charcoal text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: formData.content || '<i>Kandungan masih kosong. Mula menaip untuk melihat previu penulisan anda.</i>' }} />
                    </div>
                  </div>

                  {/* Horizontal row configuration */}
                  <div className="grid sm:grid-cols-2 gap-4 border-t border-sand-dark/30 pt-6">
                    {/* Status draft/publish */}
                    <div>
                      <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5">Status Penerbitan</label>
                      <select 
                        value={formData.status}
                        onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as 'Draft' | 'Published' }))}
                        className="w-full px-3 py-2 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson text-xs font-mono font-semibold"
                      >
                        <option value="Draft">Draft (Simpan Sementara)</option>
                        <option value="Published">Published (Siarkan Terbuka)</option>
                      </select>
                    </div>

                    {/* Published Date edit timestamp */}
                    <div>
                      <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5">Tarikh Siaran (Publish Date)</label>
                      <input 
                        type="datetime-local"
                        required
                        value={formData.publishedAt}
                        onChange={(e) => setFormData(prev => ({ ...prev, publishedAt: e.target.value }))}
                        className="w-full px-3 py-1.8 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson text-xs font-mono"
                      />
                    </div>
                  </div>

                  {/* Form Submission button layout */}
                  <div className="border-t border-sand-dark/30 pt-6 flex justify-end">
                    <button 
                      type="submit"
                      className="px-6 py-3 bg-crimson hover:bg-crimson-hover text-white text-xs tracking-wider uppercase font-mono font-semibold rounded shadow transition flex items-center space-x-2 cursor-pointer"
                    >
                      <Save size={14} />
                      <span>{editingPost ? 'Simpan Kapsul Hasil Suntingan' : 'Daftar dan Siarkan Karya'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 3: CONFIG SELA PLAYLISTS */}
            {activeTab === 'sela-config' && (
              <div>
                <div className="border-b border-sand-dark pb-5 mb-6">
                  <h2 className="font-sora text-xl font-bold font-sora">Setting Playlist Sela</h2>
                  <p className="text-xs text-charcoal/50 mt-1">Sesuaikan Playlist ID YouTube yang dibaca secara automatik pada halaman Sela</p>
                </div>

                <form onSubmit={handleSavePlaylist} className="space-y-6">
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5">YouTube Playlist ID</label>
                    <input 
                      type="text"
                      required
                      placeholder="Masukkan ID unik senarai main (contoh: PL6NdkXsSg56m8WlR8Iu_lT8w7H-MvE7-G)"
                      value={playlistInput}
                      onChange={(e) => setPlaylistInput(e.target.value)}
                      className="w-full px-4 py-2 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson font-mono text-xs"
                    />
                    <span className="text-[10px] text-charcoal/40 font-light mt-1.5 block leading-normal">
                      ID playlist YouTube boleh ditemui dalam parameter URL senarai main YouTube (selepas tanda <code>?list=</code>). Contohnya: <code>PL6NdkXs...</code>
                    </span>
                  </div>

                  <div className="border-t border-sand-dark/30 pt-6 flex justify-end">
                    <button 
                      type="submit"
                      className="px-6 py-2.5 bg-crimson hover:bg-crimson-hover text-white text-xs tracking-wider uppercase font-mono font-semibold rounded shadow transition flex items-center space-x-1.5 cursor-pointer"
                    >
                      <Check size={14} />
                      <span>Simpan ID Playlist</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 4: PASSWORD MANAGEMENT */}
            {activeTab === 'change-password' && (
              <div>
                <div className="border-b border-sand-dark pb-5 mb-6">
                  <h2 className="font-sora text-xl font-bold font-sora">Ganti Kata Laluan Pentadbir</h2>
                  <p className="text-xs text-charcoal/50 mt-1">Lindungi integriti portal dengan menukar kata laluan akses papan kawalan</p>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-6">
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5">Kata Laluan Semasa</label>
                    <input 
                      type="password"
                      required
                      placeholder="••••••••"
                      value={pwdState.current}
                      onChange={(e) => setPwdState(prev => ({ ...prev, current: e.target.value }))}
                      className="w-full px-4 py-2 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5">Kata Laluan Baharu</label>
                    <input 
                      type="password"
                      required
                      placeholder="•••••••• (Min 5 aksara)"
                      value={pwdState.new}
                      onChange={(e) => setPwdState(prev => ({ ...prev, new: e.target.value }))}
                      className="w-full px-4 py-2 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-widest text-charcoal/50 font-mono font-medium mb-1.5 font-mono">Sahkan Kata Laluan Baharu</label>
                    <input 
                      type="password"
                      required
                      placeholder="••••••••"
                      value={pwdState.confirm}
                      onChange={(e) => setPwdState(prev => ({ ...prev, confirm: e.target.value }))}
                      className="w-full px-4 py-2 bg-paper border border-sand-dark/55 rounded-md focus:outline-none focus:border-crimson"
                    />
                  </div>

                  <div className="border-t border-sand-dark/30 pt-6 flex justify-end">
                    <button 
                      type="submit"
                      className="px-6 py-2.5 bg-crimson hover:bg-crimson-hover text-white text-xs tracking-wider uppercase font-mono font-semibold rounded shadow transition flex items-center space-x-1.5 cursor-pointer"
                    >
                      <Check size={14} />
                      <span>Kemaskini Kata Laluan</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 5: SHORT SYSTEM MANUAL / DOCUMENTATION (#12 REQUIREMENT) */}
            {activeTab === 'docs' && (
              <div>
                <div className="border-b border-sand-dark pb-5 mb-6">
                  <h2 className="font-sora text-xl font-bold font-sora">Panduan & Manual Pentadbir</h2>
                  <p className="text-xs text-[#9E9B95] mt-1 font-mono">Bagaimanakah sistem Ceritacita berfungsi di sebalik tabir?</p>
                </div>

                <div className="space-y-6 text-sm leading-relaxed text-charcoal/80 font-inter">
                  <section>
                    <h3 className="font-sora font-semibold text-charcoal text-base mb-2">1. Menambah Artikel Baharu</h3>
                    <p className="mb-2">Pergi ke bahagian <b>Tulis Artikel</b>. Isi semua maklumat yang wajib:</p>
                    <ul className="list-disc pl-5 space-y-1 mb-2">
                      <li>Sila pilih <b>Kategori</b> (Idea untuk pendedahan minda/konsep, Realiti untuk penceritaan situasi seadanya).</li>
                      <li>Masukkan <b>Tajuk Utama</b>. Semasa anda menaip tajuk, slug URL akan dijana secara automatik secara dinamik. Anda boleh mengubah slug ini secara manual jika mahu.</li>
                      <li>Pilih satu daripada imej yang dicadangkan dalam grid hiasan, masukkan URL imej luaran anda sendiri, atau muat naik secara langsung menggunakan butang muat naik.</li>
                      <li>Gunakan butang pemformatan (H1, H2, Bold, dsb.) di atas kotak penulisan untuk membantu anda memperkayakan susunan visual teks tanpa perlu menulis kod manual.</li>
                    </ul>
                  </section>

                  <section className="border-t border-sand-dark/20 pt-5">
                    <h3 className="font-sora font-semibold text-charcoal text-base mb-2">2. Urus Playlist Sela</h3>
                    <p className="mb-2">Bahagian Sela memaparkan senarai video YouTube yang dibaca terus daripada YouTube tanpa API key rasmi. Untuk mengemaskininya:</p>
                    <ol className="list-decimal pl-5 space-y-2 mb-2">
                      <li>Buka YouTube di pelayar anda, pastikan senarai main anda disetkan kepada mod <b>Public (Awam)</b> atau <b>Unlisted (Tidak tersenarai)</b>.</li>
                      <li>Salin URL penuh atau salin sahaja ID unik senarai main tersebut. Contoh ID playlist YouTube: <code>PL6NdkXsSg56m8WlR8Iu_lT8w7H-MvE7-G</code> (parameter selepas <code>?list=</code>).</li>
                      <li>Tampal ID ini di dalam tab <b>Config Sela</b> di kursor atas lalu klik <b>Simpan ID Playlist</b>.</li>
                      <li>Sistem sela akan mengikis halaman senarai main secara dinamik dan memaparkan fail mini video di bahagian sela terus sedia untuk ditonton tanpa batasan!</li>
                    </ol>
                  </section>

                  <section className="border-t border-sand-dark/20 pt-5">
                    <h3 className="font-sora font-semibold text-charcoal text-base mb-2">3. Penyelenggaraan Ringkas</h3>
                    <p>Sistem ini ditulis pada struktur pelayan mini Express dan menyimpan keseluruhan artikel anda di dalam satu fail bertindak sebagai tin pangkalan data iaitu <code>/data/db.json</code>. Tidak memerlukan sebarang pening kepala perbelanjaan awan Firestore mahupun MySQL bulanan!</p>
                  </section>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}
