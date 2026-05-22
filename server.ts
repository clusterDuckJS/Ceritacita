import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;
const DB_PATH = path.join(process.cwd(), "data", "db.json");

// Parse JSON and form-urlencoded requests
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// In-memory sessions
const activeSessions = new Set<string>();

// DB helpers
function readDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      // Ensure the directory exists
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
      return null;
    }
    const data = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading database", err);
    return null;
  }
}

function writeDB(data: any) {
  try {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing database", err);
  }
}

// Scraper logic
async function fetchYouTubePlaylist(playlistId: string): Promise<any[]> {
  try {
    const response = await fetch(`https://www.youtube.com/playlist?list=${playlistId}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      }
    });
    
    if (!response.ok) {
      throw new Error(`YouTube responded with status ${response.status}`);
    }
    
    const html = await response.text();
    
    // Extract ytInitialData
    const match = html.match(/ytInitialData\s*=\s*({.+?});/);
    if (!match) {
      console.warn("Could not find ytInitialData, trying backup scraping patterns");
      return parseBackupYouTubeHtml(html);
    }
    
    const dataJson = JSON.parse(match[1]);
    const videos: any[] = [];
    
    let items: any[] = [];
    try {
      const tabs = dataJson.contents?.twoColumnBrowseResultsRenderer?.tabs;
      if (tabs && tabs.length > 0) {
        const tabContent = tabs[0].tabRenderer?.content;
        let contents = tabContent?.sectionListRenderer?.contents;
        if (!contents && tabContent?.richGridRenderer) {
          // Alternative layout
          const gridItems = tabContent.richGridRenderer.contents || [];
          for (const item of gridItems) {
            const video = item.richItemRenderer?.content?.videoRenderer;
            if (video && video.videoId) {
              items.push({ playlistVideoRenderer: video });
            }
          }
        } else if (contents && contents.length > 0) {
          const itemSection = contents[0].itemSectionRenderer?.contents;
          if (itemSection && itemSection.length > 0) {
            items = itemSection[0].playlistVideoListRenderer?.contents || [];
          }
        }
      }
    } catch (e) {
      console.error("Scraper detailed drilling failed, trying backup matcher:", e);
    }
    
    if (items.length === 0) {
      return parseBackupYouTubeHtml(html);
    }
    
    for (const item of items) {
      const video = item.playlistVideoRenderer;
      if (video && video.videoId) {
        let title = "Video Sela";
        if (video.title?.runs && video.title.runs.length > 0) {
          title = video.title.runs[0].text;
        } else if (video.title?.simpleText) {
          title = video.title.simpleText;
        }
        
        let thumbnail = `https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg`;
        if (video.thumbnail?.thumbnails && video.thumbnail.thumbnails.length > 0) {
          const thumbs = video.thumbnail.thumbnails;
          thumbnail = thumbs[thumbs.length - 1].url;
        }
        
        videos.push({
          id: video.videoId,
          title: title,
          thumbnail: thumbnail,
          publishedAt: video.publishedTimeText?.simpleText || "Baru-baru ini"
        });
      }
    }
    
    return videos;
  } catch (error) {
    console.error("Scraper failed entirely, moving to backup:", error);
    return [];
  }
}

function parseBackupYouTubeHtml(html: string): any[] {
  const videos: any[] = [];
  try {
    const videoIdMatch = html.match(/"videoId":"([^"]+)"/g);
    if (!videoIdMatch) return [];
    
    // Extract video IDs
    const ids = Array.from(new Set(videoIdMatch.map(m => m.match(/"videoId":"([^"]+)"/)![1])));
    
    for (const id of ids.slice(0, 8)) {
      if (id === "WL" || id.length < 5) continue; // ignore lists/short tokens
      
      let title = "Karya Sela";
      // Try to find the title inside the script chunk in a naive way
      const simpleTitleRegex = new RegExp(`"videoId":"${id}".+?"title":\\s*{\\s*"runs"\\s*:\\s*\\[\\s*{\\s*"text"\\s*:\\s*"([^"]+)"`);
      const tMatch = html.match(simpleTitleRegex);
      if (tMatch && tMatch[1]) {
        title = tMatch[1];
      }
      
      videos.push({
        id: id,
        title: title,
        thumbnail: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
        publishedAt: "Sela"
      });
    }
  } catch (e) {
    console.error("Backup search failed:", e);
  }
  return videos;
}

// Authentication middleware
function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = req.headers.authorization?.split(" ")[1];
  if (token && activeSessions.has(token)) {
    next();
  } else {
    res.status(401).json({ error: "Sesi tidak sah. Sila log masuk semula." });
  }
}

