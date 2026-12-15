const express = require("express");
const companyBillRouter = express.Router();
const companyBillController = require("../../../controllers/company/companyBillController");
const verifyToken = require("../../../middlewares/authentication");

companyBillRouter.get("/", verifyToken, companyBillController.getCompanyBills);
companyBillRouter.get("/:id/history", verifyToken, companyBillController.getCompanyBillHistories);
companyBillRouter.get("/check/:updatePaymentStatusUniqueId", verifyToken, companyBillController.checkPaymentStatusUniqueId);
companyBillRouter.put("/:id", verifyToken, companyBillController.updateCompanyBill);

module.exports = companyBillRouter;
