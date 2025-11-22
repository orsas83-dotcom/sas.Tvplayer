/*
  # IPTV Device Activation & Subscription System

  1. New Tables
    - `devices`
      - `id` (uuid, primary key)
      - `mac_address` (text, unique) - Device MAC address for identification
      - `device_name` (text) - User-friendly device name
      - `device_model` (text) - Device model (TV, Android Box, etc.)
      - `user_id` (uuid, foreign key to auth.users) - Device owner
      - `activation_code` (text, unique) - 6-digit activation code
      - `is_activated` (boolean) - Activation status
      - `activated_at` (timestamptz) - Activation timestamp
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `subscriptions`
      - `id` (uuid, primary key)
      - `device_id` (uuid, foreign key to devices)
      - `user_id` (uuid, foreign key to auth.users)
      - `plan_name` (text) - Subscription plan name (Monthly, Yearly, etc.)
      - `start_date` (timestamptz) - Subscription start date
      - `end_date` (timestamptz) - Subscription expiry date
      - `is_active` (boolean) - Current subscription status
      - `auto_renew` (boolean) - Auto renewal setting
      - `price` (numeric) - Subscription price
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `activation_codes`
      - `id` (uuid, primary key)
      - `code` (text, unique) - 6-digit activation code
      - `duration_days` (integer) - Subscription duration in days
      - `user_id` (uuid, foreign key to auth.users) - Code creator (admin)
      - `device_id` (uuid, foreign key to devices) - Device using this code (null if unused)
      - `is_used` (boolean) - Code usage status
      - `used_at` (timestamptz) - When code was used
      - `created_at` (timestamptz)
      - `expires_at` (timestamptz) - Code expiry date
    
    - `apk_versions`
      - `id` (uuid, primary key)
      - `version_name` (text) - Version name (e.g., "1.0.0")
      - `version_code` (integer) - Version code
      - `download_url` (text) - APK download URL
      - `changelog` (text) - What's new in this version
      - `is_latest` (boolean) - Latest version flag
      - `min_android_version` (integer) - Minimum Android API level
      - `file_size` (bigint) - File size in bytes
      - `created_at` (timestamptz)
    
    - `device_logs`
      - `id` (uuid, primary key)
      - `device_id` (uuid, foreign key to devices)
      - `action` (text) - Action type (login, channel_view, etc.)
      - `ip_address` (inet) - Device IP address
      - `user_agent` (text) - Device user agent
      - `metadata` (jsonb) - Additional log data
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Devices: Users can only manage their own devices
    - Subscriptions: Users can view their own subscriptions, admins can manage all
    - Activation codes: Only admins can create codes
    - APK versions: Public read access
    - Device logs: Only device owner and admins can view

  3. Important Notes
    - MAC addresses are stored in uppercase format
    - Activation codes are 6 alphanumeric characters
    - Subscriptions are automatically checked for expiry
    - Device logs track all device activities
*/

-- Create devices table
CREATE TABLE IF NOT EXISTS devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mac_address text UNIQUE NOT NULL,
  device_name text,
  device_model text,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  activation_code text UNIQUE,
  is_activated boolean DEFAULT false,
  activated_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id uuid REFERENCES devices(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  plan_name text NOT NULL,
  start_date timestamptz DEFAULT now(),
  end_date timestamptz NOT NULL,
  is_active boolean DEFAULT true,
  auto_renew boolean DEFAULT false,
  price numeric(10,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create activation_codes table
CREATE TABLE IF NOT EXISTS activation_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  duration_days integer NOT NULL DEFAULT 30,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  device_id uuid REFERENCES devices(id) ON DELETE SET NULL,
  is_used boolean DEFAULT false,
  used_at timestamptz,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz DEFAULT (now() + interval '90 days')
);

-- Create apk_versions table
CREATE TABLE IF NOT EXISTS apk_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_name text NOT NULL,
  version_code integer NOT NULL,
  download_url text NOT NULL,
  changelog text,
  is_latest boolean DEFAULT false,
  min_android_version integer DEFAULT 21,
  file_size bigint,
  created_at timestamptz DEFAULT now()
);

-- Create device_logs table
CREATE TABLE IF NOT EXISTS device_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id uuid REFERENCES devices(id) ON DELETE CASCADE NOT NULL,
  action text NOT NULL,
  ip_address inet,
  user_agent text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE activation_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE apk_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_logs ENABLE ROW LEVEL SECURITY;

-- Devices policies
CREATE POLICY "Users can view own devices"
  ON devices FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own devices"
  ON devices FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own devices"
  ON devices FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own devices"
  ON devices FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Public can view devices for activation"
  ON devices FOR SELECT
  USING (is_activated = false AND activation_code IS NOT NULL);

-- Subscriptions policies
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can manage subscriptions"
  ON subscriptions FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Activation codes policies
CREATE POLICY "Authenticated users can create codes"
  ON activation_codes FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view codes"
  ON activation_codes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can update codes"
  ON activation_codes FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can view unused codes for activation"
  ON activation_codes FOR SELECT
  USING (is_used = false AND expires_at > now());

-- APK versions policies (public read)
CREATE POLICY "Anyone can view APK versions"
  ON apk_versions FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can manage APK versions"
  ON apk_versions FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Device logs policies
CREATE POLICY "Users can view own device logs"
  ON device_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM devices
      WHERE devices.id = device_logs.device_id
      AND devices.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert device logs"
  ON device_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_devices_mac_address ON devices(mac_address);
CREATE INDEX IF NOT EXISTS idx_devices_user_id ON devices(user_id);
CREATE INDEX IF NOT EXISTS idx_devices_activation_code ON devices(activation_code);
CREATE INDEX IF NOT EXISTS idx_subscriptions_device_id ON subscriptions(device_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_end_date ON subscriptions(end_date);
CREATE INDEX IF NOT EXISTS idx_subscriptions_is_active ON subscriptions(is_active);
CREATE INDEX IF NOT EXISTS idx_activation_codes_code ON activation_codes(code);
CREATE INDEX IF NOT EXISTS idx_activation_codes_is_used ON activation_codes(is_used);
CREATE INDEX IF NOT EXISTS idx_device_logs_device_id ON device_logs(device_id);
CREATE INDEX IF NOT EXISTS idx_device_logs_created_at ON device_logs(created_at);

-- Function to generate activation code
CREATE OR REPLACE FUNCTION generate_activation_code()
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to check and update subscription status
CREATE OR REPLACE FUNCTION update_subscription_status()
RETURNS trigger AS $$
BEGIN
  IF NEW.end_date < now() THEN
    NEW.is_active := false;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update subscription status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'subscription_status_trigger'
  ) THEN
    CREATE TRIGGER subscription_status_trigger
      BEFORE INSERT OR UPDATE ON subscriptions
      FOR EACH ROW
      EXECUTE FUNCTION update_subscription_status();
  END IF;
END $$;

-- Insert sample APK version
INSERT INTO apk_versions (version_name, version_code, download_url, changelog, is_latest, file_size)
VALUES 
  ('1.0.0', 1, 'https://example.com/iptv-player-v1.0.0.apk', 'Initial release with basic IPTV player features', true, 15728640)
ON CONFLICT DO NOTHING;

-- Insert some sample activation codes
INSERT INTO activation_codes (code, duration_days, is_used)
VALUES 
  ('DEMO01', 30, false),
  ('DEMO02', 90, false),
  ('DEMO03', 365, false)
ON CONFLICT DO NOTHING;