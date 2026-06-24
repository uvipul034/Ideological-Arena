import { useState, useRef, useCallback } from 'react';
import { Image, Video, FileText, X, Upload, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

export interface UploadedMedia {
  media_type: 'image' | 'video' | 'document';
  media_url: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  thumbnail_url?: string;
}

interface MediaUploaderProps {
  userId: string;
  onMediaChange: (media: UploadedMedia[]) => void;
}

interface FilePreview {
  id: string;
  file: File;
  previewUrl: string;
  type: 'image' | 'video' | 'document';
  progress: number; // 0-100, -1 = done
  uploaded?: UploadedMedia;
}

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;
const MAX_DOC_SIZE = 10 * 1024 * 1024;
const MAX_TXT_SIZE = 2 * 1024 * 1024;
const MAX_IMAGES = 5;
const MAX_DOCS = 3;

function detectType(file: File): 'image' | 'video' | 'document' | null {
  if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'image';
  if (['video/mp4', 'video/webm'].includes(file.type)) return 'video';
  if ([
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
  ].includes(file.type)) return 'document';
  return null;
}

/** Compress image >1MB to WebP at 80% quality, max 1920×1080 */
async function compressImage(file: File): Promise<File> {
  if (file.size <= 1024 * 1024) return file;
  return new Promise(resolve => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > 1920 || height > 1080) {
        const ratio = Math.min(1920 / width, 1080 / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d')?.drawImage(img, 0, 0, width, height);
      canvas.toBlob(blob => {
        if (blob) {
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), { type: 'image/webp' }));
        } else {
          toast.warning('Image compression failed — uploading original');
          resolve(file);
        }
      }, 'image/webp', 0.8);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}

async function getVideoThumbnail(file: File): Promise<string | undefined> {
  return new Promise(resolve => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.src = URL.createObjectURL(file);
    video.onloadeddata = () => { video.currentTime = 0.5; };
    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 320; canvas.height = 180;
      canvas.getContext('2d')?.drawImage(video, 0, 0, 320, 180);
      canvas.toBlob(blob => {
        URL.revokeObjectURL(video.src);
        resolve(blob ? URL.createObjectURL(blob) : undefined);
      }, 'image/jpeg', 0.7);
    };
    video.onerror = () => { URL.revokeObjectURL(video.src); resolve(undefined); };
  });
}

/** Validate MIME via Edge Function magic-byte check */
async function validateMime(file: File): Promise<boolean> {
  try {
    const slice = file.slice(0, 16);
    const buf = await slice.arrayBuffer();
    const header = Array.from(new Uint8Array(buf));
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/validate-media-upload`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token ?? ''}`,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ header, declared_mime: file.type }),
      }
    );
    const json = await res.json();
    if (!json.valid) {
      toast.error(json.error ?? 'File validation failed');
      return false;
    }
    return true;
  } catch {
    // If edge function unreachable, allow upload (fail-open for UX)
    return true;
  }
}

