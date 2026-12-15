const express = require("express");
const designationLabelRouter = express.Router();
const designationLabelController = require("../../../controllers/masters/designationLabelController");
const verifyToken = require("../../../middlewares/authentication");

designationLabelRouter.get("/", verifyToken, designationLabelController.getAllDesignationLabel);
designationLabelRouter.get("/pagination", verifyToken, designationLabelController.getAllDesignationLabelWithPagination);
designationLabelRouter.get("/:id", verifyToken, designationLabelController.getDesignationLabel);
designationLabelRouter.post("/", verifyToken, designationLabelController.createDesignationLabel);
designationLabelRouter.put("/:id", verifyToken, designationLabelController.updateDesignationLabel);

module.exports = designationLabelRouter;
