const express = require("express");
const formHistoryRouter = express.Router();
const formHistoryController = require("../../../controllers/histories/formHistoryController");
const verifyToken = require("../../../middlewares/authentication");

formHistoryRouter.get("/", verifyToken, formHistoryController.getFormHistories);
formHistoryRouter.get("/export", verifyToken, formHistoryController.getFormHistoriesExport);
formHistoryRouter.post("/", verifyToken, formHistoryController.createFormHistory);

module.exports = formHistoryRouter;
