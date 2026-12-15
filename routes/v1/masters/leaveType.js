const express = require("express");
const leaveTypeRouter = express.Router();
const leaveTypeController = require("../../../controllers/masters/leaveTypeController");
const verifyToken = require("../../../middlewares/authentication");

leaveTypeRouter.get("/", verifyToken, leaveTypeController.getAllLeaveType);
leaveTypeRouter.get("/:id", verifyToken, leaveTypeController.getLeaveType);
leaveTypeRouter.get("/checkLeave/:id", verifyToken, leaveTypeController.checkLeavesForLeaveType);
leaveTypeRouter.post("/", verifyToken, leaveTypeController.createLeaveType);
leaveTypeRouter.put("/:id", verifyToken, leaveTypeController.updateLeaveType);
leaveTypeRouter.delete("/:id", verifyToken, leaveTypeController.deleteLeaveType);

module.exports = leaveTypeRouter;
