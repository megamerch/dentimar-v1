/*
  # Create contact submissions table

  1. New Tables
    - `contact_submissions`
      - `id` (uuid, primary key) - Unique identifier for each submission
      - `name` (text) - Full name of the person submitting
      - `email` (text) - Email address for contact
      - `phone` (text, optional) - Phone number if provided
      - `message` (text) - The message content
      - `created_at` (timestamptz) - Timestamp of submission
      - `read` (boolean) - Whether the submission has been read by staff
  
  2. Security
    - Enable RLS on `contact_submissions` table
    - Add policy for public users to insert their contact submissions
    - Add policy for authenticated users (staff) to view all submissions
    - Add policy for authenticated users (staff) to update read status
  
  3. Notes
    - Public users can only insert new submissions
    - Only authenticated staff members can read and manage submissions
    - Submissions are timestamped for tracking purposes
*/

CREATE TABLE IF NOT EXISTS contact_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text DEFAULT '',
  message text NOT NULL,
  created_at timestamptz DEFAULT now(),
  read boolean DEFAULT false
);

ALTER TABLE contact_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit contact form"
  ON contact_submissions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view all submissions"
  ON contact_submissions
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can update read status"
  ON contact_submissions
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
