import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, User, FileText, Code, Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/db/supabase';
import { useNavigate } from 'react-router-dom';

interface SearchResult {
  type: 'user' | 'post' | 'api';
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  badgeColor?: string;
  href?: string;
}

const API_DOCS_SEARCH: SearchResult[] = [
  { type: 'api', id: 'get-profiles', title: 'GET /api/profiles/:id', subtitle: 'Fetch user profile by ID', badge: 'GET', badgeColor: 'bg-blue-500/20 text-blue-400' },
  { type: 'api', id: 'put-profiles', title: 'PUT /api/profiles/:id', subtitle: 'Update user profile', badge: 'PUT', badgeColor: 'bg-yellow-500/20 text-yellow-400' },
  { type: 'api', id: 'get-posts', title: 'GET /api/posts', subtitle: 'Fetch all approved posts', badge: 'GET', badgeColor: 'bg-blue-500/20 text-blue-400' },
  { type: 'api', id: 'post-posts', title: 'POST /api/posts', subtitle: 'Create a new post', badge: 'POST', badgeColor: 'bg-green-500/20 text-green-400' },
  { type: 'api', id: 'delete-posts', title: 'DELETE /api/posts/:id', subtitle: 'Delete a post by ID', badge: 'DELETE', badgeColor: 'bg-red-500/20 text-red-400' },
  { type: 'api', id: 'post-auth-login', title: 'POST /api/auth/login', subtitle: 'Sign in with username + password', badge: 'POST', badgeColor: 'bg-green-500/20 text-green-400' },
  { type: 'api', id: 'post-auth-register', title: 'POST /api/auth/register', subtitle: 'Register a new account', badge: 'POST', badgeColor: 'bg-green-500/20 text-green-400' },
  { type: 'api', id: 'post-storage', title: 'POST /api/storage/upload', subtitle: 'Upload media to storage bucket', badge: 'POST', badgeColor: 'bg-green-500/20 text-green-400' },
  { type: 'api', id: 'get-storage', title: 'GET /api/storage/:fileId', subtitle: 'Retrieve file URL from storage', badge: 'GET', badgeColor: 'bg-blue-500/20 text-blue-400' },
];

const RECENT_SEARCHES_KEY = 'omni_recent_searches';
const MAX_RECENT = 5;

