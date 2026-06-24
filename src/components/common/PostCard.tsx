import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { likesApi, commentsApi, reactionsApi, postsApi, profilesApi } from '@/db/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Heart, MessageCircle, Smile, CheckCircle, Send, FileText, Trash2, Play, Download } from 'lucide-react';
import ImageLightbox from './ImageLightbox';
import { getAvatarUrl } from '@/lib/defaultAvatars';
import { usePostData } from '@/contexts/PostDataContext';
import type { Post, PostMedia } from '@/types';

// ── MediaGrid: renders 1/2/3/4+ image layouts + video + docs ──────────────
interface MediaGridProps {
  media: PostMedia[];
  onImageClick: (src: string, alt: string) => void;
}

function DocIcon({ mimeType }: { mimeType: string }) {
  if (mimeType === 'application/pdf') return <FileText className="h-8 w-8 text-red-500 shrink-0" />;
  if (mimeType === 'text/plain') return <FileText className="h-8 w-8 text-muted-foreground shrink-0" />;
  return <FileText className="h-8 w-8 text-blue-500 shrink-0" />;
}

function VideoItem({ media }: { media: PostMedia }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative rounded-lg overflow-hidden border border-border bg-black w-full">
      {playing ? (
        <video src={media.media_url} controls autoPlay className="w-full max-h-72 object-contain" />
      ) : (
        <div
          className="relative cursor-pointer group"
          onClick={() => setPlaying(true)}
        >
          {media.thumbnail_url
            ? <img src={media.thumbnail_url} alt={media.file_name} className="w-full max-h-72 object-cover" />
            : <div className="w-full h-44 bg-black/80 flex items-center justify-center" />
          }
          <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
            <div className="h-12 w-12 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
              <Play className="h-5 w-5 text-black fill-black ml-0.5" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MediaGrid({ media, onImageClick }: MediaGridProps) {
  const images = media.filter(m => m.media_type === 'image');
  const videos = media.filter(m => m.media_type === 'video');
  const docs   = media.filter(m => m.media_type === 'document');

  const visibleImages = images.slice(0, 4);
  const overflow = images.length - 4;

  const gridClass =
    visibleImages.length === 1 ? 'grid-cols-1' :
    visibleImages.length === 2 ? 'grid-cols-2' :
    'grid-cols-2';

  return (
    <div className="mb-4 space-y-2">
      {/* Image grid */}
      {visibleImages.length > 0 && (
        <div className={`grid ${gridClass} gap-1.5`}>
          {visibleImages.map((m, idx) => (
            <div
              key={m.id}
              className={`relative overflow-hidden rounded-lg cursor-pointer group border border-border
                ${visibleImages.length === 3 && idx === 0 ? 'row-span-2' : ''}`}
              onClick={() => onImageClick(m.media_url, m.file_name)}
            >
              <img
                src={m.media_url}
                alt={m.file_name}
                loading="lazy"
                className={`w-full object-cover transition-opacity group-hover:opacity-90
                  ${visibleImages.length === 1 ? 'max-h-[480px]' : 'h-48 md:h-56'}`}
              />
              {/* Overflow badge on last visible */}
              {idx === 3 && overflow > 0 && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-lg">
                  <span className="text-white text-2xl font-bold">+{overflow}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Videos */}
      {videos.map(m => <VideoItem key={m.id} media={m} />)}

      {/* Documents */}
      {docs.map(m => (
        <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/40">
          <DocIcon mimeType={m.mime_type ?? ''} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{m.file_name}</p>
            <p className="text-xs text-muted-foreground">
              {m.file_size > 1024 * 1024
                ? `${(m.file_size / 1024 / 1024).toFixed(2)} MB`
                : `${Math.round(m.file_size / 1024)} KB`}
            </p>
          </div>
          <Button variant="outline" size="sm" className="shrink-0 gap-1.5"
            onClick={() => window.open(m.media_url, '_blank')}>
            <Download className="h-3.5 w-3.5" /> Download
          </Button>
        </div>
      ))}
    </div>
  );
}

interface PostCardProps {
  post: Post;
  showStatus?: boolean;
  onDelete?: () => void;
}

export default function PostCard({ post, showStatus = false, onDelete }: PostCardProps) {
  // Try to use context, but fallback to local state if not available
  let postDataContext;
  try {
    postDataContext = usePostData();
  } catch {
    postDataContext = null;
  }

  const [liked, setLiked] = useState(postDataContext?.likedPosts[post.id] ?? false);
  const [likeCount, setLikeCount] = useState((post as any).likes_count || 0);
  const [commentCount, setCommentCount] = useState((post as any).comments_count || 0);
  const [reactions, setReactions] = useState<any[]>([]);
  const [userReaction, setUserReaction] = useState<string | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const { toast } = useToast();

  const emojiOptions = [
    { emoji: '👍', label: 'Like' },
    { emoji: '❤️', label: 'Love' },
    { emoji: '🤗', label: 'Care' },
    { emoji: '😄', label: 'Haha' },
    { emoji: '😮', label: 'Wow' },
    { emoji: '😢', label: 'Sad' },
    { emoji: '😡', label: 'Angry' },
  ];

  // Sync with context if available
  useEffect(() => {
    if (postDataContext) {
      setLiked(postDataContext.likedPosts[post.id] ?? false);
    }
  }, [postDataContext?.likedPosts[post.id]]);

  useEffect(() => {
    loadCurrentUser();
  }, []);

  // Only load detailed data when user interacts
  useEffect(() => {
    if (showComments && !dataLoaded) {
      loadPostData();
    }
  }, [showComments]);

  const loadCurrentUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
        const profile = await profilesApi.getById(user.id);
        if (profile) {
          setCurrentUserRole(profile.role);
        }
        // Only check if user liked this post if not using context
        if (!postDataContext) {
          const isLiked = await likesApi.isPostLiked(post.id);
          setLiked(isLiked);
        }
      }
    } catch (error) {
      console.error('Error loading current user:', error);
    }
  };

  const loadPostData = async () => {
    if (dataLoaded) return;
    
    try {
      const [commentsData, reactionsData, userReactionData] = await Promise.all([
        commentsApi.getByPostId(post.id),
        reactionsApi.getByPostId(post.id),
        reactionsApi.getUserReaction(post.id)
      ]);

      setComments(commentsData);
      setReactions(reactionsData);
      setUserReaction(userReactionData);
      setDataLoaded(true);
    } catch (error: any) {
      console.error('Error loading post data:', error);
    }
  };

  const handleLike = async () => {
    try {
      const newLikedState = await likesApi.togglePostLike(post.id);
      setLiked(newLikedState);
      setLikeCount((prev: number) => newLikedState ? prev + 1 : prev - 1);
      
      // Update context if available
      if (postDataContext) {
        postDataContext.toggleLike(post.id);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleReaction = async (emoji: string) => {
    try {
      if (userReaction === emoji) {
        await reactionsApi.remove(post.id);
        setUserReaction(null);
        setReactions(prev => prev.filter(r => r.emoji !== emoji || r.user_id !== post.user_id));
      } else {
        if (userReaction) {
          await reactionsApi.remove(post.id);
        }
        await reactionsApi.add(post.id, emoji);
        setUserReaction(emoji);
        await loadPostData();
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    try {
      await commentsApi.create(post.id, newComment);
      setNewComment('');
      await loadPostData();
      toast({
        title: 'Success',
        description: 'Comment added'
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await commentsApi.delete(commentId);
      setComments(prev => prev.filter(c => c.id !== commentId));
      setCommentCount((n: number) => Math.max(0, n - 1));
      toast({ title: 'Comment deleted' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await postsApi.delete(post.id);
      toast({
        title: 'Success',
        description: 'Post deleted successfully'
      });
      if (onDelete) {
        onDelete();
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setDeleting(false);
    }
  };

  const canDelete = currentUserId && (currentUserId === post.user_id || currentUserRole === 'admin');

  const reactionCounts = reactions.reduce((acc, r) => {
    acc[r.emoji] = (acc[r.emoji] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="glass-card p-4 rounded-xl hover:shadow-glow-gold transition-all duration-300 feed-item-enter">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <h3 className="font-semibold text-lg">{post.title}</h3>
          <p className="text-sm text-muted-foreground">
            by{' '}
            <Link 
              to={`/user/${post.user_id}`}
              className="hover:text-primary transition-colors"
            >
              {post.profile?.username || 'Unknown User'}
            </Link>
            {' '}•{' '}
            {new Date(post.created_at).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {showStatus && (
            <Badge
              variant={
                post.status === 'approved'
                  ? 'default'
                  : post.status === 'pending'
                  ? 'secondary'
                  : 'destructive'
              }
            >
              {post.status === 'approved' && <CheckCircle className="h-3 w-3 mr-1" />}
              {post.status}
            </Badge>
          )}
          {canDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  disabled={deleting}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Post</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete this post? This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>
      
      <p className="text-foreground whitespace-pre-wrap mb-4">{post.content}</p>

      {/* Direct Media Display (from post.media_url) */}
      {post.media_url && post.media_type && post.media_type !== 'none' && (
        <div className="mb-4">
          {post.media_type === 'image' && (
            <img
              src={post.media_url}
              alt={post.title}
              className="w-full h-auto max-h-[500px] object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              loading="lazy"
              onClick={() => setLightboxImage({ src: post.media_url!, alt: post.title })}
            />
          )}
          {post.media_type === 'video' && (
            <video
              src={post.media_url}
              controls
              className="w-full h-auto max-h-[500px] rounded-lg"
              poster={post.thumbnail_url || undefined}
            >
              Your browser does not support the video tag.
            </video>
          )}
          {post.media_type === 'audio' && (
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm font-medium mb-2">{post.title}</p>
              <audio src={post.media_url} controls className="w-full">
                Your browser does not support the audio tag.
              </audio>
            </div>
          )}
        </div>
      )}

      {/* Media Display (from post.media array) */}
      {post.media && post.media.length > 0 && (
        <MediaGrid
          media={post.media}
          onImageClick={(src, alt) => setLightboxImage({ src, alt })}
        />
      )}

      <div className="flex items-center gap-4 mb-3">
        <Button
          variant={liked ? 'default' : 'outline'}
          size="sm"
          onClick={handleLike}
          className="gap-1"
        >
          <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
          {likeCount}
        </Button>

        <Dialog open={showComments} onOpenChange={setShowComments}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1">
              <MessageCircle className="h-4 w-4" />
              {commentCount}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Comments</DialogTitle>
              <DialogDescription>
                {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex gap-2">
                <Textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Write a comment..."
                  rows={3}
                />
                <Button onClick={handleAddComment} size="sm">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-3">
                {comments.map((comment) => (
                  <div key={comment.id} className="p-3 rounded-lg glass-subtle">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Link
                            to={`/user/${comment.user_id}`}
                            className="font-semibold text-sm hover:text-primary transition-colors"
                          >
                            {comment.profile?.username || 'Unknown User'}
                          </Link>
                          <span className="text-xs text-muted-foreground">
                            {new Date(comment.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm">{comment.content}</p>
                      </div>
                      {currentUserRole === 'admin' && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 shrink-0 text-muted-foreground hover:text-destructive">
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Comment</AlertDialogTitle>
                              <AlertDialogDescription>
                                Permanently remove this comment? This cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteComment(comment.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showReactions} onOpenChange={setShowReactions}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1">
              <Smile className="h-4 w-4" />
              {reactions.length}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reactions</DialogTitle>
              <DialogDescription>
                Add your reaction to this post
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex gap-3 flex-wrap justify-center">
                {emojiOptions.map(({ emoji, label }) => (
                  <button
                    key={emoji}
                    onClick={() => handleReaction(emoji)}
                    title={label}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-150 hover:scale-125 hover:-translate-y-1 focus:outline-none ${
                      userReaction === emoji
                        ? 'bg-primary/15 ring-2 ring-primary scale-110'
                        : 'hover:bg-muted'
                    }`}
                  >
                    <span className="text-3xl leading-none select-none">{emoji}</span>
                    <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
                  </button>
                ))}
              </div>
              {Object.keys(reactionCounts).length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm">Reaction Summary</h4>
                  <div className="flex gap-2 flex-wrap">
                    {Object.entries(reactionCounts).map(([emoji, count]) => (
                      <Badge key={emoji} variant="secondary" className="text-lg">
                        {emoji} {String(count)}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {Object.keys(reactionCounts).length > 0 && (
        <div className="flex gap-1 flex-wrap">
          {Object.entries(reactionCounts).slice(0, 3).map(([emoji, count]) => (
            <Badge key={emoji} variant="secondary" className="text-sm">
              {emoji} {String(count)}
            </Badge>
          ))}
          {Object.keys(reactionCounts).length > 3 && (
            <Badge variant="secondary" className="text-sm">
              +{Object.keys(reactionCounts).length - 3}
            </Badge>
          )}
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxImage && (
        <ImageLightbox
          src={lightboxImage.src}
          alt={lightboxImage.alt}
          open={!!lightboxImage}
          onClose={() => setLightboxImage(null)}
        />
      )}
    </div>
  );
}
