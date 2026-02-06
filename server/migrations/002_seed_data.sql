-- BPMS Seed Data
-- Run this after 001_initial_schema.sql to populate test data

-- ============================================
-- USERS (password for all: "password123")
-- Hash generated with bcrypt, 12 rounds
-- ============================================
INSERT INTO users (id, email, password_hash, first_name, last_name) VALUES
  ('a1111111-1111-1111-1111-111111111111', 'admin@bpms.test', '$2b$12$fZ2wEG4RLB89OVbPcYF6A.u3HDQOVqMxwfR0/4UuNdECSX0Y4JRUa', 'Admin', 'User'),
  ('a2222222-2222-2222-2222-222222222222', 'manager@bpms.test', '$2b$12$fZ2wEG4RLB89OVbPcYF6A.u3HDQOVqMxwfR0/4UuNdECSX0Y4JRUa', 'Manager', 'User'),
  ('a3333333-3333-3333-3333-333333333333', 'user@bpms.test', '$2b$12$fZ2wEG4RLB89OVbPcYF6A.u3HDQOVqMxwfR0/4UuNdECSX0Y4JRUa', 'Regular', 'User');

-- ============================================
-- ORGANIZATIONS
-- ============================================
INSERT INTO organizations (id, name, slug, settings) VALUES
  ('b1111111-1111-1111-1111-111111111111', 'Acme Corporation', 'acme-corp', '{"theme": "dark", "notifications": true}'),
  ('b2222222-2222-2222-2222-222222222222', 'Tech Startup', 'tech-startup', '{"theme": "light"}');

-- ============================================
-- USER-ORGANIZATION MEMBERSHIPS
-- ============================================
INSERT INTO user_organizations (id, user_id, organization_id, role) VALUES
  -- Acme Corp members
  (uuid_generate_v4(), 'a1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111', 'admin'),
  (uuid_generate_v4(), 'a2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111', 'manager'),
  (uuid_generate_v4(), 'a3333333-3333-3333-3333-333333333333', 'b1111111-1111-1111-1111-111111111111', 'user'),
  -- Tech Startup members
  (uuid_generate_v4(), 'a2222222-2222-2222-2222-222222222222', 'b2222222-2222-2222-2222-222222222222', 'admin');

-- ============================================
-- WORKFLOWS
-- ============================================
INSERT INTO workflows (id, organization_id, name, description, status, config, created_by) VALUES
  ('c1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111', 
   'Leave Request', 'Employee leave/vacation request approval workflow', 'active',
   '{"maxDays": 30, "requiresManagerApproval": true}', 'a1111111-1111-1111-1111-111111111111'),
  
  ('c2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111', 
   'Expense Reimbursement', 'Submit and approve expense claims', 'active',
   '{"maxAmount": 5000, "requiresReceipt": true}', 'a1111111-1111-1111-1111-111111111111'),
  
  ('c3333333-3333-3333-3333-333333333333', 'b1111111-1111-1111-1111-111111111111', 
   'New Hire Onboarding', 'Onboarding checklist for new employees', 'draft',
   '{}', 'a1111111-1111-1111-1111-111111111111');

-- ============================================
-- WORKFLOW STEPS - Leave Request
-- ============================================
INSERT INTO workflow_steps (id, workflow_id, name, description, order_index, step_type, form_schema, assignee_role) VALUES
  ('d1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111',
   'Submit Request', 'Employee submits leave request', 0, 'form',
   '{"fields": [{"name": "leaveType", "type": "select", "options": ["Annual", "Sick", "Personal"]}, {"name": "startDate", "type": "date"}, {"name": "endDate", "type": "date"}, {"name": "reason", "type": "textarea"}]}',
   NULL),
  
  ('d2222222-2222-2222-2222-222222222222', 'c1111111-1111-1111-1111-111111111111',
   'Manager Approval', 'Manager reviews and approves/rejects', 1, 'approval',
   '{}', 'manager'),
  
  ('d3333333-3333-3333-3333-333333333333', 'c1111111-1111-1111-1111-111111111111',
   'HR Notification', 'HR is notified of approved leave', 2, 'notification',
   '{}', 'admin');

