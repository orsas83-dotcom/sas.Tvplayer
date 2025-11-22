/*
  # Add 7-Day Trial System

  1. Changes
    - Add trial tracking to devices table
    - Update subscriptions for trial support
    - Add automatic trial creation on device activation

  2. Important Notes
    - New devices get 7-day trial automatically
    - Trial starts on first activation
    - Only one trial per device allowed
*/

-- Add trial columns to devices table
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'devices' AND column_name = 'trial_started_at') THEN
    ALTER TABLE devices ADD COLUMN trial_started_at timestamptz;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'devices' AND column_name = 'trial_ends_at') THEN
    ALTER TABLE devices ADD COLUMN trial_ends_at timestamptz;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'devices' AND column_name = 'trial_used') THEN
    ALTER TABLE devices ADD COLUMN trial_used boolean DEFAULT false;
  END IF;
END $$;

-- Add trial type to subscriptions
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'is_trial') THEN
    ALTER TABLE subscriptions ADD COLUMN is_trial boolean DEFAULT false;
  END IF;
END $$;

-- Create function to auto-create trial subscription
CREATE OR REPLACE FUNCTION create_trial_subscription()
RETURNS TRIGGER AS $$
BEGIN
  -- If device is being activated and hasn't used trial
  IF NEW.is_activated = true AND OLD.is_activated = false AND NEW.trial_used = false THEN
    -- Set trial dates
    NEW.trial_started_at := now();
    NEW.trial_ends_at := now() + interval '7 days';
    NEW.trial_used := true;

    -- Create trial subscription
    INSERT INTO subscriptions (
      device_id,
      user_id,
      plan_name,
      start_date,
      end_date,
      is_active,
      is_trial,
      price
    ) VALUES (
      NEW.id,
      NEW.user_id,
      '7 Günlük Deneme',
      now(),
      now() + interval '7 days',
      true,
      true,
      0
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for trial creation
DROP TRIGGER IF EXISTS trigger_create_trial ON devices;
CREATE TRIGGER trigger_create_trial
  BEFORE UPDATE ON devices
  FOR EACH ROW
  EXECUTE FUNCTION create_trial_subscription();

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_devices_trial_ends_at ON devices(trial_ends_at);
CREATE INDEX IF NOT EXISTS idx_subscriptions_is_trial ON subscriptions(is_trial);