const express = require("express");
const responseController = require("../../../controllers/chat/chatbot/responseController");
const verifyToken = require("../../../middlewares/authentication");
const responseRouter = express.Router();

responseRouter.post("/get", verifyToken, responseController.getResponseWithPagination);
responseRouter.post("/get/detail", verifyToken, responseController.getResponse);
responseRouter.post("/get/all", verifyToken, responseController.getAllResponse);
responseRouter.post("/create", verifyToken, responseController.createResponse);
responseRouter.post("/update", verifyToken, responseController.updateResponse);
responseRouter.post("/update/status", verifyToken, responseController.updateResponseStatus);
module.exports = responseRouter;
