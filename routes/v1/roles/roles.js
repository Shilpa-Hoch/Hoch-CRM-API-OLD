const express = require("express");
const rolesRouter = express.Router();
const roleController = require("../../../controllers/roles/rolesController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

rolesRouter.post("/", verifyToken, upload.uploadMenuIcon, roleController.createRole);
rolesRouter.get("/", verifyToken, roleController.getRoles);
rolesRouter.get("/parent", verifyToken, roleController.getParentRoles);
rolesRouter.get("/sub/:id", verifyToken, roleController.getSubRoles);
rolesRouter.get("/:id", verifyToken, roleController.getRole);
rolesRouter.put("/:id", verifyToken, upload.uploadMenuIcon, roleController.updateRole);
rolesRouter.delete("/:id", verifyToken, roleController.deleteRole);

module.exports = rolesRouter;
