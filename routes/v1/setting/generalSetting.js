const express = require("express");
const generalSettingRouter = express.Router();
const generalSettingController = require("../../../controllers/setting/generalSettingController");
const verifyToken = require("../../../middlewares/authentication");

generalSettingRouter.get("/", verifyToken, generalSettingController.getUsersCredentials);
generalSettingRouter.post("/regenerate/password", verifyToken, generalSettingController.generateUsersCredentials);
module.exports = generalSettingRouter;
