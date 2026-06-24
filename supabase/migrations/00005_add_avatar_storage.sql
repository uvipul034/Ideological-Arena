/*
# Avatar Storage and Profile Picture Management

## 1. Plain English Explanation
This migration sets up avatar/profile picture storage:
- Creates avatars storage bucket
- Sets up security policies for avatar uploads
- Adds helper functions for avatar management
- Ensures users can upload and manage their profile pictures

## 2. Storage Bucket
- `avatars` - Public bucket for user profile pictures

## 3. Security Changes
- Users can upload their own avatars
- Users can update their own avatars
- All users can view avatars (public read)
- Users can delete their own avatars

## 4. Notes
- Avatar files are stored as: {user_id}/avatar.{ext}
- Maximum file size: 2MB (enforced in frontend)
- Supported formats: jpg, jpeg, png, gif, webp
- Old avatars are automatically replaced
*/

-- Create avatars bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for avatars bucket
CREATE POLICY "Users can upload own avatar"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Anyone can view avatars"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars');

CREATE POLICY "Users can update own avatar"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete own avatar"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Function to update user avatar URL
CREATE OR REPLACE FUNCTION update_avatar_url(
  p_user_id uuid,
  p_avatar_url text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Only allow users to update their own avatar or admins to update any
  IF auth.uid() != p_user_id AND NOT is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized to update avatar';
  END IF;

  UPDATE profiles
  SET avatar_url = p_avatar_url, updated_at = now()
  WHERE id = p_user_id;
END;
$$;

-- Function to delete user avatar
CREATE OR REPLACE FUNCTION delete_avatar(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Only allow users to delete their own avatar or admins to delete any
  IF auth.uid() != p_user_id AND NOT is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized to delete avatar';
  END IF;

  UPDATE profiles
  SET avatar_url = NULL, updated_at = now()
  WHERE id = p_user_id;
END;
$$;