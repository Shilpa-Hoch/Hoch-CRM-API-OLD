const express = require("express");
const screenCaptureRouter = express.Router();
const screenCaptureController = require("../../../controllers/screenCapture/screenCaptureController");
const verifyToken = require("../../../middlewares/authentication");

screenCaptureRouter.get("/", verifyToken, screenCaptureController.getScreenShots);

screenCaptureRouter.get("/for/delete", verifyToken, screenCaptureController.getScreenShotsForDelete);
screenCaptureRouter.get("/:id", verifyToken, screenCaptureController.getScreenShotPrevNext);
// screenCaptureRouter.post(
//   "/",
//   verifyToken,
//   screenCaptureController.createScreenShotS3
// ); not used
screenCaptureRouter.post("/:id/:companyId", screenCaptureController.createScreenShotFromService);

screenCaptureRouter.put("/delete/multiple", verifyToken, screenCaptureController.deleteMultipleScreenShot);

// screenCaptureRouter.delete(
//   "/:id",
//   verifyToken,
//   screenCaptureController.deleteScreenShot
// ); not used

module.exports = screenCaptureRouter;
