const express = require("express");
const employeeDashboardController = require("../../../controllers/dashboard/employeeDashboardController");
const verifyToken = require("../../../middlewares/authentication");
const employeeDashboardRouter = express.Router();

employeeDashboardRouter.get("/count", verifyToken, employeeDashboardController.dashboardCounts);
employeeDashboardRouter.get("/projectProgress", verifyToken, employeeDashboardController.projectProgress);
employeeDashboardRouter.get("/taskProgress", verifyToken, employeeDashboardController.taskProgress);
employeeDashboardRouter.get("/yesterday/attendance", verifyToken, employeeDashboardController.yesterDayAttendaceDetails);

employeeDashboardRouter.get("/leaveRequests", verifyToken, employeeDashboardController.employeeLeaveRequests);

employeeDashboardRouter.get("/taskDetails", verifyToken, employeeDashboardController.todayTaskDetails);
employeeDashboardRouter.post("/get-user-regularized-leaves", verifyToken, employeeDashboardController.getUserRegularizedLeaves);

employeeDashboardRouter.get("/dsrDetails", verifyToken, employeeDashboardController.dsrDetails);

employeeDashboardRouter.get("/calender", verifyToken, employeeDashboardController.calenderDetail);

module.exports = employeeDashboardRouter;
