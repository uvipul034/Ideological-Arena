import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '@/db/supabase';
import { Badge } from '@/components/ui/badge';
import { Loader2, Radio, Globe, Cpu, Zap, Star, Play, FileText } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export interface MediaItem {
  media_type: 'image' | 'video' | 'document';
  media_url: string;
  file_name: string;
  file_size: number;
}

export interface GlobalUpdate {
  id: string;
  title: string;
  body_content: string;
  category: string;
  cover_image: string | null;
  media_items: MediaItem[];
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

const CATEGORY_CONFIG: Record<string, { icon: ReactNode; color: string }> = {
  'World News': { icon: <Globe className="h-3 w-3" />, color: 'bg-blue-500/15 text-blue-600 border-blue-500/30 dark:text-blue-400' },
  'Tech':       { icon: <Cpu  className="h-3 w-3" />, color: 'bg-violet-500/15 text-violet-600 border-violet-500/30 dark:text-violet-400' },
  'Universe':   { icon: <Star className="h-3 w-3" />, color: 'bg-purple-500/15 text-purple-700 border-purple-500/30 dark:text-purple-300' },
  'Alert':      { icon: <Zap  className="h-3 w-3" />, color: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-400' },
};
const defaultCat = { icon: <Radio className="h-3 w-3" />, color: 'bg-teal-500/15 text-teal-700 border-teal-500/30 dark:text-teal-400' };

function getCat(cat: string) { return CATEGORY_CONFIG[cat] ?? defaultCat; }

function snippet(html: string, max = 160) {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length > max ? text.slice(0, max) + '…' : text;
}

export function RealityInjectionFeed() {
  const [updates, setUpdates] = useState<GlobalUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('global_updates')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false });
      setUpdates((data ?? []) as GlobalUpdate[]);
      setLoading(false);
    };
    load();

    // Realtime — new posts appear instantly
    const channel = supabase
      .channel('reality-injection-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'global_updates' }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <section className="space-y-6">
      {/* Section Header — distinct official broadcast style */}
      <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-primary/30 bg-primary/5 dark:bg-primary/10">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/15 border border-primary/30 shrink-0">
          <Radio className="h-4 w-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            Reality Injection
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary text-primary-foreground">
              OFFICIAL
            </span>
          </h2>
          <p className="text-xs text-muted-foreground">Global news &amp; universe updates — official broadcasts only</p>
        </div>
      </div>

      {/* Feed */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      ) : updates.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-14 rounded-xl border border-dashed border-border bg-card/40">
          <Radio className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground">No broadcasts yet. Check back soon.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {updates.map(u => {
            const cat = getCat(u.category);
            return (
              <article
                key={u.id}
                className="group relative rounded-xl border border-border/70 bg-card hover:border-primary/30 transition-all duration-200 overflow-hidden"
                style={{ borderLeft: '3px solid hsl(var(--primary) / 0.6)' }}
              >
                {/* Cover image */}
                {u.cover_image && (
                  <div className="w-full aspect-[16/6] overflow-hidden">
                    <img
                      src={u.cover_image}
                      alt={u.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </div>
                )}

                <div className="px-5 py-4 space-y-2">
                  {/* Category + timestamp */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 border font-medium ${cat.color}`}>
                      {cat.icon}
                      {u.category}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground ml-auto shrink-0">
                      {formatDistanceToNow(new Date(u.created_at), { addSuffix: true })}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-semibold text-foreground leading-snug text-balance">
                    {u.title}
                  </h3>

                  {/* Snippet */}
                  {u.body_content && (
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3 text-pretty">
                      {snippet(u.body_content)}
                    </p>
                  )}

                  {/* Attached media */}
                  {u.media_items?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {u.media_items.map((m, i) => {
                        if (m.media_type === 'image') return (
                          <a key={i} href={m.media_url} target="_blank" rel="noopener noreferrer"
                            className="h-20 w-20 rounded-lg overflow-hidden border border-border shrink-0 block">
                            <img src={m.media_url} alt={m.file_name} className="h-full w-full object-cover" />
                          </a>
                        );
                        if (m.media_type === 'video') return (
                          <div key={i} className="relative h-24 w-36 rounded-lg overflow-hidden border border-border bg-black shrink-0">
                            <video src={m.media_url} className="h-full w-full object-cover opacity-80" />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <a href={m.media_url} target="_blank" rel="noopener noreferrer"
                                className="h-9 w-9 rounded-full bg-black/60 flex items-center justify-center hover:bg-black/80 transition-colors">
                                <Play className="h-4 w-4 text-white fill-white" />
                              </a>
                            </div>
                          </div>
                        );
                        return (
                          <a key={i} href={m.media_url} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-muted/40 hover:bg-muted/70 transition-colors text-xs text-foreground shrink-0">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <span className="truncate max-w-[120px]">{m.file_name}</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
