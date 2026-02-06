import { Router } from "express";
import { query, validationResult } from "express-validator";
import * as dashboardService from "../services/dashboard.service.js";
import * as instanceService from "../services/instance.service.js";
import { authenticate, ensureOrgMember } from "../middleware/auth.js";

const router = Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

// GET /api/dashboard/stats - Get organization statistics
router.get(
  "/stats",
  authenticate,
  [
    query("organization_id").isUUID().withMessage("Organization ID required"),
    validate,
  ],
  async (req, res, next) => {
    try {
      req.params.organizationId = req.query.organization_id;
      await new Promise((resolve, reject) => {
        ensureOrgMember(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const stats = await dashboardService.getOrganizationStats(
        req.query.organization_id,
      );
      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/dashboard/my-tasks - Get pending tasks for current user
router.get(
  "/my-tasks",
  authenticate,
  [
    query("organization_id").isUUID().withMessage("Organization ID required"),
    validate,
  ],
  async (req, res, next) => {
    try {
      const tasks = await instanceService.getUserPendingTasks(
        req.user.id,
        req.query.organization_id,
      );
      res.json({ success: true, data: tasks });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/dashboard/recent-activity - Get recent activity
router.get(
  "/recent-activity",
  authenticate,
  [
    query("organization_id").isUUID().withMessage("Organization ID required"),
    query("limit").optional().isInt({ min: 1, max: 50 }),
    validate,
  ],
  async (req, res, next) => {
    try {
      req.params.organizationId = req.query.organization_id;
      await new Promise((resolve, reject) => {
        ensureOrgMember(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const activity = await dashboardService.getRecentActivity(
        req.query.organization_id,
        req.query.limit ? parseInt(req.query.limit) : 20,
      );
      res.json({ success: true, data: activity });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/dashboard/workflow-performance - Get workflow performance stats
router.get(
  "/workflow-performance",
  authenticate,
  [
    query("organization_id").isUUID().withMessage("Organization ID required"),
    validate,
  ],
  async (req, res, next) => {
    try {
      req.params.organizationId = req.query.organization_id;
      await new Promise((resolve, reject) => {
        ensureOrgMember(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const performance = await dashboardService.getWorkflowPerformance(
        req.query.organization_id,
      );
      res.json({ success: true, data: performance });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
