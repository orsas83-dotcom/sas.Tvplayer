/*
  # Update Playlists and Add Xtream Codes Support

  1. Changes
    - Add columns to playlists table for Xtream and M3U support
    - Create xtream_accounts table

  2. Security
    - Maintain existing RLS policies
*/

-- Create xtream_accounts table
CREATE TABLE IF NOT EXISTS xtream_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  server_url text NOT NULL,
  username text NOT NULL,
  password text NOT NULL,
  is_active boolean DEFAULT true,
  last_sync timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add new columns to playlists table
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'playlists' AND column_name = 'type') THEN
    ALTER TABLE playlists ADD COLUMN type text DEFAULT 'manual' CHECK (type IN ('m3u', 'xtream', 'manual'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'playlists' AND column_name = 'url') THEN
    ALTER TABLE playlists ADD COLUMN url text;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'playlists' AND column_name = 'xtream_account_id') THEN
    ALTER TABLE playlists ADD COLUMN xtream_account_id uuid REFERENCES xtream_accounts(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'playlists' AND column_name = 'content') THEN
    ALTER TABLE playlists ADD COLUMN content text;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'playlists' AND column_name = 'is_active') THEN
    ALTER TABLE playlists ADD COLUMN is_active boolean DEFAULT true;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'playlists' AND column_name = 'last_updated') THEN
    ALTER TABLE playlists ADD COLUMN last_updated timestamptz;
  END IF;
END $$;

-- Enable RLS on xtream_accounts
ALTER TABLE xtream_accounts ENABLE ROW LEVEL SECURITY;

-- Xtream accounts policies
CREATE POLICY "Users can view own xtream accounts"
  ON xtream_accounts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own xtream accounts"
  ON xtream_accounts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own xtream accounts"
  ON xtream_accounts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own xtream accounts"
  ON xtream_accounts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_xtream_accounts_user_id ON xtream_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_playlists_xtream_account_id ON playlists(xtream_account_id);