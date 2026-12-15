const express = require("express");
const performanceEvolutionRouter = express.Router();
const performanceEvolutionController = require("../../../controllers/performanceEvolution/performanceEvolutionController");
const verifyToken = require("../../../middlewares/authentication");

performanceEvolutionRouter.get("/", verifyToken, performanceEvolutionController.getPerformanceEvolutions);

performanceEvolutionRouter.get("/years", verifyToken, performanceEvolutionController.getYears);

performanceEvolutionRouter.get("/view", verifyToken, performanceEvolutionController.viewPerformanceEvolution);

performanceEvolutionRouter.get("/:id", verifyToken, performanceEvolutionController.getPerformanceEvolution);
performanceEvolutionRouter.post("/", verifyToken, performanceEvolutionController.createPerformanceEvolution);
performanceEvolutionRouter.put("/:id", verifyToken, performanceEvolutionController.updatePerformanceEvolutionEntry);
performanceEvolutionRouter.delete("/:id", verifyToken, performanceEvolutionController.deletePerformanceEvolution);

module.exports = performanceEvolutionRouter;
