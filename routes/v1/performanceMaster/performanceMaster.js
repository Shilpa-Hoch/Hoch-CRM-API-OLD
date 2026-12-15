const express = require("express");
const performanceMasterRouter = express.Router();
const performanceMasterController = require("../../../controllers/masters/performanceMasterController");
const verifyToken = require("../../../middlewares/authentication");

performanceMasterRouter.get("/", verifyToken, performanceMasterController.getPerformanceMasterWithPagination);
performanceMasterRouter.get("/all", verifyToken, performanceMasterController.getAllPerformanceMaster);
performanceMasterRouter.get("/:id", verifyToken, performanceMasterController.getPerformanceMaster);
performanceMasterRouter.post("/", verifyToken, performanceMasterController.createPerformanceMaster);
performanceMasterRouter.put("/:id", verifyToken, performanceMasterController.updatePerformanceMaster);
performanceMasterRouter.put("/status/:status", verifyToken, performanceMasterController.updatePerformanceMasterStatus);

module.exports = performanceMasterRouter;
