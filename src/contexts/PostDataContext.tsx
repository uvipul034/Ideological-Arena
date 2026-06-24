import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { likesApi } from '@/db/api';

interface PostDataContextType {
  likedPosts: Record<string, boolean>;
  setLikedPosts: (posts: Record<string, boolean>) => void;
  toggleLike: (postId: string) => void;
  loadLikedPosts: (postIds: string[]) => Promise<void>;
}

const PostDataContext = createContext<PostDataContextType | undefined>(undefined);

export function PostDataProvider({ children }: { children: ReactNode }) {
  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({});

  const toggleLike = (postId: string) => {
    setLikedPosts(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));
  };

  const loadLikedPosts = async (postIds: string[]) => {
    try {
      const liked = await likesApi.arePostsLiked(postIds);
      setLikedPosts(prev => ({ ...prev, ...liked }));
    } catch (error) {
      console.error('Error loading liked posts:', error);
    }
  };

  return (
    <PostDataContext.Provider value={{ likedPosts, setLikedPosts, toggleLike, loadLikedPosts }}>
      {children}
    </PostDataContext.Provider>
  );
}

export function usePostData() {
  const context = useContext(PostDataContext);
  if (!context) {
    throw new Error('usePostData must be used within PostDataProvider');
  }
  return context;
}
