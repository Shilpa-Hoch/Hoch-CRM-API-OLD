const express = require("express");
const companyRouter = express.Router();
const companyController = require("../../../controllers/company/companyController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

companyRouter.get("/", verifyToken, companyController.getcompanies);
companyRouter.get("/all", verifyToken, companyController.getAllCompanies);
companyRouter.get("/:id", verifyToken, companyController.getCompany);

companyRouter.post("/", verifyToken, upload.uploadCompanyLogo, companyController.createCompany);

companyRouter.post(
  "/signup",
  // verifyToken,
  upload.uploadCompanyLogo,
  companyController.signupCompany
);
companyRouter.post("/signup/approve", verifyToken, upload.uploadCompanyLogo, companyController.approveSignupCompany);
companyRouter.post("/signup/reject", verifyToken, companyController.rejectSignupCompany);
companyRouter.post("/getCvLimit", verifyToken, companyController.getCompanyCVLimit);
companyRouter.put("/:id", verifyToken, upload.uploadCompanyLogo, companyController.updateCompany);
companyRouter.put("/:id/update", verifyToken, companyController.updateCompanyDetail);
companyRouter.put("/status/:isActive", verifyToken, companyController.updateCompanyStatus);

module.exports = companyRouter;
