import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { ActivityLogEntry } from '@/types';
import { QUADRANT_INFO } from '@/lib/constants/quadrants';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ActivityLogProps {
  entries: ActivityLogEntry[];
}

export function ActivityLog({ entries }: ActivityLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [entries]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <Card className="shadow-glow">
      <CardHeader className="pb-3">
        <CardTitle className="text-base glow-primary">Activity Log</CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-72 pr-2" ref={scrollRef}>
          <div className="space-y-3">
            {entries.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No activity yet
              </p>
            ) : (
              entries.map((entry) => (
                <div
                  key={entry.id}
                  className="border-b border-border border-b-dotted pb-3 last:border-b-0 animate-fade-in"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <Link 
                      to={`/user/${entry.user_id}`}
                      className="text-sm font-medium text-foreground hover:text-primary transition-colors"
                    >
                      {entry.username}
                    </Link>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatTime(entry.timestamp)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2 py-0.5 rounded text-xs font-semibold"
                      style={{
                        backgroundColor: `${QUADRANT_INFO[entry.quadrant].color}20`,
                        color: QUADRANT_INFO[entry.quadrant].color,
                        border: `1px solid ${QUADRANT_INFO[entry.quadrant].color}40`
                      }}
                    >
                      {QUADRANT_INFO[entry.quadrant].name}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {entry.action}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
