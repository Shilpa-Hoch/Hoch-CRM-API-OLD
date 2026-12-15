const express = require("express");
const employeeDSRRouter = express.Router({ mergeParams: true });
const employeeDSRController = require("../../../controllers/employees/employeeDSRController");
const verifyToken = require("../../../middlewares/authentication");

employeeDSRRouter.get("/", verifyToken, employeeDSRController.getEmployeeDSRs);
employeeDSRRouter.post("/getDeficiencyReport", verifyToken, employeeDSRController.getDeficiencyReport);
employeeDSRRouter.post("/getDeficiencyReport/export", verifyToken, employeeDSRController.getDeficiencyReportExport);

employeeDSRRouter.get("/report", verifyToken, employeeDSRController.getEmployeeDSRReport);

employeeDSRRouter.get("/report/export", verifyToken, employeeDSRController.getEmployeeDSRReportExport);

employeeDSRRouter.post("/", verifyToken, employeeDSRController.createEmployeeDSR);

employeeDSRRouter.post("/create/multiple", verifyToken, employeeDSRController.createMultipleEmployeeDSR);

employeeDSRRouter.put("/:id", verifyToken, employeeDSRController.updateEmployeeDSR);

employeeDSRRouter.delete("/:id", verifyToken, employeeDSRController.deleteEmployeeDSR);

module.exports = employeeDSRRouter;
