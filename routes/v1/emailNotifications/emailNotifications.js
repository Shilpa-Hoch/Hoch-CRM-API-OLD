const express = require("express");
const emailNotificationsRouter = express.Router();
const emailNotificationController = require("../../../controllers/emailNotification/emailNotificationController");
const verifyToken = require("../../../middlewares/authentication");

emailNotificationsRouter.get("/", verifyToken, emailNotificationController.getEmailnotifications);

emailNotificationsRouter.post("/forSetting", verifyToken, emailNotificationController.getEmailnotificationsForSetting);

emailNotificationsRouter.get("/:id", verifyToken, emailNotificationController.getEmailNotification);

emailNotificationsRouter.get("/notification/:emailNotificationId", verifyToken, emailNotificationController.getEmailNotificationFromEmailNotificationId);
emailNotificationsRouter.post("/", verifyToken, emailNotificationController.createEmailNotification);
emailNotificationsRouter.put("/:id", verifyToken, emailNotificationController.updateEmailNotification);
emailNotificationsRouter.put("/status/:isActive", verifyToken, emailNotificationController.updateEmailNotificationStatus);
emailNotificationsRouter.put("/send/status/:isSend", verifyToken, emailNotificationController.updateEmailNotificationSendStatus);

module.exports = emailNotificationsRouter;
