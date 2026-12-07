ALTER TABLE workspace.inbound_emails
  ADD COLUMN IF NOT EXISTS reply_to TEXT;
