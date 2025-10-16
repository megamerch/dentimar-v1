/*
  # Admin and File Management System

  ## Overview
  Creates a secure admin authentication system with file management capabilities
  for photos, quotes, and invoices used on the Dentimar website.

  ## New Tables

  ### 1. `admin_users`
  Stores admin user accounts with secure authentication
  - `id` (uuid, primary key) - References auth.users
  - `email` (text, unique) - Admin email address
  - `full_name` (text) - Admin's full name
  - `role` (text) - Admin role (super_admin, admin, viewer)
  - `created_at` (timestamptz) - Account creation timestamp
  - `last_login` (timestamptz) - Last successful login

  ### 2. `file_categories`
  Categorizes files for organization
  - `id` (uuid, primary key)
  - `name` (text, unique) - Category name (photos, documents, logos)
  - `description` (text) - Category description
  - `created_at` (timestamptz)

  ### 3. `files`
  Tracks all uploaded files with metadata
  - `id` (uuid, primary key)
  - `category_id` (uuid, foreign key) - Links to file_categories
  - `filename` (text) - Original filename
  - `storage_path` (text) - Path in Supabase Storage
  - `file_type` (text) - MIME type
  - `file_size` (integer) - Size in bytes
  - `uploaded_by` (uuid, foreign key) - Admin who uploaded
  - `title` (text) - Display title
  - `description` (text) - File description
  - `tags` (text array) - Searchable tags
  - `is_active` (boolean) - Visibility status
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 4. `quotes`
  Manages patient quotes
  - `id` (uuid, primary key)
  - `patient_name` (text) - Patient name
  - `patient_email` (text) - Patient email
  - `patient_phone` (text) - Contact number
  - `service_description` (text) - Services quoted
  - `amount` (decimal) - Quote amount
  - `currency` (text) - Currency code (EUR)
  - `status` (text) - Quote status (draft, sent, accepted, rejected)
  - `valid_until` (date) - Quote expiration date
  - `notes` (text) - Internal notes
  - `pdf_file_id` (uuid, foreign key) - Links to files table
  - `created_by` (uuid, foreign key) - Admin who created
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 5. `invoices`
  Manages patient invoices
  - `id` (uuid, primary key)
  - `quote_id` (uuid, foreign key) - Optional link to quote
  - `invoice_number` (text, unique) - Invoice number
  - `patient_name` (text)
  - `patient_email` (text)
  - `patient_phone` (text)
  - `service_description` (text)
  - `amount` (decimal)
  - `currency` (text)
  - `tax_rate` (decimal) - Tax percentage
  - `tax_amount` (decimal) - Calculated tax
  - `total_amount` (decimal) - Total with tax
  - `status` (text) - Invoice status (draft, sent, paid, overdue, cancelled)
  - `issue_date` (date)
  - `due_date` (date)
  - `paid_date` (date)
  - `payment_method` (text)
  - `notes` (text)
  - `pdf_file_id` (uuid, foreign key)
  - `created_by` (uuid, foreign key)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ## Security (RLS Policies)

  ### admin_users
  - Only authenticated admins can view admin list
  - Admins can update their own profile
  - Super admins can manage all admin accounts

  ### file_categories
  - Anyone authenticated can view categories
  - Only admins can create/modify categories

  ### files
  - Public can view active files (for website display)
  - Only admins can upload, modify, or delete files
  - Files are soft-deleted (is_active = false)

  ### quotes
  - Only admins can view and manage all quotes
  - Patients can view their own quotes via shared link (future feature)

  ### invoices
  - Only admins can view and manage all invoices
  - Strict access control for financial data

  ## Important Notes
  1. Admin users must be created via Supabase Auth first
  2. Storage buckets for files created separately
  3. All financial amounts stored as decimal for precision
  4. Soft delete pattern used for files (is_active flag)
  5. Invoice numbers auto-generated with sequence
  6. All tables have proper indexes for performance
*/

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'viewer')),
  created_at timestamptz DEFAULT now(),
  last_login timestamptz
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all admin users"
  ON admin_users FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can update own profile"
  ON admin_users FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Super admins can insert admin users"
  ON admin_users FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.role = 'super_admin'
    )
  );

