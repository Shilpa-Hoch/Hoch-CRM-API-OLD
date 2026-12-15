const express = require("express");
const percentageRouter = express.Router();
const percentageController = require("../../../controllers/company/percentageController");
const verifyToken = require("../../../middlewares/authentication");

percentageRouter.get("/", verifyToken, percentageController.getPercentages);
percentageRouter.get("/all", verifyToken, percentageController.getAllPercentage);
percentageRouter.get("/:id", verifyToken, percentageController.getPercentage);
percentageRouter.post("/", verifyToken, percentageController.createPercentage);
percentageRouter.put("/:id", verifyToken, percentageController.updatePercentage);
percentageRouter.put("/status/:status", verifyToken, percentageController.updatePercentageStatus);

module.exports = percentageRouter;
