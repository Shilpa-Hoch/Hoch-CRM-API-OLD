const express = require("express");
const tasksRouter = express.Router();
const taskController = require("../../../controllers/tasks/tasksController");
const taskDetailsController = require("../../../controllers/taskDetails/taskDetailsController");
const upload = require("../../../middlewares/s3UploadMiddleware");
const verifyToken = require("../../../middlewares/authentication");

tasksRouter.get("/", verifyToken, taskController.getTasks);
tasksRouter.get("/report", verifyToken, taskDetailsController.getTaskDetailsReport);

tasksRouter.get("/report/export", verifyToken, taskDetailsController.getTaskDetailsReportExport);

tasksRouter.get("/:id", verifyToken, taskController.getTask);
tasksRouter.post("/", verifyToken, upload.uploadTaskDocuments, taskController.createTask);
tasksRouter.post("/reopen/:id", upload.uploadTaskDetailDocuments, verifyToken, taskController.reopenTask);
tasksRouter.put("/:id", verifyToken, taskController.updateTaskEndDate);
// tasksRouter.delete("/:id", verifyToken, taskController.deleteEmployee);

module.exports = tasksRouter;
