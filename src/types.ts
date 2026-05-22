export interface Post {
  category: 'Idea' | 'Realiti';
  title: string;
  slug: string;
  coverImage: string;
  youtubeLink?: string;
  content: string; // HTML body Content
  status: 'Draft' | 'Published';
  publishedAt: string; // ISO date string or editable date
}

export interface SelaVideo {
  id: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
}

export interface Database {
  admin: {
    password: string;
    updatedAt: string;
  };
  selaConfig: {
    playlistId: string;
  };
  posts: Post[];
  fallbackSelaVideos: SelaVideo[];
}
