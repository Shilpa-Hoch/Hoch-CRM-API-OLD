const express = require("express");
const expenseRouter = express.Router();
const expenseController = require("../../../controllers/expense/expenseController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

expenseRouter.get("/", verifyToken, expenseController.getExpenses);
expenseRouter.get("/:id", verifyToken, expenseController.getExpense);
expenseRouter.post("/", verifyToken, upload.uploadExpenseFile, expenseController.createExpense);
expenseRouter.put("/:id", verifyToken, upload.uploadExpenseFile, expenseController.updateExpense);

expenseRouter.put("/status/:status", verifyToken, expenseController.updateExpenseStatus);

expenseRouter.delete("/:id", verifyToken, expenseController.deleteExpense);
expenseRouter.delete("/expenseDetail/:id", verifyToken, expenseController.deleteExpenseDetail);

module.exports = expenseRouter;
