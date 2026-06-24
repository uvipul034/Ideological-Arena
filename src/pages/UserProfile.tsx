import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { profilesApi, classificationsApi, activitiesApi, postsApi, followsApi } from '@/db/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft, CheckCircle, Clock, XCircle, UserPlus, UserMinus, Users } from 'lucide-react';
import { QUADRANT_INFO } from '@/lib/constants/quadrants';
import VerificationBadgeIcon from '@/components/ui/verification-badge';
import type { Profile, UserClassification, Activity, Post } from '@/types';

const getRoleDisplayName = (role: string): string => {
  return role === 'admin' ? 'Overlord' : role.charAt(0).toUpperCase() + role.slice(1);
};

export default function UserProfile() {
  const { userId } = useParams<{ userId: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [classification, setClassification] = useState<UserClassification | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [stats, setStats] = useState<{ sheeple_count: number; following_count: number; posts_count: number; classification: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [followers, setFollowers] = useState<Profile[]>([]);
  const [followersLoading, setFollowersLoading] = useState(false);
  const [showFollowersDialog, setShowFollowersDialog] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (userId) {
      loadData();
    }
  }, [userId]);

  const loadData = async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUserId(user?.id || null);
      
      const [profileData, classificationData, activitiesData, statsData, postsData] = await Promise.all([
        profilesApi.getById(userId),
        classificationsApi.getByUserId(userId),
        activitiesApi.getByUserId(userId),
        profilesApi.getStats(userId),
        postsApi.getByUserId(userId)
      ]);

      setProfile(profileData);
      setClassification(classificationData);
      setActivities(activitiesData);
      setStats(statsData);
      setPosts(postsData);
      
      // Check if current user is following this profile
      if (user?.id && user.id !== userId) {
        const following = await followsApi.isFollowing(user.id, userId);
        setIsFollowing(following);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!currentUserId || !userId) {
      toast({
        title: 'Error',
        description: 'You must be logged in to follow users',
        variant: 'destructive'
      });
      return;
    }

    try {
      setFollowLoading(true);
      
      if (isFollowing) {
        await followsApi.unfollow(currentUserId, userId);
        setIsFollowing(false);
        toast({
          title: 'Unfollowed',
          description: `You unfollowed ${profile?.username}`
        });
      } else {
        await followsApi.follow(currentUserId, userId);
        setIsFollowing(true);
        toast({
          title: 'Following',
          description: `You are now following ${profile?.username}`
        });
      }
      
      // Reload stats to update follower count
      const newStats = await profilesApi.getStats(userId);
      setStats(newStats);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update follow status',
        variant: 'destructive'
      });
    } finally {
      setFollowLoading(false);
    }
  };

  const loadFollowers = async () => {
    if (!userId) return;
    
    try {
      setFollowersLoading(true);
      const followersData = await followsApi.getFollowers(userId);
      setFollowers(followersData);
    } catch (error) {
      console.error('Error loading followers:', error);
      toast({
        title: 'Error',
        description: 'Failed to load followers',
        variant: 'destructive'
      });
    } finally {
      setFollowersLoading(false);
    }
  };

  const handleShowFollowers = () => {
    setShowFollowersDialog(true);
    if (followers.length === 0) {
      loadFollowers();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">User not found</p>
            <Button onClick={() => navigate(-1)} className="mt-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const quadrantInfo = classification?.quadrant ? QUADRANT_INFO[classification.quadrant] : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4 xl:p-8 relative overflow-hidden">
      {/* Animated Background Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute top-1/2 right-1/4 w-80 h-80 bg-secondary/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
        <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '4s' }} />
      </div>

      <div className="max-w-4xl mx-auto space-y-6 relative z-10">
        <Button 
          variant="ghost" 
          onClick={() => navigate(-1)} 
          className="mb-4 hover:scale-105 transition-transform"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        {/* Profile Header */}
        <Card className="shadow-2xl border-primary/30 hover:border-primary/50 transition-all duration-500 relative overflow-hidden group">
          {/* Animated Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="absolute inset-0 animate-shimmer" />
          
          {/* Quadrant Color Indicator */}
          {quadrantInfo && (
            <div 
              className="absolute top-0 left-0 right-0 h-1 animate-pulse-slow"
              style={{ 
                background: `linear-gradient(90deg, transparent, ${quadrantInfo.color}, transparent)` 
              }}
            />
          )}

          <CardContent className="pt-6 relative">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="relative">
                {quadrantInfo && (
                  <div 
                    className="absolute inset-0 rounded-full blur-xl animate-pulse"
                    style={{ 
                      background: quadrantInfo.color,
                      opacity: 0.3,
                      transform: 'scale(1.3)'
                    }}
                  />
                )}
                <Avatar className="h-24 w-24 relative border-2 border-primary/30">
                  <AvatarImage src={profile.avatar_url || undefined} />
                  <AvatarFallback className="text-2xl">
                    {profile.username?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </div>
            
            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-2 flex-wrap justify-between">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-3xl font-bold">{profile.username}</h1>
                  {profile.verification_badge && (
                    <VerificationBadgeIcon badge={profile.verification_badge} size="lg" />
                  )}
                  <Badge variant={profile.role === 'admin' ? 'default' : 'secondary'}>
                    {getRoleDisplayName(profile.role)}
                  </Badge>
                </div>
                
                {/* Follow Button - Don't show for own profile or overlord */}
                {currentUserId && currentUserId !== userId && profile.role !== 'admin' && (
                  <Button
                    onClick={handleFollowToggle}
                    disabled={followLoading}
                    variant={isFollowing ? 'outline' : 'default'}
                    size="sm"
                  >
                    {followLoading ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : isFollowing ? (
                      <UserMinus className="h-4 w-4 mr-2" />
                    ) : (
                      <UserPlus className="h-4 w-4 mr-2" />
                    )}
                    {isFollowing ? 'Unfollow' : 'Follow'}
                  </Button>
                )}
              </div>
              
              {profile.bio && (
                <p className="text-muted-foreground">{profile.bio}</p>
              )}
              
              <div className="flex items-center gap-2 mt-1">
                <Dialog open={showFollowersDialog} onOpenChange={setShowFollowersDialog}>
                  <DialogTrigger asChild>
                    <Button
                      variant="ghost"
                      className="h-auto p-0 hover:bg-transparent"
                      onClick={handleShowFollowers}
                    >
                      <p className="text-lg font-semibold text-primary hover:underline cursor-pointer">
                        {stats?.sheeple_count ?? 0}
                      </p>
                      <p className="text-sm text-muted-foreground ml-2">Sheeple</p>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Sheeple ({stats?.sheeple_count ?? 0})
                      </DialogTitle>
                      <DialogDescription>
                        Users following {profile.username}
                      </DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="max-h-[400px] pr-4">
                      {followersLoading ? (
                        <div className="flex items-center justify-center py-8">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        </div>
                      ) : followers.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">
                          No followers yet
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {followers.map((follower) => (
                            <div
                              key={follower.id}
                              className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted cursor-pointer transition-colors"
                              onClick={() => {
                                setShowFollowersDialog(false);
                                navigate(`/user/${follower.id}`);
                              }}
                            >
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={follower.avatar_url || undefined} />
                                <AvatarFallback>
                                  {follower.username?.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <p className="font-medium">{follower.username}</p>
                                {follower.bio && (
                                  <p className="text-sm text-muted-foreground line-clamp-1">
                                    {follower.bio}
                                  </p>
                                )}
                              </div>
                              <Badge variant={follower.role === 'admin' ? 'default' : 'secondary'}>
                                {getRoleDisplayName(follower.role)}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Classification */}
      {quadrantInfo && (
        <Card>
          <CardHeader>
            <CardTitle>Ideological Classification</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div 
                className="w-16 h-16 rounded-lg flex items-center justify-center text-2xl font-bold"
                style={{ backgroundColor: quadrantInfo.color + '20', color: quadrantInfo.color }}
              >
                {classification?.quadrant || 'N/A'}
              </div>
              <div>
                <h3 className="font-semibold text-lg">{quadrantInfo.name}</h3>
                <p className="text-sm text-muted-foreground">{quadrantInfo.description}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Score: {classification?.score || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Posts */}
      <Card>
        <CardHeader>
          <CardTitle>Posts ({posts.length})</CardTitle>
          <CardDescription>Recent posts by {profile.username}</CardDescription>
        </CardHeader>
        <CardContent>
          {posts.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No posts yet</p>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <div key={post.id} className="p-4 rounded-lg border border-border bg-secondary/20">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <p className="font-medium">{post.content}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(post.created_at).toLocaleString()}
                      </p>
                    </div>
                    <Badge variant={
                      post.status === 'approved' ? 'default' : 
                      post.status === 'pending' ? 'secondary' : 
                      'destructive'
                    }>
                      {post.status === 'approved' && <CheckCircle className="h-3 w-3 mr-1" />}
                      {post.status === 'pending' && <Clock className="h-3 w-3 mr-1" />}
                      {post.status === 'rejected' && <XCircle className="h-3 w-3 mr-1" />}
                      {post.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest actions by {profile.username}</CardDescription>
        </CardHeader>
        <CardContent>
          {activities.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No recent activity</p>
          ) : (
            <div className="space-y-3">
              {activities.slice(0, 10).map((activity) => (
                <div key={activity.id} className="flex items-start justify-between p-3 rounded-lg border border-border bg-secondary/20">
                  <div>
                    <p className="text-sm">{activity.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(activity.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
