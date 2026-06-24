export interface Option {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
  withCount?: boolean;
}

export type QuadrantType = 'DDS' | 'PNS' | 'CML' | 'MV';
export type UserRole = 'user' | 'admin';
export type BountyStatus = 'active' | 'claimed' | 'completed' | 'cancelled';
export type PostStatus = 'pending' | 'approved' | 'rejected';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type MediaType = 'image' | 'audio' | 'video' | 'document' | 'none';
export type VerificationBadge = 'green' | 'blue' | 'orange' | 'red';
export type ReactionType = 'like' | 'love' | 'laugh' | 'wow' | 'sad' | 'angry';
export type NotificationType = 'like' | 'comment' | 'mention' | 'follow' | 'post_approved' | 'post_rejected' | 'system';
export type AnnouncementType = 'info' | 'warning' | 'success' | 'error';
export type BadgeType = 'early_adopter' | 'top_contributor' | 'verified' | 'moderator' | 'expert' | 'helpful' | 'creative' | 'consistent';

export interface Profile {
  id: string;
  username: string;
  email: string | null;
  role: UserRole;
  avatar_url: string | null;
  bio: string | null;
  verification_badge: VerificationBadge | null;
  status_message: string | null;
  status_audio_url: string | null;
  status_updated_at: string | null;
  last_seen: string | null;
  is_online: boolean;
  reputation?: number;
  posts_count?: number;
  comments_count?: number;
  created_at: string;
  updated_at: string;
}

export interface UserClassification {
  id: string;
  user_id: string;
  quadrant: QuadrantType;
  score: number;
  quiz_data: any;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  user_id: string;
  action_type: string;
  description: string | null;
  metadata: any;
  created_at: string;
  profile?: Profile;
  classification?: UserClassification;
}

export interface Bounty {
  id: string;
  title: string;
  description: string | null;
  reward: number;
  status: BountyStatus;
  created_by: string;
  claimed_by: string | null;
  created_at: string;
  completed_at: string | null;
  creator?: Profile;
  claimer?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string | null;
  type: string | null;
  read: boolean;
  created_at: string;
}

export interface Post {
  id: string;
  user_id: string;
  title: string;
  content: string;
  status: PostStatus;
  approved_by: string | null;
  media_type?: MediaType;
  media_url?: string | null;
  thumbnail_url?: string | null;
  is_pinned?: boolean;
  is_featured?: boolean;
  view_count?: number;
  created_at: string;
  updated_at: string;
  profile?: Profile;
  approver?: Profile;
  media?: PostMedia[];
  likes_count?: number;
  comments_count?: number;
  reposts_count?: number;
  reactions_count?: number;
  is_liked?: boolean;
  is_reposted?: boolean;
  is_bookmarked?: boolean;
}

export interface PostMedia {
  id: string;
  post_id: string;
  media_type: MediaType;
  media_url: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  duration: number | null;
  thumbnail_url: string | null;
  created_at: string;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  parent_id: string | null;
  content: string;
  created_at: string;
  updated_at: string;
  profile?: Profile;
  likes_count?: number;
  replies_count?: number;
  is_liked?: boolean;
  replies?: Comment[];
}

export interface PostLike {
  id: string;
  post_id: string;
  user_id: string;
  created_at: string;
}

export interface CommentLike {
  id: string;
  comment_id: string;
  user_id: string;
  created_at: string;
}

export interface Repost {
  id: string;
  post_id: string;
  user_id: string;
  comment: string | null;
  created_at: string;
  profile?: Profile;
  post?: Post;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  assigned_to: string;
  assigned_by: string;
  status: TaskStatus;
  priority: string;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  assignee?: Profile;
  assigner?: Profile;
}

export interface UserSettings {
  user_id: string;
  theme: string;
  notifications_enabled: boolean;
  email_notifications: boolean;
  privacy_profile_public: boolean;
  privacy_show_activity: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminAuditLog {
  id: string;
  admin_id: string;
  action_type: string;
  target_type: string | null;
  target_id: string | null;
  details: any;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  admin?: Profile;
}

export interface MediaFile {
  id: string;
  user_id: string;
  file_name: string;
  file_type: MediaType;
  file_size: number;
  storage_path: string;
  mime_type: string;
  duration: number | null;
  metadata: any;
  created_at: string;
  profile?: Profile;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_type: string;
  title: string;
  description: string | null;
  icon: string | null;
  points: number;
  earned_at: string;
}

export interface UserSession {
  id: string;
  user_id: string;
  session_token: string;
  ip_address: string | null;
  user_agent: string | null;
  last_activity: string;
  expires_at: string;
  created_at: string;
}

export interface ClassificationData {
  quadrant: QuadrantType;
  count: number;
}

export interface ActivityLogEntry {
  id: string;
  user_id: string;
  timestamp: Date;
  username: string;
  quadrant: QuadrantType;
  action: string;
}

export interface QuadrantInfo {
  name: string;
  fullName: string;
  color: string;
  description: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: QuizOption[];
}

export interface QuizOption {
  text: string;
  quadrant: QuadrantType;
  weight: number;
}

export interface AdminStats {
  total_users: number;
  total_posts: number;
  pending_posts: number;
  approved_posts: number;
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  total_activities: number;
  total_bounties: number;
  active_bounties: number;
  total_media_files?: number;
  total_achievements?: number;
}

export type QuizType = 'poll' | 'debate';

export interface Quiz {
  id: string;
  created_by: string;
  title: string;
  question: string;
  quiz_type: QuizType;
  options: string[] | null;
  max_words: number;
  created_at: string;
  is_active: boolean;
  creator?: Profile;
}

export interface QuizResponse {
  id: string;
  quiz_id: string;
  user_id: string;
  response_text: string | null;
  selected_option: string | null;
  created_at: string;
  user?: Profile;
}

export interface QuizStats {
  total_responses: number;
  poll_results?: Record<string, number>;
}

export interface QuizSubmission {
  id: string;
  user_id: string;
  responses: any;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  profile?: {
    id: string;
    username: string;
    avatar_url?: string;
  };
  classification?: {
    quadrant: QuadrantType;
    score: number;
  };
}

export interface Reaction {
  id: string;
  post_id: string;
  user_id: string;
  reaction_type: ReactionType;
  created_at: string;
  profile?: Profile;
}

export interface Bookmark {
  id: string;
  post_id: string;
  user_id: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: AnnouncementType;
  is_active: boolean;
  created_by: string;
  created_at: string;
  expires_at?: string | null;
  creator?: Profile;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_type: BadgeType;
  earned_at: string;
}

