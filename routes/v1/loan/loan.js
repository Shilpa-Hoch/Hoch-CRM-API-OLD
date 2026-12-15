const express = require("express");
const loansRouter = express.Router();
const loanController = require("../../../controllers/loans/loansController");
const verifyToken = require("../../../middlewares/authentication");

loansRouter.get("/", verifyToken, loanController.getLoans);
loansRouter.get("/:id", verifyToken, loanController.getLoan);
loansRouter.get("/:id/emi/history", verifyToken, loanController.getEmiLoans);
loansRouter.post("/", verifyToken, loanController.createLoan);
loansRouter.put("/:id", verifyToken, loanController.updateLoanStatus);
loansRouter.put("/:id/pay/emi", verifyToken, loanController.payLoanEMI);

module.exports = loansRouter;
