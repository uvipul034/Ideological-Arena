
-- Add chat moderation columns to profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_muted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_mod   boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS muted_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS muted_at timestamptz;

-- RLS: Allow admins and mods to update mute fields; admins to update is_mod
-- Admins can update anyone's is_muted / is_mod / muted_by / muted_at
CREATE OR REPLACE FUNCTION is_admin_or_mod()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND (role = 'admin' OR is_mod = true)
  );
$$;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Drop any existing policy that may block the update
DROP POLICY IF EXISTS "admin_mod_can_mute" ON profiles;
DROP POLICY IF EXISTS "admin_can_assign_mod" ON profiles;

CREATE POLICY "admin_mod_can_mute"
  ON profiles FOR UPDATE
  USING (is_admin_or_mod())
  WITH CHECK (is_admin_or_mod());

CREATE POLICY "admin_can_assign_mod"
  ON profiles FOR UPDATE
  USING (is_admin())
  WITH CHECK (is_admin());
