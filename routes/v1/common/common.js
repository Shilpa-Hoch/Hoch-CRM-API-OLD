const express = require("express");
const commonRouter = express.Router();
const commonController = require("../../../controllers/common/commonController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

commonRouter.get(
  "/all/timeZone",
  // verifyToken,
  commonController.getAllTimeZone
);

commonRouter.post("/convert/base64", verifyToken, commonController.getBase64FromImgURL);

commonRouter.post("/get/sc/manual", verifyToken, commonController.getScreenCaptureManual);

commonRouter.post("/upload/sc/manual", verifyToken, upload.uploadScManual, commonController.updateScreenCaptureManual);

commonRouter.post("/uploadMultipleFiles", upload.uploadMultipleFiles, commonController.uploadMultipleFiles);

module.exports = commonRouter;
