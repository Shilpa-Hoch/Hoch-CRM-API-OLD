const express = require("express");
const salaryPackageRouter = express.Router();
const salaryPackageController = require("../../../controllers/salary/salaryPackageController");
const verifyToken = require("../../../middlewares/authentication");

salaryPackageRouter.get("/", verifyToken, salaryPackageController.getSalaryPackages);

salaryPackageRouter.post("/user", verifyToken, salaryPackageController.getSalaryPackageByUserId);
salaryPackageRouter.get("/:id", verifyToken, salaryPackageController.getSalaryPackage);
salaryPackageRouter.post("/", verifyToken, salaryPackageController.createEmployeeSalaryPackage);
salaryPackageRouter.put("/:id", verifyToken, salaryPackageController.updateEmployeeSalaryPackage);
salaryPackageRouter.delete("/:id/employeeSalaryDebitAllowance/:employeeSalaryDebitAllowanceId", verifyToken, salaryPackageController.deleteEmployeeSalaryDebitAllowance);

salaryPackageRouter.delete("/:id/employeeSalaryCreditAllowance/:employeeSalaryCreditAllowanceId", verifyToken, salaryPackageController.deleteEmployeeSalaryCreditAllowance);

module.exports = salaryPackageRouter;
