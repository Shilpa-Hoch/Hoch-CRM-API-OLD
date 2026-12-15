const express = require("express");
const cronHistoryRouter = express.Router();
const cronHistoryController = require("../../../controllers/setting/cronHistoryController");
const verifyToken = require("../../../middlewares/authentication");

cronHistoryRouter.post("/", verifyToken, cronHistoryController.getCronHistories);
cronHistoryRouter.post("/run", verifyToken, cronHistoryController.runManuallyCron);
module.exports = cronHistoryRouter;
