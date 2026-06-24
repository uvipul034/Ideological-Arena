/*
# Add Profile Status Fields

1. New Columns in profiles table
  - `status_message` (text, nullable) - User's text status
  - `status_audio_url` (text, nullable) - URL to audio status (voice note or song)
  - `status_updated_at` (timestamptz, nullable) - When status was last updated

2. Purpose
  - Allow users to set text and audio status on their profile
  - Support voice notes and retro classical songs
  - Track when status was last updated

3. Security
  - Users can update their own status
  - All users can view status (public)
*/

-- Add status fields to profiles table
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS status_message text,
ADD COLUMN IF NOT EXISTS status_audio_url text,
ADD COLUMN IF NOT EXISTS status_updated_at timestamptz;

-- Update RLS policy to allow users to update their own status
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);
