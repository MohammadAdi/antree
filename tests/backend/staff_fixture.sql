-- Synthetic local test data. Run after provisioning admin@example.invalid in Menteng.
INSERT INTO staff_accounts (id, tenant_id, branch_id, normalized_email, password_hash, role)
SELECT '50000000-0000-4000-8000-000000000001', tenant_id, branch_id,
       'OPERATOR@EXAMPLE.INVALID', password_hash, 'Operator'
FROM staff_accounts
WHERE normalized_email = 'ADMIN@EXAMPLE.INVALID'
  AND tenant_id = '10000000-0000-4000-8000-000000000001'
  AND branch_id = '20000000-0000-4000-8000-000000000001';
