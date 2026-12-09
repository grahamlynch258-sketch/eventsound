-- Website enquiries: keep where each one came from, and whether its email went out.
--
-- The quote form (netlify/functions/contact.ts) now saves every enquiry here
-- before it emails it. The form works without this migration (it then saves the
-- basic fields only); with it, each row also carries the source details and a
-- flag the admin page uses to show an enquiry whose email failed.

ALTER TABLE public.quote_submissions
  ADD COLUMN IF NOT EXISTS details jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- true = emailed, false = the email failed, null = not known
  -- (the function stopped before it could say, or the row predates this column).
  ADD COLUMN IF NOT EXISTS email_sent boolean;

-- The form uses the site's public key, which may add a row but not change one.
-- This lets it set the email flag once, on a row it has just added and whose
-- random id only it knows.
CREATE OR REPLACE FUNCTION public.mark_quote_email(p_id uuid, p_sent boolean)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.quote_submissions
     SET email_sent = p_sent
   WHERE id = p_id
     AND email_sent IS NULL
     AND created_at > now() - interval '15 minutes';
$$;

REVOKE ALL ON FUNCTION public.mark_quote_email(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_quote_email(uuid, boolean) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
