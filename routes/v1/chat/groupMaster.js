const express = require("express");
const groupMasterController = require("../../../controllers/chat/groupMasterController");
const verifyToken = require("../../../middlewares/authentication");
const groupMastersRouter = express.Router();
const upload = require("../../../middlewares/s3UploadMiddleware");

groupMastersRouter.get("/", verifyToken, groupMasterController.getGroups);
groupMastersRouter.get("/:id", verifyToken, groupMasterController.getGroupDetail);
groupMastersRouter.post("/", verifyToken, upload.uploadGroupIcon, groupMasterController.createGroup);

groupMastersRouter.put("/:id", verifyToken, upload.uploadGroupIcon, groupMasterController.updateGroup);

groupMastersRouter.put("/:id/icon", verifyToken, upload.uploadGroupIcon, groupMasterController.updateGroupIcon);

groupMastersRouter.put("/:id/remove-icon", verifyToken, groupMasterController.removeGroupIcon);

//  This APi is for add/remove group member from group
groupMastersRouter.put("/:id/member", verifyToken, groupMasterController.updateChatMembers);

groupMastersRouter.put("/:id/left/chat", verifyToken, groupMasterController.leftGroupChat);
groupMastersRouter.delete("/:id", verifyToken, groupMasterController.deleteGroup);

module.exports = groupMastersRouter;
