const express = require("express");
const billTermsAndConditionRouter = express.Router();
const billTermsAndConditionController = require("../../../controllers/company/billTermsAndConditionController");
const verifyToken = require("../../../middlewares/authentication");

billTermsAndConditionRouter.get("/", verifyToken, billTermsAndConditionController.getBillTermsAndConditionWithPagination);
billTermsAndConditionRouter.get("/all", verifyToken, billTermsAndConditionController.getAllBillTermsAndCondition);
billTermsAndConditionRouter.get("/:id", verifyToken, billTermsAndConditionController.getBillTermsAndCondition);
billTermsAndConditionRouter.post("/", verifyToken, billTermsAndConditionController.createBillTermsAndCondition);
billTermsAndConditionRouter.put("/:id", verifyToken, billTermsAndConditionController.updateBillTermsAndCondition);
billTermsAndConditionRouter.put("/status/:status", verifyToken, billTermsAndConditionController.updateBillTermsAndConditionStatus);

module.exports = billTermsAndConditionRouter;