export function MediaUploader({ userId, onMediaChange }: MediaUploaderProps) {
  const [previews, setPreviews] = useState<FilePreview[]>([]);
  const [dragging, setDragging] = useState(false);
  const imgRef = useRef<HTMLInputElement>(null);
  const vidRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const updateProgress = useCallback((id: string, progress: number) => {
    setPreviews(prev => prev.map(p => p.id === id ? { ...p, progress } : p));
  }, []);

  const uploadFile = useCallback(async (preview: FilePreview) => {
    let { file } = preview;
    const { type, id } = preview;

    // Compress images >1MB
    if (type === 'image') file = await compressImage(file);

    const ext = file.name.split('.').pop();
    const path = `${userId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

    // Upload with progress via XHR
    const publicUrl = await new Promise<string>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const url = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/posts-media/${path}`;

      supabase.auth.getSession().then(({ data: { session } }) => {
        xhr.open('POST', url);
        xhr.setRequestHeader('Authorization', `Bearer ${session?.access_token ?? ''}`);
        xhr.setRequestHeader('apikey', import.meta.env.VITE_SUPABASE_ANON_KEY);
        xhr.setRequestHeader('x-upsert', 'false');
        xhr.upload.onprogress = e => {
          if (e.lengthComputable) updateProgress(id, Math.round((e.loaded / e.total) * 95));
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            const { data: { publicUrl: pu } } = supabase.storage.from('posts-media').getPublicUrl(path);
            resolve(pu);
          } else {
            reject(new Error(`Upload failed: ${xhr.status}`));
          }
        };
        xhr.onerror = () => reject(new Error('Network error during upload'));
        xhr.send(file);
      });
    });

    updateProgress(id, 98);

    let thumbnail_url: string | undefined;
    if (type === 'video') {
      const thumbBlob = await getVideoThumbnail(file);
      if (thumbBlob?.startsWith('blob:')) {
        try {
          const blob = await fetch(thumbBlob).then(r => r.blob());
          const thumbPath = `${userId}/thumb_${Date.now()}.jpg`;
          const { data: tData } = await supabase.storage.from('posts-media').upload(thumbPath, blob, { contentType: 'image/jpeg' });
          if (tData) {
            const { data: { publicUrl: tUrl } } = supabase.storage.from('posts-media').getPublicUrl(tData.path);
            thumbnail_url = tUrl;
          }
        } catch { /* use undefined */ }
      }
    }

    const uploaded: UploadedMedia = {
      media_type: type,
      media_url: publicUrl,
      file_name: file.name,
      file_size: file.size,
      mime_type: file.type,
      thumbnail_url,
    };

    setPreviews(prev => {
      const updated = prev.map(p => p.id === id ? { ...p, progress: -1, uploaded } : p);
      onMediaChange(updated.filter(p => p.uploaded).map(p => p.uploaded!));
      return updated;
    });
  }, [userId, onMediaChange, updateProgress]);

  const addFiles = useCallback(async (files: FileList | File[] | null) => {
    if (!files) return;
    const arr = Array.from(files);

    setPreviews(current => {
      const currentImages = current.filter(p => p.type === 'image').length;
      const currentDocs = current.filter(p => p.type === 'document').length;
      const currentVideo = current.some(p => p.type === 'video');
      const newPreviews: FilePreview[] = [];

      for (const file of arr) {
        const type = detectType(file);
        if (!type) { toast.error(`Unsupported: ${file.name}`); continue; }

        // Size checks
        if (type === 'image' && file.size > MAX_IMAGE_SIZE) { toast.error(`${file.name}: max 5MB`); continue; }
        if (type === 'video' && file.size > MAX_VIDEO_SIZE) { toast.error(`${file.name}: max 50MB`); continue; }
        if (type === 'document' && file.type === 'text/plain' && file.size > MAX_TXT_SIZE) { toast.error(`${file.name}: TXT max 2MB`); continue; }
        if (type === 'document' && file.type !== 'text/plain' && file.size > MAX_DOC_SIZE) { toast.error(`${file.name}: doc max 10MB`); continue; }

        // Count checks
        if (type === 'image' && currentImages + newPreviews.filter(p => p.type === 'image').length >= MAX_IMAGES) { toast.error('Max 5 images per post'); break; }
        if (type === 'video' && (currentVideo || newPreviews.some(p => p.type === 'video'))) { toast.error('Only 1 video per post'); continue; }
        if (type === 'document' && currentDocs + newPreviews.filter(p => p.type === 'document').length >= MAX_DOCS) { toast.error('Max 3 documents per post'); continue; }

        const previewUrl = type !== 'document' ? URL.createObjectURL(file) : '';
        newPreviews.push({ id: `${Date.now()}-${Math.random()}`, file, previewUrl, type, progress: 0 });
      }

      if (newPreviews.length === 0) return current;

      // Start uploads (async, after state update)
      setTimeout(() => {
        newPreviews.forEach(p => {
          validateMime(p.file).then(valid => {
            if (!valid) {
              setPreviews(prev => prev.filter(x => x.id !== p.id));
              return;
            }
            uploadFile(p).catch(() => {
              toast.error(`Failed to upload ${p.file.name}`);
              setPreviews(prev => prev.filter(x => x.id !== p.id));
            });
          });
        });
      }, 0);

      return [...current, ...newPreviews];
    });
  }, [uploadFile]);

  const remove = useCallback((id: string) => {
    setPreviews(prev => {
      const p = prev.find(x => x.id === id);
      if (p?.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(p.previewUrl);
      if (p?.uploaded?.media_url) {
        const parts = p.uploaded.media_url.split('/storage/v1/object/public/posts-media/');
        if (parts[1]) supabase.storage.from('posts-media').remove([parts[1]]);
      }
      const updated = prev.filter(x => x.id !== id);
      onMediaChange(updated.filter(x => x.uploaded).map(x => x.uploaded!));
      return updated;
    });
  }, [onMediaChange]);

  // Drag-and-drop handlers
  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  return (
    <div className="space-y-3">
      {/* Drag-and-drop zone */}
      <div
        ref={dropRef}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`border-2 border-dashed rounded-xl p-4 transition-colors text-center cursor-pointer
          ${dragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/30'}`}
        onClick={() => imgRef.current?.click()}
      >
        <Upload className="h-5 w-5 mx-auto mb-1.5 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">Drag files here or <span className="text-primary font-medium">click to browse</span></p>
        <p className="text-[10px] text-muted-foreground/60 mt-0.5">Images · Videos · PDF/DOCX/TXT</p>
      </div>

      {/* Icon buttons */}
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1.5 flex-1"
          onClick={e => { e.stopPropagation(); imgRef.current?.click(); }}>
          <Image className="h-3.5 w-3.5 text-blue-500" /> Photo
        </Button>
        <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1.5 flex-1"
          onClick={e => { e.stopPropagation(); vidRef.current?.click(); }}>
          <Video className="h-3.5 w-3.5 text-purple-500" /> Video
        </Button>
        <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1.5 flex-1"
          onClick={e => { e.stopPropagation(); docRef.current?.click(); }}>
          <FileText className="h-3.5 w-3.5 text-green-600" /> Doc
        </Button>
      </div>

      <input ref={imgRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
        onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
      <input ref={vidRef} type="file" accept="video/mp4,video/webm" hidden
        onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
      <input ref={docRef} type="file"
        accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
        multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />

      {/* Previews */}
      {previews.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {previews.map(p => (
            <div key={p.id} className="relative group">
              {p.type === 'image' && (
                <div className="h-20 w-20 rounded-lg overflow-hidden border border-border bg-muted">
                  <img src={p.previewUrl} alt="" className="h-full w-full object-cover" />
                </div>
              )}
              {p.type === 'video' && (
                <div className="h-20 w-28 rounded-lg overflow-hidden border border-border bg-black relative flex items-center justify-center">
                  {p.previewUrl
                    ? <video src={p.previewUrl} className="h-full w-full object-cover" />
                    : <Video className="h-6 w-6 text-white/60" />}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Play className="h-5 w-5 text-white drop-shadow fill-white" />
                  </div>
                </div>
              )}
              {p.type === 'document' && (
                <div className="h-20 w-28 rounded-lg border border-border bg-muted/50 flex flex-col items-center justify-center gap-1 px-2">
                  <FileText className={`h-6 w-6 ${p.file.type === 'application/pdf' ? 'text-red-500' : p.file.type === 'text/plain' ? 'text-muted-foreground' : 'text-blue-500'}`} />
                  <p className="text-[10px] text-center text-muted-foreground truncate w-full">{p.file.name}</p>
                </div>
              )}

              {/* Progress bar */}
              {p.progress >= 0 && p.progress < 100 && (
                <div className="absolute inset-0 bg-black/50 rounded-lg flex flex-col items-center justify-center gap-1 px-2">
                  <Progress value={p.progress} className="h-1.5 w-full" />
                  <span className="text-[10px] text-white">{p.progress}%</span>
                </div>
              )}

              {/* Remove button (shown when not uploading) */}
              {p.progress === -1 && (
                <button type="button" onClick={() => remove(p.id)}
                  className="absolute -top-1.5 -right-1.5 h-5 w-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow">
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
