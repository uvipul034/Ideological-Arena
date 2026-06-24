import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Plus } from 'lucide-react';
import { MediaUploader, type UploadedMedia } from './MediaUploader';
import { postsApi, mediaApi } from '@/db/api';
import { toast } from 'sonner';

interface CreatePostProps {
  userId: string;
  /** If true the post is auto-approved (overlord / admin flows) */
  autoApprove?: boolean;
  onSuccess?: () => void;
}

export function CreatePost({ userId, autoApprove = false, onSuccess }: CreatePostProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [pendingMedia, setPendingMedia] = useState<UploadedMedia[]>([]);
  const [creating, setCreating] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() && !content.trim()) {
      toast.error('Post cannot be empty. Add text or media.');
      return;
    }
    if (!title.trim()) { toast.error('Please add a title'); return; }
    if (!content.trim()) { toast.error('Please add content'); return; }

    setCreating(true);
    try {
      const post = await postsApi.create(userId, title, content);
      if (post && pendingMedia.length > 0) {
        await Promise.all(
          pendingMedia.map(m =>
            mediaApi.addPostMedia(post.id, {
              media_type: m.media_type as any,
              media_url: m.media_url,
              file_name: m.file_name,
              file_size: m.file_size,
              mime_type: m.mime_type,
              thumbnail_url: m.thumbnail_url ?? null,
              duration: null,
            })
          )
        );
      }

      toast.success(autoApprove ? 'Post published!' : 'Post created! Waiting for admin approval.');
      setTitle('');
      setContent('');
      setPendingMedia([]);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err.message ?? 'Failed to create post');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="cp-title" className="text-sm font-normal">Title</Label>
        <Input
          id="cp-title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Enter post title"
          className="px-3"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cp-content" className="text-sm font-normal">Content</Label>
        <Textarea
          id="cp-content"
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="Write your post content..."
          rows={5}
          className="px-3 resize-none"
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-sm font-normal">Attachments</Label>
        <MediaUploader userId={userId} onMediaChange={setPendingMedia} />
      </div>
      <Button onClick={handleSubmit} disabled={creating} className="w-full">
        {creating ? (
          <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Publishing...</>
        ) : (
          <><Plus className="h-4 w-4 mr-2" /> Post</>
        )}
      </Button>
    </div>
  );
}
