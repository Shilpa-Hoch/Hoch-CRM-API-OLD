const express = require("express");
const priorityRouter = express.Router();
const priorityController = require("../../../controllers/masters/priorityController");
const verifyToken = require("../../../middlewares/authentication");

priorityRouter.post("/", verifyToken, priorityController.createPriority);
priorityRouter.get("/", verifyToken, priorityController.getAllPriority);
priorityRouter.get("/:id", verifyToken, priorityController.getProirity);
priorityRouter.put("/:id", verifyToken, priorityController.updatePriority);
priorityRouter.delete("/:id", verifyToken, priorityController.deletePriority);

module.exports = priorityRouter;
