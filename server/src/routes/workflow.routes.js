import { Router } from "express";
import { body, param, query, validationResult } from "express-validator";
import * as workflowService from "../services/workflow.service.js";
import {
  authenticate,
  authorize,
  ensureOrgMember,
} from "../middleware/auth.js";

const router = Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

// POST /api/workflows - Create workflow
router.post(
  "/",
  authenticate,
  [
    body("organization_id")
      .isUUID()
      .withMessage("Valid organization ID required"),
    body("name").trim().notEmpty().withMessage("Workflow name required"),
    body("description").optional().trim(),
    validate,
  ],
  async (req, res, next) => {
    try {
      // Check org membership
      req.params.organizationId = req.body.organization_id;
      await new Promise((resolve, reject) => {
        authorize("admin", "manager")(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const workflow = await workflowService.createWorkflow(
        req.body.organization_id,
        req.user.id,
        req.body,
      );
      res.status(201).json({ success: true, data: workflow });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/workflows - List workflows
router.get(
  "/",
  authenticate,
  [
    query("organization_id").isUUID().withMessage("Organization ID required"),
    query("status").optional().isIn(["draft", "active", "archived"]),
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

      const workflows = await workflowService.getWorkflows(
        req.query.organization_id,
        {
          status: req.query.status,
        },
      );
      res.json({ success: true, data: workflows });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/workflows/:id - Get workflow details
router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const workflow = await workflowService.getWorkflowById(req.params.id);

    // Verify org membership
    req.params.organizationId = workflow.organization_id;
    await new Promise((resolve, reject) => {
      ensureOrgMember(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({ success: true, data: workflow });
  } catch (error) {
    next(error);
  }
});

// PUT /api/workflows/:id - Update workflow
router.put(
  "/:id",
  authenticate,
  [
    body("name").optional().trim().notEmpty(),
    body("description").optional().trim(),
    body("config").optional().isObject(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const existing = await workflowService.getWorkflowById(req.params.id);
      req.params.organizationId = existing.organization_id;

      await new Promise((resolve, reject) => {
        authorize("admin", "manager")(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const workflow = await workflowService.updateWorkflow(
        req.params.id,
        req.body,
      );
      res.json({ success: true, data: workflow });
    } catch (error) {
      next(error);
    }
  },
);

// DELETE /api/workflows/:id - Delete workflow
router.delete("/:id", authenticate, async (req, res, next) => {
  try {
    const existing = await workflowService.getWorkflowById(req.params.id);
    req.params.organizationId = existing.organization_id;

    await new Promise((resolve, reject) => {
      authorize("admin")(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    await workflowService.deleteWorkflow(req.params.id);
    res.json({ success: true, message: "Workflow deleted" });
  } catch (error) {
    next(error);
  }
});

// PUT /api/workflows/:id/publish - Publish workflow
router.put("/:id/publish", authenticate, async (req, res, next) => {
  try {
    const existing = await workflowService.getWorkflowById(req.params.id);
    req.params.organizationId = existing.organization_id;

    await new Promise((resolve, reject) => {
      authorize("admin", "manager")(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const workflow = await workflowService.publishWorkflow(req.params.id);
    res.json({ success: true, data: workflow });
  } catch (error) {
    next(error);
  }
});

// POST /api/workflows/:id/steps - Add step
router.post(
  "/:id/steps",
  authenticate,
  [
    body("name").trim().notEmpty().withMessage("Step name required"),
    body("step_type")
      .optional()
      .isIn(["form", "approval", "notification", "condition", "end"]),
    body("form_schema").optional().isObject(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const existing = await workflowService.getWorkflowById(req.params.id);
      req.params.organizationId = existing.organization_id;

      await new Promise((resolve, reject) => {
        authorize("admin", "manager")(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const step = await workflowService.addWorkflowStep(
        req.params.id,
        req.body,
      );
      res.status(201).json({ success: true, data: step });
    } catch (error) {
      next(error);
    }
  },
);

// PUT /api/workflows/:id/steps/:stepId - Update step
router.put("/:id/steps/:stepId", authenticate, async (req, res, next) => {
  try {
    const existing = await workflowService.getWorkflowById(req.params.id);
    req.params.organizationId = existing.organization_id;

    await new Promise((resolve, reject) => {
      authorize("admin", "manager")(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const step = await workflowService.updateWorkflowStep(
      req.params.stepId,
      req.body,
    );
    res.json({ success: true, data: step });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/workflows/:id/steps/:stepId - Delete step
router.delete("/:id/steps/:stepId", authenticate, async (req, res, next) => {
  try {
    const existing = await workflowService.getWorkflowById(req.params.id);
    req.params.organizationId = existing.organization_id;

    await new Promise((resolve, reject) => {
      authorize("admin", "manager")(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    await workflowService.deleteWorkflowStep(req.params.stepId);
    res.json({ success: true, message: "Step deleted" });
  } catch (error) {
    next(error);
  }
});

// POST /api/workflows/:id/steps/:stepId/rules - Add rule
router.post(
  "/:id/steps/:stepId/rules",
  authenticate,
  [
    body("rule_type")
      .isIn(["transition", "validation", "timeout", "rejection"])
      .withMessage("Valid rule type required"),
    body("condition").isObject().withMessage("Condition object required"),
    body("target_step_id").optional().isUUID(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const existing = await workflowService.getWorkflowById(req.params.id);
      req.params.organizationId = existing.organization_id;

      await new Promise((resolve, reject) => {
        authorize("admin", "manager")(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      const rule = await workflowService.addStepRule(
        req.params.stepId,
        req.body,
      );
      res.status(201).json({ success: true, data: rule });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
