import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { postsApi, profilesApi, quizzesApi } from '@/db/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  Upload, Loader2, Pin, Sparkles, MessageSquare,
  BarChart3, Search, SortAsc, TrendingUp, Radio
} from 'lucide-react';
import PostCard from '@/components/common/PostCard';
import QuizCard from '@/components/common/QuizCard';
import CreateQuizDialog from '@/components/common/CreateQuizDialog';
import JEEQuizManagement from '@/components/sunnight/JEEQuizManagement';
import { RealityInjectionFeed } from '@/components/sunnight/RealityInjectionFeed';
import { RealityInjectionAdmin } from '@/components/sunnight/RealityInjectionAdmin';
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
      <div className="min-h-screen bg-background relative overflow-hidden pb-16">
        {/* Premium background accents */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute top-1/2 -left-24 w-80 h-80 rounded-full bg-secondary/5 blur-3xl" />
        </div>

        <div className="max-w-4xl mx-auto px-4 xl:px-6 pt-10 pb-16 relative z-10">
          {/* ── Refined Header ── */}
          <div className="mb-10 text-center">
            <div className="inline-flex items-center gap-3 mb-3">
              <Sparkles className="h-6 w-6 text-secondary" />
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight gradient-text">SunNight</h1>
              <Sparkles className="h-6 w-6 text-secondary" />
            </div>
            <p className="text-muted-foreground text-base max-w-xl mx-auto text-pretty leading-relaxed">
              A space where ideas shine — explore, debate, and connect.
            </p>
            <div className="teal-divider mt-6 max-w-xs mx-auto" />
          </div>

          {/* ── Tabs ── */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-8 h-11 bg-muted/60 border border-border rounded-xl">
              <TabsTrigger
                value="posts"
                className="gap-2 rounded-lg text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all duration-200"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Posts</span>
              </TabsTrigger>
              <TabsTrigger
                value="quizzes"
                className="gap-2 rounded-lg text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all duration-200"
              >
                <BarChart3 className="h-4 w-4" />
                <span className="hidden sm:inline">JEE – Quizzes</span>
                <span className="sm:hidden">Quizzes</span>
              </TabsTrigger>
              <TabsTrigger
                value="reality"
                className="gap-2 rounded-lg text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all duration-200"
              >
                <Radio className="h-4 w-4" />
                <span className="hidden sm:inline">Reality Injection</span>
                <span className="sm:hidden">Reality</span>
              </TabsTrigger>
            </TabsList>

            {/* ── Posts Tab ── */}
            <TabsContent value="posts" className="space-y-6">
              {/* Search + Sort */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search posts…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-background border-border focus:border-primary/50 transition-colors h-10"
                  />
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    variant={sortBy === 'recent' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSortBy('recent')}
                    className="gap-1.5 h-10 px-4"
                  >
                    <SortAsc className="h-3.5 w-3.5" />Recent
                  </Button>
                  <Button
                    variant={sortBy === 'popular' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSortBy('popular')}
                    className="gap-1.5 h-10 px-4"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />Popular
                  </Button>
                </div>
              </div>

              {/* Admin create post */}
              {isOverlord && (
                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="w-full h-12 text-sm font-semibold gap-2 btn-elegant shadow-glow">
                      <Upload className="h-4 w-4" />
                      Share with the Community
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle className="text-xl">Create New Post</DialogTitle>
                      <DialogDescription>Share your thoughts, media, or insights</DialogDescription>
                    </DialogHeader>
                    <CreatePost
                      userId={userId}
                      autoApprove={isOverlord}
                      onSuccess={() => { setDialogOpen(false); loadPosts(); }}
                    />
                  </DialogContent>
                </Dialog>
              )}

              {/* Posts feed */}
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <Loader2 className="h-10 w-10 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">Loading posts…</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Pinned / Admin posts */}
                  {pinnedPosts.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="teal-divider flex-1" />
                        <div className="flex items-center gap-1.5 text-secondary text-sm font-semibold">
                          <Pin className="h-4 w-4" />Pinned
                        </div>
                        <div className="teal-divider flex-1" />
                      </div>
                      {pinnedPosts.map((post) => (
                        <div key={post.id} className="relative">
                          <div className="absolute -top-2 right-3 z-10">
                            <Badge className="bg-secondary/90 text-secondary-foreground border-0 shadow text-[11px]">
                              <Pin className="h-2.5 w-2.5 mr-1" />Pinned
                            </Badge>
                          </div>
                          <div className="ring-1 ring-secondary/20 rounded-2xl shadow-glow">
                            <PostCard post={post} onDelete={loadPosts} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Regular posts */}
                  {filteredPosts.length === 0 && pinnedPosts.length === 0 ? (
                    <div className="premium-card p-12 flex flex-col items-center gap-4">
                      <Sparkles className="h-12 w-12 text-primary/40" />
                      <p className="font-semibold text-foreground">
                        {searchQuery ? 'No matching posts' : 'No posts yet'}
                      </p>
                      <p className="text-sm text-muted-foreground text-center text-pretty">
                        {searchQuery ? 'Try a different search term' : 'Be the first to share something here.'}
                      </p>
                    </div>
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

            {/* ── Quizzes Tab ── */}
            <TabsContent value="quizzes" className="space-y-6">              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search quizzes, polls, debates…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-background border-border focus:border-primary/50 h-10"
                />
              </div>

              {isOverlord && (
                <div className="space-y-5">
                  <div className="premium-card p-5 space-y-1">
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-secondary" />
                      JEE – Just Erase Error
                    </h2>
                    <p className="text-sm text-muted-foreground text-pretty">
                      Create quizzes, polls, and debates. Review responses and assign quadrants with verification badges.
                    </p>
                  </div>
                  <CreateQuizDialog onQuizCreated={loadQuizzes} />
                  <JEEQuizManagement />

                  <div className="border-t border-border pt-6 mt-2">
                    <h3 className="text-base font-semibold mb-4 flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-primary" />Published Quizzes
                    </h3>
                    {loading ? (
                      <div className="flex justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : filteredQuizzes.length === 0 ? (
                      <div className="premium-card p-10 flex flex-col items-center gap-3">
                        <BarChart3 className="h-10 w-10 text-primary/30" />
                        <p className="text-sm text-muted-foreground">
                          {searchQuery ? 'No quizzes match your search' : 'No quizzes published yet'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {filteredQuizzes.map((quiz) => (
                          <QuizCard key={quiz.id} quiz={quiz} isOverlord={isOverlord} onDelete={loadQuizzes} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {!isOverlord && (
                loading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : filteredQuizzes.length === 0 ? (
                  <div className="premium-card p-10 flex flex-col items-center gap-3">
                    <BarChart3 className="h-10 w-10 text-primary/30" />
                    <p className="text-sm text-muted-foreground">
                      {searchQuery ? 'No quizzes match your search' : 'No quizzes available yet'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredQuizzes.map((quiz) => (
                      <QuizCard key={quiz.id} quiz={quiz} isOverlord={isOverlord} onDelete={loadQuizzes} />
                    ))}
                  </div>
                )
              )}
            </TabsContent>

            {/* ── Reality Injection Tab ── */}
            <TabsContent value="reality" className="space-y-6">
              {isOverlord && <RealityInjectionAdmin />}
              <RealityInjectionFeed />
            </TabsContent>

          </Tabs>
        </div>
      </div>
    </PostDataProvider>
  );
}
