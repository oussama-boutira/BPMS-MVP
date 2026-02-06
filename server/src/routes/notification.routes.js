import { Router } from "express";
import { query, validationResult } from "express-validator";
import * as notificationService from "../services/notification.service.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

// GET /api/notifications - List notifications
router.get(
  "/",
  authenticate,
  [
    query("organization_id").optional().isUUID(),
    query("unread_only").optional().isBoolean(),
    query("limit").optional().isInt({ min: 1, max: 100 }),
    validate,
  ],
  async (req, res, next) => {
    try {
      const notifications = await notificationService.getUserNotifications(
        req.user.id,
        req.query.organization_id,
        {
          unreadOnly: req.query.unread_only === "true",
          limit: req.query.limit ? parseInt(req.query.limit) : 50,
        },
      );
      res.json({ success: true, data: notifications });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/notifications/count - Get unread count
router.get(
  "/count",
  authenticate,
  [query("organization_id").optional().isUUID(), validate],
  async (req, res, next) => {
    try {
      const count = await notificationService.getUnreadCount(
        req.user.id,
        req.query.organization_id,
      );
      res.json({ success: true, data: { count } });
    } catch (error) {
      next(error);
    }
  },
);

// PUT /api/notifications/:id/read - Mark as read
router.put("/:id/read", authenticate, async (req, res, next) => {
  try {
    await notificationService.markAsRead(req.params.id, req.user.id);
    res.json({ success: true, message: "Marked as read" });
  } catch (error) {
    next(error);
  }
});

// PUT /api/notifications/read-all - Mark all as read
router.put(
  "/read-all",
  authenticate,
  [query("organization_id").optional().isUUID(), validate],
  async (req, res, next) => {
    try {
      await notificationService.markAllAsRead(
        req.user.id,
        req.query.organization_id,
      );
      res.json({ success: true, message: "All marked as read" });
    } catch (error) {
      next(error);
    }
  },
);

// DELETE /api/notifications/:id - Delete notification
router.delete("/:id", authenticate, async (req, res, next) => {
  try {
    await notificationService.deleteNotification(req.params.id, req.user.id);
    res.json({ success: true, message: "Notification deleted" });
  } catch (error) {
    next(error);
  }
});

export default router;
