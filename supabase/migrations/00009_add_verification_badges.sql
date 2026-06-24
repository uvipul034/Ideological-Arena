/*
# Add Verification Badges System

1. Schema Changes
  - Add `verification_badge` column to `profiles` table
    - Type: text (nullable)
    - Values: 'green', 'blue', 'orange', 'red', or null
    - Default: null (no badge)

2. Purpose
  - Green: Royal/Premium verification (highest tier)
  - Blue: Verified user
  - Orange: Contributor/Active member
  - Red: Special designation
  - Admins can assign these badges to users

3. Notes
  - Only admins can assign/remove badges
  - Badges displayed as colored checkmark icons above username
  - Green badge is the most prestigious
*/

-- Add verification_badge column to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS verification_badge text CHECK (verification_badge IN ('green', 'blue', 'orange', 'red'));

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_profiles_verification_badge ON profiles(verification_badge);

-- Add comment
COMMENT ON COLUMN profiles.verification_badge IS 'Verification badge color: green (royal), blue (verified), orange (contributor), red (special)';
