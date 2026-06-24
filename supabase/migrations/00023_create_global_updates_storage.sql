
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'global-updates-images',
  'global-updates-images',
  true,
  5242880,
  ARRAY['image/jpeg','image/png','image/webp','image/gif']
) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "global_updates_images_public_read"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'global-updates-images');

CREATE POLICY "global_updates_images_admin_upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'global-updates-images' AND public.is_admin_user());

CREATE POLICY "global_updates_images_admin_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'global-updates-images' AND public.is_admin_user());
