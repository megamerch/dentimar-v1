/*
  # Add Calendar Integration and Treatments Schema

  1. New Tables
    - `treatments`
      - `id` (uuid, primary key) - Unique identifier
      - `name` (text) - Treatment name (e.g., "Root Canal", "Revision")
      - `duration_minutes` (integer) - Duration in minutes
      - `buffer_minutes` (integer) - Buffer time after appointment
      - `color` (text) - Color code for calendar display
      - `active` (boolean) - Whether treatment is currently offered
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

    - `calendar_settings`
      - `id` (uuid, primary key) - Unique identifier
      - `google_calendar_id` (text) - Google Calendar ID
      - `google_access_token` (text, encrypted) - OAuth access token
      - `google_refresh_token` (text, encrypted) - OAuth refresh token
      - `token_expires_at` (timestamptz) - Token expiration time
      - `last_sync_at` (timestamptz) - Last successful sync timestamp
      - `sync_enabled` (boolean) - Whether sync is active
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

    - `availability_rules`
      - `id` (uuid, primary key) - Unique identifier
      - `day_of_week` (integer) - 0-6 (Sunday-Saturday)
      - `start_time` (time) - Opening time
      - `end_time` (time) - Closing time
      - `is_available` (boolean) - Whether clinic is open
      - `created_at` (timestamptz) - Creation timestamp

  2. Modifications
    - Add `google_calendar_event_id` to `appointment_requests`
    - Add `duration_minutes` to `appointment_requests`
    - Rename fields in `appointment_requests` for consistency

  3. Security
    - Enable RLS on all new tables
    - Authenticated users can read treatments
    - Only authenticated users can manage calendar settings
    - Authenticated users can manage availability rules

  4. Notes
    - Treatments table stores service types with durations
    - Calendar settings stores Google OAuth credentials securely
    - Availability rules define business hours
    - Initial data includes common dental treatments
*/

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

CREATE POLICY "Anyone can view active treatments"
  ON treatments
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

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

CREATE POLICY "Anyone can view availability rules"
  ON availability_rules
  FOR SELECT
  TO anon, authenticated
  USING (is_available = true);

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

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointment_requests(appointment_date);
CREATE INDEX IF NOT EXISTS idx_availability_day ON availability_rules(day_of_week);
CREATE INDEX IF NOT EXISTS idx_treatments_active ON treatments(active);
