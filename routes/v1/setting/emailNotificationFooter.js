const express = require("express");
const emailNotificationFooterRouter = express.Router();
const emailNotificationFooterController = require("../../../controllers/setting/emailNotificationFooterController");
const verifyToken = require("../../../middlewares/authentication");

emailNotificationFooterRouter.get("/", verifyToken, emailNotificationFooterController.getFooterDetails);

emailNotificationFooterRouter.get("/:id", verifyToken, emailNotificationFooterController.getFooterDetail);

emailNotificationFooterRouter.post("/", verifyToken, emailNotificationFooterController.createFooter);

emailNotificationFooterRouter.put("/:id", verifyToken, emailNotificationFooterController.updateFooter);

emailNotificationFooterRouter.delete("/:id", verifyToken, emailNotificationFooterController.deleteFooter);

module.exports = emailNotificationFooterRouter;
