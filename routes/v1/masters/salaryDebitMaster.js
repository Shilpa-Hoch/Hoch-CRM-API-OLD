const express = require("express");
const salaryDebitMasterRouter = express.Router();
const salaryDebitController = require("../../../controllers/masters/salaryDebitController");
const verifyToken = require("../../../middlewares/authentication");

salaryDebitMasterRouter.get("/all", verifyToken, salaryDebitController.getAllSalaryDebitMasters);

salaryDebitMasterRouter.post("/", verifyToken, salaryDebitController.createMultipleDebitMaster);
salaryDebitMasterRouter.put("/", verifyToken, salaryDebitController.updateSalaryDebitMaster);
salaryDebitMasterRouter.delete("/:id", verifyToken, salaryDebitController.deleteSalaryDebitMaster);

module.exports = salaryDebitMasterRouter;
