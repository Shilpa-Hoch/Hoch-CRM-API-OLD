const express = require("express");
const verifyToken = require("../../../middlewares/authentication");
const attendanceController = require("../../../controllers/attendance/attendanceController");
const attendanceRouter = express.Router();

attendanceRouter.get("/user", verifyToken, attendanceController.getUserAttendances);
attendanceRouter.get("/", verifyToken, attendanceController.getAttendancesNew);

attendanceRouter.get("/report", verifyToken, attendanceController.getAttendancesReport);

attendanceRouter.get("/report/export", verifyToken, attendanceController.getAttendancesReportExport);

attendanceRouter.get("/check/button", verifyToken, attendanceController.checkButton);

attendanceRouter.get("/export", verifyToken, attendanceController.getAttendancesAllExport);

attendanceRouter.get("/today", verifyToken, attendanceController.getTodayAttendance);
attendanceRouter.get("/day/:date", verifyToken, attendanceController.getDatewiseAttendance);

attendanceRouter.post("/:status", verifyToken, attendanceController.addLoginLogoutEntry);
attendanceRouter.post("/lunch/:status", verifyToken, attendanceController.addLunchBreakEntry);

module.exports = attendanceRouter;
