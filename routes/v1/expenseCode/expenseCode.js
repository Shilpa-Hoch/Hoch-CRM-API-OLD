const express = require("express");
const expenseCodeRouter = express.Router();
const expenseCodeController = require("../../../controllers/company/expenseCodeController");
const verifyToken = require("../../../middlewares/authentication");

expenseCodeRouter.get("/", verifyToken, expenseCodeController.getExpenseCodeWithPagination);
expenseCodeRouter.get("/all", verifyToken, expenseCodeController.getAllExpenseCodes);
expenseCodeRouter.get("/:id", verifyToken, expenseCodeController.getExpenseCode);
expenseCodeRouter.post("/", verifyToken, expenseCodeController.createExpenseCode);
expenseCodeRouter.put("/:id", verifyToken, expenseCodeController.updateExpenseCode);
expenseCodeRouter.put("/status/:status", verifyToken, expenseCodeController.updateExpenseStatus);

module.exports = expenseCodeRouter;
