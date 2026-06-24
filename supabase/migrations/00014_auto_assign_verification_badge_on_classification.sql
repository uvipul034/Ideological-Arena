/*
# Auto-assign Verification Badge on Classification

1. Function
  - Create trigger function to automatically assign verification badge when quadrant is assigned
  - Badge color matches quadrant color
  - Admin gets royal green badge
  - Users get badge color based on their quadrant

2. Trigger
  - Fires when user_classifications is inserted or updated
  - Automatically updates profile verification_badge field
*/

-- Function to auto-assign verification badge based on quadrant
CREATE OR REPLACE FUNCTION auto_assign_verification_badge()
RETURNS TRIGGER AS $$
DECLARE
  badge_color text;
BEGIN
  -- Determine badge color based on quadrant
  CASE NEW.quadrant
    WHEN 'DDS' THEN badge_color := 'green';
    WHEN 'PNS' THEN badge_color := 'blue';
    WHEN 'CML' THEN badge_color := 'orange';
    WHEN 'MV' THEN badge_color := 'red';
    ELSE badge_color := NULL;
  END CASE;

  -- Update profile with verification badge
  IF badge_color IS NOT NULL THEN
    UPDATE profiles
    SET verification_badge = badge_color
    WHERE id = NEW.user_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_auto_assign_verification_badge ON user_classifications;
CREATE TRIGGER trigger_auto_assign_verification_badge
  AFTER INSERT OR UPDATE ON user_classifications
  FOR EACH ROW
  EXECUTE FUNCTION auto_assign_verification_badge();

-- Update existing classifications to have verification badges
UPDATE profiles p
SET verification_badge = CASE uc.quadrant
  WHEN 'DDS' THEN 'green'
  WHEN 'PNS' THEN 'blue'
  WHEN 'CML' THEN 'orange'
  WHEN 'MV' THEN 'red'
  ELSE NULL
END
FROM user_classifications uc
WHERE p.id = uc.user_id
AND p.role != 'admin';
