const express = require("express");
const designationRouter = express.Router();
const designationController = require("../../../controllers/masters/designationController");
const verifyToken = require("../../../middlewares/authentication");

designationRouter.get("/", verifyToken, designationController.getAllDesignation);

designationRouter.get("/pagination", verifyToken, designationController.getDesignationsWithPagination);

designationRouter.get("/:id", verifyToken, designationController.getDesignation);
designationRouter.post("/", verifyToken, designationController.createDesignation);
designationRouter.put("/:id", verifyToken, designationController.updateDesignation);
designationRouter.delete("/:id", verifyToken, designationController.deleteDesignation);

module.exports = designationRouter;
