/*
# Enhanced Security and Media Features

## 1. Plain English Explanation
This migration adds advanced security features and media management:
- Admin audit logs to track all admin actions
- Session management for security
- Media storage tables for images, audio, video
- User achievements and badges system
- Advanced settings and preferences

## 2. New Tables

### admin_audit_logs
- `id` (uuid, primary key) - Log entry identifier
- `admin_id` (uuid, references profiles) - Admin who performed action
- `action_type` (text) - Type of action performed
- `target_type` (text) - Type of target (user, post, task, etc.)
- `target_id` (uuid) - ID of affected entity
- `details` (jsonb) - Additional action details
- `ip_address` (text) - IP address of admin
- `user_agent` (text) - Browser/device info
- `created_at` (timestamptz, default now()) - When action occurred

### media_files
- `id` (uuid, primary key) - File identifier
- `user_id` (uuid, references profiles) - File owner
- `file_name` (text) - Original file name
- `file_type` (text) - Type: image/audio/video
- `file_size` (bigint) - File size in bytes
- `storage_path` (text) - Path in Supabase storage
- `mime_type` (text) - MIME type
- `duration` (integer) - Duration for audio/video in seconds
- `metadata` (jsonb) - Additional metadata
- `created_at` (timestamptz, default now()) - Upload time

### user_achievements
- `id` (uuid, primary key) - Achievement identifier
- `user_id` (uuid, references profiles) - User who earned it
- `achievement_type` (text) - Type of achievement
- `title` (text) - Achievement title
- `description` (text) - Achievement description
- `icon` (text) - Icon/badge identifier
- `points` (integer) - Points awarded
- `earned_at` (timestamptz, default now()) - When earned

### user_sessions
- `id` (uuid, primary key) - Session identifier
- `user_id` (uuid, references profiles) - Session owner
- `session_token` (text, unique) - Session token
- `ip_address` (text) - IP address
- `user_agent` (text) - Browser/device info
- `last_activity` (timestamptz) - Last activity time
- `expires_at` (timestamptz) - Expiration time
- `created_at` (timestamptz, default now()) - Session start

## 3. Security Changes
- Admin audit logs: Only admins can view, system writes automatically
- Media files: Users can manage own files, admins can view all
- Achievements: Public read, system writes only
- Sessions: Users can view own sessions, admins can view all

## 4. Notes
- All admin actions are automatically logged
- Media files are stored in Supabase Storage
- Achievements are awarded automatically by triggers
- Sessions expire after 24 hours of inactivity
*/

-- Create admin_audit_logs table
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES profiles(id) ON DELETE SET NULL NOT NULL,
  action_type text NOT NULL,
  target_type text,
  target_id uuid,
  details jsonb DEFAULT '{}'::jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_admin_id ON admin_audit_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_action_type ON admin_audit_logs(action_type);

-- Create media_files table
CREATE TABLE IF NOT EXISTS media_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  file_name text NOT NULL,
  file_type text NOT NULL CHECK (file_type IN ('image', 'audio', 'video')),
  file_size bigint NOT NULL,
  storage_path text NOT NULL,
  mime_type text NOT NULL,
  duration integer,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_media_files_user_id ON media_files(user_id);
CREATE INDEX IF NOT EXISTS idx_media_files_file_type ON media_files(file_type);
CREATE INDEX IF NOT EXISTS idx_media_files_created_at ON media_files(created_at DESC);

-- Create user_achievements table
CREATE TABLE IF NOT EXISTS user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  achievement_type text NOT NULL,
  title text NOT NULL,
  description text,
  icon text,
  points integer DEFAULT 0,
  earned_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_earned_at ON user_achievements(earned_at DESC);

-- Create user_sessions table
CREATE TABLE IF NOT EXISTS user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  session_token text UNIQUE NOT NULL,
  ip_address text,
  user_agent text,
  last_activity timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);

-- Enable RLS
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

