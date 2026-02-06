import { v4 as uuidv4 } from "uuid";
import { query, queryOne, queryAll } from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";

// Create notification
export const createNotification = async ({
  user_id,
  organization_id,
  title,
  message,
  type,
  metadata,
}) => {
  const data = await queryOne(
    `INSERT INTO notifications (id, user_id, organization_id, title, message, type, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      uuidv4(),
      user_id,
      organization_id,
      title,
      message,
      type || "system",
      JSON.stringify(metadata || {}),
    ],
  );

  return data;
};

// Get user notifications
export const getUserNotifications = async (userId, options = {}) => {
  let sql = "SELECT * FROM notifications WHERE user_id = $1";
  const params = [userId];
  let paramIndex = 2;

  if (options.organization_id) {
    sql += ` AND organization_id = $${paramIndex}`;
    params.push(options.organization_id);
    paramIndex++;
  }

  if (options.unread_only) {
    sql += " AND is_read = FALSE";
  }

  sql += " ORDER BY created_at DESC";

  if (options.limit) {
    sql += ` LIMIT $${paramIndex}`;
    params.push(parseInt(options.limit));
  }

  return await queryAll(sql, params);
};

// Get unread count
export const getUnreadCount = async (userId, organizationId) => {
  let sql =
    "SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = FALSE";
  const params = [userId];

  if (organizationId) {
    sql += " AND organization_id = $2";
    params.push(organizationId);
  }

  const result = await queryOne(sql, params);
  return { count: parseInt(result?.count || 0) };
};

// Mark notification as read
export const markAsRead = async (notificationId, userId) => {
  await query(
    "UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2",
    [notificationId, userId],
  );
  return { success: true };
};

// Mark all as read
export const markAllAsRead = async (userId, organizationId) => {
  let sql =
    "UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE";
  const params = [userId];

  if (organizationId) {
    sql += " AND organization_id = $2";
    params.push(organizationId);
  }

  await query(sql, params);
  return { success: true };
};

// Delete notification
export const deleteNotification = async (notificationId, userId) => {
  await query("DELETE FROM notifications WHERE id = $1 AND user_id = $2", [
    notificationId,
    userId,
  ]);
  return { success: true };
};

// Helper: Notify about action required
export const notifyActionRequired = async (
  userId,
  orgId,
  instanceId,
  workflowName,
  stepName,
) => {
  return createNotification({
    user_id: userId,
    organization_id: orgId,
    title: "Action Required",
    message: `You have a pending task in "${workflowName}" - ${stepName}`,
    type: "action_required",
    metadata: { instance_id: instanceId },
  });
};

// Helper: Notify about status change
export const notifyStatusChange = async (
  userId,
  orgId,
  instanceId,
  workflowName,
  newStatus,
) => {
  return createNotification({
    user_id: userId,
    organization_id: orgId,
    title: "Process Status Update",
    message: `"${workflowName}" status changed to ${newStatus}`,
    type: "status_change",
    metadata: { instance_id: instanceId, status: newStatus },
  });
};