CREATE POLICY "Super admins can delete admin users"
  ON admin_users FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.role = 'super_admin'
    )
  );

-- Create file_categories table
CREATE TABLE IF NOT EXISTS file_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE file_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view categories"
  ON file_categories FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage categories"
  ON file_categories FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.role IN ('super_admin', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.role IN ('super_admin', 'admin')
    )
  );

-- Insert default categories
INSERT INTO file_categories (name, description) VALUES
  ('photos', 'Website photos and gallery images'),
  ('logos', 'Company logos and branding assets'),
  ('documents', 'General documents and files'),
  ('quotes', 'Quote PDF files'),
  ('invoices', 'Invoice PDF files')
ON CONFLICT (name) DO NOTHING;

-- Create files table
CREATE TABLE IF NOT EXISTS files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES file_categories(id) ON DELETE SET NULL,
  filename text NOT NULL,
  storage_path text UNIQUE NOT NULL,
  file_type text NOT NULL,
  file_size integer NOT NULL,
  uploaded_by uuid REFERENCES admin_users(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text DEFAULT '',
  tags text[] DEFAULT '{}',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active files"
  ON files FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "Admins can view all files"
  ON files FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can insert files"
  ON files FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can update files"
  ON files FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can delete files"
  ON files FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Create quotes table
CREATE TABLE IF NOT EXISTS quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_name text NOT NULL,
  patient_email text NOT NULL,
  patient_phone text DEFAULT '',
  service_description text NOT NULL,
  amount decimal(10,2) NOT NULL,
  currency text DEFAULT 'EUR',
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'accepted', 'rejected')),
  valid_until date,
  notes text DEFAULT '',
  pdf_file_id uuid REFERENCES files(id) ON DELETE SET NULL,
  created_by uuid REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all quotes"
  ON quotes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can insert quotes"
  ON quotes FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can update quotes"
  ON quotes FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can delete quotes"
  ON quotes FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Create invoices table with sequence for invoice numbers
CREATE SEQUENCE IF NOT EXISTS invoice_number_seq START 1000;

CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id uuid REFERENCES quotes(id) ON DELETE SET NULL,
  invoice_number text UNIQUE NOT NULL DEFAULT 'INV-' || nextval('invoice_number_seq')::text,
  patient_name text NOT NULL,
  patient_email text NOT NULL,
  patient_phone text DEFAULT '',
  service_description text NOT NULL,
  amount decimal(10,2) NOT NULL,
  currency text DEFAULT 'EUR',
  tax_rate decimal(5,2) DEFAULT 21.00,
  tax_amount decimal(10,2) NOT NULL,
  total_amount decimal(10,2) NOT NULL,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
  issue_date date DEFAULT CURRENT_DATE,
  due_date date,
  paid_date date,
  payment_method text DEFAULT '',
  notes text DEFAULT '',
  pdf_file_id uuid REFERENCES files(id) ON DELETE SET NULL,
  created_by uuid REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all invoices"
  ON invoices FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can insert invoices"
  ON invoices FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can update invoices"
  ON invoices FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can delete invoices"
  ON invoices FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_files_category ON files(category_id);
CREATE INDEX IF NOT EXISTS idx_files_uploaded_by ON files(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_files_is_active ON files(is_active);
CREATE INDEX IF NOT EXISTS idx_files_tags ON files USING gin(tags);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_quotes_created_by ON quotes(created_by);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_quote_id ON invoices(quote_id);
CREATE INDEX IF NOT EXISTS idx_invoices_created_by ON invoices(created_by);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at
DROP TRIGGER IF EXISTS update_files_updated_at ON files;
CREATE TRIGGER update_files_updated_at
  BEFORE UPDATE ON files
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_quotes_updated_at ON quotes;
CREATE TRIGGER update_quotes_updated_at
  BEFORE UPDATE ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_invoices_updated_at ON invoices;
CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();