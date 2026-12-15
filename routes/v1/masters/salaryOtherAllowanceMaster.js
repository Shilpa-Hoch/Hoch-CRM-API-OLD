const express = require("express");
const salaryOtherAllowanceMasterRouter = express.Router();
const salaryOtherAllowanceController = require("../../../controllers/masters/salaryOtherAllowanceController");
const verifyToken = require("../../../middlewares/authentication");

salaryOtherAllowanceMasterRouter.get("/all", verifyToken, salaryOtherAllowanceController.getAllSalaryOtherAllowanceMasters);

salaryOtherAllowanceMasterRouter.put("/", verifyToken, salaryOtherAllowanceController.updateSalaryOtherAllowanceMaster);

salaryOtherAllowanceMasterRouter.delete("/:id", verifyToken, salaryOtherAllowanceController.deleteSalaryOtherAllowanceMaster);

module.exports = salaryOtherAllowanceMasterRouter;
