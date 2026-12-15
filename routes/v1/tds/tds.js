const express = require("express");
const tdsRouter = express.Router();
const tdsController = require("../../../controllers/company/tdsController");
const verifyToken = require("../../../middlewares/authentication");

tdsRouter.get("/", verifyToken, tdsController.getTDSWithPagination);
tdsRouter.get("/all", verifyToken, tdsController.getAllTds);
tdsRouter.get("/:id", verifyToken, tdsController.getTds);
tdsRouter.post("/", verifyToken, tdsController.createTds);
tdsRouter.put("/:id", verifyToken, tdsController.updateTds);
tdsRouter.put("/status/:status", verifyToken, tdsController.updateTdsStatus);

module.exports = tdsRouter;
