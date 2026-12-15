const express = require("express");
const salaryRouter = express.Router();
const salaryController = require("../../../controllers/salary/salaryController");
const verifyToken = require("../../../middlewares/authentication");

salaryRouter.get("/", verifyToken, salaryController.getSalaries);
salaryRouter.get("/pay/regenerate", verifyToken, salaryController.getSalariesForPayAndRegenerate);
salaryRouter.get("/pay/regenerate/export", verifyToken, salaryController.getSalariesForPayAndRegenerateAndExport);

salaryRouter.get("/generate/remaining", verifyToken, salaryController.getRemainingSalariesGenerateEmployee);
salaryRouter.get("/history", verifyToken, salaryController.getSalariesHistory);

salaryRouter.get("/:id", verifyToken, salaryController.getSalary);
salaryRouter.post("/pay", verifyToken, salaryController.paySalary);
salaryRouter.post("/regenerate", verifyToken, salaryController.regenerateSalary);
salaryRouter.post("/generate/remaining", verifyToken, salaryController.generateRemainingEmployeeSalary);
salaryRouter.post("/generate/resigned", verifyToken, salaryController.generateResignedEmployeeSalaryForCurrentMonth);

salaryRouter.post("/regenerate/resigned", verifyToken, salaryController.regenerateResignedEmployeeSalaryForCurrentMonth);

salaryRouter.post("/regenerate/all/employees", verifyToken, salaryController.regenerateAllEmployeeSalary);
module.exports = salaryRouter;
