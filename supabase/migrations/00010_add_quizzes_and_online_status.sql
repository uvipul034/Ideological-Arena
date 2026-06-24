/*
# Add Quizzes/Polls and Online Status

1. New Tables
  - `quizzes`
    - `id` (uuid, primary key)
    - `created_by` (uuid, references profiles.id)
    - `title` (text, not null)
    - `question` (text, not null)
    - `quiz_type` (text, 'poll' or 'debate')
    - `options` (jsonb, for poll options)
    - `max_words` (integer, default 150 for debate responses)
    - `created_at` (timestamptz, default now())
    - `is_active` (boolean, default true)
    
  - `quiz_responses`
    - `id` (uuid, primary key)
    - `quiz_id` (uuid, references quizzes.id)
    - `user_id` (uuid, references profiles.id)
    - `response_text` (text, for debate responses)
    - `selected_option` (text, for poll responses)
    - `created_at` (timestamptz, default now())

2. Profile Updates
  - `last_seen` (timestamptz) - Track when user was last active
  - `is_online` (boolean, default false) - Track if user is currently online

3. Security
  - Only Overlord (admin) can create quizzes
  - All users can view quizzes
  - All users can submit responses (one per quiz)
  - Users can view all responses
  - Overlord can delete quizzes

4. Functions
  - RPC to check if user has responded to a quiz
  - RPC to get quiz statistics
*/

-- Add online status to profiles
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS last_seen timestamptz DEFAULT now(),
ADD COLUMN IF NOT EXISTS is_online boolean DEFAULT false;

-- Create quizzes table
CREATE TABLE IF NOT EXISTS quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  question text NOT NULL,
  quiz_type text NOT NULL CHECK (quiz_type IN ('poll', 'debate')),
  options jsonb,
  max_words integer DEFAULT 150,
  created_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true
);

-- Create quiz_responses table
CREATE TABLE IF NOT EXISTS quiz_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid REFERENCES quizzes(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  response_text text,
  selected_option text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(quiz_id, user_id)
);

-- Enable RLS
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_responses ENABLE ROW LEVEL SECURITY;

-- Policies for quizzes
CREATE POLICY "Anyone can view active quizzes" ON quizzes
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can create quizzes" ON quizzes
  FOR INSERT TO authenticated
  WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Admins can update quizzes" ON quizzes
  FOR UPDATE TO authenticated
  USING (is_admin(auth.uid()));

CREATE POLICY "Admins can delete quizzes" ON quizzes
  FOR DELETE TO authenticated
  USING (is_admin(auth.uid()));

-- Policies for quiz_responses
CREATE POLICY "Anyone can view quiz responses" ON quiz_responses
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can submit responses" ON quiz_responses
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own responses" ON quiz_responses
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Function to check if user has responded to a quiz
CREATE OR REPLACE FUNCTION has_user_responded(quiz_uuid uuid, user_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM quiz_responses
    WHERE quiz_id = quiz_uuid AND user_id = user_uuid
  );
$$;

-- Function to get quiz statistics
CREATE OR REPLACE FUNCTION get_quiz_stats(quiz_uuid uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_responses', COUNT(*),
    'poll_results', CASE 
      WHEN (SELECT quiz_type FROM quizzes WHERE id = quiz_uuid) = 'poll'
      THEN (
        SELECT jsonb_object_agg(selected_option, count)
        FROM (
          SELECT selected_option, COUNT(*) as count
          FROM quiz_responses
          WHERE quiz_id = quiz_uuid
          GROUP BY selected_option
        ) poll_counts
      )
      ELSE NULL
    END
  )
  INTO result
  FROM quiz_responses
  WHERE quiz_id = quiz_uuid;
  
  RETURN COALESCE(result, '{"total_responses": 0}'::jsonb);
END;
$$;

-- Update last_seen policy
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);
