/*
  # Fix Admin Users RLS Policy

  ## Changes
  - Drop existing INSERT policy that causes infinite recursion
  - Add new INSERT policy that allows service role to create first admin
  - Super admins can still create additional admins once one exists
*/

-- Drop the problematic policy
DROP POLICY IF EXISTS "Super admins can insert admin users" ON admin_users;

-- Create new policy that allows inserting if either:
-- 1. The user is authenticated and a super_admin already exists in the table
-- 2. OR the table is empty (allows creating first admin)
CREATE POLICY "Allow admin user creation"
  ON admin_users FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT COUNT(*) FROM admin_users) = 0
    OR
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.role = 'super_admin'
    )
  );