-- ============================================
-- WORKFLOW STEPS - Expense Reimbursement
-- ============================================
INSERT INTO workflow_steps (id, workflow_id, name, description, order_index, step_type, form_schema, assignee_role) VALUES
  ('d4444444-4444-4444-4444-444444444444', 'c2222222-2222-2222-2222-222222222222',
   'Submit Expense', 'Submit expense claim with receipt', 0, 'form',
   '{"fields": [{"name": "amount", "type": "number"}, {"name": "category", "type": "select", "options": ["Travel", "Meals", "Equipment", "Other"]}, {"name": "description", "type": "textarea"}, {"name": "receiptUrl", "type": "text"}]}',
   NULL),
  
  ('d5555555-5555-5555-5555-555555555555', 'c2222222-2222-2222-2222-222222222222',
   'Manager Review', 'Manager approves expenses under $500', 1, 'approval',
   '{}', 'manager'),
  
  ('d6666666-6666-6666-6666-666666666666', 'c2222222-2222-2222-2222-222222222222',
   'Finance Approval', 'Finance approves expenses over $500', 2, 'approval',
   '{}', 'admin');

-- ============================================
-- STEP RULES
-- ============================================
INSERT INTO step_rules (id, step_id, rule_type, condition, target_step_id) VALUES
  -- If expense > 500, skip to Finance Approval
  (uuid_generate_v4(), 'd5555555-5555-5555-5555-555555555555', 'transition',
   '{"operator": "AND", "rules": [{"field": "amount", "operator": ">", "value": 500}]}',
   'd6666666-6666-6666-6666-666666666666');

-- ============================================
-- PROCESS INSTANCES (Sample running processes)
-- ============================================
INSERT INTO process_instances (id, workflow_id, organization_id, current_step_id, initiated_by, status, data) VALUES
  -- Pending leave request
  ('e1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 
   'b1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222',
   'a3333333-3333-3333-3333-333333333333', 'in_progress',
   '{"leaveType": "Annual", "startDate": "2026-03-01", "endDate": "2026-03-05", "reason": "Family vacation"}'),
  
  -- Completed expense claim
  ('e2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 
   'b1111111-1111-1111-1111-111111111111', NULL,
   'a2222222-2222-2222-2222-222222222222', 'completed',
   '{"amount": 150, "category": "Meals", "description": "Team lunch", "receiptUrl": "https://example.com/receipt.jpg"}');

-- Update completed_at for completed instance
UPDATE process_instances SET completed_at = NOW() - INTERVAL '2 days' WHERE id = 'e2222222-2222-2222-2222-222222222222';

-- ============================================
-- INSTANCE HISTORY
-- ============================================
INSERT INTO instance_history (id, instance_id, step_id, actor_id, action, data, comment) VALUES
  -- Leave request history
  (uuid_generate_v4(), 'e1111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111',
   'a3333333-3333-3333-3333-333333333333', 'started',
   '{"leaveType": "Annual", "startDate": "2026-03-01", "endDate": "2026-03-05", "reason": "Family vacation"}', NULL),
  
  (uuid_generate_v4(), 'e1111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111',
   'a3333333-3333-3333-3333-333333333333', 'approved', '{}', 'Submitted for review'),
  
  -- Expense claim history
  (uuid_generate_v4(), 'e2222222-2222-2222-2222-222222222222', 'd4444444-4444-4444-4444-444444444444',
   'a2222222-2222-2222-2222-222222222222', 'started', '{"amount": 150}', NULL),
  
  (uuid_generate_v4(), 'e2222222-2222-2222-2222-222222222222', 'd5555555-5555-5555-5555-555555555555',
   'a2222222-2222-2222-2222-222222222222', 'approved', '{}', 'Approved - valid receipt');

-- ============================================
-- NOTIFICATIONS
-- ============================================
INSERT INTO notifications (id, user_id, organization_id, title, message, type, is_read, metadata) VALUES
  (uuid_generate_v4(), 'a2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111',
   'Action Required', 'You have a pending leave request to review', 'action_required', false,
   '{"instance_id": "e1111111-1111-1111-1111-111111111111"}'),
  
  (uuid_generate_v4(), 'a3333333-3333-3333-3333-333333333333', 'b1111111-1111-1111-1111-111111111111',
   'Request Submitted', 'Your leave request has been submitted for approval', 'status_change', true,
   '{"instance_id": "e1111111-1111-1111-1111-111111111111"}'),
  
  (uuid_generate_v4(), 'a2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111',
   'Expense Approved', 'Your expense claim for $150 has been approved', 'status_change', true,
   '{"instance_id": "e2222222-2222-2222-2222-222222222222"}');

-- ============================================
-- TEST ACCOUNTS SUMMARY
-- ============================================
-- | Email              | Password     | Role in Acme Corp |
-- |--------------------|--------------|-------------------|
-- | admin@bpms.test    | password123  | admin             |
-- | manager@bpms.test  | password123  | manager           |
-- | user@bpms.test     | password123  | user              |
