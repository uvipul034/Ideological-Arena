import { useEffect, useState } from 'react';
import { supabase } from '@/db/supabase';

export function LiveStatus() {
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    // Subscribe to live_sessions table for real-time live state
    const fetchLive = async () => {
      const { data } = await supabase.from('live_sessions').select('is_live').eq('id', 1).maybeSingle();
      if (data) setIsLive(data.is_live ?? false);
    };
    fetchLive();

    const channel = supabase
      .channel('live-status-badge')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_sessions', filter: 'id=eq.1' },
        (payload: any) => setIsLive(payload.new?.is_live ?? false)
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  if (!isLive) return null;

  return (
    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/10 border border-green-500/30">
      <span className="w-2.5 h-2.5 rounded-full bg-green-500 live-dot shrink-0" />
      <span className="text-xs font-semibold text-green-600 dark:text-green-400">LIVE</span>
    </div>
  );
}
