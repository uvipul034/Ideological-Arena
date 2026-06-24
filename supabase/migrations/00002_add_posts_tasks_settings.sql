/*
# Add Posts, Tasks, and Settings Tables

## 1. Plain English Explanation
This migration adds support for user-generated content, task management, and user settings:
- Posts table for user content creation with admin moderation
- Tasks table for admin-assigned tasks to users
- User settings for privacy, notifications, and theme preferences

## 2. New Tables

### posts
- `id` (uuid, primary key) - Post identifier
- `user_id` (uuid, references profiles) - Post author
- `title` (text, not null) - Post title
- `content` (text, not null) - Post content
- `status` (post_status enum) - Moderation status (pending/approved/rejected)
- `approved_by` (uuid, references profiles) - Admin who approved
- `created_at` (timestamptz, default now()) - Creation time
- `updated_at` (timestamptz, default now()) - Last update time

### tasks
- `id` (uuid, primary key) - Task identifier
- `title` (text, not null) - Task title
- `description` (text) - Task description
- `assigned_to` (uuid, references profiles) - Assigned user
- `assigned_by` (uuid, references profiles) - Admin who assigned
- `status` (task_status enum) - Task status (pending/in_progress/completed/cancelled)
- `priority` (text) - Priority level (low/medium/high)
- `due_date` (timestamptz) - Due date
- `completed_at` (timestamptz) - Completion time
- `created_at` (timestamptz, default now()) - Creation time

### user_settings
- `user_id` (uuid, primary key, references profiles) - User identifier
- `theme` (text, default 'dark') - Theme preference
- `notifications_enabled` (boolean, default true) - Notifications toggle
- `email_notifications` (boolean, default true) - Email notifications
- `privacy_profile_public` (boolean, default true) - Public profile
- `privacy_show_activity` (boolean, default true) - Show activity
- `created_at` (timestamptz, default now()) - Creation time
- `updated_at` (timestamptz, default now()) - Last update time

## 3. Security Changes
- Posts: Public can view approved posts, users can create and edit own posts, admins can moderate all
- Tasks: Users can view and update own tasks, admins have full access
- Settings: Users can only access and modify their own settings, admins can view all

## 4. ENUM Types
- `post_status`: 'pending', 'approved', 'rejected'
- `task_status`: 'pending', 'in_progress', 'completed', 'cancelled'

## 5. Notes
- Posts require admin approval before being publicly visible
- Tasks can be assigned by admins to specific users
- User settings are created automatically on first access
- All tables have proper indexes for performance
*/

-- Create ENUM types
CREATE TYPE post_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');

-- Create posts table
CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  status post_status DEFAULT 'pending'::post_status NOT NULL,
  approved_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create index for posts
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);

-- Create tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  assigned_to uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  assigned_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  status task_status DEFAULT 'pending'::task_status NOT NULL,
  priority text DEFAULT 'medium',
  due_date timestamptz,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for tasks
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at DESC);

-- Create user_settings table
CREATE TABLE IF NOT EXISTS user_settings (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  theme text DEFAULT 'dark',
  notifications_enabled boolean DEFAULT true,
  email_notifications boolean DEFAULT true,
  privacy_profile_public boolean DEFAULT true,
  privacy_show_activity boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Posts policies
CREATE POLICY "Admins have full access to posts" ON posts
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "Users can view approved posts" ON posts
  FOR SELECT TO authenticated USING (status = 'approved'::post_status);

CREATE POLICY "Users can view own posts" ON posts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can create posts" ON posts
  FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own pending posts" ON posts
  FOR UPDATE TO authenticated 
  USING (auth.uid() = user_id AND status = 'pending'::post_status)
  WITH CHECK (auth.uid() = user_id AND status = 'pending'::post_status);

CREATE POLICY "Public can view approved posts" ON posts
  FOR SELECT TO anon USING (status = 'approved'::post_status);

-- Tasks policies
CREATE POLICY "Admins have full access to tasks" ON tasks
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "Users can view assigned tasks" ON tasks
  FOR SELECT TO authenticated USING (auth.uid() = assigned_to);

CREATE POLICY "Users can update own task status" ON tasks
  FOR UPDATE TO authenticated 
  USING (auth.uid() = assigned_to)
  WITH CHECK (auth.uid() = assigned_to);

-- User settings policies
CREATE POLICY "Admins can view all settings" ON user_settings
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "Users can view own settings" ON user_settings
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings" ON user_settings
  FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings" ON user_settings
  FOR UPDATE TO authenticated 
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Add triggers for updated_at
CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to auto-create user settings
CREATE OR REPLACE FUNCTION create_user_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Trigger to create settings when profile is created
CREATE TRIGGER on_profile_created
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION create_user_settings();

-- Create RPC function for admin to moderate posts
CREATE OR REPLACE FUNCTION moderate_post(
  post_id uuid,
  new_status post_status,
  admin_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NOT is_admin(admin_id) THEN
    RAISE EXCEPTION 'Only admins can moderate posts';
  END IF;

  UPDATE posts
  SET status = new_status,
      approved_by = CASE WHEN new_status = 'approved'::post_status THEN admin_id ELSE NULL END,
      updated_at = now()
  WHERE id = post_id;
END;
$$;

-- Create RPC function for admin to assign tasks
CREATE OR REPLACE FUNCTION assign_task(
  task_title text,
  task_description text,
  user_id uuid,
  admin_id uuid,
  task_priority text DEFAULT 'medium',
  task_due_date timestamptz DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_task_id uuid;
BEGIN
  IF NOT is_admin(admin_id) THEN
    RAISE EXCEPTION 'Only admins can assign tasks';
  END IF;

  INSERT INTO tasks (title, description, assigned_to, assigned_by, priority, due_date)
  VALUES (task_title, task_description, user_id, admin_id, task_priority, task_due_date)
  RETURNING id INTO new_task_id;

  -- Create notification for user
  INSERT INTO notifications (user_id, title, message, type)
  VALUES (user_id, 'New Task Assigned', 'You have been assigned a new task: ' || task_title, 'task');

  RETURN new_task_id;
END;
$$;

-- Create RPC function to get admin statistics
CREATE OR REPLACE FUNCTION get_admin_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  stats jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_users', (SELECT COUNT(*) FROM profiles),
    'total_posts', (SELECT COUNT(*) FROM posts),
    'pending_posts', (SELECT COUNT(*) FROM posts WHERE status = 'pending'::post_status),
    'approved_posts', (SELECT COUNT(*) FROM posts WHERE status = 'approved'::post_status),
    'total_tasks', (SELECT COUNT(*) FROM tasks),
    'pending_tasks', (SELECT COUNT(*) FROM tasks WHERE status = 'pending'::task_status),
    'completed_tasks', (SELECT COUNT(*) FROM tasks WHERE status = 'completed'::task_status),
    'total_activities', (SELECT COUNT(*) FROM activities),
    'total_bounties', (SELECT COUNT(*) FROM bounties),
    'active_bounties', (SELECT COUNT(*) FROM bounties WHERE status = 'active'::bounty_status)
  ) INTO stats;

  RETURN stats;
END;
$$;