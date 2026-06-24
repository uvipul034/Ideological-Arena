/*
# Social Features, Polls, Reactions & Enhanced Interactions

## 1. Plain English Explanation
This migration adds comprehensive social features:
- Followers/Following system with auto-follow admin
- Emoji reactions on posts and activities
- Weekly polls and voting system
- Waves/Hi interactions between users
- Enhanced user preferences (fonts, display, etc.)
- Post attachments (images, audio, video, documents)

## 2. New Tables

### user_follows
- `id` (uuid, primary key) - Follow relationship identifier
- `follower_id` (uuid, references profiles) - User who follows
- `following_id` (uuid, references profiles) - User being followed
- `created_at` (timestamptz, default now()) - When follow occurred

### post_reactions
- `id` (uuid, primary key) - Reaction identifier
- `post_id` (uuid, references posts) - Post being reacted to
- `user_id` (uuid, references profiles) - User who reacted
- `emoji` (text) - Emoji used (👍, ❤️, 😂, 🎉, etc.)
- `created_at` (timestamptz, default now()) - When reaction occurred

### polls
- `id` (uuid, primary key) - Poll identifier
- `created_by` (uuid, references profiles) - Poll creator
- `title` (text) - Poll question
- `description` (text) - Poll description
- `options` (jsonb) - Poll options array
- `ends_at` (timestamptz) - Poll end time
- `is_active` (boolean, default true) - Poll status
- `created_at` (timestamptz, default now()) - Creation time

### poll_votes
- `id` (uuid, primary key) - Vote identifier
- `poll_id` (uuid, references polls) - Poll being voted on
- `user_id` (uuid, references profiles) - User who voted
- `option_index` (integer) - Selected option index
- `created_at` (timestamptz, default now()) - When vote occurred

### user_waves
- `id` (uuid, primary key) - Wave identifier
- `from_user_id` (uuid, references profiles) - User sending wave
- `to_user_id` (uuid, references profiles) - User receiving wave
- `wave_type` (text) - Type: wave, hi, emoji
- `emoji` (text) - Emoji if type is emoji
- `created_at` (timestamptz, default now()) - When wave sent

### post_attachments
- `id` (uuid, primary key) - Attachment identifier
- `post_id` (uuid, references posts) - Post with attachment
- `media_file_id` (uuid, references media_files) - Attached media file
- `created_at` (timestamptz, default now()) - When attached

### user_preferences
- `user_id` (uuid, primary key, references profiles) - User identifier
- `font_family` (text, default 'inter') - Font choice
- `font_size` (text, default 'medium') - Font size
- `display_density` (text, default 'comfortable') - UI density
- `animation_speed` (text, default 'normal') - Animation speed
- `color_scheme` (text, default 'purple') - Color scheme
- `language` (text, default 'en') - Language preference
- `timezone` (text, default 'UTC') - Timezone
- `auto_play_media` (boolean, default true) - Auto-play videos
- `show_reactions` (boolean, default true) - Show reactions
- `enable_sounds` (boolean, default true) - UI sounds
- `created_at` (timestamptz, default now()) - Creation time
- `updated_at` (timestamptz, default now()) - Last update time

## 3. Security Changes
- Follows: Users can manage own follows, view all public follows
- Reactions: Users can add/remove own reactions, view all
- Polls: Creator and admins can manage, all can vote once
- Waves: Users can send/receive waves, view own waves
- Attachments: Linked to post permissions
- Preferences: Users manage own preferences

## 4. Notes
- First user (admin) is auto-followed by all new users
- Users can only vote once per poll
- Reactions are limited to predefined emojis
- Waves create notifications
- Preferences sync across devices
*/

-- Create user_follows table
CREATE TABLE IF NOT EXISTS user_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  following_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(follower_id, following_id),
  CHECK (follower_id != following_id)
);

CREATE INDEX IF NOT EXISTS idx_user_follows_follower ON user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following ON user_follows(following_id);

