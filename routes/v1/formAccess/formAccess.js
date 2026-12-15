const express = require("express");
const formAccessesRouter = express.Router();
const formAccessesController = require("../../../controllers/formAccess/formAccessController");
const verifyToken = require("../../../middlewares/authentication");

formAccessesRouter.post("/", verifyToken, formAccessesController.createFormAccess);

formAccessesRouter.put("/:userId", verifyToken, formAccessesController.updateFormAccess);

module.exports = formAccessesRouter;
