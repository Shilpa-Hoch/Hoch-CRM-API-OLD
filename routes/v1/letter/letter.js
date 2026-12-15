const express = require("express");
const letterRouter = express.Router();
const letterController = require("../../../controllers/letters/letterController");
const verifyToken = require("../../../middlewares/authentication");

letterRouter.get("/", verifyToken, letterController.getLetters);
letterRouter.get("/:id", verifyToken, letterController.getLetter);
letterRouter.post("/", verifyToken, letterController.createLetter);
letterRouter.put("/:id", verifyToken, letterController.updateLetter);
letterRouter.delete("/:id", verifyToken, letterController.deleteLetter);
module.exports = letterRouter;
