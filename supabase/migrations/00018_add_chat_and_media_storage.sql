
-- ─── Chat messages ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_messages (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  receiver_id   uuid REFERENCES profiles(id) ON DELETE CASCADE,  -- NULL = global
  content       text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 1000),
  is_read       boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_chat_messages_global ON chat_messages (created_at DESC) WHERE receiver_id IS NULL;
CREATE INDEX idx_chat_messages_dm ON chat_messages (sender_id, receiver_id, created_at DESC) WHERE receiver_id IS NOT NULL;

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read global messages
CREATE POLICY "chat_select_global" ON chat_messages
  FOR SELECT TO authenticated
  USING (receiver_id IS NULL);

-- Authenticated users can read their own DMs
CREATE POLICY "chat_select_dm" ON chat_messages
  FOR SELECT TO authenticated
  USING (receiver_id IS NOT NULL AND (sender_id = auth.uid() OR receiver_id = auth.uid()));

-- Authenticated users can send messages
CREATE POLICY "chat_insert" ON chat_messages
  FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid());

-- Users can mark messages as read (their received messages)
CREATE POLICY "chat_update_read" ON chat_messages
  FOR UPDATE TO authenticated
  USING (receiver_id = auth.uid())
  WITH CHECK (receiver_id = auth.uid());

-- Users can delete their own messages
CREATE POLICY "chat_delete_own" ON chat_messages
  FOR DELETE TO authenticated
  USING (sender_id = auth.uid());

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;

-- ─── Storage buckets ────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('posts-media', 'posts-media', true, 52428800, ARRAY['image/jpeg','image/png','image/webp','video/mp4','video/webm','application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies for posts-media
CREATE POLICY "posts_media_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'posts-media');

CREATE POLICY "posts_media_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'posts-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "posts_media_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'posts-media' AND auth.uid()::text = (storage.foldername(name))[1]);
