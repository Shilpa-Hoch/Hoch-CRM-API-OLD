const express = require("express");
const categoryRouter = express.Router();
const categoryController = require("../../../controllers/masters/categoryController");
const verifyToken = require("../../../middlewares/authentication");

categoryRouter.post("/", verifyToken, categoryController.createCategory);
categoryRouter.get("/", verifyToken, categoryController.getAllCategory);
categoryRouter.get("/pagination", verifyToken, categoryController.getCategoriesWithPagination);
categoryRouter.get("/:id", verifyToken, categoryController.getCategory);
categoryRouter.put("/:id", verifyToken, categoryController.updateCategory);
categoryRouter.delete("/:id", verifyToken, categoryController.deleteCategory);

module.exports = categoryRouter;
