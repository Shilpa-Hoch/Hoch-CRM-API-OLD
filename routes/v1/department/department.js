const express = require("express");
const departmentController = require("../../../controllers/departments/departmentsController");
const verifyToken = require("../../../middlewares/authentication");
const departmentsRouter = express.Router();

departmentsRouter.get("/", verifyToken, departmentController.getDepartments);
departmentsRouter.get("/all", verifyToken, departmentController.geAllDepartments);
departmentsRouter.get("/:id", verifyToken, departmentController.getDepartment);
departmentsRouter.post("/", verifyToken, departmentController.createDepartment);
departmentsRouter.put("/:id", verifyToken, departmentController.updateDepartment);
departmentsRouter.delete("/:id", verifyToken, departmentController.deleteDepartment);

module.exports = departmentsRouter;
