import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { bountiesApi } from '@/db/api';
import { Trophy, Plus } from 'lucide-react';
import type { Bounty } from '@/types';

export function BountySection() {
  const [bounties, setBounties] = useState<Bounty[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBounties();
  }, []);

  const loadBounties = async () => {
    try {
      const data = await bountiesApi.getActive();
      setBounties(data.slice(0, 5));
    } catch (error) {
      console.error('Error loading bounties:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-glow">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-accent" />
            Active Bounties
          </CardTitle>
          <Button size="sm" variant="outline">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px] pr-4">
          {loading ? (
            <div className="text-center text-muted-foreground py-8">
              Loading bounties...
            </div>
          ) : bounties.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <Trophy className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No active bounties</p>
              <p className="text-xs mt-1">Be the first to create one!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {bounties.map((bounty) => (
                <div
                  key={bounty.id}
                  className="p-3 rounded-lg border border-border bg-secondary/20 hover:bg-secondary/40 transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold text-sm">{bounty.title}</h4>
                    <span className="text-accent font-bold text-sm whitespace-nowrap ml-2">
                      {bounty.reward} pts
                    </span>
                  </div>
                  {bounty.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {bounty.description}
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      by {bounty.creator?.username || 'Unknown'}
                    </span>
                    <Button size="sm" variant="ghost" className="h-7 text-xs">
                      Claim
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
