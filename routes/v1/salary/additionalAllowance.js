const express = require("express");
const additionalAllowanceRouter = express.Router();
const additionalAllowanceController = require("../../../controllers/salary/additionalAllowanceController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

additionalAllowanceRouter.get("/", verifyToken, additionalAllowanceController.getAdditionalAllowances);

additionalAllowanceRouter.get("/:id", verifyToken, additionalAllowanceController.getAdditionalAllowance);
additionalAllowanceRouter.post("/", verifyToken, upload.uploadAdditionAllowance, additionalAllowanceController.createAdditionalAllowance);

additionalAllowanceRouter.put("/:id", verifyToken, upload.uploadAdditionAllowance, additionalAllowanceController.updateAdditionalAllowance);
additionalAllowanceRouter.put("/:id/allowanceStatus", verifyToken, additionalAllowanceController.updateAdditionalAllowanceStatus);

additionalAllowanceRouter.delete("/additionalAllowanceDetail/:id", verifyToken, additionalAllowanceController.deleteAdditionalAllowance);

module.exports = additionalAllowanceRouter;
