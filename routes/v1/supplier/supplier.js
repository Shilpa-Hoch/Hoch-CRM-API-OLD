const express = require("express");
const supplierRouter = express.Router();
const supplierController = require("../../../controllers/masters/supplierController");
const verifyToken = require("../../../middlewares/authentication");

supplierRouter.get("/", verifyToken, supplierController.getSuppliers);
supplierRouter.get("/all", verifyToken, supplierController.getAllSuppliers);
supplierRouter.get("/:id", verifyToken, supplierController.getSupplier);
supplierRouter.post("/", verifyToken, supplierController.createSupplier);
supplierRouter.put("/:id", verifyToken, supplierController.updateSupplier);
supplierRouter.put("/status/:isActive", verifyToken, supplierController.updateSupplierStatus);

module.exports = supplierRouter;
