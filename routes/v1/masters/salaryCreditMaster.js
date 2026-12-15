const express = require("express");
const salaryCreditMasterRouter = express.Router();
const salaryCreditController = require("../../../controllers/masters/salaryCreditController");
const verifyToken = require("../../../middlewares/authentication");

salaryCreditMasterRouter.get("/all", verifyToken, salaryCreditController.getAllSalaryCreditMasters);

salaryCreditMasterRouter.post("/", verifyToken, salaryCreditController.createMultipleCreditMaster);
salaryCreditMasterRouter.put("/", verifyToken, salaryCreditController.updateSalaryCreditMaster);
salaryCreditMasterRouter.delete("/:id", verifyToken, salaryCreditController.deleteSalaryCreditMaster);

module.exports = salaryCreditMasterRouter;
