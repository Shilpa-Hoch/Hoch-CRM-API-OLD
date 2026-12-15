const express = require("express");
const emailHistoryRouter = express.Router();
const emailHistoryController = require("../../../controllers/histories/emailHistoryController");
const verifyToken = require("../../../middlewares/authentication");

emailHistoryRouter.get("/", verifyToken, emailHistoryController.getEmailHistories);

emailHistoryRouter.get("/export", verifyToken, emailHistoryController.getEmailHistoriesExport);

emailHistoryRouter.post("/resend/:id", verifyToken, emailHistoryController.resendMail);

module.exports = emailHistoryRouter;
