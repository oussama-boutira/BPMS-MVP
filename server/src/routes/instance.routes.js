import { Router } from "express";
import { body, query, validationResult } from "express-validator";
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

// POST /api/instances - Start new instance
router.post(
  "/",
  authenticate,
  [
    body("workflow_id").isUUID().withMessage("Valid workflow ID required"),
    body("organization_id")
      .isUUID()
      .withMessage("Valid organization ID required"),
    body("data").optional().isObject(),
    validate,
  ],
  async (req, res, next) => {
    try {
      req.params.organizationId = req.body.organization_id;
      await new Promise((resolve, reject) => {
        ensureOrgMember(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const instance = await instanceService.startInstance(
        req.body.workflow_id,
        req.user.id,
        req.body.organization_id,
        req.body.data || {},
      );
      res.status(201).json({ success: true, data: instance });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/instances - List instances
router.get(
  "/",
  authenticate,
  [
    query("organization_id").isUUID().withMessage("Organization ID required"),
    query("status")
      .optional()
      .isIn(["pending", "in_progress", "completed", "rejected", "cancelled"]),
    query("workflow_id").optional().isUUID(),
    query("limit").optional().isInt({ min: 1, max: 100 }),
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

      const instances = await instanceService.getInstances(
        req.query.organization_id,
        {
          status: req.query.status,
          workflow_id: req.query.workflow_id,
          limit: req.query.limit ? parseInt(req.query.limit) : undefined,
        },
      );
      res.json({ success: true, data: instances });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/instances/my-tasks - Get user's pending tasks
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

// GET /api/instances/:id - Get instance details
router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const instance = await instanceService.getInstanceById(req.params.id);

    req.params.organizationId = instance.organization_id;
    await new Promise((resolve, reject) => {
      ensureOrgMember(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({ success: true, data: instance });
  } catch (error) {
    next(error);
  }
});

// GET /api/instances/:id/history - Get instance history
router.get("/:id/history", authenticate, async (req, res, next) => {
  try {
    const instance = await instanceService.getInstanceById(req.params.id);

    req.params.organizationId = instance.organization_id;
    await new Promise((resolve, reject) => {
      ensureOrgMember(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const history = await instanceService.getInstanceHistory(req.params.id);
    res.json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
});

// POST /api/instances/:id/action - Execute action
router.post(
  "/:id/action",
  authenticate,
  [
    body("action")
      .isIn(["approve", "reject", "submit"])
      .withMessage("Valid action required"),
    body("data").optional().isObject(),
    body("comment").optional().trim(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const instance = await instanceService.getInstanceById(req.params.id);

      req.params.organizationId = instance.organization_id;
      await new Promise((resolve, reject) => {
        ensureOrgMember(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const updated = await instanceService.executeAction(
        req.params.id,
        req.user.id,
        req.body,
      );
      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/instances/:id/comment - Add comment
router.post(
  "/:id/comment",
  authenticate,
  [body("comment").trim().notEmpty().withMessage("Comment required"), validate],
  async (req, res, next) => {
    try {
      const instance = await instanceService.getInstanceById(req.params.id);

      req.params.organizationId = instance.organization_id;
      await new Promise((resolve, reject) => {
        ensureOrgMember(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      await instanceService.addComment(
        req.params.id,
        req.user.id,
        instance.current_step_id,
        req.body.comment,
      );
      res.json({ success: true, message: "Comment added" });
    } catch (error) {
      next(error);
    }
  },
);

// PUT /api/instances/:id/cancel - Cancel instance
router.put("/:id/cancel", authenticate, async (req, res, next) => {
  try {
    const instance = await instanceService.getInstanceById(req.params.id);

    req.params.organizationId = instance.organization_id;
    await new Promise((resolve, reject) => {
      ensureOrgMember(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const cancelled = await instanceService.cancelInstance(
      req.params.id,
      req.user.id,
    );
    res.json({ success: true, data: cancelled });
  } catch (error) {
    next(error);
  }
});

export default router;
