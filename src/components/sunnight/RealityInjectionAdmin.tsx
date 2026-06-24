import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Loader2, Plus, Pencil, Trash2, Radio, Eye, EyeOff, ImageIcon } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { GlobalUpdate } from './RealityInjectionFeed';

const CATEGORIES = ['World News', 'Tech', 'Universe', 'Alert', 'Arena Update'];

const EMPTY: Omit<GlobalUpdate, 'id' | 'created_at' | 'updated_at'> = {
  title: '',
  body_content: '',
  category: 'World News',
  cover_image: null,
  is_published: false,
};

export function RealityInjectionAdmin() {
  const [posts, setPosts] = useState<GlobalUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [editId, setEditId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('global_updates')
      .select('*')
      .order('created_at', { ascending: false });
    setPosts((data ?? []) as GlobalUpdate[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditId(null);
    setForm({ ...EMPTY });
    setDialogOpen(true);
  };

  const openEdit = (p: GlobalUpdate) => {
    setEditId(p.id);
    setForm({
      title: p.title,
      body_content: p.body_content,
      category: p.category,
      cover_image: p.cover_image,
      is_published: p.is_published,
    });
    setDialogOpen(true);
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop();
    const path = `reality-injection/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('global-updates-images').upload(path, file, { upsert: true });
    if (error) { toast.error('Image upload failed'); return; }
    const { data } = supabase.storage.from('global-updates-images').getPublicUrl(path);
    setForm(f => ({ ...f, cover_image: data.publicUrl }));
    toast.success('Cover image uploaded');
  };

  const save = async () => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      body_content: form.body_content,
      category: form.category,
      cover_image: form.cover_image || null,
      is_published: form.is_published,
    };
    const { error } = editId
      ? await supabase.from('global_updates').update(payload).eq('id', editId)
      : await supabase.from('global_updates').insert(payload);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(editId ? 'Post updated' : form.is_published ? 'Post published!' : 'Draft saved');
    setDialogOpen(false);
    load();
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setDeleting(deleteId);
    await supabase.from('global_updates').delete().eq('id', deleteId);
    setDeleting(null);
    setDeleteId(null);
    toast.success('Post deleted');
    load();
  };

  const togglePublish = async (p: GlobalUpdate) => {
    await supabase.from('global_updates').update({ is_published: !p.is_published }).eq('id', p.id);
    load();
  };

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-primary/40 bg-primary/8 dark:bg-primary/12">
        <div className="flex items-center gap-2.5">
          <Radio className="h-4 w-4 text-primary shrink-0" />
          <div>
            <h2 className="text-sm font-bold text-foreground">Reality Injection — Admin Control Panel</h2>
            <p className="text-xs text-muted-foreground">Create and manage official broadcasts</p>
          </div>
        </div>
        <Button size="sm" onClick={openCreate} className="gap-1.5 shrink-0">
          <Plus className="h-3.5 w-3.5" />
          New Post
        </Button>
      </div>

      {/* Post list */}
      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-12 text-sm text-muted-foreground border border-dashed border-border rounded-xl">
          No posts yet. Create the first broadcast.
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map(p => (
            <div key={p.id} className="flex items-start gap-3 p-3 rounded-xl border border-border bg-card hover:border-primary/25 transition-all duration-150">
              {p.cover_image && (
                <img src={p.cover_image} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0 border border-border" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">{p.category}</Badge>
                  {p.is_published
                    ? <Badge className="text-[10px] px-1.5 py-0 bg-green-500/15 text-green-700 border border-green-500/30">Published</Badge>
                    : <Badge className="text-[10px] px-1.5 py-0 bg-muted text-muted-foreground border border-border">Draft</Badge>
                  }
                  <span className="text-[10px] text-muted-foreground ml-auto">
                    {formatDistanceToNow(new Date(p.created_at), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-sm font-semibold text-foreground truncate">{p.title}</p>
                {p.body_content && (
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                    {p.body_content.replace(/<[^>]+>/g, ' ').trim()}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => togglePublish(p)}
                  title={p.is_published ? 'Unpublish' : 'Publish'}
                  className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                >
                  {p.is_published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
                <button
                  onClick={() => openEdit(p)}
                  className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-primary"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setDeleteId(p.id)}
                  disabled={deleting === p.id}
                  className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                >
                  {deleting === p.id
                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    : <Trash2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-primary" />
              {editId ? 'Edit Broadcast' : 'New Reality Injection Post'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {/* Title */}
            <div className="space-y-1.5">
              <Label htmlFor="ri-title" className="text-sm font-medium">Title <span className="text-destructive">*</span></Label>
              <Input
                id="ri-title"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="Enter broadcast title…"
                className="text-sm"
              />
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Category</Label>
              <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Cover image */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Cover Image</Label>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                  className="gap-1.5"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Upload Image
                </Button>
                {form.cover_image && (
                  <img src={form.cover_image} alt="cover" className="h-10 w-16 rounded object-cover border border-border" />
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageFile} />
              </div>
              {!form.cover_image && (
                <Input
                  value={form.cover_image ?? ''}
                  onChange={e => setForm(f => ({ ...f, cover_image: e.target.value || null }))}
                  placeholder="Or paste an image URL…"
                  className="text-sm"
                />
              )}
            </div>

            {/* Body */}
            <div className="space-y-1.5">
              <Label htmlFor="ri-body" className="text-sm font-medium">Body Content</Label>
              <Textarea
                id="ri-body"
                value={form.body_content}
                onChange={e => setForm(f => ({ ...f, body_content: e.target.value }))}
                placeholder="Write the broadcast content here… (HTML supported)"
                rows={8}
                className="text-sm font-mono resize-none"
              />
              <p className="text-xs text-muted-foreground">Basic HTML tags supported: &lt;b&gt;, &lt;i&gt;, &lt;a&gt;, &lt;ul&gt;, &lt;li&gt;</p>
            </div>

            {/* Publish toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
              <div>
                <Label className="text-sm font-medium">Publish immediately</Label>
                <p className="text-xs text-muted-foreground">Toggle off to save as a draft</p>
              </div>
              <Switch
                checked={form.is_published}
                onCheckedChange={v => setForm(f => ({ ...f, is_published: v }))}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving} className="gap-1.5">
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editId ? 'Save Changes' : form.is_published ? 'Publish' : 'Save Draft'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this broadcast?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the post from the Reality Injection feed. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
