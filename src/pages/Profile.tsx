import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { profilesApi, classificationsApi, activitiesApi, postsApi, followsApi } from '@/db/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Edit, Save, X, CheckCircle, Clock, XCircle, Users, BookOpen, Trash2 } from 'lucide-react';
import { QUADRANT_INFO } from '@/lib/constants/quadrants';
import { AvatarUpload } from '@/components/profile/AvatarUpload';
import VerificationBadgeIcon from '@/components/ui/verification-badge';
import type { Profile, UserClassification, Activity, Post } from '@/types';

// Helper function to display role names
const getRoleDisplayName = (role: string): string => {
  return role === 'admin' ? 'Overlord' : role.charAt(0).toUpperCase() + role.slice(1);
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [classification, setClassification] = useState<UserClassification | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [stats, setStats] = useState<{ sheeple_count: number; following_count: number; posts_count: number; classification: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ username: '', bio: '' });
  const [editingStory, setEditingStory] = useState(false);
  const [storyForm, setStoryForm] = useState({ message: '' });
  const [savingStory, setSavingStory] = useState(false);
  const [followers, setFollowers] = useState<Profile[]>([]);
  const [loadingFollowers, setLoadingFollowers] = useState(false);
  const [showFollowersDialog, setShowFollowersDialog] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      const [profileData, classificationData, activitiesData, statsData, postsData] = await Promise.all([
        profilesApi.getById(user.id),
        classificationsApi.getByUserId(user.id),
        activitiesApi.getByUserId(user.id, 20),
        profilesApi.getStats(user.id),
        postsApi.getByUserId(user.id)
      ]);

      setProfile(profileData);
      setClassification(classificationData);
      setActivities(activitiesData);
      setStats(statsData);
      setPosts(postsData);

      console.log('Profile stats loaded:', statsData);

      if (profileData) {
        setFormData({
          username: profileData.username,
          bio: profileData.bio || ''
        });
        setStoryForm({
          message: profileData.status_message || ''
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profile) return;

    setSaving(true);
    try {
      await profilesApi.update(profile.id, formData);
      toast({
        title: 'Success',
        description: 'Profile updated successfully'
      });
      setEditing(false);
      loadData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpdate = (avatarUrl: string | null) => {
    if (profile) {
      setProfile({ ...profile, avatar_url: avatarUrl });
    }
  };

  const handleSaveStory = async () => {
    if (!profile) return;

    setSavingStory(true);
    try {
      await profilesApi.updateStatus(
        profile.id,
        storyForm.message || null,
        null
      );
      toast({
        title: 'Success',
        description: 'Your creed has been updated successfully'
      });
      setEditingStory(false);
      loadData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setSavingStory(false);
    }
  };

  const loadFollowers = async () => {
    if (!profile?.id) return;
    
    setLoadingFollowers(true);
    try {
      const data = await followsApi.getFollowers(profile.id);
      setFollowers(data);
    } catch (error) {
      console.error('Error loading followers:', error);
      toast({
        title: 'Error',
        description: 'Failed to load followers',
        variant: 'destructive',
      });
    } finally {
      setLoadingFollowers(false);
    }
  };

  const handleOpenFollowersDialog = () => {
    setShowFollowersDialog(true);
    loadFollowers();
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await postsApi.delete(postId);
      setPosts(prev => prev.filter(p => p.id !== postId));
      toast({ title: 'Post removed', description: 'The rejected post has been deleted.' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card>
          <CardContent className="pt-6">
            <p>Profile not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4 xl:p-8 relative overflow-hidden">
      {/* Animated Background Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute top-1/2 right-1/4 w-80 h-80 bg-secondary/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
        <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '4s' }} />
      </div>

      <div className="max-w-4xl mx-auto space-y-6 relative z-10">
        {/* Enhanced Profile Card with Gradient Border */}
        <Card className="shadow-2xl border-primary/30 hover:border-primary/50 transition-all duration-500 relative overflow-hidden group">
          {/* Animated Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="absolute inset-0 animate-shimmer" />
          
          {/* Quadrant Color Indicator */}
          {classification && QUADRANT_INFO[classification.quadrant] && (
            <div 
              className="absolute top-0 left-0 right-0 h-1 animate-pulse-slow"
              style={{ 
                background: `linear-gradient(90deg, transparent, ${QUADRANT_INFO[classification.quadrant].color}, transparent)` 
              }}
            />
          )}

          <CardContent className="pt-6 relative">
            <div className="flex flex-col xl:flex-row gap-6">
              {/* Avatar Section with Glow Effect */}
              <div className="flex flex-col items-center xl:items-start gap-3">
                <div className="relative">
                  {/* Glow Ring */}
                  {classification && QUADRANT_INFO[classification.quadrant] && (
                    <div 
                      className="absolute inset-0 rounded-full blur-xl animate-pulse"
                      style={{ 
                        background: QUADRANT_INFO[classification.quadrant].color,
                        opacity: 0.3,
                        transform: 'scale(1.2)'
                      }}
                    />
                  )}
                  <AvatarUpload 
                    profile={profile} 
                    onAvatarUpdate={handleAvatarUpdate}
                    size="xl"
                  />
                </div>
                
                {/* Sheeple Count Under Avatar */}
                {!editing && (
                  <Dialog open={showFollowersDialog} onOpenChange={setShowFollowersDialog}>
                    <DialogTrigger asChild>
                      <button 
                        onClick={handleOpenFollowersDialog}
                        className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
                      >
                        <p className="text-lg font-semibold text-primary">{stats?.sheeple_count ?? 0}</p>
                        <p className="text-sm text-muted-foreground">Sheeple</p>
                      </button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <Users className="h-5 w-5" />
                          Sheeple ({followers.length})
                        </DialogTitle>
                        <DialogDescription>
                          Users who follow you
                        </DialogDescription>
                      </DialogHeader>
                      <ScrollArea className="max-h-[400px] pr-4">
                        {loadingFollowers ? (
                          <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          </div>
                        ) : followers.length === 0 ? (
                          <div className="text-center py-8 text-muted-foreground">
                            <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                            <p>No sheeple yet</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {followers.map((follower) => (
                              <Link
                                key={follower.id}
                                to={`/user/${follower.id}`}
                                className="flex items-center gap-3 p-3 rounded-lg hover:bg-secondary/50 transition-colors"
                                onClick={() => setShowFollowersDialog(false)}
                              >
                                <Avatar className="h-10 w-10">
                                  <AvatarImage src={follower.avatar_url || undefined} />
                                  <AvatarFallback>
                                    {follower.username?.charAt(0).toUpperCase() || '?'}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="font-medium truncate">{follower.username}</p>
                                    {follower.verification_badge === 'green' && (
                                      <VerificationBadgeIcon badge="green" size="sm" />
                                    )}
                                  </div>
                                  {follower.bio && (
                                    <p className="text-sm text-muted-foreground truncate">
                                      {follower.bio}
                                    </p>
                                  )}
                                </div>
                              </Link>
                            ))}
                          </div>
                        )}
                      </ScrollArea>
                    </DialogContent>
                  </Dialog>
                )}
              </div>

              {/* Profile Info Section */}
              <div className="flex-1 space-y-4">
                {/* Username and Edit Button */}
                <div className="flex items-start justify-between gap-4">
                  {editing ? (
                    <div className="flex-1 space-y-2">
                      <Label htmlFor="username">Username</Label>
                      <Input
                        id="username"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      />
                    </div>
                  ) : (
                    <div className="flex-1">
                      {/* Username with Badge After Name */}
                      <div className="flex items-center gap-2 mb-2">
                        <h2 className="text-2xl font-bold">{profile.username}</h2>
                        {profile.verification_badge === 'green' && (
                          <VerificationBadgeIcon badge="green" size="md" />
                        )}
                      </div>
                      
                      {/* Role */}
                      <p 
                        className={`mt-1 ${
                          profile.role === 'admin' 
                            ? 'text-orange-500 font-bold text-lg' 
                            : 'text-muted-foreground'
                        }`}
                        style={profile.role === 'admin' ? {
                          textShadow: '0 0 10px rgba(249, 115, 22, 0.5), 0 0 20px rgba(249, 115, 22, 0.3)',
                          color: '#ff8c00'
                        } : undefined}
                      >
                        {getRoleDisplayName(profile.role)}
                      </p>
                    </div>
                  )}
                  
                  {!editing ? (
                    <Button onClick={() => setEditing(true)} size="sm" variant="outline">
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button onClick={handleSave} size="sm" disabled={saving}>
                        {saving ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4 mr-2" />
                        )}
                        Save
                      </Button>
                      <Button
                        onClick={() => {
                          setEditing(false);
                          setFormData({
                            username: profile.username,
                            bio: profile.bio || ''
                          });
                        }}
                        size="sm"
                        variant="outline"
                      >
                        <X className="h-4 w-4 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>

                {/* Bio Section */}
                <div className="space-y-2">
                  {editing ? (
                    <>
                      <Label htmlFor="bio">Bio</Label>
                      <Textarea
                        id="bio"
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        placeholder="Tell us about yourself..."
                        rows={3}
                      />
                    </>
                  ) : (
                    <p className="text-foreground">{profile.bio || 'No bio yet'}</p>
                  )}
                </div>

                {/* Classification Badge */}
                {classification && !editing && (
                  <div className="flex items-center gap-3 flex-wrap">
                    <Badge
                      className="px-3 py-1"
                      style={{
                        backgroundColor: `${QUADRANT_INFO[classification.quadrant].color}20`,
                        color: QUADRANT_INFO[classification.quadrant].color,
                        border: `2px solid ${QUADRANT_INFO[classification.quadrant].color}`
                      }}
                    >
                      {QUADRANT_INFO[classification.quadrant].fullName}
                    </Badge>
                  </div>
                )}

                {!classification && !editing && (
                  <p className="text-sm text-muted-foreground">
                    No classification assigned yet. Complete the JEE quiz on SunNight page.
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Creed Card */}
        <Card className="shadow-glow">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Creed
                </CardTitle>
                <CardDescription>Share your experiences, ideology, or thoughts</CardDescription>
              </div>
              {!editingStory ? (
                <Button onClick={() => setEditingStory(true)} size="sm" variant="outline">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button onClick={handleSaveStory} size="sm" disabled={savingStory}>
                    {savingStory ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save
                  </Button>
                  <Button
                    onClick={() => {
                      setEditingStory(false);
                      setStoryForm({
                        message: profile.status_message || ''
                      });
                    }}
                    size="sm"
                    variant="outline"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {editingStory ? (
              <div className="space-y-2">
                <Label htmlFor="story-message">Your Creed</Label>
                <Textarea
                  id="story-message"
                  value={storyForm.message}
                  onChange={(e) => setStoryForm({ ...storyForm, message: e.target.value })}
                  placeholder="Share your creed, experiences, ideology, mentality, or anything you'd like others to know about you..."
                  rows={8}
                  className="resize-none"
                  maxLength={2000}
                />
                <p className="text-xs text-muted-foreground">{storyForm.message.length}/2000 characters</p>
              </div>
            ) : (
              <>
                {profile.status_message ? (
                  <div className="space-y-3">
                    <div className="p-4 bg-muted rounded-lg">
                      <p className="text-foreground whitespace-pre-wrap">{profile.status_message}</p>
                    </div>
                    {profile.status_updated_at && (
                      <p className="text-xs text-muted-foreground">
                        Updated {new Date(profile.status_updated_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    No creed shared yet. Click Edit to share your experiences, ideology, or thoughts!
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Posts Feed */}
        <Card className="shadow-glow">
          <CardHeader>
            <CardTitle>Posts</CardTitle>
            <CardDescription>Your posted content</CardDescription>
          </CardHeader>
          <CardContent>
            {posts.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">No posts yet</p>
                <Button onClick={() => navigate('/posts')}>
                  Create Your First Post
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <div
                    key={post.id}
                    className="p-4 rounded-xl glass-card hover:shadow-glow-gold transition-all duration-300"
                  >
                    <div className="flex items-start justify-between mb-2 gap-2">
                      <h3 className="font-semibold text-lg flex-1 min-w-0 text-balance">{post.title}</h3>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          variant={
                            post.status === 'approved'
                              ? 'default'
                              : post.status === 'pending'
                              ? 'secondary'
                              : 'destructive'
                          }
                        >
                          {post.status === 'approved' && <CheckCircle className="h-3 w-3 mr-1" />}
                          {post.status === 'pending' && <Clock className="h-3 w-3 mr-1" />}
                          {post.status === 'rejected' && <XCircle className="h-3 w-3 mr-1" />}
                          {post.status}
                        </Badge>
                        {post.status === 'rejected' && profile?.role === 'admin' && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive">
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Rejected Post</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Permanently delete this rejected post? This cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeletePost(post.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </div>
                    <p className="text-foreground whitespace-pre-wrap text-pretty">{post.content}</p>
                    <p className="text-xs text-muted-foreground mt-3">
                      {new Date(post.created_at).toLocaleString()}
                    </p>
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
