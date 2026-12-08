CREATE TABLE public.form_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL CHECK (kind IN ('quote', 'contact')),
  reply_to text NOT NULL,
  recipient text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  delivery_status text NOT NULL DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'accepted', 'failed')),
  accepted_at timestamptz
);
GRANT ALL ON public.form_submissions TO service_role;
REVOKE ALL ON public.form_submissions FROM anon, authenticated;
ALTER TABLE public.form_submissions ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.form_submissions IS 'Private copies of validated website submissions. Service-only access; no public or authenticated policies.';