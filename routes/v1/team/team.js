const express = require("express");
const teamRouter = express.Router();
const teamController = require("../../../controllers/masters/teamController");
const verifyToken = require("../../../middlewares/authentication");

teamRouter.get("/", verifyToken, teamController.getTeams);
teamRouter.get("/all", verifyToken, teamController.getAllTeams);
teamRouter.get("/:id", verifyToken, teamController.getTeam);
teamRouter.get("/:id/members", verifyToken, teamController.getAllTeamMemberFromTeam);
teamRouter.post("/", verifyToken, teamController.createTeam);
teamRouter.put("/:id", verifyToken, teamController.updateTeam);
teamRouter.put("/:id/transfer", verifyToken, teamController.teamTransfer);

module.exports = teamRouter;
