const express = require("express");
const companyModuleSubscriptionRouter = express.Router();
const companyModulessubscriptionController = require("../../../controllers/subscription/companyModulessubscriptionController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

companyModuleSubscriptionRouter.get("/", verifyToken, companyModulessubscriptionController.getCompaniesModule);
companyModuleSubscriptionRouter.get("/:companyId/all", verifyToken, companyModulessubscriptionController.getAllCompanyModules);

companyModuleSubscriptionRouter.post("/", verifyToken, companyModulessubscriptionController.createCompanyModule);

// companyModuleSubscriptionRouter.put(
//   "/status/:isActive",
//   verifyToken,
//   companyModulessubscriptionController.updateCompanyModuleSubscription
// );

companyModuleSubscriptionRouter.put("/status", verifyToken, companyModulessubscriptionController.unSubscribeCompanyModule);

module.exports = companyModuleSubscriptionRouter;
