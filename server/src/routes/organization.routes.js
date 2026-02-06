import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import * as orgService from "../services/organization.service.js";
import {
  authenticate,
  authorize,
  ensureOrgMember,
} from "../middleware/auth.js";

const router = Router();

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

// POST /api/organizations - Create organization
router.post(
  "/",
  authenticate,
  [
    body("name").trim().notEmpty().withMessage("Organization name required"),
    body("slug")
      .trim()
      .isSlug()
      .withMessage("Valid slug required (lowercase, hyphens only)"),
    validate,
  ],
  async (req, res, next) => {
    try {
      const org = await orgService.createOrganization(req.user.id, req.body);
      res.status(201).json({ success: true, data: org });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/organizations - List user's organizations
router.get("/", authenticate, async (req, res, next) => {
  try {
    const orgs = await orgService.getUserOrganizations(req.user.id);
    res.json({ success: true, data: orgs });
  } catch (error) {
    next(error);
  }
});

// GET /api/organizations/:organizationId - Get organization details
router.get("/:organizationId", authenticate, async (req, res, next) => {
  try {
    const org = await orgService.getOrganizationById(req.params.organizationId);
    res.json({ success: true, data: org });
  } catch (error) {
    next(error);
  }
});

// PUT /api/organizations/:organizationId - Update organization
router.put(
  "/:organizationId",
  authenticate,
  authorize("admin"),
  [
    body("name").optional().trim().notEmpty(),
    body("settings").optional().isObject(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const org = await orgService.updateOrganization(
        req.params.organizationId,
        req.body,
      );
      res.json({ success: true, data: org });
    } catch (error) {
      next(error);
    }
  },
);

// DELETE /api/organizations/:organizationId - Delete organization
router.delete(
  "/:organizationId",
  authenticate,
  authorize("admin"),
  async (req, res, next) => {
    try {
      await orgService.deleteOrganization(req.params.organizationId);
      res.json({ success: true, message: "Organization deleted" });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/organizations/:organizationId/members - List members
router.get(
  "/:organizationId/members",
  authenticate,
  ensureOrgMember,
  async (req, res, next) => {
    try {
      const members = await orgService.getOrganizationMembers(
        req.params.organizationId,
      );
      res.json({ success: true, data: members });
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/organizations/:organizationId/invite - Invite user
router.post(
  "/:organizationId/invite",
  authenticate,
  authorize("admin", "manager"),
  [
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email required"),
    body("role").optional().isIn(["admin", "manager", "user", "observer"]),
    validate,
  ],
  async (req, res, next) => {
    try {
      const result = await orgService.inviteUserToOrganization(
        req.params.organizationId,
        req.body,
      );
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

// PUT /api/organizations/:organizationId/members/:userId - Update member role
router.put(
  "/:organizationId/members/:userId",
  authenticate,
  authorize("admin"),
  [
    body("role")
      .isIn(["admin", "manager", "user", "observer"])
      .withMessage("Valid role required"),
    validate,
  ],
  async (req, res, next) => {
    try {
      await orgService.updateMemberRole(
        req.params.organizationId,
        req.params.userId,
        req.body,
      );
      res.json({ success: true, message: "Role updated" });
    } catch (error) {
      next(error);
    }
  },
);

// DELETE /api/organizations/:organizationId/members/:userId - Remove member
router.delete(
  "/:organizationId/members/:userId",
  authenticate,
  authorize("admin"),
  async (req, res, next) => {
    try {
      await orgService.removeMemberFromOrganization(
        req.params.organizationId,
        req.params.userId,
      );
      res.json({ success: true, message: "Member removed" });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
