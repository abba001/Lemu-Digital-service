/*
# Tighten admin membership permissions

1. Purpose
Remove unnecessary direct write privileges from the admin membership table.
Admin membership must only be created by the protected first-admin function,
never by browser requests.

2. Modified Tables
- `admin_users`
  - Authenticated users retain only SELECT access to their own membership row.
  - INSERT, UPDATE, and DELETE are removed from authenticated users.
  - The SECURITY DEFINER `claim_first_admin` function remains the only path used
    by the application to create the initial admin membership.

3. Security
- Row Level Security remains enabled.
- The existing own-membership SELECT policy remains unchanged.
- No existing rows are changed or deleted.
*/

REVOKE INSERT, UPDATE, DELETE ON admin_users FROM authenticated;
GRANT SELECT ON admin_users TO authenticated;
