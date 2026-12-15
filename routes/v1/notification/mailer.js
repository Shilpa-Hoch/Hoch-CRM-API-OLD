const express = require("express");
const mailerRouter = express.Router();
const mailerController = require("../../../controllers/notification/mailerController");
const verifyToken = require("../../../middlewares/authentication");

mailerRouter.get("/", verifyToken, mailerController.getMailers);
mailerRouter.get("/:id", verifyToken, mailerController.getMailerDetails);
mailerRouter.post("/", verifyToken, mailerController.createMailer);

module.exports = mailerRouter;
