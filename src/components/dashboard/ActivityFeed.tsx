import { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Radio, User, Settings, Shield, Dot } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/db/supabase';
interface FeedEntry {
  id: string;
  user_id: string;
  action_type: string;
  description: string | null;
  created_at: string;
  profile?: { username: string; role: string };
}

function typeIcon(action: string) {
  if (action.includes('admin') || action.includes('approve') || action.includes('reject')) {
    return <Shield className="h-3 w-3 text-red-400 shrink-0" />;
  }
  if (action.includes('register') || action.includes('profile') || action.includes('login')) {
    return <User className="h-3 w-3 text-blue-400 shrink-0" />;
  }
  return <Dot className="h-3 w-3 text-muted-foreground shrink-0" />;
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function ActivityFeed() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<FeedEntry[]>([]);
  const [adminOnly, setAdminOnly] = useState(false);
  const [hasNew, setHasNew] = useState(false);
  // Ref so the realtime callback reads the latest `open` without re-subscribing
  const openRef = useRef(false);
  openRef.current = open;

  const load = async () => {
    const { data } = await supabase
      .from('activities')
      .select('*, profile:profiles(username, role)')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setEntries(data as FeedEntry[]);
  };

  useEffect(() => {
    load();
    // Use a unique channel name per mount to avoid StrictMode double-invoke
    // collisions — Supabase rejects adding listeners to an already-joined channel.
    const channelName = `activity-feed-${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activities' }, () => {
        if (!openRef.current) setHasNew(true);
        load();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // mount/unmount only

  const displayed = adminOnly
    ? entries.filter(e => e.profile?.role === 'admin' || e.action_type.includes('admin'))
    : entries;

  const handleOpen = () => {
    setOpen(o => !o);
    setHasNew(false);
  };

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={handleOpen}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-card hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Radio className="h-3.5 w-3.5 text-green-500" />
          <span className="text-sm font-medium">Activity Feed</span>
          {hasNew && <Badge className="h-4 text-[10px] px-1.5 py-0 bg-green-500 text-white">New</Badge>}
        </div>
        {open ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
      </button>

      {open && (
        <div className="bg-card border-t border-border">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-border">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold">
              {displayed.length} events
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setAdminOnly(a => !a)}
              className={`h-5 text-[10px] px-2 ${adminOnly ? 'text-primary' : 'text-muted-foreground'}`}
            >
              <Settings className="h-2.5 w-2.5 mr-1" />
              Admin only
            </Button>
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-border">
            {displayed.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No activities yet</p>
            ) : displayed.map(e => (
              <div key={e.id} className="flex items-start gap-2 px-3 py-2 hover:bg-muted/30 transition-colors">
                <div className="mt-0.5">{typeIcon(e.action_type)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-foreground leading-snug truncate">
                    <span className="font-medium">{e.profile?.username || 'System'}</span>
                    {' '}
                    <span className="text-muted-foreground">{e.description || e.action_type}</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{timeAgo(e.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
