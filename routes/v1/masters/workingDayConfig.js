const express = require("express");
const workingDayConfigRouter = express.Router();
const workingDayConfigController = require("../../../controllers/masters/workingDayConfigController");
const verifyToken = require("../../../middlewares/authentication");

workingDayConfigRouter.get("/", verifyToken, workingDayConfigController.getNonworkingDaysWithPagination);

workingDayConfigRouter.get("/last/week", verifyToken, workingDayConfigController.getLastSevenNonworkingDays);

workingDayConfigRouter.get("/all", verifyToken, workingDayConfigController.getAllWorkingDayConfig);
workingDayConfigRouter.post("/", verifyToken, workingDayConfigController.createWorkingDayConfig);
workingDayConfigRouter.post("/regenerate", verifyToken, workingDayConfigController.regenerateWorkingDayConfig);
workingDayConfigRouter.put("/nonWorkingDay/:nonWorkingDayId", verifyToken, workingDayConfigController.nonWorkingdayStatusUpdate);

module.exports = workingDayConfigRouter;
