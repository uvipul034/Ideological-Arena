/*
# Fix Quiz Submissions and Update Overlord Profile

1. Overlord Profile Update
  - Update Overlord classification to Deep Dank Scholar (DDS)
  - Remove any previous classification

2. Reset Quadrant Metrics
  - Set all scores to zero for clean slate
*/

-- Update Overlord's classification to Deep Dank Scholar (DDS)
DO $$
DECLARE
  admin_user_id uuid;
BEGIN
  -- Get admin user ID
  SELECT id INTO admin_user_id
  FROM profiles
  WHERE role = 'admin'
  LIMIT 1;

  IF admin_user_id IS NOT NULL THEN
    -- Delete existing classification if any
    DELETE FROM user_classifications WHERE user_id = admin_user_id;
    
    -- Insert new DDS classification
    INSERT INTO user_classifications (user_id, quadrant, score, quiz_data)
    VALUES (admin_user_id, 'DDS', 0, NULL);
  END IF;
END $$;

-- Reset all classification scores to 0
UPDATE user_classifications SET score = 0;
