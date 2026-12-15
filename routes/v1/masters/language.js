const express = require("express");
const languageRouter = express.Router();
const languageController = require("../../../controllers/masters/languageController");
const verifyToken = require("../../../middlewares/authentication");

languageRouter.get("/", verifyToken, languageController.getLanguages);
languageRouter.get("/all", verifyToken, languageController.getAllLanguages);
languageRouter.get("/:id", verifyToken, languageController.getLanguage);
languageRouter.post("/", verifyToken, languageController.createLanguage);
languageRouter.put("/:id", verifyToken, languageController.updateLanguage);
languageRouter.put("/status/:status", verifyToken, languageController.updateLanguageStatus);
languageRouter.delete("/:id", verifyToken, languageController.deleteLanguage);

module.exports = languageRouter;
