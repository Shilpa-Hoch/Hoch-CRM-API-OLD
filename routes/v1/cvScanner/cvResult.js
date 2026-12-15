const express = require("express");
const verifyToken = require("../../../middlewares/authentication");
const cvScannerController = require("../../../controllers/jobApplications/cvScannerController");
const cvResultRouter = express.Router();

cvResultRouter.get("/", verifyToken, cvScannerController.getCvResult);
cvResultRouter.post("/all", verifyToken, cvScannerController.getAllCvScanner);
cvResultRouter.post("/reprocess/:cvScannerProcessId", verifyToken, cvScannerController.reProcessCv);

// cvResultRouter.post(
//   "/reprocess/failcv/:cvScannerProcessId",
//   verifyToken,
//   cvScannerController.reProcessFailCv
// );

cvResultRouter.get("/reprocess/:cvScannerProcessId", verifyToken, cvScannerController.getScannerResultCv);

cvResultRouter.post("/reprocess/failcv/:cvScannerProcessId", verifyToken, cvScannerController.reProcessFailCvNew);
module.exports = cvResultRouter;