export function OmniSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (stored) setRecentSearches(JSON.parse(stored));
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const saveRecent = (q: string) => {
    const updated = [q, ...recentSearches.filter(s => s !== q)].slice(0, MAX_RECENT);
    setRecentSearches(updated);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  };

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); return; }
    setLoading(true);
    try {
      const [usersRes, postsRes] = await Promise.all([
        supabase.from('profiles').select('id, username, role').ilike('username', `%${q}%`).limit(5),
        supabase.from('posts').select('id, title, content').eq('status', 'approved').ilike('title', `%${q}%`).limit(5),
      ]);

      const userResults: SearchResult[] = (usersRes.data || []).map(u => ({
        type: 'user', id: u.id, title: u.username,
        subtitle: u.role === 'admin' ? 'Overlord' : 'Member',
        badge: u.role === 'admin' ? 'Admin' : undefined,
        badgeColor: 'bg-primary/20 text-primary',
        href: `/user/${u.id}`,
      }));

      const postResults: SearchResult[] = (postsRes.data || []).map(p => ({
        type: 'post', id: p.id, title: p.title,
        subtitle: (p.content || '').slice(0, 60) + (p.content?.length > 60 ? '...' : ''),
        href: '/sunnight',
      }));

      const apiResults = API_DOCS_SEARCH.filter(
        a => a.title.toLowerCase().includes(q.toLowerCase()) || a.subtitle.toLowerCase().includes(q.toLowerCase())
      ).slice(0, 5);

      setResults([...userResults, ...postResults, ...apiResults]);
    } catch (_) {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInput = (val: string) => {
    setQuery(val);
    setActiveIndex(-1);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (val.trim()) {
      debounceRef.current = setTimeout(() => doSearch(val), 300);
    } else {
      setResults([]);
    }
  };

  const handleSelect = (result: SearchResult) => {
    saveRecent(query);
    setOpen(false);
    setQuery('');
    if (result.href) navigate(result.href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const items = results.length > 0 ? results : recentSearches.map(r => ({ type: 'recent' as const, id: r, title: r, subtitle: '' }));
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => Math.min(i + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex(i => Math.max(i - 1, -1)); }
    else if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); }
    else if (e.key === 'Enter' && activeIndex >= 0) {
      const item = items[activeIndex];
      if ('href' in item && item.href) handleSelect(item as SearchResult);
    }
  };

  const grouped = {
    users: results.filter(r => r.type === 'user'),
    posts: results.filter(r => r.type === 'post'),
    api: results.filter(r => r.type === 'api'),
  };

  const typeIcon = (type: string) => {
    if (type === 'user') return <User className="h-3.5 w-3.5 shrink-0 text-blue-400" />;
    if (type === 'post') return <FileText className="h-3.5 w-3.5 shrink-0 text-purple-400" />;
    return <Code className="h-3.5 w-3.5 shrink-0 text-cyan-400" />;
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          ref={inputRef}
          value={query}
          onChange={e => handleInput(e.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search users, posts, API docs…"
          className="pl-9 pr-9 h-9 text-sm bg-secondary/50 border-border focus:border-primary transition-colors"
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setResults([]); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute top-full mt-1 left-0 w-full z-50 rounded-lg border border-border bg-popover shadow-lg overflow-hidden">
          {/* Loading */}
          {loading && (
            <div className="px-3 py-2 text-xs text-muted-foreground animate-pulse">Searching…</div>
          )}

          {/* Results */}
          {!loading && results.length > 0 && (
            <div className="max-h-80 overflow-y-auto">
              {grouped.users.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border bg-muted/30">Users</div>
                  {grouped.users.map(r => (
                    <button key={r.id} onClick={() => handleSelect(r)} className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-accent/10 transition-colors">
                      {typeIcon(r.type)}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{r.title}</div>
                        <div className="text-xs text-muted-foreground truncate">{r.subtitle}</div>
                      </div>
                      {r.badge && <Badge className={`text-[10px] px-1.5 py-0 ${r.badgeColor}`}>{r.badge}</Badge>}
                    </button>
                  ))}
                </div>
              )}
              {grouped.posts.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border bg-muted/30">Posts</div>
                  {grouped.posts.map(r => (
                    <button key={r.id} onClick={() => handleSelect(r)} className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-accent/10 transition-colors">
                      {typeIcon(r.type)}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{r.title}</div>
                        <div className="text-xs text-muted-foreground truncate">{r.subtitle}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {grouped.api.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border bg-muted/30">API Docs</div>
                  {grouped.api.map(r => (
                    <button key={r.id} className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-accent/10 transition-colors">
                      {typeIcon(r.type)}
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-mono font-medium truncate">{r.title}</div>
                        <div className="text-xs text-muted-foreground truncate">{r.subtitle}</div>
                      </div>
                      {r.badge && <Badge className={`text-[10px] px-1.5 py-0 ${r.badgeColor}`}>{r.badge}</Badge>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Empty state */}
          {!loading && query.trim() && results.length === 0 && (
            <div className="px-3 py-4 text-center text-sm text-muted-foreground">
              No results found for <span className="font-medium text-foreground">"{query}"</span>
            </div>
          )}

          {/* Recent searches */}
          {!loading && !query.trim() && recentSearches.length > 0 && (
            <div>
              <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border bg-muted/30">Recent</div>
              {recentSearches.map(s => (
                <button key={s} onClick={() => { setQuery(s); handleInput(s); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-accent/10 transition-colors">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">{s}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
