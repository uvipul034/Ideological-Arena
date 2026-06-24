import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader2, Users } from 'lucide-react';
import { classificationsApi, profilesApi } from '@/db/api';
import { QUADRANT_INFO } from '@/lib/constants/quadrants';
import { useNavigate } from 'react-router-dom';
import type { QuadrantType, Profile } from '@/types';

interface UserListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quadrant: QuadrantType | null;
}

export function UserListDialog({ open, onOpenChange, quadrant }: UserListDialogProps) {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (open && quadrant) {
      loadUsers();
    }
  }, [open, quadrant]);

  const loadUsers = async () => {
    if (!quadrant) return;
    
    setLoading(true);
    try {
      const classifications = await classificationsApi.getByQuadrant(quadrant);
      const userIds = classifications.map(c => c.user_id);
      
      if (userIds.length > 0) {
        const allProfiles = await profilesApi.getAll();
        const filteredUsers = allProfiles.filter(p => userIds.includes(p.id));
        setUsers(filteredUsers);
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.error('Error loading users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  if (!quadrant) return null;

  const quadrantInfo = QUADRANT_INFO[quadrant];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: quadrantInfo.color }}
            />
            <span>{quadrantInfo.fullName}</span>
            <Badge variant="secondary">{users.length} users</Badge>
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No users in this quadrant yet</p>
          </div>
        ) : (
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-3">
              {users.map((user) => (
                <div
                  key={user.id}
                  onClick={() => {
                    navigate(`/user/${user.id}`);
                    onOpenChange(false);
                  }}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-secondary/50 cursor-pointer transition-colors"
                >
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={user.avatar_url || undefined} />
                    <AvatarFallback>
                      {user.username.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold truncate">{user.username}</p>
                      {user.is_online && (
                        <div className="h-2 w-2 rounded-full bg-green-500" />
                      )}
                    </div>
                    {user.bio && (
                      <p className="text-sm text-muted-foreground truncate">{user.bio}</p>
                    )}
                  </div>
                  {user.role === 'admin' && (
                    <Badge variant="default">Overlord</Badge>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
