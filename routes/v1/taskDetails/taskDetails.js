const express = require("express");
const taskDetailsRouter = express.Router({ mergeParams: true });
const taskDetailController = require("../../../controllers/taskDetails/taskDetailsController");
const upload = require("../../../middlewares/s3UploadMiddleware");
const verifyToken = require("../../../middlewares/authentication");

taskDetailsRouter.get("/", verifyToken, taskDetailController.getTaskDetails);
taskDetailsRouter.get("/:id", verifyToken, taskDetailController.getTaskDetail);
taskDetailsRouter.put("/:id/status/:taskStatus", verifyToken, upload.uploadTaskDetailDocuments, taskDetailController.updateTaskDetailStatus);

module.exports = taskDetailsRouter;
