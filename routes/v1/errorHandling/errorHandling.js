const express = require("express");
const errorHandlingRouter = express.Router();
const errorHandlingController = require("../../../controllers/errorHandling/errorHandlingController");
const verifyToken = require("../../../middlewares/authentication");

errorHandlingRouter.get("/", verifyToken, errorHandlingController.getErrorHandlings);

errorHandlingRouter.get("/export", verifyToken, errorHandlingController.exportErrorHandling);

module.exports = errorHandlingRouter;
