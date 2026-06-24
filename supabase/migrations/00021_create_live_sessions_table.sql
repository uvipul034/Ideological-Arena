
-- Live sessions table for admin-controlled live broadcast toggle
CREATE TABLE IF NOT EXISTS public.live_sessions (
  id integer PRIMARY KEY DEFAULT 1,
  is_live boolean NOT NULL DEFAULT false,
  started_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT single_row CHECK (id = 1)
);

-- Seed with a single row
INSERT INTO public.live_sessions (id, is_live)
VALUES (1, false)
ON CONFLICT (id) DO NOTHING;

-- RLS
ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;

-- Anyone can read live status
CREATE POLICY "live_sessions_read_all"
  ON public.live_sessions FOR SELECT
  USING (true);

-- Only admins can update live status
CREATE POLICY "live_sessions_admin_update"
  ON public.live_sessions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Only admins can upsert
CREATE POLICY "live_sessions_admin_insert"
  ON public.live_sessions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
