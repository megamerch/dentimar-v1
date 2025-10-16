/*
  # Create appointment requests table

  1. New Tables
    - `appointment_requests`
      - `id` (uuid, primary key) - Unique identifier for each appointment request
      - `full_name` (text) - Patient's full name
      - `email` (text) - Patient's email address
      - `existing_patient` (text) - Whether they are an existing patient (yes/no)
      - `date_of_birth` (date) - Patient's date of birth
      - `id_type` (text) - Type of identification (NIE, DNI, Passport)
      - `id_number` (text) - Identification number
      - `phone_number` (text) - Patient's phone number
      - `service_type` (text) - Type of dental service requested
      - `preferred_date` (date) - Preferred appointment date
      - `preferred_time` (text) - Preferred appointment time
      - `additional_info` (text, optional) - Any additional information from patient
      - `created_at` (timestamptz) - Timestamp of submission
      - `status` (text) - Status of the appointment request (pending, confirmed, completed, cancelled)
  
  2. Security
    - Enable RLS on `appointment_requests` table
    - Add policy for public users to insert their appointment requests
    - Add policy for authenticated users (staff) to view all requests
    - Add policy for authenticated users (staff) to update request status
  
  3. Notes
    - Public users can only insert new appointment requests
    - Only authenticated staff members can read and manage requests
    - All requests are timestamped for tracking
    - Status field helps track appointment lifecycle
*/

CREATE TABLE IF NOT EXISTS appointment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL,
  existing_patient text NOT NULL,
  date_of_birth date NOT NULL,
  id_type text NOT NULL DEFAULT 'NIE',
  id_number text NOT NULL,
  phone_number text NOT NULL,
  service_type text NOT NULL,
  preferred_date date NOT NULL,
  preferred_time text NOT NULL,
  additional_info text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  status text DEFAULT 'pending'
);

ALTER TABLE appointment_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit appointment request"
  ON appointment_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view all requests"
  ON appointment_requests
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can update request status"
  ON appointment_requests
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
