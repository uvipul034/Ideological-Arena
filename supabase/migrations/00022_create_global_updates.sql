
-- Global Updates (Reality Injection) table
CREATE TABLE public.global_updates (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title        text NOT NULL,
  body_content text NOT NULL DEFAULT '',
  category     text NOT NULL DEFAULT 'World News',
  cover_image  text,
  is_published boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  author_id    uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE INDEX global_updates_published_idx ON public.global_updates (is_published, created_at DESC);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER global_updates_updated_at
  BEFORE UPDATE ON public.global_updates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS
ALTER TABLE public.global_updates ENABLE ROW LEVEL SECURITY;

-- Helper: is the caller an admin?
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$;

-- Anyone authenticated can read published posts
CREATE POLICY "global_updates_select_published"
  ON public.global_updates FOR SELECT
  TO authenticated
  USING (is_published = true OR public.is_admin_user());

-- Anon can also read published posts
CREATE POLICY "global_updates_select_anon"
  ON public.global_updates FOR SELECT
  TO anon
  USING (is_published = true);

-- Only admin can insert
CREATE POLICY "global_updates_insert_admin"
  ON public.global_updates FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin_user());

-- Only admin can update
CREATE POLICY "global_updates_update_admin"
  ON public.global_updates FOR UPDATE
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- Only admin can delete
CREATE POLICY "global_updates_delete_admin"
  ON public.global_updates FOR DELETE
  TO authenticated
  USING (public.is_admin_user());
