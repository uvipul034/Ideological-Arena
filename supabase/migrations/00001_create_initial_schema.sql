/*
# Create Initial Schema for Ideological Arena Dashboard

## 1. Plain English Explanation
This migration creates the foundational database structure for The Ideological Arena Dashboard, including:
- User profiles with role-based access control
- User classification system for quadrant assignments
- Activity tracking for user actions
- Bounty system for gamification
- Notifications for real-time updates

## 2. New Tables

### profiles
- `id` (uuid, primary key, references auth.users) - User identifier
- `username` (text, unique, not null) - Display name
- `email` (text, unique) - User email
- `role` (user_role enum, default 'user') - User role (user/admin)
- `avatar_url` (text) - Profile picture URL
- `bio` (text) - User biography
- `created_at` (timestamptz, default now()) - Account creation time
- `updated_at` (timestamptz, default now()) - Last update time

### user_classifications
- `id` (uuid, primary key) - Classification identifier
- `user_id` (uuid, references profiles) - User reference
- `quadrant` (quadrant_type enum) - Assigned quadrant (DDS/PNS/CML/MV)
- `score` (integer) - Classification score
- `quiz_data` (jsonb) - Quiz responses and results
- `created_at` (timestamptz, default now()) - Classification time
- `updated_at` (timestamptz, default now()) - Last update time

### activities
- `id` (uuid, primary key) - Activity identifier
- `user_id` (uuid, references profiles) - User who performed action
- `action_type` (text, not null) - Type of action
- `description` (text) - Action description
- `metadata` (jsonb) - Additional data
- `created_at` (timestamptz, default now()) - Activity time

### bounties
- `id` (uuid, primary key) - Bounty identifier
- `title` (text, not null) - Bounty title
- `description` (text) - Bounty description
- `reward` (integer) - Reward points
- `status` (bounty_status enum) - Status (active/claimed/completed)
- `created_by` (uuid, references profiles) - Creator
- `claimed_by` (uuid, references profiles) - Claimer
- `created_at` (timestamptz, default now()) - Creation time
- `completed_at` (timestamptz) - Completion time

### notifications
- `id` (uuid, primary key) - Notification identifier
- `user_id` (uuid, references profiles) - Recipient
- `title` (text, not null) - Notification title
- `message` (text) - Notification message
- `type` (text) - Notification type
- `read` (boolean, default false) - Read status
- `created_at` (timestamptz, default now()) - Creation time

## 3. Security Changes
- RLS enabled on all tables
- Admin helper function for role checking
- Admins have full access to all data
- Users can view and edit their own data
- Public can view profiles and classifications (read-only)
- Activities are publicly readable
- Bounties are publicly readable, but only creators can edit
- Notifications are private to each user

## 4. ENUM Types
- `user_role`: 'user', 'admin'
- `quadrant_type`: 'DDS', 'PNS', 'CML', 'MV'
- `bounty_status`: 'active', 'claimed', 'completed', 'cancelled'

## 5. Notes
- First registered user becomes admin automatically
- Trigger syncs auth.users to profiles on confirmation
- All timestamps use UTC
- JSONB fields for flexible data storage
*/

-- Create ENUM types
CREATE TYPE user_role AS ENUM ('user', 'admin');
CREATE TYPE quadrant_type AS ENUM ('DDS', 'PNS', 'CML', 'MV');
CREATE TYPE bounty_status AS ENUM ('active', 'claimed', 'completed', 'cancelled');

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  email text UNIQUE,
  role user_role DEFAULT 'user'::user_role NOT NULL,
  avatar_url text,
  bio text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create user_classifications table
CREATE TABLE IF NOT EXISTS user_classifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  quadrant quadrant_type NOT NULL,
  score integer DEFAULT 0,
  quiz_data jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

-- Create activities table
CREATE TABLE IF NOT EXISTS activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  action_type text NOT NULL,
  description text,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create index for activities ordering
CREATE INDEX IF NOT EXISTS idx_activities_created_at ON activities(created_at DESC);

-- Create bounties table
CREATE TABLE IF NOT EXISTS bounties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  reward integer DEFAULT 0,
  status bounty_status DEFAULT 'active'::bounty_status NOT NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  claimed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  message text,
  type text,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create index for notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id, created_at DESC);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_classifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE bounties ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Create admin helper function
CREATE OR REPLACE FUNCTION is_admin(uid uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = uid AND p.role = 'admin'::user_role
  );
$$;

-- Profiles policies
CREATE POLICY "Admins have full access to profiles" ON profiles
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "Users can view all profiles" ON profiles
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE TO authenticated 
  USING (auth.uid() = id) 
  WITH CHECK (auth.uid() = id AND role IS NOT DISTINCT FROM (SELECT role FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Public can view profiles" ON profiles
  FOR SELECT TO anon USING (true);

-- User classifications policies
CREATE POLICY "Admins have full access to classifications" ON user_classifications
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "Users can view all classifications" ON user_classifications
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can insert own classification" ON user_classifications
  FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own classification" ON user_classifications
  FOR UPDATE TO authenticated 
  USING (auth.uid() = user_id);

CREATE POLICY "Public can view classifications" ON user_classifications
  FOR SELECT TO anon USING (true);

-- Activities policies
CREATE POLICY "Admins have full access to activities" ON activities
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "Users can view all activities" ON activities
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can insert own activities" ON activities
  FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public can view activities" ON activities
  FOR SELECT TO anon USING (true);

-- Bounties policies
CREATE POLICY "Admins have full access to bounties" ON bounties
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "Users can view all bounties" ON bounties
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create bounties" ON bounties
  FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Creators can update own bounties" ON bounties
  FOR UPDATE TO authenticated 
  USING (auth.uid() = created_by);

CREATE POLICY "Public can view bounties" ON bounties
  FOR SELECT TO anon USING (true);

-- Notifications policies
CREATE POLICY "Admins have full access to notifications" ON notifications
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE TO authenticated 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own notifications" ON notifications
  FOR DELETE TO authenticated 
  USING (auth.uid() = user_id);

-- Create trigger function for new user
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  user_count int;
BEGIN
  SELECT COUNT(*) INTO user_count FROM profiles;
  
  INSERT INTO profiles (id, username, email, role)
  VALUES (
    NEW.id,
    COALESCE(SPLIT_PART(NEW.email, '@', 1), 'user_' || substr(NEW.id::text, 1, 8)),
    NEW.email,
    CASE WHEN user_count = 0 THEN 'admin'::user_role ELSE 'user'::user_role END
  );
  
  RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  WHEN (OLD.confirmed_at IS NULL AND NEW.confirmed_at IS NOT NULL)
  EXECUTE FUNCTION handle_new_user();

-- Create public view for profiles
CREATE OR REPLACE VIEW public_profiles AS
SELECT
  id,
  username,
  avatar_url,
  bio,
  created_at
FROM profiles;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_classifications_updated_at BEFORE UPDATE ON user_classifications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();