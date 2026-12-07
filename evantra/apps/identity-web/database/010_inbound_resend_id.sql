ALTER TABLE workspace.inbound_emails
  ADD COLUMN IF NOT EXISTS resend_email_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS inbound_emails_resend_email_id_idx
  ON workspace.inbound_emails (resend_email_id);
