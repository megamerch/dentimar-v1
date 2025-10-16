/*
  # Update Business Hours and Add Blocked Time Management

  1. Changes
    - Update availability_rules to reflect 8 AM - 8 PM business hours
    - Create blocked_time_slots table for managing blocked periods (lunch breaks, etc.)
    - Add is_admin_override column to appointment_requests
    - Insert default blocked time for 2 PM - 4 PM daily
    
  2. New Tables
    - `blocked_time_slots`
      - `id` (uuid, primary key) - Unique identifier
      - `start_time` (time) - Start time of blocked period
      - `end_time` (time) - End time of blocked period
      - `days_of_week` (integer array) - Days this block applies to (0-6)
      - `reason` (text) - Reason for block (e.g., "Lunch break")
      - `block_website_bookings` (boolean) - Whether to block public bookings
      - `active` (boolean) - Whether rule is active
      - `created_at` (timestamptz) - Creation timestamp
      
  3. Modifications
    - Add `is_admin_override` to `appointment_requests` table
    
  4. Security
    - Enable RLS on blocked_time_slots table
    - Public users can view active blocked times
    - Only authenticated users can manage blocked times
*/

-- Create blocked_time_slots table
CREATE TABLE IF NOT EXISTS blocked_time_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  start_time time NOT NULL,
  end_time time NOT NULL,
  days_of_week integer[] NOT NULL DEFAULT ARRAY[1,2,3,4,5,6,0],
  reason text DEFAULT '',
  block_website_bookings boolean DEFAULT true,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE blocked_time_slots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active blocked time slots"
  ON blocked_time_slots
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

CREATE POLICY "Authenticated users can manage blocked time slots"
  ON blocked_time_slots
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Add is_admin_override column to appointment_requests
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointment_requests' AND column_name = 'is_admin_override'
  ) THEN
    ALTER TABLE appointment_requests ADD COLUMN is_admin_override boolean DEFAULT false;
  END IF;
END $$;

-- Update existing availability rules to 8 AM - 8 PM
UPDATE availability_rules
SET 
  start_time = '08:00:00',
  end_time = '20:00:00'
WHERE is_available = true;

-- Insert blocked time slot for 2 PM - 4 PM (lunch/break period)
INSERT INTO blocked_time_slots (start_time, end_time, days_of_week, reason, block_website_bookings, active)
VALUES ('14:00:00', '16:00:00', ARRAY[1,2,3,4,5,6,0], 'Lunch break - Admin override allowed', true, true)
ON CONFLICT DO NOTHING;

-- Create index for faster queries on blocked time slots
CREATE INDEX IF NOT EXISTS idx_blocked_time_slots_active ON blocked_time_slots(active) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_appointment_requests_admin_override ON appointment_requests(is_admin_override) WHERE is_admin_override = true;