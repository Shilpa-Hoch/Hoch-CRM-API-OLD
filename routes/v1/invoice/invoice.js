const express = require("express");
const invoiceRouter = express.Router();
const invoiceController = require("../../../controllers/invoice/invoiceController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

invoiceRouter.get("/", verifyToken, invoiceController.getInvoices);
invoiceRouter.get("/:id", verifyToken, invoiceController.getInvoice);
invoiceRouter.post("/", verifyToken, upload.uploadInvoiceFile, invoiceController.createInvoice);
invoiceRouter.put("/:id", verifyToken, upload.uploadInvoiceFile, invoiceController.updateInvoice);

invoiceRouter.put("/status/:status", verifyToken, invoiceController.updateInvoiceStatus);

invoiceRouter.delete("/:id", verifyToken, invoiceController.deleteInvoice);
invoiceRouter.delete("/invoiceDetail/:id", verifyToken, invoiceController.deleteInvoiceDetail);

module.exports = invoiceRouter;
