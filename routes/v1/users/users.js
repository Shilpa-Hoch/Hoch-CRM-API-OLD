const express = require("express");
const usersRouter = express.Router();
const userController = require("../../../controllers/users/usersController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

usersRouter.get("/", verifyToken, userController.getUsers);
usersRouter.get("/all", verifyToken, userController.getAllUsers);
usersRouter.get("/all/inactive", verifyToken, userController.getAllUsersWithInactive);
usersRouter.get("/all/:companyId", verifyToken, userController.getAllUsersFromCompany);
usersRouter.post("/all/company", verifyToken, userController.getAllUsersByCompanyId);
usersRouter.post("/all/from/multiple/companies", verifyToken, userController.getAllUsersFromMultipleCompany);
usersRouter.get("/developers", verifyToken, userController.getDevelopers);
usersRouter.get("/qa", verifyToken, userController.getQAList);
usersRouter.get("/:id", verifyToken, userController.getUser);
usersRouter.put("/update/admin/profile", verifyToken, upload.employeeProfile, userController.updateAdminProfile);

//Archive User Status Update
usersRouter.put("/archived", verifyToken, userController.updateArchivedStatus);

//Archive Group Status Update
usersRouter.put("/archived/group", verifyToken, userController.updateGroupArchivedStatus);

module.exports = usersRouter;
