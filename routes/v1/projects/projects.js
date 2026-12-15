const express = require("express");
const projectsRouter = express.Router();
const projectController = require("../../../controllers/projects/projectsController");
const upload = require("../../../middlewares/s3UploadMiddleware");
const verifyToken = require("../../../middlewares/authentication");

projectsRouter.get("/", verifyToken, projectController.getProjects);
projectsRouter.get("/all", verifyToken, projectController.getAllProjects);
projectsRouter.get("/:id", verifyToken, projectController.getProject);
projectsRouter.get("/users/:userId", verifyToken, projectController.getAllProjectsFromUser);

projectsRouter.post("/", verifyToken, upload.uploadProjectDocuments, projectController.createProject);
projectsRouter.put("/:id", verifyToken, upload.uploadProjectDocuments, projectController.updateProject);
projectsRouter.delete("/:projectId/documents/:id", verifyToken, projectController.deleteProjectDocument);

module.exports = projectsRouter;
