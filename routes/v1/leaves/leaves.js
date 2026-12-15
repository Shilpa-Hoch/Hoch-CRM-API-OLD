const express = require("express");
const leavesRouter = express.Router();
const leaveController = require("../../../controllers/leaves/leavesController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

leavesRouter.get("/", verifyToken, leaveController.getLeaves);
leavesRouter.get("/regularized/holiday", verifyToken, leaveController.getHolidayRegularizedLeaves);
leavesRouter.get("/nonWorkingDays/holidays", verifyToken, leaveController.getNonworkingDaysAndHolidays);
leavesRouter.post("/report", verifyToken, leaveController.getLeavesReport);
leavesRouter.post("/report/export", verifyToken, leaveController.getLeavesReportExport);
// leavesRouter.get("/today/leave", verifyToken, leaveController.getTodayLeave); not in used
leavesRouter.get("/:id", verifyToken, leaveController.getLeave);

leavesRouter.get("/leaveType/:leaveTypeId", verifyToken, leaveController.getLeaveRemainingDays);

leavesRouter.post("/", verifyToken, upload.uploadLeaveAttachment, leaveController.createLeave);
leavesRouter.post("/:id/regularization", verifyToken, leaveController.createRegularizationRequest);
leavesRouter.put("/:id", verifyToken, upload.uploadLeaveAttachment, leaveController.updateLeave);
leavesRouter.put("/:id/status/:leaveStatus", verifyToken, leaveController.updateLeaveStatus);

leavesRouter.put("/:id/regularization/:regularizeStatus", verifyToken, leaveController.updateRegularizationRequest);
module.exports = leavesRouter;
