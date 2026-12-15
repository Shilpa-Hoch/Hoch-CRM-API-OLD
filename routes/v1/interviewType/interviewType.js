const express = require("express");
const interviewTypeRouter = express.Router();
const interviewTypeController = require("../../../controllers/masters/interviewTypeController");
const verifyToken = require("../../../middlewares/authentication");

interviewTypeRouter.get("/", verifyToken, interviewTypeController.getInterviewTypes);
interviewTypeRouter.get("/all", verifyToken, interviewTypeController.getAllInterviewTypes);
interviewTypeRouter.get("/:id", verifyToken, interviewTypeController.getInterviewType);
interviewTypeRouter.post("/", verifyToken, interviewTypeController.createInterviewType);
interviewTypeRouter.put("/:id", verifyToken, interviewTypeController.updateInterviewType);
interviewTypeRouter.put("/status/:isActive", verifyToken, interviewTypeController.updateInterviewTypeStatus);
interviewTypeRouter.delete("/:id", verifyToken, interviewTypeController.deleteInterviewType);

module.exports = interviewTypeRouter;
