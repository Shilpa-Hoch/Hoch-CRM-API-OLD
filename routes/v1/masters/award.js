const express = require("express");
const awardRouter = express.Router();
const awardController = require("../../../controllers/masters/awardController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

awardRouter.get("/", verifyToken, awardController.getAwards);
awardRouter.get("/all", verifyToken, awardController.getAllAwards);
awardRouter.get("/:id", verifyToken, awardController.getAward);

awardRouter.post("/", verifyToken, upload.uploadAwardIcon, awardController.createAward);
awardRouter.put("/:id", verifyToken, upload.uploadAwardIcon, awardController.updateAward);
awardRouter.put("/status/:status", verifyToken, awardController.updateAwardStatus);
awardRouter.delete("/:id", verifyToken, awardController.deleteAward);

module.exports = awardRouter;
