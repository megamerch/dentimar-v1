-- Run this SQL in your Supabase SQL Editor to create the calendar and treatments tables

-- Create treatments table
CREATE TABLE IF NOT EXISTS treatments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 30,
  buffer_minutes integer NOT NULL DEFAULT 15,
  color text DEFAULT '#3B82F6',
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view active treatments" ON treatments;
CREATE POLICY "Anyone can view active treatments"
  ON treatments
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

DROP POLICY IF EXISTS "Authenticated users can manage treatments" ON treatments;
CREATE POLICY "Authenticated users can manage treatments"
  ON treatments
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create calendar_settings table
CREATE TABLE IF NOT EXISTS calendar_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  google_calendar_id text DEFAULT '',
  google_access_token text DEFAULT '',
  google_refresh_token text DEFAULT '',
  token_expires_at timestamptz,
  last_sync_at timestamptz,
  sync_enabled boolean DEFAULT false,
  timezone text DEFAULT 'Europe/Madrid',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE calendar_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can manage calendar settings" ON calendar_settings;
CREATE POLICY "Authenticated users can manage calendar settings"
  ON calendar_settings
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create availability_rules table
CREATE TABLE IF NOT EXISTS availability_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week integer NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  is_available boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE availability_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view availability rules" ON availability_rules;
CREATE POLICY "Anyone can view availability rules"
  ON availability_rules
  FOR SELECT
  TO anon, authenticated
  USING (is_available = true);

DROP POLICY IF EXISTS "Authenticated users can manage availability rules" ON availability_rules;
CREATE POLICY "Authenticated users can manage availability rules"
  ON availability_rules
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Add new columns to appointment_requests
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointment_requests' AND column_name = 'google_calendar_event_id'
  ) THEN
    ALTER TABLE appointment_requests ADD COLUMN google_calendar_event_id text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointment_requests' AND column_name = 'duration_minutes'
  ) THEN
    ALTER TABLE appointment_requests ADD COLUMN duration_minutes integer DEFAULT 30;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointment_requests' AND column_name = 'patient_name'
  ) THEN
    ALTER TABLE appointment_requests ADD COLUMN patient_name text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointment_requests' AND column_name = 'patient_email'
  ) THEN
    ALTER TABLE appointment_requests ADD COLUMN patient_email text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointment_requests' AND column_name = 'patient_phone'
  ) THEN
    ALTER TABLE appointment_requests ADD COLUMN patient_phone text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointment_requests' AND column_name = 'appointment_date'
  ) THEN
    ALTER TABLE appointment_requests ADD COLUMN appointment_date date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointment_requests' AND column_name = 'appointment_time'
  ) THEN
    ALTER TABLE appointment_requests ADD COLUMN appointment_time text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointment_requests' AND column_name = 'notes'
  ) THEN
    ALTER TABLE appointment_requests ADD COLUMN notes text DEFAULT '';
  END IF;
END $$;

-- Update existing records to copy data from old columns to new columns
UPDATE appointment_requests
SET
  patient_name = COALESCE(full_name, patient_name),
  patient_email = COALESCE(email, patient_email),
  patient_phone = COALESCE(phone_number, patient_phone),
  appointment_date = COALESCE(preferred_date, appointment_date),
  appointment_time = COALESCE(preferred_time, appointment_time),
  notes = COALESCE(additional_info, notes)
WHERE patient_name IS NULL OR patient_email IS NULL;

-- Insert default treatments
INSERT INTO treatments (name, duration_minutes, buffer_minutes, color) VALUES
  ('Revision', 15, 5, '#10B981'),
  ('General Checkup', 30, 10, '#3B82F6'),
  ('Cleaning', 45, 10, '#8B5CF6'),
  ('Root Canal', 60, 15, '#EF4444'),
  ('Filling', 30, 10, '#F59E0B'),
  ('Extraction', 45, 15, '#EC4899'),
  ('Crown Placement', 60, 15, '#6366F1'),
  ('Dental Implant', 90, 20, '#DC2626'),
  ('Orthodontic Consultation', 30, 10, '#14B8A6'),
  ('Cosmetic Consultation', 30, 10, '#A855F7')
ON CONFLICT DO NOTHING;

-- Insert default availability rules (Monday to Friday, 9 AM - 7 PM)
INSERT INTO availability_rules (day_of_week, start_time, end_time, is_available) VALUES
  (1, '09:00:00', '19:00:00', true),
  (2, '09:00:00', '19:00:00', true),
  (3, '09:00:00', '19:00:00', true),
  (4, '09:00:00', '19:00:00', true),
  (5, '09:00:00', '19:00:00', true),
  (0, '09:00:00', '19:00:00', false),
  (6, '09:00:00', '19:00:00', false)
ON CONFLICT DO NOTHING;

-- Insert initial calendar settings row
INSERT INTO calendar_settings (sync_enabled) VALUES (false)
ON CONFLICT DO NOTHING;

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointment_requests(appointment_date);
CREATE INDEX IF NOT EXISTS idx_availability_day ON availability_rules(day_of_week);
CREATE INDEX IF NOT EXISTS idx_treatments_active ON treatments(active);
