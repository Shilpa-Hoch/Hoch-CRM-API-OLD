const express = require("express");
const dashboardController = require("../../../controllers/dashboard/dashboardController");
const verifyToken = require("../../../middlewares/authentication");
const dashboardRouter = express.Router();

dashboardRouter.get("/count", verifyToken, dashboardController.dashboardCounts);
dashboardRouter.get("/projects", verifyToken, dashboardController.dashboardProjects);
dashboardRouter.get("/tasks", verifyToken, dashboardController.dashboardTasks);
dashboardRouter.get("/technology-wise-employee", verifyToken, dashboardController.technologyWiseEmployees);
dashboardRouter.get("/designation-wise-employee", verifyToken, dashboardController.designationWiseEmployees);
dashboardRouter.get("/employee-leave", verifyToken, dashboardController.leaveRequests);
dashboardRouter.get("/holiday", verifyToken, dashboardController.holidayList);
dashboardRouter.get("/birthday", verifyToken, dashboardController.birthdayList);
dashboardRouter.get("/calender", verifyToken, dashboardController.calenderDetail);

// HR Dashboard Routes
dashboardRouter.get("/hr-dashboard-count", verifyToken, dashboardController.HRDashboardCount);
dashboardRouter.post("/get-regularized-leaves", verifyToken, dashboardController.getRegularizedLeaves);
dashboardRouter.post("/get-deficiency", verifyToken, dashboardController.getDeficiencyDetail);
dashboardRouter.get("/upcoming-interviews", verifyToken, dashboardController.upcomingInterviews);
dashboardRouter.get("/interview-data", verifyToken, dashboardController.monthWiseInterviews);
dashboardRouter.get("/hired-data", verifyToken, dashboardController.monthWiseHired);
dashboardRouter.get("/todays-join-anniversary", verifyToken, dashboardController.todaysJoinAndWorkAnniversaryList);
dashboardRouter.get("/dsr-details", verifyToken, dashboardController.adminDashboardDsrDetails);

module.exports = dashboardRouter;
