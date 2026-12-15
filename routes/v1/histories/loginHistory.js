const express = require("express");
const loginHistoryRouter = express.Router();
const loginHistoryController = require("../../../controllers/histories/loginHistoryController");
const verifyToken = require("../../../middlewares/authentication");

loginHistoryRouter.get("/", verifyToken, loginHistoryController.getLoginHistories);

loginHistoryRouter.get("/export", verifyToken, loginHistoryController.getLoginHistoriesExport);

module.exports = loginHistoryRouter;
