import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { profilesApi } from '@/db/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Users, FileText, UserPlus, TrendingUp, Sparkles, Target, Award } from 'lucide-react';

export default function AccountStats() {
  const [stats, setStats] = useState<{ sheeple_count: number; following_count: number; posts_count: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      const statsData = await profilesApi.getStats(user.id);
      setStats(statsData);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 blur-2xl rounded-full animate-pulse" />
          <Loader2 className="h-12 w-12 animate-spin text-primary relative z-10" />
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4 xl:p-8">
        <div className="max-w-4xl mx-auto">
          <Card className="border-destructive/50">
            <CardContent className="pt-6 text-center">
              <p className="text-destructive">Stats not found</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const totalEngagement = stats.posts_count + stats.sheeple_count + stats.following_count;
  const influenceScore = stats.sheeple_count > 0 
    ? Math.min(100, Math.round((stats.sheeple_count / (stats.following_count || 1)) * 20 + (stats.posts_count * 2)))
    : stats.posts_count * 2;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4 xl:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Hero Header */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-secondary/10 to-primary/10 blur-3xl" />
          <Card className="relative border-primary/20 shadow-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5" />
            <CardHeader className="relative pb-8">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary to-secondary blur-xl rounded-full animate-pulse" />
                    <div className="relative bg-gradient-to-br from-primary to-secondary p-4 rounded-2xl shadow-lg">
                      <TrendingUp className="h-8 w-8 text-primary-foreground" />
                    </div>
                  </div>
                  <div>
                    <CardTitle className="text-4xl font-bold bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent">
                      Growth Dashboard
                    </CardTitle>
                    <CardDescription className="text-base mt-2">
                      Track your influence and engagement across the arena
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary/20 to-secondary/20 border border-primary/30">
                  <Sparkles className="h-5 w-5 text-primary animate-pulse" />
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Influence Score</p>
                    <p className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                      {influenceScore}
                    </p>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>
        </div>

        {/* Main Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Posts Card */}
          <Card className="relative group overflow-hidden border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-2xl hover:scale-105">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader className="relative pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-medium text-muted-foreground">Posts</CardTitle>
                <div className="p-3 rounded-xl bg-blue-500/10 group-hover:bg-blue-500/20 transition-colors">
                  <FileText className="h-6 w-6 text-blue-500" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative">
              <p className="text-5xl font-bold bg-gradient-to-r from-blue-500 to-blue-600 bg-clip-text text-transparent mb-2">
                {stats.posts_count}
              </p>
              <p className="text-sm text-muted-foreground">Total content created</p>
              <div className="mt-4 h-2 bg-secondary/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, (stats.posts_count / 50) * 100)}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Sheeple Card */}
          <Card className="relative group overflow-hidden border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-2xl hover:scale-105">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader className="relative pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-medium text-muted-foreground">Sheeple</CardTitle>
                <div className="p-3 rounded-xl bg-purple-500/10 group-hover:bg-purple-500/20 transition-colors">
                  <Users className="h-6 w-6 text-purple-500" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative">
              <p className="text-5xl font-bold bg-gradient-to-r from-purple-500 to-purple-600 bg-clip-text text-transparent mb-2">
                {stats.sheeple_count}
              </p>
              <p className="text-sm text-muted-foreground">Followers</p>
              <div className="mt-4 h-2 bg-secondary/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-purple-500 to-purple-600 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, (stats.sheeple_count / 100) * 100)}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Following Card */}
          <Card className="relative group overflow-hidden border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-2xl hover:scale-105">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardHeader className="relative pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-medium text-muted-foreground">Following</CardTitle>
                <div className="p-3 rounded-xl bg-green-500/10 group-hover:bg-green-500/20 transition-colors">
                  <UserPlus className="h-6 w-6 text-green-500" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative">
              <p className="text-5xl font-bold bg-gradient-to-r from-green-500 to-green-600 bg-clip-text text-transparent mb-2">
                {stats.following_count}
              </p>
              <p className="text-sm text-muted-foreground">Users you follow</p>
              <div className="mt-4 h-2 bg-secondary/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-green-500 to-green-600 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, (stats.following_count / 100) * 100)}%` }}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Engagement Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Influence Ratio */}
          <Card className="relative overflow-hidden border-primary/20 shadow-xl">
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent" />
            <CardHeader className="relative">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-orange-500/10">
                  <Target className="h-6 w-6 text-orange-500" />
                </div>
                <div>
                  <CardTitle>Influence Ratio</CardTitle>
                  <CardDescription>Sheeple to Following balance</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative">
              <div className="text-center p-6 rounded-xl bg-gradient-to-br from-orange-500/10 to-transparent border border-orange-500/20">
                <p className="text-6xl font-bold bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent mb-2">
                  {stats.following_count > 0 
                    ? (stats.sheeple_count / stats.following_count).toFixed(2)
                    : stats.sheeple_count}
                </p>
                <p className="text-sm text-muted-foreground">
                  {stats.sheeple_count > stats.following_count 
                    ? '🔥 Strong influence!' 
                    : '📈 Growing your reach'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Content Efficiency */}
          <Card className="relative overflow-hidden border-primary/20 shadow-xl">
            <div className="absolute inset-0 bg-gradient-to-br from-pink-500/5 to-transparent" />
            <CardHeader className="relative">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-pink-500/10">
                  <Award className="h-6 w-6 text-pink-500" />
                </div>
                <div>
                  <CardTitle>Content Efficiency</CardTitle>
                  <CardDescription>Posts per Sheeple</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative">
              <div className="text-center p-6 rounded-xl bg-gradient-to-br from-pink-500/10 to-transparent border border-pink-500/20">
                <p className="text-6xl font-bold bg-gradient-to-r from-pink-500 to-pink-600 bg-clip-text text-transparent mb-2">
                  {stats.sheeple_count > 0 
                    ? (stats.posts_count / stats.sheeple_count).toFixed(2)
                    : stats.posts_count}
                </p>
                <p className="text-sm text-muted-foreground">
                  {stats.posts_count > stats.sheeple_count * 2
                    ? '✨ Highly active creator!' 
                    : '💪 Keep posting!'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Total Engagement Summary */}
        <Card className="relative overflow-hidden border-primary/20 shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-secondary/5 to-primary/5" />
          <CardHeader className="relative">
            <CardTitle className="text-2xl">Engagement Summary</CardTitle>
            <CardDescription>Your overall activity and reach</CardDescription>
          </CardHeader>
          <CardContent className="relative">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl bg-gradient-to-br from-primary/10 to-transparent border border-primary/20 text-center">
                <FileText className="h-8 w-8 text-primary mx-auto mb-3" />
                <p className="text-3xl font-bold text-primary mb-1">{stats.posts_count}</p>
                <p className="text-sm text-muted-foreground">Content Pieces</p>
              </div>
              <div className="p-6 rounded-xl bg-gradient-to-br from-secondary/10 to-transparent border border-secondary/20 text-center">
                <Users className="h-8 w-8 text-secondary mx-auto mb-3" />
                <p className="text-3xl font-bold text-secondary mb-1">{stats.sheeple_count}</p>
                <p className="text-sm text-muted-foreground">Followers</p>
              </div>
              <div className="p-6 rounded-xl bg-gradient-to-br from-primary/10 to-transparent border border-primary/20 text-center">
                <TrendingUp className="h-8 w-8 text-primary mx-auto mb-3" />
                <p className="text-3xl font-bold text-primary mb-1">{totalEngagement}</p>
                <p className="text-sm text-muted-foreground">Total Engagement</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
