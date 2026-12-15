const express = require("express");
const companyPayRouter = express.Router();
const companyPayController = require("../../../controllers/company/companyPayController");
const verifyToken = require("../../../middlewares/authentication");

companyPayRouter.get("/", verifyToken, companyPayController.getCompanyPays);
companyPayRouter.get("/:id", verifyToken, companyPayController.getCompanyPay);

companyPayRouter.post("/", verifyToken, companyPayController.createCompanyPay);
companyPayRouter.put("/:id", verifyToken, companyPayController.updateCompanyPay);

companyPayRouter.put("/status/:isActive", verifyToken, companyPayController.updateCompanyPayStatus);

module.exports = companyPayRouter;
