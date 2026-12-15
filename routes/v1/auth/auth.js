const express = require("express");
const authRouter = express.Router();
const authController = require("../../../controllers/auth/auth");

authRouter.post("/checkLogin", authController.checkLogin);
authRouter.post("/login", authController.login);
authRouter.post("/getLogo", authController.getLogo);
authRouter.post("/change/password", authController.changePassword);
authRouter.post("/send-mail", authController.sendMail);
authRouter.post("/logout", authController.logout);
authRouter.post("/verify/otp", authController.verifyOTP);
authRouter.post("/send/otp", authController.sendOTP);

module.exports = authRouter;
