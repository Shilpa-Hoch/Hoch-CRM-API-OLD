const express = require("express");
const unitRouter = express.Router();
const unitController = require("../../../controllers/masters/unitController");
const verifyToken = require("../../../middlewares/authentication");

unitRouter.get("/", verifyToken, unitController.getUnits);
unitRouter.get("/all", verifyToken, unitController.getAllUnits);
unitRouter.get("/:id", verifyToken, unitController.getUnit);
unitRouter.post("/", verifyToken, unitController.createUnit);
unitRouter.put("/:id", verifyToken, unitController.updateUnit);
unitRouter.put("/status/:isActive", verifyToken, unitController.updateUnitStatus);

module.exports = unitRouter;