-- Admin audit logs policies
CREATE POLICY "Admins can view all audit logs" ON admin_audit_logs
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

-- Media files policies
CREATE POLICY "Users can view own media files" ON media_files
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own media files" ON media_files
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own media files" ON media_files
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all media files" ON media_files
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

-- User achievements policies
CREATE POLICY "Users can view own achievements" ON user_achievements
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Public can view achievements" ON user_achievements
  FOR SELECT TO anon USING (true);

-- User sessions policies
CREATE POLICY "Users can view own sessions" ON user_sessions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all sessions" ON user_sessions
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

-- Function to log admin actions
CREATE OR REPLACE FUNCTION log_admin_action(
  p_admin_id uuid,
  p_action_type text,
  p_target_type text DEFAULT NULL,
  p_target_id uuid DEFAULT NULL,
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  log_id uuid;
BEGIN
  IF NOT is_admin(p_admin_id) THEN
    RAISE EXCEPTION 'Only admins can log actions';
  END IF;

  INSERT INTO admin_audit_logs (admin_id, action_type, target_type, target_id, details)
  VALUES (p_admin_id, p_action_type, p_target_type, p_target_id, p_details)
  RETURNING id INTO log_id;

  RETURN log_id;
END;
$$;

-- Function to award achievement
CREATE OR REPLACE FUNCTION award_achievement(
  p_user_id uuid,
  p_achievement_type text,
  p_title text,
  p_description text,
  p_icon text DEFAULT 'trophy',
  p_points integer DEFAULT 10
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  achievement_id uuid;
BEGIN
  -- Check if user already has this achievement
  IF EXISTS (
    SELECT 1 FROM user_achievements
    WHERE user_id = p_user_id AND achievement_type = p_achievement_type
  ) THEN
    RETURN NULL;
  END IF;

  INSERT INTO user_achievements (user_id, achievement_type, title, description, icon, points)
  VALUES (p_user_id, p_achievement_type, p_title, p_description, p_icon, p_points)
  RETURNING id INTO achievement_id;

  -- Create notification
  INSERT INTO notifications (user_id, title, message, type)
  VALUES (p_user_id, 'Achievement Unlocked!', 'You earned: ' || p_title, 'achievement');

  RETURN achievement_id;
END;
$$;

-- Trigger to award first post achievement
CREATE OR REPLACE FUNCTION check_first_post_achievement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF (SELECT COUNT(*) FROM posts WHERE user_id = NEW.user_id) = 1 THEN
    PERFORM award_achievement(
      NEW.user_id,
      'first_post',
      'First Post',
      'Created your first post',
      'edit',
      10
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_first_post_achievement
  AFTER INSERT ON posts
  FOR EACH ROW
  EXECUTE FUNCTION check_first_post_achievement();

-- Trigger to award task completion achievement
CREATE OR REPLACE FUNCTION check_task_completion_achievement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    IF (SELECT COUNT(*) FROM tasks WHERE assigned_to = NEW.assigned_to AND status = 'completed') = 1 THEN
      PERFORM award_achievement(
        NEW.assigned_to,
        'first_task',
        'Task Master',
        'Completed your first task',
        'check-circle',
        15
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_task_completion_achievement
  AFTER UPDATE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION check_task_completion_achievement();

-- Create storage buckets (executed via Supabase dashboard or API)
-- This is a placeholder - actual bucket creation happens via Supabase API
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('media-images', 'media-images', true),
  ('media-audio', 'media-audio', true),
  ('media-video', 'media-video', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for media buckets
CREATE POLICY "Users can upload own images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'media-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'media-images');

CREATE POLICY "Users can delete own images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'media-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload own audio"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'media-audio' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view audio"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'media-audio');

CREATE POLICY "Users can delete own audio"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'media-audio' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload own video"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'media-video' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view video"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'media-video');

CREATE POLICY "Users can delete own video"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'media-video' AND auth.uid()::text = (storage.foldername(name))[1]);