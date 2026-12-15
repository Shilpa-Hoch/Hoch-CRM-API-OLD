const express = require("express");
const notificationRouter = express.Router();
const notificationController = require("../../../controllers/notification/notificationController");
const verifyToken = require("../../../middlewares/authentication");

notificationRouter.get("/", verifyToken, notificationController.getNotifications);
notificationRouter.get("/count", verifyToken, notificationController.getNotificationCount);
notificationRouter.get("/:id", verifyToken, notificationController.getNotification);
notificationRouter.post("/", verifyToken, notificationController.createNotification);
notificationRouter.put("/:id", verifyToken, notificationController.updateNotification);
notificationRouter.put("/seen/:notificationId", verifyToken, notificationController.updateNotificationIsSeen);
notificationRouter.put("/:id/delete", verifyToken, notificationController.deleteNotification);
module.exports = notificationRouter;
