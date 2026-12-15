const express = require("express");
const chatbotController = require("../../../controllers/chat/chatbot/chatbotController");
const verifyToken = require("../../../middlewares/authentication");
const chatbotRouter = express.Router();

chatbotRouter.post("/get/detail", verifyToken, chatbotController.getChatBotDetail);
chatbotRouter.post("/mapping/get", verifyToken, chatbotController.getChatbotMappingDetailsWithPagination);
chatbotRouter.post("/get/mapping/detail", verifyToken, chatbotController.getChatbotMappingDetail);
chatbotRouter.post("/create", verifyToken, chatbotController.createChatbot);
chatbotRouter.post("/mapping/update", verifyToken, chatbotController.updateChatbotMapping);
module.exports = chatbotRouter;
