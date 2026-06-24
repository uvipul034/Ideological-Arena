import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { postsApi } from '@/db/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { FileText, Plus, Loader2 } from 'lucide-react';
import PostCard from '@/components/common/PostCard';
import { CreatePost } from '@/components/posts/CreatePost';
import type { Post } from '@/types';

export default function Posts() {
  const [approvedPosts, setApprovedPosts] = useState<Post[]>([]);
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadPosts();
  }, []);

  const loadPosts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      setUserId(user.id);

      const [approved, myPostsData] = await Promise.all([
        postsApi.getApproved(50),
        postsApi.getByUserId(user.id)
      ]);

      setApprovedPosts(approved);
      setMyPosts(myPostsData);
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
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 xl:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <Card className="shadow-glow">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl glow-primary flex items-center gap-2">
                  <FileText className="h-6 w-6" />
                  Community Posts
                </CardTitle>
                <CardDescription>
                  Share your thoughts with the community
                </CardDescription>
              </div>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Post
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create New Post</DialogTitle>
                    <DialogDescription>
                      Your post will be reviewed by an admin before being published
                    </DialogDescription>
                  </DialogHeader>
                  <CreatePost
                    userId={userId}
                    onSuccess={() => { setDialogOpen(false); loadPosts(); }}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
        </Card>

        {myPosts.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>My Posts ({myPosts.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {myPosts.map((post) => (
                  <PostCard key={post.id} post={post} showStatus={true} onDelete={loadPosts} />
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Approved Posts</CardTitle>
            <CardDescription>Posts approved by admins</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[600px]">
              {approvedPosts.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No posts yet</p>
                  <p className="text-sm mt-1">Be the first to create one!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {approvedPosts.map((post) => (
                    <PostCard key={post.id} post={post} onDelete={loadPosts} />
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
