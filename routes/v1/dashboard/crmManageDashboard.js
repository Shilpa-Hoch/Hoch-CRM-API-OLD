const express = require("express");
const crmManageDashboardController = require("../../../controllers/dashboard/crmManageDashboardController");
const verifyToken = require("../../../middlewares/authentication");
const crmManageDashboardRouter = express.Router();

crmManageDashboardRouter.get("/count", verifyToken, crmManageDashboardController.dashboardCounts);

crmManageDashboardRouter.get("/payment/recevied/graph", verifyToken, crmManageDashboardController.getReceivedPaymentsGraph);

crmManageDashboardRouter.get("/payment/recevied/graph/city", verifyToken, crmManageDashboardController.getReceivedPaymentsGraphCityWise);

crmManageDashboardRouter.get("/payment/recevied/top", verifyToken, crmManageDashboardController.getTopCompanies);

crmManageDashboardRouter.get("/payment/overdue/top", verifyToken, crmManageDashboardController.getTopOverduePaymentCompanies);
module.exports = crmManageDashboardRouter;
