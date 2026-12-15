const express = require("express");
const companySMTPRouter = express.Router();
const companySMTPDetailController = require("../../../controllers/company/companySMTPDetailController");
const verifyToken = require("../../../middlewares/authentication");

companySMTPRouter.get("/", verifyToken, companySMTPDetailController.getSMTPDetails);
companySMTPRouter.get("/:id", verifyToken, companySMTPDetailController.getSMTPDetail);
companySMTPRouter.post("/", verifyToken, companySMTPDetailController.createCompanySMTP);
companySMTPRouter.put("/:id", verifyToken, companySMTPDetailController.updateCompanySMTP);
companySMTPRouter.delete("/:id", verifyToken, companySMTPDetailController.deleteCompanySMTP);
module.exports = companySMTPRouter;
