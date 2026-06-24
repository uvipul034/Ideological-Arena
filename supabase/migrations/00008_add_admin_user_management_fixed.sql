/*
# Admin User Management Functions

## 1. Plain English Explanation
This migration adds admin capabilities to:
- Assign quadrant classifications to users (DDS, PNS, CML, MV)
- Remove users from the application
- Update user classifications directly

## 2. New Functions

### admin_assign_quadrant
- Allows admins to assign a quadrant to any user
- Creates or updates user_classifications record
- Parameters: user_id, quadrant, score (optional)

### admin_remove_user
- Allows admins to delete a user and all their data
- Cascading deletes handle related records
- Parameters: user_id

## 3. Security Changes
- Functions use SECURITY DEFINER to bypass RLS
- Only admins can execute these functions
- Validates admin role before execution

## 4. Notes
- Admin role check ensures only admins can manage users
- Quadrant assignment creates classification if none exists
- User removal is permanent and cascades to all related data
*/

-- Function to check if current user is admin
CREATE OR REPLACE FUNCTION is_current_user_admin()
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Admin function to assign quadrant to user
CREATE OR REPLACE FUNCTION admin_assign_quadrant(
  p_user_id uuid,
  p_quadrant text,
  p_score numeric DEFAULT 0
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- Check if caller is admin
  IF NOT is_current_user_admin() THEN
    RAISE EXCEPTION 'Only admins can assign quadrants';
  END IF;

  -- Validate quadrant
  IF p_quadrant NOT IN ('DDS', 'PNS', 'CML', 'MV') THEN
    RAISE EXCEPTION 'Invalid quadrant. Must be DDS, PNS, CML, or MV';
  END IF;

  -- Insert or update classification
  INSERT INTO user_classifications (user_id, quadrant, score, quiz_data)
  VALUES (p_user_id, p_quadrant, p_score, '{}'::jsonb)
  ON CONFLICT (user_id) 
  DO UPDATE SET 
    quadrant = EXCLUDED.quadrant,
    score = EXCLUDED.score,
    updated_at = now();

  -- Create activity log
  INSERT INTO activities (user_id, action_type, description, metadata)
  VALUES (
    p_user_id,
    'admin_classification',
    'Admin assigned quadrant: ' || p_quadrant,
    jsonb_build_object('quadrant', p_quadrant, 'score', p_score, 'assigned_by', auth.uid())
  );
END;
$$;

-- Admin function to remove user from application
CREATE OR REPLACE FUNCTION admin_remove_user(p_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- Check if caller is admin
  IF NOT is_current_user_admin() THEN
    RAISE EXCEPTION 'Only admins can remove users';
  END IF;

  -- Prevent admin from removing themselves
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot remove yourself';
  END IF;

  -- Delete user profile (cascades to related data)
  DELETE FROM profiles WHERE id = p_user_id;

  -- Delete auth user
  DELETE FROM auth.users WHERE id = p_user_id;
END;
$$;

-- Function to get user stats including sheeple (followers) and following
CREATE OR REPLACE FUNCTION get_user_stats(p_user_id uuid)
RETURNS TABLE (
  sheeple_count bigint,
  following_count bigint,
  posts_count bigint,
  classification text
) LANGUAGE sql STABLE AS $$
  SELECT
    (SELECT COUNT(*) FROM user_follows WHERE following_id = p_user_id) as sheeple_count,
    (SELECT COUNT(*) FROM user_follows WHERE follower_id = p_user_id) as following_count,
    (SELECT COUNT(*) FROM posts WHERE user_id = p_user_id) as posts_count,
    (SELECT quadrant FROM user_classifications WHERE user_id = p_user_id) as classification;
$$;