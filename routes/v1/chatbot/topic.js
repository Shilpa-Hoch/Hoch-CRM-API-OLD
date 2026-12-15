const express = require("express");
const topicController = require("../../../controllers/chat/chatbot/topicController");
const verifyToken = require("../../../middlewares/authentication");
const topicRouter = express.Router();

topicRouter.post("/get", verifyToken, topicController.getTopicsWithPagination);
topicRouter.post("/get/detail", verifyToken, topicController.getTopic);
topicRouter.post("/get/all", verifyToken, topicController.getAllTopics);
topicRouter.post("/create", verifyToken, topicController.createTopic);
topicRouter.post("/update", verifyToken, topicController.updateTopic);
topicRouter.post("/update/status", verifyToken, topicController.updateTopicStatus);
module.exports = topicRouter;
