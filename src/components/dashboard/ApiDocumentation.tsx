import { useState } from 'react';
import { ChevronDown, ChevronUp, BookOpen, Copy, Check } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Endpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  description: string;
  example: string;
}

const METHOD_COLORS: Record<string, string> = {
  GET: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  POST: 'bg-green-500/20 text-green-400 border-green-500/30',
  PUT: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  DELETE: 'bg-red-500/20 text-red-400 border-red-500/30',
};

const DOCS: Record<string, Endpoint[]> = {
  Profiles: [
    { method: 'GET', path: '/api/profiles/:id', description: 'Fetch user profile by ID', example: '{ "id": "abc123", "username": "vipul", "role": "admin" }' },
    { method: 'PUT', path: '/api/profiles/:id', description: 'Update user profile fields', example: '{ "bio": "New bio text", "avatar_url": "https://..." }' },
    { method: 'DELETE', path: '/api/profiles/:id', description: 'Delete a user profile (admin)', example: '{ "success": true }' },
  ],
  Posts: [
    { method: 'GET', path: '/api/posts', description: 'Fetch all approved posts', example: '[{ "id": "p1", "title": "Post title", "status": "approved" }]' },
    { method: 'POST', path: '/api/posts', description: 'Create a new post (pending)', example: '{ "id": "p2", "status": "pending" }' },
    { method: 'DELETE', path: '/api/posts/:id', description: 'Delete a post by ID', example: '{ "success": true }' },
  ],
  Auth: [
    { method: 'POST', path: '/api/auth/login', description: 'Sign in with username + password', example: '{ "access_token": "eyJh..." }' },
    { method: 'POST', path: '/api/auth/register', description: 'Register a new account', example: '{ "user": { "id": "u1" } }' },
    { method: 'POST', path: '/api/auth/logout', description: 'Sign out current session', example: '{ "success": true }' },
  ],
  Storage: [
    { method: 'POST', path: '/api/storage/upload', description: 'Upload media to storage bucket', example: '{ "publicUrl": "https://cdn.../file.jpg" }' },
    { method: 'GET', path: '/api/storage/:fileId', description: 'Retrieve file URL from storage', example: '{ "url": "https://cdn.../file.jpg" }' },
  ],
};

function EndpointRow({ ep }: { ep: Endpoint }) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(ep.path);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="border border-border rounded-md overflow-hidden mb-1.5">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center gap-2 px-2.5 py-2 hover:bg-muted/30 transition-colors text-left"
      >
        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 shrink-0 font-mono ${METHOD_COLORS[ep.method]}`}>
          {ep.method}
        </Badge>
        <span className="text-xs font-mono text-foreground flex-1 truncate">{ep.path}</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={e => { e.stopPropagation(); copy(); }}
          className="h-5 w-5 p-0 shrink-0"
        >
          {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
        </Button>
        {expanded ? <ChevronUp className="h-3 w-3 text-muted-foreground shrink-0" /> : <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />}
      </button>
      {expanded && (
        <div className="px-2.5 pb-2 border-t border-border bg-muted/20 space-y-1.5">
          <p className="text-[11px] text-muted-foreground mt-1.5">{ep.description}</p>
          <div className="rounded bg-muted/40 px-2 py-1.5">
            <p className="text-[10px] text-muted-foreground mb-0.5 font-semibold uppercase tracking-wide">Response example</p>
            <code className="text-[10px] font-mono text-foreground break-all">{ep.example}</code>
          </div>
        </div>
      )}
    </div>
  );
}

export function ApiDocumentation() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-card hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
          <span className="text-sm font-medium">API Docs</span>
        </div>
        {open ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
      </button>

      {open && (
        <div className="bg-card border-t border-border">
          <div className="px-3 py-2">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search endpoints…"
              className="w-full text-xs bg-muted/40 border border-border rounded px-2.5 py-1.5 outline-none focus:border-primary transition-colors placeholder:text-muted-foreground"
            />
          </div>
          <Tabs defaultValue="Profiles">
            <TabsList className="w-full grid grid-cols-4 h-7 mx-3 mb-1" style={{ width: 'calc(100% - 24px)' }}>
              {Object.keys(DOCS).map(tab => (
                <TabsTrigger key={tab} value={tab} className="text-[10px] h-6">{tab}</TabsTrigger>
              ))}
            </TabsList>
            {Object.entries(DOCS).map(([tab, endpoints]) => (
              <TabsContent key={tab} value={tab} className="px-3 pb-3 mt-0">
                {endpoints
                  .filter(ep => !search || ep.path.toLowerCase().includes(search.toLowerCase()) || ep.description.toLowerCase().includes(search.toLowerCase()))
                  .map(ep => <EndpointRow key={ep.path} ep={ep} />)
                }
              </TabsContent>
            ))}
          </Tabs>
        </div>
      )}
    </div>
  );
}
