const express = require("express");
const chatMessageController = require("../../../controllers/chat/chatMessageController");
const verifyToken = require("../../../middlewares/authentication");
const chatRouter = express.Router();

chatRouter.get("/:userId/messages", verifyToken, chatMessageController.getChatMessagesByUser);
chatRouter.get("/:userId/reply/messages", verifyToken, chatMessageController.getReplyChatMessagesByUser);

chatRouter.get("/:userId/new/messages", verifyToken, chatMessageController.getNewChatMessagesByUser);
chatRouter.get("/:userId/lastUserMessage", verifyToken, chatMessageController.getLastChatMessageUser);

chatRouter.get("/group/:groupMasterId/messages", verifyToken, chatMessageController.getGroupChatMessagesByUser);

chatRouter.get("/group/:groupMasterId/reply/messages", verifyToken, chatMessageController.getReplyGroupChatMessagesByUser);
chatRouter.get("/group/:groupMasterId/new/groupmessages", verifyToken, chatMessageController.getNewGroupChatMessagesByUser);
chatRouter.get("/group/lastGroupMessage", verifyToken, chatMessageController.getLastChatMessageByGroup);
// chatRouter.get(
//   "/read/unread/message",
//   verifyToken,
//   chatMessageController.readUnReadGroupMessage
// );
chatRouter.get("/users", verifyToken, chatMessageController.getUsersWithChat);
chatRouter.post("/fav", verifyToken, chatMessageController.addFavChat);
chatRouter.put("/fav/remove/:id", verifyToken, chatMessageController.removeFavChat);

module.exports = chatRouter;
