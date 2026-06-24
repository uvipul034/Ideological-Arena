import { useEffect, useState } from 'react';
import { profilesApi } from '@/db/api';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Crown } from 'lucide-react';
import { getAvatarUrl } from '@/lib/defaultAvatars';
import type { Profile } from '@/types';

export function OverlordDisplay() {
  const [overlord, setOverlord] = useState<Profile | null>(null);

  useEffect(() => {
    loadOverlord();
    const interval = setInterval(loadOverlord, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadOverlord = async () => {
    try {
      const data = await profilesApi.getOverlord();
      setOverlord(data);
    } catch (error) {
      console.error('Error loading overlord:', error);
    }
  };

  if (!overlord) return null;

  return (
    <Card className="shadow-glow border-primary/20">
      <CardContent className="pt-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar className="h-16 w-16 border-2 border-primary">
              <AvatarImage src={getAvatarUrl(overlord.avatar_url, overlord.id)} />
              <AvatarFallback className="text-lg font-bold">
                {overlord.username?.charAt(0).toUpperCase() || 'O'}
              </AvatarFallback>
            </Avatar>
            {overlord.is_online && (
              <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-green-500 border-2 border-background animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <Crown className="h-5 w-5 text-orange-500" style={{ filter: 'drop-shadow(0 0 4px rgba(249, 115, 22, 0.6))' }} />
              <h3 className="text-lg font-bold">{overlord.username}</h3>
            </div>
            <p 
              className="text-orange-500 font-bold text-sm"
              style={{
                textShadow: '0 0 10px rgba(249, 115, 22, 0.5), 0 0 20px rgba(249, 115, 22, 0.3)',
                color: '#ff8c00'
              }}
            >
              Overlord
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {overlord.is_online ? 'Online' : 'Offline'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
