import { supabase } from './supabase';
import type {
  Profile,
  UserClassification,
  Activity,
  Bounty,
  Notification,
  Post,
  PostMedia,
  Comment,
  Repost,
  Task,
  UserSettings,
  AdminStats,
  QuadrantType,
  BountyStatus,
  PostStatus,
  TaskStatus,
  MediaType
} from '@/types';

export const profilesApi = {
  getAll: async (): Promise<Profile[]> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    // Calculate online status based on last_seen (within last 5 minutes)
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
    
    const profiles = Array.isArray(data) ? data : [];
    return profiles.map(profile => ({
      ...profile,
      is_online: profile.last_seen ? new Date(profile.last_seen) > fiveMinutesAgo : false
    }));
  },

  getById: async (id: string): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  getCurrent: async (): Promise<Profile | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    return profilesApi.getById(user.id);
  },

  getStats: async (userId: string): Promise<{ sheeple_count: number; following_count: number; posts_count: number; classification: string | null }> => {
    const { data, error } = await supabase.rpc('get_user_stats', {
      p_user_id: userId
    });

    if (error) throw error;
    
    // RPC returns an array, get the first element
    const stats = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return stats || { sheeple_count: 0, following_count: 0, posts_count: 0, classification: null };
  },

  update: async (id: string, updates: Partial<Profile>): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  updateRole: async (id: string, role: 'user' | 'admin'): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .update({ role })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  uploadAvatar: async (userId: string, file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/avatar.${fileExt}`;

    // Delete old avatar if exists
    await supabase.storage.from('avatars').remove([fileName]);

    // Upload new avatar
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (uploadError) throw uploadError;

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(fileName);

    // Update profile with new avatar URL
    await profilesApi.update(userId, { avatar_url: publicUrl });

    return publicUrl;
  },

  deleteAvatar: async (userId: string): Promise<void> => {
    const profile = await profilesApi.getById(userId);
    if (!profile?.avatar_url) return;

    // Extract file path from URL
    const urlParts = profile.avatar_url.split('/avatars/');
    if (urlParts.length > 1) {
      const filePath = urlParts[1];
      await supabase.storage.from('avatars').remove([filePath]);
    }

    // Update profile to remove avatar URL
    await profilesApi.update(userId, { avatar_url: null });
  },

  updateStatus: async (
    userId: string,
    statusMessage: string | null,
    statusAudioUrl: string | null
  ): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        status_message: statusMessage,
        status_audio_url: statusAudioUrl,
        status_updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  updateOnlineStatus: async (userId: string, isOnline: boolean): Promise<void> => {
    const { error } = await supabase
      .from('profiles')
      .update({
        is_online: isOnline,
        last_seen: new Date().toISOString()
      })
      .eq('id', userId);

    if (error) throw error;
  },

  getOverlord: async (): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'admin')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  }
};

export const followsApi = {
  // Check if current user is following another user
  isFollowing: async (followerId: string, followingId: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('user_follows')
      .select('id')
      .eq('follower_id', followerId)
      .eq('following_id', followingId)
      .maybeSingle();

    if (error) throw error;
    return !!data;
  },

  // Follow a user
  follow: async (followerId: string, followingId: string): Promise<void> => {
    const { error } = await supabase
      .from('user_follows')
      .insert({ follower_id: followerId, following_id: followingId });

    if (error) throw error;
  },

  // Unfollow a user
  unfollow: async (followerId: string, followingId: string): Promise<void> => {
    const { error } = await supabase
      .from('user_follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', followingId);

    if (error) throw error;
  },

  // Get all followers (Sheeple) of a user
  getFollowers: async (userId: string): Promise<Profile[]> => {
    const { data, error } = await supabase
      .from('user_follows')
      .select('follower:profiles!follower_id(*)')
      .eq('following_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data.map((item: any) => item.follower).filter(Boolean) : [];
  },

  // Get all users that a user is following
  getFollowing: async (userId: string): Promise<Profile[]> => {
    const { data, error } = await supabase
      .from('user_follows')
      .select('following:profiles!following_id(*)')
      .eq('follower_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data.map((item: any) => item.following).filter(Boolean) : [];
  }
};

export const classificationsApi = {
  getAll: async (): Promise<UserClassification[]> => {
    const { data, error } = await supabase
      .from('user_classifications')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  getByUserId: async (userId: string): Promise<UserClassification | null> => {
    const { data, error } = await supabase
      .from('user_classifications')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  getByQuadrant: async (quadrant: QuadrantType): Promise<UserClassification[]> => {
    const { data, error } = await supabase
      .from('user_classifications')
      .select('*')
      .eq('quadrant', quadrant)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  create: async (
    userId: string,
    quadrant: QuadrantType,
    score: number,
    quizData: any
  ): Promise<UserClassification | null> => {
    const { data, error } = await supabase
      .from('user_classifications')
      .insert({
        user_id: userId,
        quadrant,
        score,
        quiz_data: quizData
      })
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  update: async (
    userId: string,
    quadrant: QuadrantType,
    score: number,
    quizData: any
  ): Promise<UserClassification | null> => {
    const { data, error } = await supabase
      .from('user_classifications')
      .update({
        quadrant,
        score,
        quiz_data: quizData
      })
      .eq('user_id', userId)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  getStats: async (): Promise<{ quadrant: QuadrantType; count: number }[]> => {
    const { data, error } = await supabase
      .from('user_classifications')
      .select('quadrant');

    if (error) throw error;

    const stats: Record<QuadrantType, number> = {
      DDS: 0,
      PNS: 0,
      CML: 0,
      MV: 0
    };

    (data || []).forEach((item: any) => {
      if (item.quadrant) {
        stats[item.quadrant as QuadrantType]++;
      }
    });

    return Object.entries(stats).map(([quadrant, count]) => ({
      quadrant: quadrant as QuadrantType,
      count
    }));
  }
};

export const activitiesApi = {
  getAll: async (limit = 50): Promise<Activity[]> => {
    const { data, error } = await supabase
      .from('activities')
      .select(`
        *,
        profile:profiles(*)
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  getByUserId: async (userId: string, limit = 50): Promise<Activity[]> => {
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  create: async (
    userId: string,
    actionType: string,
    description: string,
    metadata?: any
  ): Promise<Activity | null> => {
    const { data, error } = await supabase
      .from('activities')
      .insert({
        user_id: userId,
        action_type: actionType,
        description,
        metadata: metadata || {}
      })
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  }
};

export const bountiesApi = {
  getAll: async (): Promise<Bounty[]> => {
    const { data, error } = await supabase
      .from('bounties')
      .select(`
        *,
        creator:created_by(username, avatar_url),
        claimer:claimed_by(username, avatar_url)
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  getActive: async (): Promise<Bounty[]> => {
    const { data, error } = await supabase
      .from('bounties')
      .select(`
        *,
        creator:created_by(username, avatar_url)
      `)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  create: async (
    createdBy: string,
    title: string,
    description: string,
    reward: number
  ): Promise<Bounty | null> => {
    const { data, error } = await supabase
      .from('bounties')
      .insert({
        created_by: createdBy,
        title,
        description,
        reward
      })
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  updateStatus: async (
    id: string,
    status: BountyStatus,
    claimedBy?: string
  ): Promise<Bounty | null> => {
    const updates: any = { status };
    if (claimedBy) updates.claimed_by = claimedBy;
    if (status === 'completed') updates.completed_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('bounties')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  }
};

export const notificationsApi = {
  getByUserId: async (userId: string): Promise<Notification[]> => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  getUnreadCount: async (userId: string): Promise<number> => {
    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('read', false);

    if (error) throw error;
    return count || 0;
  },

  create: async (
    userId: string,
    title: string,
    message: string,
    type?: string
  ): Promise<Notification | null> => {
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        title,
        message,
        type: type || 'info'
      })
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  markAsRead: async (id: string): Promise<Notification | null> => {
    const { data, error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  markAllAsRead: async (userId: string): Promise<void> => {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId)
      .eq('read', false);

    if (error) throw error;
  },

  delete: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};

export const postsApi = {
  getAll: async (): Promise<Post[]> => {
    const { data, error } = await supabase
      .from('posts')
      .select(`
        *,
        profile:profiles!posts_user_id_fkey(username, avatar_url),
        approver:profiles!posts_approved_by_fkey(username)
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  getApproved: async (limit = 50): Promise<Post[]> => {
    const { data, error } = await supabase
      .from('posts')
      .select(`
        *,
        profile:profiles!posts_user_id_fkey(id, username, avatar_url, role, verification_badge),
        media:post_media(*),
        likes_count:post_likes(count),
        comments_count:comments(count),
        reactions_count:post_reactions(count)
      `)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    
    // Transform the data to include counts
    const posts = Array.isArray(data) ? data.map((post: any) => ({
      ...post,
      likes_count: post.likes_count?.[0]?.count || 0,
      comments_count: post.comments_count?.[0]?.count || 0,
      reactions_count: post.reactions_count?.[0]?.count || 0
    })) : [];
    
    return posts;
  },

  getPending: async (): Promise<Post[]> => {
    const { data, error } = await supabase
      .from('posts')
      .select(`
        *,
        profile:profiles!posts_user_id_fkey(username, avatar_url, role),
        media:post_media(*)
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  getByUserId: async (userId: string): Promise<Post[]> => {
    const { data, error } = await supabase
      .from('posts')
      .select(`
        *,
        media:post_media(*)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  create: async (
    userId: string,
    title: string,
    content: string
  ): Promise<Post | null> => {
    const { data, error } = await supabase
      .from('posts')
      .insert({
        user_id: userId,
        title,
        content
      })
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  update: async (
    id: string,
    title: string,
    content: string
  ): Promise<Post | null> => {
    const { data, error } = await supabase
      .from('posts')
      .update({ title, content })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  moderate: async (
    postId: string,
    status: PostStatus,
    adminId: string
  ): Promise<void> => {
    const { error } = await supabase.rpc('moderate_post', {
      post_id: postId,
      new_status: status,
      admin_id: adminId
    });

    if (error) throw error;
  },

  delete: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};

export const tasksApi = {
  getAll: async (): Promise<Task[]> => {
    const { data, error } = await supabase
      .from('tasks')
      .select(`
        *,
        assignee:profiles!tasks_assigned_to_fkey(username, avatar_url),
        assigner:profiles!tasks_assigned_by_fkey(username)
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  getByUserId: async (userId: string): Promise<Task[]> => {
    const { data, error } = await supabase
      .from('tasks')
      .select(`
        *,
        assigner:profiles!tasks_assigned_by_fkey(username)
      `)
      .eq('assigned_to', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  assign: async (
    title: string,
    description: string,
    userId: string,
    adminId: string,
    priority: string = 'medium',
    dueDate?: string
  ): Promise<string> => {
    const { data, error } = await supabase.rpc('assign_task', {
      task_title: title,
      task_description: description,
      user_id: userId,
      admin_id: adminId,
      task_priority: priority,
      task_due_date: dueDate || null
    });

    if (error) throw error;
    return data;
  },

  updateStatus: async (
    id: string,
    status: TaskStatus
  ): Promise<Task | null> => {
    const updates: any = { status };
    if (status === 'completed') updates.completed_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  delete: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};

export const settingsApi = {
  get: async (userId: string): Promise<UserSettings | null> => {
    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  update: async (
    userId: string,
    settings: Partial<UserSettings>
  ): Promise<UserSettings | null> => {
    const { data, error } = await supabase
      .from('user_settings')
      .upsert({
        user_id: userId,
        ...settings
      })
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  }
};

export const adminApi = {
  getStats: async (): Promise<AdminStats> => {
    const { data, error } = await supabase.rpc('get_admin_stats');

    if (error) throw error;
    return data;
  },

  assignQuadrant: async (userId: string, quadrant: QuadrantType, score: number = 0): Promise<void> => {
    const { error } = await supabase.rpc('admin_assign_quadrant', {
      p_user_id: userId,
      p_quadrant: quadrant,
      p_score: score
    });

    if (error) throw error;
  },

  assignVerificationBadge: async (userId: string, badge: 'green' | 'blue' | 'orange' | 'red' | null): Promise<void> => {
    const { error } = await supabase
      .from('profiles')
      .update({ verification_badge: badge })
      .eq('id', userId);

    if (error) throw error;
  },

  removeUser: async (userId: string): Promise<void> => {
    const { error } = await supabase.rpc('admin_remove_user', {
      p_user_id: userId
    });

    if (error) throw error;
  }
};

export const mediaApi = {
  uploadMedia: async (
    file: File,
    bucket: 'media-images' | 'media-audio' | 'media-video' | 'media-documents'
  ): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return publicUrl;
  },

  deleteMedia: async (url: string): Promise<void> => {
    const urlParts = url.split('/storage/v1/object/public/');
    if (urlParts.length < 2) return;

    const [bucket, ...pathParts] = urlParts[1].split('/');
    const filePath = pathParts.join('/');

    await supabase.storage.from(bucket).remove([filePath]);
  },

  addPostMedia: async (postId: string, mediaData: Omit<PostMedia, 'id' | 'post_id' | 'created_at'>): Promise<PostMedia | null> => {
    const { data, error } = await supabase
      .from('post_media')
      .insert({ post_id: postId, ...mediaData })
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  getPostMedia: async (postId: string): Promise<PostMedia[]> => {
    const { data, error } = await supabase
      .from('post_media')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  deletePostMedia: async (mediaId: string): Promise<void> => {
    const { error } = await supabase
      .from('post_media')
      .delete()
      .eq('id', mediaId);

    if (error) throw error;
  }
};

export const commentsApi = {
  create: async (postId: string, content: string, parentId?: string): Promise<Comment | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('comments')
      .insert({
        post_id: postId,
        user_id: user.id,
        content,
        parent_id: parentId || null
      })
      .select('*, profile:profiles(*)')
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  getByPostId: async (postId: string): Promise<Comment[]> => {
    const { data, error } = await supabase
      .from('comments')
      .select('*, profile:profiles(*)')
      .eq('post_id', postId)
      .is('parent_id', null)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  getReplies: async (commentId: string): Promise<Comment[]> => {
    const { data, error } = await supabase
      .from('comments')
      .select('*, profile:profiles(*)')
      .eq('parent_id', commentId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  update: async (commentId: string, content: string): Promise<Comment | null> => {
    const { data, error } = await supabase
      .from('comments')
      .update({ content, updated_at: new Date().toISOString() })
      .eq('id', commentId)
      .select('*, profile:profiles(*)')
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  delete: async (commentId: string): Promise<void> => {
    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId);

    if (error) throw error;
  },

  toggleLike: async (commentId: string): Promise<boolean> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase.rpc('toggle_comment_like', {
      p_comment_id: commentId,
      p_user_id: user.id
    });

    if (error) throw error;
    return data;
  }
};

export const likesApi = {
  togglePostLike: async (postId: string): Promise<boolean> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase.rpc('toggle_post_like', {
      p_post_id: postId,
      p_user_id: user.id
    });

    if (error) throw error;
    return data;
  },

  getPostLikes: async (postId: string): Promise<number> => {
    const { count, error } = await supabase
      .from('post_likes')
      .select('*', { count: 'exact', head: true })
      .eq('post_id', postId);

    if (error) throw error;
    return count || 0;
  },

  isPostLiked: async (postId: string): Promise<boolean> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { data, error } = await supabase
      .from('post_likes')
      .select('id')
      .eq('post_id', postId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) throw error;
    return !!data;
  },

  // Batch check if posts are liked by current user
  arePostsLiked: async (postIds: string[]): Promise<Record<string, boolean>> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || postIds.length === 0) return {};

    const { data, error } = await supabase
      .from('post_likes')
      .select('post_id')
      .eq('user_id', user.id)
      .in('post_id', postIds);

    if (error) throw error;
    
    const likedPosts: Record<string, boolean> = {};
    postIds.forEach(id => likedPosts[id] = false);
    data?.forEach(like => likedPosts[like.post_id] = true);
    
    return likedPosts;
  }
};

export const repostsApi = {
  create: async (postId: string, comment?: string): Promise<Repost | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('reposts')
      .insert({
        post_id: postId,
        user_id: user.id,
        comment: comment || null
      })
      .select('*, profile:profiles(*), post:posts(*, profile:profiles(*))')
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  delete: async (postId: string): Promise<void> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('reposts')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', user.id);

    if (error) throw error;
  },

  getByUserId: async (userId: string, limit = 20): Promise<Repost[]> => {
    const { data, error } = await supabase
      .from('reposts')
      .select('*, profile:profiles(*), post:posts(*, profile:profiles(*))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  isReposted: async (postId: string): Promise<boolean> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { data, error } = await supabase
      .from('reposts')
      .select('id')
      .eq('post_id', postId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) throw error;
    return !!data;
  }
};

export const reactionsApi = {
  add: async (postId: string, emoji: string): Promise<void> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('post_reactions')
      .insert({
        post_id: postId,
        user_id: user.id,
        emoji
      });

    if (error) throw error;
  },

  remove: async (postId: string): Promise<void> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('post_reactions')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', user.id);

    if (error) throw error;
  },

  getByPostId: async (postId: string): Promise<any[]> => {
    const { data, error } = await supabase
      .from('post_reactions')
      .select('*, profile:profiles(username, avatar_url)')
      .eq('post_id', postId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  getUserReaction: async (postId: string): Promise<string | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('post_reactions')
      .select('emoji')
      .eq('post_id', postId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) throw error;
    return data?.emoji || null;
  }
};

export const quizzesApi = {
  async getAll() {
    const { data, error } = await supabase
      .from('quizzes')
      .select(`
        *,
        creator:profiles!quizzes_created_by_fkey(*)
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('quizzes')
      .select(`
        *,
        creator:profiles!quizzes_created_by_fkey(*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async create(quiz: {
    title: string;
    question: string;
    quiz_type: 'poll' | 'debate';
    options?: string[];
    max_words?: number;
  }) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('quizzes')
      .insert({
        created_by: user.id,
        title: quiz.title,
        question: quiz.question,
        quiz_type: quiz.quiz_type,
        options: quiz.options || null,
        max_words: quiz.max_words || 150
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('quizzes')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async getResponses(quizId: string) {
    const { data, error } = await supabase
      .from('quiz_responses')
      .select(`
        *,
        user:profiles!quiz_responses_user_id_fkey(*)
      `)
      .eq('quiz_id', quizId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  async submitResponse(response: {
    quiz_id: string;
    response_text?: string;
    selected_option?: string;
  }) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('quiz_responses')
      .insert({
        quiz_id: response.quiz_id,
        user_id: user.id,
        response_text: response.response_text || null,
        selected_option: response.selected_option || null
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async hasUserResponded(quizId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { data, error } = await supabase
      .rpc('has_user_responded', {
        quiz_uuid: quizId,
        user_uuid: user.id
      });

    if (error) throw error;
    return data || false;
  },

  async getStats(quizId: string) {
    const { data, error } = await supabase
      .rpc('get_quiz_stats', {
        quiz_uuid: quizId
      });

    if (error) throw error;
    return data;
  }
};

export const quizSubmissionsApi = {
  async getAll() {
    // First get all submissions with profiles (specify the FK to avoid ambiguity)
    const { data: submissions, error: submissionsError } = await supabase
      .from('quiz_submissions')
      .select(`
        *,
        profile:profiles!quiz_submissions_user_id_fkey(id, username, avatar_url)
      `)
      .order('created_at', { ascending: false });

    if (submissionsError) throw submissionsError;
    if (!Array.isArray(submissions)) return [];

    // Then get classifications for all users
    const userIds = submissions.map(s => s.user_id);
    if (userIds.length === 0) return [];
    
    const { data: classifications, error: classError } = await supabase
      .from('user_classifications')
      .select('user_id, quadrant, score')
      .in('user_id', userIds);

    if (classError) throw classError;

    // Merge classifications into submissions
    const classMap = new Map(
      (classifications || []).map(c => [c.user_id, c])
    );

    return submissions.map(sub => ({
      ...sub,
      classification: classMap.get(sub.user_id) || null
    }));
  },

  async getByUserId(userId: string) {
    const { data, error } = await supabase
      .from('quiz_submissions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  async create(submission: { user_id: string; responses: any }) {
    const { data, error } = await supabase
      .from('quiz_submissions')
      .insert(submission)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateStatus(submissionId: string, status: 'pending' | 'approved' | 'rejected') {
    const { data, error } = await supabase
      .from('quiz_submissions')
      .update({ status })
      .eq('id', submissionId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

// Bookmarks API
export const bookmarksApi = {
  async add(postId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('bookmarks')
      .insert({ post_id: postId, user_id: user.id })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async remove(postId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', user.id);

    if (error) throw error;
  },

  async getByUser() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('bookmarks')
      .select('*, post:posts(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }
};

// Announcements API
export const announcementsApi = {
  async getActive() {
    const { data, error } = await supabase
      .from('announcements')
      .select('*, creator:profiles!announcements_created_by_fkey(*)')
      .eq('is_active', true)
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async create(announcement: { title: string; content: string; type: string; expires_at?: string }) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('announcements')
      .insert({ ...announcement, created_by: user.id })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deactivate(announcementId: string) {
    const { error } = await supabase
      .from('announcements')
      .update({ is_active: false })
      .eq('id', announcementId);

    if (error) throw error;
  }
};

// User Badges API
export const badgesApi = {
  async getByUser(userId: string) {
    const { data, error } = await supabase
      .from('user_badges')
      .select('*')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false});

    if (error) throw error;
    return data || [];
  },

  async award(userId: string, badgeType: string) {
    const { data, error } = await supabase
      .from('user_badges')
      .insert({ user_id: userId, badge_type: badgeType })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};


