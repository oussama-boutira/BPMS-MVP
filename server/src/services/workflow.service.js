import { v4 as uuidv4 } from "uuid";
import { query, queryOne, queryAll } from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";

// Create workflow
export const createWorkflow = async (
  orgId,
  userId,
  { name, description, config },
) => {
  const workflowId = uuidv4();

  const data = await queryOne(
    `INSERT INTO workflows (id, organization_id, name, description, config, created_by, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      workflowId,
      orgId,
      name,
      description || null,
      JSON.stringify(config || {}),
      userId,
      "draft",
    ],
  );

  if (!data) {
    throw new AppError("Failed to create workflow", 500);
  }

  return data;
};

// Get workflows for organization
export const getWorkflows = async (orgId, status) => {
  let sql = `
    SELECT w.*, 
           (SELECT COUNT(*) FROM workflow_steps ws WHERE ws.workflow_id = w.id) as step_count
    FROM workflows w
    WHERE w.organization_id = $1`;

  const params = [orgId];

  if (status) {
    sql += " AND w.status = $2";
    params.push(status);
  }

  sql += " ORDER BY w.created_at DESC";

  return await queryAll(sql, params);
};

// Get workflow by ID with steps
export const getWorkflowById = async (workflowId) => {
  const workflow = await queryOne("SELECT * FROM workflows WHERE id = $1", [
    workflowId,
  ]);

  if (!workflow) {
    throw new AppError("Workflow not found", 404);
  }

  // Get steps
  const steps = await queryAll(
    "SELECT * FROM workflow_steps WHERE workflow_id = $1 ORDER BY order_index",
    [workflowId],
  );

  // Get rules for each step
  for (const step of steps) {
    const rules = await queryAll(
      "SELECT * FROM step_rules WHERE step_id = $1",
      [step.id],
    );
    step.rules = rules;
  }

  workflow.steps = steps;
  return workflow;
};

// Update workflow
export const updateWorkflow = async (workflowId, updates) => {
  const allowedUpdates = ["name", "description", "config"];
  const updateFields = [];
  const values = [workflowId];
  let paramIndex = 2;

  for (const key of allowedUpdates) {
    if (updates[key] !== undefined) {
      updateFields.push(`${key} = $${paramIndex}`);
      values.push(
        key === "config" ? JSON.stringify(updates[key]) : updates[key],
      );
      paramIndex++;
    }
  }

  if (updateFields.length === 0) {
    throw new AppError("No valid fields to update", 400);
  }

  const data = await queryOne(
    `UPDATE workflows SET ${updateFields.join(", ")}, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    values,
  );

  if (!data) {
    throw new AppError("Failed to update workflow", 500);
  }

  return data;
};

// Delete workflow
export const deleteWorkflow = async (workflowId) => {
  await query("DELETE FROM workflows WHERE id = $1", [workflowId]);
  return { success: true };
};

// Publish workflow (set status to active)
export const publishWorkflow = async (workflowId) => {
  // Check if workflow has at least one step
  const steps = await queryAll(
    "SELECT id FROM workflow_steps WHERE workflow_id = $1",
    [workflowId],
  );

  if (steps.length === 0) {
    throw new AppError("Cannot publish workflow without steps", 400);
  }

  const data = await queryOne(
    `UPDATE workflows SET status = 'active', updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [workflowId],
  );

  return data;
};

// Add step to workflow
export const addWorkflowStep = async (
  workflowId,
  { name, description, step_type, form_schema, assignee_role, timeout_hours },
) => {
  // Get max order index
  const maxOrder = await queryOne(
    "SELECT COALESCE(MAX(order_index), -1) as max_order FROM workflow_steps WHERE workflow_id = $1",
    [workflowId],
  );

  const stepId = uuidv4();
  const orderIndex = (maxOrder?.max_order ?? -1) + 1;

  const data = await queryOne(
    `INSERT INTO workflow_steps (id, workflow_id, name, description, order_index, step_type, form_schema, assignee_role, timeout_hours)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      stepId,
      workflowId,
      name,
      description || null,
      orderIndex,
      step_type || "form",
      JSON.stringify(form_schema || {}),
      assignee_role || null,
      timeout_hours || null,
    ],
  );

  return data;
};

// Update workflow step
export const updateWorkflowStep = async (stepId, updates) => {
  const allowedUpdates = [
    "name",
    "description",
    "step_type",
    "form_schema",
    "assignee_role",
    "timeout_hours",
    "order_index",
  ];
  const updateFields = [];
  const values = [stepId];
  let paramIndex = 2;

  for (const key of allowedUpdates) {
    if (updates[key] !== undefined) {
      updateFields.push(`${key} = $${paramIndex}`);
      values.push(
        key === "form_schema" ? JSON.stringify(updates[key]) : updates[key],
      );
      paramIndex++;
    }
  }

  if (updateFields.length === 0) {
    throw new AppError("No valid fields to update", 400);
  }

  const data = await queryOne(
    `UPDATE workflow_steps SET ${updateFields.join(", ")}
     WHERE id = $1
     RETURNING *`,
    values,
  );

  return data;
};

// Delete workflow step
export const deleteWorkflowStep = async (stepId) => {
  await query("DELETE FROM workflow_steps WHERE id = $1", [stepId]);
  return { success: true };
};

// Add rule to step
export const addStepRule = async (
  stepId,
  { rule_type, condition, target_step_id },
) => {
  const ruleId = uuidv4();

  const data = await queryOne(
    `INSERT INTO step_rules (id, step_id, rule_type, condition, target_step_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      ruleId,
      stepId,
      rule_type,
      JSON.stringify(condition),
      target_step_id || null,
    ],
  );

  return data;
};

// Update step rule
export const updateStepRule = async (ruleId, updates) => {
  const updateFields = [];
  const values = [ruleId];
  let paramIndex = 2;

  if (updates.condition !== undefined) {
    updateFields.push(`condition = $${paramIndex}`);
    values.push(JSON.stringify(updates.condition));
    paramIndex++;
  }

  if (updates.target_step_id !== undefined) {
    updateFields.push(`target_step_id = $${paramIndex}`);
    values.push(updates.target_step_id);
    paramIndex++;
  }

  if (updateFields.length === 0) {
    throw new AppError("No valid fields to update", 400);
  }

  const data = await queryOne(
    `UPDATE step_rules SET ${updateFields.join(", ")}
     WHERE id = $1
     RETURNING *`,
    values,
  );

  return data;
};

// Delete step rule
export const deleteStepRule = async (ruleId) => {
  await query("DELETE FROM step_rules WHERE id = $1", [ruleId]);
  return { success: true };
};
