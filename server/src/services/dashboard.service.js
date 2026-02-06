import { queryOne, queryAll } from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";

// Get organization stats
export const getOrganizationStats = async (orgId) => {
  // Workflow stats
  const workflowStats = await queryOne(
    `SELECT 
       COUNT(*) FILTER (WHERE status = 'active') as active,
       COUNT(*) FILTER (WHERE status = 'draft') as draft,
       COUNT(*) FILTER (WHERE status = 'archived') as archived,
       COUNT(*) as total
     FROM workflows
     WHERE organization_id = $1`,
    [orgId],
  );

  // Instance stats
  const instanceStats = await queryOne(
    `SELECT 
       COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress,
       COUNT(*) FILTER (WHERE status = 'pending') as pending,
       COUNT(*) FILTER (WHERE status = 'completed') as completed,
       COUNT(*) FILTER (WHERE status = 'rejected') as rejected,
       COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled,
       COUNT(*) as total
     FROM process_instances
     WHERE organization_id = $1`,
    [orgId],
  );

  // Average completion time (in hours)
  const avgTime = await queryOne(
    `SELECT 
       AVG(EXTRACT(EPOCH FROM (completed_at - started_at)) / 3600) as avg_hours
     FROM process_instances
     WHERE organization_id = $1 
       AND status = 'completed' 
       AND completed_at IS NOT NULL`,
    [orgId],
  );

  // Member count
  const memberCount = await queryOne(
    "SELECT COUNT(*) as count FROM user_organizations WHERE organization_id = $1",
    [orgId],
  );

  return {
    workflows: {
      active: parseInt(workflowStats?.active || 0),
      draft: parseInt(workflowStats?.draft || 0),
      archived: parseInt(workflowStats?.archived || 0),
      total: parseInt(workflowStats?.total || 0),
    },
    instances: {
      in_progress: parseInt(instanceStats?.in_progress || 0),
      pending: parseInt(instanceStats?.pending || 0),
      completed: parseInt(instanceStats?.completed || 0),
      rejected: parseInt(instanceStats?.rejected || 0),
      cancelled: parseInt(instanceStats?.cancelled || 0),
      total: parseInt(instanceStats?.total || 0),
    },
    avgCompletionTimeHours: Math.round(avgTime?.avg_hours || 0),
    memberCount: parseInt(memberCount?.count || 0),
  };
};

// Get recent activity
export const getRecentActivity = async (orgId, limit = 10) => {
  return await queryAll(
    `SELECT ih.*, 
            pi.id as instance_id,
            w.name as workflow_name,
            ws.name as step_name,
            u.first_name || ' ' || u.last_name as actor_name
     FROM instance_history ih
     JOIN process_instances pi ON pi.id = ih.instance_id
     JOIN workflows w ON w.id = pi.workflow_id
     LEFT JOIN workflow_steps ws ON ws.id = ih.step_id
     LEFT JOIN users u ON u.id = ih.actor_id
     WHERE pi.organization_id = $1
     ORDER BY ih.created_at DESC
     LIMIT $2`,
    [orgId, limit],
  );
};

// Get workflow performance
export const getWorkflowPerformance = async (orgId) => {
  return await queryAll(
    `SELECT 
       w.id as workflow_id,
       w.name as workflow_name,
       COUNT(pi.id) as total_instances,
       COUNT(*) FILTER (WHERE pi.status = 'completed') as completed_count,
       ROUND(
         COUNT(*) FILTER (WHERE pi.status = 'completed') * 100.0 / NULLIF(COUNT(pi.id), 0)
       ) as completion_rate,
       ROUND(
         AVG(EXTRACT(EPOCH FROM (pi.completed_at - pi.started_at)) / 3600) 
         FILTER (WHERE pi.status = 'completed')
       ) as avg_completion_hours
     FROM workflows w
     LEFT JOIN process_instances pi ON pi.workflow_id = w.id
     WHERE w.organization_id = $1
     GROUP BY w.id, w.name
     ORDER BY total_instances DESC`,
    [orgId],
  );
};
