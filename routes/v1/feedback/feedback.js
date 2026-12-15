const express = require("express");
const feedbackRouter = express.Router();
const feedbackController = require("../../../controllers/feedback/feedbackController");
const verifyToken = require("../../../middlewares/authentication");

feedbackRouter.get("/", verifyToken, feedbackController.getFeedbackWithPagination);
// feedbackRouter.get("/all", verifyToken, feedbackController.getAllFeedback); not used
feedbackRouter.get("/:id", verifyToken, feedbackController.getFeedback);
feedbackRouter.post("/", verifyToken, feedbackController.createFeedback);
feedbackRouter.put("/:id", verifyToken, feedbackController.updateFeedback);
feedbackRouter.put("/status/:status", verifyToken, feedbackController.updateFeedbackStatus);

module.exports = feedbackRouter;