-- Create post_reactions table
CREATE TABLE IF NOT EXISTS post_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  emoji text NOT NULL CHECK (emoji IN ('👍', '❤️', '😂', '🎉', '🔥', '👏', '💯', '🚀')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(post_id, user_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_post_reactions_post ON post_reactions(post_id);
CREATE INDEX IF NOT EXISTS idx_post_reactions_user ON post_reactions(user_id);

-- Create polls table
CREATE TABLE IF NOT EXISTS polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  ends_at timestamptz NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_polls_created_by ON polls(created_by);
CREATE INDEX IF NOT EXISTS idx_polls_is_active ON polls(is_active);
CREATE INDEX IF NOT EXISTS idx_polls_ends_at ON polls(ends_at);

-- Create poll_votes table
CREATE TABLE IF NOT EXISTS poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid REFERENCES polls(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  option_index integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(poll_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_poll_votes_poll ON poll_votes(poll_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_user ON poll_votes(user_id);

-- Create user_waves table
CREATE TABLE IF NOT EXISTS user_waves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  to_user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  wave_type text NOT NULL CHECK (wave_type IN ('wave', 'hi', 'emoji')),
  emoji text,
  created_at timestamptz DEFAULT now(),
  CHECK (from_user_id != to_user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_waves_from ON user_waves(from_user_id);
CREATE INDEX IF NOT EXISTS idx_user_waves_to ON user_waves(to_user_id);

-- Create post_attachments table
CREATE TABLE IF NOT EXISTS post_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  media_file_id uuid REFERENCES media_files(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_post_attachments_post ON post_attachments(post_id);

-- Create user_preferences table
CREATE TABLE IF NOT EXISTS user_preferences (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  font_family text DEFAULT 'inter',
  font_size text DEFAULT 'medium',
  display_density text DEFAULT 'comfortable',
  animation_speed text DEFAULT 'normal',
  color_scheme text DEFAULT 'purple',
  language text DEFAULT 'en',
  timezone text DEFAULT 'UTC',
  auto_play_media boolean DEFAULT true,
  show_reactions boolean DEFAULT true,
  enable_sounds boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE user_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_waves ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- User follows policies
CREATE POLICY "Users can view all follows" ON user_follows
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create own follows" ON user_follows
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can delete own follows" ON user_follows
  FOR DELETE TO authenticated USING (auth.uid() = follower_id);

-- Post reactions policies
CREATE POLICY "Users can view all reactions" ON post_reactions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can add reactions" ON post_reactions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove own reactions" ON post_reactions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Polls policies
CREATE POLICY "Users can view active polls" ON polls
  FOR SELECT TO authenticated USING (is_active = true OR created_by = auth.uid() OR is_admin(auth.uid()));

CREATE POLICY "Admins can create polls" ON polls
  FOR INSERT TO authenticated WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Creators and admins can update polls" ON polls
  FOR UPDATE TO authenticated USING (created_by = auth.uid() OR is_admin(auth.uid()));

-- Poll votes policies
CREATE POLICY "Users can view poll votes" ON poll_votes
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can vote once" ON poll_votes
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- User waves policies
CREATE POLICY "Users can view own waves" ON user_waves
  FOR SELECT TO authenticated USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

CREATE POLICY "Users can send waves" ON user_waves
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = from_user_id);

-- Post attachments policies
CREATE POLICY "Users can view attachments of visible posts" ON post_attachments
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can add attachments to own posts" ON post_attachments
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM posts WHERE id = post_id AND user_id = auth.uid())
  );

-- User preferences policies
CREATE POLICY "Users can view own preferences" ON user_preferences
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own preferences" ON user_preferences
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences" ON user_preferences
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Function to get first admin user
CREATE OR REPLACE FUNCTION get_first_admin()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT id FROM profiles WHERE role = 'admin' ORDER BY created_at ASC LIMIT 1;
$$;

-- Function to auto-follow admin on signup
CREATE OR REPLACE FUNCTION auto_follow_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  admin_id uuid;
BEGIN
  -- Get first admin
  admin_id := get_first_admin();
  
  -- If admin exists and new user is not admin, create follow
  IF admin_id IS NOT NULL AND NEW.id != admin_id THEN
    INSERT INTO user_follows (follower_id, following_id)
    VALUES (NEW.id, admin_id)
    ON CONFLICT DO NOTHING;
    
    -- Send notification to new user
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (NEW.id, 'Welcome! 👋', 'You are now following the admin. Explore The Ideological Arena!', 'welcome');
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger to auto-follow admin
CREATE TRIGGER trigger_auto_follow_admin
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_follow_admin();

-- Function to send wave notification
CREATE OR REPLACE FUNCTION notify_wave()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  from_username text;
  wave_message text;
BEGIN
  SELECT username INTO from_username FROM profiles WHERE id = NEW.from_user_id;
  
  wave_message := CASE NEW.wave_type
    WHEN 'wave' THEN from_username || ' waved at you! 👋'
    WHEN 'hi' THEN from_username || ' said Hi! 👋'
    WHEN 'emoji' THEN from_username || ' sent you ' || COALESCE(NEW.emoji, '😊')
    ELSE from_username || ' interacted with you!'
  END;
  
  INSERT INTO notifications (user_id, title, message, type)
  VALUES (NEW.to_user_id, 'New Interaction', wave_message, 'wave');
  
  RETURN NEW;
END;
$$;

-- Trigger for wave notifications
CREATE TRIGGER trigger_notify_wave
  AFTER INSERT ON user_waves
  FOR EACH ROW
  EXECUTE FUNCTION notify_wave();

-- Function to create user preferences on signup
CREATE OR REPLACE FUNCTION create_user_preferences()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Trigger to create preferences
CREATE TRIGGER trigger_create_user_preferences
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION create_user_preferences();

-- Function to get follower count
CREATE OR REPLACE FUNCTION get_follower_count(p_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
AS $$
  SELECT COUNT(*)::integer FROM user_follows WHERE following_id = p_user_id;
$$;

-- Function to get following count
CREATE OR REPLACE FUNCTION get_following_count(p_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
AS $$
  SELECT COUNT(*)::integer FROM user_follows WHERE follower_id = p_user_id;
$$;

-- Function to check if user follows another
CREATE OR REPLACE FUNCTION is_following(p_follower_id uuid, p_following_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_follows 
    WHERE follower_id = p_follower_id AND following_id = p_following_id
  );
$$;

-- Update trigger for user_preferences
CREATE TRIGGER update_user_preferences_updated_at
  BEFORE UPDATE ON user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();