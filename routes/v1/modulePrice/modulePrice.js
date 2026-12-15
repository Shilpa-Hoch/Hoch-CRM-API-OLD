const express = require("express");
const modulePriceRouter = express.Router();
const modulePriceController = require("../../../controllers/company/modulePriceController");
const verifyToken = require("../../../middlewares/authentication");

modulePriceRouter.get("/", verifyToken, modulePriceController.getModulePrices);
modulePriceRouter.get("/countries/:countryId/all", verifyToken, modulePriceController.getAllModulePriceByCountry);
modulePriceRouter.get("/:id", verifyToken, modulePriceController.getModulePrice);
modulePriceRouter.post("/", verifyToken, modulePriceController.createModulesPrice);
modulePriceRouter.put("/:id", verifyToken, modulePriceController.updateModulePrice);

module.exports = modulePriceRouter;
