const express = require("express");
const screenCaptureFileUploadRouter = express.Router();
const screenCaptureFileUploadController = require("../../../controllers/company/screenCaptureFileUploadController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

screenCaptureFileUploadRouter.post("/", verifyToken, screenCaptureFileUploadController.getScreenCaptureUploadedFiles);
screenCaptureFileUploadRouter.post("/all", verifyToken, screenCaptureFileUploadController.getAllActiveSCFiles);
screenCaptureFileUploadRouter.post("/create", verifyToken, upload.uploadScreenCaptureExe, screenCaptureFileUploadController.createScFileUpload);
screenCaptureFileUploadRouter.post("/update", verifyToken, screenCaptureFileUploadController.updateScUploadFileAndSendMail);
screenCaptureFileUploadRouter.put("/status", verifyToken, screenCaptureFileUploadController.updateScreenCaptureFileUploadStatus);

module.exports = screenCaptureFileUploadRouter;
