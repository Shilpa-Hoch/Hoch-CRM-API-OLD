const express = require("express");
const cronSettingRouter = express.Router();
const cronSettingController = require("../../../controllers/setting/cronSettingController");
const verifyToken = require("../../../middlewares/authentication");

cronSettingRouter.post("/", verifyToken, cronSettingController.getCronsDetails);

cronSettingRouter.post("/get/detail", verifyToken, cronSettingController.getCron);

cronSettingRouter.post("/get/globalTime/detail", verifyToken, cronSettingController.getCronGlobalTime);

// This API is not use.
// cronSettingRouter.post(
//   "/add",
//   verifyToken,
//   cronSettingController.createCronDetail
// );
cronSettingRouter.post("/update/global/minusCronTime", verifyToken, cronSettingController.updateCronTimeMinusGlobal);

cronSettingRouter.post("/update", verifyToken, cronSettingController.updateCron);

cronSettingRouter.put("/update/status", verifyToken, cronSettingController.updateCronStatus);

module.exports = cronSettingRouter;
