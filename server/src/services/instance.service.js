import { v4 as uuidv4 } from "uuid";
import { query, queryOne, queryAll, transaction } from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";

// Start new process instance
export const startInstance = async (
  orgId,
  userId,
  { workflow_id, initial_data },
) => {
  // Get workflow and first step
  const workflow = await queryOne(
    `SELECT w.*, ws.id as first_step_id 
     FROM workflows w
     LEFT JOIN workflow_steps ws ON ws.workflow_id = w.id
     WHERE w.id = $1 AND w.status = 'active'
     ORDER BY ws.order_index
     LIMIT 1`,
    [workflow_id],
  );

  if (!workflow) {
    throw new AppError("Active workflow not found", 404);
  }

  const instanceId = uuidv4();

  // Create instance
  const instance = await queryOne(
    `INSERT INTO process_instances (id, workflow_id, organization_id, current_step_id, initiated_by, status, data)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      instanceId,
      workflow_id,
      orgId,
      workflow.first_step_id,
      userId,
      "in_progress",
      JSON.stringify(initial_data || {}),
    ],
  );

  // Add history entry
  await query(
    `INSERT INTO instance_history (id, instance_id, step_id, actor_id, action, data)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      uuidv4(),
      instanceId,
      workflow.first_step_id,
      userId,
      "started",
      JSON.stringify(initial_data || {}),
    ],
  );

  return instance;
};

// Get instances for organization
export const getInstances = async (orgId, filters = {}) => {
  let sql = `
    SELECT pi.*, 
           w.name as workflow_name,
           ws.name as current_step_name,
           u.first_name || ' ' || u.last_name as initiated_by_name
    FROM process_instances pi
    JOIN workflows w ON w.id = pi.workflow_id
    LEFT JOIN workflow_steps ws ON ws.id = pi.current_step_id
    LEFT JOIN users u ON u.id = pi.initiated_by
    WHERE pi.organization_id = $1`;

  const params = [orgId];
  let paramIndex = 2;

  if (filters.status) {
    sql += ` AND pi.status = $${paramIndex}`;
    params.push(filters.status);
    paramIndex++;
  }

  if (filters.workflow_id) {
    sql += ` AND pi.workflow_id = $${paramIndex}`;
    params.push(filters.workflow_id);
    paramIndex++;
  }

  sql += " ORDER BY pi.started_at DESC";

  if (filters.limit) {
    sql += ` LIMIT $${paramIndex}`;
    params.push(parseInt(filters.limit));
  }

  return await queryAll(sql, params);
};

// Get instance by ID
export const getInstanceById = async (instanceId) => {
  const instance = await queryOne(
    `SELECT pi.*, 
            w.name as workflow_name,
            ws.name as current_step_name,
            ws.step_type as current_step_type,
            ws.form_schema as current_step_form_schema
     FROM process_instances pi
     JOIN workflows w ON w.id = pi.workflow_id
     LEFT JOIN workflow_steps ws ON ws.id = pi.current_step_id
     WHERE pi.id = $1`,
    [instanceId],
  );

  if (!instance) {
    throw new AppError("Instance not found", 404);
  }

  return instance;
};

// Get instance history
export const getInstanceHistory = async (instanceId) => {
  return await queryAll(
    `SELECT ih.*, 
            ws.name as step_name,
            u.first_name || ' ' || u.last_name as actor_name
     FROM instance_history ih
     LEFT JOIN workflow_steps ws ON ws.id = ih.step_id
     LEFT JOIN users u ON u.id = ih.actor_id
     WHERE ih.instance_id = $1
     ORDER BY ih.created_at DESC`,
    [instanceId],
  );
};

