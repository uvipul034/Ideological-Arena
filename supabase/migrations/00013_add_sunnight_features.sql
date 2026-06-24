/*
# Add SunNight Enhanced Features

1. New Tables
  - `post_bookmarks` - Save posts for later
  - `post_views` - Track post views
  - `hashtags` - Store hashtags
  - `post_hashtags` - Link posts to hashtags
  - `user_mentions` - Track user mentions in posts

2. Security
  - Enable RLS on all new tables
  - Users can manage their own bookmarks
  - All users can view hashtags
  - Post views are public
*/

-- Bookmarks
CREATE TABLE IF NOT EXISTS post_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(post_id, user_id)
);

ALTER TABLE post_bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own bookmarks" ON post_bookmarks
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Post Views
CREATE TABLE IF NOT EXISTS post_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  ip_address text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE post_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view post views" ON post_views
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Anyone can create post views" ON post_views
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Hashtags
CREATE TABLE IF NOT EXISTS hashtags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tag text UNIQUE NOT NULL,
  usage_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE hashtags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view hashtags" ON hashtags
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Anyone can create hashtags" ON hashtags
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Post Hashtags
CREATE TABLE IF NOT EXISTS post_hashtags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  hashtag_id uuid REFERENCES hashtags(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(post_id, hashtag_id)
);

ALTER TABLE post_hashtags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view post hashtags" ON post_hashtags
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Users can create post hashtags" ON post_hashtags
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- User Mentions
CREATE TABLE IF NOT EXISTS user_mentions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  mentioned_user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE user_mentions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view mentions" ON user_mentions
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Users can create mentions" ON user_mentions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_post_bookmarks_user ON post_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_post_bookmarks_post ON post_bookmarks(post_id);
CREATE INDEX IF NOT EXISTS idx_post_views_post ON post_views(post_id);
CREATE INDEX IF NOT EXISTS idx_hashtags_tag ON hashtags(tag);
CREATE INDEX IF NOT EXISTS idx_post_hashtags_post ON post_hashtags(post_id);
CREATE INDEX IF NOT EXISTS idx_post_hashtags_hashtag ON post_hashtags(hashtag_id);
CREATE INDEX IF NOT EXISTS idx_user_mentions_user ON user_mentions(mentioned_user_id);
CREATE INDEX IF NOT EXISTS idx_user_mentions_post ON user_mentions(post_id);
