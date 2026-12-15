const express = require("express");
const emailTemplatesRouter = express.Router();
const emailTemplateController = require("../../../controllers/emailTemplates/emailTemplates");
const verifyToken = require("../../../middlewares/authentication");

emailTemplatesRouter.get("/", verifyToken, emailTemplateController.getEmailTemplates);
emailTemplatesRouter.get("/:id", verifyToken, emailTemplateController.getEmailTemplate);
emailTemplatesRouter.post("/", verifyToken, emailTemplateController.createEmailTemplate);
emailTemplatesRouter.put("/:id", verifyToken, emailTemplateController.updateEmailTemplate);
emailTemplatesRouter.put("/status/:templateStatus", verifyToken, emailTemplateController.updateEmailTemplateStatus);

module.exports = emailTemplatesRouter;