// ================= API ROUTES =================

// Auth check
app.get("/api/me", (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (token && activeSessions.has(token)) {
    res.json({ authenticated: true });
  } else {
    res.json({ authenticated: false });
  }
});

// Admin login
app.post("/api/login", (req, res) => {
  const { password } = req.body;
  const db = readDB();
  
  if (!db) {
    res.status(500).json({ error: "Ralat sistem: Pangkalan data tidak ditemui." });
    return;
  }
  
  if (password === db.admin.password) {
    const sessionToken = Math.random().toString(36).substring(2) + Date.now().toString(36);
    activeSessions.add(sessionToken);
    res.json({ token: sessionToken, success: true });
  } else {
    res.status(401).json({ error: "Kata laluan salah. Sila cuba lagi." });
  }
});

// Update password
app.put("/api/admin/password", requireAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const db = readDB();
  
  if (db.admin.password !== currentPassword) {
    res.status(400).json({ error: "Kata laluan semasa tidak betul." });
    return;
  }
  
  db.admin.password = newPassword;
  db.admin.updatedAt = new Date().toISOString();
  writeDB(db);
  
  res.json({ success: true, message: "Kata laluan berjaya diganti!" });
});

// GET all posts
app.get("/api/posts", (req, res) => {
  const db = readDB();
  if (!db) {
    res.status(500).json({ error: "Pangkalan data kosong." });
    return;
  }
  
  const token = req.headers.authorization?.split(" ")[1];
  const isAdmin = token && activeSessions.has(token);
  
  // If not admin, only show Published posts
  let posts = db.posts || [];
  if (!isAdmin) {
    posts = posts.filter((p: any) => p.status === "Published");
  }
  
  // Sort latest first
  posts.sort((a: any, b: any) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  
  res.json(posts);
});

// GET single post
app.get("/api/posts/:slug", (req, res) => {
  const { slug } = req.params;
  const db = readDB();
  if (!db) {
    res.status(404).json({ error: "Artikel tidak dijumpai." });
    return;
  }
  
  const post = db.posts.find((p: any) => p.slug === slug);
  if (!post) {
    res.status(404).json({ error: "Artikel tidak dijumpai." });
    return;
  }
  
  const token = req.headers.authorization?.split(" ")[1];
  const isAdmin = token && activeSessions.has(token);
  
  // Check drafts
  if (post.status === "Draft" && !isAdmin) {
    res.status(403).json({ error: "Artikel ini sedang dalam draf." });
    return;
  }
  
  res.json(post);
});

// CREATE post
app.post("/api/posts", requireAdmin, (req, res) => {
  const newPost = req.body;
  const db = readDB();
  
  if (!newPost.slug || !newPost.title) {
    res.status(400).json({ error: "Tajuk dan slug diperlukan." });
    return;
  }
  
  // Prevent duplicate slugs
  if (db.posts.some((p: any) => p.slug === newPost.slug)) {
    res.status(400).json({ error: "Slug ini sudah digunakan oleh artikel lain." });
    return;
  }
  
  const postToAdd = {
    category: newPost.category || "Idea",
    title: newPost.title,
    slug: newPost.slug,
    coverImage: newPost.coverImage || "https://images.unsplash.com/photo-1507842217343-583bb7270b66?q=80&w=1200",
    youtubeLink: newPost.youtubeLink || "",
    content: newPost.content || "",
    status: newPost.status || "Draft",
    publishedAt: newPost.publishedAt || new Date().toISOString()
  };
  
  db.posts.push(postToAdd);
  writeDB(db);
  
  res.json({ success: true, post: postToAdd });
});

// UPDATE post
app.put("/api/posts/:slug", requireAdmin, (req, res) => {
  const { slug } = req.params;
  const updatedData = req.body;
  const db = readDB();
  
  const index = db.posts.findIndex((p: any) => p.slug === slug);
  if (index === -1) {
    res.status(404).json({ error: "Artikel tidak dijumpai." });
    return;
  }
  
  // If slug is changed, verify it doesn't collide
  if (updatedData.slug && updatedData.slug !== slug) {
    if (db.posts.some((p: any) => p.slug === updatedData.slug)) {
      res.status(400).json({ error: "Slug baharu ini sudah digunakan." });
      return;
    }
  }
  
  db.posts[index] = {
    ...db.posts[index],
    category: updatedData.category || db.posts[index].category,
    title: updatedData.title || db.posts[index].title,
    slug: updatedData.slug || db.posts[index].slug,
    coverImage: updatedData.coverImage !== undefined ? updatedData.coverImage : db.posts[index].coverImage,
    youtubeLink: updatedData.youtubeLink !== undefined ? updatedData.youtubeLink : db.posts[index].youtubeLink,
    content: updatedData.content !== undefined ? updatedData.content : db.posts[index].content,
    status: updatedData.status || db.posts[index].status,
    publishedAt: updatedData.publishedAt || db.posts[index].publishedAt
  };
  
  writeDB(db);
  res.json({ success: true, post: db.posts[index] });
});

// DELETE post
app.delete("/api/posts/:slug", requireAdmin, (req, res) => {
  const { slug } = req.params;
  const db = readDB();
  
  const index = db.posts.findIndex((p: any) => p.slug === slug);
  if (index === -1) {
    res.status(404).json({ error: "Artikel tidak dijumpai." });
    return;
  }
  
  db.posts.splice(index, 1);
  writeDB(db);
  
  res.json({ success: true, message: "Artikel berjaya dipadam." });
});

// GET Sela videos
app.get("/api/sela", async (req, res) => {
  const db = readDB();
  if (!db) {
    res.json([]);
    return;
  }
  
  const playlistId = db.selaConfig?.playlistId;
  if (!playlistId) {
    // If no playlist set, use fallback directly
    res.json(db.fallbackSelaVideos || []);
    return;
  }
  
  // Try to scrap videos from YouTube
  console.log(`Scraping YouTube playlist: ${playlistId}`);
  const scrapedVideos = await fetchYouTubePlaylist(playlistId);
  
  if (scrapedVideos && scrapedVideos.length > 0) {
    res.json(scrapedVideos);
  } else {
    // Fallback if scraping fails of is empty
    console.warn("Using fallback Sela videos due to scraping return empty/false.");
    res.json(db.fallbackSelaVideos || []);
  }
});

// PUT Sela config
app.put("/api/sela/config", requireAdmin, (req, res) => {
  const { playlistId } = req.body;
  const db = readDB();
  
  if (!playlistId) {
    res.status(400).json({ error: "Playlist ID diperlukan." });
    return;
  }
  
  db.selaConfig = { playlistId };
  writeDB(db);
  
  res.json({ success: true, playlistId });
});

// GET Sela config
app.get("/api/sela/config", (req, res) => {
  const db = readDB();
  if (!db || !db.selaConfig) {
    res.json({ playlistId: "" });
  } else {
    res.json({ playlistId: db.selaConfig.playlistId });
  }
});

// Base64 file upload proxy (saving images to local workspace)
app.post("/api/upload", requireAdmin, (req, res) => {
  const { fileName, base64Data } = req.body;
  if (!fileName || !base64Data) {
    res.status(400).json({ error: "Nama fail dan data asas diperlukan." });
    return;
  }
  
  try {
    const cleanBase64 = base64Data.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(cleanBase64, "base64");
    
    // Directory target is public/uploads
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    // Write out the file
    const uniqueName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    fs.writeFileSync(path.join(uploadsDir, uniqueName), buffer);
    
    // Return relative URL path
    const fileUrl = `/uploads/${uniqueName}`;
    res.json({ success: true, url: fileUrl });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "Gagal memproses fail muat naik." });
  }
});

// Serve uploads static assets
app.use("/uploads", express.static(path.join(process.cwd(), "public", "uploads")));

// ================= VITE OR PRODUCTION BUILD MIDDLEWARE =================

async function start() {
  const isProd = process.env.NODE_ENV === "production";
  
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    
    // Inject Vite middleware
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    
    // Serve static files from compiled React App
    app.use(express.static(distPath));
    
    // Catch-all route to serve index.html for react-history
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server started running on http://0.0.0.0:${PORT}`);
  });
}

start();
