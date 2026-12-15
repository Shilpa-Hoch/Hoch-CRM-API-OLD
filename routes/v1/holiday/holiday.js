const express = require("express");
const holidaysRouter = express.Router();
const holidayController = require("../../../controllers/holidays/holidaysController");
const verifyToken = require("../../../middlewares/authentication");

holidaysRouter.get("/", verifyToken, holidayController.getHolidays);
holidaysRouter.get("/:id", verifyToken, holidayController.getHoliday);
holidaysRouter.get("/checkHoliday/:holidayDate", verifyToken, holidayController.checkLeavesForHolidayDate);
holidaysRouter.post("/", verifyToken, holidayController.createHoliday);
holidaysRouter.put("/:id", verifyToken, holidayController.updateHoliday);
holidaysRouter.delete("/:id", verifyToken, holidayController.deleteHoliday);
// holidaysRouter.put(
//   "/status/:status",
//   verifyToken,
//   holidayController.updateHolidayStatus
// ); not used

module.exports = holidaysRouter;
