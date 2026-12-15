const express = require("express");
const verifyToken = require("../../../middlewares/authentication");
const cvScannerController = require("../../../controllers/jobApplications/cvScannerController");
const cvScannerRouter = express.Router();

cvScannerRouter.get("/cv", verifyToken, cvScannerController.getAllcv);
cvScannerRouter.post("/cv-match", verifyToken, cvScannerController.matchCV);

module.exports = cvScannerRouter;
