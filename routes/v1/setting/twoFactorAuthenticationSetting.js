const express = require("express");
const twoFactorAuthenticationSettingRouter = express.Router();
const twoFactorSettingController = require("../../../controllers/setting/twoFactorSettingController");
const verifyToken = require("../../../middlewares/authentication");

twoFactorAuthenticationSettingRouter.post("/", verifyToken, twoFactorSettingController.getAllUsersTwoFactorAuthentication);

twoFactorAuthenticationSettingRouter.put("/update/status", verifyToken, twoFactorSettingController.updateTwoFactorAuthenticationStatus);

module.exports = twoFactorAuthenticationSettingRouter;
