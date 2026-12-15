const express = require("express");
const jobApplicationRouter = express.Router();
const jobApplicationContrtoller = require("../../../controllers/jobApplications/jobApplicationController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

jobApplicationRouter.post("/", upload.uploadJobApplicationDocument, jobApplicationContrtoller.createJobApplication);

jobApplicationRouter.post("/manually", verifyToken, upload.uploadJobApplicationDocument, jobApplicationContrtoller.createJobApplicationManually);

jobApplicationRouter.get("/", verifyToken, jobApplicationContrtoller.getJobApplications);

jobApplicationRouter.get("/deleted", verifyToken, jobApplicationContrtoller.getDeletedJobApplications);

jobApplicationRouter.get("/:id", verifyToken, jobApplicationContrtoller.getJobApplication);

jobApplicationRouter.put("/:id", verifyToken, upload.uploadJobApplicationDocument, jobApplicationContrtoller.updateJobApplication);

jobApplicationRouter.put("/:id/feedback-interview/:interviewDetailId", verifyToken, jobApplicationContrtoller.feedbackInterview);

jobApplicationRouter.put("/:id/schedule-interview", verifyToken, jobApplicationContrtoller.scheduleInterview);

jobApplicationRouter.put("/:id/status/:status", verifyToken, jobApplicationContrtoller.updateApplicationStatus);

jobApplicationRouter.delete("/delete/experience/:id", verifyToken, jobApplicationContrtoller.deleteCandidateExperience);

jobApplicationRouter.delete("/:id", verifyToken, jobApplicationContrtoller.deleteJobApplication);

module.exports = jobApplicationRouter;
