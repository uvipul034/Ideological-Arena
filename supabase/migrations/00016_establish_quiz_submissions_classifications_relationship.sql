/*
# Establish Relationship Between quiz_submissions and user_classifications

1. Schema Updates
  - Ensure proper indexes exist on both tables
  - Add view to simplify joined queries
  - Document the relationship for schema cache

2. Relationship Details
  - quiz_submissions.user_id relates to user_classifications.user_id
  - Relationship is optional (submissions can exist before classification)
  - One user can have multiple submissions but only one classification
*/

-- Ensure indexes exist for efficient joins
CREATE INDEX IF NOT EXISTS idx_quiz_submissions_user_id 
ON quiz_submissions(user_id);

CREATE INDEX IF NOT EXISTS idx_user_classifications_user_id 
ON user_classifications(user_id);

-- Create a view that joins submissions with classifications
CREATE OR REPLACE VIEW quiz_submissions_with_classification AS
SELECT 
  qs.*,
  uc.quadrant,
  uc.score,
  uc.created_at as classification_date
FROM quiz_submissions qs
LEFT JOIN user_classifications uc ON qs.user_id = uc.user_id;

-- Add comment to document the relationship
COMMENT ON TABLE quiz_submissions IS 
'Quiz submissions from users. Related to user_classifications via user_id (one-to-many: one user can have multiple submissions but one classification)';

COMMENT ON TABLE user_classifications IS 
'User quadrant classifications. Related to quiz_submissions via user_id (one-to-many: one classification per user, multiple submissions possible)';

-- Grant access to the view
GRANT SELECT ON quiz_submissions_with_classification TO authenticated;
GRANT SELECT ON quiz_submissions_with_classification TO anon;
