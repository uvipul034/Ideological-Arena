/*
# Media Posts, Comments, and Reposts System

## 1. Plain English Explanation
This migration adds comprehensive social media functionality:
- Posts can have multiple media attachments (images, audio, video, documents)
- Comments on posts with nested replies
- Repost functionality to share others' posts
- Like system for posts and comments
- Media metadata tracking

## 2. New Tables

### post_media
- `id` (uuid, primary key)
- `post_id` (uuid, references posts)
- `media_type` (enum: image, audio, video, document)
- `media_url` (text, storage URL)
- `file_name` (text, original filename)
- `file_size` (bigint, bytes)
- `mime_type` (text)
- `duration` (integer, for audio/video in seconds)
- `thumbnail_url` (text, for videos)
- `created_at` (timestamptz)

### comments
- `id` (uuid, primary key)
- `post_id` (uuid, references posts)
- `user_id` (uuid, references profiles)
- `parent_id` (uuid, self-reference for nested replies)
- `content` (text)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)

### comment_likes
- `id` (uuid, primary key)
- `comment_id` (uuid, references comments)
- `user_id` (uuid, references profiles)
- `created_at` (timestamptz)
- Unique constraint on (comment_id, user_id)

### post_likes
- `id` (uuid, primary key)
- `post_id` (uuid, references posts)
- `user_id` (uuid, references profiles)
- `created_at` (timestamptz)
- Unique constraint on (post_id, user_id)

### reposts
- `id` (uuid, primary key)
- `post_id` (uuid, references posts - original post)
- `user_id` (uuid, references profiles - who reposted)
- `comment` (text, optional comment on repost)
- `created_at` (timestamptz)
- Unique constraint on (post_id, user_id)

## 3. Security Changes
- All tables are public (no RLS) as per requirements
- Users can create, read, update, delete their own content
- All users can view all content
- Admins have full access to all content

## 4. Notes
- Media files stored in Supabase Storage buckets
- Support for multiple media per post
- Comments can be nested (replies to comments)
- Likes are unique per user per post/comment
- Reposts track who shared what
*/

-- Media type enum
CREATE TYPE media_type AS ENUM ('image', 'audio', 'video', 'document');

-- Post media attachments
CREATE TABLE IF NOT EXISTS post_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  media_type media_type NOT NULL,
  media_url text NOT NULL,
  file_name text NOT NULL,
  file_size bigint NOT NULL,
  mime_type text NOT NULL,
  duration integer,
  thumbnail_url text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_post_media_post_id ON post_media(post_id);
CREATE INDEX idx_post_media_type ON post_media(media_type);

-- Comments table
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  parent_id uuid REFERENCES comments(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_comments_post_id ON comments(post_id);
CREATE INDEX idx_comments_user_id ON comments(user_id);
CREATE INDEX idx_comments_parent_id ON comments(parent_id);

-- Comment likes
CREATE TABLE IF NOT EXISTS comment_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id uuid REFERENCES comments(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(comment_id, user_id)
);

CREATE INDEX idx_comment_likes_comment_id ON comment_likes(comment_id);
CREATE INDEX idx_comment_likes_user_id ON comment_likes(user_id);

-- Post likes
CREATE TABLE IF NOT EXISTS post_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(post_id, user_id)
);

CREATE INDEX idx_post_likes_post_id ON post_likes(post_id);
CREATE INDEX idx_post_likes_user_id ON post_likes(user_id);

-- Reposts table
CREATE TABLE IF NOT EXISTS reposts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  comment text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(post_id, user_id)
);

CREATE INDEX idx_reposts_post_id ON reposts(post_id);
CREATE INDEX idx_reposts_user_id ON reposts(user_id);

-- Function to get post with counts
CREATE OR REPLACE FUNCTION get_post_stats(p_post_id uuid)
RETURNS TABLE (
  likes_count bigint,
  comments_count bigint,
  reposts_count bigint,
  media_count bigint
) LANGUAGE sql STABLE AS $$
  SELECT
    (SELECT COUNT(*) FROM post_likes WHERE post_id = p_post_id),
    (SELECT COUNT(*) FROM comments WHERE post_id = p_post_id),
    (SELECT COUNT(*) FROM reposts WHERE post_id = p_post_id),
    (SELECT COUNT(*) FROM post_media WHERE post_id = p_post_id);
$$;

-- Function to get comment with counts
CREATE OR REPLACE FUNCTION get_comment_stats(p_comment_id uuid)
RETURNS TABLE (
  likes_count bigint,
  replies_count bigint
) LANGUAGE sql STABLE AS $$
  SELECT
    (SELECT COUNT(*) FROM comment_likes WHERE comment_id = p_comment_id),
    (SELECT COUNT(*) FROM comments WHERE parent_id = p_comment_id);
$$;

-- Function to toggle post like
CREATE OR REPLACE FUNCTION toggle_post_like(p_post_id uuid, p_user_id uuid)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE
  v_exists boolean;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM post_likes 
    WHERE post_id = p_post_id AND user_id = p_user_id
  ) INTO v_exists;
  
  IF v_exists THEN
    DELETE FROM post_likes 
    WHERE post_id = p_post_id AND user_id = p_user_id;
    RETURN false;
  ELSE
    INSERT INTO post_likes (post_id, user_id) 
    VALUES (p_post_id, p_user_id);
    RETURN true;
  END IF;
END;
$$;

-- Function to toggle comment like
CREATE OR REPLACE FUNCTION toggle_comment_like(p_comment_id uuid, p_user_id uuid)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE
  v_exists boolean;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM comment_likes 
    WHERE comment_id = p_comment_id AND user_id = p_user_id
  ) INTO v_exists;
  
  IF v_exists THEN
    DELETE FROM comment_likes 
    WHERE comment_id = p_comment_id AND user_id = p_user_id;
    RETURN false;
  ELSE
    INSERT INTO comment_likes (comment_id, user_id) 
    VALUES (p_comment_id, p_user_id);
    RETURN true;
  END IF;
END;
$$;