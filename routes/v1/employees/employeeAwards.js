const express = require("express");
const employeeAwardRouter = express.Router({ mergeParams: true });
const employeeAwardController = require("../../../controllers/employees/employeeAwardController");
const verifyToken = require("../../../middlewares/authentication");

employeeAwardRouter.get("/", verifyToken, employeeAwardController.getEmployeeAwards);

employeeAwardRouter.get("/:employeeId/all", verifyToken, employeeAwardController.getAllEmployeeAwards);

employeeAwardRouter.get("/:id", verifyToken, employeeAwardController.getEmployeeAward);

employeeAwardRouter.post("/", verifyToken, employeeAwardController.assignEmployeeAward);

employeeAwardRouter.put("/:id", verifyToken, employeeAwardController.updateEmployeeAward);

module.exports = employeeAwardRouter;
