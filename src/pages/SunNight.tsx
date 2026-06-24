import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { postsApi, profilesApi, quizzesApi } from '@/db/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import {
  Upload,
  Loader2,
  Pin,
  Sparkles,
  MessageSquare,
  BarChart3,
  Search,
  Filter,
  SortAsc,
  TrendingUp
} from 'lucide-react';
import PostCard from '@/components/common/PostCard';
import QuizCard from '@/components/common/QuizCard';
import CreateQuizDialog from '@/components/common/CreateQuizDialog';
import JEEQuizManagement from '@/components/sunnight/JEEQuizManagement';
import { PostDataProvider } from '@/contexts/PostDataContext';
import { CreatePost } from '@/components/posts/CreatePost';
import type { Post, Quiz } from '@/types';

export default function SunNight() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [pinnedPosts, setPinnedPosts] = useState<Post[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false); // kept for future use
  const [userId, setUserId] = useState<string>('');
  const [isOverlord, setIsOverlord] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('posts');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>('recent');
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadPosts();
    loadQuizzes();
  }, []);

  const loadPosts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      setUserId(user.id);

      // Check if user is overlord
      const profile = await profilesApi.getById(user.id);
      setIsOverlord(profile?.role === 'admin');

      // Get all approved posts
      const allPosts = await postsApi.getApproved();
      
      // Separate pinned posts (overlord posts)
      const pinned = allPosts.filter(post => post.profile?.role === 'admin');
      const regular = allPosts.filter(post => post.profile?.role !== 'admin');

      setPinnedPosts(pinned);
      setPosts(regular);
    } catch (error: any) {
      console.error('Error loading posts:', error);
      toast({
        title: 'Error',
        description: 'Failed to load posts',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadQuizzes = async () => {
    try {
      const data = await quizzesApi.getAll();
      setQuizzes(data);
    } catch (error: any) {
      console.error('Error loading quizzes:', error);
      toast({
        title: 'Error',
        description: 'Failed to load quizzes',
        variant: 'destructive'
      });
    }
  };

  // handled by CreatePost component

  // Filter and sort posts
  const getFilteredPosts = () => {
    let filtered = [...posts];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(post =>
        post.title.toLowerCase().includes(query) ||
        post.content.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    if (sortBy === 'recent') {
      filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else if (sortBy === 'popular') {
      // Sort by engagement (you can customize this logic)
      filtered.sort((a, b) => {
        const aEngagement = (a.likes_count || 0) + (a.comments_count || 0);
        const bEngagement = (b.likes_count || 0) + (b.comments_count || 0);
        return bEngagement - aEngagement;
      });
    }

    return filtered;
  };

  const filteredPosts = getFilteredPosts();

  // Filter quizzes
  const getFilteredQuizzes = () => {
    let filtered = [...quizzes];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(quiz =>
        quiz.title.toLowerCase().includes(query) ||
        quiz.question.toLowerCase().includes(query)
      );
    }

    return filtered;
  };

  const filteredQuizzes = getFilteredQuizzes();

  return (
    <PostDataProvider>
      <div className="min-h-screen bg-background relative overflow-hidden pt-8 pb-16">
      {/* Heavenly Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse delay-2000" />
      </div>

      <div className="max-w-6xl mx-auto p-4 xl:p-8 relative z-10">
        {/* Heavenly Header */}
        <div className="mb-12 text-center">
          <div className="inline-flex items-center justify-center gap-4 mb-6 relative py-2">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-2xl rounded-full" />
            <Sparkles className="h-10 w-10 text-blue-400 animate-pulse relative z-10" />
            <h1 className="text-5xl xl:text-7xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent relative z-10 tracking-tight pb-2">
              SunNight
            </h1>
            <Sparkles className="h-10 w-10 text-pink-400 animate-pulse relative z-10" />
          </div>
          <p className="text-lg xl:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            A celestial space where moments shine like stars ✨
          </p>
        </div>

        {/* Elegant Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8 h-14 bg-slate-900/50 backdrop-blur-xl border border-slate-800/50 shadow-xl">
            <TabsTrigger 
              value="posts" 
              className="gap-2 text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-500 data-[state=active]:text-white transition-all duration-300"
            >
              <MessageSquare className="h-5 w-5" />
              <span className="hidden sm:inline">Posts</span>
            </TabsTrigger>
            <TabsTrigger 
              value="quizzes" 
              className="gap-2 text-base data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white transition-all duration-300"
            >
              <BarChart3 className="h-5 w-5" />
              <span className="hidden sm:inline">JEE - Quizzes & Debates</span>
            </TabsTrigger>
          </TabsList>

          {/* Posts Tab */}
          <TabsContent value="posts" className="space-y-8">
            {/* Search and Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Search posts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-slate-900/50 border-slate-800/50 focus:border-purple-500/50 transition-colors"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={sortBy === 'recent' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSortBy('recent')}
                  className="gap-2"
                >
                  <SortAsc className="h-4 w-4" />
                  Recent
                </Button>
                <Button
                  variant={sortBy === 'popular' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSortBy('popular')}
                  className="gap-2"
                >
                  <TrendingUp className="h-4 w-4" />
                  Popular
                </Button>
              </div>
            </div>

            {/* Create Post Button - Admin Only */}
            {isOverlord && (
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full h-16 text-lg bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 hover:from-blue-600 hover:via-purple-600 hover:to-pink-600 text-white shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 border-0 group">
                    <Upload className="h-6 w-6 mr-3 group-hover:scale-110 transition-transform" />
                    <span className="font-semibold">Share Something Divine</span>
                  </Button>
                </DialogTrigger>
              <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-2xl">Create New Post</DialogTitle>
                  <DialogDescription>
                    Share photos, videos, music, or any media with the community
                  </DialogDescription>
                </DialogHeader>
                <CreatePost
                  userId={userId}
                  autoApprove={isOverlord}
                  onSuccess={() => { setDialogOpen(false); loadPosts(); }}
                />
              </DialogContent>
            </Dialog>
            )}

            {/* Posts Feed */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-2xl rounded-full animate-pulse" />
                  <Loader2 className="h-16 w-16 animate-spin text-purple-500 relative z-10" />
                </div>
                <p className="mt-6 text-muted-foreground">Loading celestial content...</p>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Pinned Posts (Overlord Posts) */}
                {pinnedPosts.length > 0 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 px-4">
                      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />
                      <div className="flex items-center gap-2 text-purple-400">
                        <Pin className="h-5 w-5" />
                        <h2 className="text-xl font-semibold">Divine Messages</h2>
                      </div>
                      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />
                    </div>
                    {pinnedPosts.map((post) => (
                      <div key={post.id} className="relative group">
                        <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300" />
                        <div className="relative">
                          <div className="absolute -top-3 -right-3 z-10">
                            <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 shadow-lg shadow-purple-500/50">
                              <Pin className="h-3 w-3 mr-1" />
                              Pinned
                            </Badge>
                          </div>
                          <PostCard post={post} onDelete={loadPosts} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Regular Posts */}
                {filteredPosts.length === 0 && pinnedPosts.length === 0 ? (
                  <Card className="border-0 bg-slate-900/50 backdrop-blur-xl shadow-2xl">
                    <CardContent className="flex flex-col items-center justify-center py-20">
                      <div className="relative mb-6">
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-2xl rounded-full" />
                        <Sparkles className="h-20 w-20 text-purple-400 relative z-10 animate-pulse" />
                      </div>
                      <p className="text-2xl font-semibold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
                        {searchQuery ? 'No posts found' : 'No posts yet'}
                      </p>
                      <p className="text-muted-foreground">
                        {searchQuery ? 'Try adjusting your search query' : 'The celestial canvas awaits your first masterpiece'}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {filteredPosts.map((post) => (
                      <PostCard key={post.id} post={post} onDelete={loadPosts} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Quizzes Tab */}
          <TabsContent value="quizzes" className="space-y-8">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search quizzes, polls, debates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-slate-900/50 border-slate-800/50 focus:border-purple-500/50 transition-colors"
              />
            </div>

            {/* Admin Section: JEE - Quiz Management */}
            {isOverlord && (
              <div className="space-y-6">
                <Card className="shadow-glow border-primary/20">
                  <CardHeader>
                    <CardTitle className="text-2xl flex items-center gap-2">
                      <Sparkles className="h-6 w-6" />
                      JEE - Just Erase Error
                    </CardTitle>
                    <CardDescription>
                      Create quizzes, polls, and debates. Review sheeple responses and assign quadrants with automatic verification badges.
                    </CardDescription>
                  </CardHeader>
                </Card>

                {/* Create Quiz Button */}
                <CreateQuizDialog onQuizCreated={loadQuizzes} />

                {/* Quiz Submissions Management */}
                <JEEQuizManagement />

                {/* Published Quizzes List */}
                <div className="border-t border-slate-800/50 pt-8 mt-8">
                  <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Published Quizzes & Debates
                  </h3>
                  {loading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                      <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-2xl rounded-full animate-pulse" />
                        <Loader2 className="h-16 w-16 animate-spin text-purple-500 relative z-10" />
                      </div>
                      <p className="mt-6 text-muted-foreground">Loading celestial quizzes...</p>
                    </div>
                  ) : filteredQuizzes.length === 0 ? (
                    <Card className="border-0 bg-slate-900/50 backdrop-blur-xl shadow-2xl">
                      <CardContent className="flex flex-col items-center justify-center py-20">
                        <div className="relative mb-6">
                          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-2xl rounded-full" />
                          <BarChart3 className="h-20 w-20 text-purple-400 relative z-10 animate-pulse" />
                        </div>
                        <p className="text-2xl font-semibold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
                          {searchQuery ? 'No quizzes found' : 'No quizzes yet'}
                        </p>
                        <p className="text-muted-foreground">
                          {searchQuery ? 'Try adjusting your search query' : 'Create the first celestial quiz!'}
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-6">
                      {filteredQuizzes.map((quiz) => (
                        <div key={quiz.id} className="relative group">
                          <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300" />
                          <div className="relative">
                            <QuizCard
                              quiz={quiz}
                              isOverlord={isOverlord}
                              onDelete={loadQuizzes}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Regular User Section: Browse Quizzes */}
            {!isOverlord && (
              <>
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-20">
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-2xl rounded-full animate-pulse" />
                      <Loader2 className="h-16 w-16 animate-spin text-purple-500 relative z-10" />
                    </div>
                    <p className="mt-6 text-muted-foreground">Loading celestial quizzes...</p>
                  </div>
                ) : filteredQuizzes.length === 0 ? (
                  <Card className="border-0 bg-slate-900/50 backdrop-blur-xl shadow-2xl">
                    <CardContent className="flex flex-col items-center justify-center py-20">
                      <div className="relative mb-6">
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-2xl rounded-full" />
                        <BarChart3 className="h-20 w-20 text-purple-400 relative z-10 animate-pulse" />
                      </div>
                      <p className="text-2xl font-semibold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
                        {searchQuery ? 'No quizzes found' : 'No quizzes yet'}
                      </p>
                      <p className="text-muted-foreground">
                        {searchQuery ? 'Try adjusting your search query' : 'Check back later for divine challenges'}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-6">
                    {filteredQuizzes.map((quiz) => (
                      <div key={quiz.id} className="relative group">
                        <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300" />
                        <div className="relative">
                          <QuizCard
                            quiz={quiz}
                            isOverlord={isOverlord}
                            onDelete={loadQuizzes}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
    </PostDataProvider>
  );
}
