const express = require("express");
const sampleNotificationsRouter = express.Router();
const sampleNotificationController = require("../../../controllers/sampleNotification/sampleNotificationController");
const verifyToken = require("../../../middlewares/authentication");

sampleNotificationsRouter.get("/", verifyToken, sampleNotificationController.getSampleEmailNotifications);
sampleNotificationsRouter.get("/:id", verifyToken, sampleNotificationController.getSampleEmailNotification);
sampleNotificationsRouter.get("/notification/:emailNotificationId", verifyToken, sampleNotificationController.getSampleEmailNotificationFromEmailNotificationId);
sampleNotificationsRouter.post("/", verifyToken, sampleNotificationController.createSampleEmailNotification);
sampleNotificationsRouter.put("/:id", verifyToken, sampleNotificationController.updateSampleEmailNotification);
sampleNotificationsRouter.put("/status/:isActive", verifyToken, sampleNotificationController.updateSampleEmailNotificationStatus);

module.exports = sampleNotificationsRouter;