// Execute action on instance
export const executeAction = async (
  instanceId,
  userId,
  { action, data, comment },
) => {
  const instance = await getInstanceById(instanceId);

  if (instance.status !== "in_progress") {
    throw new AppError("Instance is not active", 400);
  }

  // Get current step and its rules
  const currentStep = await queryOne(
    "SELECT * FROM workflow_steps WHERE id = $1",
    [instance.current_step_id],
  );

  const rules = await queryAll("SELECT * FROM step_rules WHERE step_id = $1", [
    instance.current_step_id,
  ]);

  // Merge data
  const instanceData =
    typeof instance.data === "string"
      ? JSON.parse(instance.data)
      : instance.data || {};
  const mergedData = { ...instanceData, ...data };

  let newStatus = instance.status;
  let newStepId = instance.current_step_id;
  let historyAction = action;

  if (action === "approve") {
    // Find transition rule or go to next step
    const transitionRule = rules.find((r) => r.rule_type === "transition");

    if (transitionRule?.target_step_id) {
      newStepId = transitionRule.target_step_id;
    } else {
      // Get next step by order
      const nextStep = await queryOne(
        `SELECT id FROM workflow_steps 
         WHERE workflow_id = $1 AND order_index > $2
         ORDER BY order_index
         LIMIT 1`,
        [instance.workflow_id, currentStep.order_index],
      );

      if (nextStep) {
        newStepId = nextStep.id;
      } else {
        // No more steps - complete
        newStatus = "completed";
        newStepId = null;
      }
    }
    historyAction = "approved";
  } else if (action === "reject") {
    newStatus = "rejected";
    historyAction = "rejected";
  } else if (action === "submit") {
    historyAction = "approved";
    // Same as approve for form steps
    const nextStep = await queryOne(
      `SELECT id FROM workflow_steps 
       WHERE workflow_id = $1 AND order_index > $2
       ORDER BY order_index
       LIMIT 1`,
      [instance.workflow_id, currentStep.order_index],
    );

    if (nextStep) {
      newStepId = nextStep.id;
    } else {
      newStatus = "completed";
      newStepId = null;
    }
  }

  // Update instance
  const updatedInstance = await queryOne(
    `UPDATE process_instances 
     SET current_step_id = $1, status = $2, data = $3, 
         completed_at = CASE WHEN $2 IN ('completed', 'rejected', 'cancelled') THEN NOW() ELSE NULL END
     WHERE id = $4
     RETURNING *`,
    [newStepId, newStatus, JSON.stringify(mergedData), instanceId],
  );

  // Add history entry
  await query(
    `INSERT INTO instance_history (id, instance_id, step_id, actor_id, action, data, comment)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      uuidv4(),
      instanceId,
      currentStep.id,
      userId,
      historyAction,
      JSON.stringify(data || {}),
      comment || null,
    ],
  );

  return updatedInstance;
};

// Add comment to instance
export const addComment = async (instanceId, userId, { comment }) => {
  const instance = await getInstanceById(instanceId);

  await query(
    `INSERT INTO instance_history (id, instance_id, step_id, actor_id, action, comment)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      uuidv4(),
      instanceId,
      instance.current_step_id,
      userId,
      "commented",
      comment,
    ],
  );

  return { success: true };
};

// Cancel instance
export const cancelInstance = async (instanceId, userId) => {
  const instance = await getInstanceById(instanceId);

  if (instance.status !== "in_progress" && instance.status !== "pending") {
    throw new AppError("Instance cannot be cancelled", 400);
  }

  const updated = await queryOne(
    `UPDATE process_instances 
     SET status = 'cancelled', completed_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [instanceId],
  );

  // Add history entry
  await query(
    `INSERT INTO instance_history (id, instance_id, step_id, actor_id, action)
     VALUES ($1, $2, $3, $4, $5)`,
    [uuidv4(), instanceId, instance.current_step_id, userId, "cancelled"],
  );

  return updated;
};

// Get pending tasks for user (steps they can act on)
export const getUserTasks = async (orgId, userRole) => {
  return await queryAll(
    `SELECT pi.*, 
            w.name as workflow_name,
            ws.name as current_step_name,
            ws.step_type as current_step_type
     FROM process_instances pi
     JOIN workflows w ON w.id = pi.workflow_id
     JOIN workflow_steps ws ON ws.id = pi.current_step_id
     WHERE pi.organization_id = $1 
       AND pi.status = 'in_progress'
       AND (ws.assignee_role IS NULL OR ws.assignee_role = $2)
     ORDER BY pi.started_at DESC`,
    [orgId, userRole],
  );
};
