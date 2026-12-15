const express = require("express");
const employeeModuleSubscriptionRouter = express.Router();
const employeeModulesSubscriptionController = require("../../../controllers/subscription/employeeModulesSubscriptionController");
const verifyToken = require("../../../middlewares/authentication");

employeeModuleSubscriptionRouter.get("/", verifyToken, employeeModulesSubscriptionController.getEmployeeModules);

employeeModuleSubscriptionRouter.post("/", verifyToken, employeeModulesSubscriptionController.createEmployeeModule);

employeeModuleSubscriptionRouter.put("/status", verifyToken, employeeModulesSubscriptionController.unSubscribeEmployeeModule);

module.exports = employeeModuleSubscriptionRouter;
