/*
# Create Quiz Submissions Table

1. New Tables
  - `quiz_submissions`
    - `id` (uuid, primary key)
    - `user_id` (uuid, references profiles)
    - `answers` (jsonb, quiz responses)
    - `status` (text, default: 'pending', values: 'pending', 'approved', 'rejected')
    - `assigned_quadrant` (text, nullable, assigned by admin)
    - `admin_notes` (text, nullable)
    - `reviewed_by` (uuid, nullable, references profiles)
    - `reviewed_at` (timestamptz, nullable)
    - `created_at` (timestamptz, default: now())

2. Security
  - Enable RLS on `quiz_submissions` table
  - Users can create their own submissions
  - Users can view their own submissions
  - Admins can view and update all submissions
*/

CREATE TABLE IF NOT EXISTS quiz_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  answers jsonb NOT NULL,
  status text DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')),
  assigned_quadrant text CHECK (assigned_quadrant IN ('DDS', 'PNS', 'CML', 'MV')),
  admin_notes text,
  reviewed_by uuid REFERENCES profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE quiz_submissions ENABLE ROW LEVEL SECURITY;

-- Users can create their own submissions
CREATE POLICY "Users can create own submissions" ON quiz_submissions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can view their own submissions
CREATE POLICY "Users can view own submissions" ON quiz_submissions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR is_admin(auth.uid()));

-- Admins can update all submissions
CREATE POLICY "Admins can update submissions" ON quiz_submissions
  FOR UPDATE TO authenticated
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));

-- Admins can view all submissions
CREATE POLICY "Admins can view all submissions" ON quiz_submissions
  FOR SELECT TO authenticated
  USING (is_admin(auth.uid()));
