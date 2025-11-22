/*
  # IPTV Platform Database Schema

  1. New Tables
    - `channels`
      - `id` (uuid, primary key)
      - `name` (text) - Channel name
      - `logo_url` (text) - Channel logo image URL
      - `stream_url` (text) - M3U8 or video stream URL
      - `category` (text) - Channel category (News, Sports, Entertainment, etc.)
      - `is_active` (boolean) - Channel active status
      - `order_index` (integer) - Display order
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `playlists`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `name` (text) - Playlist name
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `playlist_channels`
      - `id` (uuid, primary key)
      - `playlist_id` (uuid, foreign key to playlists)
      - `channel_id` (uuid, foreign key to channels)
      - `order_index` (integer) - Order in playlist
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Channels: Public read access, authenticated admin write access
    - Playlists: Users can manage their own playlists
    - Playlist channels: Users can manage their own playlist channels
*/

-- Create channels table
CREATE TABLE IF NOT EXISTS channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  logo_url text,
  stream_url text NOT NULL,
  category text DEFAULT 'General',
  is_active boolean DEFAULT true,
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create playlists table
CREATE TABLE IF NOT EXISTS playlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create playlist_channels junction table
CREATE TABLE IF NOT EXISTS playlist_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid REFERENCES playlists(id) ON DELETE CASCADE NOT NULL,
  channel_id uuid REFERENCES channels(id) ON DELETE CASCADE NOT NULL,
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(playlist_id, channel_id)
);

-- Enable RLS
ALTER TABLE channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlist_channels ENABLE ROW LEVEL SECURITY;

-- Channels policies (everyone can read, only authenticated users can write)
CREATE POLICY "Anyone can view active channels"
  ON channels FOR SELECT
  USING (is_active = true);

CREATE POLICY "Authenticated users can manage channels"
  ON channels FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Playlists policies (users can only manage their own)
CREATE POLICY "Users can view own playlists"
  ON playlists FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own playlists"
  ON playlists FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own playlists"
  ON playlists FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own playlists"
  ON playlists FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Playlist channels policies
CREATE POLICY "Users can view own playlist channels"
  ON playlist_channels FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_channels.playlist_id
      AND playlists.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can add channels to own playlists"
  ON playlist_channels FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_channels.playlist_id
      AND playlists.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own playlist channels"
  ON playlist_channels FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_channels.playlist_id
      AND playlists.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_channels.playlist_id
      AND playlists.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can remove channels from own playlists"
  ON playlist_channels FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM playlists
      WHERE playlists.id = playlist_channels.playlist_id
      AND playlists.user_id = auth.uid()
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_channels_category ON channels(category);
CREATE INDEX IF NOT EXISTS idx_channels_is_active ON channels(is_active);
CREATE INDEX IF NOT EXISTS idx_playlists_user_id ON playlists(user_id);
CREATE INDEX IF NOT EXISTS idx_playlist_channels_playlist_id ON playlist_channels(playlist_id);
CREATE INDEX IF NOT EXISTS idx_playlist_channels_channel_id ON playlist_channels(channel_id);

-- Insert some sample channels
INSERT INTO channels (name, logo_url, stream_url, category, order_index) VALUES
  ('Demo Channel 1', 'https://via.placeholder.com/150', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'Entertainment', 1),
  ('Demo Channel 2', 'https://via.placeholder.com/150', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'News', 2),
  ('Demo Channel 3', 'https://via.placeholder.com/150', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', 'Sports', 3)
ON CONFLICT DO NOTHING;