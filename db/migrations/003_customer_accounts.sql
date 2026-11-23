-- Keep the existing account IDs, sessions, foreign keys and staff permissions.
-- `admins` is the historical account table name, now shared by clients and staff.
ALTER TABLE admins DROP CONSTRAINT admins_role_check;
ALTER TABLE admins ADD CONSTRAINT admins_role_check CHECK(role IN ('customer','superadmin','viewer'));
