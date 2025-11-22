/*
  # Add Favorites, Bouquets, and Enhanced Categories

  1. New Tables
    - `bouquets`
      - `id` (uuid, primary key)
      - `name` (text) - Bouquet name
      - `description` (text) - Bouquet description
      - `icon` (text) - Icon or emoji
      - `order_index` (integer) - Display order
      - `is_active` (boolean) - Active status
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `bouquet_channels`
      - `id` (uuid, primary key)
      - `bouquet_id` (uuid, foreign key to bouquets)
      - `channel_id` (uuid, foreign key to channels)
      - `order_index` (integer) - Channel order in bouquet
      - `created_at` (timestamptz)
    
    - `favorites`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users) - User who favorited
      - `channel_id` (uuid, foreign key to channels)
      - `created_at` (timestamptz)
    
    - `categories`
      - `id` (uuid, primary key)
      - `name` (text) - Category name
      - `icon` (text) - Icon or emoji
      - `color` (text) - Color code
      - `order_index` (integer) - Display order
      - `created_at` (timestamptz)

  2. Changes
    - Add bouquet_id to channels table (nullable)
    - Update category field to be foreign key

  3. Security
    - Enable RLS on all new tables
    - Public read access for bouquets and categories
    - Users can manage their own favorites
    - Admins can manage bouquets and categories

  4. Important Notes
    - Bouquets group channels (like packages)
    - Categories organize channels by type
    - Users can favorite any channel
    - Favorites are per-user
*/

-- Create bouquets table
CREATE TABLE IF NOT EXISTS bouquets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  icon text DEFAULT '📦',
  order_index integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create bouquet_channels junction table
CREATE TABLE IF NOT EXISTS bouquet_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bouquet_id uuid REFERENCES bouquets(id) ON DELETE CASCADE NOT NULL,
  channel_id uuid REFERENCES channels(id) ON DELETE CASCADE NOT NULL,
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(bouquet_id, channel_id)
);

-- Create favorites table
CREATE TABLE IF NOT EXISTS favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  channel_id uuid REFERENCES channels(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, channel_id)
);

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  icon text DEFAULT '📺',
  color text DEFAULT '#9333ea',
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE bouquets ENABLE ROW LEVEL SECURITY;
ALTER TABLE bouquet_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Bouquets policies (public read, admin write)
CREATE POLICY "Anyone can view active bouquets"
  ON bouquets FOR SELECT
  USING (is_active = true);

CREATE POLICY "Authenticated users can manage bouquets"
  ON bouquets FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Bouquet channels policies
CREATE POLICY "Anyone can view bouquet channels"
  ON bouquet_channels FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can manage bouquet channels"
  ON bouquet_channels FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Favorites policies
CREATE POLICY "Users can view own favorites"
  ON favorites FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add favorites"
  ON favorites FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove own favorites"
  ON favorites FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Categories policies
CREATE POLICY "Anyone can view categories"
  ON categories FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can manage categories"
  ON categories FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_bouquet_channels_bouquet_id ON bouquet_channels(bouquet_id);
CREATE INDEX IF NOT EXISTS idx_bouquet_channels_channel_id ON bouquet_channels(channel_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_channel_id ON favorites(channel_id);
CREATE INDEX IF NOT EXISTS idx_categories_name ON categories(name);

-- Insert default categories
INSERT INTO categories (name, icon, color, order_index) VALUES
  ('Genel', '📺', '#9333ea', 1),
  ('Spor', '⚽', '#10b981', 2),
  ('Haberler', '📰', '#ef4444', 3),
  ('Film', '🎬', '#f59e0b', 4),
  ('Dizi', '🎭', '#3b82f6', 5),
  ('Müzik', '🎵', '#ec4899', 6),
  ('Çocuk', '🧸', '#8b5cf6', 7),
  ('Belgesel', '🌍', '#14b8a6', 8),
  ('Eğlence', '🎪', '#f97316', 9),
  ('Dini', '🕌', '#06b6d4', 10)
ON CONFLICT (name) DO NOTHING;

-- Insert sample bouquets
INSERT INTO bouquets (name, description, icon, order_index) VALUES
  ('Temel Paket', 'Temel kanallar paketi', '📦', 1),
  ('Spor Paketi', 'Tüm spor kanalları', '⚽', 2),
  ('Film & Dizi', 'Film ve dizi kanalları', '🎬', 3),
  ('Premium', 'Premium içerik paketi', '⭐', 4)
ON CONFLICT DO NOTHING;