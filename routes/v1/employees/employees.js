const express = require("express");
const employeesRouter = express.Router();
const employeeController = require("../../../controllers/employees/employeesController");
const upload = require("../../../middlewares/s3UploadMiddleware");
const verifyToken = require("../../../middlewares/authentication");

employeesRouter.get("/", verifyToken, employeeController.getEmployees);
employeesRouter.get("/all", verifyToken, employeeController.getAllEmployees);
employeesRouter.get("/:id", verifyToken, employeeController.getEmployee);
employeesRouter.get("/:userId/lastWorkingDate", verifyToken, employeeController.getEmployeeLastWorkingDate);

employeesRouter.post("/", verifyToken, upload.employeeProfile, employeeController.createEmployee);
employeesRouter.post("/:id/create/employeeDocument", verifyToken, upload.employeeProfile, employeeController.createEmployeeDocument);
employeesRouter.put("/:id", verifyToken, upload.employeeProfile, employeeController.updateEmployee);
employeesRouter.put("/:id/remove/profile", verifyToken, employeeController.removeEmployeeProfileImage);
employeesRouter.put("/:id/basic-details", verifyToken, upload.employeeProfile, employeeController.updateEmployeeBasicDetails);
employeesRouter.put("/:id/personal-information", verifyToken, employeeController.updateEmployeePersonalInformation);
employeesRouter.put("/:id/workDetail", verifyToken, employeeController.updateEmployeeWorkDetail);

employeesRouter.put("/:id/bank-information", verifyToken, upload.employeeProfile, employeeController.updateEmployeeBankInformation);

employeesRouter.put("/:id/experience-information", verifyToken, upload.employeeProfile, employeeController.updateEmployeeExperienceInformation);
employeesRouter.put("/:id/document-information", verifyToken, upload.employeeProfile, employeeController.updateEmployeeDocumentInformation);

employeesRouter.put("/:id/education-information", verifyToken, upload.employeeProfile, employeeController.updateEmployeeEducationInformation);
employeesRouter.put("/:id/status/:status", verifyToken, employeeController.updateEmployeeStatus);
employeesRouter.delete("/:id/document/:employeeDocumentId", verifyToken, employeeController.deleteDocument);
employeesRouter.delete("/:id", verifyToken, employeeController.deleteEmployee);
module.exports = employeesRouter;
