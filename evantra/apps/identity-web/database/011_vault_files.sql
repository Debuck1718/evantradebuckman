ALTER TABLE workspace.vault_items
  ADD COLUMN IF NOT EXISTS file_name text,
  ADD COLUMN IF NOT EXISTS file_size integer,
  ADD COLUMN IF NOT EXISTS file_status text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'workspace.vault_items'::regclass AND conname = 'vault_file_metadata_check'
  ) THEN
    ALTER TABLE workspace.vault_items ADD CONSTRAINT vault_file_metadata_check CHECK (
      (file_name IS NULL AND file_size IS NULL AND file_status IS NULL)
      OR (file_name IS NOT NULL AND file_size IS NOT NULL AND file_size BETWEEN 1 AND 10000000
          AND file_status IS NOT NULL AND file_status IN ('uploading', 'ready'))
    );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS workspace.vault_file_chunks (
  item_id uuid NOT NULL REFERENCES workspace.vault_items(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL CHECK (chunk_index >= 0),
  chunk_size integer NOT NULL CHECK (chunk_size BETWEEN 1 AND 2000000),
  encrypted_payload text NOT NULL,
  iv varchar(64) NOT NULL,
  auth_tag varchar(64) NOT NULL,
  key_version integer NOT NULL,
  PRIMARY KEY (item_id, chunk_index)
);
